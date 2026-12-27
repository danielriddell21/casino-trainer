/* The header, the bottom bar, swiping between pages, the pull-down cards, and what every button does. */
import { PLACE, PQ, PTW, Q, QKEY, SETS, UNIT, badgeCheck, bankCoins, begin, chalPop, drAnswer, drEval, drShow, hdet, inG, lockPick, newDrill, newQ, pathOf, pathSheet, plcEnd, plcStart, pracUI, ptGate, ptGo, ptWaitSet, qAnswer, qkSet, runStop, saveSets, setFull, setPop, special, stormStart, sudStart, today, unitBegin, unitCard, unitEnd } from '../practice/practice.ts';
import { $, HSW, NAME, SET, WAITR, fbOn, fire, gbp, give, haptic, ls, reward, saveSet, saveW, setSel, takeCoin, upName, xclose } from '../shared/core.ts';
import { SHOP, SHOPI, shAll, shBuy, shOpen, shPick, shShut, shUndo, shUse } from '../shop/shop.ts';
import { PBACK, SFLIP, frOn, meName, pxLoad, pxOut, renderSet, setAsk, setFace, setFlip, setJump, setSpy, syncUI } from './settings.ts';
import { app } from '../shared/state.svelte.ts';
import { RBETS, addSwipe, curPanel, follow, noA, snapBack, swapAnim } from '../shared/swipes.ts';
import { WEL, welAid, welEnd, welStep } from './welcome.ts';
import { G, GS, bhOff, bhTap, bjBig, bjDeal, bjKeep, bjSkip, canDeal, drawChart, edgePct, extras, fitBars, fitMine, greedyChips, legal, offClear, previewSeats, render, renderCoach, saveGS, seatOpen, seatSet, showFree, showSeat, sideEdge, tbT, tipClose, tipDealer, tipPan, tl, why, you } from '../blackjack/blackjack.ts';
import { HW, HWT, hTurn, histDay, histGo, histOpen, histRender, histRound, hwkSwipe, hwkTo } from '../history/history.ts';
import { LZ, PLN, RBT, SPL, insideTap, placeR, rCoach, rTotal, rbSync, renderPlan, renderR, rlShut, rtTap, setRView, skipSpin, spinR, splClear, stkKeep } from '../roulette/roulette.ts';
import { Engine, bestAct, info, isPair, rv } from '../../rules.js';
import { FXSK, MSLAB, RAIN, SLM, dwLbl, dwSpin, evPrac, evTab, evToast, fxHold, lvlSet, noMoney, scratchOpen, slPull, streakRepair, wheelSpin, wspd } from './events.ts';
import { DAY, WARM, creditDay, dayUI, pushOff, pushOn, saveDay, warmAsk, warmDone, warmStart } from './daily.ts';
import { pcDraw, pinGet, pinSet } from './player-card.ts';
import { bootRest } from './start.ts';

export function dh(){if(!app.DH)app.DH=ls('ct_dh')||{};var td=today(),e=app.DH[td]||(app.DH[td]={bn:0,bc:0,bx:0,qn:0,qc:0,sp:0,sx:0});var ks=Object.keys(app.DH).map(Number).sort();while(ks.length>30){delete app.DH[ks.shift()]}return e}
export function dhSave(){ls('ct_dh',app.DH)}
// ---------- navigation & clicks
export var NAV=Object.assign({g:'bj',v:'play'},ls('ct_nav')||{});

/* ---- chip bar: one position P (0 Play, 1 Practice, 2 History, fractions while moving) draws everything ---- */
var PGS=['play','prac','hist'];
export var CP=0;
var CRAF=0;
var CW=0;

export var ICO=(function(){function s(p){return'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>'}return{
 bj:s('<rect class="f" x="4" y="5" width="10" height="14" rx="1.8" transform="rotate(-12 9 12)"/><rect x="10" y="5" width="10" height="14" rx="1.8" transform="rotate(10 15 12)"/><path d="M15 9.3l2 2.9-2 2.9-2-2.9z" transform="rotate(10 15 12)" fill="currentColor"/>'),
 rl:s('<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.6"/><path d="M12 3v5.4M12 15.6V21M3 12h5.4M15.6 12H21M5.6 5.6l3.8 3.8M14.600 14.600l3.800 3.800M18.400 5.600l-3.800 3.800M9.400 14.600l-3.800 3.800"/>'),
 prac:s('<circle class="f" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>'),
 hist:s('<path d="M3.5 12a8.500 8.500 0 1 0 2.800-6.300L3.500 8.200"/><path d="M3.500 3.800v4.400h4.400M12 7.500V12l3.200 2"/>')}})();

var CCOL=[[168,35,44],[36,86,184],[31,122,70]];/* red Play, blue Practice, green History */
export function chipCol(p){p=Math.max(0,Math.min(2,p));var i=Math.min(1,Math.floor(p)),f=p-i;return'rgb('+CCOL[i].map(function(c,n){return Math.round(c+(CCOL[i+1][n]-c)*f)}).join()+')'}
function navBtn(i){return $('v_'+PGS[i])}
function navIcons(){var a=[ICO[NAV.g],ICO.prac,ICO.hist];a.forEach(function(h,i){navBtn(i).querySelector('i').innerHTML=h});$('cchip').innerHTML='<span id="cedge"></span>'+a.join('');chipDraw(CP)}
function chipDraw(p){CP=p;var R=p%1?Number:Math.round;/* whole pixels at rest keep the text sharp */
  var w=CW||(CW=$('cbar').parentNode.clientWidth),u=w/3.5,ic=$('cchip').querySelectorAll('svg'),nm=$('cbar').querySelectorAll('b'),x=0,r=$('cchip').offsetWidth/2||21;
  for(var i=0;i<3;i++){var t=Math.max(0,1-Math.abs(i-p)),bw=u*(1+.5*t),b=navBtn(i);b.style.width=Math.round(u)+'px';b.style.transform='translateX('+R(x+bw/2-u/2)+'px)';b.style.opacity=String(Math.max(0,1-1.7*t));x+=bw;ic[i].style.opacity=nm[i].style.opacity=String(Math.max(0,2*t-1))}
  $('cbar').style.width=Math.round(1.5*u)+'px';$('cbar').style.transform='translateX('+R(p*u)+'px)';$('cchip').style.backgroundColor=chipCol(p);$('cedge').style.transform='rotate('+(p*u/r)+'rad)'}
