/* A new version while the app is open. It asks now and then, and sw.js answers once every file of the newest version is on the phone. Then a pill says so between
   hands. A player who plays on instead finds a dot on the player card, and the button under Settings. Updating loads the page again, with the bets still down */
import { flushSync } from 'svelte';
import { app, hook, ls, note, parts } from '@casino/state';
import { WARM } from './daily.ts';
import { NAV } from './nav.ts';
import { frOn } from './settings.ts';
import { WEL } from './welcome.ts';

const ASK_FIRST = 3000; // the page that opened is the one on the phone, so it asks soon after, once the opening is out of the way
const ASK_LOOK = 30e3; // how often it looks whether it is time to ask
const ASK_AGAIN = 20e3; // no answer by now: the connection was not back yet, or a file did not come, so it asks again
const ASK_REST = 2 * 60e3; // after an answer it rests, while the app stays open
const ASK_BACK = 60e3; // and less when the player comes back to the app

export const update = $state({
  ready: false, // a new version is on the phone
  pill: false, // the pill is on the page
});
let updateIgnored = false; // the player played on under the pill: it doesn't come back
let updateAsked = 0;
let updateAnswered = 0;

/* the names of this version's files. The page's head lists them all */
export const updateFiles = () => new Set(document.head.innerHTML.match(/assets\/[\w.-]+\.(?:js|css)/g));

/* only an answer counts: a phone that has just woken up often has no connection for a moment. document.hidden isn't asked, in case an iPhone leaves it at
   true after another app: the timers of an app that is away stop by themselves */
function updateAsk(rest: number) {
  const now = Date.now();
  if (update.ready || now - updateAsked < ASK_AGAIN || now - updateAnswered < rest) return;
  updateAsked = now;
  note('asks for the newest');
  void updateFetch();
}

async function updateFetch() {
  try {
    await navigator.serviceWorker.ready;
    const answer = await fetch('newest.json'); // sw.js makes it up. There is no such file
    if (answer.ok) updateHeard((await answer.json()).files);
    else note(`answer: status ${answer.status}`);
  } catch (e) {
    note(`no answer: ${e}`); // no connection, or no sw.js: it asks again
  }
}

function updateHeard(files: unknown) {
  if (update.ready || !Array.isArray(files) || !files.length) return;
  updateAnswered = Date.now();
  const mine = updateFiles();
  const fresh = files.filter(f => !mine.has(f)).length;
  note(`answer: ${files.length} files, ${fresh} new`);
  if (!fresh) return;
  update.ready = true;
  updateLook();
  setInterval(updateLook, 400);
}

/* what keeps the pill away, if anything does */
export function updateHeld() {
  const why = {
    'not noticed': !update.ready,
    'a hand was played under it': updateIgnored,
    'a hand or spin': !parts.blackjack.seatOpen() || app.RSPIN,
    'not on Play': NAV.v !== 'play',
    'warm-up or tour': WARM || WEL,
    'a table with friends': frOn(),
  };
  return Object.entries(why).filter(([, held]) => held).map(([name]) => name).join(', ');
}

/* the pill shows on the table between hands, until one is played under it. Not at a table with friends, who would wait while it loads */
function updateLook() {
  const pill = !updateHeld();
  if (pill !== update.pill) {
    update.pill = pill;
    note(pill ? 'pill shows' : `pill goes: ${updateHeld()}`);
    flushSync();
  }
}

/* ---- the bets that are down but not played yet. They are kept for this one reload only, so they never travel with a progress code */
const BETS_KEPT = 'ct_bets';

function betsKeep() {
  if (frOn()) return; // the server has those
  const G = parts.blackjack.G;
  if (G.phase === 'done') parts.blackjack.bjKeep();
  const bets = {
    bj: G.phase === 'bet' && { bet: G.bet, side: app.SIDE, behind: app.BEHIND, behside: app.BEHSIDE, undo: app.BSTK },
    rl: !app.RSPIN && { bets: app.RB, called: app.RCALL, undo: app.RSTK },
  };
  sessionStorage.setItem(BETS_KEPT, JSON.stringify(bets));
}

/* on opening, before the tables are drawn. hand: a saved hand is going back on the blackjack table, with its own bets */
export function betsBack(hand: boolean) {
  try {
    const kept = JSON.parse(sessionStorage.getItem(BETS_KEPT) || 'null');
    sessionStorage.removeItem(BETS_KEPT);
    if (kept?.rl) {
      app.RB = kept.rl.bets;
      app.RCALL = kept.rl.called;
      app.RSTK = kept.rl.undo;
    }
    if (kept?.bj && !hand) {
      parts.blackjack.G.bet = kept.bj.bet;
      app.SIDE = kept.bj.side;
      app.BEHIND = kept.bj.behind;
      app.BEHSIDE = kept.bj.behside;
      app.BSTK = kept.bj.undo;
    }
  } catch {
    /* storage blocked: the tables open empty, and the money was never taken */
  }
}

export function updateNow() {
  try {
    betsKeep();
  } catch {
    /* storage blocked: the bets go back to the pot */
  }
  ls('ct_noask', 1);
  location.reload();
}

export function init() {
  /* coming back, not leaving: an answer that comes as the app goes away would make it rest when it is back. A touch says so too, in case the phone doesn't */
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) updateAsk(ASK_BACK);
  });
  document.addEventListener('pointerdown', () => updateAsk(ASK_BACK), { capture: true, passive: true });
  setTimeout(updateAsk, ASK_FIRST, ASK_BACK);
  setInterval(updateAsk, ASK_LOOK, ASK_REST);
  hook('dealing', () => {
    if (update.pill) updateIgnored = true;
    if (update.ready) updateLook();
  });
}
