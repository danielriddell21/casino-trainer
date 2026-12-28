/* Settings, on the back of the player card, and moving progress to another phone. */
import { NAMES } from '@casino/rules';

import {
  $,
  app,
  C2S,
  hapSync,
  haptic,
  houseEdge,
  ls,
  motionOff,
  parts,
  saveSet,
  Screen,
  seasonApply,
  seasonNow,
  seasonSave,
  seasonSaved,
  SET,
  shakeOn,
  spd,
  wentWrong,
} from '@casino/state';
import { DAY, pushRow } from './daily.ts';
import { PSC, shTitle } from './nav.ts';
import { pcDraw } from './player-card.ts';
import { probeClose } from './probe.svelte.ts';
import { badgeNow, evToast } from './events.ts';
import { home } from './HomeScreen.svelte';

/* ---- Settings: one list on the back of the player card. PBACK: the back is showing; SROW: the open row; SASK: copy, paste or reset while it asks ---- */
export let PBACK = false;
let SASK = '';
let SSEC = 'table';
let SJUMP = 0;
export let SFLIP = false;

export const SSECS = [
  ['table', 'Table'],
  ['coach', 'Coach'],
  ['feel', 'Feel'],
  ['you', 'You'],
];

/* everyone at a table has their own £2 colour. P: the colours people would like, in order: the host, guests as they joined, then '' for each bot. The first to
   ask for a colour keeps it; the rest get one nobody has or asked for. near: a colour to leave until last; Match goes after it, as each set draws it
   differently */
export function c2Deal(P: string[], near: string) {
  const got = P.map((v, i) => (v && P.indexOf(v) === i ? v : ''));
  const L = C2S.slice(1)
    .map(c => c[0])
    .sort((a, b) => Number(a === near) - Number(b === near))
    .concat(C2S[0][0])
    .filter(v => !got.includes(v));
  return got.map(v => v || (L.shift() as string));
}

/* you, then the four seats. The set's own £2 is gold on Noir, so there yellow is left until last; grey, the other lookalike (Platinum), is last anyway */
/* your own £2 now: at a shared table somebody ahead of you may have your colour */
export function c2Mine() {
  return (frOn() && app.Friends.c2) || $('s_c2').value;
}

export function c2All() {
  return c2Deal([$('s_c2').value, '', '', '', ''], parts.shop.SHOP.eq.chips === 'noir' ? C2S[1][0] : '');
}

/* the name and ID a shared table will know this phone by. The name comes from a list (NAMES in rules.js), so nothing needs moderating. ct_me stays on this
   phone: Move my progress and Start again leave it alone, or two phones would be one player */
export function me() {
  let m = ls('ct_me');
  if (!m || typeof m.id !== 'string' || m.id.length !== 32) {
    m = {
      id: Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''),
      name: '',
    };
  }
  return m;
}

export function meName(n: string) {
  const m = me();
  m.name = NAMES.includes(n) ? n : '';
  ls('ct_me', m);
}

/* the list itself is Settings.svelte. This is what it shows: every value by the id of its select, and what isn't one */
export const settings = new Screen();
let LIST: any = null;

export function settingsNow() {
  return LIST;
}

function setList() {
  const value: Record<string, string> = {};
  $('oldset')
    .querySelectorAll('select')
    .forEach(e => {
      value[e.id] = e.value;
    });
  return {
    value,
    open: app.SROW,
    ask: SASK,
    code: SASK === 'copy' ? pxCode() : '',
    title: String(shTitle()),
    edge: app.EDGE,
    bots: parts.blackjack.botN(),
    goal: DAY.goal,
    name: ls('ct_me')?.name || '',
    reminders: pushRow(),
    matches: parts.shop.SHOP.eq.chips && parts.shop.SHOP.eq.chips !== 'classic' && $('s_c2').value === C2S[0][0],
    music: SET.snd !== 'off',
    shake: seasonNow()?.shake && window.DeviceMotionEvent,
  };
}

export function renderSet() {
  if (!PBACK) return;
  const b = $('profbody');
  const at = b.scrollTop;
  LIST = setList();
  settings.redraw();
  b.scrollTop = at;
  setMark(SSEC);
  setSpy();
}

