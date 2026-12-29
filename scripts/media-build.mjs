import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export default function mediaDelivery() {
  return {
    name: 'leota-media-delivery',
    hooks: {
      'astro:server:setup': async ({ server }) => {
        const manifest = JSON.parse(await fs.readFile(path.join(root, 'docs/media-delivery-manifest.json'), 'utf8'));
        const assets = new Map(manifest.assets.map(asset => [asset.source, asset]));
        const remote = (process.env.MEDIA_BASE_URL || manifest.publicDevelopmentUrl).replace(/\/$/, '');
        server.middlewares.use(async (req, res, next) => {
          const asset = assets.get(req.url?.split('?')[0]);
          if (!asset) return next();
          try {
            const bytes = await fs.readFile(path.join(root, '.media-delivery', asset.delivery));
            if (hash(bytes) !== asset.deliverySha256) throw new Error('Stale media cache');
            const ext = path.extname(asset.delivery);
            const types = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.pdf': 'application/pdf' };
            res.setHeader('Content-Type', types[ext] || 'application/octet-stream');
            res.end(bytes);
          } catch {
            res.statusCode = 302;
            res.setHeader('Location', remote + asset.delivery);
            res.end();
          }
        });
      },
      'astro:build:done': async ({ dir }) => {
        const manifest = JSON.parse(await fs.readFile(path.join(root, 'docs/media-delivery-manifest.json'), 'utf8'));
        const output = fileURLToPath(dir);
        const remote = process.env.MEDIA_MODE === 'local' ? '' : (process.env.MEDIA_BASE_URL || manifest.publicDevelopmentUrl).replace(/\/$/, '');
        if (remote && new URL(remote).protocol !== 'https:') throw new Error('MEDIA_BASE_URL must use HTTPS.');
        const knownSources = new Set(manifest.assets.map(asset => asset.source));
        async function checkSources(folder) {
          for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
            const file = path.join(folder, entry.name);
            if (entry.isDirectory()) await checkSources(file);
            else if (/\.(md|mdx|json|ya?ml|ts|astro|css)$/.test(entry.name)) {
              const source = await fs.readFile(file, 'utf8');
              const refs = source.match(/\/?assets\/(?:images|files)\/[^\s"'<>\)\}\]]+\.(?:png|jpe?g|webp|gif|ico|svg|pdf)/g) || [];
              for (const ref of refs) {
                if (!knownSources.has(`/${ref.replace(/^\//, '')}`)) throw new Error(`Media manifest missing ${ref}; run scripts/prepare-media.py and upload the delivery files before publishing.`);
              }
            }
          }
        }
        await checkSources(path.join(root, 'src'));
        // Validate the complete local delivery set before changing build output.
        const files = new Map();
        if (!remote) {
          for (const asset of manifest.assets.flatMap(asset => [asset, ...(asset.variants || [])])) {
            const bytes = await fs.readFile(path.join(root, '.media-delivery', asset.delivery));
            if (hash(bytes) !== asset.deliverySha256) throw new Error(`Delivery checksum mismatch: ${asset.delivery}; rerun prepare-media.py.`);
            files.set(asset.delivery, bytes);
          }
        }
        const site = process.env.SITE_URL || 'https://herebedragons.club';
        const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const mappings = manifest.assets.map(asset => ({
          pattern: new RegExp(`(?:${escape(site)})?${escape(asset.source)}(?=[\\s"'<>?#&)\\]\\},;\\\\]|$)`, 'g'),
          target: remote ? `${remote}${asset.delivery}` : asset.delivery,
        }));
        const images = new Map(manifest.assets.filter(asset => asset.variants?.length).map(asset => [asset.delivery, asset]));
        // An image preload must offer the same candidates as the <img> it is for, or the browser
        // preloads the full-size file and then downloads a smaller one for the <img> as well.
        function matchPreloads(html) {
          const responsive = new Map();
          for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
            const src = tag.match(/\ssrc="([^"]+)"/i)?.[1];
            const srcset = tag.match(/\ssrcset="([^"]+)"/i)?.[1];
            // The first use is the one at the top of the page (a cover may reappear lower down).
            if (src && srcset && !responsive.has(src)) responsive.set(src,{ srcset, sizes: tag.match(/\ssizes="([^"]+)"/i)?.[1] });
          }
          return html.replace(/<link\b[^>]*\brel="preload"[^>]*>/gi, tag => {
            const match = /\sas="image"/i.test(tag) && !/\simagesrcset=/i.test(tag) && responsive.get(tag.match(/\shref="([^"]+)"/i)?.[1]);
            if (!match) return tag;
            return tag.replace(/\s*\/?>$/, '') + ` imagesrcset="${match.srcset}"` + (match.sizes ? ` imagesizes="${match.sizes}"` : '') + '>';
          });
        }
        function responsiveImages(html) {
          return matchPreloads(html.replace(/<img\b[^>]*>/gi, tag => {
            const src = tag.match(/\ssrc="([^"]+)"/i)?.[1];
            // Campaign heroes and the homepage header: their approximate height on phones, in vw.
            const phoneHeight = Number(tag.match(/\sdata-phone-height="([\d.]+)"/i)?.[1]);
            tag = tag.replace(/\sdata-phone-height="[^"]*"/i, '');
            const prefix = remote || site;
            const source = src?.startsWith(prefix) ? src.slice(prefix.length) : src;
            const asset = images.get(source);
            if (!asset || /\ssrcset=/i.test(tag)) return tag;
            const url = delivery => `${remote || (src.startsWith(site) ? site : '')}${delivery}`;
            const candidates = [...asset.variants.map(v => `${url(v.delivery)} ${v.dimensions[0]}w`), `${url(asset.delivery)} ${asset.dimensions[0]}w`];
            const phoneWidth = Math.round(phoneHeight * asset.dimensions[0] / asset.dimensions[1]);
            const lazy = /\sloading="lazy"/i.test(tag);
            const fixedWidth = tag.match(/\swidth="(\d+)"/i)?.[1];
            const smallFixedImage = fixedWidth && Number(fixedWidth) <= 160;
            const sizes = lazy ? 'auto, (max-width: 700px) 100vw, 1200px'
              : smallFixedImage ? `${fixedWidth}px`
              // Cropped to fill a hero taller than its own shape, an image is drawn wider than the screen.
              : phoneWidth > 100 ? `(max-width: 767px) ${phoneWidth}vw, 100vw` : '100vw';
            let attributes = ` srcset="${candidates.join(', ')}"`;
            if (!/\ssizes=/i.test(tag)) attributes += ` sizes="${sizes}"`;
            if (!/\swidth=/i.test(tag) && !/\sheight=/i.test(tag)) attributes += ` width="${asset.dimensions[0]}" height="${asset.dimensions[1]}"`;
            return tag.replace(/\s*\/?>$/, '') + attributes + '>';
          }));
        }
        async function rewrite(folder) {
          for (const entry of await fs.readdir(folder, { withFileTypes: true })) {
            const file = path.join(folder, entry.name);
            if (entry.isDirectory()) await rewrite(file);
            else if (/\.(html|xml|css|js|json)$/.test(entry.name)) {
              const original = await fs.readFile(file, 'utf8');
              let updated = original;
              for (const mapping of mappings) updated = updated.replace(mapping.pattern, match => !remote && match.startsWith(site) ? `${site}${mapping.target}` : mapping.target);
              if (entry.name.endsWith('.html')) updated = responsiveImages(updated);
              if (updated !== original) await fs.writeFile(file, updated);
            }
          }
        }
        await rewrite(output);
        // Astro copies all public images: exclude sources and unused archive files.
        await fs.rm(path.join(output, 'assets/images'), { recursive: true, force: true });
        await fs.rm(path.join(output, 'assets/files'), { recursive: true, force: true });
        for (const [url, bytes] of files) {
          const dest = path.join(output, url);
          await fs.mkdir(path.dirname(dest), { recursive: true });
          await fs.writeFile(dest, bytes);
        }
        console.log(`Media delivery: ${manifest.assets.length} assets; ${remote ? 'R2 URLs, no image copies in site artifact' : 'validated optimized local assets'}.`);
      },
    },
  };
}
