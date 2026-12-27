// The built app served over http, as GitHub Pages does it: `page` is the address of the app. Build it first: npm run build:test. From a file, Chromium can lose on a reload what was just saved.
import fs from 'node:fs';
import path from 'node:path';
import {root, serve} from './static.mjs';

export {root};
export const built = path.join(root, 'dist-test');

// tests of an old build say nothing about the code
const newest = d => Math.max(...fs.readdirSync(path.join(root, d), {recursive: true, withFileTypes: true}).filter(f => f.isFile()).map(f => fs.statSync(path.join(f.parentPath, f.name)).mtimeMs));
const made = fs.existsSync(path.join(built, 'index.html')) ? fs.statSync(path.join(built, 'index.html')).mtimeMs : 0;
if (made < Math.max(newest('src'), newest('public'), fs.statSync(path.join(root, 'index.html')).mtimeMs, fs.statSync(path.join(root, 'rules.js')).mtimeMs)) throw new Error('dist-test/ is missing or older than the code. Run: npm run build:test');

// a file that loads later, by the name of its source: chunk('career') is assets/career-1a2b3c4d.js
export const chunk = name => 'assets/' + fs.readdirSync(path.join(built, 'assets')).find(f => f.startsWith(name + '-') && f.endsWith('.js'));
export const page = await serve(built);
