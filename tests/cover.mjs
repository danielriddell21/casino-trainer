// Notes which code the pages of one test file run, for coverage.mjs. Loaded by pw.mjs only when COVER names a folder.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const scripts = new Map(); // hash of a script's text -> what ran in it, over every page of this test file
const open = new Set();
let lost = 0;

// V8 lists ranges from the outside in, so a later one is the more exact
export function paint(functions, length) {
  const ran = new Uint8Array(length);
  for (const f of functions) for (const r of f.ranges) ran.fill(r.count ? 1 : 0, r.startOffset, r.endOffset);
  return ran;
}

function add({url, source, functions}) {
  const id = crypto.createHash('sha1').update(source).digest('hex').slice(0, 12);
  const s = scripts.get(id) ?? {url, source, ran: new Uint8Array(source.length), fns: {}};
  scripts.set(id, s);
  paint(functions, source.length).forEach((x, i) => { s.ran[i] |= x; });
  for (const f of functions) {
    const at = f.ranges[0].startOffset;
    s.fns[at] = {name: f.functionName, end: f.ranges[0].endOffset, ran: f.ranges[0].count > 0 || !!s.fns[at]?.ran};
  }
}

async function note(page) {
  try {
    for (const e of await page.coverage.stopJSCoverage()) if (e.source && e.url.startsWith('http')) add(e); // the app's own files, not what a test runs in the page
  } catch { lost++; } // the page was already gone
}
const listen = async page => { open.add(page); await page.coverage.startJSCoverage({resetOnNavigation: false}); };
const stop = async page => { if (open.delete(page)) await note(page); };

async function start(page) {
  if (open.has(page)) return page;
  await listen(page);
  const close = page.close.bind(page);
  page.close = async (...a) => { await stop(page); return close(...a); };
  // loading a page again forgets what ran before, so write that down first. (When the app reloads itself, it is still forgotten.)
  for (const k of ['goto', 'reload']) {
    const load = page[k].bind(page);
    page[k] = async (...a) => {
      if (page.url() !== 'about:blank' && open.delete(page)) { await note(page); await listen(page); }
      return load(...a);
    };
  }
  return page;
}

function context(ctx) {
  const page = ctx.newPage.bind(ctx), close = ctx.close.bind(ctx);
  ctx.newPage = async (...a) => start(await page(...a));
  ctx.close = async (...a) => { for (const p of ctx.pages()) await stop(p);
    return close(...a); };
  return ctx;
}

function browser(b) {
  const ctx = b.newContext.bind(b), page = b.newPage.bind(b), close = b.close.bind(b);
  b.newContext = async (...a) => context(await ctx(...a));
  b.newPage = async (...a) => start(await page(...a));
  b.close = async (...a) => { for (const p of [...open]) if (p.context().browser() === b) await stop(p);
    return close(...a); };
  return b;
}

export function watch(pw, dir) {
  const launch = pw.chromium.launch.bind(pw.chromium);
  process.on('exit', () => {
    const out = [...scripts.values()].map(s => ({...s, ran: Buffer.from(s.ran).toString('base64')}));
    fs.writeFileSync(path.join(dir, crypto.randomUUID() + '.json'), JSON.stringify({lost, scripts: out}));
  });
  return {...pw, devices: pw.devices, chromium: {launch: async (...a) => browser(await launch(...a))}};
}
