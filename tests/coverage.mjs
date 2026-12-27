// How much of the app the tests run: node tests/coverage.mjs (about 10 minutes; name suites to run only those).
// It counts code, not lines, because one line here can hold a whole screen. Every gap goes in the file it names at the end.
// It fails if a function never runs, an area is under 95%, or the code that handles money and saves is under 100%. What may be missed is in left-out.mjs.
// Add --areas to see each part of a file.
// To read what is already in a folder (tests run with COVER=folder and NODE_V8_COVERAGE=folder/node): COVER=folder node tests/coverage.mjs --read
// Drawings and other data count as run once their file loads, so the number of functions never run matters as much as the percentage.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {paint} from './cover.mjs';
import {LEFT_OUT, MONEY} from './left-out.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['rules.js', ...fs.readdirSync(path.join(root, 'js')).map(f => 'js/' + f), 'workers/push/worker.js', 'workers/tables/worker.js', 'workers/tables/room.js'];
const NODE = ['tests/rules.mjs', 'workers/push/test.mjs', 'workers/tables/test.mjs'];
// Not measured: the helpers, and the two that only look at the layout, which counting makes several times slower
const TOOLS = ['pw', 'app', 'season', 'cover', 'coverage', 'left-out', 'serve', 'portrait', 'landscape'];
const pages = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)).filter(f => !TOOLS.includes(f) && !['rules', 'conventions'].includes(f));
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
const seen = new Map();
function merge(file, at, source, ran, fns) {
  const key = file + '@' + at, s = seen.get(key) ?? {file, at, source, ran: new Uint8Array(source.length), fns: {}};
  seen.set(key, s);
  for (let i = 0; i < ran.length; i++) s.ran[i] |= ran[i];
  for (const [k, f] of Object.entries(fns)) s.fns[k] = {name: f.name, end: f.end, ran: f.ran || !!s.fns[k]?.ran};
}
let lost = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  lost += r.lost;
  for (const s of r.scripts) {
    const file = FILES.find(n => s.source.length > 500 && text[n].includes(s.source));
    if (file) merge(file, text[file].indexOf(s.source), s.source, Buffer.from(s.ran, 'base64'), s.fns);
  }
}
for (const f of fs.existsSync(node) ? fs.readdirSync(node) : []) {
  for (const s of JSON.parse(fs.readFileSync(path.join(node, f), 'utf8')).result) {
    // the reminders test runs a copy of its Worker with more exports at the end
    const file = FILES.find(n => s.url === 'file://' + path.join(root, n)) ?? (/ct-worker-/.test(s.url) ? 'workers/push/worker.js' : undefined);
    if (file) merge(file, 0, text[file], paint(s.functions, text[file].length), Object.fromEntries(s.functions.map(x => [x.ranges[0].startOffset, {name: x.functionName, end: x.ranges[0].endOffset, ran: x.ranges[0].count > 0}])));
  }
}

// Code left out on purpose counts as neither run nor missed. An entry that no longer matches the app has to go
const wrong = [], skip = Object.fromEntries(FILES.map(f => [f, new Uint8Array(text[f].length)]));
for (const [file, from, to, why] of LEFT_OUT) {
  const a = text[file].indexOf(from), b = a < 0 ? -1 : text[file].indexOf(to, a + Math.max(0, from.length - to.length));
  if (b < 0 || text[file].indexOf(from, a + 1) >= 0) wrong.push(`left-out.mjs: "${from.slice(0, 60)}" (${why}) is not in ${file} exactly once`);
  else skip[file].fill(1, a, b + to.length);
}

const pct = (a, b) => (100 * a / b).toFixed(1).padStart(5) + '%';
const money = new Map();
const missed = (s, file, a, b) => { let n = 0; for (let i = a; i < b; i++) if (!s.ran[i] && s.source[i].trim() && !skip[file][s.at + i]) n++; return n; };
const gaps = [], total = [0, 0, 0, 0];
const row = (name, [ran, all, fr, fa]) => console.log(name.slice(0, 52).padEnd(54), pct(ran, all), `${fr}/${fa}`.padStart(9));
console.log('\n' + 'Code'.padEnd(54), '  ran', ' functions');
for (const file of FILES) {
  const sum = [0, 0, 0, 0], areas = new Map();
  for (const s of [...seen.values()].filter(s => s.file === file).sort((a, b) => a.at - b.at)) {
    let area = 'start of the script', pos = 0;
    const lines = text[file].slice(0, s.at).split('\n').length, starts = [];
    s.source.split('\n').forEach((l, n) => {
      const title = l.match(/^(?:\/\/|\/\*) -{3,} (.*)/)?.[1];
      if (title) area = title.split(/-{3,}|\*\//)[0].trim();
      const a = areas.get(area) ?? [0, 0, 0, 0];
      areas.set(area, a);
      starts.push([pos, n + lines, a]);
      for (let i = 0; i < l.length; i++) if (l[i].trim() && !skip[file][s.at + pos + i]) { a[1]++; a[0] += s.ran[pos + i]; }
      pos += l.length + 1;
    });
    const where = i => starts.findLast(x => x[0] <= i);
    for (const [k, f] of Object.entries(s.fns)) {
      if (+k === 0 && !f.name) continue; // the script itself
      if (skip[file][s.at + +k]) continue;
      const [start, line, a] = where(+k);
      a[3]++;
      if (f.ran) a[2]++; else gaps.push([1e6, `${file}:${line}`, `never run: ${f.name || 'unnamed'} (column ${+k - start + 1}) ${s.source.slice(+k, +k + 90).replace(/\s+/g, ' ')}`]);
      if (MONEY[file] === 'all' || MONEY[file]?.includes(f.name)) money.set(`${file} ${f.name}`, missed(s, file, +k, f.end));
    }
    const gap = i => i < s.ran.length && !s.ran[i] && !skip[file][s.at + i];
    let i = 0;
    while (i < s.ran.length) {
      let j = i + 1;
      if (gap(i) && s.source[i].trim()) {
        while (gap(j)) j++;
        gaps.push([j - i, `${file}:${where(i)[1]}`, s.source.slice(i, j).replace(/\s+/g, ' ').slice(0, 140)]);
      }
      i = j;
    }
  }
  for (const a of areas.values()) a.forEach((n, i) => { sum[i] += n; total[i] += n; });
  if (!sum[1]) continue;
  row(file, sum);
  for (const [n, a] of areas) {
    if (areas.size > 1 && process.argv.includes('--areas')) row('  ' + n, a);
    if (a[1] && a[0] / a[1] < TARGET) wrong.push(`${file}, ${n}: ${pct(a[0], a[1]).trim()} runs, and it should be ${TARGET * 100}%`);
  }
  if (sum[2] < sum[3]) wrong.push(`${file}: ${sum[3] - sum[2]} functions never run`);
}
row('Everything', total);
const list = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gaps-')), 'gaps.txt');
fs.writeFileSync(list, gaps.sort((a, b) => b[0] - a[0]).map(g => (g[0] === 1e6 ? '' : g[0] + ' characters | ') + g[1] + ' | ' + g[2]).join('\n'));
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
