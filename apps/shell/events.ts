/* Random events, the daily wheel, celebrations and casino tricks. */
import { $, app, fire, fmEq, fmFace, gbp, haptic, ls, parts, popMood, popTitle, popup, renderCoins, reward, rnd, saveSet, saveW, SET, sfx, toast, xauto, xclose, xmod, xq } from '@casino/state';
import { DAY, PSUB, WARM, dayUI, saveDay } from './daily.ts';
import { NAV } from './nav.ts';
import { coachOff, dailySpin, envelope, goldChip, prizeWheel, roughRun, scratch, slot, streakLost as streakGone } from './Popups.svelte';
import { bonus, turn } from './bonus.svelte.ts';
import { dwFill, syncUI } from './settings.ts';
import { pcDraw } from './player-card.ts';

/* milestones */
var MSP={3:20,7:50,14:0,30:200};
export function msType(s){return s===3?'scratch':s===7?'chip':s===14?'wheel':s===30?'env':['scratch','chip','wheel','env'][(s/30)%4]}
export function milestone(s){if(DAY.ms[s]){return}app.MSS=s;MSLAB='Streak bonus';msShow(msType(s),MSP[s]!==undefined?MSP[s]:100,'🔥 '+s+'-day streak!',s)}
export var MSLAB='Streak bonus';

/* random events (none in Coach mode), saved in ct_ev. e: house budget for Play prizes, w: wins in a row in Play, r: right answers in a row in Practice, b: wins or right answers at the top chance without an event, each a 5% better chance of a bigger prize (all three reset on leaving the tab), last: last event (never twice in a row), cn and ca: hands played in Coach since the last ask to switch, and asks so far */
export var EVP={e:0,w:0,r:0,b:0,last:'',cn:0,ca:0};
var EVV='';
var EVWI=[.01,.03,.06,.12,.24];

var EVT={rain:[[1,65],[2,22],[5,10],[10,3]],chip:[[.5,22],[1,42],[2,20],[5,11],[10,4],[25,1]],scratch:[[.25,15],[.5,20],[1,35],[2,16],[5,9],[10,3],[25,1.3],[50,.5],[100,.2]],wheel:[[.25,14],[.5,18],[1,34],[2,18],[5,10],[10,4],[25,1.5],[50,.5]],slot:[[.25,12],[.5,15],[1,35],[2,25],[5,9.5],[10,3],[25,.5]]};
var EVMIN={rain:1,chip:.5,scratch:.25,wheel:1,slot:1},EVCAP={rain:5,chip:10,scratch:50,wheel:25,slot:10},EVRN={1:[.25,4],2:[.25,8],5:[.5,10],10:[1,10]};
function evSave(){ls('ct_ev',EVP)}
function evOff(){return SET.level==='coach'||WARM||DAY.wu<parts.practice.today()||RAIN}
function evZero(){Object.assign(EVP,{w:0,r:0,b:0});evSave()}
export function evTab(){if(EVV&&EVV!==NAV.v){evZero()}EVV=NAV.v}
function evStep(n){return EVWI[Math.min(EVWI.length,Math.max(1,n))-1]}
function evMiss(n){if(n>=EVWI.length){EVP.b++}}
function evKind(L){var o=L.filter(function(k){return k!==EVP.last});return o[rnd(o.length)]}
function evDraw(t,b,max){var T=EVT[t],x=Math.random()*100,k=0;while(k<T.length-1&&x>=T[k][1]){x-=T[k][1];k++}if(k<T.length-1&&Math.random()<.05*b){k++}while(k>0&&T[k][0]>max){k--}return T[k][0]}
function evEdge(){if(NAV.g!=='rl'){return app.EDGE}return SET.partage?.0135:.027}
function evHead(){return EVP.w>=3?'On a roll! A little extra':'One from the house'}
/* Practice prizes stop at half the event's Play maximum (EVCAP) */
export function evPrac(t,b){return Math.min(EVCAP[t],evDraw(t,b,100))}
/* the wheel and slot only show prizes this event can pay */
function evTops(t,max,pr){return EVT[t].map(function(x){return pr?Math.min(EVCAP[t],x[0]):x[0]}).filter(function(v){return v<=max})}
function evSeg(max,pr){var a=evTops('wheel',max,pr),o=[];for(var i=0;i<8;i++){o.push(a[a.length<8?i%a.length:i*3%8])}return o}
function evShow(t,amt,hd,max,pr?){if(t==='rain'){coinRain(EVRN[amt][0],EVRN[amt][1]);return}if(t==='slot'){slotShow(amt,evTops('slot',max,pr).pop(),pr);return}
  xq(function(){MSLAB='Bonus';if(t==='wheel'){MWS=evSeg(max,pr);MWK=MWS.indexOf(amt)}msShow(t,amt,hd)})}
