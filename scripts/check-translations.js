// Checks that every translations/*.json file is in sync with en.json:
// same key set, and every value a non-empty string.
// Run with: node scripts/check-translations.js  (npm run check:i18n)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'translations');

if (!fs.existsSync(dir)) {
  console.log('No translations/ directory — nothing to check.');
  process.exit(0);
}

const files = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
if (!files.includes('en.json')) {
  console.error('translations/en.json is missing — cannot check sync.');
  process.exit(1);
}

const load = (file) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
  } catch (e) {
    console.error(`${file}: invalid JSON — ${e.message}`);
    process.exit(1);
  }
};

const reference = load('en.json');
const refKeys = Object.keys(reference);
let outOfSync = 0;

for (const file of files) {
  if (file === 'en.json') continue;
  const dict = load(file);
  const keys = Object.keys(dict);
  const missing = refKeys.filter(k => !(k in dict));
  const extra = keys.filter(k => !(k in reference));
  const invalid = keys.filter(k => typeof dict[k] !== 'string' || !dict[k].trim());
  console.log(`${file}: ${keys.length} key(s)`);
  if (missing.length) { console.error(`  missing: ${missing.join(', ')}`); outOfSync++; }
  if (extra.length) { console.error(`  extra: ${extra.join(', ')}`); outOfSync++; }
  if (invalid.length) { console.error(`  empty/non-string values: ${invalid.join(', ')}`); outOfSync++; }
}

if (outOfSync) {
  console.error('Translations are NOT in sync with en.json.');
  process.exit(1);
}
console.log(`Translations in sync: ${files.length - 1} locale(s) match en.json (${refKeys.length} keys).`);
