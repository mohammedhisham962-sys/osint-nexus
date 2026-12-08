import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'web', 'public', 'data');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.copyFileSync(path.join(ROOT_DIR, 'data', 'categories.json'), path.join(OUT_DIR, 'categories.json'));
fs.copyFileSync(path.join(ROOT_DIR, 'data', 'tools.seed.json'), path.join(OUT_DIR, 'tools.json'));

console.log(`Synced static catalog JSON to ${OUT_DIR}`);
