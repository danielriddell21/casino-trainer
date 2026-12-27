// Is it safe to deploy? Deploy push runs this just before Wrangler, which makes the live Worker match wrangler.jsonc
// and drops the rest. It stops the deploy if that would lose or change something. It also tells the next step which store
// of signed-up phones to use: the live Worker's own, or if it has none, the one Set up Cloudflare gives it as STORE.
//   node workers/push/check.mjs   (with CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, and VAPID_PRIVATE if GitHub has it)
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const readConfig = () => JSON.parse(fs.readFileSync(new URL('wrangler.jsonc', import.meta.url), 'utf8').replace(/^\/\/.*$/gm, ''));

/* what the live Worker has that the file doesn't, or has differently */
export function lost(config, live, crons) {
  const logs = o => Boolean(o?.enabled || o?.logs?.enabled);
  const same = b => {
    if (b.type === 'kv_namespace') return config.kv_namespaces.some(k => k.binding === b.name);
    if (b.type === 'plain_text') return config.vars[b.name] === b.text;
    return b.type === 'secret_text'; // Wrangler never deletes a secret
  };
  return [
    ...live.bindings.filter(b => !same(b)).map(b => `${b.name} (${b.type}) is not the same in wrangler.jsonc`),
    ...crons.filter(c => !config.triggers.crons.includes(c)).map(c => `the timer ${c} is not in wrangler.jsonc`),
    ...(logs(live.observability) && !logs(config.observability) ? ['the logs are on, but not in wrangler.jsonc'] : []),
    ...(live.compatibility_date > config.compatibility_date ? [`the compatibility date is ${live.compatibility_date}, newer than in wrangler.jsonc`] : []),
  ];
}

/* do the two halves of the key belong together? With the wrong one, no phone would accept a reminder */
export async function pair(publicKey, privateKey) {
  const algorithm = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }, point = Buffer.from(publicKey, 'base64url'), text = Buffer.from('test');
  const jwk = { kty: 'EC', crv: 'P-256', x: point.subarray(1, 33).toString('base64url'), y: point.subarray(33, 65).toString('base64url') };
  try {
    const sign = await crypto.subtle.importKey('jwk', { ...jwk, d: privateKey }, algorithm, false, ['sign']);
    const verify = await crypto.subtle.importKey('jwk', jwk, algorithm, false, ['verify']);
    return await crypto.subtle.verify(algorithm, verify, await crypto.subtle.sign(algorithm, sign, text), text);
  } catch {
    return false;
  }
}

/* one of Cloudflare's answers about the live Worker, or null if there is no such Worker yet */
export async function ask(name, what) {
  const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
  const base = process.env.CLOUDFLARE_API_BASE_URL || 'https://api.cloudflare.com/client/v4';
  const r = await fetch(`${base}/accounts/${account}/workers/scripts/${name}/${what}`, { headers: { Authorization: `Bearer ${token}` } });
  const body = await r.json();
  if (r.ok) return body.result;
  if (r.status === 404 && body.errors?.some(e => e.code === 10007)) return null;
  throw new Error(`Cloudflare answered ${r.status} about ${what}: ${JSON.stringify(body.errors)}`);
}

async function main() {
  const config = readConfig(), key = process.env.VAPID_PRIVATE, live = await ask(config.name, 'settings'), wrong = [];
  if (live) wrong.push(...lost(config, live, (await ask(config.name, 'schedules')).schedules.map(s => s.cron)));
  const hasKey = live?.bindings.some(b => b.name === 'VAPID_PRIVATE' && b.type === 'secret_text');
  if (key && !await pair(config.vars.VAPID_PUBLIC, key)) wrong.push('the VAPID_PRIVATE secret in GitHub does not belong to VAPID_PUBLIC');
  if (!key && !hasKey) wrong.push('there is no private key: add it to GitHub as the secret VAPID_PRIVATE');
  const store = live?.bindings.find(b => b.name === 'SUBS')?.namespace_id || process.env.STORE;
  if (!store) wrong.push('there is no live Worker with a store of phones: run Set up Cloudflare first (workers/setup/README.md)');
  for (const w of wrong) console.log(`::error::${w}`);
  if (!key && hasKey) console.log('::warning::The private key is only in Cloudflare. Add it to GitHub as the secret VAPID_PRIVATE, or a rebuild needs a new one.');
  if (wrong.length) { process.exitCode = 1; return; }
  // the copy of the key in GitHub is only sent if Cloudflare has none
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `store=${store}\nkey=${hasKey ? 'live' : 'send'}\n`);
  console.log(live ? 'Nothing on the live Worker will be lost.' : 'There is no Worker yet: this makes it.');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
