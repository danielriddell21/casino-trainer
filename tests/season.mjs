// The other tests describe the everyday game, so in the Christmas season they run with the page's calendar moved back 35 weeks,
// which keeps the weekday. Anything a test seeds by date has to use the same clock: now().
// XMAS=1 does the opposite: every test runs with Christmas on, to see that snow, hats and crackers get in nobody's way.
// The snow itself isn't painted then: without a graphics chip that alone slows a page enough to upset tests that time a swipe.
import fs from 'node:fs';
import path from 'node:path';
import {built} from './serve.mjs';

const WEEK = 7 * 864e5, XMAS = !!process.env.XMAS;
const inSeason = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 6);
const toChristmas = () => { const d = new Date(); return Math.ceil((d - new Date(d.getFullYear() - 1, 11, 28)) / WEEK) * WEEK; };
const away = XMAS ? 0 : 35 * WEEK, back = XMAS ? toChristmas() : 0;
export const BACK = inSeason() ? away : back;
export const now = () => Date.now() - BACK;
// the page thinks it is `ms` earlier than it is
export const shift = (p, ms) => p.addInitScript(ms => {
  const D = Date;
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() - ms); } static now() { return D.now() - ms; } };
}, ms);
export async function offSeason(p) {
  if (BACK) await shift(p, BACK);
  if (!XMAS) return;
  await p.route('**/christmas-*.js', r => r.fulfill({contentType: 'text/javascript', body: fs.readFileSync(path.join(built, new URL(r.request().url()).pathname), 'utf8').replace('function xPaint(S) {', '$&return;') + "document.head.insertAdjacentHTML('beforeend', '<style>.xsnow,.xair{visibility:hidden}</style>');"}));
  await p.addInitScript(() => { delete DeviceMotionEvent.requestPermission; localStorage.setItem('ct_xday', '2026'); if (!localStorage.getItem('ct_bdg')) localStorage.setItem('ct_bdg', '["Merry Christmas"]'); });
}
