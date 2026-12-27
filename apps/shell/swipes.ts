/* The swipes of the frame: from page to page, between the two games, over the strategy card and the player card, and pulling a sheet down. */
import { $, addSwipe, app, follow, haptic, motionOff, parts, setSel, snapBack, swapAnim, type Swipe } from '@casino/state';
import { csRender } from './strategy-card.ts';
import { CARDS, NAV, PGT, PSC, gameGo, pageSwipe, pgEl, segDraw } from './nav.ts';
import { pcDraw } from './player-card.ts';
import { PBACK, SFLIP, renderSet, setFlip } from './settings.ts';
import { WEL } from './welcome.ts';

/* a swipe that goes along a list of pages. target: the page now. list: them all. get, set: which one is open */
function tabSwipe(
  el: HTMLElement,
  target: () => HTMLElement | null,
  list: () => string[],
  get: () => string,
  set: (v: string) => void,
  ok: Swipe['ok'],
) {
  addSwipe(el, {
    axis: 'x',
    ok,
    move(d) {
      const a = list();
      const j = a.indexOf(get()) + (d < 0 ? 1 : -1);
      follow(target(), d, j >= 0 && j < a.length);
    },
    end(d) {
      const a = list();
      const j = a.indexOf(get()) + (d < 0 ? 1 : -1);
      if (Math.abs(d) < 60 || j < 0 || j >= a.length) {
        snapBack(target());
        return;
      }
      swapAnim(target, d < 0 ? 1 : -1, () => {
        set(a[j]);
      });
      haptic('tap');
    },
  });
}

