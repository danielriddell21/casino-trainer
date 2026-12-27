/* The warm-up, the streak, the daily goal, nudges and reminders. */
import { warmUp, warmedUp } from './Popups.svelte';
import { $, app, haptic, ls, parts, reward, riskToast, toast, xclose, xmod, xq } from '@casino/state';
import { evToast, milestone } from './events.ts';
import { NAV, PSC, show } from './nav.ts';
import { msPending } from './start.ts';
import { renderSet } from './settings.ts';

export var DAY: any={last:0,streak:0,best:0,goal:20,cnt:0,cd:0,wu:0,dbl:0,ms:{},hist:[]};
export var WARM=null;

export function saveDay(){ls('ct_day',DAY);pushSoon()}
export function curStreak(){return DAY.last>=parts.practice.today()-1?DAY.streak:0}
export function coinMult(){var s=curStreak(),m=s>=7?2:s>=3?1.5:1;if(Date.now()<DAY.dbl)m*=2;return Math.min(3,m)}
export function pr(a){return Math.round(a*coinMult())}
var WARMQ=[];function afterWarm(f){if(WARM){WARMQ.push(f)}else{f()}}
export function creditDay(why,day?){var td=day||parts.practice.today();if(DAY.last>=td){return false;}DAY.streak=DAY.last===td-1?DAY.streak+1:1;if(DAY.streak===1){DAY.ms={};}DAY.last=td;DAY.best=Math.max(DAY.best,DAY.streak);if(!DAY.hist.includes(td)){DAY.hist.push(td);}DAY.hist=DAY.hist.slice(-400);saveDay();dayUI();
  var s=DAY.streak,mk=[3,7,14,30].includes(s)||(s>30&&s%30===0);setTimeout(function(){if(mk&&!DAY.ms[s]){afterWarm(function(){xq(function(){milestone(s)})})}else if(why!=='warm')toastDay(why)},why==='warm'?0:700);return true}
export function goalTick(){var td=parts.practice.today();if(DAY.cd!==td){DAY.cd=td;DAY.cnt=0}DAY.cnt++;saveDay();dayUI();if(DAY.cnt>=DAY.goal)creditDay('goal')}
function toastDay(why){toast((why==='goal'?'Daily goal hit!':'Warm-up done!')+' 🔥 '+DAY.streak+(DAY.streak===1?' day':' days'),{mood:'wow',gold:false,ms:2600})}
export function dayUI(){parts.practice.pracUI();parts.practice.badgeCheck()}
export function warmAsk(force?){if(DAY.wu>=parts.practice.today()||WARM||WARMASK||(!force&&DAY.ask===parts.practice.today())){return}WARMASK=true;xq(function(){WARMASK=false;if(DAY.wu>=parts.practice.today()||WARM){return}DAY.ask=parts.practice.today();saveDay();xmod(warmUp,{streak:curStreak()})})}
var WARMASK=false;
export function warmStart(){xclose();parts.practice.runClear();WARM={i:0,day:parts.practice.today(),p:[]};NAV.g='bj';NAV.v='prac';show();parts.practice.newDrill();parts.practice.drShow();parts.practice.ptWaitSet(false);dayUI()}
export function warmStep(ok){if(!WARM)return;WARM.i++;WARM.p.push(ok?1:0);dayUI()}
export function warmDone(){var wd=WARM.day||parts.practice.today();WARM=null;DAY.wu=Math.max(DAY.wu||0,wd);saveDay();var cr=creditDay('warm',wd);DAY.dbl=Date.now()+15*60000;saveDay();
  var s=DAY.streak,mk=[3,7,14,30].indexOf(s)>=0||(s>30&&s%30===0);
  if(!(cr&&mk))xmod(warmedUp,{streak:s});
  var q=WARMQ;WARMQ=[];q.forEach(function(f){xq(f)});if(!q.length){msPending()}
  setTimeout(function(){reward(10,'Warm-up',document.querySelector('#xmod .xb')||$('wal'))},300);dayUI()}
