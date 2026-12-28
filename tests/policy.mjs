// The page's content policy: only the app's own files run, and it reaches only its own servers. Every other test fails too if the app itself breaks the policy.
// Run: node --test tests/policy.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {start} from './app.mjs';
import {SERVERS} from '../apps/shell/page.ts';
import {root} from './static.mjs';

const app = await start();
test.after(app.stop);

test('a script that gets into the page does not run', async () => {
  const a = await app.open();
  const broke = await a.ev(async () => {
    const broke = [];
    document.addEventListener('securitypolicyviolation', e => broke.push(e.effectiveDirective));
    window.ran = [];
    const box = document.createElement('div');
    box.innerHTML = '<img src="data:," onerror="ran.push(1)"><button onclick="ran.push(2)">x</button>';
    document.body.append(box);
    box.querySelector('button').click();
    const inline = document.createElement('script');
    inline.textContent = 'ran.push(3)';
    const other = document.createElement('script');
    other.src = 'https://example.com/x.js';
    document.head.append(inline, other);
    const call = await fetch('https://example.com/').then(() => 'reached', () => 'stopped');
    await new Promise(ok => { setTimeout(ok, 300); });
    return {ran: window.ran, call, broke: [...new Set(broke)].sort((a, b) => a.localeCompare(b))};
  });
  assert.deepEqual(broke, {ran: [], call: 'stopped', broke: ['connect-src', 'script-src-attr', 'script-src-elem']});
  await a.ctx.close();
});

test('the policy names every server in the code, and no other', () => {
  const found = new Set();
  for (const f of fs.readdirSync(path.join(root, 'apps'), {recursive: true})) {
    if (!/\.(ts|svelte)$/.test(f) || f.endsWith('page.ts')) continue;
    for (const [address] of fs.readFileSync(path.join(root, 'apps', f), 'utf8').matchAll(/(?:https|wss):\/\/[\w.-]+\.workers\.dev/g)) {
      found.add(address).add(address.replace('wss:', 'https:')); // friends.ts makes the https one from the other
    }
  }
  assert.deepEqual(found, new Set(SERVERS));
});