/* the printed names jump to a section, and follow the list as it scrolls */
function setSecs() {
  return Array.from($('profbody').querySelectorAll('.gh[data-sec]'));
}

function setMark(v: string) {
  SSEC = v;
  $('cbtabs')
    .querySelectorAll('button')
    .forEach(b => {
      b.classList.toggle('on', b.dataset.v === v);
      b.setAttribute('aria-current', b.dataset.v === v);
    });
}

export function setSpy() {
  if (!PBACK || Date.now() < SJUMP) return;
  const b = $('profbody');
  const y = b.offsetTop + b.scrollTop;
  let cur = 'table';
  setSecs().forEach(h => {
    if (h.offsetTop - y < 90) {
      cur = h.dataset.sec;
    }
  });
  setMark(b.scrollTop > 4 && b.scrollTop + b.clientHeight >= b.scrollHeight - 24 ? 'you' : cur);
}

export function setJump(v: string) {
  const b = $('profbody');
  const h = setSecs().find(x => x.dataset.sec === v);
  SJUMP = Date.now() + 600;
  setMark(v);
  haptic('tap');
  if (!h) return;
  b.scrollTo({ top: h.offsetTop - b.offsetTop - 8, behavior: motionOff() ? 'auto' : 'smooth' });
}

export function setAsk(v?: string) {
  SASK = v || '';
  SJUMP = Date.now() + 600;
  SSEC = 'you';
  renderSet();
  const q = document.querySelector('.nset .ask');
  if (q) {
    q.scrollIntoView({ block: 'nearest' });
  }
}

/* which side of the card is showing */
export function setFace(back: boolean) {
  probeClose();
  PBACK = back;
  app.SROW = '';
  SASK = '';
  SSEC = 'table';
  SJUMP = 0;
  $('psheet').classList.toggle('back', back);
  $('psheet').setAttribute('aria-label', back ? 'Settings' : 'Player card');
  $('profbody').classList.toggle('nset', back);
  if (back) {
    renderSet();
  } else {
    pcDraw();
  }
  $('profbody').scrollTop = 0;
}

