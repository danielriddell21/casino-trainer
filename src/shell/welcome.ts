/* The invitation and the hands-on tour. */
import { $, SET, XQ, haptic, ls, walFmt, xmod } from '../shared/core.ts';
import { CP, CSC, ICO, NAV, PSC, cardsShut, chipCol, pgGo, show } from './nav.ts';
import { app } from '../shared/state.svelte.ts';
import { fm } from '../shared/floor-managers.ts';
import { HW, HWT, hDemo, histOpen } from '../history/history.ts';
import { LZ } from '../roulette/roulette.ts';
import { shOpen, shShut } from '../shop/shop.ts';
import { PBACK, SFLIP } from './settings.ts';
import { pushOK, warmAsk, warmStart } from './daily.ts';
import { bootRest } from './start.ts';

/* welcome: shown once (ct_v2) to everyone opening v2, and to new players in place of an intro. The invitation, then a tour on the real controls. WEL: 0 off, 1 invitation, 2 tour */
export var WEL=0;
var WELN=false;
var WT=[];

export function welShow(){WEL=1;WELN=!ls('ct_intro');var c=function(k,i){return'<div class="ichip" style="background:'+chipCol(i)+'">'+ICO[k]+'</div>'},sc='<div class="iwht"><span>'+'HHSDHSSDHDSSHHD'.replace(/./g,'<i class="k$&"></i>')+'</span></div>',pc='<div class="iblk">'+walFmt(app.WALLET)+'</div>',
  R=WELN?[[c('bj',0),'Play','Full tables, practice chips only'],[c('prac',1),'Practice','Right answers earn chips'],[sc,'Strategy card','The right move for any hand'],[pc,'Player card','Your streak, badges and shop'],[c('hist',2),'History','Every round you play']]:
  [[c('bj',0),'Drag the chip','It moves you between pages'],[sc,'Strategy card','Pull it down for the right move'],[pc,'Player card','Pull it down for the shop'],[c('prac',1),'A new Practice page','Every drill is one tap away'],[c('hist',2),'Play history','Every round, kept for 30 days']];
  xmod('<div class="stage"><div class="sign"><small>'+(WELN?'Welcome to':'Grand reopening')+'</small>Casino Trainer'+(WELN?'':' v2')+'</div>'+fm('proud',128)+'</div><div class="wab">'+R.map(function(x){return'<div class="wr"><span>'+x[0]+'</span><div><b>'+x[1]+'</b><small>'+x[2]+'</small></div></div>'}).join('')+'<div class="row2"><button class="btn" data-k="welskip">Skip</button><button class="btn pri" data-k="welgo" data-v="0">Show me</button></div></div>');$('xmod').classList.add('inv')}
var WAID=8000;
var WST=[{el:function(){return document.querySelector('.nav>div')},at:function(){return $('cchip')},to:'translateX(105px)',h:'Drag the chip',p:'Slide it across to Practice.',aid:function(){pgGo(1)}},
  {el:function(){return document.querySelector('.ishub .phero')},h:'The new Practice page',n:'This is Practice',p:function(){return'Not sure where to start? '+document.querySelector('.ishub .phero b').textContent+' is picked for you.'}},
  {el:function(){return document.querySelector('.ishub .drl')},h:'Or pick a drill',p:'Each one is a set of 10. Right answers earn chips for your pot.'},
  {pg:'prac',go:'hist',el:function(){return document.querySelector('.nav>div')},at:function(){return $('cchip')},to:'translateX(105px)',h:'Drag it once more',p:'Slide it across to History.',aid:function(){pgGo(2)}},
  {pg:'hist',el:function(){return innerHeight<350?$('hwkh'):document.querySelector('#histbody .hscard')},at:function(){return document.querySelector('#hwkh button')},to:'scale(.7)',h:'Go back a week',p:'These are examples. Yours are saved from today. Tap ‹ or swipe right.',end:function(){return HW<0&&HWT===null&&Math.abs($('hwks').scrollLeft-(HW+3)*$('hwks').clientWidth)<2}},
  {pg:'hist',el:function(){return document.querySelector('#hlist .hss')},to:'scale(.7)',h:'Tap a day',p:function(){return'It opens to show every '+hWord()+'.'},end:function(){return app.HO!==null}},
  {pg:'hist',el:function(){var m=document.querySelector('#hlist .hsr em');return m?m.closest('.hsr'):document.querySelector('#hlist .hsr')},to:'scale(.7)',h:function(){return'Now tap a '+hWord()},p:function(){return NAV.g==='bj'?'See the cards and your moves.':'See your bets and where it landed.'},big:function(){return!$('hround').hidden}},
  {pg:'hist',el:function(){return $('hsec')},at:function(){return $('hsec').firstElementChild},to:function(){return LZ.matches?'translateY(52px)':'translateX(120px)'},h:'Slide to Over time',p:function(){return'Drag it '+(LZ.matches?'down':'across')+', or tap it.'},aid:function(){$('hsec').lastElementChild.click()},end:function(){return app.HSEC==='time'}},
  {pg:'hist',el:function(){return document.querySelector(innerHeight<350?'.hsc h4':'.hsc section')},h:'Money won or lost',p:'One bar a day. Green is a day up, red is a day down.'},
  {pg:'hist',el:function(){return document.querySelector('.hsc section+section'+(innerHeight<350?' h4':''))},h:function(){return NAV.g==='bj'?'Right moves':'House edge a spin'},p:function(){return NAV.g==='bj'?'How often you made the best move each day. Higher is better.':'What a spin cost you on average each day. Lower is better.'}},
  {pg:'hist',el:function(){return $('scard')},to:'translateY(110px)',h:'Pull down the strategy card',p:'It shows the right move for any hand.',c:function(){return CSC}},
  {pg:'hist',el:function(){return $('wal')},to:'translateY(110px)',h:'Pull down your player card',p:'Your streak and badges are here. Settings are on the back.',flip:1,c:function(){return PSC},aid:function(){PSC.open()}},
  {pg:'hist',el:function(){return $('psshop')},to:'scale(.7)',h:'Now tap Shop',p:'Your pot buys new looks for the table.',aid:function(){shOpen()},end:function(){return!$('shop').hidden},back:function(){return $('shop').hidden&&PSC.y>=1}},
  {pg:'hist',el:function(){if(!WSH||!WSH.isConnected){WSH=$('shbody').querySelector('.shi:not(.on):not([data-v^="cel."]):not([data-v^="fm."])')}return WSH},to:'scale(.7)',side:1,h:'Tap something you like',p:'You can try on anything, even before you own it.',end:function(){return WSH&&WSH.classList.contains('on')}},
  {pg:'hist',el:function(){return $('shwin')},h:'See it on your table',p:'Only looking. Nothing changes until you buy it or use it.'},
  {pg:'hist',el:function(){return $('shbody').querySelector('.shi.lk')},h:'Locked ones are earned',p:function(){var t=$('shbody').querySelector('.shi.lk');return t.querySelector('b').textContent+' needs: '+t.querySelector('small').textContent+'.'}}];
