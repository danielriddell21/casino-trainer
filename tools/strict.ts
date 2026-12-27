// The strict type check, for the areas that have been tidied: npm run check runs it after the ordinary one, over the whole app.
// The other areas still have gaps, which only count once their folder is in TIDY. When all of them are, strict goes on in tsconfig.json and this file goes.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/* what must have no gap in its types, and no line over 200 characters (tests/conventions.mjs) */
export const TIDY = ['packages/rules/', 'packages/state/', 'packages/ui/', 'apps/history/', 'apps/shop/', 'apps/roulette/', 'apps/blackjack/', 'apps/practice/', 'apps/career/'];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function check() {
  const command = [path.join(root, 'node_modules/svelte-check/bin/svelte-check'), '--tsconfig', './tsconfig.strict.json', '--output', 'machine'];
  const { stdout, stderr } = spawnSync(process.execPath, command, { cwd: root, encoding: 'utf8', maxBuffer: 1e8 });
  if (!/ COMPLETED \d+ FILES /.test(stdout)) throw new Error(`The strict check didn't finish:\n${stdout.slice(-2000)}${stderr}`);
  const wrong = [...stdout.matchAll(/^\d+ ERROR "([^"]+)" (\d+):\d+ (.*)$/gm)].filter(([, file]) => TIDY.some(area => file.startsWith(area)));
  for (const [, file, line, what] of wrong) console.error(`${file}:${line} ${what}`);
  console.log(`Strict types: ${wrong.length} gaps in ${TIDY.join(', ')}`);
  if (wrong.length) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) check();
