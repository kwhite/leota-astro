"""Prepare only referenced site media; never overwrite public or backup sources.

Run with Python/Pillow: python3 scripts/prepare-media.py
Lossy WebP needs libwebp's cwebp (brew install webp) for sharp YUV conversion,
which Pillow does not expose; transparent images stay lossless via Pillow.
Outputs ignored .media-delivery/ and a tracked delivery manifest.

Images are processed in parallel; --jobs N (or MEDIA_JOBS) sets how many at once.
Work already done is reused when its checksums still match: source checksum, settings
and delivery checksum, from the manifest or the ignored .media-delivery/.prepare-cache.json.
Delete that cache file to forget everything the manifest does not record.
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from PIL import Image, ImageOps, features

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '.media-delivery'
MANIFEST = ROOT / 'docs/media-delivery-manifest.json'
CACHE = OUT / '.prepare-cache.json'
FAVICON = '/assets/images/2024/12/IMG_0423-2.png'
WIDTHS = (320, 640, 960, 1280, 1920)
PATTERN = re.compile(r'(?:/)?assets/(?:images|files)/[^\s\x22\x27<>\)\}\]]+\.(?:png|jpe?g|webp|gif|ico|svg|pdf)')

# Opaque artwork: high quality plus sharp RGB->YUV conversion, which keeps
# colour edges crisp instead of smearing them with 4:2:0 chroma subsampling.
LOSSY = {'encoder': 'cwebp', 'method': 6, 'quality': 95, 'sharpYuv': True}
LOSSLESS = {'method': 6, 'lossless': True, 'exact': True}
CWEBP = shutil.which('cwebp') or '/opt/homebrew/bin/cwebp'

def save_webp(image, dest, settings, icc=None):
    if settings.get('encoder') != 'cwebp':
        image.save(dest, 'WEBP', icc_profile=icc, **settings)
        return
    if not Path(CWEBP).exists():
        raise SystemExit('cwebp not found; install it with: brew install webp')
    with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
        image.save(tmp.name, 'PNG', compress_level=1, icc_profile=icc)
        subprocess.run([CWEBP, '-quiet', '-m', str(settings['method']), '-q', str(settings['quality']),
            *(['-sharp_yuv'] if settings.get('sharpYuv') else []), '-metadata', 'icc',
            tmp.name, '-o', str(dest)], check=True)

def sha(path):
    with path.open('rb') as file:
        return hashlib.file_digest(file, 'sha256').hexdigest()

def write_atomic(dest, data):
    """Never leave a half-written file behind if the run is interrupted."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_name(f'.{dest.name}.tmp')
    try:
        tmp.write_bytes(data)
        os.replace(tmp, dest)
    finally:
        tmp.unlink(missing_ok=True)

def find_references():
    refs = {}
    for path in (ROOT / 'src').rglob('*'):
        if path.suffix in {'.md', '.mdx', '.json', '.yaml', '.yml', '.ts', '.astro', '.css'}:
            for match in PATTERN.findall(path.read_text()):
                url = '/' + match.lstrip('/')
                refs.setdefault(url, set()).add(str(path.relative_to(ROOT)))
    return refs

def inspect(url, old):
    """Read what planning needs to know about a source; unchanged sources are not decoded again."""
    source = ROOT / 'public' / url.lstrip('/')
    item = {'url': url, 'source': source, 'sourceSha256': sha(source)}
    if old and old['sourceSha256'] == item['sourceSha256']:
        return item | {key: old[key] for key in ('dimensions', 'animated', 'transparent')}
    if source.suffix.lower() == '.pdf':
        return item | {'dimensions': None, 'animated': False, 'transparent': False}
    with Image.open(source) as im:
        width, height = im.size
        animated = getattr(im, 'n_frames', 1) > 1
        transparent = 'A' in im.getbands() and im.getextrema()[-1][0] < 255
        if im.getexif().get(0x0112, 1) in {5, 6, 7, 8}:  # rotated a quarter turn
            width, height = height, width
    return item | {'dimensions': [width, height], 'animated': animated, 'transparent': transparent}

