// How much of the app the tests run: node tests/coverage.mjs (about 10 minutes; name suites to run only those).
// It counts code, not lines, because one line here can hold a whole screen. Every gap goes in the file it names at the end.
// It fails if a function never runs, an area is under 95%, or the code that handles money and saves is under 100%. What may be missed is in left-out.mjs.
// Add --areas to see each part of a file.
// To read what is already in a folder (tests run with COVER=folder and NODE_V8_COVERAGE=folder/node): COVER=folder node tests/coverage.mjs --read
// The browser runs the built app, so what ran there is put back on the files in apps/ and packages/ through the build's source maps.
// Drawings and other data count as run once their file loads, so the number of functions never run matters as much as the percentage.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {decode} from '@jridgewell/sourcemap-codec';
import {paint} from './cover.mjs';
import {LEFT_OUT, MONEY} from './left-out.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NODE_FILES = ['workers/push/worker.js', 'workers/tables/worker.js', 'workers/tables/room.js'];
const RULES = 'packages/rules/rules.js';
const FILES = [RULES, ...['apps', 'packages'].flatMap(d => fs.readdirSync(path.join(root, d), {recursive: true}).map(f => d + '/' + f)).filter(f => /\.(ts|svelte)$/.test(f)).sort((a, b) => a.localeCompare(b)), ...NODE_FILES];
const NODE = ['tests/rules.mjs', 'workers/push/test.mjs', 'workers/tables/test.mjs'];
// Not measured: the helpers, and those that only look at the layout, which counting makes several times slower
const TOOLS = new Set(['pw', 'app', 'season', 'cover', 'coverage', 'left-out', 'serve', 'static', 'live', 'parts', 'portrait', 'landscape', 'explain', 'finger', 'friends-table']);
const pages = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)).filter(f => !TOOLS.has(f) && !['rules', 'conventions'].includes(f));
const read = process.argv[2] === '--read' && path.resolve(process.env.COVER);
const asked = read ? [] : process.argv.slice(2).filter(s => s !== '--areas');
const suites = [...pages.map(s => `tests/${s}.mjs`), ...NODE];
const queue = read ? [] : suites.filter(f => !asked.length || asked.some(s => f === s || f === `tests/${s}.mjs`));
const dir = read || fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-')), node = path.join(dir, 'node');

const TARGET = 0.95;
const failed = [];
const run = file => new Promise(done => {
  const p = spawn(process.execPath, [file], {cwd: root, env: {...process.env, COVER: dir, NODE_V8_COVERAGE: node}});
  let log = '';
  p.stdout.on('data', d => { log += d; });
  p.stderr.on('data', d => { log += d; });
  p.on('close', code => {
    console.log(code ? '✗' : '✓', file);
    if (code) { failed.push(file); console.log(log.slice(-1500)); }
    done();
  });
});
const worker = async () => { while (queue.length) await run(queue.shift()); };
await Promise.all(Array.from({length: Math.max(1, os.cpus().length >> 1)}, worker));

const text = Object.fromEntries(FILES.map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]));
const starts = Object.fromEntries(FILES.map(f => { let at = 0; return [f, text[f].split('\n').map(l => { const s = at; at += l.length + 1; return s; })]; }));

// The maps still say where the files are from the folder each part was built in, .parts/test/<part>/assets
const parts = path.join(root, '.parts/test/part/assets');