export function evPlay(net,st){setTimeout(parts.practice.badgeCheck,1200);var P=EVP;if(SET.level==='coach'){coachAsk();evZero();return}if(net<0){P.w=0;P.b=0}P.e+=.75*st*Math.max(.003,evEdge());if(net>0){P.w++;if(!evPick()){evMiss(P.w)}}evSave()}
export function lvlSet(v){SET.level=v;saveSet();syncUI();if(parts.blackjack.G.phase!=='confirm'&&parts.blackjack.G.phase!=='pause'){if(v!=='coach'&&parts.blackjack.G.coach&&parts.blackjack.G.coach.hd==='Hint')parts.blackjack.G.coach=null;parts.blackjack.render()}if(!app.RSPIN)parts.roulette.rCoach()}
/* after 25 hands or spins in Coach, then every 100, three times at most: events only happen with the coach off */
function coachAsk(){var P=EVP;P.cn++;if(P.ca>2||P.cn<(P.ca?100:25)||WARM||DAY.wu<parts.practice.today()||!$('xmod').hidden){return}P.cn=0;P.ca++;
  setTimeout(function(){xauto(coachOff)},1500)}
function evPick(){var P=EVP,max=P.e;if(evOff()||!$('xmod').hidden||max<.25||Math.random()>=evStep(P.w)){return false}
  var t=evKind(Object.keys(EVT).filter(function(k){return EVMIN[k]<=max}));if(!t){return false}var amt=evDraw(t,P.b,max),hd=evHead();P.e-=amt;P.last=t;P.b=0;setTimeout(function(){evShow(t,amt,hd,max)},1500);return true}
var MWB=[50,75,100,60,150,80,120,90],MWS=MWB,MWK=0;
function msShow(t,amt,head,s?){haptic('big');celebrate();
  var p={title:popTitle(head),mood:popMood(head),amt:amt};turn('ready');
  if(t==='scratch'){xmod(scratch,p);setTimeout(scratchInit,50)}
  else if(t==='chip'){xmod(goldChip,{title:head,amt:amt})}
  else if(t==='wheel'){if(s){MWS=MWB;MWK=rnd(8)}xmod(prizeWheel,Object.assign(p,{prizes:MWS}))}
  else{xmod(envelope,{title:head,days:s,amt:amt})}
}
export function scratchOpen(){var c=$('scc');c.style.transition='opacity .4s';c.style.opacity='0';if(bonus.step!=='done'){turn('done');haptic('win')}}
/* the first tap turns the chip or opens the envelope; a moment later it can be collected, unless another popup has taken its place */
function later(ms){var n=popup.now;setTimeout(function(){if(popup.now===n){turn('done')}},ms)}
export function chipFlip(){if(bonus.step!=='ready'){return}turn('busy');haptic('tap');sfx('chip');later(wspd(250))}
export function envOpen(){if(bonus.step!=='ready'){return}turn('busy');haptic('good');sfx('deal');later(700)}
function scratchInit(){var w=$('scr'),c=$('scc');if(!w||!c)return;var r=w.getBoundingClientRect(),dpr=devicePixelRatio||1;c.width=r.width*dpr;c.height=r.height*dpr;var x=c.getContext('2d');x.scale(dpr,dpr);
  var g=x.createLinearGradient(0,0,r.width,r.height);g.addColorStop(0,'#bfc5cc');g.addColorStop(.5,'#eef1f4');g.addColorStop(1,'#9aa2ab');x.fillStyle=g;x.fillRect(0,0,r.width,r.height);
  x.fillStyle='rgba(0,0,0,.35)';x.font='700 13px system-ui';x.textAlign='center';for(var i=0;i<3;i++)x.fillText('SCRATCH',r.width*(i*2+1)/6,r.height/2+4);
  x.globalCompositeOperation='destination-out';x.fillStyle='#000';var down=false,last=0;
  function at(e){var b=c.getBoundingClientRect();x.beginPath();x.arc(e.clientX-b.left,e.clientY-b.top,18,0,7);x.fill();var n=performance.now();if(n-last>60){last=n;haptic('brush');check()}}
  function check(){var d=x.getImageData(0,0,c.width,c.height).data,cl=0,tot=0;for(var i=3;i<d.length;i+=64){tot++;if(d[i]<40)cl++}if(cl/tot>.55){scratchOpen()}}
  c.addEventListener('pointerdown',function(e){down=true;c.setPointerCapture(e.pointerId);at(e)});c.addEventListener('pointermove',function(e){if(down)at(e)});c.addEventListener('pointerup',function(){down=false;check()})}
