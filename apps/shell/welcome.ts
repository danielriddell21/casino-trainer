/* The invitation and the hands-on tour. */
import { $, app, haptic, ls, parts, Screen, SET, walFmt, xmod, XQ } from '@casino/state';
import { CP, CSC, NAV, PSC, cardsShut, pgGo, show } from './nav.ts';
import { PBACK, SFLIP } from './settings.ts';
import { pushOK, warmAsk, warmStart } from './daily.ts';
import { invitation, notify, tourOver } from './Popups.svelte';
import { bootRest } from './start.ts';

/* welcome: shown once (ct_v2) to everyone opening v2, and to new players in place of an intro. The invitation, then a tour on the real controls. WEL: 0 off, 1
   invitation, 2 tour */
export let WEL = 0;
let WELN = false;

/* what is new, or for someone new what there is: a picture, its name and a few words */
const ROWS = {
  new: [
    ['bj', 'Play', 'Full tables, practice chips only'],
    ['prac', 'Practice', 'Right answers earn chips'],
    ['chart', 'Strategy card', 'The right move for any hand'],
    ['pot', 'Player card', 'Your streak, badges and shop'],
    ['hist', 'History', 'Every round you play'],
  ],
  mouse: [
    ['bj', 'A new page bar', 'Click a name to go there'],
    ['chart', 'Strategy card', 'Click it for the right move'],
    ['pot', 'Player card', 'Click it for the shop'],
    ['prac', 'A new Practice page', 'Every drill is one click away'],
    ['hist', 'Play history', 'Every round, kept for 30 days'],
  ],
  v2: [
    ['bj', 'Drag the chip', 'It moves you between pages'],
    ['chart', 'Strategy card', 'Pull it down for the right move'],
    ['pot', 'Player card', 'Pull it down for the shop'],
    ['prac', 'A new Practice page', 'Every drill is one tap away'],
    ['hist', 'Play history', 'Every round, kept for 30 days'],
  ],
};

/* a computer with a mouse or a trackpad, where nobody swipes */
function mouse() {
  return matchMedia('(hover:hover) and (pointer:fine)').matches;
}

export function welShow() {
  WEL = 1;
  WELN = !ls('ct_intro');
  const back = mouse() ? 'mouse' : 'v2';
  xmod(invitation, { isNew: WELN, rows: ROWS[WELN ? 'new' : back], pot: walFmt(app.WALLET) });
  $('xmod').classList.add('inv');
}

let WAID = 8000; // the tests make it shorter