export function initSwipes() {
  ['section.panel', '#hist', '.tdrop'].forEach(q => {
    document.querySelectorAll<HTMLElement>(q).forEach(pageSwipe);
  });
  addSwipe(document.querySelector<HTMLElement>('.top'), {
    axis: 'x',
    ok(e) {
      return !app.RSPIN && PGT < 0 && !(e.target as Element).closest('#wal,#scard,#hold');
    },
    move(d) {
      const bj = NAV.g === 'bj';
      const can = bj ? d > 0 : d < 0;
      const p = d / ((document.querySelector('.seg') as HTMLElement).offsetWidth / 2);
      if (segDraw(bj ? Math.max(-0.04, Math.min(1, p)) : Math.min(1.04, Math.max(0, 1 + p)), true)) {
        haptic('tick');
      }
      follow(pgEl(), -d * 0.6, can);
    },
    end(d) {
      let to: string | null = null;
      if (d > 45 && NAV.g === 'bj') to = 'rl';
      if (d < -45 && NAV.g === 'rl') to = 'bj';
      const over = segDraw((to || NAV.g) === 'rl' ? 1 : 0);
      if (!to) {
        snapBack(pgEl());
        return;
      }
      haptic(over ? 'tick' : 'tap');
      swapAnim(pgEl, to === 'rl' ? 1 : -1, () => {
        gameGo(to);
      });
    },
  });
  const csPg = () => {
    if (NAV.g === 'bj') return $('chart');
    return $(app.RCSEC === 'pay' ? 'rpay' : 'rplan');
  };
  tabSwipe(
    $('csheet'),
    csPg,
    () => (NAV.g === 'bj' ? ['H', 'S', 'P'] : ['pay', 'plan']),
    () => (NAV.g === 'bj' ? app.CHSEC : app.RCSEC),
    v => {
      if (NAV.g === 'bj') {
        app.CHSEC = v;
        app.CHCOL = 0;
      } else {
        app.RCSEC = v;
      }
      app.CSEL = null;
      csRender(false);
    },
    e => !(e.target as Element).closest('.cs'),
  );
  ['seatpop', 'hround'].forEach(id => {
    const sh = document.querySelector(`#${id} .sh`) as HTMLElement;
    const bg = $(id);
    addSwipe(sh, {
      axis: 'y',
      down: true,
      ok(e) {
        return (e.target as Element).closest('.shh,.sgrab') || (sh.scrollTop <= 0 && !(e.target as Element).closest('.kb,.pls,button'));
      },
      move(d) {
        if (d > 0 && !motionOff()) {
          sh.style.transition = 'none';
          sh.style.transform = `translateY(${d}px)`;
          bg.style.background = `rgba(0,0,0,${Math.max(0.1, 0.55 - d / 600)})`;
        }
      },
      end(d) {
        sh.style.transition = 'transform .22s cubic-bezier(.2,.8,.3,1)';
        if (d > 90) {
          sh.style.transform = 'translateY(110%)';
          setTimeout(() => {
            bg.hidden = true;
            sh.style.transform = '';
            sh.style.transition = '';
            bg.style.background = '';
          }, 220);
        } else {
          sh.style.transform = '';
          bg.style.background = '';
          setTimeout(() => {
            sh.style.transition = '';
          }, 220);
        }
      },
    });
  });
  [
    ['fbw', 'drnx'],
    ['qfbw', 'qnx'],
  ].forEach(p => {
    const w = $(p[0]);
    addSwipe(w, {
      axis: 'x',
      move(d) {
        if (motionOff()) return;
        w.style.transition = 'none';
        w.style.transform = `translate(calc(-50% + ${d < 0 ? d : d * 0.25}px),0) rotate(${d / 40}deg)`;
        w.style.opacity = String(Math.max(0.4, 1 - Math.abs(d) / 350));
      },
      end(d) {
        if (d < -70 && !$(p[1]).hidden) {
          w.style.transition = 'transform .18s ease-in,opacity .18s';
          w.style.transform = `translate(calc(-50% - ${innerWidth}px),0) rotate(-8deg)`;
          w.style.opacity = '0';
          setTimeout(() => {
            w.style.transition = '';
            w.style.transform = '';
            w.style.opacity = '';
            app.SWIPED = 0;
            $(p[1]).click();
            app.SWIPED = Date.now();
          }, 180);
        } else {
          w.style.transition = 'transform .25s cubic-bezier(.2,.8,.3,1),opacity .2s';
          w.style.transform = '';
          w.style.opacity = '';
          setTimeout(() => {
            w.style.transition = '';
          }, 260);
        }
      },
    });
  });
  /* the player card: sideways turns it over; with the streak, badges or trophies open, right goes back to its front */
  addSwipe($('psheet'), {
    axis: 'x',
    ok(e) {
      return (
        !SFLIP &&
        PSC.y < 0.01 &&
        (WEL !== 2 || $('wback')) &&
        e.clientX > 22 &&
        e.clientX < innerWidth - 22 &&
        !(e.target as Element).closest('input,textarea') &&
        !(PBACK && (e.target as Element).closest('.pls')?.querySelector('[data-v^="s_nb|"]'))
      );
    },
    start() {
      app.PSWP = true;
    },
    move(d) {
      if (!PBACK && app.PCS) {
        follow($('pfront').firstElementChild as HTMLElement, d, d > 0);
      } else if (!motionOff()) {
        const s = $('psheet');
        s.style.transformOrigin = '50% 50%';
        s.style.rotate = `y ${Math.max(-50, Math.min(50, d / 5))}deg`;
      }
    },
    end(d) {
      app.PSWP = false;
      const s = $('psheet');
      const a = s.style.rotate;
      if (!PBACK && app.PCS) {
        if (d < 60) {
          snapBack($('pfront').firstElementChild as HTMLElement);
        } else {
          haptic('tap');
          swapAnim(
            () => $('pfront').firstElementChild as HTMLElement,
            -1,
            () => {
              app.PCS = '';
              app.PCP = null;
              pcDraw();
            },
          );
        }
        return;
      }
      if (Math.abs(d) >= 60) {
        haptic('tap');
        setFlip(!PBACK, d < 0 ? -1 : 1);
        return;
      }
      s.style.rotate = '';
      if (a) {
        s.animate([{ rotate: a }, { rotate: 'y 0deg' }], { duration: 200, easing: 'ease-out' }).onfinish = function () {
          if (!SFLIP && !app.PSWP) {
            s.style.transformOrigin = '';
          }
        };
      }
    },
  });
  let nbBase = 0;
  let nbTo = 0;
  addSwipe($('profbody'), {
    axis: 'x',
    ok(e) {
      return (e.target as Element).closest('.pls')?.querySelector('[data-v^="s_nb|"]');
    },
    start() {
      nbBase = nbTo = parts.blackjack.botN();
    },
    move(d) {
      const n = Math.max(0, Math.min(4, nbBase + Math.round(d / 38)));
      if (n !== nbTo) {
        nbTo = n;
        haptic('tick');
      }
      document.querySelectorAll('#profbody [data-v^="s_nb|"]').forEach(b => {
        b.classList.toggle('on', b.dataset.v === `s_nb|${n}`);
      });
    },
    end() {
      if (nbTo !== parts.blackjack.botN()) {
        setSel('s_nb', String(nbTo));
      } else renderSet();
    },
  });
}

/* what this area listens for, once the page is there */
export function init() {
  document.addEventListener(
    'click',
    e => {
      if (Date.now() - app.SWIPED < 150) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true,
  );
  /* a card opens as the finger lifts, so on a slow phone the click of that same tap can land on the card that is now there: only a click that began where it
     ends counts */
  {
    let on: Node | null = null;
    document.addEventListener(
      'pointerdown',
      e => {
        on = e.target as Node;
      },
      true,
    );
    document.addEventListener(
      'click',
      e => {
        if (e.detail && on && CARDS.some(c => Date.now() - c.at < 1500) && !on.contains(e.target as Node) && !(e.target as Node).contains(on)) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
      },
      true,
    );
  }
}
