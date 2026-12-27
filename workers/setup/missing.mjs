// Which Workers does Set up Cloudflare have to make? One that is live is left exactly as it is.
//   node workers/setup/missing.mjs   (with CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ask } from '../push/check.mjs';

/* from Cloudflare's settings of each, null if there is no such Worker. Reminders without a store can't work, so they count as missing */
export const missing = (push, tables) => ({ reminders: !push?.bindings.some(b => b.name === 'SUBS'), tables: !tables });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const make = missing(await ask('casino-trainer-push', 'settings'), await ask('casino-trainer-tables', 'settings'));
  for (const [name, yes] of Object.entries(make)) {
    console.log(`${name}: ${yes ? 'missing, so this makes it' : 'live, so it is left as it is'}`);
    if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${yes}\n`);
  }
}
