/* History: rounds, weeks and the charts. */
import { $, NAME, SET, gbp, haptic, ls, upName } from '../shared/core.ts';
import { app } from '../shared/state.svelte.ts';
import { today } from '../practice/practice.ts';
import { G, cH, netCls } from '../blackjack/blackjack.ts';
import { NAV, csAt, csDraw } from '../shell/nav.ts';
import { bName, colName, ncls } from '../roulette/roulette.ts';
import { info, retFor } from '../../rules.js';
import { DAY } from '../shell/daily.ts';
import { noA } from '../shared/swipes.ts';

/* play history: every hand and spin in Play for 30 days (HMAX at most), newest first, in ct_hist. Practice and career mode are not saved.
   Hand: ['b',seconds,net,[[cards,bet,result,doubled]],dealer cards,[[move,your hand,dealer up,best move or 0,cost]],side and behind results]. Hands saved long ago may have an eighth item, what insurance won or lost
   Spin: ['r',seconds,net,number,{bet:stake},half back on zero (1/0),edge cost] */
var HS=(ls('ct_hist')||[]).filter(function(r){return Array.isArray(r)&&r.length>6&&Number.isFinite(r[1])&&Number.isFinite(r[2])});
var HMAX=3000;
var HGAP=1800;
export var HW=0;
var HD=null;

/* H0: the day rounds started being saved (ct_h0). Before it only daily totals exist (ct_dh): right moves, Practice included, and roulette's edge cost. No rounds and no net, so those days show as unknown, never as zero */
var H0=ls('ct_h0');if(!H0){H0=today();ls('ct_h0',H0)}HS.forEach(function(r){H0=Math.min(H0,hDay(r[1]))});
function hOld(d){return!app.HX&&d<H0}
function hFrom(){return H0===today()?'today':hDm(H0)}
/* one day's right moves or edge cost as [sum, count]: from its rounds, or the old totals before H0 */
function hStat(x,bj){if(hOld(x.d)){if(!app.DH){app.DH=ls('ct_dh')||{}}var e=app.DH[x.d]||{};return bj?[+e.bc||0,+e.bn||0]:[+e.sx||0,+e.sp||0]}
  if(!bj){return[x.r.reduce(function(m,r){return m+(+r[6]||0)},0),x.r.length]}var m=[].concat.apply([],x.r.map(function(r){return r[5]}));return[m.filter(function(q){return!q[3]}).length,m.length]}
function hAvg(q,bj){return q[1]?(bj?100:1)*q[0]/q[1]:null}
/* HX: made-up rounds shown on the welcome tour instead of HS. Never saved or counted */
export function hDemo(){var n=Math.floor(Date.now()/1000),o=[];'0WLLWP 1LWLW 3WWLW 4LMLW 6WLWL 8WMWLW 9LLW 11WLWMW 13LWLL 15WWLWP 16MLWL 18WLWW 20LMW 22WMPWL 24LMWL 26MLWP 27WLL 29LWM'.split(' ').forEach(function(s,j){var d=Number.parseInt(s,10);s.replace(/\d/g,'').split('').forEach(function(c,i){
  var t=n-d*86400-300-j*1700%9e3-i*70,v=c==='W'?10:c==='P'?0:-10,m=c==='M';/* M is a mistake: 12 stood against a 2 */
  o.push(['b',t,v,[[m?'T♣2♦':!v?'9♥9♠':v>0?(i%2?'T♥9♠':'T♣8♦'):i%2?'T♠7♣':'9♦9♣',10,v>0?'Win':v?'Lose':'Push',0]],m?'2♥T♠8♣':v>0?(i%2?'6♣T♦9♥':'7♥T♠'):v?(i%2?'T♦9♥':'T♠9♥'):'7♠A♦',[m?['S','12',2,'H',.4]:['S',i%2&&v?v>0?'19':'17':'18',v>0?(i%2?6:7):v?10:7,0,0]],'',0],['r',t,v||-5,v>0?32:v?17:0,{red:10},0,.14])})});return o}
