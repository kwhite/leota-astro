// Prepare media, summarize what changed and show the upload plan. --apply uploads, then checks
// the public copies. Never deletes bucket objects.
//   --since REF    compare with the manifest committed at REF (default HEAD)
//   --verify-all   check every public file, not only the ones just uploaded
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { deliveryFiles, manifestAt, planUploads, readManifest, upload, verifyPublic } from './upload-media.mjs';
import { findDimensionMismatches, printDimensionMismatches } from './check-media-dimensions.mjs';

const { values: options } = parseArgs({ options: {
  apply: { type: 'boolean', default: false },
  since: { type: 'string', default: 'HEAD' },
  'verify-all': { type: 'boolean', default: false },
} });
const baseline = manifestAt(options.since); // fail on a bad ref before doing any work

const prepare = spawnSync('pnpm', ['--silent', 'media:prepare'], { stdio: 'inherit' });
if (prepare.error) throw prepare.error;
if (prepare.status !== 0) process.exit(prepare.status ?? 1);

const manifest = await readManifest();
const before = new Map(baseline.assets.map(asset => [asset.source, asset]));
const now = new Set(manifest.assets.map(asset => asset.source));
const fingerprint = asset => deliveryFiles({ assets: [asset] }).map(file => `${file.delivery} ${file.deliverySha256}`).join('\n');
const changes = {
  Added: manifest.assets.filter(asset => !before.has(asset.source)),
  Replaced: manifest.assets.filter(asset => before.has(asset.source) && before.get(asset.source).sourceSha256 !== asset.sourceSha256),
  'Same image, new delivery files': manifest.assets.filter(asset => before.get(asset.source)?.sourceSha256 === asset.sourceSha256 && fingerprint(before.get(asset.source)) !== fingerprint(asset)),
  'No longer used (bucket copies are kept)': baseline.assets.filter(asset => !now.has(asset.source)),
};
console.log(`\nChanges since the manifest at ${options.since}:`);
for (const [label, assets] of Object.entries(changes)) {
  if (!assets.length && label.startsWith('Same')) continue;
  console.log(`  ${label}: ${assets.length}`);
  for (const asset of assets) console.log(`    ${asset.source}`);
}
console.log('');
printDimensionMismatches(await findDimensionMismatches(manifest));

console.log('\nUpload plan:');
const uploads = await planUploads(manifest, { baseline });
for (const file of uploads) console.log(`  ${file.delivery} (${Math.ceil(file.deliveryBytes / 1024)} KB)`);
if (options.apply) await upload(uploads);
else console.log('Dry run: nothing uploaded. Add --apply to upload.');

const toVerify = options['verify-all'] ? deliveryFiles(manifest) : options.apply ? uploads : [];
if (toVerify.length) {
  console.log(`Checking ${toVerify.length} public files...`);
  const problems = await verifyPublic(manifest, toVerify);
  if (problems.length) {
    console.error(`${problems.length} public files do not match the manifest:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`All ${toVerify.length} public files match the manifest.`);
}
const prior = new Set(deliveryFiles(baseline).map(file => file.delivery));
if (options.apply && uploads.some(file => prior.has(file.delivery))) console.log('Visitors may see the old version of replaced images for up to an hour.');
if (options.apply) console.log('Next: commit docs/media-delivery-manifest.json.');