// Where each character of a built file came from: which of FILES, and how far into it. -1 is the app's libraries, and what the test build adds
function origins(name, source) {
  const map = JSON.parse(fs.readFileSync(path.join(built, name + '.map'), 'utf8'));
  const ids = map.sources.map(s => FILES.indexOf(path.relative(root, path.resolve(parts, s))));
  const file = new Int16Array(source.length).fill(-1), at = new Int32Array(source.length);
  let pos = 0;
  decode(map.mappings).forEach(marks => {
    const end = source.indexOf('\n', pos) + 1 || source.length;
    marks.forEach(([col, src, line, c], i) => {
      const to = Math.min(end, pos + (marks[i + 1]?.[0] ?? end - pos));
      if (src !== undefined && ids[src] >= 0) { file.fill(ids[src], pos + col, to); at.fill(starts[FILES[ids[src]]][line] + c, pos + col, to); }
    });
    pos = end;
  });
  for (const m of source.matchAll(/^(?:Object\.defineProperty\(globalThis,|for \(const k of Object\.keys\(Object\.getOwnPropertyDescriptors\(app\)|globalThis\.Rules = )[\s\S]*?^\}\)?;/gm)) file.fill(-1, m.index, m.index + m[0].length); // tools/for-tests.ts
  return {file, at};
}
const built = path.join(root, 'dist-test/assets');
const chunks = fs.readdirSync(built).filter(f => fs.existsSync(path.join(built, f + '.map'))).map(f => ({name: f, source: fs.readFileSync(path.join(built, f), 'utf8')}));
const seen = new Map();
function merge(key, source, from, ran, fns) {
  const s = seen.get(key) ?? {source, from: from(), ran: new Uint8Array(source.length), fns: {}};
  seen.set(key, s);
  for (let i = 0; i < ran.length; i++) s.ran[i] |= ran[i];
  for (const [k, f] of Object.entries(fns)) s.fns[k] = {name: f.name, end: f.end, ran: f.ran || !!s.fns[k]?.ran};
}
const rules = new Uint8Array(text[RULES].length); // what ran of rules.js outside a browser
let lost = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  lost += r.lost;
  for (const s of r.scripts) {
    const c = chunks.find(c => c.source === s.source);
    if (c) merge(c.name, s.source, () => origins(c.name, s.source), Buffer.from(s.ran, 'base64'), s.fns);
  }
}
for (const f of fs.existsSync(node) ? fs.readdirSync(node) : []) {
  for (const s of JSON.parse(fs.readFileSync(path.join(node, f), 'utf8')).result) {
    // the reminders test runs a copy of its Worker with more exports at the end
    const file = NODE_FILES.find(n => s.url === 'file://' + path.join(root, n)) ?? (/ct-worker-/.test(s.url) ? 'workers/push/worker.js' : undefined);
    if (s.url === 'file://' + path.join(root, RULES)) paint(s.functions, rules.length).forEach((x, i) => { rules[i] |= x; });
    if (file) merge(file, text[file], () => ({file: new Int16Array(text[file].length).fill(FILES.indexOf(file)), at: Int32Array.from(text[file], (_, i) => i)}), paint(s.functions, text[file].length), Object.fromEntries(s.functions.map(x => [x.ranges[0].startOffset, {name: x.functionName, end: x.ranges[0].endOffset, ran: x.ranges[0].count > 0}])));
  }
}

for (const s of seen.values()) {
  const same = i => s.from.file[i] === FILES.indexOf(RULES) && rules[s.from.at[i]];
  for (let i = 0; i < s.ran.length; i++) if (same(i)) s.ran[i] = 1;
  for (const [k, f] of Object.entries(s.fns)) if (same(+k)) f.ran = true;
}

// Code left out on purpose counts as neither run nor missed. An entry that no longer matches the app has to go
const wrong = [], skip = Object.fromEntries(FILES.map(f => [f, new Uint8Array(text[f].length)]));
for (const [file, from, to, why] of LEFT_OUT) {
  const a = text[file].indexOf(from), b = a < 0 ? -1 : text[file].indexOf(to, a + Math.max(0, from.length - to.length));
  if (b < 0 || text[file].includes(from, a + 1)) wrong.push(`left-out.mjs: "${from.slice(0, 60)}" (${why}) is not in ${file} exactly once`);
  else skip[file].fill(1, a, b + to.length);
}