/* m: what a step says, and where it points, to someone with a mouse */
const WST = [
  {
    el() {
      return document.querySelector('.nav>div');
    },
    at() {
      return $('cchip');
    },
    to: 'translateX(105px)',
    h: 'Drag the chip',
    p: 'Slide it across to Practice.',
    m: { h: 'Click Practice', p: 'The bar takes you from page to page.', at: () => $('v_prac'), to: 'scale(.7)' },
    aid() {
      pgGo(1);
    },
  },
  {
    el() {
      return document.querySelector('.ishub .phero');
    },
    h: 'The new Practice page',
    n: 'This is Practice',
    p() {
      return `Not sure where to start? ${document.querySelector('.ishub .phero b')?.textContent} is picked for you.`;
    },
  },
  {
    el() {
      return document.querySelector('.ishub .drl');
    },
    h: 'Or pick a drill',
    p: 'Each one is a set of 10. Right answers earn chips for your pot.',
  },
  {
    pg: 'prac',
    go: 'hist',
    el() {
      return document.querySelector('.nav>div');
    },
    at() {
      return $('cchip');
    },
    to: 'translateX(105px)',
    h: 'Drag it once more',
    p: 'Slide it across to History.',
    m: { h: 'Now click History', p: 'Every round you play is kept here.', at: () => $('v_hist'), to: 'scale(.7)' },
    aid() {
      pgGo(2);
    },
  },
  {
    pg: 'hist',
    el() {
      return innerHeight < 350 ? $('hwkh') : document.querySelector('#histbody .hscard');
    },
    at() {
      return document.querySelector('#hwkh button');
    },
    to: 'scale(.7)',
    h: 'Go back a week',
    p: 'These are examples. Yours are saved from today. Tap ‹ or swipe right.',
    m: { p: 'These are examples. Yours are saved from today. Click ‹.' },
    end() {
      return (
        parts.history.HW < 0 && parts.history.HWT === null && Math.abs($('hwks').scrollLeft - (parts.history.HW + 3) * $('hwks').clientWidth) < 2
      );
    },
  },
  {
    pg: 'hist',
    el() {
      return document.querySelector('#hlist .hss');
    },
    to: 'scale(.7)',
    h: 'Tap a day',
    m: { h: 'Click a day' },
    p() {
      return `It opens to show every ${hWord()}.`;
    },
    end() {
      return app.HO !== null;
    },
  },
  {
    pg: 'hist',
    el() {
      const m = document.querySelector('#hlist .hsr em');
      return m ? m.closest('.hsr') : document.querySelector('#hlist .hsr');
    },
    to: 'scale(.7)',
    h() {
      return `Now tap a ${hWord()}`;
    },
    m: { h: () => `Now click a ${hWord()}` },
    p() {
      return NAV.g === 'bj' ? 'See the cards and your moves.' : 'See your bets and where it landed.';
    },
    big() {
      return !$('hround').hidden;
    },
  },
  {
    pg: 'hist',
    el() {
      return $('hsec');
    },
    at() {
      return $('hsec').firstElementChild;
    },
    to() {
      return parts.roulette.LZ.matches ? 'translateY(52px)' : 'translateX(120px)';
    },
    h: 'Slide to Over time',
    p() {
      return `Drag it ${parts.roulette.LZ.matches ? 'down' : 'across'}, or tap it.`;
    },
    m: { h: 'Click Over time', p: 'It draws your month as graphs.', at: () => $('hsec').lastElementChild, to: 'scale(.7)' },
    aid() {
      ($('hsec').lastElementChild as HTMLElement).click();
    },
    end() {
      return app.HSEC === 'time';
    },
  },
  {
    pg: 'hist',
    el() {
      return document.querySelector(innerHeight < 350 ? '.hsc h4' : '.hsc section');
    },
    h: 'Money won or lost',
    p: 'One bar a day. Green is a day up, red is a day down.',
  },
  {
    pg: 'hist',
    el() {
      return document.querySelector(`.hsc section+section${innerHeight < 350 ? ' h4' : ''}`);
    },
    h() {
      return NAV.g === 'bj' ? 'Right moves' : 'House edge a spin';
    },
    p() {
      return NAV.g === 'bj'
        ? 'How often you made the best move each day. Higher is better.'
        : 'What a spin cost you on average each day. Lower is better.';
    },
  },
  {
    pg: 'hist',
    el() {
      return $('scard');
    },
    to: 'translateY(110px)',
    h: 'Pull down the strategy card',
    p: 'It shows the right move for any hand.',
    m: { h: 'Click the strategy card', to: 'scale(.7)' },
    c() {
      return CSC;
    },
  },
  {
    pg: 'hist',
    el() {
      return $('wal');
    },
    to: 'translateY(110px)',
    h: 'Pull down your player card',
    p: 'Your streak and badges are here. Settings are on the back.',
    m: { h: 'Click your player card', to: 'scale(.7)' },
    flip: 1,
    c() {
      return PSC;
    },
    aid() {
      PSC.open();
    },
  },
  {
    pg: 'hist',
    el() {
      return $('psshop');
    },
    to: 'scale(.7)',
    h: 'Now tap Shop',
    m: { h: 'Now click Shop' },
    p: 'Your pot buys new looks for the table.',
    aid() {
      parts.shop.shOpen();
    },
    end() {
      return !$('shop').hidden;
    },
    back() {
      return $('shop').hidden && PSC.y >= 1;
    },
  },
  {
    pg: 'hist',
    el() {
      if (!WSH || !WSH.isConnected) {
        WSH = $('shbody').querySelector('.shi:not(.on):not([data-v^="cel."]):not([data-v^="fm."])');
      }
      return WSH;
    },
    to: 'scale(.7)',
    side: 1,
    h: 'Tap something you like',
    m: { h: 'Click something you like' },
    p: 'You can try on anything, even before you own it.',
    end() {
      return WSH && WSH.classList.contains('on');
    },
  },
  {
    pg: 'hist',
    el() {
      return $('shwin');
    },
    h: 'See it on your table',
    p: 'Only looking. Nothing changes until you buy it or use it.',
  },
  {
    pg: 'hist',
    el() {
      return $('shbody').querySelector('.shi.lk');
    },
    h: 'Locked ones are earned',
    p() {
      const t = $('shbody').querySelector('.shi.lk');
      return `${t?.querySelector('b')?.textContent} needs: ${t?.querySelector('small')?.textContent}.`;
    },
  },
];

