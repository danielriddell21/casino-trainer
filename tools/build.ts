// Builds the app: every part and every shared package on its own, then the page that joins them. npm run build makes dist/, which goes live;
// npm run build:test makes dist-test/, the same app with its insides open to the tests.
//
// A part is built with everything outside its own folder left as an import by name (@casino/state, svelte). The page's import map says which file each name is,
// so every part shares one copy, and a change to one part changes that part's file and the page, nothing else.
// What was built is kept in .parts/ under a fingerprint of what it was built from, so only what changed is built again.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { build, type Rolldown } from 'vite';
import { FIRST, LATER, SERVERS, STYLES } from '../apps/shell/page.ts';
import { forTests } from './for-tests.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const test = process.argv.includes('--test'), mode = test ? 'test' : 'live';
const out = path.join(root, test ? 'dist-test' : 'dist'), kept = path.join(root, '.parts', mode);

/* dir: where it is kept. files: all it was built into. entries: name to file. styles: source to file. asks: what it needs of Svelte */
interface Unit { dir: string; files: string[]; entries: Record<string, string>; styles: Record<string, string>; asks: string[] }

const inside = (folder: string) => fs.readdirSync(folder, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => path.join(f.parentPath, f.name)).sort();
const same = ['package-lock.json', 'svelte.config.js', 'tools/build.ts', 'tools/for-tests.ts', 'packages/ui/basics.css'].map(f => path.join(root, f));
function fingerprint(files: string[], more = '') {
  const hash = crypto.createHash('sha256').update(more);
  for (const f of [...files, ...same]) hash.update(path.relative(root, f)).update('\0').update(fs.readFileSync(f)).update('\0');
  return hash.digest('hex').slice(0, 16);
}

async function make(name: string, from: string, input: Record<string, string>, print: string, own: (id: string) => boolean): Promise<Unit> {
  const dir = path.join(kept, `${name}-${print}`), note = path.join(dir, 'unit.json');
  if (fs.existsSync(note)) {
    console.log(`  ${name}: not changed`);
    return { ...JSON.parse(fs.readFileSync(note, 'utf8')), dir };
  }
  const started = performance.now();
  const styles = STYLES.filter(s => s.startsWith(from + '/'));
  const made = await build({
    root, base: './', configFile: false, logLevel: 'warn', publicDir: false,
    plugins: [svelte({ configFile: path.join(root, 'svelte.config.js') }), test && forTests()],
    build: {
      outDir: dir, emptyOutDir: true, target: 'safari16.4', minify: !test, sourcemap: test, modulePreload: { polyfill: false },
      rolldownOptions: {
        input: { ...input, ...Object.fromEntries(styles.map(s => [path.basename(s, '.css') + '-style', path.join(root, 'apps', s)])) },
        external: id => /^(@casino\/|svelte($|\/))/.test(id) && !own(id),
        preserveEntrySignatures: 'exports-only',
        output: { entryFileNames: 'assets/[name]-[hash].js', chunkFileNames: 'assets/[name]-[hash].js', assetFileNames: 'assets/[name]-[hash][extname]' },
      },
    },
  }) as Rolldown.RolldownOutput;
  const unit: Unit = { dir, files: made.output.map(o => o.fileName), entries: {}, styles: {}, asks: [] };
  for (const o of made.output) {
    if (o.type === 'chunk') {
      if (o.isEntry && input[o.name]) unit.entries[o.name] = o.fileName;
      unit.asks.push(...[...o.imports, ...o.dynamicImports].filter(i => i.startsWith('svelte')));
    } else for (const s of styles) if (o.names.includes(path.basename(s, '.css') + '-style.css') || o.originalFileNames.includes(path.join('apps', s))) unit.styles[s] = o.fileName;
  }
  for (const s of styles) if (!unit.styles[s]) throw new Error(`${s} is missing from ${name}`);
  fs.writeFileSync(note, JSON.stringify(unit));
  console.log(`  ${name}: built in ${Math.round(performance.now() - started)} ms`);
  return unit;
}
const folder = (name: string, dir: string, entry: string) => make(name, name, { [name]: path.join(root, dir, name, entry) }, fingerprint(inside(path.join(root, dir, name))), () => false);

console.log(`Building ${path.basename(out)}/`);
const units: Record<string, Unit> = {};
units.rules = await folder('rules', 'packages', 'rules.js');
for (const p of ['state', 'ui']) units[p] = await folder(p, 'packages', 'index.ts');
for (const p of [...FIRST, ...LATER]) units[p] = await folder(p, 'apps', 'index.ts');
units.shell = await folder('shell', 'apps', 'main.ts');
/* Svelte itself, once for everyone: whatever the parts ask of it */
const asks = [...new Set(Object.values(units).flatMap(u => u.asks))].sort((a, b) => a.localeCompare(b));
const files = Object.fromEntries(asks.map(a => [a.replaceAll('/', '-'), a]));
units.svelte = await make('svelte', 'svelte', files, fingerprint([], asks.join()), () => true);

/* ---- the page */
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'apps/shell/public'), out, { recursive: true });
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
for (const u of Object.values(units)) for (const f of u.files) fs.copyFileSync(path.join(u.dir, f), path.join(out, f));
for (const d of fs.readdirSync(kept)) if (!Object.values(units).some(u => path.basename(u.dir) === d)) fs.rmSync(path.join(kept, d), { recursive: true }); // versions nobody uses any more
const { shell, svelte: runtime, ...others } = units;
const imports = { ...Object.fromEntries(asks.map(a => [a, './' + runtime.entries[a.replaceAll('/', '-')]])), ...Object.fromEntries(Object.entries(others).map(([n, u]) => ['@casino/' + n, './' + u.entries[n]])) };
const first = [...Object.values(runtime.entries), ...['rules', 'state', 'ui', ...FIRST].map(n => units[n].entries[n])];
const styles = STYLES.map(s => units[s.split('/')[0]].styles[s]);
const importMap = JSON.stringify({ imports });
/* What the browser may run and reach. Only the app's own files run: a script that gets into the page some other way, such as in a pasted code, does not.
   The import map is the one script written in the page, so it is let in by its fingerprint. Styles can be inline, as the parts set sizes and colours that way */
const policy = [
  "default-src 'none'",
  `script-src 'self' 'sha256-${crypto.createHash('sha256').update(importMap).digest('base64')}'`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src data:",
  'media-src blob:', // the sound check's beep, made on the phone
  `connect-src 'self' ${SERVERS.join(' ')}`,
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');
const page = [
  `<meta http-equiv="Content-Security-Policy" content="${policy}">`,
  `<script type="importmap">${importMap}</script>`,
  ...first.map(f => `<link rel="modulepreload" href="./${f}">`),
  ...styles.map(f => `<link rel="stylesheet" href="./${f}">`),
  `<script type="module" src="./${shell.entries.shell}"></script>`,
];
/* what is only loaded later, for the service worker (sw.js) to keep the whole app on the phone, in versions that match */
const all = Object.values(units).flatMap(u => u.files).filter(f => /\.(js|css)$/.test(f) && !page.some(l => l.includes(f)));
page.push(`<meta name="later" content="${all.join(' ')}">`);
const html = fs.readFileSync(path.join(root, 'apps/shell/index.html'), 'utf8');
fs.writeFileSync(path.join(out, 'index.html'), html.replace(/<!-- the build puts .*?-->/, () => page.join('\n')));