/* ---------- nudges ---------- */
function badgeNear(){var out: [string, number][]=[];function w(pre){return parts.practice.wkStat(pre)}
  var s1=w(['H12','H13','H14','H15','H16']),s2=w(['S13','S14','S15','S16','S17','S18','S19','S20']),s3=w(['P1','P2','P3','P4','P5','P6','P7','P8','P9','P10']);
  out.push(['🌱 First steps',10-parts.practice.DS.c],['🪨 Stiff upper lip',s1[1]>=.9?100-s1[0]:99],['🂡 Soft touch',s2[1]>=.9?50-s2[0]:99],['✂️ Pair master',s3[1]>=.9?50-s3[0]:99],['🎯 Payout pro',parts.practice.RQ.st>=6?10-parts.practice.RQ.st:99]);
  return out.filter(function(x){return x[1]>0&&x[1]<=3})}
export function nudge(){var td=parts.practice.today();DAY.nd=DAY.nd||{};if(DAY.ndd!==td){DAY.nd={};DAY.ndd=td}
  var left=DAY.goal-(DAY.cd===td?DAY.cnt:0);if((left===3||left===1)&&!DAY.nd['g'+left]){DAY.nd['g'+left]=1;evToast(left===1?'1 more for today\'s goal!':'3 more for today\'s goal');saveDay();return}
  var b=badgeNear()[0];if(b&&!DAY.nd[b[0]]){DAY.nd[b[0]]=1;saveDay();evToast(b[1]+' to go for '+b[0])}}
export function riskBanner(){var h=new Date().getHours(),td=parts.practice.today();if(WARM||h<18||DAY.last!==td-1||curStreak()<1){return;}var left=Math.max(0,DAY.goal-(DAY.cd===td?DAY.cnt:0));if(!left)return;
  riskToast(DAY.streak,left)}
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
  return{sub:sub.toJSON(),tz:new Date().getTimezoneOffset(),last:pint(DAY.last),streak:pint(DAY.streak),rep:pint(DAY.rep),coinExp:exp.length?exp[0]:null,coinN:exp.filter(function(t){return t<exp[0]+864e5}).length,own:Object.keys(parts.shop.SHOP.own).filter(function(k){return parts.shop.SHOP.own[k]}),open:shopOpenItems()}}
function shopOpenItems(){var o=[];Object.keys(parts.shop.SHOPI).forEach(function(c){parts.shop.SHOPI[c].it.forEach(function(x){if(x[2]>0&&!parts.shop.SHOP.own[c+'.'+x[0]]&&parts.shop.uOpen(c,x[0]))o.push(c+'.'+x[0])})});return o}
function saleSet(s){if(!s||!parts.shop.SHOPI[s.c]||typeof s.id!=='string'||!Number.isInteger(s.pct)||s.pct<30||s.pct>50||!(s.until>Date.now()&&s.until<Date.now()+4*3600000)){return}
  var it=parts.shop.SHOPI[s.c].it.find(function(x){return x[0]===s.id});if(!it||it[2]<=0||parts.shop.owned(s.c,s.id)||!parts.shop.uOpen(s.c,s.id)){return}
  ls('ct_sale',{c:s.c,id:s.id,pct:s.pct,until:s.until});if(!$('shop').hidden){parts.shop.shAll()}}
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
/* what the Reminders row in Settings shows: '' when this phone can't have them, 'home' when it could from the Home Screen */
export function pushRow(){if(!pushShow()){return''}if(!pushOK()){return'home'}
  if(PSUB===null){void pushState().then(function(s){PSUB=!!s;renderSet()})}
  return PSUB?'on':'off'}
/* notification taps open ./?n=<type> */
function pushHint(){var n=null;try{var u=new URL(location.href);n=u.searchParams.get('n');if(n!==null){u.searchParams.delete('n');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}}catch(e){n=null;console.warn('Notification link ignored',e)}return PUSHN.has(n)?n:null}
export function pushWarm(n){return n==='warmup'||n==='streak'||n==='comeback'}
export function pushGo(n){if(n==='shop'){parts.shop.shOpen()}else if(n==='coins'){NAV.v='prac';show()}else if(n==='milestone'){PSC.open()}else if(pushWarm(n)){warmAsk(true)}}

/* what this area listens for, once the page is there */
export function init() {
(function(){try{localStorage.removeItem('ct_push')}catch(e){}document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'){pushSync(true)}});
  if('serviceWorker' in navigator){navigator.serviceWorker.addEventListener('message',function(e){var n=e.data&&e.data.n;if(PUSHN.has(n)){pushSync(true);xq(function(){pushGo(n)})}})}})();
}
