# Current-site media delivery

The initial rollout covered 117 images. The completed published-content migration now references 462 source assets (see the latest batch below). PNG artwork uses quality-90 WebP; transparent PNGs use exact lossless WebP. Existing JPEG/WebP, animation and favicon assets are retained, and conversions larger than their source are discarded. Original files remain untouched.

That initial delivery set was 52.19 MiB instead of 202.47 MiB, a 74.2% reduction. The animated `jrpgart-logo.gif` accounts for 11.74 MiB and remains unchanged. Responsive WebP candidates are generated at 320, 640, 960, 1280 and 1920 pixels wide, only below each original width and only when smaller than its full-size delivery file. Animated assets remain unchanged.

Each page preloads only the image it shows at the top (home cover, post or page hero, archive cover), passed to the layout as `preloadImage`; pages without one preload nothing. The share image (`og:image`) is separate and still falls back to the site cover. The build gives each image preload the same `imagesrcset`/`imagesizes` as its `<img>`, so the browser fetches one candidate instead of the full-size file plus a smaller one.

## Cloudflare setup before deployment

Set the **build environment variable** `MEDIA_BASE_URL` to:

```
https://media.herebedragons.club
```

This is a public address and does not need encryption. The existing build/deploy commands remain `pnpm build` and `npx wrangler deploy`. The build uses the tracked manifest to rewrite image references, including feeds and lightbox links, and excludes image copies from the site artifact. A fresh checkout can build with this variable without restoring local source images.

The custom domain is connected directly to bucket `leota-media`. Keep the original r2.dev endpoint enabled during rollout so existing deployments continue working. No R2 credentials belong in the site build.

## Updating media

1. Restore/add the original images under their existing `public/assets/images/` paths locally, preserving the separate backup.
2. With Python, Pillow supporting WebP and `cwebp`, run `pnpm media:prepare`. This generates ignored `.media-delivery/` files and updates `docs/media-delivery-manifest.json`. The manifest records source/delivery paths, checksums, dimensions, settings and usages.
3. Run `node scripts/upload-media.mjs` to inspect the upload plan, then `node scripts/upload-media.mjs --apply` to upload. The uploader uses the local AWS CLI profile `leota-r2`, validates each checksum, uploads only manifest objects, and never deletes bucket objects.
4. Commit content, code and manifest changes after validating the build. Keep bulk originals and `.media-delivery/` outside Git. Upload before deploying references to newly added files.

### Shortcut for adding or replacing images

With Pillow and `cwebp` installed (`brew install pillow webp`):

```sh
pnpm media:sync          # prepares, then shows what changed and what would be uploaded
pnpm media:sync --apply  # does the same, uploads, then checks the public copies
```

Then commit the manifest. Without `--apply` nothing is uploaded; bucket objects are never deleted either way, including those of images listed as no longer used. The command:

- runs `media:prepare` and stops if it fails;
- lists source images added, replaced and no longer used since the manifest committed at `HEAD`;
- reports frontmatter `width`/`height` values that differ from the real image (`pnpm media:check-sizes` runs only this check, and changes nothing);
- validates every local delivery file and lists the files to upload;
- with `--apply`, uploads them and downloads each public copy to compare its checksum with the manifest. A mismatch ends the command with an error.

Run it *before* committing the manifest, because that commit is what it compares against. If the manifest is already committed, pass the earlier commit: `pnpm media:sync --since HEAD~1 --apply`. Add `--verify-all` to check every public file instead of only the new ones (this downloads the whole delivery set).

The separate steps still work: `pnpm media:prepare`, then `pnpm media:upload` (dry run) or `pnpm media:upload --apply`.

### How preparation avoids repeated work

`media:prepare` prefers Homebrew's `python3`, since the system Python lacks Pillow. It processes images in parallel, leaving four cores free (at most eight images at once); `pnpm media:prepare --jobs 2` or `MEDIA_JOBS=2` lowers that.

Every source and every reused delivery file is still checksummed on each run. A file is reused only when the source checksum, conversion settings and its own checksum all match an earlier run, which decoded and checked it when it was made. Anything else is converted again. Earlier results come from the manifest and from `.media-delivery/.prepare-cache.json`, a local, ignored file that also remembers conversions discarded for not being smaller. Deleting that file is safe; the next run only takes longer.

The manifest does not depend on the order images finish in, and is left untouched when nothing changed.

### Manifest conflicts between branches

