// Report frontmatter image entries whose width/height differ from the real image. Changes nothing.
import fs from 'node:fs/promises';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';
import { readManifest } from './upload-media.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

export async function findDimensionMismatches(manifest) {
  const actual = new Map(manifest.assets.map(asset => [asset.source, asset.dimensions]));
  const mismatches = [];
  function visit(value, file) {
    if (!value || typeof value !== 'object') return;
    const real = typeof value.image === 'string' && actual.get(`/${value.image.replace(/^\//, '')}`);
    const written = [value.width, value.height];
    if (real && written.some((size, i) => size !== undefined && size !== real[i])) {
      mismatches.push({ file, name: value.name || value.title, image: value.image, written, real });
    }
    for (const child of Object.values(value)) visit(child, file);
  }
  const folder = path.join(root, 'src/content');
  for (const name of (await fs.readdir(folder, { recursive: true })).sort()) {
    const extension = path.extname(name);
    if (!['.md', '.mdx', '.yaml', '.yml'].includes(extension)) continue;
    const text = await fs.readFile(path.join(folder, name), 'utf8');
    const yaml = extension.startsWith('.md') ? text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] : text;
    if (yaml) visit(load(yaml), path.join('src/content', name));
  }
  return mismatches;
}

export function printDimensionMismatches(mismatches) {
  if (!mismatches.length) return console.log('Image sizes in frontmatter: all match.');
  console.log(`Image sizes in frontmatter: ${mismatches.length} do not match the real image.`);
  let file;
  for (const item of mismatches) {
    if (item.file !== file) console.log(`  ${file = item.file}`);
    console.log(`    ${item.name || item.image}: says ${item.written.map(size => size ?? '?').join('x')}, image is ${item.real.join('x')}`);
  }
}

// Only when run directly, not when imported by sync-media.mjs.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) printDimensionMismatches(await findDimensionMismatches(await readManifest()));
