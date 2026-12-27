/* History: rounds, weeks and the charts. */
import { $, NAME, SET, gbp, haptic, ls, upName } from '../shared/core.ts';
import { app } from '../shared/state.svelte.ts';
import { today } from '../practice/practice.ts';
import { G } from '../blackjack/blackjack.ts';
import { NAV } from '../shell/nav.ts';
import { csAt, csDraw } from '../shared/switch.ts';
import { bName, colName } from '../roulette/roulette.ts';
import { info, retFor } from '../../rules.js';
import { DAY } from '../shell/daily.ts';
import { noA } from '../shared/swipes.ts';
import { Screen } from '../shared/screen.svelte.ts';
import { faces } from '../shared/cards.ts';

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
export function hNet(x){if(!x){return'Even'}return(x>0?'+':'-')+gbp(Math.abs(x))}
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
function hTot(cs){var c=hDeck(cs),t=info(c).t;return c.length===2&&t===21?'blackjack':String(t)}
function hHead(r){
  if(r[0]==='r'){return r[3]===0?'0 green':r[3]+' '+colName(r[3])}
  var h=r[3];if(!h.length){return'Bet behind'}
  if(h.length>1){return'Split, won '+h.filter(function(x){return x[2]==='Win'}).length+' of '+h.length}
  return(({Win:'Won',Lose:'Lost'})[h[0][2]]||h[0][2])+(h[0][3]?', doubled':'')}
function hSub(r){
  if(r[0]==='r'){return Object.keys(r[4]).map(function(b){return gbp(+r[4][b])+' on '+bName(b)}).join(', ')}
  var dl='dealer '+hTot(r[4]);if(!r[3].length){return'Sat out, '+dl}
  return r[3].map(function(h){return hTot(h[0])}).join(' and ')+' vs '+dl}
function hShort(v){var a=Math.abs(v);if(!v){return'Even'}return(v>0?'+£':'-£')+(a<1000?Math.round(a):(a/1000).toFixed(a<9950?1:0)+'k')}
/* Rounds: HW is the week shown, 0 for the last 7 days back to -3; HD is the day picked, or null. The oldest week also lists the 2 days before it, so all 30 can be reached */
function hWeek(){var b=today()+HW*7;return{a:b-6,b:b,lo:HW===-3?today()-29:b-6}}
function hDays(n){var P=hPick(),o=[];for(var i=n-1;i>=0;i--){var d=today()-i;o.push({d:d,r:[].concat.apply([],P.filter(function(s){return s.day===d}).map(function(s){return s.r}))})}return o}
function hDm(d){return hFmt(d,{day:'numeric',month:'short'})}
/* the bar over the days: the week shown, what was played in it and which way it can still go */
export function weekBar(){var k=hWeek(),A=[].concat.apply([],hPick().filter(function(s){return s.day>=k.lo&&s.day<=k.b}).map(function(s){return s.r}));
  return{title:HW?hDm(k.a)+' to '+hDm(k.b):'Last 7 days',count:hCount(A),played:A.length>0,net:hSum(A),first:HW<=-3,last:HW>=0}}
/* the last 28 days as four weeks of seven, one after the other in the strip */
export function weeks(){var D=hDays(28).map(function(x){var n=hSum(x.r),no=!x.r.length,old=no&&hOld(x.d),pr=DAY.hist.includes(x.d);
  return{d:x.d,name:hName(x.d)+', '+(no?(old?'not recorded':'no play'):hNet(n))+(pr?', practised':''),on:HD===x.d,none:no,wd:hFmt(x.d,{weekday:'short'}),n:hDate(x.d).getUTCDate(),dot:no?(old?'q':''):n>0?'u':n<0?'d':'e',practised:pr}});
  return[0,7,14,21].map(function(w){return D.slice(w,w+7)})}
/* the sessions of the day or week shown. With none, `none` says why: nothing played that week, or nothing recorded yet */
export function sessions(){var k=hWeek(),P=hPick(),list=P.filter(function(s){return HD?s.day===HD:s.day>=k.lo&&s.day<=k.b}),g=NAV.g==='bj'?'hand':'spin',old=hOld(k.b);
  return{list:list,none:list.length?null:P.length&&!old?{played:true}:{played:false,from:'Your '+g+'s are recorded from '+hFrom(),why:old?'This week was before that.':'Play a '+g+' and it lands here.'}}}
