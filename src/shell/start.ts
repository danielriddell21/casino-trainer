/* Opens the app: brings back what was saved, draws the first page and starts the clocks. Loads last. */
import { DAY, NH, dayUI, pushGo, pushSync, pushWarm, riskBanner, warmAsk } from './daily.ts';
import { app } from '../shared/state.svelte.ts';
import { $, C2S, PIECES, SET, addCoin, applyAnim, c2Put, fetched, ls, renderCoins, saveSet, walFmt, xq } from '../shared/core.ts';
import { G, GS, bjFrom, previewSeats, render, stkBack, tipCoins } from '../blackjack/blackjack.ts';
import { NAV, PSC, show } from './nav.ts';
import { PATH, RPATH, SR, WK, drShow, drUpd, newDrill, ptBar, qUpd, today } from '../practice/practice.ts';
import { introShow, pnAsk, welShow } from './welcome.ts';
import { EVP, coinExpire, milestone, streakLost } from './events.ts';
import { SHOP, shSeed, shopApply } from '../shop/shop.ts';
import { initSwipes } from '../shared/swipes.ts';
import { c2Mine, frLoad, rulesChanged, syncUI } from './settings.ts';
import { buildLay, buildWheel, rCoach, renderR, setRView } from '../roulette/roulette.ts';
import { seasonApply } from '../shared/seasons.ts';
/* career mode: its file loads only once the player has earned the invitation */
function careerLoad(cb?){if(app.Career){if(cb)cb();return}fetched('career',()=>import('../career/career.ts')).then(function(){if(cb)cb()},function(){/* no connection: asked for again next time */})}
function careerOk(){return GS.hands>=200&&GS.dec>0&&GS.ok/GS.dec>=.9&&GS.net>=10000}
export function careerAsk(){var c=ls('ct_career');if((c&&c.on)||!careerOk()){return}careerLoad(function(){setTimeout(function w(){if(!$('xmod').hidden||PSC.y<1||!['bet','done'].includes(G.phase)||NAV.g!=='bj'||NAV.v!=='play'){setTimeout(w,600);return}app.Career.ask()},1900)})}
// ---------- start
function bootPops(){if(ls('ct_noask')){ls('ct_noask',null);return}if(!ls('ct_v2')){welShow();return}if(pnAsk()){introShow('solo');return}bootRest()}
export function msPending(){var s=DAY.streak,mk=[3,7,14,30].includes(s)||(s>30&&s%30===0);if(mk&&DAY.last>=today()-1&&!DAY.ms[s]&&app.MSS!==s){xq(function(){milestone(s)})}}
export function bootRest(){if(DAY.wu>=today()){msPending()}streakLost();warmAsk(pushWarm(NH));if(NH!=='streak'){xq(function(){setTimeout(riskBanner,600)})}if(NH&&!pushWarm(NH)){xq(function(){pushGo(NH)})}}

let BDAY=today(); // the day the app was opened, or came back to

/* everything the app does as it opens, in order */
export function start() {
setInterval(function(){if(DAY.dbl&&Date.now()>DAY.dbl-1000&&Date.now()<DAY.dbl+2000)dayUI()},1000);
setInterval(ptBar,250);
setInterval(tipCoins,400);
document.addEventListener('visibilitychange',function(){if(document.visibilityState!=='visible'||today()===BDAY){return}BDAY=today();dayUI();streakLost();warmAsk();xq(function(){setTimeout(riskBanner,600)})});
if(!ls('ct_srmig')){Object.keys(WK).forEach(function(k){var w=WK[k];if(!SR[k])SR[k]=w[1]>0&&w[2]<3?{b:0,d:today(),n:w[0],m:w[1]}:{b:1,d:today()+1,n:w[0],m:w[1]}});ls('ct_sr',SR);ls('ct_srmig',1)}
if(!ls('ct_swmig')){SET.swipe='on';saveSet();ls('ct_swmig',1)}
/* sounds became on by default. 'fallback' was the old default, saved with any other setting, so it moves once; Off stays off */
if(!ls('ct_sndmig')){if(SET.snd==='fallback'){SET.snd='on';saveSet()}ls('ct_sndmig',1)}
if(SET.friends){delete SET.friends;saveSet()}
if(!ls('ct_pmig')){SET.partage=true;saveSet();ls('ct_pmig',1)}
Object.assign(DAY,ls('ct_day')||{});
Object.assign(EVP,ls('ct_ev')||{});
Object.assign(PATH,ls('ct_path')||{});
Object.assign(RPATH,ls('ct_rpath')||{});
Object.assign(SHOP,ls('ct_shop')||{});
setTimeout(function(){pushSync(true)},2500);
SHOP.eq={felt:'green',cb:'red',chips:'classic',wheel:'wood',ball:'ivory',cel:'none',frame:'none',title:'rookie',cf:'classic',fd:'plain',coin:'gold',ce:'dashed',art:'plain',look:'classic',fm:'a',...SHOP.eq};
shopApply();
if(ls('ct_career')){careerLoad()}
app.PB=ls('ct_pb')||{};
applyAnim();
initSwipes();
dayUI();
setTimeout(function(){bootPops();setTimeout(coinExpire,4000)},700);
$('walv').textContent=walFmt(app.WALLET);
app.PCOINS=ls('ct_coins')||[];
var HELD=stkBack(ls('ct_stake'));
var op=Number(ls('ct_pend')||0);
var odd=app.PCOINS.filter(function(c){return!PIECES.includes(c.a)});
if(odd.length){app.PCOINS=app.PCOINS.filter(function(c){return !odd.includes(c)})}
app.PCOINS.forEach(function(c){c.ts=c.ts||Date.now()});
ls('ct_coins',app.PCOINS);
if(op>0){ls('ct_pend',0)}
odd.forEach(function(c){if(c.a>0)addCoin(c.a)});
if(op>0){addCoin(op)}
renderCoins();
syncUI();
if(!HELD){G.bet=0;previewSeats();if(app.WALLET<10){G.phase='broke'}}
rulesChanged();
buildWheel();
buildLay();
setRView('grid');
rCoach();
shSeed();
newDrill();
drShow();
drUpd();
qUpd();
render();
show();
if(HELD){void bjFrom(HELD)}
(function(){var c=ls('ct_c2');if(c==='#6b6b6b'){c='#8a8f98';ls('ct_c2',c)}if(!C2S.some(function(x){return x[0]===c})){c='#7b4bb3'}c2Put(c);var el=$('s_c2');if(el){el.value=c;el.onchange=function(){ls('ct_c2',el.value);c2Put(c2Mine());renderR()}}})();
frLoad();
seasonApply();
document.addEventListener('visibilitychange',function(){if(!document.hidden){seasonApply()}});
}
