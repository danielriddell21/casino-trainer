// How the parts are joined in what goes live: the page names every file there is, each part asks only for shared names, and there is one Svelte.
// Run: npm run build && node --test tests/parts.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {root} from './static.mjs';

const dist = path.join(root, 'dist'), files = fs.readdirSync(path.join(dist, 'assets')).sort();
const page = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const read = f => fs.readFileSync(path.join(dist, 'assets', f), 'utf8');
const names = JSON.parse(page.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports;

test('the page names every file, so a phone keeps all of them, in versions that match', () => {
  const named = new Set([...page.matchAll(/assets\/([\w.-]+\.(?:js|css))/g)].map(m => m[1]));
  assert.deepEqual(named, new Set(files));
});

test('every name a part asks for is on the page', () => {
  const asked = files.filter(f => f.endsWith('.js')).flatMap(f => [...read(f).matchAll(/(?:from|import)\s*(?:\(\s*)?["'`]((?:@casino\/|svelte)[\w/-]*)["'`]/g)].map(m => m[1]));
  assert.ok(asked.length > 30);
  assert.deepEqual([...new Set(asked)].filter(n => !names[n]), []);
});

test('there is one Svelte, in files of its own', () => {
  const holds = files.filter(f => f.endsWith('.js') && read(f).includes('https://svelte.dev/e/'));
  const svelte = new Set(Object.entries(names).filter(([n]) => n.startsWith('svelte')).map(([, f]) => path.basename(f)));
  const theirs = new Set([...svelte].flatMap(f => [f, ...[...read(f).matchAll(/["']\.\/([\w.-]+\.js)["']/g)].map(m => m[1])]));
  assert.ok(holds.length > 0);
  assert.deepEqual(holds.filter(f => !theirs.has(f)), []);
});