/* the thing in the Shop that the tour points at */
let WSH: HTMLElement | null = null;

export function welAid() {
  const D = $('wdim');
  const i = +(D.dataset.i as string);
  tourStuck(false);
  if (WST[i].aid) {
    WST[i].aid();
  }
  setTimeout(
    () => {
      if (D.isConnected) {
        welStep(i + 1);
      }
    },
    WST[i].aid ? 900 : 0,
  );
}

function hWord() {
  return NAV.g === 'bj' ? 'hand' : 'spin';
}

function welTxt(t: string | (() => string)) {
  return typeof t === 'function' ? t() : t;
}

export const tour = new Screen();
let TOUR: any = null;

export function tourNow() {
  return TOUR;
}

function tourStuck(on: boolean) {
  TOUR = Object.assign({}, TOUR, { stuck: on });
  tour.redraw();
}

function welClear() {
  TOUR = null;
  tour.redraw();
}

/* ask: Skip was tapped, so it checks first. Skip sits on the left, away from where Next was a moment ago */
export function welStep(i: number, ask?: boolean) {
  welClear();
  $('xmod').hidden = true;
  WEL = 2;
  app.HX = app.HX || parts.history.hDemo();
  const pg = !i || !WST[i] ? 'play' : WST[i].pg;
  if (pg && NAV.v !== pg) {
    NAV.v = pg;
    show();
  }
  if (i >= WST.length) {
    parts.shop.shShut();
    xmod(tourOver, { isNew: WELN });
    return;
  }
  const hov = mouse();
  const s = hov ? { ...WST[i], ...WST[i].m } : WST[i];
  let el = s.el();
  const k = s.c && s.c();
  let was = false;
  let fl = SET.swipe === 'off';
  let RK = '';
  if (el && s.pg === 'hist' && !k) {
    el.scrollIntoView({ block: 'nearest' });
  }
  if (!el || !el.offsetWidth) {
    welStep(i + 1);
    return;
  }
  let back = '';
  if (k) back = hov ? 'Click outside to close it' : 'Now push it back up';
  else if (s.big) back = 'Now close it';
  TOUR = {
    key: {},
    step: i,
    of: WST.length,
    hand: s.to ? welTxt(s.to) : '',
    card: !!k,
    back,
    leaving: ask,
    title: ask ? 'Leave the tour?' : welTxt((WELN && s.n) || s.h),
    text: ask ? 'It only shows once.' : welTxt(s.p),
    stuck: false,
  };
  tour.redraw();
  const D = $('wdim');
  const B = $('wblk');
  const R = $('wring');
  const H = $('wgho');
  const P = $('wback');
  const S = $('wsay');
  function put() {
    el = s.el();
    if (!el) return;
    const r = el.getBoundingClientRect();
    const hb = $('hlist') && $('hlist').contains(el) ? $('histbody').getBoundingClientRect().bottom : innerHeight;
    const q = ((s.at && s.at()) || el).getBoundingClientRect();
    const K = [r.left, r.top, r.right, r.bottom, q.left, q.top, hb].join();
    if (K === RK) return;
    RK = K;
    const x = Math.max(2, r.left - 5);
    const y = Math.max(2, r.top - 5);
    const X = Math.min(innerWidth - 2, r.right + 5);
    const Y = Math.min(innerHeight - 2, hb, r.bottom + 5);
    D.style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${[
      [x, y],
      [X, y],
      [X, Y],
      [x, Y],
      [x, y],
    ]
      .map(a => `${a[0]}px ${a[1]}px`)
      .join()})`;
    R.style.cssText = `left:${x}px;top:${y}px;width:${X - x}px;height:${Y - y}px`;
    if (H) {
      H.style.left = `${q.left + q.width / 2 - 19}px`;
      H.style.top = `${q.top + q.height / 2 - (k ? 8 : 19)}px`;
    }
    const z = +getComputedStyle(S).zoom || 1;
    const G = innerWidth - X;
    const left = x >= Math.min(G, 366 * z); // beside it: on the left if all of the bubble fits there, or else where there is more room
    const room = left ? x : G;
    if ((B || s.side) && innerWidth > innerHeight && room > 200) {
      S.style.left = `${(left ? x / 2 : X + G / 2) / z}px`;
      S.style.width = `min(350px,${(room - 16) / z}px)`;
      S.style.top = '50%';
      S.style.transform = 'translate(-50%,-50%)';
    } else if (y > S.offsetHeight * z + 26) {
      S.style.top = 'auto';
      S.style.bottom = `${(innerHeight - y + 18) / z}px`;
    } else {
      S.style.bottom = 'auto';
      S.style.top = `${Math.min(Y + (k && innerHeight >= 500 ? 90 : 18), innerHeight - S.offsetHeight * z - 8) / z}px`;
    }
  }
  put();
  /* stuck? Next turns up and does it for you */
  if (s.to && !ask) {
    setTimeout(() => {
      if (D.isConnected && !S.querySelector('.go')) {
        tourStuck(true);
      }
    }, WAID);
  }
  if (!B) {
    (function t() {
      if (!D.isConnected) return;
      put();
      const g = s.go ? 2 : 1;
      let mv = false;
      if (k) mv = k.y < 0.98;
      else if (s.big) mv = s.big();
      else if (!s.end) mv = CP > g - 0.98;
      let end;
      if (k) {
        [D, R, S, H].forEach(e => {
          e.style.visibility = mv ? 'hidden' : '';
        });
        if (k.y < 0.02) {
          was = true;
        }
        P.hidden = !was || k.y > 0.5;
        if (s.flip) {
          if (PBACK) {
            fl = true;
          }
          let pt = PBACK ? 'Now swipe it back' : 'Swipe it sideways';
          if (hov) {
            pt = PBACK ? 'Now click Flip back' : 'Click ⚙ to turn it over';
          }
          if (P.textContent !== pt) {
            P.textContent = pt;
          }
          end = was && fl && !PBACK && !SFLIP && k.y < 0.02;
        } else {
          end = was && k.y >= 1;
        }
      } else if (s.big) {
        [D, R, S, H].forEach(e => {
          e.style.visibility = mv ? 'hidden' : '';
        });
        if (mv) {
          was = true;
        }
        P.hidden = !mv;
        end = was && !mv;
      } else if (s.end) {
        if (s.back && s.back()) {
          welStep(i - 1);
          return;
        }
        end = s.end();
      } else {
        H.style.visibility = mv ? 'hidden' : '';
        end = NAV.v === (s.go || 'prac') && CP === g;
      }
      if (end) {
        haptic('good');
        setTimeout(
          () => {
            if (D.isConnected) {
              welStep(i + 1);
            }
          },
          k ? 120 : 400,
        );
        return;
      }
      requestAnimationFrame(t);
    })();
  }
}

export function welEnd(skip?: boolean) {
  welClear();
  cardsShut();
  parts.shop.shShut();
  WEL = 0;
  app.HX = null;
  app.HSEC = 'rounds';
  if (NAV.v === 'hist') {
    parts.history.histOpen();
  }
  $('xmod').hidden = true;
  ls('ct_v2', 1);
  ls('ct_intro', 1);
  if (WELN && !skip) {
    if (pnAsk()) {
      introShow('new');
    } else {
      warmStart();
    }
    return;
  }
  setTimeout(() => {
    if (WELN) {
      warmAsk();
    } else if (pnAsk()) {
      introShow('solo');
    } else {
      bootRest();
    }
    if ($('xmod').hidden && XQ.length) {
      XQ.shift()?.();
    }
  }, 250);
}

export function pnAsk() {
  return pushOK() && !ls('ct_pnask') && Notification.permission === 'default';
}

/* asks once about notifications: v is 'new' straight after the welcome, 'solo' on a later open */
export function introShow(v: string) {
  xmod(notify, { v });
}

/* what this area listens for, once the page is there */
export function init() {
  /* a finger that starts in the gap keeps going over the dimmed part */
  addEventListener(
    'pointerdown',
    e => {
      if (WEL === 2 && $('wdim') && !(e.target as Element).closest('#wdim')) {
        $('wdim').classList.add('off');
      }
    },
    true,
  );
  ['pointerup', 'pointercancel'].forEach(n => {
    addEventListener(
      n,
      () => {
        if ($('wdim')) {
          $('wdim').classList.remove('off');
        }
      },
      true,
    );
  });
  document.addEventListener(
    'click',
    e => {
      if (
        WEL === 2 &&
        (e.target as Element).closest('.hcard [data-k]') &&
        !(e.target as Element).closest('[data-k=open],[data-k=setback]') &&
        !((e.target as Element).closest('#psshop') && !$('wback'))
      ) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true,
  );
  /* on the tour the cards only open, close and turn over, and Shop waits for its step */
  addEventListener('resize', () => {
    setTimeout(() => {
      if (WEL === 2 && $('wdim')) {
        welStep(+($('wdim').dataset.i as string));
      }
    }, 150);
  });
}
