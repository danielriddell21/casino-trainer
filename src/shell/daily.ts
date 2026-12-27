/* The warm-up, the streak, the daily goal, nudges and reminders. */
import { $, haptic, ls, reward, xclose, xmod, xq } from '../shared/core.ts';
import { DS, RQ, badgeCheck, drShow, newDrill, pracUI, ptWaitSet, runClear, today, wkStat } from '../practice/practice.ts';
import { evToast, milestone } from './events.ts';
import { fm } from '../shared/floor-managers.ts';
import { NAV, PSC, show } from './nav.ts';
import { msPending } from './start.ts';
import { app } from '../shared/state.svelte.ts';
import { SHOP, SHOPI, owned, shAll, shOpen, uOpen } from '../shop/shop.ts';
import { renderSet, setLine, setSw } from './settings.ts';

export var DAY: any={last:0,streak:0,best:0,goal:20,cnt:0,cd:0,wu:0,dbl:0,ms:{},hist:[]};
export var WARM=null;

export function saveDay(){ls('ct_day',DAY);pushSoon()}
export function curStreak(){return DAY.last>=today()-1?DAY.streak:0}
export function coinMult(){var s=curStreak(),m=s>=7?2:s>=3?1.5:1;if(Date.now()<DAY.dbl)m*=2;return Math.min(3,m)}
export function pr(a){return Math.round(a*coinMult())}
var WARMQ=[];function afterWarm(f){if(WARM){WARMQ.push(f)}else{f()}}
export function creditDay(why,day?){var td=day||today();if(DAY.last>=td){return false;}DAY.streak=DAY.last===td-1?DAY.streak+1:1;if(DAY.streak===1){DAY.ms={};}DAY.last=td;DAY.best=Math.max(DAY.best,DAY.streak);if(!DAY.hist.includes(td)){DAY.hist.push(td);}DAY.hist=DAY.hist.slice(-400);saveDay();dayUI();
  var s=DAY.streak,mk=[3,7,14,30].includes(s)||(s>30&&s%30===0);setTimeout(function(){if(mk&&!DAY.ms[s]){afterWarm(function(){xq(function(){milestone(s)})})}else if(why!=='warm')toastDay(why)},why==='warm'?0:700);return true}
export function goalTick(){var td=today();if(DAY.cd!==td){DAY.cd=td;DAY.cnt=0}DAY.cnt++;saveDay();dayUI();if(DAY.cnt>=DAY.goal)creditDay('goal')}
export function dtStack(e){var n=0;document.querySelectorAll('.dtoast').forEach(function(x){if(x!==e)n+=Math.max(54,x.offsetHeight+8)});if(n){e.style.marginTop=n+'px'}}
function toastDay(why){var t=document.createElement('div');t.className='dtoast fmt';t.innerHTML=fm('wow',36)+(why==='goal'?'Daily goal hit!':'Warm-up done!')+' 🔥 '+DAY.streak+(DAY.streak===1?' day':' days');document.body.appendChild(t);dtStack(t);setTimeout(function(){t.remove()},2600)}
export function dayUI(){pracUI();badgeCheck()}
export function warmAsk(force?){if(DAY.wu>=today()||WARM||WARMASK||(!force&&DAY.ask===today())){return}WARMASK=true;xq(function(){WARMASK=false;if(DAY.wu>=today()||WARM){return}DAY.ask=today();saveDay();xmod('<div class="xh">☀️ Daily warm-up</div><p>10 quick hands and 3 roulette payouts. About 2 minutes.</p><p class="note" style="margin:0 0 14px">Finish it to '+(curStreak()>0?'keep your streak going (🔥 '+curStreak()+'), ':'')+'earn £10 and get <b>2× coins for 15 minutes</b>.</p><div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="warmgo">Start</button></div>')})}
var WARMASK=false;
export function warmStart(){xclose();runClear();WARM={i:0,day:today(),p:[]};NAV.g='bj';NAV.v='prac';show();newDrill();drShow();ptWaitSet(false);dayUI()}
export function warmStep(ok){if(!WARM)return;WARM.i++;WARM.p.push(ok?1:0);dayUI()}
export function warmDone(){var wd=WARM.day||today();WARM=null;DAY.wu=Math.max(DAY.wu||0,wd);saveDay();var cr=creditDay('warm',wd);DAY.dbl=Date.now()+15*60000;saveDay();
  var s=DAY.streak,mk=[3,7,14,30].indexOf(s)>=0||(s>30&&s%30===0);
  if(!(cr&&mk))xmod('<div class="xh">✅ Warm-up done</div><p>🔥 '+s+'-day streak'+(cr?'':'')+'</p><p class="note" style="margin:0 0 14px">+£10 now, and <b>2× coins</b> on practice for the next 15 minutes.</p><button class="btn pri" data-k="xclose" style="width:100%">Nice</button>');
  var q=WARMQ;WARMQ=[];q.forEach(function(f){xq(f)});if(!q.length){msPending()}
  setTimeout(function(){reward(10,'Warm-up',document.querySelector('#xmod .xb')||$('wal'))},300);dayUI()}
