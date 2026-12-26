// Generates the PWA `shortcuts` icons as PNGs from the local Material
// Symbols SVGs in img/M3-icons/ (same icons as the bottom navigation bar).
// Each PNG is a white glyph on the app's theme colour (#6750a4), rendered
// at 192x192 and 512x512. Run with: node scripts/generate-shortcut-icons.js
// (npm run icons:shortcuts). Wired into `npm run build` after the M3 icon
// download, so the SVGs are present.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'img', 'shortcuts');
const THEME = '#6750a4';

// Bottom-bar order: calculate, functions, settings (see *.html).
const SHORTCUTS = [
  { name: 'calculate', svg: 'calculate.svg' },
  { name: 'functions', svg: 'functions.svg' },
  { name: 'settings', svg: 'settings.svg' },
];

const SIZES = [
  { size: 192, glyph: 112, pad: 40 },
  { size: 512, glyph: 300, pad: 106 },
];

fs.mkdirSync(outDir, { recursive: true });

for (const { name, svg } of SHORTCUTS) {
  const src = path.join(root, 'img', 'M3-icons', svg);
  if (!fs.existsSync(src)) {
    console.warn(`[shortcuts] skipped ${name}: ${svg} missing (run npm run icons first)`);
    continue;
  }
  // The SVGs use fill="currentColor"; pin a white glyph for the launcher.
  const whiteSvg = fs.readFileSync(src, 'utf-8')
    .replace(/fill="currentColor"/g, 'fill="#ffffff"');
  for (const { size, glyph, pad } of SIZES) {
    const dest = path.join(outDir, `${name}_${size}.png`);
    await sharp(Buffer.from(whiteSvg))
      .resize(glyph, glyph)
      .toBuffer()
      .then((icon) => sharp({
        create: { width: size, height: size, channels: 4, background: THEME },
      }).composite([{ input: icon, left: pad, top: pad }]).png().toFile(dest));
    console.log(`[shortcuts] wrote ${path.relative(root, dest)} (${size}x${size})`);
  }
}