export function when(s){return{day:hName(s.day),time:hTime(s.r[s.r.length-1][1])+' to '+hTime(s.r[0][1]),count:hCount(s.r),net:hSum(s.r)}}
/* the three figures at the top of an open session */
export function tiles(a){var n=a.map(function(r){return r[2]}),v,l='mistakes';
  if(!a.some(function(r){return r[0]==='b'})){l='house edge';v=gbp(Math.round(a.reduce(function(m,r){return m+(+r[6]||0)},0)*100)/100)}
  else if(SET.level==='clean'){v='-'}
  else{var bad=[].concat.apply([],a.map(hBad)),c=bad.reduce(function(m,x){return m+(+x[4]||0)},0);v=bad.length?bad.length+' ('+gbp(Math.round(c*100)/100)+')':'None'}
  return{best:Math.max.apply(null,n),worst:Math.min.apply(null,n),v:v,l:l}}
/* how a session went, as the two lines of its little graph: even, and the running total */
export function trend(a){var c=[0];for(var i=a.length-1;i>=0;i--){c.push(c[c.length-1]+a[i][2])}
  var hi=Math.max.apply(null,c),lo=Math.min.apply(null,c),y=function(v){return(4+(hi-v)/Math.max(1,hi-lo)*28).toFixed(1)};
  return{even:'M0 '+y(0)+'H76',path:'M'+c.map(function(v,k){return(2+k/(c.length-1)*72).toFixed(1)+' '+y(v)}).join('L')}}
export function row(r){return{n:r[3],i:(app.HX||HS).indexOf(r),cards:r[0]==='b'?faces(hDeck(r[3].length?r[3][0][0]:r[4]).slice(0,2)):null,head:hHead(r),bad:hBad(r).length,sub:hSub(r),net:r[2],time:hTime(r[1])}}
/* one 30-day chart as shapes to draw: net as bars, right moves or house edge as a line */
export function chart(D,kind){
  var W=340,H=kind==='net'?140:118,n=D.length,net=kind==='net',pct=kind==='right',v=D.map(function(x){return net?(x.r.length?hSum(x.r):null):hAvg(hStat(x,pct),pct)}),nn=v.filter(function(x){return x!==null}),mx=Math.max.apply(null,nn),mn=Math.min.apply(null,nn),
    hi=pct?100:Math.max(mx,net?1:.01),lo=pct?Math.min(80,Math.floor(mn/10)*10):net?(nn.length?Math.min(mn,0):-1):0,top=net?16:8,bot=H-(net&&lo<0?16:4),y=function(q){return top+(hi-q)/(hi-lo)*(bot-top)},x=function(i){return net?(i+.5)*W/n:40+i*(W-46)/(n-1)},f=function(q){return q.toFixed(1)},
    bi=v.indexOf(mx),wi=v.indexOf(mn),o={w:W,h:H+18,zero:net?'M0 '+f(y(0))+'H'+W:'',scale:[],bars:[],notes:[],points:[],lines:[],days:[]};
  if(!net){o.scale=[hi,lo].map(function(q){return{d:'M34 '+f(y(q))+'H'+W,y:f(y(q)+3.5),t:pct?q+'%':'£'+q.toFixed(2)}})}
  v.forEach(function(q,i){
    if(q===null){if(net){o.bars.push(hOld(D[i].d)?{old:true,x:f(x(i)-2.7),y:f(y(0)-6),w:5.4,h:12,r:2}:{x:f(x(i)-3.8),y:f(y(0)-1),w:7.6,h:2,r:1,fill:'var(--mut)'})}return}
    if(!net){o.points.push({x:f(x(i)),y:f(y(q)),old:hOld(D[i].d)});return}
    var z=y(0),Y=y(q);o.bars.push({x:f(x(i)-3.8),y:f(Math.min(z,Y)),w:7.6,h:f(Math.max(1.5,Math.abs(Y-z))),r:2,fill:'var(--'+(q>=0?'ok':'red')+')'});
    if((i===bi&&q>0)||(i===wi&&q<0)){o.notes.push({x:f(Math.max(16,Math.min(W-16,x(i)))),y:f(q<0?Y+12:Y-5),t:hShort(q)})}});
  /* days from before rounds were saved are a dashed line: they come from the old daily totals */
  var no=o.points.filter(function(q){return q.old}).length;
  o.lines=[{old:true,p:o.points.slice(0,no+1)},{old:false,p:o.points.slice(no)}].filter(function(a){return a.p.length>1}).map(function(a){return{old:a.old,d:'M'+a.p.map(function(q){return q.x+' '+q.y}).join('L')}});
  if(net){var u=D.filter(function(x){return hOld(x.d)}).length;if(u>11){o.notes.push({x:f(u*W/n/2),y:f(y(0)-16),t:'Recorded from '+hFrom()})}}
  o.days=[0,8,15,22,29].map(function(i){var a='middle',X=x(i);if(!i){a='start';X=net?0:40}if(i===29){a='end';X=W}return{x:f(X),y:H+13,a:a,t:i===29?'Today':hDm(D[i].d)}});
  return o}