/* a spinning wheel or slot (els) that settles after ms, then done(). Tapping it or its button skips: it eases to its place in a quarter second. Taps in the first 400ms don't count, so a double tap on Spin can't skip */
export var FXSK=null;

function fxRun(els,ms,done){var run={go:false},t0=Date.now(),t=setTimeout(fin,ms);function fin(){FXSK=null;done()}
  if(ms>400){turn('skip')}
  FXSK=function(){if(run.go||Date.now()-t0<400){return}run.go=true;clearTimeout(t);app.FXT=Date.now()+270;
    els.forEach(function(el){var to=el.style.transform,at=getComputedStyle(el).transform;el.style.transition='none';el.style.transform=at;el.getBoundingClientRect();el.style.transition='transform .25s ease-out';el.style.transform=to});setTimeout(fin,270)};
  return run}
/* a prize wheel ticks as each prize passes the pointer, so it slows down as the wheel does. The first turns pass too fast to hear them all */
const TICKGAP = 70;
function wheelTicks(wheel: HTMLElement) {
  const run = FXSK;
  let prize = 0;
  let last = 0;
  requestAnimationFrame(function look(time) {
    if (FXSK !== run || !wheel.isConnected) return;
    const turned = new DOMMatrix(getComputedStyle(wheel).transform);
    const at = Math.round(Math.atan2(turned.b, turned.a) / (Math.PI / 4));
    if (at !== prize && time - last > TICKGAP) {
      haptic('tick');
      last = time;
      prize = at;
    }
    requestAnimationFrame(look);
  });
}
/* right after a skip the result buttons ignore taps, so a second tap can't collect or pay by accident */
export function fxHold(){return Date.now()-app.FXT<400}
export function wheelSpin(){var seg=MWS,k=MWK,sv=$('mwsv');turn('busy');var rot=360*5+(360-k*45),dur=wspd(3.2);sv.style.transition=dur?'transform '+dur+'s cubic-bezier(.15,.7,.1,1)':'none';sv.style.transform='rotate('+rot+'deg)';
  fxRun([sv],dur*1000+100,function(){haptic('big');turn('done',{won:seg[k]})});if(dur){wheelTicks(sv)}}
