// The rules a computer can check: no two functions share a name, notes point at real files, and new files are not forgotten.
// Run: node --test tests/conventions.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const app = read('index.html');

test('no two functions in the app share a name', () => {
  const KNOWN = ['pct']; // docs/ideas/tidy-the-code.md: goes when the side bet hints are fixed
  const names = [...app.matchAll(/^(?:async )?function (\w+)\(/gm)].map(m => m[1]);
  const twice = names.filter((n, i) => names.indexOf(n) !== i);
  assert.deepEqual(twice.filter(n => !KNOWN.includes(n)), []);
  assert.deepEqual(KNOWN.filter(n => !twice.includes(n)), [], 'fixed: take it off the list');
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

test('offline mode keeps every script', () => {
  const kept = read('sw.js');
  assert.deepEqual(fs.readdirSync(root).filter(f => f.endsWith('.js') && f !== 'sw.js' && !kept.includes(`'${f}'`)), []);
});
