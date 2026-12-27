// Puts the fingerprint of every style and script behind its address in index.html, such as js/shop.js?v=1a2b3c4d5e.
// A phone keeps a file for as long as its address stays the same, so run this after changing one: node tools/stamp.mjs
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAGE = path.join(root, 'index.html');

export function print(file) {
  return createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex').slice(0, 10);
}
export function stamped(html) {
  return html.replace(/((?:js\/|css\/)[\w-]+\.(?:js|css)|\brules\.js)(?:\?v=\w+)?/g, (_, file) => `${file}?v=${print(file)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fs.writeFileSync(PAGE, stamped(fs.readFileSync(PAGE, 'utf8')));
