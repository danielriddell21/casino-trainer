/* What tells a swipe from a tap, and how a page follows the finger, springs back or makes way for the next. */
import { app } from './state.svelte.ts';
import { $, SET, fire, haptic, setSel } from './core.ts';
import { parts } from './parts.ts';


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