export function wspd(s){if(SET.anim==='off'){return 0}return SET.anim==='fast'?s/2:s}
/* ---------- celebrations ---------- */
function celXtra(t,p,i){var sp=p.style;if(t==='flames'){sp.left=(35+Math.random()*30)+'vw';sp.top='72vh';sp.setProperty('--dx',((Math.random()-.5)*70)+'px');sp.setProperty('--dy',(-140-Math.random()*220)+'px');sp.background=['#ff7a1a','#ffb02e','#ff3d2e','#ffd76a'][i%4];sp.color=sp.background}
  else if(t==='snow'){var z=Math.random(),w=6+z*16;sp.left=(Math.random()*104-2)+'vw';sp.top='-5vh';sp.width=sp.height=w+'px';sp.setProperty('--dx',((Math.random()-.5)*150)+'px');sp.setProperty('--dy',(innerHeight*(.55+z*.55))+'px');sp.setProperty('--r',((Math.random()-.5)*420)+'deg');sp.animationDuration=(3.1-z*1.1)+'s';sp.animationDelay=(Math.random()*.25)+'s';if(z<.45){p.classList.add('dot')}}
  else if(t==='goldrain'){sp.left=(Math.random()*100)+'vw';sp.top='-2vh';sp.setProperty('--dx',((Math.random()-.5)*30)+'px');sp.setProperty('--dy',(320+Math.random()*380)+'px');sp.background=['#ffd76a','#e0bf63','#fff1b8'][i%3]}}
export function celebrate(force?){var t=parts.shop.SHOP.eq.cel;if(t==='none'||SET.anim==='off'||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){return}var n=t==='fireworks'?3:1,host=document.body;sfx(t==='flames'||t==='goldrain'||t==='snow'?'sparks':t);fire('celebrated',t);
  for(var b=0;b<n;b++)(function(b){setTimeout(function(){var cx=t==='fireworks'?(20+Math.random()*60):50,cy=t==='fireworks'?(20+Math.random()*30):35;
    for(var i=0;i<(t==='confetti'?40:t==='snow'?54:28);i++){var p=document.createElement('i');p.className='cfx '+t;var a=Math.random()*Math.PI*2,d=80+Math.random()*140;p.style.left=cx+'vw';p.style.top=cy+'vh';
      p.style.setProperty('--dx',(Math.cos(a)*d)+'px');p.style.setProperty('--dy',(Math.sin(a)*d+(t==='confetti'?160:40))+'px');p.style.setProperty('--r',(Math.random()*720)+'deg');
      if(t==='confetti')p.style.background=['#ff5d8f','#ffd76a','#7af','#86e0ac','#c58aff'][i%5];if(t==='fireworks')p.style.background=['#ffd76a','#7af','#ff7a7a','#86e0ac'][b%4];
      celXtra(t,p,i);
      host.appendChild(p);setTimeout(function(q){return function(){q.remove()}}(p),t==='snow'?3400:1500)}},b*350)})(b)}
/* ---------- daily wheel ---------- */
var DWP=[[.25,30],[50,.5],[.5,20],[10,5],[1,18],[25,1.5],[2,15],[5,10]];
export function dwLbl(v){return v<1?Math.round(v*100)+'p':'£'+v}
export function dailyWheel(){if(app.DWQ||DAY.dw===parts.practice.today()){return}app.DWQ=true;var seg=DWP.map(function(x){return x[0]});
  xq(function(){turn('ready');xmod(dailySpin,{prizes:seg,fill:dwFill})})}
var DWROT=0;export function dwSpin(){var r=Math.random()*100,acc=0,k=0;for(var i=0;i<DWP.length;i++){acc+=DWP[i][1];if(r<acc){k=i;break}}var v=DWP[k][0],sv=$('mwsv');turn('busy');
  var off=0;if(v<5&&Math.random()<.4){var nb=[(k+1)%8,(k+7)%8],big=nb.filter(function(j){return DWP[j][0]>=10})[0];if(big!==undefined)off=(big===(k+1)%8?-1:1)*19}
  var base=DWROT-DWROT%360+360*5+(360-k*45)%360;DWROT=base;var dur=wspd(3);sv.style.transition=dur?'transform '+dur+'s cubic-bezier(.15,.7,.1,1)':'none';sv.style.transform='rotate('+(base+off)+'deg)';
  fxRun([sv],dur*1000+100,function(){haptic(v>=10?'big':'good');if(v>=10){celebrate(true);}turn('done',{won:v,near:!!off})});if(dur){wheelTicks(sv)}}
