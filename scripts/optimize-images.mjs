/**
 * Turns raw PNG screenshots into small WebP files for the site.
 *
 *   incoming/<folder>/<n>.png  →  public/projects/<slug>/<n>.webp
 *   incoming/hw-<slug>/<n>.png →  public/hardware/<slug>/<n>.webp
 *   incoming/me/me.png         →  public/me.webp
 *   incoming/certificates/<id>.png → public/certificates/<id>.webp (same for workshops/)
 *
 * Landscape shots are capped at 1600 px wide, portrait (phone) shots at 1400 px
 * tall. Uses WebAssembly codecs (jsquash), so it runs anywhere Node does,
 * including this PC where native image libraries are blocked.
 *
 * Usage: node scripts/optimize-images.mjs            (all folders)
 *        node scripts/optimize-images.mjs damaru     (one folder)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import decode, { init as initPng } from '@jsquash/png/decode.js';
import encode, { init as initWebp } from '@jsquash/webp/encode.js';
import resize, { initResize } from '@jsquash/resize';

const require = createRequire(import.meta.url);
const wasm = (p) => WebAssembly.compile(fs.readFileSync(require.resolve(p)));

/** Folder names used by the screenshot prompts that differ from the project slug. */
const SLUG = { innself: 'innselfpro', omicron: 'swell' };

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inDir = path.join(root, 'incoming');
const only = process.argv[2];

await initPng(await wasm('@jsquash/png/codec/pkg/squoosh_png_bg.wasm'));
await initWebp(await wasm('@jsquash/webp/codec/enc/webp_enc.wasm'));
initResize(await wasm('@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm'));

for (const folder of fs.readdirSync(inDir)) {
  if (only && folder !== only) continue;
  const slug = SLUG[folder] ?? folder;
  // incoming/me → public/ (portrait), incoming/hw-<slug> → public/hardware/<slug>,
  // incoming/certificates and incoming/workshops → public/certificates, public/workshops
  const outDir =
    folder === 'me'
      ? path.join(root, 'public')
      : folder === 'certificates' || folder === 'workshops'
        ? path.join(root, 'public', folder)
        : folder.startsWith('hw-')
        ? path.join(root, 'public', 'hardware', folder.slice(3))
        : path.join(root, 'public', 'projects', slug);
  fs.mkdirSync(outDir, { recursive: true });
  for (const file of fs.readdirSync(path.join(inDir, folder)).filter((f) => f.endsWith('.png')).sort()) {
    const src = path.join(inDir, folder, file);
    let img = await decode(fs.readFileSync(src));
    const portrait = img.height > img.width;
    const scale = portrait ? Math.min(1, 1400 / img.height) : Math.min(1, 1600 / img.width);
    if (scale < 1) {
      img = await resize(img, { width: Math.round(img.width * scale), height: Math.round(img.height * scale), method: 'lanczos3' });
    }
    const out = await encode(img, { quality: 78, method: 6 });
    const dest = path.join(outDir, file.replace(/\.png$/, '.webp'));
    fs.writeFileSync(dest, Buffer.from(out));
    const kb = (n) => `${Math.round(n / 1024)} KB`;
    console.log(`${folder}/${file} → ${path.relative(root, dest)}  ${img.width}×${img.height}  ${kb(fs.statSync(src).size)} → ${kb(out.byteLength)}`);
  }
}