def make_plan(refs, pool, previous):
    """Decide every output path before anything is written.

    Images are processed in parallel, so two sources sharing an output path must be
    caught here rather than when the second one gets written.
    """
    missing = [url for url in sorted(refs) if not (ROOT / 'public' / url.lstrip('/')).is_file()]
    if missing:
        raise ValueError('Missing source: ' + ', '.join(missing))
    plan = []
    destinations = set()
    for item in pool.map(lambda url: inspect(url, previous.get(url)), sorted(refs)):
        url, source = item['url'], item['source']
        item.update(usedIn=sorted(refs[url]), delivery=url, convert=False, variants=[])
        if source.suffix.lower() != '.pdf':
            width, height = item['dimensions']
            # Keep favicon PNG as a deliberate compatibility exception.
            item['convert'] = source.suffix.lower() == '.png' and not item['animated'] and url != FAVICON
            if item['convert']:
                item['delivery'] = str(Path(url).with_suffix('.webp'))
                if item['delivery'] in refs:
                    item['delivery'] = str(Path(url).with_suffix('.optimized.webp'))
            if not item['animated'] and source.suffix.lower() in {'.png', '.jpg', '.jpeg', '.webp'} and '/thumbnail/' not in url and '/icon/' not in url and url != FAVICON:
                item['variants'] = [(str(Path(url).with_suffix(f'.w{w}.webp')), (w, max(1, round(height * w / width)))) for w in WIDTHS if w < width]
        for path in [item['delivery'], *(name for name, _ in item['variants'])]:
            if path in destinations or (path in refs and path != url):
                raise ValueError(f'Delivery name collision: {path}')
            destinations.add(path)
        plan.append(item)
    return plan

def known_outputs(report, cache):
    """What earlier runs produced, by delivery path: from which source, how, and its checksum."""
    known = {path: [record] for path, record in cache.items()}
    for asset in report.get('assets', []):
        for file in [asset, *asset['variants']]:
            known.setdefault(file['delivery'], []).insert(0, {'sourceSha256': asset['sourceSha256'],
                'settings': file['settings'], 'sha256': file['deliverySha256'], 'bytes': file['deliveryBytes']})
    return known

def process(item, known):
    """Produce one image's delivery files. Returns its manifest entry, cache records and new file count."""
    url, source = item['url'], item['source']
    source_sha, transparent = item['sourceSha256'], item['transparent']
    source_bytes = source.stat().st_size
    records = {}
    written = 0
    loaded = None

    def original():
        nonlocal loaded
        if loaded is None:
            with Image.open(source) as im:
                loaded = (ImageOps.exif_transpose(im).convert('RGBA' if transparent else 'RGB'), im.info.get('icc_profile'))
        return loaded

    def produce(path, settings, limit, size=None):
        """Reuse or create one file. Returns (checksum, bytes), or None if not smaller than limit."""
        nonlocal written
        dest = OUT / path.lstrip('/')
        for record in known.get(path, []):
            if record['sourceSha256'] != source_sha or record['settings'] != settings:
                continue
            # A conversion that was too large stays too large; its file is not needed.
            if record['bytes'] >= limit or (dest.is_file() and sha(dest) == record['sha256']):
                records[path] = record
                return None if record['bytes'] >= limit else (record['sha256'], record['bytes'])
        image, icc = original()
        if size:
            image = image.resize(size, Image.Resampling.LANCZOS)
        dest.parent.mkdir(parents=True, exist_ok=True)
        tmp = dest.with_name(f'.{dest.stem}.tmp.webp')
        try:
            save_webp(image, tmp, settings, icc)
            with Image.open(tmp) as check:
                check.load()
                if check.size != image.size:
                    raise ValueError(f'Wrong size after conversion: {path}')
                if transparent and not size and check.convert('RGBA').tobytes() != image.tobytes():
                    raise ValueError(f'Transparent image changed by conversion: {path}')
            result = (sha(tmp), tmp.stat().st_size)
            records[path] = {'sourceSha256': source_sha, 'settings': settings, 'sha256': result[0], 'bytes': result[1]}
            if result[1] >= limit:
                return None
            os.replace(tmp, dest)
        finally:
            tmp.unlink(missing_ok=True)
        written += 1
        return result

    settings = LOSSLESS if transparent else LOSSY

    delivery = item['delivery']
    converted = produce(delivery, settings, source_bytes) if item['convert'] else None
    if converted:
        delivery_sha, delivery_bytes = converted
    else:
        delivery, delivery_sha, delivery_bytes = url, source_sha, source_bytes
        dest = OUT / url.lstrip('/')
        if not (dest.is_file() and sha(dest) == source_sha):
            write_atomic(dest, source.read_bytes())
            if sha(dest) != source_sha:
                raise ValueError(f'Copy does not match its source: {url}')
            written += 1

    # Generate smaller candidates from originals, never from a lossy delivery file.
    variants = []
    for path, size in item['variants']:
        result = produce(path, settings, delivery_bytes, size)
        if result:
            variants.append({'delivery': path, 'deliverySha256': result[0], 'deliveryBytes': result[1], 'dimensions': list(size), 'settings': settings})

    # Reused files never reopen the source, so only new work needs the second check.
    if (written or loaded) and sha(source) != source_sha:
        raise ValueError(f'Source changed while it was being prepared: {url}')
    reason = 'existing format, animation, favicon compatibility, or conversion not smaller'
    if source.suffix.lower() == '.pdf':
        reason = 'original PDF download'
    elif converted:
        reason = 'lossless transparency' if transparent else 'quality 95 sharp-YUV artwork'
    asset = {'source': url, 'delivery': delivery, 'sourceSha256': source_sha,
        'deliverySha256': delivery_sha, 'sourceBytes': source_bytes,
        'deliveryBytes': delivery_bytes, 'dimensions': item['dimensions'],
        'transparent': transparent, 'animated': item['animated'], 'settings': settings if converted else None,
        'status': 'converted' if converted else 'retained', 'reason': reason,
        'usedIn': item['usedIn'], 'variants': variants}
    return asset, records, written