const pct = (a, b) => (100 * a / b).toFixed(1).padStart(5) + '%';
const money = new Map();
const gaps = [], total = [0, 0, 0, 0];
const row = (name, [ran, all, fr, fa]) => console.log(name.slice(0, 52).padEnd(54), pct(ran, all), `${fr}/${fa}`.padStart(9));
console.log('\n' + 'Code'.padEnd(54), '  ran', ' functions');
FILES.forEach((file, id) => {
  // the headings in a file, /* ---- like this ---- */, are its areas
  const heads = text[file].split('\n').map((l, n) => [starts[file][n], l.match(/^(?:\/\/|\/\*) -{3,} (.*)/)?.[1].split(/-{3,}|\*\//)[0].trim()]).filter(h => h[1]);
  const sum = [0, 0, 0, 0], areas = new Map();
  const area = at => { const name = heads.findLast(h => h[0] <= at)?.[1] ?? 'start of the file', a = areas.get(name) ?? [0, 0, 0, 0]; areas.set(name, a); return a; };
  const line = at => starts[file].findLastIndex(x => x <= at) + 1;
  for (const s of seen.values()) {
    const {file: from, at} = s.from, counts = i => from[i] === id && s.source[i].trim() && !skip[file][at[i]];
    let here = -1, a;
    for (let i = 0; i < s.source.length; i++) {
      if (!counts(i)) continue;
      if (at[i] !== here) { here = at[i]; a = area(here); }
      a[1]++; a[0] += s.ran[i];
    }
    for (const [k, f] of Object.entries(s.fns)) {
      if (from[k] !== id || (+k === 0 && !f.name) || skip[file][at[k]]) continue; // not of this file, or the file itself
      const name = f.name.replace(/\$\d+$/, ''), a = area(at[k]);
      // a component's functions are the compiler's, not ours, so only its percentage counts
      if (!file.endsWith('.svelte')) { a[3]++; if (f.ran) a[2]++; else gaps.push([1e6, `${file}:${line(at[k])}`, `never run: ${name || 'unnamed'} ${s.source.slice(+k, +k + 90).replace(/\s+/g, ' ')}`]); }
      if (MONEY[file] === 'all' || MONEY[file]?.includes(name)) { let n = 0; for (let i = +k; i < f.end; i++) if (!s.ran[i] && counts(i)) n++;
        money.set(`${file} ${name}`, n); }
    }
    let i = 0;
    while (i < s.ran.length) {
      let j = i + 1;
      if (!s.ran[i] && counts(i)) {
        while (j < s.ran.length && !s.ran[j] && from[j] === id && !skip[file][at[j]]) j++;
        gaps.push([j - i, `${file}:${line(at[i])}`, s.source.slice(i, j).replace(/\s+/g, ' ').slice(0, 140)]);
      }
      i = j;
    }
  }
  for (const a of areas.values()) a.forEach((n, i) => { sum[i] += n; total[i] += n; });
  if (!sum[1]) return;
  row(file, sum);
  for (const [n, a] of areas) {
    if (areas.size > 1 && process.argv.includes('--areas')) row('  ' + n, a);
    if (a[1] && a[0] / a[1] < TARGET) wrong.push(`${file}, ${n}: ${pct(a[0], a[1]).trim()} runs, and it should be ${TARGET * 100}%`);
  }
  if (sum[2] < sum[3]) wrong.push(`${file}: ${sum[3] - sum[2]} functions never run`);
});
row('Everything', total);
const list = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gaps-')), 'gaps.txt');
gaps.sort((a, b) => b[0] - a[0]);
fs.writeFileSync(list, gaps.map(g => (g[0] === 1e6 ? '' : g[0] + ' characters | ') + g[1] + ' | ' + g[2]).join('\n'));
if (lost) console.log(`${lost} pages closed before they could be read`);
console.log('Gaps, biggest first:', list);
if (!asked.length) {
  for (const [n, c] of money) if (c) wrong.push(`${n} handles money or saves: ${c} characters never run`);
  for (const [f, l] of Object.entries(MONEY)) if (l !== 'all') for (const n of l) if (!money.has(`${f} ${n}`)) wrong.push(`left-out.mjs: no function ${n} in ${f}`);
  if (wrong.length) {
    const short = FILES.filter(f => wrong.some(w => w.startsWith(f)));
    console.log('\nBelow what we agreed:\n  ' + wrong.join('\n  '));
    for (const f of short) console.log(`\nBiggest gaps in ${f}:\n  ` + gaps.filter(g => g[1].startsWith(f + ':')).slice(0, 12).map(g => g[1] + ' | ' + g[2]).join('\n  '));
    process.exitCode = 1;
  }
}
if (failed.length) { console.log('Failed:', failed.join(' ')); process.exitCode = 1; }
