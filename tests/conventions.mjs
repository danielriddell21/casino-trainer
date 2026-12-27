// The rules a computer can check: no two functions share a name, notes point at real files, and new files are not forgotten.
// Run: node --test tests/conventions.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {stamped} from '../tools/stamp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const list = d => fs.readdirSync(path.join(root, d)).map(f => `${d}/${f}`);
const byName = (a, b) => a.localeCompare(b);
const page = read('index.html');
// loaded only when they are needed
const LATER = page.match(/<meta name="later" content="([^"]+)"/)[1].split(' ').map(a => a.split('?')[0]);

test('no two functions in the app share a name', () => {
  // career.js, friends.js and music.js keep their names to themselves
  const shared = list('js').filter(f => !['js/career.js', 'js/friends.js', 'js/music.js'].includes(f));
  const names = shared.flatMap(f => [...read(f).matchAll(/^(?:async )?function (\w+)\(/gm)].map(m => m[1]));
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});

test('index.html is only the page: every style and script is a file of its own, says what it holds, and is loaded', () => {
  assert.doesNotMatch(page, /<style|<script>/);
  const loaded = [...page.matchAll(/(?:src|href)="((?:js|css)\/[^"?]+)/g)].map(m => m[1]);
  assert.deepEqual([...list('css'), ...list('js')].filter(f => !LATER.includes(f)).sort(byName), [...loaded].sort(byName));
  assert.equal(loaded.at(-1), 'js/start.js', 'it opens the app, so it comes last');
  assert.deepEqual([...list('css'), ...list('js')].filter(f => !read(f).startsWith('/* ')), []);
});

test('every link in the notes leads to a file', () => {
  const notes = ['AGENTS.md', 'README.md', ...fs.readdirSync(path.join(root, 'docs'), {recursive: true}).filter(f => f.endsWith('.md')).map(f => path.join('docs', f))];
  const broken = notes.flatMap(f => [...read(f).matchAll(/\]\((?!https?:|#)([^)#]+)/g)].filter(m => !fs.existsSync(path.join(root, path.dirname(f), m[1]))).map(m => `${f}: ${m[1]}`));
  assert.deepEqual(broken, []);
});

test('AGENTS.md points to every page of conventions', () => {
  const agents = read('AGENTS.md');
  assert.deepEqual(fs.readdirSync(path.join(root, 'docs/conventions')).filter(f => !agents.includes(`docs/conventions/${f}`)), []);
});

test('GitHub runs every test file', () => {
  const runs = read('.github/workflows/tests.yml');
  const not = ['pw', 'app', 'season', 'cover', 'coverage', 'left-out', 'serve', 'portrait'];
  const files = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4));
  assert.deepEqual(files.filter(f => !not.includes(f) && !new RegExp(`\\b${f}\\b`).test(runs)), []);
});

test('every address carries the fingerprint of its file, or phones would keep the old one', () => {
  assert.equal(page, stamped(page), 'run: node tools/stamp.mjs');
});

test('every moment a file joins in with is one the app announces, and is described in core.js', () => {
  const code = list('js').map(read).join('\n');
  const names = re => [...new Set([...code.matchAll(re)].map(m => m[1]))].sort(byName);
  const fired = names(/\bfire\('(\w+)'/g), notes = read('js/core.js').split('const HOOKS')[0].split("hook('drawn'").at(-1);
  assert.deepEqual(names(/\bhook\('(\w+)'/g), fired);
  assert.deepEqual(fired.filter(n => !new RegExp(`\\b${n}\\b`).test(notes)), []);
});
