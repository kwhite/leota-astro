// Upload exactly the manifest's validated delivery set. No bucket deletions.
import fs from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifestPath = 'docs/media-delivery-manifest.json';
const endpoint = 'https://6aaee8d827f66c560264502c52a30782.r2.cloudflarestorage.com';
const types = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.ico': 'image/x-icon', '.pdf': 'application/pdf' };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const localFile = asset => path.join(root, '.media-delivery', asset.delivery);

export const deliveryFiles = manifest => (manifest?.assets || []).flatMap(asset => [asset, ...(asset.variants || [])]);

export async function readManifest(file = path.join(root, manifestPath)) {
  return JSON.parse(await fs.readFile(file, 'utf8'));
}

export function manifestAt(ref) {
  return JSON.parse(execFileSync('git', ['show', `${ref}:${manifestPath}`], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
}

/** Check every local delivery file against the manifest, then pick those that differ from the baseline. */
export async function planUploads(manifest, { baseline, variantsOnly = false } = {}) {
  const files = deliveryFiles(manifest);
  for (const asset of files) {
    if (hash(await fs.readFile(localFile(asset))) !== asset.deliverySha256) throw new Error(`Checksum mismatch: ${asset.delivery}`);
  }
  console.log(`Validated ${files.length} files, ${manifest.deliveryBytes + (manifest.variantBytes || 0)} bytes for leota-media.`);
  const fullSize = new Set(manifest.assets);
  const prior = new Map(deliveryFiles(baseline).map(asset => [asset.delivery, asset.deliverySha256]));
  const uploads = files.filter(asset =>
    (!variantsOnly || !fullSize.has(asset)) && (!baseline || prior.get(asset.delivery) !== asset.deliverySha256));
  console.log(`${uploads.length} files selected for upload.`);
  return uploads;
}

export async function upload(uploads) {
  let next = 0;
  let done = 0;
  let failure;
  async function worker() {
    while (next < uploads.length && !failure) {
      const asset = uploads[next++];
      const file = localFile(asset);
      const args = ['s3', 'cp', file, `s3://leota-media${asset.delivery}`, '--profile', 'leota-r2', '--endpoint-url', endpoint,
        '--content-type', types[path.extname(file)], '--cache-control', 'public,max-age=3600',
        '--metadata', `sha256=${asset.deliverySha256}`, '--only-show-errors', '--no-cli-pager'];
      if (path.extname(file) === '.pdf') args.push('--content-disposition', `attachment; filename="${path.basename(file)}"`);
      try {
        await new Promise((resolve, reject) => {
          const child = spawn('aws', args, { stdio: ['ignore', 'ignore', 'pipe'] });
          let error = '';
          child.stderr.on('data', chunk => { error += chunk; });
          child.on('error', reject);
          child.on('close', code => code === 0 ? resolve() : reject(new Error(`${asset.delivery}: ${error}`)));
        });
        done++;
        if (done % 20 === 0 || done === uploads.length) console.log(`Uploaded ${done}/${uploads.length}`);
      } catch (error) { failure = error; }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (failure) throw failure;
}

/** Download the public copies and compare them with the manifest. Returns a list of problems. */
export async function verifyPublic(manifest, files) {
  const base = (process.env.MEDIA_BASE_URL || manifest.publicDevelopmentUrl).replace(/\/$/, '');
  if (new URL(base).protocol !== 'https:') throw new Error('Media URL must use HTTPS');
  // Names are stable and cached for an hour, so a unique query asks for the copy stored now.
  const fresh = `?verify=${Date.now()}`;
  const problems = [];
  let next = 0;
  async function check(asset) {
    let problem;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt) await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      try {
        const response = await fetch(base + encodeURI(asset.delivery) + fresh, { signal: AbortSignal.timeout(60000) });
        if (response.ok && hash(Buffer.from(await response.arrayBuffer())) === asset.deliverySha256) return;
        problem = response.ok ? 'checksum differs' : `HTTP ${response.status}`;
      } catch (error) { problem = error.message; }
    }
    problems.push(`${asset.delivery}: ${problem}`);
  }
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < files.length) await check(files[next++]);
  }));
  return problems.sort();
}

async function main() {
  const manifest = await readManifest();
  const baselineIndex = process.argv.indexOf('--changed-since');
  let baseline;
  if (baselineIndex >= 0) {
    if (!process.argv[baselineIndex + 1]) throw new Error('--changed-since needs a manifest file.');
    baseline = await readManifest(process.argv[baselineIndex + 1]);
  }
  // --changed-since-git [ref] compares against the manifest committed at ref (default HEAD).
  const gitIndex = process.argv.indexOf('--changed-since-git');
  if (gitIndex >= 0) {
    const next = process.argv[gitIndex + 1];
    const ref = next && !next.startsWith('--') ? next : 'HEAD';
    baseline = manifestAt(ref);
    console.log(`Comparing against the manifest at ${ref}.`);
  }
  const uploads = await planUploads(manifest, { baseline, variantsOnly: process.argv.includes('--variants-only') });
  if (process.argv.includes('--apply')) await upload(uploads);
  else console.log('Dry run only. Add --apply to upload.');
}

// Only when run directly, not when imported by sync-media.mjs.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
