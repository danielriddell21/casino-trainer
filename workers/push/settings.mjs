// Is the live Worker set up as settings.json says? Deploy push runs this before it uploads:
//   node workers/push/settings.mjs bindings.json schedules.json   (Cloudflare's answers)
// Something missing or different stops the deploy; something extra is only pointed out.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

export const want = JSON.parse(fs.readFileSync(new URL('settings.json', import.meta.url), 'utf8'));

export function compare(bindings, crons) {
  const wrong = [], extra = [];
  for (const w of want.bindings) {
    const live = bindings.find(b => b.name === w.name);
    if (!live) wrong.push(`${w.name} is missing`);
    else if (live.type !== w.type) wrong.push(`${w.name} is a ${live.type}, not a ${w.type}`);
    else if (w.text && live.text !== w.text) wrong.push(`${w.name} has another value`);
  }
  for (const c of want.crons) if (!crons.includes(c)) wrong.push(`the timer ${c} is missing`);
  const known = new Set([...want.bindings.map(b => b.name), ...want.optional]);
  for (const b of bindings) if (!known.has(b.name)) extra.push(`${b.name} is not in settings.json`);
  for (const c of crons) if (!want.crons.includes(c)) extra.push(`the timer ${c} is not in settings.json`);
  return {wrong, extra};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [bindings, schedules] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8')).result);
  const {wrong, extra} = compare(bindings.bindings, schedules.schedules.map(s => s.cron));
  for (const e of extra) console.log(`::warning::${e}`);
  for (const w of wrong) console.log(`::error::${w}: fix it in Cloudflare or in workers/push/settings.json`);
  if (wrong.length) process.exitCode = 1;
  else console.log('The live Worker is set up as settings.json says.');
}