/* ---------- random events ---------- */
export var GOLD=false;
export var HOT=0;

export function evCheck(ok){if(!ok||parts.practice.inG(parts.practice.STORM)||parts.practice.inG(parts.practice.UNIT)||parts.practice.inG(parts.practice.PLACE)||evOff()){return}if(Math.random()>=evStep(EVP.r)){if(!parts.practice.PQ.lk){evMiss(EVP.r)}evSave();return}var t=evKind(Object.keys(EVT).concat('gold','hot')),b=EVP.b;EVP.last=t;EVP.b=0;EVP.r=0;evSave();
  setTimeout(function(){if(t==='gold'){GOLD=true;evToast('Golden hand next: get it right for 5× coins');dayUI()}else if(t==='hot'){HOT=5;evToast('🔥 Hot streak: your next 5 right answers pay double');dayUI()}else evShow(t,evPrac(t,b),'One from the house',50,true)},700)}
export function evToast(t,sad?){toast(t);haptic(sad?'bad':'good')}
export function noMoney(){evToast('Not enough in the pot',true)}
export function evMult(){var m=1;if(GOLD)m*=5;if(HOT>0)m*=2;return m}
var T0=Date.now(),SESSN=0,SALECHK=0;function warmed(){return SESSN>=15&&Date.now()-T0>=5*60000}
export function evUse(ok){SESSN++;if(!ok||SET.level==='coach'){EVP.r=0;EVP.b=0}else if(!parts.practice.PQ.lk){EVP.r++}evSave();if(!SALECHK&&warmed()&&!PSUB){SALECHK=1;setTimeout(saleMaybe,1500)}if(GOLD){GOLD=false;var tb=document.querySelector('.panel:not([hidden]) .dtbl');if(tb){tb.classList.remove('golden')}}if(ok&&HOT>0){HOT--}dayUI()}
/* floor manager's slot machine: the prize is drawn first, the reels are set to show it; 40% of pairs stage a near miss on 7s */
export var SLM=null;
var SLT={.25:'mix',.5:'mix',1:'pair',2:'pair',5:'three',10:'three'};

export function slSym(k){var w=fmEq();if(k==='7')return'<b class="s7">7</b>';if(k.charAt(0)==='f'){var m=k.split(':');return fmFace(m[1],38,m[2]||w)}return'<b class="'+('♥♦'.includes(k)?'sr':'sb')+'">'+k+'</b>'}
function slBase(){var w=fmEq(),o=['j','g','b','h'].filter(function(x){return x!==w})[0];return['7','♠','♥','♦','♣','f:happy:'+w,'f:wow:'+o]}
function slOut(v){var p=[v===SLM.top&&v>=5?'777':SLT[v],v],B=slBase(),nb=B.slice(1),a=nb[rnd(nb.length)],line,near=false;
  if(p[0]==='777'){line=['7','7','7']}else if(p[0]==='three'){line=[a,a,a]}else if(p[0]==='pair'){near=Math.random()<.4;if(near){line=['7','7','f:wink:'+fmEq()]}else{var b=nb.filter(function(x){return x!==a})[rnd(nb.length-1)];line=[a,a,b];line.splice(rnd(3),0,line.pop())}}
  else{line=[];var pool=B.slice();for(var i=0;i<3;i++){line.push(pool.splice(rnd(pool.length),1)[0])}}
  return{t:p[0],v:p[1],line:line,near:near}}