function chipTo(i,v?){cancelAnimationFrame(CRAF);if(noA()||matchMedia('(prefers-reduced-motion:reduce)').matches){chipDraw(i);return}
  var x=CP,vel=v||0,k=SET.anim==='fast'?520:260,c=2*Math.sqrt(k)*.78,last=performance.now();if(Math.abs(x-i)<.001&&!vel){chipDraw(i);return}
  (function step(n){var dt=Math.min(.032,Math.max(0,(n-last)/1000));last=n;for(var q=0;q<4;q++){vel+=(-k*(x-i)-c*vel)*dt/4;x+=vel*dt/4}
    if(Math.abs(x-i)<.002&&Math.abs(vel)<.02){chipDraw(i);return}chipDraw(x);CRAF=requestAnimationFrame(step)})(last)}
function pgIdx(){return Math.max(0,PGS.indexOf(NAV.v))}
export function pgEl(){return NAV.v==='hist'?$('histin'):curPanel()}
export var PGT=-1;

export function pgGo(j,v?){shShut();var i=pgIdx();chipTo(j,v);if(PGT>=0){PGT=j;return}if(j===i){snapBack(pgEl());return}PGT=j;swapAnim(pgEl,j>i?1:-1,function(){NAV.v=PGS[PGT];PGT=-1;show()})}
/* a sideways swipe changes page anywhere between the header and the bar, except where a thumb is busy: the roulette board, the answer buttons and card, and Hit or Stand in a live hand */
function pgFree(e){if(app.RSPIN||WEL||PGT>=0||e.target.closest('#hsec,.hscard,#s_bd .acts,#qopts,#fbw,#qfbw,select')){return false}return!(NAV.g==='bj'&&NAV.v==='play'&&!['bet','done','broke'].includes(G.phase)&&e.target.closest('#ctl'))}
function histTab(on){if(!on){$('hist').hidden=true;return}histOpen();histFit()}
function histFit(){var h=$('hist'),z=+getComputedStyle(h).zoom||1,n=document.querySelector('.nav').getBoundingClientRect();
  h.style.top=(document.querySelector('.top').getBoundingClientRect().bottom)/z+'px';h.style.bottom=(LZ.matches?0:innerHeight-n.top)/z+'px';hTurn()}
export function gameGo(g){shShut();if(!(frOn()&&app.Friends.game(g))){NAV.g=g}show()}
/* the gold half of the game switch: 0 blackjack, 1 roulette, fractions while a finger drags it */
export function segDraw(p,drag?){var s=document.querySelector('.seg');s.style.setProperty('--gp',p);s.classList.toggle('drag',!!drag);$('g_bj').setAttribute('aria-pressed',p<=.5);$('g_rl').setAttribute('aria-pressed',p>.5)}
/* swipe the page: the page follows the finger and the chip rolls with it */
export function pageSwipe(el){var t0=0,x0=0;addSwipe(el,{axis:'x',slop:22,ok:function(e){t0=e.timeStamp;return pgFree(e)&&e.clientX>22&&e.clientX<innerWidth-22},
  move:function(d){var i=pgIdx(),j=i+(d<0?1:-1),can=j>=0&&j<3;follow(pgEl(),d,can);cancelAnimationFrame(CRAF);chipDraw(i-Math.max(-1,Math.min(1,d/Math.min(innerWidth,600)))*(can?1:.12))},
  end:function(d,e){var i=pgIdx(),j=i+(d<0?1:-1),fast=Math.abs(d)>28&&Math.abs(d)/Math.max(1,e.timeStamp-t0)>.45;
    if((Math.abs(d)<70&&!fast)||j<0||j>2){snapBack(pgEl());chipTo(i);return}haptic('tap');pgGo(j)}})}
/* ---- the two cards: tap one, or pull it down; swipe up, tap outside or Escape puts it back ---- */
function hangCard(btn,sheet,fill,grab){var c: any={y:1,raf:0,at:0},m=null;
  /* in landscape it hangs at the side as well, so pulling it to the left opens it too */
  function pull(x,y,m){var d=y-m.y;return m.o&&LZ.matches&&d>-8?Math.max(d,m.x-x):d}
  /* one card: it leaves the chip at its small size, its bottom edge stays with the finger, and it grows on the way down */
  function box(){var z=+getComputedStyle(document.documentElement).getPropertyValue('--z')||1,q=btn.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(btn).transform),w=btn.offsetWidth,h=btn.offsetHeight,k=sheet.style.transform;sheet.style.transform='none';var o=sheet.getBoundingClientRect();sheet.style.transform=k;
    return{w:w,h:h,r:q.left+(q.width+w*z)/2,b:q.top+(q.height+h*z)/2,z:z,a:Math.atan2(m.b,m.a)*180/Math.PI,W:o.width,R:o.right,B:o.bottom,s:o.width/sheet.offsetWidth}}
  c.draw=function(y,w){var s=sheet.style,p=1-y,d=$('cdim');if(y<1&&(!c.g||c.y>=1||c.y<=0)){c.g=box()}c.y=y;s.visibility=y>=1?'hidden':'visible';d.style.opacity=String(.6*Math.max(0,Math.min(1,p)));d.style.pointerEvents=y<.5?'auto':'none';btn.style.opacity=y<1?0:1;holdLift();
    if(y>=1||y===0){s.transform=s.borderRadius='';if(!app.PSWP&&!SFLIP){s.transformOrigin=''}}
    else{var g=c.g,e=Math.sin(Math.min(1,p)*Math.PI/2),W=g.w*g.z+(g.W-g.w*g.z)*e,R=g.r+(g.R-g.r)*e,B=g.b+(g.B-g.b)*p,a=g.a*Math.max(0,1-p*1.15)+(w||0)*.5,k=W/g.W,q=(8+11*e)/k/g.s;
      s.transformOrigin='100% 100%';s.transform='translate('+(R-g.R)/g.s+'px,'+(B-g.B)/g.s+'px) rotate('+a+'deg) scale('+k+')';s.borderRadius='0 0 '+q+'px '+q+'px'}
    var f=c.f,o=1-(p-.05)/.1;if(y>=1||o<=0){if(f){f.remove();c.f=null}return}
    if(!f){f=c.f=btn.cloneNode(true);f.className=btn.id+'f hface';f.setAttribute('aria-hidden','true');f.tabIndex=-1;[f].concat([].slice.call(f.querySelectorAll('[id]'))).forEach(function(x){x.removeAttribute('id');x.removeAttribute('data-k')});f.style.width=g.w+'px';f.style.height=g.h+'px';$('hang').appendChild(f)}
    f.style.left=R-g.w+'px';f.style.top=B-g.h+'px';f.style.transform='rotate('+a+'deg) scale('+W/g.w+')';f.style.opacity=Math.min(1,o)};
  c.to=function(t){cancelAnimationFrame(c.raf);sheet.toggleAttribute('inert',!!t);if(noA()||matchMedia('(prefers-reduced-motion:reduce)').matches){c.draw(t);return}var a=c.y,s=performance.now(),d=(t?220:420)*(SET.anim==='fast'?.6:1);
    (function f(n){var k=Math.max(0,Math.min(1,(n-s)/d)),e=1-Math.pow(1-k,3);c.draw(a+(t-a)*e,t?0:-2.4*Math.sin(Math.PI*k)*k*Math.min(1,a*2));if(k<1){c.raf=requestAnimationFrame(f)}})(s)};
  c.open=function(){CARDS.forEach(function(o){if(o!==c&&o.y<1){o.to(1)}});c.at=Date.now();fill();c.to(0)};
  function reach(){var g=c.g&&c.y>0&&c.y<1?c.g:box();return Math.max(120,g.B-g.b)}
  function start(o){return function(e){if(e.isPrimary===false||(e.pointerType==='mouse'&&e.button)||(!o&&!grab(e))){return}m={id:e.pointerId,o:o,y:e.clientY,x:e.clientX,ly:e.clientY,t:e.timeStamp,mv:false,a:o?1:0};cancelAnimationFrame(c.raf)}}
  btn.addEventListener('pointerdown',start(true));$('hold').addEventListener('pointerdown',function(e){if((e.clientX>$('scard').getBoundingClientRect().left)===(btn.id==='scard')){start(true)(e)}});sheet.addEventListener('pointerdown',start(false));
  addEventListener('pointermove',function(e){if(!m||e.pointerId!==m.id){return}m.ly=e.clientY;var d=pull(e.clientX,e.clientY,m);if(!m.mv){if(document.querySelector('.cs.drag')||app.PSWP||Math.abs(d)<8||Math.abs(e.clientX-m.x)>Math.abs(d)+1){return}m.mv=true;if(m.o){fill()}}
    var y=m.a-d/reach();c.draw(y<0?y*.12:Math.min(1,y))});
  function up(e){if(!m||e.pointerId!==m.id){return}var q=m;m=null;if(!q.mv){if(q.o&&e.type!=='pointercancel'&&Math.abs(e.clientX-q.x)<12){c.open()}else if(!q.o){c.to(0)}return}app.SWIPED=Date.now();var ok=e.type==='pointerup',d=ok?pull(e.clientX,e.clientY,q):q.ly-q.y,f=ok&&Math.abs(d)/Math.max(1,e.timeStamp-q.t)>.4;
    c.to(q.o?(d>90||(f&&d>20)?0:1):(d<-90||(f&&d<-20)?1:0))}
  addEventListener('pointerup',up);addEventListener('pointercancel',up);
  btn.addEventListener('click',function(){if(Date.now()-c.at>700){c.open()}});/* keyboard and VoiceOver: a finger has already opened it */
  c.draw(1);sheet.inert=true;CARDS.push(c);return c}
