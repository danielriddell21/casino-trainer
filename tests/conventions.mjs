// The rules a computer can check: every file says what it holds, notes point at real files, and new files are not forgotten.
// Run: node --test tests/conventions.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {AREAS, SUITES, testsFor} from '../tools/touched.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = ['apps', 'packages'].flatMap(d => fs.readdirSync(path.join(root, d), {recursive: true}).map(f => `${d}/${f}`)).filter(f => !f.startsWith('apps/shell/public'));
const code = src.filter(f => /\.(ts|svelte)$/.test(f) && !f.endsWith('.d.ts'));
const WORKERS = ['workers/push/worker.js', 'workers/tables/room.js', 'workers/tables/worker.js'];
const byName = (a, b) => a.localeCompare(b);

test('every file says what it holds', () => {
  assert.deepEqual(src.filter(f => /\.(ts|css)$/.test(f) && !read(f).startsWith('/* ')), []);
  assert.deepEqual(src.filter(f => f.endsWith('.svelte') && !read(f).startsWith('<!-- ')), []);
});

test('no line is too long to read', () => {
  const long = f => read(f).split('\n').flatMap((l, i) => (l.length > 200 ? [`${f}:${i + 1}`] : []));
  assert.deepEqual([...src.filter(f => /\.(ts|js|svelte)$/.test(f)), ...WORKERS].flatMap(long), []);
});

const unit = f => f.split('/').slice(0, 2).join('/');
const asks = f => [...read(f).matchAll(/(?:from|import)\s*(?:\(\s*)?'([^']+)'/g)].map(m => m[1]);

test('a part never imports from another part, only from the shared packages', () => {
  const reach = f => asks(f).filter(a => (a.startsWith('.') ? unit(path.normalize(path.join(path.dirname(f), a))) !== unit(f) : a.startsWith('@casino/') && !/^@casino\/(state|ui|rules)$/.test(a)));
  const wrong = Object.fromEntries(code.map(f => [f, reach(f)]).filter(([, r]) => r.length));
  assert.deepEqual(wrong, {
    // the shell opens the parts, and parts.ts names the types of what they promise
    'apps/shell/main.ts': ['blackjack', 'roulette', 'practice', 'history', 'shop'].map(p => '@casino/' + p),
    'apps/shell/start.ts': ['@casino/career', '@casino/arcade'],
    'packages/state/parts.ts': ['shell', 'blackjack', 'roulette', 'practice', 'history', 'shop'].map(p => `../../apps/${p}/contract.ts`),
  });
  const order = ['@casino/rules', '@casino/state', '@casino/ui'];
  assert.deepEqual(code.filter(f => f.startsWith('packages/') && asks(f).some(a => order.indexOf(a) >= order.indexOf('@casino/' + f.split('/')[1]))), [], 'rules, then state, then ui: a package knows only the ones before it');
});

test('every sheet is the shared one, so all of them have the pill', () => {
  assert.deepEqual(code.filter(f => /class="(?:sheet|sgrab)"/.test(read(f))), ['packages/ui/Sheet.svelte']);
});

test('a contract holds only what someone uses', () => {
  const unused = ['shell', 'blackjack', 'roulette', 'practice', 'history', 'shop'].flatMap(p => {
    const names = [...read(`apps/${p}/contract.ts`).matchAll(/^export (?:\{ (.*) \}|const (\w+))/gm)].flatMap(m => (m[1] ?? m[2]).split(', ').map(n => n.split(' as ').at(-1)));
    const others = code.filter(f => unit(f) !== `apps/${p}`).map(read).join('\n');
    return names.filter(n => !new RegExp(String.raw`parts\.${p}\.${n.replace('$', String.raw`\$`)}\b`).test(others)).map(n => `${p}: ${n}`);
  });
  assert.deepEqual(unused, []);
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
  for (const f of src.filter(f => f.endsWith('.ts') && !/(?:\/(?:career|arcade)\/)|(?:(?:friends|music)\.ts$)/.test(f))) { // career, the arcade, friends and the music player keep theirs to themselves: tools/for-tests.ts
    for (const m of read(f).matchAll(/^(?:export )?(?:(?:async )?function\*?|class|var|let|const) (\w+)/gm)) {
      holders[m[1]] ??= [];
      holders[m[1]].push(f);
    }
  }
  assert.deepEqual(Object.entries(holders).filter(([n, l]) => l.length > 1 && n !== 'init'), []);
});

test('GitHub runs every test file', () => {
  const runs = read('.github/workflows/tests.yml');
  const not = new Set(['pw', 'app', 'season', 'cover', 'coverage', 'left-out', 'serve', 'static', 'portrait', 'finger', 'friends-table']);
  const files = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4));
  const listed = new Set(runs.match(/[\w-]+/g));
  assert.deepEqual(files.filter(f => !not.has(f) && !listed.has(f)), []);
});

test('npm test knows only tests that exist, and every one belongs to an area', () => {
  const named = new Set(AREAS.flatMap(([, tests]) => tests.split(' ')).filter(Boolean));
  assert.deepEqual([...named].filter(n => !SUITES.includes(n)), []);
  for (const machine of fs.readdirSync(path.join(root, 'apps/arcade'))) named.add(machine);
  assert.deepEqual(SUITES.filter(s => !named.has(s) && !['rules', 'live', 'parts'].includes(s)), [], 'these run only when everything does');
  assert.deepEqual(testsFor('packages/rules/rules.js'), SUITES, 'a file no area knows runs everything');
});

test('the app goes live only after the tests pass', () => {
  const live = read('.github/workflows/deploy-app.yml'), on = live.slice(live.indexOf('\non:'), live.indexOf('\npermissions:'));
  assert.match(on, /workflow_run:\n +workflows: \[Tests\]\n +types: \[completed\]\n +branches: \[trunk\]/);
  assert.doesNotMatch(on, /\bpush:/);
  assert.match(live, /workflow_run\.conclusion == 'success'/);
  assert.match(live, /workflow_run\.head_sha == github\.sha/);
  assert.match(read('.github/workflows/tests.yml'), /^name: Tests$/m);
});

test('every moment a file joins in with is one the app announces, and is described in core.ts', () => {
  const all = code.map(read).join('\n');
  const names = re => [...new Set([...all.matchAll(re)].map(m => m[1]))].sort(byName);
  const fired = names(/\bfire\('(\w+)'/g), notes = read('packages/state/core.ts').split('const HOOKS')[0].split("hook('drawn'").at(-1);
  assert.deepEqual(names(/\bhook\('(\w+)'/g), fired);
  assert.deepEqual(fired.filter(n => !new RegExp(String.raw`\b${n}\b`).test(notes)), []);
});