/* half a turn out, swap sides, half a turn in */
export function setFlip(back: boolean, d?: number) {
  const s = $('psheet');
  const g = (d || (back ? 1 : -1)) * 90;
  const f = spd();
  const at = s.style.rotate || 'y 0deg';
  if (SFLIP || PBACK === back) return;
  if (motionOff()) {
    s.style.rotate = '';
    setFace(back);
    return;
  }
  SFLIP = true;
  s.style.transformOrigin = '50% 50%';
  s.style.rotate = '';
  s.animate([{ rotate: at }, { rotate: `y ${g}deg` }], { duration: 190 * f, easing: 'ease-in' }).onfinish = function () {
    if (PSC.y < 1) {
      setFace(back);
    }
    s.animate([{ rotate: `y ${-g}deg` }, { rotate: 'y 0deg' }], { duration: 260 * f, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = function () {
      s.style.transformOrigin = '';
      SFLIP = false;
    };
  };
}

/* who this phone is, and its table with friends, never go with a code */
const PXOWN = new Set(['ct_me', 'ct_fr']);

function pxGoes(k: string) {
  return k.startsWith('ct_') && !PXOWN.has(k);
}

/* a code can come from anyone, and some saved words are drawn as markup. The coach's coloured ones (bresTxt, sideText) are all that may stay: any other tag
   loses its <, so it is only words */
function pxClean(saved: string) {
  try {
    return JSON.stringify(JSON.parse(saved)).replace(/<(?!(?:b|span) class=\\"[gb]\\">|\/(?:b|span)>)/g, '');
  } catch {
    /* not something the app saved: it counts as unset */
    return 'null';
  }
}

function pxCode() {
  const o: Record<string, string | null> = {};
  try {
    Object.keys(localStorage).forEach(k => {
      if (pxGoes(k)) o[k] = localStorage.getItem(k);
    });
  } catch {
    /* the phone keeps nothing: the code is empty */
  }
  const bytes = new TextEncoder().encode(JSON.stringify(o));
  return `CT1.${btoa(Array.from(bytes, b => String.fromCodePoint(b)).join(''))}`;
}

export function pxOut() {
  const b = document.querySelector('.nset [data-k=pxout]') as HTMLElement;
  const no = () => {
    setAsk('copy');
    $('pxt').select();
  };
  try {
    navigator.clipboard.writeText(pxCode()).then(() => {
      b.textContent = 'Copied ✓';
      setTimeout(() => {
        b.textContent = 'Copy';
      }, 2000);
    }, no);
  } catch {
    /* no clipboard here: show the code to copy by hand */
    no();
  }
}

/* the same from the popup about the Home Screen */
export function pxHome() {
  const no = () => {
    home.failed = true;
  };
  try {
    navigator.clipboard.writeText(pxCode()).then(() => {
      home.copied = true;
      home.failed = false;
    }, no);
  } catch {
    /* no clipboard in this browser */
    no();
  }
}

export function dwFill(v: number, i: number) {
  if (v >= 25) return '#b8922e';
  return i % 2 ? '#b3262c' : '#1b1b1b';
}

function pxSay(text: string) {
  $('pxe').textContent = text;
  $('pxe').hidden = false;
}

function pxPut(all: Record<string, string>) {
  Object.keys(localStorage)
    .filter(k => k.startsWith('ct_') && k !== 'ct_me')
    .forEach(k => localStorage.removeItem(k));
  Object.keys(all).forEach(k => localStorage.setItem(k, all[k]));
}

/* puts the code's progress in place of what is here. If any of it can't be saved, all of what was here comes back. Answers with whether it worked */
function pxSwap(code: Record<string, unknown>) {
  const next: Record<string, string> = { ct_noask: '1' };
  const old: Record<string, string> = {};
  Object.keys(code)
    .filter(k => pxGoes(k) && k !== 'ct_noask' && typeof code[k] === 'string')
    .forEach(k => {
      next[k] = code[k] as string;
    });
  Object.keys(localStorage)
    .filter(k => k.startsWith('ct_') && k !== 'ct_me')
    .forEach(k => {
      old[k] = localStorage.getItem(k) as string;
    });
  try {
    pxPut(next);
    return true;
  } catch {
    /* no room for it */
    pxPut(old);
    return false;
  }
}

export function pxLoad() {
  const v = $('pxt').value.trim();
  let o: Record<string, unknown> | null = null;
  try {
    if (!v.startsWith('CT1.')) {
      throw new Error('not a progress code');
    }
    const bytes = Uint8Array.from(atob(v.slice(4)), c => c.codePointAt(0) as number);
    o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (
      !o ||
      typeof o !== 'object' ||
      Array.isArray(o) ||
      typeof o.ct_w !== 'string' ||
      !Object.keys(o).some(k => /^ct_(s|day|bdg|shop|path)$/.test(k))
    ) {
      throw new Error('no progress in code');
    }
    for (const [k, saved] of Object.entries(o)) {
      if (typeof saved === 'string') {
        o[k] = pxClean(saved);
      }
    }
  } catch {
    pxSay("That code doesn't look right. Copy it again.");
    return;
  }
  if (pxSwap(o as Record<string, unknown>)) {
    location.reload();
  } else {
    pxSay('Too big to save. Nothing changed. Copy it again.');
  }
}

// ---------- settings UI
export function syncUI() {
  $('r_dk').value = app.RULES.decks;
  $('r_pk').value = app.RULES.peek ? 1 : 0;
  $('r_17').value = app.RULES.h17 ? 1 : 0;
  $('r_db').value = app.RULES.dbl;
  $('r_das').value = app.RULES.das ? 1 : 0;
  $('r_cs').value = app.RULES.csm ? 1 : 0;
  $('s_nb').value = parts.blackjack.botN();
  $('s_lvl').value = SET.level;
  $('s_det').value = SET.detail || 'why';
  $('s_exp').value = SET.explain;
  $('s_tiph').value = SET.tiph || '10';
  $('s_ride').value = SET.ride || 'ride';
  $('s_text').value = SET.text || 'normal';
  $('s_anim').value = SET.anim;
  $('s_hap').value = SET.hap || 'on';
  $('s_snd').value = SET.snd || 'on';
  $('s_mus').value = SET.mus || 'on';
  $('s_swp').value = SET.swipe || 'off';
  $('s_xdrop').value = SET.xdrop || 'off';
  $('s_xrev').value = SET.xrev || 'off';
  $('s_xcol').value = SET.xcol || 'on';
  $('s_xmas').value = SET.xmas || 'on';
  $('s_xshk').value = shakeOn() ? 'on' : 'off';
  $('zr').value = SET.partage ? '1' : '0';
}

export function qRes(a: number, p: number, win: unknown, hb: unknown) {
  if (win) return `£${a} × ${p} = +£${a * p}`;
  return hb ? `half back, -£${a / 2}` : `loses -£${a}`;
}

export function qZero(n: number) {
  if (n !== 0) return '';
  return SET.partage ? '<br>Zero: even-money bets get half back; other outside bets lose.' : '<br>Zero: every outside bet loses.';
}

function npoSync() {
  if (app.RULES.peek && parts.practice.SETS.bj?.m === 'nopeek') {
    parts.practice.SETS.bj = null;
    parts.practice.saveSets();
  }
  parts.practice.pracUI();
}

export function rulesChanged() {
  npoSync();
  app.EDGE = houseEdge(app.RULES);
  app.BC = {};
  app.chartDirty = true;
  if (app.DR) {
    parts.practice.drEval();
    if (!app.DR.locked) parts.practice.drShow();
  }
  parts.blackjack.renderPlay();
}

/* friends.js runs the shared table */
export function frOn() {
  return !!app.Friends?.on;
}

export function frLoad() {
  import('./friends/friends.ts').catch(e => {
    /* no connection: the app plays on without friends */
    wentWrong(`friends not loaded: ${e}`);
  });
}

/* what this area listens for, once the page is there */
export function init() {
  if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
  ['r_dk', 'r_pk', 'r_17', 'r_db', 'r_das', 'r_cs'].forEach(i => {
    $(i).onchange = function () {
      if (frOn()) {
        syncUI();
        evToast('🎩 A shared table has its own rules');
        return;
      }
      app.RULES = {
        decks: +$('r_dk').value,
        peek: $('r_pk').value === '1',
        h17: $('r_17').value === '1',
        dbl: $('r_db').value,
        das: $('r_das').value === '1',
        csm: $('r_cs').value === '1',
      };
      ls('ct_r', app.RULES);
      rulesChanged();
    };
  });
  [
    's_lvl',
    's_det',
    's_exp',
    's_tiph',
    's_ride',
    's_text',
    's_anim',
    's_hap',
    's_snd',
    's_mus',
    's_swp',
    's_xdrop',
    's_xrev',
    's_xcol',
    's_xmas',
    'zr',
  ].forEach(i => {
    $(i).onchange = function () {
      SET.level = $('s_lvl').value;
      SET.detail = $('s_det').value;
      SET.explain = $('s_exp').value;
      SET.tiph = $('s_tiph').value;
      SET.ride = $('s_ride').value;
      SET.text = $('s_text').value;
      SET.anim = $('s_anim').value;
      SET.hap = $('s_hap').value;
      hapSync();
      SET.snd = $('s_snd').value;
      SET.mus = $('s_mus').value;
      SET.swipe = $('s_swp').value;
      SET.xdrop = $('s_xdrop').value;
      SET.xrev = $('s_xrev').value;
      SET.xcol = $('s_xcol').value;
      const xo = SET.xmas;
      SET.xmas = $('s_xmas').value;
      if (xo !== 'off' && SET.xmas === 'off' && !seasonSaved('christmas').hum) {
        seasonSave('christmas', 'hum', 1);
        setTimeout(badgeNow, 0);
      }
      setTimeout(seasonApply, 0);
      if (SET.xcol === 'off') {
        parts.practice.bankCoins();
      }
      if (frOn() && $('zr').value === '0') {
        $('zr').value = '1';
        evToast('🎩 A shared table has its own rules');
      }
      SET.partage = $('zr').value === '1';
      saveSet();
      syncUI();
      parts.roulette.renderR();
      if (parts.blackjack.seatOpen()) {
        parts.blackjack.render();
      }
    };
  });
  $('s_nb').onchange = function () {
    parts.blackjack.seatCount(+$('s_nb').value);
  };
  parts.roulette.LS.addEventListener?.('change', () => {
    parts.roulette.buildLay();
    parts.roulette.renderR();
  });
}