function slStrip(fin,n,near){var B=slBase(),c=[];for(var i=0;i<n;i++){c.push(B[rnd(B.length)])}c[0]=B[1+rnd(4)];c[1]=fin;c[2]=near?'7':B[1+rnd(4)];return c}
/* v: the prize drawn for the free pull, top: the best it could pay, re: offer the paid re-pull (Practice only) */
function slotShow(v,top,re){xq(function(){SLM={v:v,top:top,re:re};MSLAB='Slot';var B=slBase();turn('ready',{mood:'happy',title:'One on the house',text:'Fancy a free pull?',lit:[],reels:[0,1,2].map(function(i){return[B[1+i],B[(i+5)%7],B[2+i]]})});xmod(slot,{again:re})})}
export function slPull(){if(!SLM||SLM.on)return;SLM.on=1;var o=slOut(SLM.v),lv=document.querySelector('#xmod .slv');SLM.o=o;turn('busy');var run;if(lv){lv.classList.add('dn');setTimeout(function(){lv.classList.remove('dn')},300)}haptic('tap');sfx('chip');
  var reels=document.querySelectorAll('#slw .slr'),last=0,h=reels[0].firstChild.firstChild.offsetHeight||46;var len=function(i){return 18+i*6+(o.near&&i===2?8:0)};turn('busy',{reels:o.line.map(function(k,i){return slStrip(k,len(i),o.near&&i===2)})});
  reels.forEach(function(r,i){var slow=o.near&&i===2,n=len(i),st=r.firstChild,d=wspd(slow?3.6:1.1+i*.45);
    st.style.transition='none';st.style.transform='translateY('+(-(n-3)*h)+'px)';st.getBoundingClientRect();
    st.style.transition=d?'transform '+d+'s '+(slow?'cubic-bezier(.1,.6,.05,1)':'cubic-bezier(.2,.75,.25,1.02)'):'none';st.style.transform='translateY(0)';last=Math.max(last,d);setTimeout(function(){if(!run.go){haptic('tick');sfx('tap')}},d*1000)});
  run=fxRun([].map.call(reels,function(r){return r.firstChild}),last*1000+150,slDone)}
function slDone(){var o=SLM.o,big=o.t==='777'||o.t==='three';if(!$('slw'))return;
  var hd=o.near?['wink','So close…','Two sevens. The third one just rolled by.']:o.t==='777'?['wow','Jackpot!','Three sevens. Don\'t get used to it.']:o.t==='three'?['wow','Three of a kind!','Not bad at all.']:o.t==='pair'?['happy','A pair','Small win.']:['wink','No line','Have a little something anyway.'];
  turn('done',{won:o.v,mood:hd[0],title:hd[1],text:hd[2],lit:o.t==='mix'?[]:o.line.map(function(k,i){return o.t!=='pair'||o.line.indexOf(k)!==i||o.line.lastIndexOf(k)!==i})});
  haptic(big?'big':'good');if(big){celebrate(true)}}
function coinRain(cv,n){var all=n*cv;if(SET.anim==='off'||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){reward(all,'Coin rain');evToast('Coin rain! '+gbp(all)+' to your pot');return}var L=document.createElement('div');L.className='rainl';document.body.appendChild(L);var got=0;sfx('rain');
  evToast('Coin rain! Tap or swipe the coins');var fl=L.getBoundingClientRect().height+4;for(var i=0;i<n;i++){var c=document.createElement('button');c.className='rcoin';c.dataset.k='rain';c.style.left=(5+Math.random()*85)+'%';L.appendChild(c);rainGone(c,c.animate([{transform:'translateY(0) rotate(0deg)'},{transform:'translateY('+Math.round(fl-Math.random()*40)+'px) rotate(360deg)'}],{duration:1600+Math.random()*800,delay:Math.random()*2200,easing:'cubic-bezier(.45,0,.9,.6)',fill:'both'}))}
  RAIN={add:function(el){if(!el.isConnected)return;got++;el.remove();app.WALLET+=cv;saveW();haptic('coin');rainLeft(L)}};rainSweep(L);L.end=function(){L.end=function(){};L.classList.add('out');setTimeout(function(){L.remove();RAIN=null;if(got){evToast('🪙 You grabbed '+gbp(got*cv))}},400)};setTimeout(function(){L.end()},5200)}
