/* What tells a swipe from a tap, and the two cards that are pulled down. */
import { app } from './state.svelte.ts';
import { $, SET, fire, haptic, setSel } from './core.ts';
import { CARDS, NAV, PGT, PSC, gameGo, pageSwipe, pgEl, segDraw } from '../shell/nav.ts';
import { csRender } from '../shell/strategy-card.ts';
import { PBACK, SFLIP, renderSet, setFlip } from '../shell/settings.ts';
import { WEL } from '../shell/welcome.ts';
import { pcDraw } from '../shell/player-card.ts';
import { botN } from '../blackjack/blackjack.ts';


export var RBETS=[['straight','Straight',1,35,'1 number'],['split','Split',2,17,'2 next to each other'],['street','Street',3,11,'Row of 3'],['corner','Corner',4,8,'Block of 4'],['line','Six line',6,5,'2 rows'],['dozen','Dozen',12,2,'1-12, 13-24, 25-36'],['column','Column',12,2,'A column of 12'],['red','Red/Black',18,1,'Even money'],['odd','Odd/Even',18,1,'Even money'],['high','High/Low',18,1,'1-18 or 19-36'],['nb','Neighbours',5,35,'5 chips: a number + 2 each side'],['voisins','Voisins',17,0,'9 chips around zero'],['tiers','Tiers',12,0,'6 chips opposite zero'],['orph','Orphelins',8,0,'5 chips, the rest'],['jeu','Jeu zéro',7,0,'4 chips: 0/3, 12/15, 32/35, 26']];

export function noA(){return SET.anim==='off'}

function swLock(o,dx,dy){if(o.axis==='y'){return Math.abs(dy)>Math.abs(dx)*1.3&&(!o.down||dy>0)}return Math.abs(dx)>Math.abs(dy)*1.3}
export function addSwipe(el,o){if(!el)return;var sx,sy,act=false,lock=null,pid,SL=o.slop||12;
  el.addEventListener('pointerdown',function(e){if(SET.swipe==='off'){return;}if(e.pointerType==='mouse'&&e.button){return;}if(o.ok&&!o.ok(e)){return;}sx=e.clientX;sy=e.clientY;act=true;lock=null;pid=e.pointerId});
  function swMove(e){var dx=e.clientX-sx,dy=e.clientY-sy;
    if(!lock){if(Math.abs(dx)<SL&&Math.abs(dy)<SL){return}lock=swLock(o,dx,dy)?'me':'no';if(lock==='me'&&o.start){o.start(e)}}
    if(lock==='me'&&o.move){o.move(o.axis==='y'?dy:dx,e)}}
  el.addEventListener('pointermove',function(e){if(!act||e.pointerId!==pid){return}if(app.RINGON){act=false;return}swMove(e)});
  function fin(e,cancel){if(!act||e.pointerId!==pid)return;act=false;if(lock==='me'){var d=o.axis==='y'?e.clientY-sy:e.clientX-sx;app.SWIPED=Date.now();if(cancel){o.end&&o.end(0,e)}else o.end&&o.end(d,e)}}
  el.addEventListener('pointerup',function(e){fin(e,false)});el.addEventListener('pointercancel',function(e){fin(e,true)});
}
export function curPanel(){return document.querySelector('section.panel:not([hidden])')}
// follow the finger; rubber-band when there is nowhere to go
export function follow(el,d,can,blur?){if(!el)return;fire('dragged',el,d,can);if(noA())return;var x=can?d:d*.25;el.style.transition='none';el.style.transform='translateX('+x+'px)';if(blur){el.style.filter='blur('+Math.min(4,Math.abs(d)/30)+'px)';el.style.opacity=Math.max(.5,1-Math.abs(d)/400)}}
export function snapBack(el){if(!el)return;fire('letGo',el);if(noA()){el.style.transform='';el.style.filter='';el.style.opacity='';return}el.style.transition='transform .25s cubic-bezier(.2,.8,.3,1),filter .2s,opacity .2s';el.style.transform='';el.style.filter='';el.style.opacity='';setTimeout(function(){el.style.transition=''},260)}
export function swapAnim(get,dir,cb){var a=get();if(!a||SET.anim==='off'){cb();if(a){a.style.transform='';a.style.filter='';a.style.opacity=''}return}
  fire('leaving',a,dir);var sp=SET.anim==='fast'?.6:1,w=Math.min(innerWidth,600);
  a.style.transition='transform '+(.16*sp)+'s ease-in,opacity '+(.16*sp)+'s';a.style.transform='translateX('+(dir*-w*.6)+'px)';a.style.opacity='0';
  setTimeout(function(){a.style.transition='';a.style.transform='';a.style.opacity='';a.style.filter='';cb();fire('arrived',dir);var b=get();if(!b)return;
    b.style.transition='none';b.style.transform='translateX('+(dir*w*.45)+'px)';b.style.opacity='0';b.getBoundingClientRect();
    b.style.transition='transform '+(.26*sp)+'s cubic-bezier(.2,.8,.3,1),opacity '+(.2*sp)+'s';b.style.transform='';b.style.opacity='';
    setTimeout(function(){b.style.transition=''},300*sp)},160*sp)}
