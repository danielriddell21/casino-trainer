/* When a player in a browser tab is asked to put the app on their Home Screen. Safari can clear what a site saved after a week without a visit, but leaves an
   app on the Home Screen alone. That app has a save of its own, so the popup copies their progress for them to paste there */
import { $, app, hook, ls, parts, xauto } from '@casino/state';
import { WARM } from './daily.ts';
import { NAV, PSC } from './nav.ts';
import { homeScreen } from './Popups.svelte';
import { WEL } from './welcome.ts';

const ROUNDS = 5; // hands and spins since the app was opened, so there is something to lose
const AGAIN = 30; // days until it asks again

/* an iPhone or iPad playing in a browser tab. Only Apple's browsers have `standalone`, and a Mac has no touch */
function inTab() {
  return navigator.standalone === false && navigator.maxTouchPoints > 0;
}

const played = () => parts.blackjack.GS.hands + parts.roulette.RS.spins;

/* on the table, with no hand, spin, warm-up, popup or open card in the way */
function free() {
  return NAV.v === 'play' && PSC.y >= 1 && parts.blackjack.seatOpen() && !app.RSPIN && !WARM && !WEL && $('xmod').hidden;
}

export function init() {
  if (!inTab() || parts.practice.today() < (ls('ct_hsask') || 0) + AGAIN) return;
  const from = played();
  let asked = false;
  hook('drawn', () => {
    if (asked || played() - from < ROUNDS) return;
    asked = true;
    setTimeout(function wait() {
      if (!free()) {
        setTimeout(wait, 600);
        return;
      }
      ls('ct_hsask', parts.practice.today());
      xauto(homeScreen);
    }, 2500);
  });
}
