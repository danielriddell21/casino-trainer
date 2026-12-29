/* Runs the tests for what changed, before a push: npm test. GitHub runs every test before anything goes live, so this is the quick look.
   It compares with trunk (origin/trunk), and counts what isn't committed yet. A file no area below knows runs everything.
   npm test -- gestures shop   only those      npm test -- --all   everything      npm test -- --list   only say what would run */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FRIENDS = 'friends friends-wheel friends-joining';

/* Where a file is, and the tests that look at it. The first line that fits counts. ALL is every test, '' is none but the conventions */
const ALL = '*';
export const AREAS: [RegExp, string][] = [
  [/\.md$|^docs\/|^\.github\/|^\.gitignore$/, ''],
  [/^tools\/touched\.ts$/, ''],
  [/^tests\/(conventions|coverage|cover|left-out)\.mjs$/, ''],
  [/^tests\/portrait/, 'portrait'],
  [/^tests\/finger\.mjs$/, 'gestures explain'],
  [/^tests\/friends-table\.mjs$/, FRIENDS],
  [/^apps\/blackjack\//, 'blackjack seats gestures resume counter sweep landscape events player friends portrait'],
  [/^apps\/roulette\//, 'roulette gestures resume counter sweep landscape events player friends-wheel portrait'],
  [/^apps\/practice\//, 'practice chart gestures landscape events player portrait'],
  [/^apps\/history\//, 'history gestures landscape welcome portrait'],
  [/^apps\/shop\//, 'shop chips music card landscape welcome portrait'],
  [/^apps\/arcade\//, 'arcade pit-run cut-the-deck'],
  [/^apps\/career\//, 'career music card shop'],
  [/^apps\/shell\/friends\//, `${FRIENDS} seats policy`],
  [/^apps\/shell\/christmas\//, 'christmas'],
  [/^apps\/shell\/(welcome\.ts|Tour\.svelte|styles\/welcome\.css)$/, 'welcome mouse'],
  [/^apps\/shell\/(strategy-card\.ts|StrategyCard\.svelte|styles\/strategy-card\.css)$/, 'explain chart gestures landscape practice portrait'],
  [/^apps\/shell\/(player-card\.ts|PlayerCard\.svelte|card\/.*|styles\/player-card\.css)$/, 'card gestures settings landscape career portrait'],
  [/^apps\/shell\/(settings\.ts|settings\/.*|styles\/settings\.css)$/, 'settings seats player reminders card gestures portrait'],
  [/^apps\/shell\/(events\.ts|daily\.ts|bonus\.svelte\.ts|PrizeWheel\.svelte|styles\/events\.css)$/, 'events reminders player practice policy'],
  [/^apps\/shell\/((update|probe)\.svelte\.ts|probe-(phone|areas)\.ts|UpdatePill\.svelte|Probe(Row|Foot)?\.svelte)$/, 'update'],
  [/^apps\/shell\/(home-screen\.ts|HomeScreen\.svelte)$/, 'reminders'],
  [/^apps\/shell\/public\/sw\.js$/, 'offline update reminders'],
  [/^packages\/state\/(music|tune)\.ts$/, 'music'],
  [/^packages\/state\/seasons\.ts$/, 'christmas shop card'],
  [/^workers\/tables\//, `tables ${FRIENDS}`],
  [/^workers\/push\//, 'push reminders'],
  [/^workers\/setup\//, 'push'],
];

const HELPERS = new Set(['pw', 'app', 'season', 'cover', 'coverage', 'left-out', 'serve', 'static', 'finger', 'friends-table', 'conventions']);
const NODE: Record<string, string> = { tables: 'workers/tables/test.mjs', push: 'workers/push/test.mjs' };
export const SUITES = [...fs.readdirSync(path.join(root, 'tests')).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)).filter(f => !HELPERS.has(f)), ...Object.keys(NODE)];

/* the tests one changed file asks for */
export function testsFor(file: string): string[] {
  const own = /^tests\/([\w-]+)\.mjs$/.exec(file)?.[1];
  if (own && SUITES.includes(own)) return [own];
  /* a machine in the arcade has a test file with its own name */
  const machine = /^apps\/arcade\/([\w-]+)\//.exec(file)?.[1];
  if (machine && SUITES.includes(machine)) return ['arcade', machine];
  const names = AREAS.find(([where]) => where.test(file))?.[1] ?? ALL;
  return names === ALL ? SUITES : names.split(' ').filter(Boolean);
}

const git = (...args: string[]) => execFileSync('/usr/bin/git', args, { cwd: root, encoding: 'utf8' }).trim();
function changed() {
  const from = git('merge-base', 'HEAD', 'origin/trunk');
  return [...new Set([git('diff', '--name-only', '--no-renames', from), git('ls-files', '--others', '--exclude-standard')].join('\n').split('\n').filter(Boolean))];
}

const failed: string[] = [];
function run(name: string, command: string, args: string[]) {
  const started = performance.now();
  return new Promise<boolean>(done => {
    const child = spawn(command, args, { cwd: root });
    let log = '';
    child.stdout.on('data', d => { log += d; });
    child.stderr.on('data', d => { log += d; });
    child.on('close', code => {
      console.log(`${code ? '✗' : '✓'} ${name}  ${Math.round((performance.now() - started) / 1000)}s`);
      if (code) { failed.push(name); console.log(log.slice(-4000)); }
      done(!code);
    });
  });
}
const suite = (name: string) => run(name, process.execPath, ['--test', NODE[name] ?? `tests/${name}.mjs`]);

/* These need the computer to themselves: the snow is painted without a graphics chip, and next to other tests it slows every swipe */
const ALONE = new Set(['christmas', 'portrait']);
/* The longest first, so none is left running by itself at the end */
const LONG = ['gestures', 'welcome', ...FRIENDS.split(' '), 'career', 'music', 'landscape', 'history', 'rules'];
const rank = (s: string) => (LONG.indexOf(s) + 1 || LONG.length + 1);

async function main() {
  const asked = process.argv.slice(2), files = changed(), all = asked.includes('--all');
  const named = asked.filter(a => !a.startsWith('--')), wrong = named.filter(n => !SUITES.includes(n));
  if (wrong.length) { console.error(`No such test: ${wrong.join(', ')}. There are: ${SUITES.join(', ')}`); process.exit(1); }
  const some = named.length ? named : files.flatMap(testsFor), wanted = new Set<string>(all ? SUITES : some);
  const list = [...wanted].sort((a, b) => rank(a) - rank(b));
  console.log(`${files.length} files changed. Tests: ${['conventions', ...list].join(', ')}`);
  if (asked.includes('--list')) return;

  const built = await Promise.all([suite('conventions'), run('types', 'npm', ['run', 'check']), run('build', 'npm', ['run', 'build:test'])]);
  if (list.some(s => s === 'live' || s === 'parts')) built.push(await run('live build', 'npm', ['run', 'build']));
  if (built[2] && built[3] !== false) {
    const beside = list.filter(s => !ALONE.has(s));
    const worker = async () => { for (let s = beside.shift(); s; s = beside.shift()) await suite(s); };
    await Promise.all(Array.from({ length: Math.max(1, Math.min(3, os.cpus().length - 1)) }, worker));
    for (const s of list.filter(s => ALONE.has(s))) await suite(s);
  }
  console.log(failed.length ? `Failed: ${failed.join(', ')}` : `All passed in ${Math.round(performance.now() / 1000)}s`);
  process.exitCode = failed.length ? 1 : 0;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