Don't merge the manifest by hand. With the originals of both branches present, take either side and regenerate it once the content is merged:

```sh
git checkout --theirs docs/media-delivery-manifest.json
pnpm media:prepare
```

The result depends only on the merged content and the images.

Objects use a one-hour cache policy because their names are stable rather than content-addressed. Updated objects may take that long to refresh in clients. Preparation checks source integrity and verifies output decoding, dimensions, and exact transparent-image pixels. The build rejects newly referenced media absent from the manifest.

People, scoundrel and character entries don't need `width`/`height`: the build takes them from the manifest. `Gallery` and `ContentImage` still need them. `pnpm dev` doesn't add missing sizes; portraits keep their 2:3 frame through CSS.

## Local previews and validation

Fresh checkouts work online with `pnpm dev` and `pnpm build`: the manifest's public R2 URL is the default, and `MEDIA_BASE_URL` can override it. Development serves checksum-valid optimized cache files first and redirects missing/stale files to R2. Original backup files are not required.

For offline media, run once while connected:

```sh
node scripts/download-media.mjs
```

This downloads only the manifest's optimized images, responsive variants and PDFs into ignored `.media-delivery/` (about 270 MiB currently). No credentials are needed. Downloads are checksum-verified; rerunning skips valid files and fetches new/changed ones. Restart development after manifest changes. Delete `.media-delivery/` whenever you no longer need the cache.

For a build with bundled cached media:

```sh
MEDIA_MODE=local pnpm build
pnpm preview
```

Local mode requires the complete cache and checks every file's checksum. This provides offline media; Astro's separate Google font integration may still require an initial connected run/cache, so a brand-new checkout is not guaranteed to build completely offline. Responsive-media validation uses the same `MEDIA_MODE` and `MEDIA_BASE_URL` settings as the build.

Both local and R2 builds passed with 42 pages. Generated references and XML feeds were checked; all uploaded object names and sizes matched the manifest, and six representative public downloads matched SHA-256 checksums. The quality decision is documented in [media-optimization-pilot.md](media-optimization-pilot.md).


## Responsive images

The preparation manifest includes each smaller candidate's path, checksum, byte count and dimensions. The build adds native `srcset` to matching HTML images while preserving `src`, full-size anchors, downloads, captions and existing dimensions. Lazy images use `sizes="auto"` with a viewport fallback; the browser selects for the rendered layout and display density. Eager hero images use the viewport width. Existing hand-authored `srcset`/`sizes` are preserved. Feeds and social image metadata retain full-size URLs. CSS background images remain full-size.

For a rollout that only adds responsive files, `node scripts/upload-media.mjs --variants-only --apply` uploads candidates without replacing the existing full-size objects. Normal uploads include both. After either local or R2 builds, run `node scripts/tests/responsive-media.mjs` with the same `MEDIA_BASE_URL` setting as the build to validate candidates and full-size links.

Native sizing reference: [MDN image sizes](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/sizes). The new files add storage; they reduce bytes downloaded per image rather than shrinking the entire bucket.

For subsequent content migrations, `--changed-since /path/to/previous-manifest.json` uploads only delivery paths whose checksums differ from that previous manifest. Save the baseline before preparing media; this option assumes that baseline was already uploaded. All local files are still validated.

## PDF downloads

Referenced PDF files under `public/assets/files/` are preserved byte-for-byte, inventoried and uploaded alongside images. They receive `application/pdf` and attachment headers on R2. The build rewrites their links with `MEDIA_BASE_URL`; remote builds exclude bundled document copies, while local builds copy validated delivery files. Images retain their existing responsive behavior. Originals remain outside Git.

## City of Mist Prologue batch (2026-10-06)

Optimization continues with each content batch; the full unmigrated archive is not prepared/uploaded. This batch adds 40 referenced source images (116.96 MiB), 20.40 MiB of full-size delivery images and 144 responsive variants. All 184 new objects are uploaded to R2; three representative public downloads match their checksums. Original backup/public files remain unchanged and outside Git. The current manifest covers 198 source assets and 683 delivery files (about 152 MiB including variants/PDFs). Six source assets no longer referenced after tag cleanup leave the manifest; no bucket objects are deleted.

The build passes with 58 pages. Media checks validate 357 responsive occurrences, 212 full-size links and all 683 delivery checksums. See `com-prologue-migration.json` for content/media provenance.

## City of Mist Season One batch (2026-10-06)