function tabSwipe(el,target,list,get,set,ok){addSwipe(el,{axis:'x',ok:ok,
  move:function(d){var a=list(),j=a.indexOf(get())+(d<0?1:-1);follow(target(),d,j>=0&&j<a.length)},
  end:function(d){var a=list(),j=a.indexOf(get())+(d<0?1:-1);if(Math.abs(d)<60||j<0||j>=a.length){snapBack(target());return}swapAnim(target,d<0?1:-1,function(){set(a[j])});haptic('tap')}})}
export function initSwipes(){
  ['section.panel','#hist','.tdrop'].forEach(function(q){document.querySelectorAll(q).forEach(pageSwipe)});
  addSwipe(document.querySelector('.top'),{axis:'x',ok:function(e){return!app.RSPIN&&PGT<0&&!e.target.closest('#wal,#scard,#hold')},
    move:function(d){var bj=NAV.g==='bj',can=bj?d>0:d<0,p=d/(document.querySelector('.seg').offsetWidth/2);segDraw(bj?Math.max(-.04,Math.min(1,p)):Math.min(1.04,Math.max(0,1+p)),true);follow(pgEl(),-d*.6,can)},
    end:function(d){var to=d>45&&NAV.g==='bj'?'rl':d<-45&&NAV.g==='rl'?'bj':null;segDraw((to||NAV.g)==='rl'?1:0);if(!to){snapBack(pgEl());return}haptic('tap');swapAnim(pgEl,to==='rl'?1:-1,function(){gameGo(to)})}});
  var csPg=function(){return $(NAV.g==='bj'?'chart':app.RCSEC==='pay'?'rpay':'rplan')};
  tabSwipe($('csheet'),csPg,function(){return NAV.g==='bj'?['H','S','P']:['pay','plan']},function(){return NAV.g==='bj'?app.CHSEC:app.RCSEC},function(v){if(NAV.g==='bj'){app.CHSEC=v;app.CHCOL=0}else{app.RCSEC=v}app.CSEL=null;csRender(false)},function(e){return!e.target.closest('.cs')});
  ['seatpop','hround'].forEach(function(id){var sh=document.querySelector('#'+id+' .sh'),bg=$(id);addSwipe(sh,{axis:'y',down:true,ok:function(e){return e.target.closest('.shh,.sgrab')||(sh.scrollTop<=0&&!e.target.closest('.kb,.pls,button'))},
    move:function(d){if(d>0&&!noA()){sh.style.transition='none';sh.style.transform='translateY('+d+'px)';bg.style.background='rgba(0,0,0,'+Math.max(.1,.55-d/600)+')'}},end:function(d){sh.style.transition='transform .22s cubic-bezier(.2,.8,.3,1)';if(d>90){sh.style.transform='translateY(110%)';setTimeout(function(){bg.hidden=true;sh.style.transform='';sh.style.transition='';bg.style.background=''},220)}else{sh.style.transform='';bg.style.background='';setTimeout(function(){sh.style.transition=''},220)}}})});
  [['fbw','drnx'],['qfbw','qnx']].forEach(function(p){var w=$(p[0]);addSwipe(w,{axis:'x',move:function(d){if(noA())return;w.style.transition='none';w.style.transform='translate(calc(-50% + '+(d<0?d:d*.25)+'px),0) rotate('+(d/40)+'deg)';w.style.opacity=String(Math.max(.4,1-Math.abs(d)/350))},
    end:function(d){if(d<-70&&!$(p[1]).hidden){w.style.transition='transform .18s ease-in,opacity .18s';w.style.transform='translate(calc(-50% - '+innerWidth+'px),0) rotate(-8deg)';w.style.opacity='0';setTimeout(function(){w.style.transition='';w.style.transform='';w.style.opacity='';app.SWIPED=0;$(p[1]).click();app.SWIPED=Date.now()},180)}
      else{w.style.transition='transform .25s cubic-bezier(.2,.8,.3,1),opacity .2s';w.style.transform='';w.style.opacity='';setTimeout(function(){w.style.transition=''},260)}}})});
  /* the player card: sideways turns it over; with the streak, badges or trophies open, right goes back to its front */
  addSwipe($('psheet'),{axis:'x',ok:function(e){return!SFLIP&&PSC.y<.01&&(WEL!==2||$('wback'))&&e.clientX>22&&e.clientX<innerWidth-22&&!e.target.closest('input,textarea')&&!(PBACK&&e.target.closest('.pls')&&e.target.closest('.pls').querySelector('[data-v^="s_nb|"]'))},
    start:function(){app.PSWP=true},
    move:function(d){if(!PBACK&&app.PCS){follow($('pfront').firstElementChild,d,d>0)}else if(!noA()&&!matchMedia('(prefers-reduced-motion:reduce)').matches){var s=$('psheet');s.style.transformOrigin='50% 50%';s.style.rotate='y '+Math.max(-50,Math.min(50,d/5))+'deg'}},
    end:function(d){app.PSWP=false;var s=$('psheet'),a=s.style.rotate;
      if(!PBACK&&app.PCS){if(d<60){snapBack($('pfront').firstElementChild)}else{haptic('tap');swapAnim(function(){return $('pfront').firstElementChild},-1,function(){app.PCS='';app.PCP=null;pcDraw()})}return}
      if(Math.abs(d)>=60){haptic('tap');setFlip(!PBACK,d<0?-1:1);return}
      s.style.rotate='';if(a){s.animate([{rotate:a},{rotate:'y 0deg'}],{duration:200,easing:'ease-out'}).onfinish=function(){if(!SFLIP&&!app.PSWP){s.style.transformOrigin=''}}}}});
  var nbBase=0,nbTo=0;addSwipe($('profbody'),{axis:'x',ok:function(e){var p=e.target.closest('.pls');return p&&p.querySelector('[data-v^="s_nb|"]')},
    start:function(){nbBase=nbTo=botN()},
    move:function(d){var n=Math.max(0,Math.min(4,nbBase+Math.round(d/38)));if(n!==nbTo){nbTo=n;haptic('tick')}document.querySelectorAll('#profbody [data-v^="s_nb|"]').forEach(function(b){b.classList.toggle('on',b.dataset.v==='s_nb|'+n)})},
    end:function(){if(nbTo!==botN()){setSel('s_nb',String(nbTo))}else renderSet()}});
}

/* what this area listens for, once the page is there */
export function init() {
document.addEventListener('click',function(e){if(Date.now()-app.SWIPED<150){e.stopImmediatePropagation();e.preventDefault()}},true);
/* a card opens as the finger lifts, so on a slow phone the click of that same tap can land on the card that is now there: only a click that began where it ends counts */
(function(){var on=null;document.addEventListener('pointerdown',function(e){on=e.target},true);
  document.addEventListener('click',function(e){if(e.detail&&on&&CARDS.some(function(c){return Date.now()-c.at<1500})&&!on.contains(e.target)&&!e.target.contains(on)){e.stopImmediatePropagation();e.preventDefault()}},true)})();
}