function hDay(t){var d=new Date(t*1000);return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/86400000)}
function hDate(n){return new Date(n*86400000)}
function hTime(t){return new Date(t*1000).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
function hFmt(n,o){return hDate(n).toLocaleDateString('en-GB',Object.assign({timeZone:'UTC'},o))}
function hName(n){var a=today()-n;if(a===0){return'Today'}return a===1?'Yesterday':hFmt(n,{weekday:'short',day:'numeric',month:'short'})}
function hEsc(x){return String(x).replace(/[<>&"]/g,'')}
export function hNet(x){if(!x){return'Even'}return(x>0?'+':'-')+gbp(Math.abs(x))}
function hB(x){return'<strong class="'+netCls(x)+'">'+hNet(x)+'</strong>'}
function hSum(a){return a.reduce(function(m,r){return m+r[2]},0)}
function hAdd(r){var lo=today()-29;HS.unshift(r);HS=HS.filter(function(x){return hDay(x[1])>=lo}).slice(0,HMAX);ls('ct_hist',HS)}
export function hCards(cs){return cs.map(function(c){return(c.r==='10'?'T':c.r)+c.s}).join('')}
export function hDeck(x){return(String(x).match(/[A2-9TJQK][♠♥♦♣]/g)||[]).map(function(c){return{r:c[0]==='T'?'10':c[0],s:c[1],shown:true}})}
export function histBj(y,dbj,net){
  hAdd(['b',Math.floor(Date.now()/1000),net,y.sit?[]:y.hands.map(function(h){return[hCards(h.cards),h.bet,h.res,h.dbl?1:0]}),hCards(G.dealer),
    G.log.filter(function(d){return d.a}).map(function(d){return[d.a,d.cards,d.up,d.ok?0:d.bst,Math.round(d.loss*100)/100]}),(G.sideMsg||'').replace(/<[^<>]*>/g,'')])}
export function histRl(n,net,ex){hAdd(['r',Math.floor(Date.now()/1000),net,n,Object.assign({},app.RB),SET.partage?1:0,Math.round(ex*100)/100])}
/* sessions: a new one starts after a 30-minute gap or at midnight. Each is {id,day,r:[rounds, newest first]}; id is the time of its first round */
function hSes(){var out=[],cur=null,last=0;(app.HX||HS).forEach(function(r){var d=hDay(r[1]);if(!cur||cur.day!==d||last-r[1]>HGAP){cur={day:d,r:[]};out.push(cur)}cur.r.push(r);cur.id=r[1];last=r[1]});return out}
function hPick(){var g=NAV.g==='bj'?'b':'r',lo=today()-29;return hSes().filter(function(s){return s.day>=lo}).map(function(s){return{id:s.id,day:s.day,r:s.r.filter(function(r){return r[0]===g})}}).filter(function(s){return s.r.length})}
function hCount(a){var h=a.filter(function(r){return r[0]==='b'}).length,s=a.length-h,o=[];if(h){o.push(h+' hand'+(h>1?'s':''))}if(s){o.push(s+' spin'+(s>1?'s':''))}return o.join(', ')||'No rounds'}
function hBad(r){return r[0]==='b'&&SET.level!=='clean'?r[5].filter(function(m){return m[3]}):[]}
function hBall(n,big?){return'<span class="hsn '+ncls(n)+(big?' big':'')+'">'+n+'</span>'}
function hTot(cs){var c=hDeck(cs),t=info(c).t;return c.length===2&&t===21?'blackjack':String(t)}
function hHead(r){
  if(r[0]==='r'){return r[3]===0?'0 green':r[3]+' '+colName(r[3])}
  var h=r[3];if(!h.length){return'Bet behind'}
  if(h.length>1){return'Split, won '+h.filter(function(x){return x[2]==='Win'}).length+' of '+h.length}
  return(({Win:'Won',Lose:'Lost'})[h[0][2]]||hEsc(h[0][2]))+(h[0][3]?', doubled':'')}
function hSub(r){
  if(r[0]==='r'){return Object.keys(r[4]).map(function(b){return gbp(+r[4][b])+' on '+hEsc(bName(b))}).join(', ')}
  var dl='dealer '+hTot(r[4]);if(!r[3].length){return'Sat out, '+dl}
  return r[3].map(function(h){return hTot(h[0])}).join(' and ')+' vs '+dl}
function hRow(r){var bad=hBad(r).length,ic=hBall(r[3]);if(r[0]==='b'){ic='<div class="cards">'+hDeck(r[3].length?r[3][0][0]:r[4]).slice(0,2).map(cH).join('')+'</div>'}
  return'<button class="hsr" data-k="hrnd" data-v="'+(app.HX||HS).indexOf(r)+'"><span>'+ic+'</span><span><b>'+hHead(r)+'</b>'+(bad?'<em>'+bad+' mistake'+(bad>1?'s':'')+'</em>':'')+'<small>'+hSub(r)+'</small></span><span>'+hB(r[2])+'<small>'+hTime(r[1])+'</small></span></button>'}
function hLine(a){var c=[0];for(var i=a.length-1;i>=0;i--){c.push(c[c.length-1]+a[i][2])}
  var hi=Math.max.apply(null,c),lo=Math.min.apply(null,c),y=function(v){return(4+(hi-v)/Math.max(1,hi-lo)*28).toFixed(1)};
  return'<svg width="76" height="36" viewBox="0 0 76 36" aria-hidden="true" fill="none"><path d="M0 '+y(0)+'H76" stroke="#5d7565" stroke-dasharray="2 3"/><path d="M'+c.map(function(v,k){return(2+k/(c.length-1)*72).toFixed(1)+' '+y(v)}).join('L')+'" stroke="var(--gold)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>'}
function hTiles(a){var n=a.map(function(r){return r[2]}),hi=Math.max.apply(null,n),lo=Math.min.apply(null,n),bj=a.some(function(r){return r[0]==='b'}),v,l='mistakes';
  if(!bj){l='house edge';v=gbp(Math.round(a.reduce(function(m,r){return m+(+r[6]||0)},0)*100)/100)}
  else if(SET.level==='clean'){v='-'}
  else{var bad=[].concat.apply([],a.map(hBad)),c=bad.reduce(function(m,x){return m+(+x[4]||0)},0);v=bad.length?bad.length+' ('+gbp(Math.round(c*100)/100)+')':'None'}
  return'<div class="hsk"><div><b class="'+netCls(hi)+'">'+hNet(hi)+'</b><small>best round</small></div><div><b class="'+netCls(lo)+'">'+hNet(lo)+'</b><small>worst round</small></div><div><b>'+v+'</b><small>'+l+'</small></div></div>'}
function hSesH(s){var op=app.HO===s.id;return'<section class="grp hss"><button class="hst" data-k="hses" data-v="'+s.id+'" aria-expanded="'+op+'"><span><b>'+hName(s.day)+'</b><small>'+hTime(s.r[s.r.length-1][1])+' to '+hTime(s.r[0][1])+'</small><small>'+hCount(s.r)+'</small></span>'+hLine(s.r)+hB(hSum(s.r))+'<i>›</i></button>'+(op?hTiles(s.r)+s.r.map(hRow).join(''):'')+'</section>'}
function hShort(v){var a=Math.abs(v);if(!v){return'Even'}return(v>0?'+£':'-£')+(a<1000?Math.round(a):(a/1000).toFixed(a<9950?1:0)+'k')}
/* Rounds: HW is the week shown, 0 for the last 7 days back to -3; HD is the day picked, or null. The oldest week also lists the 2 days before it, so all 30 can be reached */
function hWeek(){var b=today()+HW*7;return{a:b-6,b:b,lo:HW===-3?today()-29:b-6}}
function hDays(n){var P=hPick(),o=[];for(var i=n-1;i>=0;i--){var d=today()-i;o.push({d:d,r:[].concat.apply([],P.filter(function(s){return s.day===d}).map(function(s){return s.r}))})}return o}
function hDm(d){return hFmt(d,{day:'numeric',month:'short'})}
function hWeekH(){var k=hWeek(),A=[].concat.apply([],hPick().filter(function(s){return s.day>=k.lo&&s.day<=k.b}).map(function(s){return s.r})),bt=function(v,t,off){return'<button class="btn" data-k="hwk" data-v="'+v+'" aria-label="'+t+' week"'+(off?' disabled':'')+'>'+(v<0?'‹':'›')+'</button>'};
  return bt(-1,'Earlier',HW<=-3)+'<div><b>'+(HW?hDm(k.a)+' to '+hDm(k.b):'Last 7 days')+'</b><small>'+hCount(A)+'</small></div>'+(A.length?hB(hSum(A)):'<strong>–</strong>')+bt(1,'Later',HW>=0)}
function hStrip(){var D=hDays(28),o='';for(var w=0;w<28;w+=7){o+='<div>'+D.slice(w,w+7).map(function(x){var n=hSum(x.r),no=!x.r.length,c=n>0?'u':n<0?'d':'e';
  return'<button data-k="hday" data-v="'+x.d+'" aria-label="'+hName(x.d)+', '+(no?(hOld(x.d)?'not recorded':'no play'):hNet(n))+(DAY.hist.includes(x.d)?', practised':'')+'"'+(HD===x.d?' class="on"':'')+(no?' disabled':'')+'>'+hFmt(x.d,{weekday:'short'})+'<b>'+hDate(x.d).getUTCDate()+'</b><span>'+(no?(hOld(x.d)?'<i class="q"></i>':''):'<i class="'+c+'"></i>')+(DAY.hist.includes(x.d)?'<i class="p"></i>':'')+'</span></button>'}).join('')+'</div>'}return o}
function hList(){var k=hWeek(),P=hPick();return P.filter(function(s){return HD?s.day===HD:s.day>=k.lo&&s.day<=k.b}).map(hSesH).join('')||(P.length&&!hOld(k.b)?'<p class="note" style="text-align:center;margin:24px 0">Nothing played this week.</p>':hNone(k))}
/* no rounds yet, or a week from before they were saved: empty outlines, so it can't be read as an even week */
function hNone(k){var o='<section class="hno" aria-hidden="true"><span><i></i><i></i></span><svg viewBox="0 0 76 30"><path d="M2 15H74"/></svg><i></i></section>',g=NAV.g==='bj'?'hand':'spin';
  return'<p class="hnt"><b>Your '+g+'s are recorded from '+hFrom()+'</b>'+(hOld(k.b)?'This week was before that.':'Play a '+g+' and it lands here.')+'</p>'+o+o+o}
/* one 30-day chart: net as bars, right moves or house edge as a line */
function hChart(D,kind){
  var W=340,H=kind==='net'?140:118,n=D.length,net=kind==='net',pct=kind==='right',v=D.map(function(x){return net?(x.r.length?hSum(x.r):null):hAvg(hStat(x,pct),pct)}),nn=v.filter(function(x){return x!==null}),mx=Math.max.apply(null,nn),mn=Math.min.apply(null,nn),
    hi=pct?100:Math.max(mx,net?1:.01),lo=pct?Math.min(80,Math.floor(mn/10)*10):net?(nn.length?Math.min(mn,0):-1):0,top=net?16:8,bot=H-(net&&lo<0?16:4),y=function(q){return top+(hi-q)/(hi-lo)*(bot-top)},x=function(i){return net?(i+.5)*W/n:40+i*(W-46)/(n-1)},f=function(q){return q.toFixed(1)},g='',pts=[],bi=v.indexOf(mx),wi=v.indexOf(mn);
  if(net){g='<path d="M0 '+f(y(0))+'H'+W+'" stroke="rgba(255,255,255,.28)"/>'}
  else{[hi,lo].forEach(function(q){g+='<path d="M34 '+f(y(q))+'H'+W+'" stroke="rgba(255,255,255,.16)"/><text x="0" y="'+f(y(q)+3.5)+'">'+(pct?q+'%':'£'+q.toFixed(2))+'</text>'})}
  v.forEach(function(q,i){if(q===null){if(net){g+=hOld(D[i].d)?'<rect class="q" x="'+f(x(i)-2.7)+'" y="'+f(y(0)-6)+'" width="5.4" height="12" rx="2"/>':'<rect x="'+f(x(i)-3.8)+'" y="'+f(y(0)-1)+'" width="7.6" height="2" rx="1" fill="var(--mut)"/>'}return}if(!net){pts.push([f(x(i)),f(y(q)),hOld(D[i].d)]);return}
    var z=y(0),Y=y(q);g+='<rect x="'+f(x(i)-3.8)+'" y="'+f(Math.min(z,Y))+'" width="7.6" height="'+f(Math.max(1.5,Math.abs(Y-z)))+'" rx="2" fill="var(--'+(q>=0?'ok':'red')+')"/>';
    if((i===bi&&q>0)||(i===wi&&q<0)){g+='<text class="v" x="'+f(Math.max(16,Math.min(W-16,x(i))))+'" y="'+f(q<0?Y+12:Y-5)+'" text-anchor="middle">'+hShort(q)+'</text>'}});
  if(pts.length){var no=pts.filter(function(q){return q[2]}).length,ln=function(a,c){return a.length>1?'<path'+c+' d="M'+a.map(function(q){return q[0]+' '+q[1]}).join('L')+'" fill="none" stroke="var(--gold)" stroke-width="2" stroke-linejoin="round"/>':''};
    g+=ln(pts.slice(0,no+1),' class="o"')+ln(pts.slice(no),'')+pts.map(function(q){return'<circle cx="'+q[0]+'" cy="'+q[1]+'" r="2.6" '+(q[2]?'fill="#12301f" stroke="var(--gold)" stroke-width="1.4"':'fill="var(--gold)"')+'/>'}).join('')}
  if(net){var u=D.filter(function(x){return hOld(x.d)}).length;if(u>11){g+='<text class="v" x="'+f(u*W/n/2)+'" y="'+f(y(0)-16)+'" text-anchor="middle">Recorded from '+hFrom()+'</text>'}}
  [0,8,15,22,29].forEach(function(i){var a='middle',X=x(i);if(!i){a='start';X=net?0:40}if(i===29){a='end';X=W}g+='<text x="'+f(X)+'" y="'+(H+13)+'" text-anchor="'+a+'">'+(i===29?'Today':hDm(D[i].d))+'</text>'});
  return'<svg viewBox="0 0 '+W+' '+(H+18)+'" role="img" aria-label="By day, last 30 days">'+g+'</svg>'}
function hOver(){var D=hDays(30),bj=NAV.g==='bj',A=[].concat.apply([],D.map(function(x){return x.r})),P=D.filter(function(x){return x.r.length}).sort(function(a,b){return hSum(b.r)-hSum(a.r)}),
    t=D.map(function(x){return hStat(x,bj)}).reduce(function(m,q){return[m[0]+q[0],m[1]+q[1]]},[0,0]),q=hAvg(t,bj),old=D.some(function(x){return hOld(x.d)&&hStat(x,bj)[1]}),two='',
    box=function(x,t){return x?'<button data-k="hgo" data-v="'+x.d+'">'+hB(hSum(x.r))+'<small>'+t+' day, '+hDm(x.d)+'</small></button>':'<button class="no" disabled><strong>–</strong><small>'+t+' day</small></button>'};
  if(q!==null&&!(bj&&SET.level==='clean')){two='<section><h4>'+(bj?'Right moves':'House edge a spin')+'<b>'+(bj?Math.round(q)+'%':'£'+q.toFixed(2))+'</b></h4>'+hChart(D,bj?'right':'edge')+(old?'<p class="hok"><i></i>Estimate</p>':'')+'</section>'}
  return'<div class="grp hsc"><section><h4>Net, last 30 days<b class="'+(P.length?netCls(hSum(A)):'')+'">'+(P.length?hNet(hSum(A)):'–')+'</b></h4>'+hChart(D,'net')+'</section>'+two+'</div><div class="hsx">'+box(P[0],'Best')+box(P[P.length-1],'Worst')+'</div>'}
export function hTurn(){var t=$('hwks');if(t){t.scrollTo({left:(HW+3)*t.clientWidth,behavior:'instant'})}}
/* the week bar follows the finger by itself, heading and days alike. It never leaves the swipe to the browser: iPhone doesn't scroll a strip that lies under the tour's cover, even through the gap */
export var HWT=null;
var HRAF=0;

export function hwkTo(w){var t=$('hwks');cancelAnimationFrame(HRAF);HWT=null;if(!t){return}w=Math.max(-3,Math.min(0,w));var a=t.scrollLeft,to=(w+3)*t.clientWidth,s=performance.now(),d=SET.anim==='fast'?160:260;
  if(noA()||matchMedia('(prefers-reduced-motion:reduce)').matches){t.scrollLeft=to;return}HWT=w;
  (function f(n){if(!t.isConnected){HWT=null;return}var k=Math.max(0,Math.min(1,(n-s)/d));t.scrollLeft=a+(to-a)*(1-Math.pow(1-k,3));if(k<1){HRAF=requestAnimationFrame(f)}else{HWT=null}})(s)}
export function hwkSwipe(b){var m=null;b.addEventListener('pointerdown',function(e){if(e.button||e.isPrimary===false||!e.target.closest('.hscard')){return}m={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,w:HWT===null?HW:HWT,mv:false}});
  b.addEventListener('pointermove',function(e){if(!m||e.pointerId!==m.id){return}var dx=e.clientX-m.x,dy=e.clientY-m.y,t=$('hwks');if(!t){m=null;return}m.lx=e.clientX;
    if(!m.mv){if(Math.abs(dx)<14&&Math.abs(dy)<14){return}if(Math.abs(dy)>Math.abs(dx)){m=null;return}m.mv=true;cancelAnimationFrame(HRAF);HWT=null;m.l=t.scrollLeft+dx;try{e.target.closest('.hscard').setPointerCapture(e.pointerId)}catch(x){}}
    if(!noA()){t.scrollLeft=m.l-dx}});
  function up(e){if(!m||e.pointerId!==m.id){return}var q=m,d=(e.type==='pointerup'?e.clientX:q.lx)-q.x;m=null;if(!q.mv){return}app.SWIPED=Date.now();hwkTo(Math.abs(d)<30?q.w:q.w+(d>0?-1:1))}
  addEventListener('pointerup',up);addEventListener('pointercancel',up)}
/* a swipe or an arrow ends here once the strip is past halfway; only what depends on the week is redrawn */
function hTurned(){var t=$('hwks'),w=t.clientWidth?Math.max(-3,Math.min(0,Math.round(t.scrollLeft/t.clientWidth)-3)):HW;if(w===HW){return}
  HW=w;HD=app.HO=null;haptic('tick');$('hwkh').innerHTML=hWeekH();$('hlist').innerHTML=hList();$('histbody').scrollTop=0;t.querySelectorAll('.on').forEach(function(x){x.classList.remove('on')})}
export function histRender(){
  var b=$('histbody'),y=b.scrollTop;csDraw($('hsec'),csAt($('hsec')));
  if(app.HSEC==='time'){b.innerHTML=hOver()}
  else{b.innerHTML='<div class="hstk"><div class="grp hscard"><div class="hsh" id="hwkh">'+hWeekH()+'</div><div class="hwks" id="hwks">'+hStrip()+'</div></div></div><div id="hlist">'+hList()+'</div>';hTurn();$('hwks').addEventListener('scroll',hTurned)}
  b.scrollTop=y}
/* a tapped day shows only its sessions, opened if there is one; tapped again, the week is back */
export function histDay(d){HD=HD===d?null:d;var S=hPick().filter(function(x){return x.day===d});app.HO=HD&&S.length===1?S[0].id:null;histRender();$('histbody').scrollTop=0}
/* Best or Worst day in Over time opens that day in Rounds. The 2 oldest days are not on the strip, so their session opens in the oldest week's list */
export function histGo(d){app.HSEC='rounds';HW=Math.max(-3,-Math.floor((today()-d)/7));HD=null;if(d>today()-28){histDay(d);return}app.HO=hPick().find(function(x){return x.day===d}).id;histRender();document.querySelector('#hlist [data-v="'+app.HO+'"]').scrollIntoView({block:'center'})}
export function histOpen(){HW=0;HD=app.HO=null;$('hist').hidden=false;histRender();$('histbody').scrollTop=0}
function hMove(m){var ok=!m[3],txt=(NAME[m[0]]||'')+' on '+hEsc(m[1])+' vs '+upName(+m[2]);if(SET.level==='clean'){return'<div class="hsm"><b>'+txt+'</b></div>'}
  return'<div class="hsm"><b class="'+(ok?'g':'b')+'">'+(ok?'✓':'✗')+'</b><b>'+txt+'</b><small>'+(ok?'Right move':'Best was '+NAME[m[3]]+'. Costs about '+gbp(+m[4]||0))+'</small></div>'}
function hSide(x){var i=x.indexOf(': '),v=x.slice(i+2),c='';if(v.includes('+£')){c='g'}else if(/lost|-£/.test(v)){c='b'}return'<div class="hsm"><b>'+hEsc(x.slice(0,i))+'</b><strong class="'+c+'">'+hEsc(v)+'</strong></div>'}
function hHand(r){var tot=function(c,w){return'<div class="cards">'+hDeck(c).map(cH).join('')+'</div><span class="tot">'+w+' '+hTot(c)+'</span>'},bets=r[3].map(function(h){return gbp(+h[1])+(h[3]?' (doubled)':'')}),x='';
  if(r[6]){x+=String(r[6]).split(' · ').map(hSide).join('')}
  if(r[7]){x+='<div class="hsm"><b>Insurance</b>'+hB(+r[7])+'</div>'}
  return'<div class="tbl hsv'+(r[3].length>2?' many':'')+'"><div>'+tot(r[4],'Dealer')+'</div><div class="hds">'+r[3].map(function(h){return'<div>'+tot(h[0],'You')+'</div>'}).join('')+'</div></div>'+
    (r[3].length?'<h3>Your moves</h3>'+(r[5].map(hMove).join('')||'<div class="note" style="margin:4px 0">No decisions this hand.</div>')+'<div class="note" style="margin:4px 0 0">Bet '+bets.join(' and ')+'</div>':'')+(x?'<h3>Other bets</h3>'+x:'')}
function hSpin(r){var L=Object.keys(r[4]).map(function(b){var o={[b]:+r[4][b]},ret=retFor(o,r[3],r[5]),half=ret>0&&ret<o[b];return{n:ret-o[b],h:'<div class="hsm"><b>'+gbp(o[b])+' on '+hEsc(bName(b))+'</b><span class="note" style="margin:0">'+(half?'half back':'')+'</span>'+hB(ret-o[b])+'</div>'}}).sort(function(a,b){return b.n-a.n});
  return'<div class="tbl hsv"><div>'+hBall(r[3],true)+'</div></div><h3>Your bets</h3>'+L.map(function(x){return x.h}).join('')+'<div class="note" style="margin:4px 0 0">House edge on these bets: about '+gbp(+r[6]||0)+'</div>'}
export function histRound(i){var r=(app.HX||HS)[i];if(!r){return}var sh=document.querySelector('#hround .sh');
  sh.innerHTML='<div class="sgrab"></div><div class="shh"><div><b style="font-size:17px">'+hHead(r)+' <span class="'+netCls(r[2])+'">'+hNet(r[2])+'</span></b><div class="note" style="margin:0">'+hName(hDay(r[1]))+' '+hTime(r[1])+' · '+(r[0]==='b'?'Blackjack':'Roulette')+'</div></div><button class="gear" data-k="hrx" aria-label="Close">✕</button></div>'+(r[0]==='b'?hHand(r):hSpin(r));sh.scrollTop=0;$('hround').hidden=false}