var WSH=null;

export function welAid(){var D=$('wdim'),i=+D.dataset.i,b=document.querySelector('#wsay .go');b.remove();if(WST[i].aid){WST[i].aid()}setTimeout(function(){if(D.isConnected){welStep(i+1)}},WST[i].aid?900:0)}
function hWord(){return NAV.g==='bj'?'hand':'spin'}
function welTxt(t){return typeof t==='function'?t():t}
function welClear(){WT.forEach(function(x){x.remove()});WT=[]}
function welAdd(h){document.body.insertAdjacentHTML('beforeend',h);var e=document.body.lastElementChild;WT.push(e);return e}
/* ask: Skip was tapped, so it checks first. Skip sits on the left, away from where Next was a moment ago */
export function welStep(i,ask?){welClear();$('xmod').hidden=true;WEL=2;app.HX=app.HX||hDemo();var pg=!i||!WST[i]?'play':WST[i].pg;if(pg&&NAV.v!==pg){NAV.v=pg;show()}
  if(i>=WST.length){shShut();xmod('<div class="xh">'+(WELN?"That's the tour":"You've got it")+'</div><p>'+(WELN?'Now a quick warm-up: 10 hands and 3 payouts.':'Your table is ready.')+'</p><button class="btn pri" data-k="welend" style="width:100%">'+(WELN?'Start warm-up':"Let's play")+'</button>');return}
  var s=WST[i],el=s.el(),k=s.c&&s.c(),was=false,fl=SET.swipe==='off',RK='';if(el&&s.pg==='hist'&&!k){el.scrollIntoView({block:'nearest'})}if(!el||!el.offsetWidth){welStep(i+1);return}
  var D=welAdd('<div id="wdim"></div>'),B=s.to?null:welAdd('<div id="wblk"></div>'),R=welAdd('<div id="wring"></div>'),H=s.to?welAdd('<div id="wgho" style="--to:'+welTxt(s.to)+'"></div>'):null,P=k||s.big?welAdd('<div id="wback"'+(k?'':' class="up"')+' hidden>'+(k?'Now push it back up':'Now close it')+'</div>'):null,
    S=welAdd('<div id="wsay" role="status"><div class="fmsay">'+fm('happy',76)+'<div class="fmb"><b>'+(ask?'Leave the tour?':welTxt(WELN&&s.n||s.h))+'</b><p>'+(ask?'It only shows once.':welTxt(s.p))+'</p><div class="wft">'+(ask?'<button data-k="welquit">Leave</button><button class="go" data-k="welstay">Keep going</button>':'<button data-k="welskip">Skip tour</button><small>'+(i+1)+' of '+WST.length+'</small>'+(s.to?'':'<button class="go" data-k="welgo" data-v="'+(i+1)+'">Next</button>'))+'</div></div></div></div>');
  function put(){el=s.el();if(!el){return}var r=el.getBoundingClientRect(),hb=$('hlist')&&$('hlist').contains(el)?$('histbody').getBoundingClientRect().bottom:innerHeight,q=(s.at?s.at():el).getBoundingClientRect(),K=[r.left,r.top,r.right,r.bottom,q.left,q.top,hb].join();if(K===RK){return}RK=K;var x=Math.max(2,r.left-5),y=Math.max(2,r.top-5),X=Math.min(innerWidth-2,r.right+5),Y=Math.min(innerHeight-2,hb,r.bottom+5);D.dataset.i=i;
  D.style.clipPath='polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,'+[[x,y],[X,y],[X,Y],[x,Y],[x,y]].map(function(a){return a[0]+'px '+a[1]+'px'}).join()+')';
  R.style.cssText='left:'+x+'px;top:'+y+'px;width:'+(X-x)+'px;height:'+(Y-y)+'px';
  if(H){H.style.left=(q.left+q.width/2-19)+'px';H.style.top=(q.top+q.height/2-(k?8:19))+'px'}
  var z=+getComputedStyle(S).zoom||1;var G=innerWidth-X;if((B||s.side)&&innerWidth>innerHeight&&(x>200||G>200)){S.style.left=((x>200?x/2:X+G/2)/z)+'px';S.style.width='min(350px,'+(((x>200?x:G)-16)/z)+'px)';S.style.top='50%';S.style.transform='translate(-50%,-50%)'}else if(y>S.offsetHeight*z+26){S.style.top='auto';S.style.bottom=((innerHeight-y+18)/z)+'px'}else{S.style.bottom='auto';S.style.top=(Math.min(Y+(k&&innerHeight>=500?90:18),innerHeight-S.offsetHeight*z-8)/z)+'px'}}
  put();if(s.to&&!ask){setTimeout(function(){if(D.isConnected&&!S.querySelector('.go')){S.querySelector('.wft').insertAdjacentHTML('beforeend','<button class="go" data-k="welaid">Next</button>')}},WAID)}/* stuck? Next turns up and does it for you */
  if(!B){(function t(){if(!D.isConnected){return}put();var g=s.go?2:1,mv=k?k.y<.98:s.big?s.big():s.end?false:CP>g-.98,end;
    if(k){[D,R,S,H].forEach(function(e){e.style.visibility=mv?'hidden':''});if(k.y<.02){was=true}P.hidden=!was||k.y>.5;if(s.flip){if(PBACK){fl=true}var pt=PBACK?'Now swipe it back':'Swipe it sideways';if(P.textContent!==pt){P.textContent=pt}end=was&&fl&&!PBACK&&!SFLIP&&k.y<.02}else{end=was&&k.y>=1}}else if(s.big){[D,R,S,H].forEach(function(e){e.style.visibility=mv?'hidden':''});if(mv){was=true}P.hidden=!mv;end=was&&!mv}else if(s.end){if(s.back&&s.back()){welStep(i-1);return}end=s.end()}else{H.style.visibility=mv?'hidden':'';end=NAV.v===(s.go||'prac')&&CP===g}
    if(end){haptic('good');setTimeout(function(){if(D.isConnected){welStep(i+1)}},k?120:400);return}requestAnimationFrame(t)})()}}