Adds 47 referenced source images (23.13 MiB), 4.86 MiB of full-size delivery images and 140 responsive variants. All 187 new objects uploaded to R2; three representative public downloads match their checksums. Current manifest covers 245 source assets and 870 delivery files. Build: 71 pages; media checks cover 503 responsive occurrences, 274 full-size links and 870 checksums. Original files remain untouched and outside Git.


## Freaky Gray Company Arc 1 batch (2026-10-06)

Kat requested removal of both Arc 1 covers for consistency. The two optimized full-size files and seven responsive variants were deleted from R2 (nine confirmed deletions); the covers are absent from article metadata and the delivery manifest. Original backup/public images remain intact. Current manifest: 245 source assets and 870 delivery files. Build: 111 pages; media checks cover 657 responsive occurrences, 354 full-size links and 870 checksums.


## Freaky Gray Company Arc 2 batch (2026-10-06)

Adds 110 referenced source images (163.09 MiB), 30.73 MiB of full-size delivery images and 386 responsive variants. Current manifest: 355 source assets and 1,366 delivery files. Production build: 144 pages; media checks cover 999 responsive occurrences, 502 full-size links and 1,366 checksums. Original backup/public files remain unchanged; no bucket objects are deleted. See `fgc-arc-two-migration.json` for upload and public checksum verification.

All 496 new Arc 2 delivery files are uploaded to R2; three representative public downloads match SHA-256 checksums.


## The Chosen Season 1 batch (2026-10-06)

Adds 22 source covers (33.46 MiB), 2.81 MiB of full-size delivery images and 88 responsive variants. Current manifest: 377 source assets and 1,476 delivery files. Build: 167 pages; media checks cover 1,188 responsive occurrences, 548 full-size links and 1,476 checksums. Original backup/public images remain unchanged; no bucket objects are deleted. See `chosen-season-one-migration.json` for provenance and upload verification.

All 110 new Season 1 delivery files are uploaded to R2; three representative public downloads match SHA-256 checksums.


## The Chosen Season 2 batch (2026-10-06)

Adds 23 images (40,225,134 source bytes; 3,594,116 full-size delivery bytes), 13 unchanged PDFs (675,497 bytes) and 92 responsive variants. All 128 new objects uploaded to R2. All 13 public PDFs and three representative image downloads match checksums; PDF content types and attachment headers verified. Manifest: 413 source assets and 1,604 delivery files. Build: 191 pages; media checks cover 1,390 responsive occurrences, 610 full-size links and 1,604 checksums. Originals remain unchanged; no bucket objects deleted.


## The Chosen Season 3 batch (2026-10-06)

Adds 23 covers (45,892,639 source bytes; 4,462,010 full-size delivery bytes), 92 responsive variants and one unchanged PDF (44,531 bytes). All 116 new objects uploaded to R2; the public PDF and three representative image downloads match SHA-256 checksums. PDF content type and attachment headers verified. Manifest: 437 source assets and 1,720 delivery files (about 270 MiB). Build: 217 pages; media checks cover 1,599 responsive occurrences, 663 full-size links and 1,720 checksums. Original files remain unchanged; no bucket objects deleted.

## Final published pages (2026-10-06)

City of Mist Characters and RPG Consent Checklist add 25 local image sources and 85 active delivery files, uploaded to R2 after checksum validation. The manifest now covers 462 source assets and 1,805 delivery files, totaling 289,680,515 bytes (about 276.3 MiB, including responsive variants). Original Unsplash covers remain external. The R2 production build passes with 219 pages; responsive-media checks verify 1,626 responsive occurrences and 691 full-size links. See `remaining-pages-migration.json` and `link-audit.json` for audit scope and remaining live checks.

Kat’s replacement checklist header (`candela.png`, 1,481,222 bytes) is delivered as a 137,372-byte quality-90 WebP plus four responsive variants. All five public files match their checksums. The former header’s four bucket objects and local site copies were removed at her request; the source backup is untouched.

## Custom media domain (2026-10-06)

Kat connected `media.herebedragons.club` to `leota-media`. The manifest default and saved Cloudflare production build variable now use `https://media.herebedragons.club`. The 219-page build, internal-link audit and all 1,805 local delivery-file checksums pass. Header, responsive image and PDF downloads through the custom domain match checksums; PDF attachment headers pass. No objects were moved or re-uploaded. Merge the media-domain PR to roll out the repository default; keep the old r2.dev endpoint enabled until the resulting deployment is verified.