def load_cache():
    try:
        return json.loads(CACHE.read_text())
    except (FileNotFoundError, ValueError):
        return {}

def main():
    parser = argparse.ArgumentParser(description='Prepare referenced media for delivery.')
    # Leave a few cores free so the computer stays usable.
    default_jobs = os.environ.get('MEDIA_JOBS') or max(1, min(8, (os.cpu_count() or 1) - 4))
    parser.add_argument('--jobs', type=int, default=default_jobs, help='images to process at once (default: %(default)s)')
    jobs = max(1, parser.parse_args().jobs)

    refs = find_references()
    previous_text = MANIFEST.read_text() if MANIFEST.exists() else ''
    previous_report = json.loads(previous_text) if previous_text else {}
    previous = {a['source']: a for a in previous_report.get('assets', [])}
    cache = load_cache()
    known = known_outputs(previous_report, cache)

    results = {}
    files_written = 0
    pool = ThreadPoolExecutor(jobs)
    try:
        plan = make_plan(refs, pool, previous)
        futures = {pool.submit(process, item, known): item['url'] for item in plan}
        for done, future in enumerate(as_completed(futures), 1):
            url = futures[future]
            results[url], records, written = future.result()
            cache.update(records)
            files_written += written
            if written:
                print(f'{done}/{len(plan)} {url} ({written} new files)', flush=True)
    finally:
        # On an error or Ctrl-C, drop queued images but keep what finished for the next run.
        pool.shutdown(cancel_futures=True)
        write_atomic(CACHE, json.dumps(cache, sort_keys=True).encode())

    # Manifest order follows the sorted plan, not the order images finished in.
    assets = [results[item['url']] for item in plan]
    report = {'version': 2, 'pillow': Image.__version__, 'webp': features.version('webp'),
        'sourceBytes': sum(a['sourceBytes'] for a in assets),
        'deliveryBytes': sum(a['deliveryBytes'] for a in assets),
        'variantBytes': sum(v['deliveryBytes'] for a in assets for v in a['variants']), 'assets': assets}
    if previous_report.get('publicDevelopmentUrl'):
        report['publicDevelopmentUrl'] = previous_report['publicDevelopmentUrl']
    text = json.dumps(report, indent=2) + '\n'
    if text != previous_text:
        write_atomic(MANIFEST, text.encode())
    print(f'Prepared {len(assets)} sources: {files_written} files written; manifest {"updated" if text != previous_text else "unchanged"}.')

if __name__ == '__main__':
    try:
        main()
    except ValueError as error:
        raise SystemExit(f'Error: {error}')