export function welEnd(skip?){welClear();cardsShut();shShut();WEL=0;app.HX=null;app.HSEC='rounds';if(NAV.v==='hist'){histOpen()}$('xmod').hidden=true;ls('ct_v2',1);ls('ct_intro',1);
  if(WELN&&!skip){if(pnAsk()){introShow('new')}else{warmStart()}return}
  setTimeout(function(){if(WELN){warmAsk()}else if(pnAsk()){introShow('solo')}else{bootRest()}if($('xmod').hidden&&XQ.length){XQ.shift()()}},250)}
export function pnAsk(){return pushOK()&&!ls('ct_pnask')&&Notification.permission==='default'}
/* asks once about notifications: v is 'new' straight after the welcome, 'solo' on a later open */
export function introShow(v){xmod('<div class="intro"><div class="ib">'+fm('happy',84)+'</div><div class="xh">Stay in the game</div><p>The floor manager will give you a nudge when your streak is on the line.</p><div class="row2"><button class="btn" data-k="introskip" data-v="'+v+'">Skip</button><button class="btn pri" data-k="introon" data-v="'+v+'">Continue</button></div></div>')}

/* what this area listens for, once the page is there */
export function init() {
/* a finger that starts in the gap keeps going over the dimmed part */
addEventListener('pointerdown',function(e){if(WEL===2&&$('wdim')&&!e.target.closest('#wdim')){$('wdim').classList.add('off')}},true);
['pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(){if($('wdim')){$('wdim').classList.remove('off')}},true)});
document.addEventListener('click',function(e){if(WEL===2&&e.target.closest('.hcard [data-k]')&&!e.target.closest('[data-k=open],[data-k=setback]')&&!(e.target.closest('#psshop')&&!$('wback'))){e.stopImmediatePropagation();e.preventDefault()}},true);
/* on the tour the cards only open, close and turn over, and Shop waits for its step */
addEventListener('resize',function(){setTimeout(function(){if(WEL===2&&$('wdim')){welStep(+$('wdim').dataset.i)}},150)});
}
