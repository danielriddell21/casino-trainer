/* Puts the parts together and opens the app. Career mode, friends and Christmas come later, only when they are needed (start.ts, settings.ts, contract.ts).
   The areas start listening in this order: where two of them want the same tap, the first one here has it. */
import { flushSync, mount } from 'svelte';
import '@casino/blackjack';
import '@casino/roulette';
import '@casino/practice';
import '@casino/history';
import '@casino/shop';
import App from './App.svelte';
import { initCore as core, initFloorManagers as floorManagers, initSeasons as seasons, initSound as sound, join, parts } from '@casino/state';
import * as contract from './contract.ts';
import { init as swipes } from './swipes.ts';
import { init as daily } from './daily.ts';
import { init as welcome } from './welcome.ts';
import { init as settings } from './settings.ts';
import { init as nav } from './nav.ts';
import { init as homeScreen } from './home-screen.ts';
import { init as probe, probeOpened } from './probe.svelte.ts';
import { init as update } from './update.svelte.ts';
import { start } from './start.ts';

join('shell', contract);
mount(App, { target: document.body });
flushSync();

[
  core,
  sound,
  seasons,
  swipes,
  parts.shop.init,
  floorManagers,
  daily,
  welcome,
  parts.practice.init,
  parts.history.init,
  parts.blackjack.init,
  parts.roulette.init,
  settings,
  nav,
  homeScreen,
  probe,
  update,
].forEach(init => init());
start();
probeOpened();
