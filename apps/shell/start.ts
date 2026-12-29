/* Opens the app: brings back what was saved, draws the first page and starts the clocks. Loads last. */
import { initSwipes } from './swipes.ts';
import { DAY, NH, dayUI, pushGo, pushSync, pushWarm, riskBanner, warmAsk } from './daily.ts';
import {
  $, addCoin, app, applyAnim, c2Put, C2S, fetched, ls, parts, PIECES, renderCoins, saveSet, hook, seasonApply, SET, toast, walFmt, xauto, xq,
} from '@casino/state';
import { NAV, PSC, show } from './nav.ts';
import { introShow, pnAsk, welShow } from './welcome.ts';
import { unsaved } from './Popups.svelte';
import { EVP, coinExpire, milestone, streakLost } from './events.ts';
import { betsBack } from './update.svelte.ts';
import { c2Mine, frLoad, rulesChanged, syncUI } from './settings.ts';

/* career mode: its file loads only once the player has earned the invitation */
function careerLoad(cb?: () => void) {
  if (app.Career) {
    if (cb) cb();
    return;
  }
  fetched('career', () => import('@casino/career')).then(
    () => {
      if (cb) cb();
    },
    () => {
      /* no connection: asked for again next time */
    },
  );
}

/* After hours, the arcade behind the Practice hub. id: the machine to stand at */
export function arcadeOpen(id?: string) {
  if (app.Arcade) {
    app.Arcade.enter(id);
    return;
  }
  fetched('arcade', () => import('@casino/arcade')).then(
    () => {
      app.Arcade.enter(id);
    },
    () => {
      toast("Couldn't open After hours. Check your connection and try again", { mood: 'sad' });
    },
  );
}

function careerOk() {
  return (
    parts.blackjack.GS.hands >= 200 &&
    parts.blackjack.GS.dec > 0 &&
    parts.blackjack.GS.ok / parts.blackjack.GS.dec >= 0.9 &&
    parts.blackjack.GS.net >= 5000
  );
}

export function careerAsk() {
  const c = ls('ct_career');
  if (c?.on || !careerOk()) return;
  careerLoad(() => {
    setTimeout(function w() {
      if (!$('xmod').hidden || PSC.y < 1 || !['bet', 'done'].includes(parts.blackjack.G.phase) || NAV.g !== 'bj' || NAV.v !== 'play') {
        setTimeout(w, 600);
        return;
      }
      app.Career.ask();
    }, 1900);
  });
}
/* the phone wouldn't save something: the player is told once each time the app is open, when no hand or spin is under way */
let told = false;
function saveWarn() {
  if (told) return;
  told = true;
  setTimeout(function wait() {
    if (parts.blackjack.seatOpen() && !app.RSPIN) xauto(unsaved);
    else setTimeout(wait, 600);
  }, 1500);
}
/* asks the phone not to clear the save when it runs low on space. Without an answer, or on an older phone, nothing changes */
function saveKeep() {
  navigator.storage?.persist?.().catch(() => {});
}

// ---------- start
function bootPops() {
  if (ls('ct_noask')) {
    ls('ct_noask', null);
    return;
  }
  if (!ls('ct_v2')) {
    welShow();
    return;
  }
  if (pnAsk()) {
    introShow('solo');
    return;
  }
  bootRest();
}

export function msPending() {
  const s = DAY.streak;
  const mk = [3, 7, 14, 30].includes(s) || (s > 30 && s % 30 === 0);
  if (mk && DAY.last >= parts.practice.today() - 1 && !DAY.ms[s] && app.MSS !== s) {
    xq(() => {
      milestone(s);
    });
  }
}

export function bootRest() {
  if (DAY.wu >= parts.practice.today()) {
    msPending();
  }
  streakLost();
  warmAsk(pushWarm(NH));
  if (NH !== 'streak') {
    xq(() => {
      setTimeout(riskBanner, 600);
    });
  }
  if (NH && !pushWarm(NH)) {
    xq(() => {
      pushGo(NH);
    });
  }
}

let BDAY = parts.practice.today(); // the day the app was opened, or came back to

/* saved choices for Sounds that are no longer offered */
function soundMoves() {
  /* sounds became on by default. 'fallback' was the old default, saved with any other setting, so it moves once; Off stays off */
  if (!ls('ct_sndmig')) {
    if (SET.snd === 'fallback') {
      SET.snd = 'on';
      saveSet();
    }
    ls('ct_sndmig', 1);
  }
  /* 'If no haptics' could be picked until v2.4.1. It becomes what that player was hearing: nothing on a phone that vibrates, sounds on one that can't */
  if (SET.snd === 'fallback') {
    SET.snd = typeof navigator.vibrate === 'function' && SET.hap !== 'off' ? 'off' : 'on';
    saveSet();
  }
}

/* the season builds its snow in one go, which would hold up the first taps: the table comes first, in ms */
const SEASON_WAIT = 800;