/* ---------- nudges ---------- */
function badgeNear(){var out: [string, number][]=[];function w(pre){return wkStat(pre)}
  var s1=w(['H12','H13','H14','H15','H16']),s2=w(['S13','S14','S15','S16','S17','S18','S19','S20']),s3=w(['P1','P2','P3','P4','P5','P6','P7','P8','P9','P10']);
  out.push(['🌱 First steps',10-DS.c],['🪨 Stiff upper lip',s1[1]>=.9?100-s1[0]:99],['🂡 Soft touch',s2[1]>=.9?50-s2[0]:99],['✂️ Pair master',s3[1]>=.9?50-s3[0]:99],['🎯 Payout pro',RQ.st>=6?10-RQ.st:99]);
  return out.filter(function(x){return x[1]>0&&x[1]<=3})}
export function nudge(){var td=today();DAY.nd=DAY.nd||{};if(DAY.ndd!==td){DAY.nd={};DAY.ndd=td}
  var left=DAY.goal-(DAY.cd===td?DAY.cnt:0);if((left===3||left===1)&&!DAY.nd['g'+left]){DAY.nd['g'+left]=1;evToast(left===1?'1 more for today\'s goal!':'3 more for today\'s goal');saveDay();return}
  var b=badgeNear()[0];if(b&&!DAY.nd[b[0]]){DAY.nd[b[0]]=1;saveDay();evToast(b[1]+' to go for '+b[0])}}
export function riskBanner(){var h=new Date().getHours(),td=today();if(WARM||h<18||DAY.last!==td-1||curStreak()<1){return;}var left=Math.max(0,DAY.goal-(DAY.cd===td?DAY.cnt:0));if(!left)return;
  var e=document.createElement('button');e.className='rbn';e.dataset.k='riskgo';e.innerHTML=fm('sad',52)+'Psst… your <b>'+DAY.streak+'-day streak</b> ends at midnight. <b>'+left+' right answers</b> or the warm-up saves it.';document.body.appendChild(e);setTimeout(function(){e.classList.add('out');setTimeout(function(){e.remove()},400)},7000)}
/* ---------- reminders (installed app only, needs the push service) ---------- */
var PUSHCFG={url:'https://casino-trainer-push.cloudflare-vu79m.workers.dev',key:'BCAeZ1YndbjaqxZHt0taPuyGuP7CCcNH1bWw-N7nuN8q8LSRiX20SsEbjCgIE-3p-YBJpFdgMoyyjk9Pnb0lDNc'};
export var PSUB=null;
var PLAST=null;
var PT=0;
var PUSHN=new Set(['warmup','streak','comeback','lost','milestone','shop','coins']);
export var NH=pushHint();

export function pushOK(){return !!(PUSHCFG.url&&PUSHCFG.key&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&(navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)))}
function pushShow(){return !!PUSHCFG.url&&!!PUSHCFG.key}
function pkey(s){var p='='.repeat((4-s.length%4)%4),b=atob((s+p).replaceAll('-','+').replaceAll('_','/'));return Uint8Array.from(b,function(c){return c.codePointAt(0)})}
function pint(v){return Math.trunc(+v)||0}
function pushState(){if(!pushOK()){return Promise.resolve(null)}return navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription()}).catch(function(){return null})}
function pushPost(path,body){return fetch(PUSHCFG.url+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})}
function pushBody(sub){var now=Date.now(),wk=7*864e5,exp=app.PCOINS.map(function(c){return (c.ts||now)+wk}).filter(function(t){return t>now}).sort(function(a,b){return a-b});
  return{sub:sub.toJSON(),tz:new Date().getTimezoneOffset(),last:pint(DAY.last),streak:pint(DAY.streak),rep:pint(DAY.rep),coinExp:exp.length?exp[0]:null,coinN:exp.filter(function(t){return t<exp[0]+864e5}).length,own:Object.keys(SHOP.own).filter(function(k){return SHOP.own[k]}),open:shopOpenItems()}}
