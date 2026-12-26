// Downloads the Material Symbols Outlined SVGs actually used by this project
// into img/M3-icons/, so the app does not need the Google Fonts icon font.
// The icon set is discovered by scanning *.html and src/**/*.js for
//   icon="name" / trailing-icon="name" / selected-icon="name" / name="name"
//   .icon = 'name'  and  icon: 'name'  and  ['value', label, 'icon_name']
// (the last covers the segmented-button option tuples in settings-main.js).
// Stale SVGs for icons no longer used are removed. Non-fatal: a failed
// download only warns, so `npm run build` still succeeds offline.
// Run with: node scripts/download-m3-icons.js  (npm run icons)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'img', 'M3-icons');
const BASE = 'https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsoutlined';

const PATTERNS = [
  // icon="name", trailing-icon="name", selected-icon="name", md-icon name="name"
  /\b(?:icon|trailing-icon|selected-icon|name)\s*=\s*["']([a-z][a-z0-9_]*)["']/g,
  // btn.icon = 'name'
  /\.icon\s*=\s*["']([a-z][a-z0-9_]*)["']/g,
  // icon: 'name'
  /\bicon\s*:\s*["']([a-z][a-z0-9_]*)["']/g,
  // ['value', label, 'icon_name'] — third element of an option tuple
  /,\s*["']([a-z][a-z0-9_]{2,})["']\s*\]/g,
];

// Only scan the app shell and the app code — not this script itself
// (its comments contain example patterns) or generated output.
const NOT_ICONS = new Set(['viewport', 'description']);
function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', 'dist', '.git', 'img', 'scripts'].includes(entry.name)) collectFiles(p, out);
    } else if (/\.(html|js)$/.test(entry.name)) out.push(p);
  }
  return out;
}

const needed = new Set();
for (const file of collectFiles(root)) {
  const text = fs.readFileSync(file, 'utf-8');
  PATTERNS.forEach((re, i) => {
    for (const [, name] of text.matchAll(re)) {
      // The tuple pattern is heuristic: require an underscore to avoid
      // picking up ordinary array strings.
      if (i === PATTERNS.length - 1 ? name.includes('_') : !NOT_ICONS.has(name)) needed.add(name);
    }
  });
}

// Icons rendered internally by material-components (dialog close, menu
// checkmarks, ...): scan the library's dist chunks for literal
// <md-icon name="..."> usages, like ../maps does.
const mcDir = path.join(root, 'node_modules', '@francofantomius', 'material-components', 'dist', 'chunks');
if (fs.existsSync(mcDir)) {
  for (const file of fs.readdirSync(mcDir).filter(f => f.endsWith('.js'))) {
    const text = fs.readFileSync(path.join(mcDir, file), 'utf-8');
    for (const [, name] of text.matchAll(/<md-icon\s[^>]*\bname=["']([a-z][a-z0-9_]*)["']/g)) needed.add(name);
  }
}
const icons = [...needed].sort();
console.log(`[icons] found ${icons.length} icon(s) in use: ${icons.join(', ')}`);

fs.mkdirSync(outDir, { recursive: true });
let failed = 0;
for (const name of icons) {
  const dest = path.join(outDir, `${name}.svg`);
  if (fs.existsSync(dest)) continue;
  try {
    const res = await fetch(`${BASE}/${name}/default/24px.svg`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // The Google SVGs have no fill; make them inherit the host's color.
    const svg = (await res.text()).replace(/<svg\s/, '<svg fill="currentColor" ');
    fs.writeFileSync(dest, svg);
  } catch (e) {
    failed++;
    console.warn(`[icons] skipped ${name}: ${e.message}`);
  }
}
// Prune SVGs for icons no longer used.
for (const file of fs.readdirSync(outDir)) {
  if (file.endsWith('.svg') && !icons.includes(file.slice(0, -4))) fs.unlinkSync(path.join(outDir, file));
}
console.log(`[icons] ${icons.length - failed}/${icons.length} Material Symbols Outlined SVGs ready in img/M3-icons/.`);