export var CARDS=[];
var HCHIP=null;

/* the chip lifts out of the way of whichever card is lowest, and comes back with it. It is a copy, because the real one sits under the cards */
function holdLift(){var p=1-Math.min.apply(null,CARDS.map(function(c){return c.y}).concat(1)),h=$('hold');if(p<=0||p>.55){if(HCHIP){HCHIP.remove();HCHIP=null}h.style.visibility=p>0?'hidden':'';return}
  if(!HCHIP){var o=h.getBoundingClientRect();HCHIP=h.cloneNode(true);HCHIP.removeAttribute('id');HCHIP.setAttribute('class','hchip');HCHIP.style.cssText='left:'+o.left+'px;top:'+o.top+'px;width:'+o.width+'px;height:'+o.height+'px';$('hang').appendChild(HCHIP);HCHIP.up=o.bottom+16;h.style.visibility='hidden'}
  HCHIP.style.transform='translateY('+-HCHIP.up*p/.55+'px)'}
export function cardsShut(){CARDS.forEach(function(c){if(c.y<1){c.to(1)}})}

function csSeg(k,l){return'<div class="cs">'+l.map(function(x){return'<button data-k="'+k+'" data-v="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'}
/* the hand on the table, whoever's turn it is */
function csHand(){if(NAV.v==='play'){var y=G.seats.find(function(x){return x.you}),h=G.cur&&y&&y.hands.includes(G.cur.h)?G.cur.h:y&&y.hands[0];
    if(['bet','done','broke'].includes(G.phase)||!h||y.sit||h.cards.length<2||!G.dealer.length||info(h.cards).t>20){return null}
    if(G.phase==='act'){return{c:h.cards,u:G.cur.up,b:G.best,o:G.opts}}
    var u=rv(G.dealer[0].r),two=h.cards.length===2,o=legal(h.cards,u,{dbl:two&&(!h.split||app.RULES.das),split:isPair(h.cards)&&y.hands.length<4&&!h.aces});return{c:h.cards,u:u,b:bestAct(o),o:o}}
  if(NAV.v==='prac'&&app.DR&&!PTW&&(special()||SETS.bj)){if(PQ.amt===null){PQ.lk=true}return{c:app.DR.p,u:rv(app.DR.d.r),b:app.DR.best}}return null}
function csMark(h){var v=h.c.map(function(c){return rv(c.r)}),t=v.reduce(function(a,b){return a+b},0),ace=v.includes(1)&&t+10<=21;
  if(v.length===2&&v[0]===v[1]){app.CHSEC='P'}else{app.CHSEC=ace?'S':'H'}
  return app.CHSEC==='P'?(v[0]===1?'A,A':v[0]+','+v[0]):ace?'A,'+(t-1):t<=8?'5-8':t>=17?'17+':String(t)}
var CSTXT={H:['Hard hands','No Ace, or an Ace that has to count as 1.'],S:['Soft hands','An Ace counting as 11. One more card can’t bust you.'],P:['Pairs','Two cards of the same value.']};
/* the space above the chart explains one square: the one you tapped, or your hand if there is one */
function csTell(t,b,c,u,o){var d=SET.detail||'why',x=d!=='maths'?'':Object.keys(o).filter(function(a){return a!==b}).map(function(a){return NAME[a]+' '+gbp((o[b]-o[a])*10)}).join(', ');
  return'<h4>'+t+' vs '+upName(u)+'<b class="t a'+b+'">'+NAME[b]+'</b></h4><p>'+why(c,u,b)+(x?'<br><b>Cost per £10:</b> '+x+'.':'')+'</p>'}
export function csRender(open){var b=$('csbody'),H=null,lab='',at='',h='';b.dataset.d=SET.detail||'why';
  if(NAV.g==='bj'){H=csHand();if(open){app.CHCOL=0;app.CSEL=null;if(H){csMark(H)}}$('csch').hidden=$('cskey').hidden=false;$('cspay').hidden=true;app.chartDirty=true;drawChart();document.querySelectorAll('#chsec button').forEach(function(b){b.classList.toggle('on',b.dataset.v===app.CHSEC)});
    if(H){lab=csMark2(H);var hu=H.u===11?1:H.u;at=lab+'|'+hu+'|';h=csTell('Your '+tl(H.c).toLowerCase().replace('aces','Aces'),H.b,H.c,hu,H.o||Engine(hu,app.RULES,app.RULES.peek,H.c.map(function(c){return rv(c.r)})).options(H.c.map(function(c){return rv(c.r)})))}
    if(app.CSEL){var p=app.CSEL.split('|'),u=+p[1],c=p[2].split(',').map(Number),o=Engine(u,app.RULES,app.RULES.peek,c).options(c);h=csTell((app.CHSEC==='H'?'Hard ':'')+p[0],bestAct(o),c.map(function(x,i){return{r:x===1?'A':String(x),s:'♠♥'[i]}}),u,o)}
    document.querySelectorAll('#chart td').forEach(function(d){var v=d.dataset.v,me=!!at&&v.indexOf(at)===0,on=app.CSEL?v===app.CSEL:me;d.classList.toggle('me',me);d.classList.toggle('sel',on);if(on){d.parentNode.firstChild.classList.add('sel');$('chart').rows[0].cells[d.cellIndex].classList.add('sel')}});
    b.innerHTML=h||'<h4>'+CSTXT[app.CHSEC][0]+'</h4><p>'+CSTXT[app.CHSEC][1]+' Tap a square to see why.</p>'}
  else{if(NAV.v==='prac'&&Q&&PQ.amt===null&&(special()||SETS.rl)){PQ.lk=true}$('csch').hidden=$('cskey').hidden=true;$('cspay').hidden=false;if(open){app.RCSEC='pay'}if(open){app.CSEL=null}b.innerHTML=csBet(RBETS.find(function(x){return x[0]===app.CSEL}))||'<h4>Roulette card</h4><p>'+(app.RCSEC==='pay'?'Tap a bet to see what £10 wins. ':'')+(SET.partage?'Zero gives half back on 1 to 1 bets.':'Zero loses every 1 to 1 bet.')+'</p>';
    $('rpay').innerHTML='<tr><th>Bet</th><th>Pays</th><th>Numbers of 37</th></tr>'+RBETS.slice(0,10).map(function(x){return'<tr data-k="rlkp" data-v="'+x[0]+'"'+(app.CSEL===x[0]?' class="sel"':'')+'><td>'+x[1]+'</td><td>'+x[3]+' to 1</td><td>'+x[2]+'</td></tr>'}).join('');
    $('rpay').style.visibility=app.RCSEC==='pay'?'':'hidden';if(app.RCSEC==='plan'&&$('rplan').hidden){renderPlan()}$('rplan').hidden=app.RCSEC!=='plan';document.querySelectorAll('#rcsec button').forEach(function(x){x.classList.toggle('on',x.dataset.v===app.RCSEC)})}
  csModes()}
function csBet(b){if(!b||app.RCSEC!=='pay'){return''}var em=b[3]===1,d=SET.detail||'why';
  return'<h4>'+b[1]+'<b class="t aP">'+b[3]+' to 1</b></h4><p>£10 wins £'+b[3]*10+', and your £10 comes back too.'+(d==='short'?'':' It covers '+b[2]+' of the 37 numbers. '+(em&&SET.partage?'If zero lands, you get £5 back.':em?'Zero loses it.':b[2]<5?'You can include zero in it.':'Zero loses it.'))+(d==='maths'?'<br>It wins '+(b[2]/37*100).toFixed(1)+'% of the time and costs about '+(em&&SET.partage?'14p':'27p')+' per £10 on average.':'')+'</p>'}
function csMark2(h){var k=app.CHSEC,l=csMark(h),s=app.CHSEC;app.CHSEC=k;return s===k?l:'none'}
function csModes(){var m=$('csmode');if(!m.firstChild){m.innerHTML='<div class="csg">'+csSeg('lvl',[['coach','Coach'],['score','Score'],['clean','Clean']])+csSeg('det',[['short','Short'],['why','Why'],['maths','Maths']])+'</div>';m.querySelectorAll('.cs').forEach(csSlide)}
  m.querySelectorAll('.cs').forEach(function(c){csDraw(c,csAt(c))})}
export function csAt(c){if(c.at){return c.at()}var b=[...c.children],v={lvl:SET.level,det:SET.detail||'why',hsec:app.HSEC}[b[0].dataset.k];return Math.max(0,b.findIndex(function(x){return x.dataset.v===v}))}
export function csDraw(c,p,drag?){c.style.setProperty('--sp',p);c.classList.toggle('drag',!!drag);[].forEach.call(c.children,function(b,i){var on=i===Math.round(p);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
/* drag a switch: the two along the bottom of the card, and Rounds / Over time, which stands up in landscape. Always on, like the chip bar */
export function csSlide(c){var m=null,n=c.children.length-1;c.addEventListener('pointerdown',function(e){if(e.button||e.isPrimary===false){return}var v=getComputedStyle(c).flexDirection==='column';m={id:e.pointerId,v:v,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,a:csAt(c),p:csAt(c),mv:false}});
  addEventListener('pointermove',function(e){if(!m||e.pointerId!==m.id){return}m.lx=e.clientX;m.ly=e.clientY;var dx=m.v?e.clientY-m.y:e.clientX-m.x,dy=m.v?e.clientX-m.x:e.clientY-m.y,o=Math.round(m.p);if(!m.mv){if(Math.abs(dx)<8||Math.abs(dy)>Math.abs(dx)){return}m.mv=true}
    m.p=Math.max(-.04,Math.min(n+.04,m.a+dx/((m.v?c.offsetHeight:c.offsetWidth)/(n+1))));csDraw(c,m.p,true);if(Math.round(m.p)!==o){haptic('tick')}},true);
  /* letting go anywhere counts, and so does the phone taking the touch away: it settles where the finger got to */
  function up(e){if(!m||e.pointerId!==m.id){return}var q=m,ok=e.type==='pointerup';m=null;var dx=(ok?e.clientX:q.lx)-q.x,dy=(ok?e.clientY:q.ly)-q.y,x=dx;if(q.v){dx=dy;dy=x}if(!q.mv&&(Math.abs(dx)<=(q.v?18:30)||Math.abs(dy)>Math.abs(dx))){return}var j=Math.max(0,Math.min(n,Math.round(q.p)));if(j===q.a&&Math.abs(dx)>(q.v?18:30)){j=Math.max(0,Math.min(n,j+(dx>0?1:-1)))}/* a short swipe moves one */
    csDraw(c,j);if(j!==q.a){app.SWIPED=0;c.children[j].click()}app.SWIPED=Date.now()}
  addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);}
export let CSC;
/* player card: the frame you equip in the Shop is the colour of the card */
export let PSC;

export function shTitle(){var t=SHOPI.title.it.find(function(x){return x[0]===SHOP.eq.title});return t?t[1]:'Rookie'}
export function clubName(){$('walt').textContent='♠ '+shTitle()}
export function rPot(){var sp=$('rspin');if(!sp||!app.RB){return}var low=!app.RSPIN&&!rTotal()&&app.WALLET<2;if((sp.dataset.k==='earn')!==low){renderR()}}
function bjPot(){if(G.phase==='broke'&&app.WALLET>=10){G.phase='bet';G.bet=0;previewSeats();render();return}if((G.phase==='bet'||G.phase==='done')&&app.WALLET<10){G.phase='broke';G.bet=0;app.SIDE={pp:0,top:0,t3:0};app.BEHIND={};app.BEHSIDE={};app.BSTK=[];previewSeats();render()}}
function showPre(){if(frOn()&&NAV.v==='play'){NAV.g=app.Friends.at}if(app.RSPIN&&(NAV.g!=='rl'||NAV.v!=='play')){NAV.g='rl';NAV.v='play'}}
export function show(){offClear();pracUI();setTimeout(function(){fitBars();fitMine()},0);showPre();
  if(!PGS.includes(NAV.v)){NAV.v='play'}evTab();var id={bj:{play:'s_bp',prac:'s_bd'},rl:{play:'s_rp',prac:'s_rq'}}[NAV.g][NAV.v];
  document.querySelectorAll('section.panel').forEach(function(s){s.hidden=s.id!==id});
  tipClose();if(id!=='s_rp'){$('rmsg').hidden=true}if(id==='s_rp'){rbSync();renderR();rPot()}if(id==='s_bp'){bjPot();renderCoach()}else{$('bdrop').hidden=true}
  segDraw(NAV.g==='rl'?1:0);
  PGS.forEach(function(v){$('v_'+v).setAttribute('aria-selected',NAV.v===v)});
  if(id==='s_rq'&&!Q&&app.PTLAST==='rlprac')newQ();
  var pk=NAV.g+NAV.v;if(NAV.v==='prac'&&app.PTLAST!==pk){ptGate()}app.PTLAST=pk;
  ls('ct_nav',NAV);window.scrollTo(0,0);histTab(NAV.v==='hist');navIcons();if(Math.abs(CP-pgIdx())>.001){chipTo(pgIdx())}
  fire('shown');
}
var resetArm=false;

/* what this area listens for, once the page is there */
export function init() {
document.addEventListener('keydown',function(e){var t=e.target;if(t&&((t.tagName==='INPUT'&&!t.classList.contains('hpi'))||t.tagName==='SELECT'||t.tagName==='TEXTAREA')||e.metaKey||e.ctrlKey||e.altKey)return;
  var k=e.key,K=k.toUpperCase();function cl(sel){var b=document.querySelector(sel);if(b&&!b.disabled&&b.offsetParent!==null&&!(PTW&&NAV.v==='prac')){b.click();e.preventDefault();return true}return false}
  if(k==='Escape'){var shut=['xmod','seatpop','hround','shop'].some(function(id){var m=$(id);if(m&&!m.hidden){if(id==='xmod'){var xc=document.querySelector('#xmod [data-k=xclose]');if(xc){xc.click()}return true}if(id==='shop'){shShut();return true}m.hidden=true;return true}});if(!shut){if(PSC.y<1&&PBACK){setFlip(false)}else{cardsShut()}}return}
  if(!$('xmod').hidden){if(k==='Enter'||k===' ')cl('#xmod .btn.pri');return}
  var v=NAV.v,g=NAV.g;
  if(g==='bj'&&v==='play'){if('HSDP'.includes(K)&&K.length===1){cl('#s_bp [data-k=in][data-v='+K+']');return}if(k==='Enter'||k===' '){cl('#s_bp [data-k=deal]');return}}
  if(g==='bj'&&v==='prac'){if('HSDP'.indexOf(K)>=0&&K.length===1){cl('#s_bd [data-k=dr][data-v='+K+']');return}if(k==='Enter'||k===' '){cl('#drnx');return}}
  if(g==='rl'&&v==='play'){if(k==='Enter'||k===' '){cl('[data-k=rspin]');return}}
  if(g==='rl'&&v==='prac'){if(Q&&Q.kp&&!Q.done){if(/^[0-9]$/.test(k)){cl('[data-k=qkey][data-v="'+k+'"]');return}if(k==='Backspace'){cl('[data-k=qkey][data-v="⌫"]');return}if(k==='Enter'){cl('[data-k=qkey][data-v=OK]');return}}
    if(/^[1-4]$/.test(k)&&Q&&!Q.done){cl('#qopts [data-k=qa]:nth-child('+k+')');return}if(k==='Enter'||k===' '){cl('#qnx');return}}
});
/* drag the chip along the bar: always on, it is a slider */
(function(){var n=document.querySelector('.nav'),on=null,mv=false,sx=0,p0=0,lx=0,lt=0,v=0;
  function u(){return $('cbar').parentNode.getBoundingClientRect().width/3.5}
  n.addEventListener('pointerdown',function(e: any){if(e.isPrimary===false||app.RSPIN){return}on=e.pointerId;mv=false;sx=lx=e.clientX;lt=e.timeStamp;v=0;p0=CP});
  addEventListener('pointermove',function(e){if(on===null||e.pointerId!==on){return}var dx=e.clientX-sx;if(!mv){if(Math.abs(dx)<7){return}mv=true;cancelAnimationFrame(CRAF);p0=CP;sx=e.clientX;dx=0;try{n.setPointerCapture(e.pointerId)}catch(x){}}
    var p=p0+dx/u(),o=Math.round(CP);if(p<0){p*=.2}if(p>2){p=2+(p-2)*.2}if(e.timeStamp>lt){v=.6*v+.4*(e.clientX-lx)/u()/((e.timeStamp-lt)/1000)}lx=e.clientX;lt=e.timeStamp;chipDraw(p);if(Math.round(p)!==o){haptic('tick')}});
  function up(e){if(on===null||e.pointerId!==on){return}on=null;if(!mv){return}app.SWIPED=Date.now();if(e.timeStamp-lt>80){v=0}var i=pgIdx(),j=Math.max(0,Math.min(2,Math.round(CP)));if(j===i&&Math.abs(v)>1.2){j=Math.max(0,Math.min(2,i+(v>0?1:-1)))}/* a flick counts, but never skips a page */
    pgGo(j,v)}
  addEventListener('pointerup',up);addEventListener('pointercancel',up)})();
addEventListener('resize',function(){CW=0;setTimeout(function(){CW=0;chipDraw(pgIdx());if(NAV.v==='hist'){histFit()}if(!$('shop').hidden){shAll()}},60)});
/* iPhone reports its safe areas a moment after a cold start, with no resize event: the header grows, so History has to move down with it */
if(window.ResizeObserver){(function(){var o=new ResizeObserver(function(){if(NAV.v==='hist'){histFit()}});['.top','.nav'].forEach(function(q){o.observe(document.querySelector(q),{box:'border-box'})})})()}
/* the page never slides about: iPhone bounces all of it, the top bar too, when a drag starts where nothing can scroll. A list that does scroll keeps its own drags; one in a sheet or a card never hands them to the page behind. A long sheet scrolls back to its top first; from there a drag down moves the sheet itself */
(function(){var on=false,sx=false,top=false,x=0,y=0;
  document.addEventListener('touchstart',function(e){var a=e.composedPath() as any[],i,q,c;on=e.touches.length===1;sx=top=false;x=e.touches[0].clientX;y=e.touches[0].clientY;
    for(i=0;on&&i<a.length;i++){q=a[i];if(q.nodeType!==1){continue}if(q.matches('input,select')||q===document.documentElement&&q.scrollHeight>innerHeight+2){on=false;break}
      c=getComputedStyle(q);if(/auto|scroll/.test(c.overflowY)&&q.scrollHeight>q.clientHeight+1){if(q.matches('.sheet>.sh,#sheet>div')&&q.scrollTop<=0){top=true}else{on=false}}else if(/auto|scroll/.test(c.overflowX)&&q.scrollWidth>q.clientWidth+1){sx=true}if(c.position==='fixed'){break}}},{passive:true});
  /* two fingers never zoom: iPhone can ignore touch-action and the viewport line, so its own pinch events are stopped as well */
  ['gesturestart','gesturechange'].forEach(function(k){window.addEventListener(k,function(e){e.preventDefault()},{capture:true,passive:false})});
  document.addEventListener('touchmove',function(e){if(!e.cancelable){return}if(e.touches.length>1){e.preventDefault();return}if(!on){return}if(top){if(e.touches[0].clientY<=y){on=false;return}top=false}if(sx&&Math.abs(e.touches[0].clientX-x)>=Math.abs(e.touches[0].clientY-y)){return}e.preventDefault()},{passive:false})})();
$('cdim').addEventListener('click',function(){cardsShut()});
$('profbody').addEventListener('scroll',setSpy,{passive:true});
csSlide($('hsec'));
hwkSwipe($('histbody'));

CSC=hangCard($('scard'),$('csheet'),function(){csRender(true)},function(e){return!e.target.closest('.csr')});
document.addEventListener('click',function(e){if(CSC.y<.5&&e.target.closest('#csheet')){setTimeout(function(){csRender(false)},0)}});
/* player card: the frame you equip in the Shop is the colour of the card */
PSC=hangCard($('wal'),$('psheet'),function(){app.PCS='';app.PCP=null;app.BCT=0;badgeCheck();setFace(false)},function(e){return!e.target.closest('#profbody')});
document.addEventListener('click',function(e){
  if(HSW&&HSW.contains(e.target)){return}
  if(e.target.classList&&e.target.classList.contains('hpi'))return;
  var b=e.target.closest('[data-k]');if(b&&!b.disabled)haptic(/^(spot|behind|bchip|rb|rch)$/.test(b.dataset.k)?'chip':'tap');
  if(!b){
    if(e.target.closest('#coach')){if(G.phase==='pause')give('c');else if(G.coach&&!G.coach.btns){G.coach=null;renderCoach()}return}
    if(e.target.closest('#tnote,#bdrop')){if(G.coach&&!G.coach.btns){G.coach=null;renderCoach()}return}
    if(e.target.closest('#tbl')&&G.phase==='busy'){app.SKIP=true;document.body.classList.add('skipping');if(WAITR)WAITR()}
    if(FXSK&&e.target.closest('.mwh,.slm')){haptic('tap');FXSK();return}
    if(e.target.closest('#wov')){if(app.DROPGO){var dg=app.DROPGO;app.DROPGO=null;haptic('tap');dg()}else if(app.DROPARM){app.DROPARM=false;app.DROPEARLY=true;haptic('tap');$('wskip').textContent='Tap to skip';$('wskip').classList.remove('drop')}else skipSpin()}
    if(e.target.id==='seatpop')$('seatpop').hidden=true;
    if(e.target.id==='hround')$('hround').hidden=true;
    return;
  }
  if(b.disabled)return;
  var k=b.dataset.k,v=b.dataset.v;
  if(app.Friends&&app.Friends.tap(k,v)){return}
  switch(k){
    case'game':gameGo(v);break;
    case'view':pgGo(PGS.indexOf(v));break;
    case'open':syncUI();setFlip(true);break;
    case'setback':setFlip(false);break;case'setrow':app.SROW=app.SROW===v?'':v;renderSet();break;case'setjump':setJump(v);break;case'setask':setAsk(v);break;
    case'rcsec':app.RCSEC=v;break;
    case'rlkp':app.CSEL=app.CSEL===v?null:v;break;

    case'sv':var sp=v.indexOf('|');setSel(v.slice(0,sp),v.slice(sp+1));break;
    case'bchip':app.CHIPB=+v;if(G.phase==='done')bjKeep();render();break;
    case'seatv':showSeat(v);break;
    case'seatadd':if(seatOpen()){showFree(+v)}break;
    case'seatset':seatSet(+v[0],v.slice(2));break;
    case'spin':case'bhchip':case'bhnew':case'bhdone':case'bhspot':case'bhundo':case'bhclr':bhTap(k,v);break;
    case'spclose':$('seatpop').hidden=true;break;
    case'spot':if(G.phase==='done'){bjKeep();render()}
      if(G.phase==='bet'){
      var cur=v==='main'?G.bet:app.SIDE[v];
      var room=app.WALLET-G.bet-extras();if(app.CHIPB>room){var fc=[100,25,10,5].find(function(c){return c<=room});if(!fc){G.coach={hd:'Table',html:'<span class="b">Not enough in the pot for that.</span>'};render();break}app.CHIPB=fc}
      if(v==='main'){G.bet=cur+app.CHIPB;you().hands[0].bet=G.bet}else app.SIDE[v]=cur+app.CHIPB;
      app.BSTK.push([k,v,app.CHIPB]);G.coach=null;
      if(SET.level==='coach'&&!cur){
        if(v==='pp')G.coach={hd:'Coach',html:hdet('<b>Perfect Pairs</b> costs more than the main game.','It pays 6:1 mixed, 12:1 coloured, 25:1 perfect pair on your first two cards.','House edge about '+edgePct(sideEdge('pp').e)+' with '+app.RULES.decks+' decks (vs '+edgePct(app.EDGE)+' for the main game).')};
        else if(v==='top')G.coach={hd:'Coach',html:hdet('<b>Top 3</b> is the worst bet on the table.','It uses your 2 cards + the dealer\'s up card and only pays on three of a kind 90:1, straight flush 180:1, suited three of a kind 270:1.','Wins about 1 hand in '+Math.round(1/sideEdge('top').w)+'. House edge about '+edgePct(sideEdge('top').e)+' with '+app.RULES.decks+' decks.')};
        else if(v==='t3')G.coach={hd:'Coach',html:hdet('<b>21+3</b> costs more than the main game.','It uses your 2 cards + the dealer\'s up card as a poker hand: flush 5:1, straight 10:1, trips 30:1, straight flush 40:1, suited trips 100:1.','House edge about '+edgePct(sideEdge('t3').e)+' with '+app.RULES.decks+' decks (vs '+edgePct(app.EDGE)+' for the main game).')};
      }
      render()}break;
    case'bundo':if(G.phase==='bet'){var u=app.BSTK.pop();if(u){if(u[0]!=='spot'){bhOff(u)}else if(u[1]==='main'){G.bet-=u[2];you().hands[0].bet=G.bet}else app.SIDE[u[1]]-=u[2]}G.coach=null;render()}break;
    case'clr':if(G.phase==='done'){G.phase='bet';previewSeats()}if(G.phase==='bet'){G.bet=0;app.SIDE={pp:0,top:0,t3:0};app.BEHIND={};app.BEHSIDE={};app.BSTK=[];you().hands[0].bet=0;G.coach=null;render()}break;
    case'deal':if(G.phase==='bet'&&!bjBig())bjDeal();break;
    case'bbigok':if(G.phase==='bet'){G.coach=null;bjDeal()}break;
    case'blow':if(G.phase==='bet'){var bl=Math.max(10,Math.floor((app.WALLET*.1-extras())/5)*5);if(G.bet>bl){G.bet=bl;app.BSTK=app.BSTK.filter(function(u){return!(u[0]==='spot'&&u[1]==='main')});greedyChips(bl).forEach(function(x){app.BSTK.push(['spot','main',x])});you().hands[0].bet=G.bet}G.coach={hd:'Coach',html:tbT()>Math.max(app.WALLET*.1,10)?'Side bets and bets behind keep it over 10%. Take some off.':'Lowered to '+gbp(tbT())+'.'};render()}break;
    case'again':if(G.phase==='done'){var sit=bjSkip();bjKeep();render();if(sit||(canDeal()&&!bjBig()))bjDeal()}break;
    case'in':give(v);break;
    case'less':SET.explain=SET.explain==='all'?'mistakes':'off';saveSet();give('c');break;

    case'chsec':app.CHSEC=v;app.CHCOL=0;app.CSEL=null;app.chartDirty=true;drawChart();break;
    case'chcol':app.CHCOL=app.CHCOL===+v?0:+v;app.chartDirty=true;drawChart();break;
    case'chc':app.CSEL=v;break;
    case'mename':meName(v);renderSet();break;
    case'pxout':pxOut();break;case'pxload':pxLoad();break;
    case'resets':var KEEP={ct_set:1,ct_c2:1,ct_r:1,ct_me:1},g=DAY.goal;try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('ct_')===0&&!KEEP[k]&&!/mig$/.test(k))localStorage.removeItem(k)})}catch(e){}ls('ct_day',{goal:g});ls('ct_noask',1);Promise.race([pushOff(),new Promise(function(r){setTimeout(r,1500)})]).then(function(){location.reload()});break;
    case'coin':takeCoin(v,b);break;
    case'ptgo':ptGo();break;
    case'reveal':if(app.REVR){var rr=app.REVR;app.REVR=null;rr()}break;
    case'tip':tipDealer();break;
    case'tipno':tipClose();break;
case'tipk':tipPan(b.dataset.v==='bj'?$('tbl'):document.querySelector('#s_rp .laywrap'));break;
    case'rbigok':app.RBOK=true;spinR();break;
    case'rlow':tipClose();while(app.RSTK.length>1&&rTotal()>app.WALLET*.1){var lw=app.RSTK.pop();(lw.g||[lw]).forEach(function(x){app.RB[x[0]]-=x[1];if(app.RB[x[0]]<=0)delete app.RB[x[0]]})}app.RSTK=stkKeep(app.RSTK);renderR();rCoach(rTotal()>app.WALLET*.1?'One chip is already over 10% of your pot. Pick a smaller chip.':'Lowered to '+gbp(rTotal())+'.');break;
    case'earn':NAV.v='prac';show();break;
    case'dr':drAnswer(v);break;
    case'drnx':if(inG(UNIT)&&UNIT.n>=10){unitEnd();newDrill();drShow();break}if(setFull()){setPop('bj');break}if(inG(PLACE)&&PLACE.i>=PLACE.keys.length){plcEnd();newDrill();drShow();break}if(WARM&&WARM.i>=10&&!app.DR.next){NAV.g='rl';NAV.v='prac';show();newQ();ptWaitSet(false);break}if(app.DR.next){app.DR={p:app.DR.next,d:app.DR.d};drEval()}else newDrill();drShow();break;
    case'rb':if(RBT!=='n'&&v[0]==='n'){insideTap(+v.slice(1));break}if(SPL!==null){splClear();document.querySelectorAll('#lay .sel,#lay .cand').forEach(function(x){x.classList.remove('sel','cand')})}placeR(v);break;
    case'qkey':if(Q.done)break;if(v==='⌫'){qkSet(QKEY.slice(0,-1))}else if(v==='OK'){if(QKEY)qAnswer(QKEY,null);break}else if(QKEY.length<5){qkSet(QKEY+v)}$('kpv').textContent='£'+QKEY;break;
    case'pln':var pp=v.split('|');PLN[pp[0]]=isNaN(+pp[1])?pp[1]:+pp[1];renderPlan();break;
    case'rchip':app.RCHIP=+v;renderR();break;
    case'rundo':if(!rlShut()){var l=app.RSTK.pop();if(l){(l.g||[l]).forEach(function(x){app.RB[x[0]]-=x[1];if(app.RB[x[0]]<=0)delete app.RB[x[0]]});app.RSTK=stkKeep(app.RSTK);renderR();rCoach()}}break;
    case'rt':rtTap(v);break;
    case'rview':setRView(v);break;
    case'rclr':if(!rlShut()){app.RB={};app.RSTK=[];app.RCALL={};renderR();rCoach()}break;
    case'rspin':spinR();break;
    case'rclose':$('rmsg').hidden=true;break;
    case'qa':qAnswer(v,b);break;
    case'det':SET.detail=v;saveSet();syncUI();break;
    case'coachoff':xclose();lvlSet('score');evToast('Coach off. Switch back on the strategy card');break;
    case'lvl':lvlSet(v);break;
    case'qnx':if(inG(UNIT)&&UNIT.n>=10){unitEnd();newQ();break}if(setFull()){setPop('rl');break}newQ();if(WARM&&WARM.i>=13)warmDone();break;
    case'warm':warmAsk(true);break;
    case'path':pathSheet();break;
    case'shop':shOpen();break;
    case'shopx':shShut();break;
    case'shtab':app.SHF=v;app.SHX={};shAll();$('shbody').scrollTop=0;break;
    case'shsee':xclose();shOpen(v);break;
    case'fmshop':xclose();shOpen('fm.'+v);break;
    case'shpick':shPick(v);break;
    case'shuse':shUse();break;
    case'shbuy':shBuy();break;
    case'shundo':shUndo();break;
    case'shearn':shShut();NAV.v='prac';show();break;
    case'dwspin':dwSpin(b);break;
    case'dwre':if(fxHold())break;if(app.WALLET<5){noMoney();break}app.WALLET-=5;saveW();var dr=$('dwres');dr.outerHTML='<div class="row2" style="margin-top:12px"><button class="btn" data-k="dwskip" disabled>Skip</button><button class="btn pri" data-k="dwspin" id="dwsb">Spin</button></div>';dwSpin($('dwsb'));break;
    case'srep':streakRepair();break;
    case'wbgo':DAY.dbl=Date.now()+10*60000;saveDay();xclose();dayUI();evToast('2× coins for 10 minutes. Go!');NAV.v='prac';show();break;
    case'slpull':if(SLM&&SLM.on){if(FXSK)FXSK()}else{slPull()}break;
    case'slre':if(fxHold())break;if(app.WALLET<5){noMoney();break}app.WALLET-=5;saveW();SLM.v=evPrac('slot',0);SLM.on=0;slPull();break;
    case'dwcol':if(fxHold())break;DAY.dw=today();app.DWQ=false;saveDay();reward(+v,'Daily spin',b);xclose();break;
    case'dwskip':DAY.dw=today();app.DWQ=false;saveDay();xclose();break;
    case'rain':if(RAIN)RAIN.add(b);break;
    case'srgo':if(DAY.last<today()-1){DAY.streak=0;saveDay();dayUI()}xclose();break;
    case'riskgo':b.remove();if(DAY.wu<today()&&!WARM&&$('xmod').hidden){warmStart()}else{NAV.v='prac';show()}break;
    case'hsec':app.HSEC=v;histRender();$('histbody').scrollTop=0;break;
    case'hwk':hwkTo((HWT===null?HW:HWT)+ +v);break;
    case'hgo':histGo(+v);break;
    case'hday':histDay(+v);break;
    case'hses':app.HO=app.HO===+v?null:+v;histRender();break;
    case'hrnd':histRound(+v);break;
    case'hrx':$('hround').hidden=true;break;
    case'pcs':app.PCS=v;app.PCP=null;pcDraw(true);break;case'pcp':app.PCP=+v;pcDraw();break;case'pin':pinSet(v);break;case'pinsee':{const pn=pinGet(v);if(pn){app.PCS=pn[2];app.PCP=pn[3];pcDraw(true)}break}
    case'stormgo':stormStart(v);break;
    case'sudgo':sudStart(v);break;
    case'lockset':xclose();begin('bj','lock',+v);break;
    case'prgo':if(v==='storm'||v==='sudden'){chalPop(v)}else if(v==='lock'){lockPick()}else{begin(NAV.g,v)}break;
    case'prstop':runStop();break;
    case'bank':bankCoins(b);break;
    case'setdone':xclose();SETS[v]=null;saveSets();fbOn('fbw',false);fbOn('qfbw',false);dayUI();break;
    case'setagain':xclose();begin(v,SETS[v].m,SETS[v].u);break;
    case'ustart':var up=pathOf(NAV.g).P;if(up.done.indexOf(+v)>=0||+v<=up.u)unitCard(NAV.g,+v);break;
    case'ubegin':var ub=v.split('|');unitBegin(ub[0],+ub[1]);break;
    case'plcgo':plcStart();break;
    case'warmgo':warmStart();break;
    case'xclose':xclose();break;
    case'welgo':welStep(+v);break;
    case'welaid':welAid();break;
    case'welskip':if(WEL===2){welStep(+$('wdim').dataset.i,true);app.WASK=Date.now()}else{welEnd(true)}break;case'welquit':if(Date.now()-app.WASK>500){welEnd(true)}break;/* a double tap on Skip never leaves */case'welstay':welStep(+$('wdim').dataset.i);break;
    case'welend':welEnd();break;
    case'introskip':ls('ct_pnask',1);if(v==='new'){warmStart();break}xclose();setTimeout(bootRest,250);break;
    case'introon':ls('ct_pnask',1);pushOn();if(v==='new'){warmStart()}else{xclose();setTimeout(bootRest,250)}break;
    case'gflip':if(b.classList.contains('gflp'))break;b.classList.add('gflp');haptic('tap');setTimeout(function(){b.innerHTML='<b>'+dwLbl(+v)+'</b>';b.setAttribute('aria-label','Gold chip: '+dwLbl(+v)+', tap to cash in');b.dataset.k='mscol';if($('gnote')){$('gnote').textContent='Tap again to cash in'}},wspd(250));break;
    case'mscol':if(fxHold())break;if(MSLAB==='Streak bonus'&&app.MSS){DAY.ms[app.MSS]=1;app.MSS=0;saveDay()}reward(+v,MSLAB,b);xclose();if(MSLAB!=='Streak bonus'&&+v>=25){GS.lucky=1;saveGS()}break;
    case'mwspin':wheelSpin(b);break;
    case'fxskip':if(FXSK)FXSK();break;
    case'scrgo':app.FXT=Date.now();scratchOpen();break;
    case'envopen':if(!b.classList.contains('open')){b.classList.add('open');haptic('good');setTimeout(function(){$('envtip').hidden=true;$('msok').hidden=false},700)}break;
    case'pkon':pushOn();break;case'pkoff':pushOff().then(renderSet);break;
    case'dgoal':DAY.goal=+v;saveDay();renderSet();dayUI();if(DAY.cd===today()&&DAY.cnt>=DAY.goal)creditDay('goal');break;
  }
});
}
