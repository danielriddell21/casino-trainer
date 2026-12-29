/* What the page is put together from. The build and the dev server both read this list */

/* the parts that are there from the start. The others are fetched when they are needed */
export const FIRST = ['blackjack', 'roulette', 'practice', 'history', 'shop'];
export const LATER = ['career', 'arcade'];

/* every style, in the order the page has them: where two say something different, the later one wins */
export const STYLES = [
  'shell/styles/base.css',
  'shell/styles/header.css',
  'shell/styles/coins.css',
  'blackjack/blackjack.css',
  'shell/styles/strategy-card.css',
  'practice/practice.css',
  'shell/styles/popups.css',
  'shell/styles/events.css',
  'history/history.css',
  'shell/styles/welcome.css',
  'shop/shop.css',
  'shell/styles/looks.css',
  'roulette/roulette.css',
  'shell/styles/tables.css',
  'shell/styles/nav.css',
  'shell/styles/sheets.css',
  'shell/styles/player-card.css',
  'shell/styles/settings.css',
  'shell/styles/landscape.css',
  'shell/styles/upright.css',
  'shell/styles/text-size.css',
  'shell/styles/mouse.css',
];

/* The servers the app talks to: the browser lets the page reach no other (the content policy that tools/build.ts puts in the page).
   A table with friends is made over https and played over wss */
export const SERVERS = [
  'https://casino-trainer-push.cloudflare-vu79m.workers.dev',
  'https://casino-trainer-tables.cloudflare-vu79m.workers.dev',
  'wss://casino-trainer-tables.cloudflare-vu79m.workers.dev',
];