function shopOpenItems(){var o=[];Object.keys(SHOPI).forEach(function(c){SHOPI[c].it.forEach(function(x){if(x[2]>0&&!SHOP.own[c+'.'+x[0]]&&uOpen(c,x[0]))o.push(c+'.'+x[0])})});return o}
function saleSet(s){if(!s||!SHOPI[s.c]||typeof s.id!=='string'||!Number.isInteger(s.pct)||s.pct<30||s.pct>50||!(s.until>Date.now()&&s.until<Date.now()+4*3600000)){return}
  var it=SHOPI[s.c].it.find(function(x){return x[0]===s.id});if(!it||it[2]<=0||owned(s.c,s.id)||!uOpen(s.c,s.id)){return}
  ls('ct_sale',{c:s.c,id:s.id,pct:s.pct,until:s.until});if(!$('shop').hidden){shAll()}}
export function pushSync(force){if(!pushOK()){return}
  pushState().then(function(sub){PSUB=!!sub;if(!sub){return null}var b=pushBody(sub),sig=JSON.stringify(b);if(!force&&sig===PLAST){return null}PLAST=sig;return pushPost('/sync',b)})
   .then(function(r){if(!r){return null}if(!r.ok){throw new Error('sync')}return r.json()})
   .then(function(d){if(d){saleSet(d.sale)}}).catch(function(){PLAST=null})}
export function pushSoon(){if(!pushShow()){return}clearTimeout(PT);PT=setTimeout(pushSync,1500)}
export function pushOn(){if(!pushOK()){return}
  Notification.requestPermission().then(function(p){if(p!=='granted'){throw new Error('denied')}return navigator.serviceWorker.ready})
   .then(function(r){return r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pkey(PUSHCFG.key)})})
   .then(function(){PSUB=true;PLAST=null;pushSync(true);renderSet();haptic('good')})
   .catch(function(e){evToast(e&&e.message==='denied'?'Reminders need notifications allowed in iPhone Settings':'Could not turn on reminders')})}
export function pushOff(){var s=null;return pushState().then(function(sub){s=sub;return sub?pushPost('/unsubscribe',{endpoint:sub.endpoint}):null}).catch(function(){return null})
  .then(function(){return s?s.unsubscribe():null}).catch(function(){return null}).then(function(){PSUB=false;PLAST=null})}
export function pushRow(){if(!pushShow()){return''}
  if(!pushOK()){return setLine('Reminders','Open the Home Screen app to turn these on','')}
  if(PSUB===null){pushState().then(function(s){PSUB=!!s;renderSet()})}
  return setSw(!!PSUB,'Reminders','',PSUB?'pkoff':'pkon','')}
/* notification taps open ./?n=<type> */
function pushHint(){var n=null;try{var u=new URL(location.href);n=u.searchParams.get('n');if(n!==null){u.searchParams.delete('n');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}}catch(e){n=null;console.warn('Notification link ignored',e)}return PUSHN.has(n)?n:null}
export function pushWarm(n){return n==='warmup'||n==='streak'||n==='comeback'}
export function pushGo(n){if(n==='shop'){shOpen()}else if(n==='coins'){NAV.v='prac';show()}else if(n==='milestone'){PSC.open()}else if(pushWarm(n)){warmAsk(true)}}

/* what this area listens for, once the page is there */
export function init() {
(function(){try{localStorage.removeItem('ct_push')}catch(e){}document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'){pushSync(true)}});
  if('serviceWorker' in navigator){navigator.serviceWorker.addEventListener('message',function(e){var n=e.data&&e.data.n;if(PUSHN.has(n)){pushSync(true);xq(function(){pushGo(n)})}})}})();
}