/* a landed coin can be grabbed for half a second, then it's gone */
function rainGone(c,a){a.onfinish=function(){setTimeout(function(){var L=c.parentNode;c.remove();if(L){rainLeft(L)}},500)}}
function rainLeft(L){if(!L.querySelector('.rcoin')){L.end()}}
/* a finger anywhere on the rain layer grabs every coin within 30px of it, so a swipe sweeps them up */
function rainSweep(L){var on=false;function hit(e){if(!RAIN)return;L.querySelectorAll('.rcoin').forEach(function(c){var r=c.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);if(dx*dx+dy*dy<900){RAIN.add(c)}})}
  L.addEventListener('pointerdown',function(e){on=true;hit(e)});L.addEventListener('pointermove',function(e){if(on)hit(e)});L.addEventListener('pointerup',function(){on=false});L.addEventListener('pointercancel',function(){on=false})}
export var RAIN=null;

/* ---------- dark patterns ---------- */
function repairCost(){return 50*Math.pow(2,DAY.rep||0)}
export function streakLost(){var td=parts.practice.today();if(!DAY.streak||DAY.last>=td-1||DAY.lostSeen===td){return;}var lost=DAY.streak,canFix=DAY.last===td-2;DAY.lostSeen=td;if(!canFix){DAY.streak=0}saveDay();
  xauto(streakGone,{days:lost,repair:canFix?repairCost():0})}
export function streakRepair(){var c=repairCost();if(app.WALLET<c){noMoney();return}app.WALLET-=c;saveW();DAY.last=parts.practice.today()-1;DAY.rep=(DAY.rep||0)+1;saveDay();xclose();dayUI();celebrate(true);evToast('🔥 '+DAY.streak+'-day streak repaired. Next repair costs £'+repairCost())}
/* flash sales */
export function saleGet(){var s=ls('ct_sale');if(s&&s.until>Date.now())return s;return null}
function saleMaybe(force){if(saleGet()){return}if(!force&&Math.random()>.35){return}var cats=Object.keys(parts.shop.SHOPI),pool=[];cats.forEach(function(c){parts.shop.SHOPI[c].it.forEach(function(x){if(x[2]>0&&!parts.shop.SHOP.own[c+'.'+x[0]]&&parts.shop.uOpen(c,x[0]))pool.push([c,x[0],x[1],x[2]])})});if(!pool.length)return;
  var p=pool[rnd(pool.length)],pct=[30,40,50][rnd(3)];ls('ct_sale',{c:p[0],id:p[1],pct:pct,until:Date.now()+(1+rnd(3))*3600000});setTimeout(function(){evToast('🛍 Flash sale: '+p[2]+' '+pct+'% off. Ends soon!')},2500)}
export function salePrice(c,id,base){var s=saleGet();return s&&s.c===c&&s.id===id?Math.round(base*(100-s.pct)/100):base}
export function saleLeft(){var s=saleGet();if(!s)return'';var m=Math.max(0,Math.round((s.until-Date.now())/60000));return Math.floor(m/60)+'h '+('0'+m%60).slice(-2)+'m'}
/* expiring coins */
export function coinExpire(){var now=Date.now(),n=app.PCOINS.length;var nts=app.PCOINS.some(function(c){return!c.ts});app.PCOINS=app.PCOINS.filter(function(c){c.ts=c.ts||now;return now-c.ts<7*864e5});if(nts&&app.PCOINS.length===n){ls('ct_coins',app.PCOINS)}if(app.PCOINS.length<n){ls('ct_coins',app.PCOINS);renderCoins();evToast('💨 '+(n-app.PCOINS.length)+' uncollected coin'+(n-app.PCOINS.length>1?'s':'')+' expired')}}
/* win-back */
var PSN=0,WBK=false;export function psnAdd(n){PSN+=n}export function hapNet(n,big){if(n>=big){return'big'}if(n>0){return'win'}return n<0?'lose':'tap'}
export function winBack(){if(WBK||PSN>-30){return;}WBK=true;var dn=-PSN;setTimeout(function(){if(PSN>-30){WBK=false;return}xauto(roughRun,{down:dn})},1200)}
export function badgeNow(){app.BCT=0;parts.practice.badgeCheck();pcDraw()}
