/* The sliding switches: the two along the bottom of the strategy card, Rounds / Over time in History, and the one over the career map. */
import { SET, haptic } from './core.ts';
import { app } from './state.svelte.ts';

export function csAt(c){if(c.at){return c.at()}var b=[...c.children],v={lvl:SET.level,det:SET.detail||'why',hsec:app.HSEC}[b[0].dataset.k];return Math.max(0,b.findIndex(function(x){return x.dataset.v===v}))}
export function csDraw(c,p,drag?){c.style.setProperty('--sp',p);c.classList.toggle('drag',!!drag);[].forEach.call(c.children,function(b,i){var on=i===Math.round(p);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
/* drag a switch: the two along the bottom of the card, and Rounds / Over time, which stands up in landscape. Always on, like the chip bar */
export function csSlide(c){var gone=new AbortController(),m=null,n=c.children.length-1;c.addEventListener('pointerdown',function(e){if(e.button||e.isPrimary===false){return}var v=getComputedStyle(c).flexDirection==='column';m={id:e.pointerId,v:v,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,a:csAt(c),p:csAt(c),mv:false}});
  addEventListener('pointermove',function(e){if(!m||e.pointerId!==m.id){return}m.lx=e.clientX;m.ly=e.clientY;var dx=m.v?e.clientY-m.y:e.clientX-m.x,dy=m.v?e.clientX-m.x:e.clientY-m.y,o=Math.round(m.p);if(!m.mv){if(Math.abs(dx)<8||Math.abs(dy)>Math.abs(dx)){return}m.mv=true}
    m.p=Math.max(-.04,Math.min(n+.04,m.a+dx/((m.v?c.offsetHeight:c.offsetWidth)/(n+1))));csDraw(c,m.p,true);if(Math.round(m.p)!==o){haptic('tick')}},{capture:true,signal:gone.signal});
  /* letting go anywhere counts, and so does the phone taking the touch away: it settles where the finger got to */
  function up(e){if(!m||e.pointerId!==m.id){return}var q=m,ok=e.type==='pointerup';m=null;var dx=(ok?e.clientX:q.lx)-q.x,dy=(ok?e.clientY:q.ly)-q.y,x=dx;if(q.v){dx=dy;dy=x}if(!q.mv&&(Math.abs(dx)<=(q.v?18:30)||Math.abs(dy)>Math.abs(dx))){return}var j=Math.max(0,Math.min(n,Math.round(q.p)));if(j===q.a&&Math.abs(dx)>(q.v?18:30)){j=Math.max(0,Math.min(n,j+(dx>0?1:-1)))}/* a short swipe moves one */
    if(j!==Math.round(q.p)){haptic('tick')}csDraw(c,j);if(j!==q.a){app.SWIPED=0;c.children[j].click()}app.SWIPED=Date.now()}
  addEventListener('pointerup',up,{capture:true,signal:gone.signal});addEventListener('pointercancel',up,{capture:true,signal:gone.signal});return function(){gone.abort()}}
