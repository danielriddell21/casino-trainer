// How much of the app the tests run: node tests/coverage.mjs (about 10 minutes; name suites to run only those).
// It counts code, not lines, because one line here can hold a whole screen. Every gap goes in the file it names at the end.
// Drawings and other data count as run once their file loads, so the number of functions never run matters as much as the percentage.
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {paint} from './cover.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['index.html', 'rules.js', 'career.js', 'christmas.js', 'friends.js', 'workers/push/worker.js', 'workers/tables/worker.js', 'workers/tables/room.js'];
const NODE = ['tests/rules.mjs', 'workers/push/test.mjs', 'workers/tables/test.mjs'];
// Not measured: the helpers, and the two that only look at the layout, which counting makes several times slower
const TOOLS = ['pw', 'app', 'season', 'cover', 'coverage', 'portrait', 'landscape'];
const pages = fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)).filter(f => !TOOLS.includes(f) && !['rules', 'conventions'].includes(f));
const asked = process.argv.slice(2);
const queue = asked.length ? asked.map(s => s.includes('/') ? s : `tests/${s}.mjs`) : [...pages.map(s => `tests/${s}.mjs`), ...NODE];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-')), node = path.join(dir, 'node');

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

// One entry a file, one script inside it for each <script> of index.html
const text = Object.fromEntries(FILES.map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]));
const seen = new Map();
function merge(file, at, source, ran, fns) {
  const key = file + '@' + at, s = seen.get(key) ?? {file, at, source, ran: new Uint8Array(source.length), fns: {}};
  seen.set(key, s);
  for (let i = 0; i < ran.length; i++) s.ran[i] |= ran[i];
  for (const [k, f] of Object.entries(fns)) s.fns[k] = {name: f.name, ran: f.ran || !!s.fns[k]?.ran};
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
    if (file) merge(file, 0, text[file], paint(s.functions, text[file].length), Object.fromEntries(s.functions.map(x => [x.ranges[0].startOffset, {name: x.functionName, ran: x.ranges[0].count > 0}])));
  }
}

const pct = (a, b) => (100 * a / b).toFixed(1).padStart(5) + '%';
const gaps = [], total = [0, 0, 0, 0];
const row = (name, [ran, all, fr, fa]) => console.log(name.slice(0, 52).padEnd(54), pct(ran, all), `${fr}/${fa}`.padStart(9));
console.log('\n' + 'Code'.padEnd(54), '  ran', ' functions');
for (const file of FILES) {
  const sum = [0, 0, 0, 0], areas = new Map();
  for (const s of [...seen.values()].filter(s => s.file === file).sort((a, b) => a.at - b.at)) {
    let area = 'start of the script', pos = 0;
    const lines = text[file].slice(0, s.at).split('\n').length, starts = [];
    s.source.split('\n').forEach((l, n) => {
      area = l.match(/^(?:\/\/|\/\*) -{3,} (.*?)\s*(?:-{3,}|\*\/|$)/)?.[1] ?? area;
      const a = areas.get(area) ?? [0, 0, 0, 0];
      areas.set(area, a);
      starts.push([pos, n + lines, a]);
      for (let i = 0; i < l.length; i++) if (l[i].trim()) { a[1]++; a[0] += s.ran[pos + i]; }
      pos += l.length + 1;
    });
    const where = i => starts.findLast(x => x[0] <= i);
    for (const [k, f] of Object.entries(s.fns)) {
      if (+k === 0 && !f.name) continue; // the script itself
      const [, line, a] = where(+k);
      a[3]++;
      if (f.ran) a[2]++; else gaps.push([1e6, `${file}:${line}`, `never run: ${f.name || 'unnamed'}`]);
    }
    for (let i = 0; i < s.ran.length; i++) {
      if (s.ran[i] || !s.source[i].trim()) continue;
      let j = i;
      while (j < s.ran.length && !s.ran[j]) j++;
      gaps.push([j - i, `${file}:${where(i)[1]}`, s.source.slice(i, j).replace(/\s+/g, ' ').slice(0, 140)]);
      i = j;
    }
  }
  for (const a of areas.values()) a.forEach((n, i) => { sum[i] += n; total[i] += n; });
  if (!sum[1]) continue;
  row(file, sum);
  if (file === 'index.html') for (const [n, a] of areas) row('  ' + n, a);
}
row('Everything', total);
const list = path.join(dir, 'gaps.txt');
fs.writeFileSync(list, gaps.sort((a, b) => b[0] - a[0]).map(g => (g[0] === 1e6 ? '' : g[0] + ' characters | ') + g[1] + ' | ' + g[2]).join('\n'));
if (lost) console.log(`${lost} pages closed before they could be read`);
console.log('Gaps, biggest first:', list);
if (failed.length) { console.log('Failed:', failed.join(' ')); process.exitCode = 1; }