/* Over time: the last 30 days, their average and the best and worst of them */
export function overTime(){var D=hDays(30),bj=NAV.g==='bj',A=[].concat.apply([],D.map(function(x){return x.r})),P=D.filter(function(x){return x.r.length}).sort(function(a,b){return hSum(b.r)-hSum(a.r)}),
    t=D.map(function(x){return hStat(x,bj)}).reduce(function(m,q){return[m[0]+q[0],m[1]+q[1]]},[0,0]),q=hAvg(t,bj),day=function(x,t){return x?{d:x.d,net:hSum(x.r),t:t+' day, '+hDm(x.d)}:{t:t+' day'}};
  return{net:P.length?hSum(A):null,bars:chart(D,'net'),
    avg:q===null||bj&&SET.level==='clean'?null:{h:bj?'Right moves':'House edge a spin',v:bj?Math.round(q)+'%':'£'+q.toFixed(2),line:chart(D,bj?'right':'edge'),estimate:D.some(function(x){return hOld(x.d)&&hStat(x,bj)[1]})},
    days:[day(P[0],'Best'),day(P[P.length-1],'Worst')]}}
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
/* a swipe or an arrow ends here once the strip is past halfway */
export function hTurned(){var t=$('hwks'),w=t.clientWidth?Math.max(-3,Math.min(0,Math.round(t.scrollLeft/t.clientWidth)-3)):HW;if(w===HW){return}
  HW=w;HD=app.HO=null;haptic('tick');screen.redraw();$('histbody').scrollTop=0}
export const screen=new Screen();
export function histRender(){
  var b=$('histbody'),y=b.scrollTop;cancelAnimationFrame(HRAF);HWT=null;csDraw($('hsec'),csAt($('hsec')));screen.redraw();
  if(app.HSEC!=='time'){hTurn()}
  b.scrollTop=y}
/* a tapped day shows only its sessions, opened if there is one; tapped again, the week is back */
export function histDay(d){HD=HD===d?null:d;var S=hPick().filter(function(x){return x.day===d});app.HO=HD&&S.length===1?S[0].id:null;histRender();$('histbody').scrollTop=0}
/* Best or Worst day in Over time opens that day in Rounds. The 2 oldest days are not on the strip, so their session opens in the oldest week's list */
export function histGo(d){app.HSEC='rounds';HW=Math.max(-3,-Math.floor((today()-d)/7));HD=null;if(d>today()-28){histDay(d);return}app.HO=hPick().find(function(x){return x.day===d}).id;histRender();document.querySelector('#hlist [data-v="'+app.HO+'"]').scrollIntoView({block:'center'})}
export function histOpen(){HW=0;HD=app.HO=null;$('hist').hidden=false;histRender();$('histbody').scrollTop=0}
/* one round in full, on its own sheet */
export const sheet=new Screen();
var HR=null;
export function openRound(){var r=HR;return r&&{r:r,bj:r[0]==='b',head:hHead(r),net:r[2],when:hName(hDay(r[1]))+' '+hTime(r[1])+' · '+(r[0]==='b'?'Blackjack':'Roulette')}}
export function openHand(r){var bets=r[3].map(function(h){return gbp(+h[1])+(h[3]?' (doubled)':'')});
  return{dealer:{cards:faces(hDeck(r[4])),t:hTot(r[4])},hands:r[3].map(function(h){return{cards:faces(hDeck(h[0])),t:hTot(h[0])}}),moves:r[5].map(move),bets:bets.join(' and '),side:r[6]?String(r[6]).split(' · ').map(side):[],insurance:+r[7]||0}}
function move(m){return{t:(NAME[m[0]]||'')+' on '+m[1]+' vs '+upName(+m[2]),graded:SET.level!=='clean',ok:!m[3],why:m[3]?'Best was '+NAME[m[3]]+'. Costs about '+gbp(+m[4]||0):'Right move'}}
function side(x){var i=x.indexOf(': '),v=x.slice(i+2),c='';if(v.includes('+£')){c='g'}else if(/lost|-£/.test(v)){c='b'}return{t:x.slice(0,i),v:v,c:c}}
export function spin(r){return{n:r[3],edge:gbp(+r[6]||0),bets:Object.keys(r[4]).map(function(b){var o={[b]:+r[4][b]},ret=retFor(o,r[3],r[5]);return{t:gbp(o[b])+' on '+bName(b),half:ret>0&&ret<o[b],net:ret-o[b]}}).sort(function(a,b){return b.net-a.net})}}
export function histRound(i){var r=(app.HX||HS)[i];if(!r){return}HR=r;sheet.redraw();$('hround').querySelector('.sh').scrollTop=0;$('hround').hidden=false}
