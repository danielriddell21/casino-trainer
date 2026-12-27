// The rules a computer can check: every file says what it holds, notes point at real files, and new files are not forgotten.
// Run: node --test tests/conventions.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = fs.readdirSync(path.join(root, 'src'), {recursive: true}).map(f => 'src/' + f);
const byName = (a, b) => a.localeCompare(b);

test('every file says what it holds', () => {
  assert.deepEqual(src.filter(f => /\.(ts|css)$/.test(f) && !read(f).startsWith('/* ')), []);
  assert.deepEqual(src.filter(f => f.endsWith('.svelte') && !read(f).startsWith('<!-- ')), []);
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

test('no two files share a name at the top, or the tests would reach the wrong one', () => {
  const holders = {};
  for (const f of src.filter(f => /\.ts$/.test(f) && !/(?:\/career\/)|(?:friends\.ts$)/.test(f))) { // career and friends keep theirs to themselves: tools/for-tests.ts
    for (const m of read(f).matchAll(/^(?:export )?(?:(?:async )?function\*?|class|var|let|const) (\w+)/gm)) (holders[m[1]] ??= []).push(f);
  }
  assert.deepEqual(Object.entries(holders).filter(([n, l]) => l.length > 1 && n !== 'init'), []);
});

test('GitHub runs every test file', () => {
  const runs = read('.github/workflows/tests.yml');
  const not = ['pw', 'app', 'season', 'cover', 'coverage', 'left-out', 'serve', 'static', 'portrait'];
  const files = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4));
  assert.deepEqual(files.filter(f => !not.includes(f) && !new RegExp(`\\b${f}\\b`).test(runs)), []);
});

test('every moment a file joins in with is one the app announces, and is described in core.ts', () => {
  const code = src.filter(f => /\.(ts|svelte)$/.test(f)).map(read).join('\n');
  const names = re => [...new Set([...code.matchAll(re)].map(m => m[1]))].sort(byName);
  const fired = names(/\bfire\('(\w+)'/g), notes = read('src/shared/core.ts').split('const HOOKS')[0].split("hook('drawn'").at(-1);
  assert.deepEqual(names(/\bhook\('(\w+)'/g), fired);
  assert.deepEqual(fired.filter(n => !new RegExp(`\\b${n}\\b`).test(notes)), []);
});