/* everything the app does as it opens, in order */
export function start() {
  hook('unsaved', saveWarn);
  saveKeep();
  setInterval(() => {
    if (DAY.dbl && Date.now() > DAY.dbl - 1000 && Date.now() < DAY.dbl + 2000) dayUI();
  }, 1000);
  setInterval(parts.practice.ptBar, 250);
  setInterval(parts.blackjack.tipCoins, 400);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || parts.practice.today() === BDAY) return;
    BDAY = parts.practice.today();
    dayUI();
    streakLost();
    warmAsk();
    xq(() => {
      setTimeout(riskBanner, 600);
    });
  });
  if (!ls('ct_srmig')) {
    Object.keys(parts.practice.WK).forEach(k => {
      const w = parts.practice.WK[k];
      if (!parts.practice.SR[k]) {
        parts.practice.SR[k] =
          w[1] > 0 && w[2] < 3 ? { b: 0, d: parts.practice.today(), n: w[0], m: w[1] } : { b: 1, d: parts.practice.today() + 1, n: w[0], m: w[1] };
      }
    });
    ls('ct_sr', parts.practice.SR);
    ls('ct_srmig', 1);
  }
  if (!ls('ct_swmig')) {
    SET.swipe = 'on';
    saveSet();
    ls('ct_swmig', 1);
  }
  soundMoves();
  if (SET.friends) {
    delete SET.friends;
    saveSet();
  }
  if (!ls('ct_pmig')) {
    SET.partage = true;
    saveSet();
    ls('ct_pmig', 1);
  }
  Object.assign(DAY, ls('ct_day') || {});
  Object.assign(EVP, ls('ct_ev') || {});
  Object.assign(parts.practice.PATH, ls('ct_path') || {});
  Object.assign(parts.practice.RPATH, ls('ct_rpath') || {});
  Object.assign(parts.shop.SHOP, ls('ct_shop') || {});
  setTimeout(() => {
    pushSync(true);
  }, 2500);
  parts.shop.SHOP.eq = {
    felt: 'green',
    cb: 'red',
    chips: 'classic',
    wheel: 'wood',
    ball: 'ivory',
    cel: 'none',
    frame: 'none',
    title: 'rookie',
    cf: 'classic',
    fd: 'plain',
    coin: 'gold',
    ce: 'dashed',
    art: 'plain',
    look: 'classic',
    fm: 'a',
    ...parts.shop.SHOP.eq,
  };
  parts.shop.shopApply();
  if (ls('ct_career')) {
    careerLoad();
  }
  app.PB = ls('ct_pb') || {};
  parts.practice.arcadeLoad();
  applyAnim();
  initSwipes();
  dayUI();
  setTimeout(() => {
    bootPops();
    setTimeout(coinExpire, 4000);
  }, 700);
  $('walv').textContent = walFmt(app.WALLET);
  app.PCOINS = ls('ct_coins') || [];
  const HELD = parts.blackjack.stkBack(ls('ct_stake'));
  const op = Number(ls('ct_pend') || 0);
  const odd = app.PCOINS.filter(c => !PIECES.includes(c.a));
  if (odd.length) {
    app.PCOINS = app.PCOINS.filter(c => !odd.includes(c));
  }
  app.PCOINS.forEach(c => {
    c.ts = c.ts || Date.now();
  });
  ls('ct_coins', app.PCOINS);
  if (op > 0) {
    ls('ct_pend', 0);
  }
  odd.forEach(c => {
    if (c.a > 0) addCoin(c.a);
  });
  if (op > 0) {
    addCoin(op);
  }
  renderCoins();
  syncUI();
  if (!HELD) {
    parts.blackjack.G.bet = 0;
  }
  betsBack(!!HELD);
  if (!HELD) {
    parts.blackjack.previewSeats();
    if (app.WALLET < 10) {
      parts.blackjack.G.phase = 'broke';
    }
  }
  rulesChanged();
  parts.roulette.buildWheel();
  parts.roulette.buildLay();
  parts.roulette.setRView('grid');
  parts.roulette.rCoach();
  parts.shop.shSeed();
  parts.practice.newDrill();
  parts.practice.drShow();
  parts.practice.drUpd();
  parts.practice.qUpd();
  parts.blackjack.render();
  show();
  if (HELD) {
    void parts.blackjack.bjFrom(HELD);
  }
  (function () {
    let c = ls('ct_c2');
    if (c === '#6b6b6b') {
      c = '#8a8f98';
      ls('ct_c2', c);
    }
    if (!C2S.some(x => x[0] === c)) {
      c = '#7b4bb3';
    }
    c2Put(c);
    const el = $('s_c2');
    if (el) {
      el.value = c;
      el.onchange = function () {
        ls('ct_c2', el.value);
        c2Put(c2Mine());
        parts.roulette.renderR();
      };
    }
  })();
  frLoad();
  setTimeout(seasonApply, SEASON_WAIT);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      seasonApply();
    }
  });
}
