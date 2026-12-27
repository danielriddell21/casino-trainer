/* The roulette table: board, wheel, called bets and the bet plan. */
import { $, SET, c2Look, fire, gbp, haptic, ls, rnd, saveW, sgn, spd, winSnd } from '../shared/core.ts';
import { app } from '../shared/state.svelte.ts';
import { EVEN, botSpin, isRed, retFor } from '../../rules.js';
import { frOn } from '../shell/settings.ts';
import { ARR, G, chipCls, chipsOf, coolTick, favNext, fitBars, fitChips, netCls, offSweep, offTake, others, panShow, pmSign, rPlan, rShow, rmsgHide, stackHTML, stm, tipAsk, tipClose, vbCls } from '../blackjack/blackjack.ts';
import { hNet, histRl } from '../history/history.ts';
import { NAV, dh, dhSave } from '../shell/nav.ts';
import { SHOP, WHL, whDeco } from '../shop/shop.ts';
import { rollStart, rollStop } from '../shared/sound.ts';
import { evPlay, hapNet, psnAdd, winBack } from '../shell/events.ts';

export var RBT='n';
export var SPL=null;

export function rcR(n){return{r:Math.ceil(n/3),c:(n-1)%3}}
export function adj(a,b){if(a===0||b===0){var o=a||b;return o>=1&&o<=3}var p=rcR(a),q=rcR(b);return(p.r===q.r&&Math.abs(p.c-q.c)===1)||(p.c===q.c&&Math.abs(p.r-q.r)===1)}
function insideKey(n){var p=rcR(n),r=p.r,c=p.c;
  if(RBT==='street')return'm'+[3*r-2,3*r-1,3*r].join('-');
  if(RBT==='line'){var r1=r<12?r:r-1;return'm'+[0,1,2,3,4,5].map(function(i){return 3*r1-2+i}).join('-')}
  if(RBT==='corner'){var cl=c===2?1:c,rr=r<12?r:r-1,b=3*rr-2+cl;return'm'+[b,b+1,b+3,b+4].join('-')}}
export function insideTap(n){document.querySelectorAll('#lay .cell.sel,#lay .cell.cand').forEach(function(e){e.classList.remove('sel','cand')});
  if(RBT==='split'){if(SPL===null){SPL=n;var se=document.querySelector('#lay [data-v="n'+n+'"]');if(se){se.classList.add('sel')}for(var q=0;q<=36;q++){if(q!==n&&adj(n,q)){var e=document.querySelector('#lay [data-v="n'+q+'"]');if(e){e.classList.add('cand')}}}$('rmsg').hidden=true;return}
    var s0=SPL;SPL=null;RBT='n';if(s0===n||!adj(s0,n)){rCoach();return}var a=Math.min(s0,n),b=Math.max(s0,n);placeR('m'+a+'-'+b);return}
  if(n===0){rCoach('Pick Straight or Split for zero.');return}placeR(insideKey(n))}
function ringCell(e){var c=e.target.closest('.cell');return c&&/^n\d+$/.test(c.dataset.v||'')?+c.dataset.v.slice(1):null}
export function splClear(){SPL=null;RBT='n'}
function ringSetup(){var lay=document.getElementById('lay'),T=null,st=null,ring=null,pick=null;if(!lay)return;
  function close(){clearTimeout(T);T=null;if(ring){ring.remove();ring=null}app.RINGON=false;st=null}
  function open(){T=null;app.RINGON=true;pick=null;var o: any[][]=[['split','Split','17:1',0,-1],['street','Street','11:1',1,0],['corner','Corner','8:1',0,1],['line','Six line','5:1',-1,0]].filter(function(x){return st.n||x[0]==='split'});
    st.cx=Math.max(80,Math.min(innerWidth-80,st.x));st.cy=Math.max(80,Math.min(innerHeight-80,st.y));ring=document.createElement('div');ring.className='rring';ring.style.left=st.cx+'px';ring.style.top=st.cy+'px';
    ring.innerHTML='<b class="rrc">'+st.n+'</b>'+o.map(function(x){return'<span data-t="'+x[0]+'" style="left:'+x[3]*64+'px;top:'+x[4]*58+'px">'+x[1]+'<small>'+x[2]+'</small></span>'}).join('');document.body.appendChild(ring);haptic('tick')}
  lay.addEventListener('contextmenu',function(e){e.preventDefault()});
  lay.addEventListener('pointerdown',function(e){if(rlShut()||(e.pointerType==='mouse'&&e.button)){return}var n=ringCell(e);if(n===null){return}close();st={x:e.clientX,y:e.clientY,n:n,id:e.pointerId};T=setTimeout(open,450)});
  function ringPick(e){
    var rx=e.clientX-st.cx,ry=e.clientY-st.cy,p=null;if(rx*rx+ry*ry>900){if(Math.abs(rx)>Math.abs(ry)){p=rx>0?'street':'line'}else{p=ry>0?'corner':'split'}}if(p&&!ring.querySelector('[data-t="'+p+'"]')){p=null}
    if(p!==pick){pick=p;ring.querySelectorAll('span').forEach(function(x){x.classList.toggle('on',x.dataset.t===p)});if(p){haptic('tick')}}}
  document.addEventListener('pointermove',function(e){if(!st||e.pointerId!==st.id){return}var dx=e.clientX-st.x,dy=e.clientY-st.y;if(T){if(dx*dx+dy*dy>100){close()}return}if(ring){ringPick(e)}});
  function up(e,cancel){if(!st||e.pointerId!==st.id){return}if(T){close();return}var n=st.n,p=pick;close();var kill=function(ev){ev.stopImmediatePropagation();ev.preventDefault();document.removeEventListener('click',kill,true)};document.addEventListener('click',kill,true);setTimeout(function(){document.removeEventListener('click',kill,true)},250);if(cancel||!p){return}RBT=p;SPL=null;insideTap(n);if(p!=='split'){RBT='n'}}
  document.addEventListener('pointerup',function(e){up(e,false)});document.addEventListener('pointercancel',function(e){up(e,true)});
  document.addEventListener('touchmove',function(e){if(app.RINGON)e.preventDefault()},{passive:false})}
/* plan tab */
export var PLN={b:60,s:10,st:'red',sp:6};

var STY={red:['Steady','£S on red',function(S){return{red:S}}],doz:['Balanced','£S on a dozen',function(S){return{d1:S}}],num:['Long shot','5 single numbers',function(S){var a=Math.max(2,Math.round(S/5)),o={};[7,17,23,29,32].forEach(function(n){o['n'+n]=a});return o}],voi:['Voisins','Voisins at £C a chip',function(S){var a=Math.max(2,Math.round(S/9)),o={};CALLS.voisins[1].forEach(function(x){o[x[0]]=x[1]*a});return o}]};
function simPlan(){var B=STY[PLN.st][2](PLN.s),tot=rTotal(B),N=3000,res=[],up=0,broke=0;
  for(var i=0;i<N;i++){var bank=PLN.b,j;for(j=0;j<PLN.sp;j++){if(bank<tot){broke++;break}var n=rnd(37);bank+=retFor(B,n,SET.partage)-tot}res.push(bank-PLN.b);if(bank>PLN.b)up++}
  res.sort(function(a,b){return a-b});var er=0;for(var q=0;q<=36;q++)er+=retFor(B,q,SET.partage);var mean=-(tot-er/37)*PLN.sp;return{tot:tot,mean:mean,p10:res[Math.floor(N*.1)],p90:res[Math.floor(N*.9)],up:up/N,broke:broke/N}}
function tDash(st){if(st==='dashed'){return' stroke-dasharray="2.5 2"'}return st==='dotted'?' stroke-dasharray="0.1 2.4" stroke-linecap="round"':''}
function mLoss(win,n,bet){if(win){return bet}return n===0&&SET.partage?-bet/2:-bet}
function martSim(){var runs=[],lost=0;for(var r=0;r<12;r++){var bank=200,bet=10,pts=[bank];for(var s=0;s<40;s++){if(bet>bank){break}var n=rnd(37),win=n>0&&isRed(n);bank+=mLoss(win,n,bet);bet=win?10:bet*2;pts.push(bank)}if(bank<200){lost++;}runs.push(pts)}return{runs:runs,lost:lost}}
export function renderPlan(){var el=$('rplan');if(!el)return;var r=simPlan();
  function pl(k,opts){return'<div class="pls" style="margin-bottom:8px">'+opts.map(function(o){return'<button data-k="pln" data-v="'+k+'|'+o[0]+'"'+(String(PLN[k])===String(o[0])?' class="on"':'')+'>'+o[1]+'</button>'}).join('')+'</div>'}
  var m=martSim(),W=300,H=90,mx=40,svg='<svg viewBox="0 0 '+W+' '+H+'" class="msv"><line x1="0" x2="'+W+'" y1="'+(H-200/400*H)+'" y2="'+(H-200/400*H)+'" stroke="rgba(255,255,255,.25)" stroke-dasharray="3 3"/>'+m.runs.map(function(p,i){return'<polyline fill="none" stroke="'+(p[p.length-1]<200?'#ff8b82':'#86e0ac')+'" stroke-width="1.4" opacity=".8" points="'+p.map(function(v,j){return(j/mx*W).toFixed(1)+','+(H-Math.max(0,Math.min(400,v))/400*H).toFixed(1)}).join(' ')+'"/>'}).join('')+'</svg>';
  el.innerHTML='<b>Plan a session</b><div class="lkl">Budget</div>'+pl('b',[[30,'£30'],[60,'£60'],[100,'£100'],[200,'£200']])+'<div class="lkl">Per spin</div>'+pl('s',[[10,'£10'],[20,'£20'],[50,'£50']])+'<div class="lkl">Spins</div>'+pl('sp',[[6,'6'],[10,'10'],[20,'20']])+'<div class="lkl">Style</div>'+pl('st',[['red','Steady'],['doz','Balanced'],['num','Long shot'],['voi','Voisins']])+
   '<div class="res" style="display:block;margin-top:6px;font-weight:400;color:var(--ink)"><b>'+STY[PLN.st][0]+'</b>: '+STY[PLN.st][1].replace('£S','£'+PLN.s).replace('£C','£'+Math.max(2,Math.round(PLN.s/9)))+' (£'+r.tot+' a spin)'+(r.tot>PLN.b?' <b class="b">More than your whole budget.</b>':'')+'<div class="rkv"><div><b>£'+(-r.mean).toFixed(2)+'</b>avg cost</div><div><b>'+Math.round(r.up*100)+'%</b>finish up</div><div><b>'+Math.round(r.broke*100)+'%</b>run out</div><div><b>'+sgn(r.p10).replace('.00','')+' to '+sgn(r.p90).replace('.00','')+'</b>usual range</div></div><p class="note" style="margin:8px 0 0">Average cost is exact: 2.7% of everything you stake'+(SET.partage&&PLN.st==='red'?', halved on red because zero gives half back':'')+'. The rest comes from 3,000 simulated sessions; the styles differ mostly in the swings.</p></div>'+
   '<b style="display:block;margin-top:16px">Why doubling up (Martingale) fails</b><p class="note" style="margin:4px 0 8px">Start £10 on red, double after every loss, back to £10 after a win, £200 budget. 12 simulated nights of 40 spins:</p>'+svg+
   '<p class="note" style="margin:6px 0 0">'+m.lost+' of 12 ended below £200. With £200 you can only survive 4 losses in a row (£10+20+40+80 = £150). That happens about 7% of the time, and wipes out about 15 wins of £10.</p>'}
// ---------- roulette play
export var ORD=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

var BNAME={red:'Red',black:'Black',odd:'Odd',even:'Even',low:'1-18',high:'19-36',d1:'1st 12',d2:'2nd 12',d3:'3rd 12',c1:'Column 1',c2:'Column 2',c3:'Column 3'};
/* the other players' roulette bets: seat -> {t: kind, b: {bet: stake}}. They never touch your bets, pot or stats. A Pro takes one even-money bet, the cheapest on the table; Casual a dozen and a few numbers; the Hunch player chases the last number and scatters the rest */

function rbPick(t){return botSpin(t,app.RHIST[0],rnd)}
/* new: everyone bets again. Otherwise only people who just sat down do, and those who left take their chips with them */
export function rbSync(all?){if(app.RSPIN||frOn()){return}if(all){app.RBB={};app.RBNEW=false}var was=app.RBB;app.RBB={};others().forEach(function(o){var w=was[o.at];app.RBB[o.at]=w&&w.t===o.type?w:{t:o.type,b:rbPick(o.type)}})}
/* the ball has landed: losing bets go, winning ones stay until the next bets are down. Returns what each one won or lost */
function rbSettle(n){app.RBNEW=true;return others().filter(function(o){return app.RBB[o.at]}).map(function(o){var b=app.RBB[o.at].b,net=retFor(b,n,SET.partage)-rTotal(b);
  Object.keys(b).forEach(function(k){if(retFor({[k]:b[k]},n,SET.partage)<=b[k]){delete b[k]}});return o.name+' '+hNet(net)}).join(' · ')}
function rbDots(k,L){return Object.keys(app.RBB).filter(function(at){return app.RBB[at].b[k]&&L[at]}).map(function(at){return'<i class="rbd" style="'+L[at]+'"></i>'}).join('')}
function rbDraw(){var L={},on=NAV.g==='rl'&&NAV.v==='play';if(on){others().forEach(function(o){L[o.at]=c2Look(o.c2)})}
  document.querySelectorAll('#lay .cell').forEach(function(el){var h=rbDots(el.dataset.v,L),c=el.querySelector('.rbs');if(!h){if(c){c.remove()}return}if(!c){c=document.createElement('span');c.className='rbs';el.appendChild(c)}if(c._h!==h){c._h=h;c.innerHTML=h}});
  var g=$('tbots');if(g){g.innerHTML=Object.keys(TPOS).map(function(n){var q=TPOS[n],h=rbDots('n'+n,L);return h?'<foreignObject x="'+(q[0]-14)+'" y="'+(q[1]+3)+'" width="28" height="9"><div class="rbs">'+h+'</div></foreignObject>':''}).join('')}}
/** @type {Bets} what is on the layout */

var WANG=0;
var RSP=null;
app.RHIST = ls('ct_rh')||[];
export var RS=Object.assign({spins:0,net:0},ls('ct_rs')||{});
var RSS=0;
var RLR=null;
var RLOSS=0;

export var LS=window.matchMedia('(orientation:landscape) and (max-height:600px),(min-width:900px)');

export var LZ=window.matchMedia('(orientation:landscape)');
function lzoom(){var z=LZ.matches?Math.min(innerHeight/560,innerWidth/900,2):1,r=document.documentElement;z=z>=1.15?Math.round(z*100)/100:1;[document.querySelector('.wrap'),document.querySelector('.nav')].forEach(function(e){if(e)e.style.zoom=z>1?z:''});if(z>1)r.style.setProperty('--z',z);else {r.style.removeProperty('--z');}var t=Math.min(z,1.35);r.style.setProperty('--zt',t);r.style.setProperty('--zr',t/z);var hd=document.querySelector('.top');if(LZ.matches&&hd)r.style.setProperty('--hb',Math.round(hd.getBoundingClientRect().bottom+6)+'px');else r.style.removeProperty('--hb')}
export function ncls(n){return n===0?'zr':isRed(n)?'rd':'bk'}
export function colName(n){return n===0?'green':isRed(n)?'red':'black'}
export function bName(k){if(k[0]==='m'){var ns=k.slice(1).split('-');return({2:'Split ',3:ns.includes('0')?'Trio ':'Street ',4:'Corner ',6:'Six line '}[ns.length]||'')+(ns.length===6?ns[0]+'–'+ns[5]:ns.join('/'))}return k[0]==='n'?k.slice(1):BNAME[k]}
export function buildWheel(){
  var wk=(typeof SHOP!=='undefined'&&SHOP.eq.wheel)||'wood',WP=WHL[wk]||WHL.wood;
  var st=360/37,h='<circle r="149" fill="'+WP[0]+'"/><circle r="140" fill="'+WP[1]+'"/>';
  function pt(a,r){var t=a*Math.PI/180;return(r*Math.cos(t)).toFixed(2)+' '+(r*Math.sin(t)).toFixed(2)}
  ORD.forEach(function(n,i){
    var a0=(i-.5)*st-90,a1=(i+.5)*st-90,R=134,r=94,am=i*st-90,t=am*Math.PI/180,tx=(118*Math.cos(t)).toFixed(1),ty=(118*Math.sin(t)).toFixed(1);
    h+='<path d="M'+pt(a0,r)+' L'+pt(a0,R)+' A'+R+' '+R+' 0 0 1 '+pt(a1,R)+' L'+pt(a1,r)+' A'+r+' '+r+' 0 0 0 '+pt(a0,r)+'Z" fill="'+(n===0?'#1f8a4c':isRed(n)?'#c3262e':'#161616')+'" stroke="'+WP[3]+'" stroke-width=".7"/>';
    h+='<text x="'+tx+'" y="'+ty+'" fill="#fff" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="central" transform="rotate('+(am+90)+' '+tx+' '+ty+')">'+n+'</text>';
  });
  h+='<circle r="93" fill="'+WP[2]+'" stroke="'+WP[3]+'" stroke-width="2"/>'+whDeco(wk);
  for(var k=0;k<8;k++){var a=k*45*Math.PI/180;h+='<line x1="'+(46*Math.cos(a)).toFixed(1)+'" y1="'+(46*Math.sin(a)).toFixed(1)+'" x2="'+(86*Math.cos(a)).toFixed(1)+'" y2="'+(86*Math.sin(a)).toFixed(1)+'" stroke="'+WP[3]+'" stroke-width="3" stroke-linecap="round"/>'}
  $('wheel').innerHTML=h;
}
export function buildLay(){
  var hz=LS.matches,h='',ev=[['low','1-18'],['even','EVEN'],['red','RED'],['black','BLACK'],['odd','ODD'],['high','19-36']];
  function cell(cls,k,txt,col,row){return'<div class="cell '+cls+'" data-k="rb" data-v="'+k+'" style="grid-column:'+col+';grid-row:'+row+'">'+txt+'</div>'}
  if(hz){
    h+=cell('zr','n0','0','1','1/4');
    for(var n=1;n<=36;n++)h+=cell(ncls(n),'n'+n,n,String(2+Math.floor((n-1)/3)),String(3-((n-1)%3)));
    for(var c=1;c<=3;c++)h+=cell('o','c'+c,'2:1','14',String(4-c));
    for(var d=0;d<3;d++)h+=cell('o','d'+(d+1),['1st 12','2nd 12','3rd 12'][d],(2+d*4)+'/span 4','4');
    ev.forEach(function(e,i){h+=cell('o'+(e[0]==='red'?' rd':e[0]==='black'?' bk':''),e[0],e[1],(2+i*2)+'/span 2','5')});
  }else{
    h+=cell('zr','n0','0','3/6','1');
    ev.forEach(function(e,i){h+=cell('o'+(e[0]==='red'?' rd':e[0]==='black'?' bk':''),e[0],e[1],'1',(2+i*2)+'/span 2')});
    ['1st<br>12','2nd<br>12','3rd<br>12'].forEach(function(t,i){h+=cell('o','d'+(i+1),t,'2',(2+i*4)+'/span 4')});
    for(var r=1;r<=12;r++)for(c=0;c<3;c++){n=3*r-2+c;h+=cell(ncls(n),'n'+n,n,String(3+c),String(r+1))}
    for(c=0;c<3;c++)h+=cell('o','c'+(c+1),'2:1',String(3+c),'14');
  }
  $('lay').className='lay'+(hz?' hz':'');$('lay').innerHTML=h;
}
function rSweep(n){if(app.RB['n'+n]){fire('bigWin','number')}var m=SET.ride||'ride';if(m==='auto'){return}app.RCALL={};if(m==='clear'){app.RB={};return}Object.keys(app.RB).forEach(function(b){if(retFor({[b]:app.RB[b]},n,SET.partage)<=app.RB[b]){delete app.RB[b]}})}
export function rTotal(b?){b=b||app.RB;var t=0;for(var k in b)t+=b[k];return t}
function winPct(x){return(x/37*100).toFixed(1)+'%'}
function streak(){if(!app.RHIST.length||app.RHIST[0]===0)return null;var c=isRed(app.RHIST[0]),n=0;for(var i=0;i<app.RHIST.length&&app.RHIST[i]!==0&&isRed(app.RHIST[i])===c;i++)n++;return{col:c?'red':'black',opp:c?'black':'red',len:n}}
export function rWarn(B,tot){
  var w=[];
  [['red','black'],['odd','even'],['low','high']].forEach(function(p){if(B[p[0]]&&B[p[1]])w.push(BNAME[p[0]]+' and '+BNAME[p[1]]+' together can\'t make money. One always loses, and zero '+(SET.partage?'gives back only half of each.':'loses both.'))});
  if(tot>app.WALLET*.1)w.push('That\'s over 10% of your pot on one spin. The plan is about '+rPlan()+' a spin.');
  if(RLR&&RLR.net<0&&tot>=RLR.tot*2)w.push('Raising after a loss is chasing. Doubling up (Martingale) can wipe out your pot in one bad run.');
  var s=streak();if(s&&s.len>=3){if(B[s.opp])w.push(BNAME[s.col]+' came up '+s.len+' times in a row. '+BNAME[s.opp]+' isn\'t "due". It\'s still 48.6%.');else if(B[s.col])w.push(BNAME[s.col]+' isn\'t "hot" either. Every spin is 48.6%.')}
  if(Object.keys(B).filter(function(k){return k[0]==='n'}).length>=10)w.push('Covering lots of single numbers just means frequent small wins and steady losses.');
  if(RSS>=6)w.push(RSS+' spins this session. A good plan is 6 spins, then switch to blackjack.');
  return w;
}
export function rCoach(pre?){
  var tot=rTotal(),h=pre?'<div>'+pre+'</div>':'',w=[];
  if(!tot){if(!pre){$('rmsg').hidden=true;return}}
  else{
    var win=0,lose=0,best=0,mean=0;
    for(var n=0;n<=36;n++){var r=retFor(app.RB,n,SET.partage);mean+=r/37;if(r>tot)win++;if(r===0)lose++;if(r>best)best=r}
    if(SET.level!=='coach'){if(!pre){$('rmsg').hidden=true;return}rShow(h,pre);return}
    var dt=SET.detail||'why',rc=tot-mean,cost=Math.round(rc*100)/100;
    h+=dt==='short'?'Win chance <b>'+winPct(win)+'</b>':'Win chance <b>'+winPct(win)+'</b> · best <b class="g">'+sgn(best-tot).replace('.00','')+'</b> · avg cost <b>'+gbp(cost)+'</b>';
    if(dt==='maths')h+='<div class="note">'+win+' of 37 pockets win. You lose '+(rc/tot*100).toFixed(2).replace(/0$/,'')+'% of £'+tot+' on average, because the wheel has 37 pockets but pays as if it had 36.</div>';
    w=rWarn(app.RB,tot);if(dt==='short')w=w.slice(0,1);
    h+=w.map(function(x){return'<div class="note" style="color:var(--red)">⚠ '+x+'</div>'}).join('');
  }
  rShow(h,pre);
}
var RSPT=0;
export function stkKeep(stk){var out=[],keep=app.RCALL;stk.forEach(function(e){var g=e.g||[e],on=g.filter(function(x){return app.RB[x[0]]!==undefined});if(!on.length){return;}if(e.g&&on.length===g.length&&(!e.cb||keep[e.cb])){out.push({g:e.g.slice(),cb:e.cb,tot:e.tot})}else{on.forEach(function(x){out.push(x.slice())})}});
  var used={};out.forEach(function(e){(e.g||[e]).forEach(function(x){used[x[0]]=(used[x[0]]||0)+x[1]})});Object.keys(app.RB).forEach(function(k){if((used[k]||0)<app.RB[k])out.push([k,app.RB[k]-(used[k]||0)])});
  app.RCALL={};out.forEach(function(e){if(e.cb)app.RCALL[e.cb]=(app.RCALL[e.cb]||0)+e.tot});return out}
function rChips(k){var l=[];app.RSTK.forEach(function(e){(e.g||[e]).forEach(function(x){if(x[0]===k)l.push(x[1])})});return fitChips(l,app.RB[k])}
export function renderR(){
  for(var tn=0;tn<=36;tn++){var ce=$('tn'+tn);if(!ce)break;var cov=Object.keys(app.RB).some(function(b){return b==='n'+tn||(b[0]==='m'&&b.slice(1).split('-').map(Number).indexOf(tn)>=0)});ce.setAttribute('stroke',cov?'#e0bf63':'rgba(255,255,255,.5)');ce.setAttribute('stroke-width',cov?'3':'1')}
  var tc=$('tchips');if(tc){var th='';var LK={};function look(v){var c=chipCls(v);if(!LK[c]){var pb=document.createElement('span');pb.className='chip '+c;pb.style.cssText='position:absolute;left:-99px;top:0;width:20px;height:20px';document.body.appendChild(pb);var cs=getComputedStyle(pb);LK[c]={f:cs.backgroundColor,b:cs.borderTopColor,st:cs.borderTopStyle,t:cs.color};pb.remove()}return LK[c]}
    function tchip(x,y,list,a,big?){var v=list.reduce(function(m,q){return Math.max(m,q)},0)||a,L=look(v),rr=big?11:8,lb='£'+a,fs=Math.min(big?8.5:7,(rr*2-3)/(lb.length*.58));th+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+rr+'" fill="'+L.f+'" stroke="'+L.b+'" stroke-width="1.6"'+tDash(L.st)+'/><text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" fill="'+L.t+'" font-size="'+fs.toFixed(1)+'" font-weight="800" text-anchor="middle" dominant-baseline="central">'+lb+'</text>'}
    Object.keys(app.RB).forEach(function(k){if(k[0]==='n'){var q=TPOS[+k.slice(1)];if(q){var cx=180,cy=88,dx=cx-q[0],dy=cy-q[1],d=Math.hypot(dx,dy)||1;tchip(q[0]+dx/d*12,q[1]+dy/d*12,rChips(k),app.RB[k])}}});
    Object.keys(app.RCALL).forEach(function(k){var q=TSEC[k];if(q)tchip(q[0],q[1]+4,[],app.RCALL[k],true)});tc.innerHTML=th}
  var lay=$('lay');lay.querySelectorAll('.ch3s').forEach(function(x){x.remove()});
  if(!lay.hidden){var lr=lay.getBoundingClientRect();Object.keys(app.RB).forEach(function(k){if(k[0]!=='m')return;var xs=0,ys=0,n=0;k.slice(1).split('-').forEach(function(v){var el=lay.querySelector('[data-v="n'+v+'"]');if(!el)return;var b=el.getBoundingClientRect();xs+=b.left+b.width/2-lr.left-lay.clientLeft;ys+=b.top+b.height/2-lr.top-lay.clientTop;n++});if(!n)return;var cx=xs/n,cy=ys/n,ns=k.slice(1).split('-').map(Number),st=(ns.length===3||ns.length===6)&&ns[0]%3===1&&ns.every(function(v,i){return v===ns[0]+i});if(st){var e0=lay.querySelector('[data-v="n'+ns[0]+'"]').getBoundingClientRect();if(lay.classList.contains('hz'))cy=e0.bottom-lr.top-lay.clientTop;else cx=e0.left-lr.left-lay.clientLeft}var ch=document.createElement('span');ch.className='ch3s';ch.innerHTML=stackHTML(rChips(k),20);ch.style.left=cx+'px';ch.style.top=cy+'px';lay.appendChild(ch)})}
  document.querySelectorAll('#lay .cell').forEach(function(el){var k=el.dataset.v,c=el.querySelector('.chw');if(app.RB[k]){if(!c){c=document.createElement('span');c.className='chw';el.appendChild(c)}c.innerHTML=stackHTML(rChips(k),22)}else if(c)c.remove()});rbDraw();
  $('rtot').textContent=gbp(rTotal());fitBars();
  document.querySelectorAll('.rch').forEach(function(b){b.classList.toggle('on',+b.dataset.v===app.RCHIP)});
  $('rhist').innerHTML=app.RHIST.length?app.RHIST.map(function(n){return'<span class="'+ncls(n)+'">'+n+'</span>'}).join(''):'<small class="note" style="margin:0;font-size:11px">No spins yet</small>';
  $('rst').innerHTML='<div><b>'+RS.spins+'</b>spins</div><div><b class="'+netCls(RS.net)+'">'+pmSign(RS.net)+stm(RS.net)+'</b>net</div>'+(function(){var sp=RS.exst?Math.round((RS.sm||0)/RS.exst*100):null;return'<div><b class="'+vbCls(sp)+'">'+(sp===null?'-':sp+'%')+'</b>value bets</div>'})();
  var nb=!rTotal(),lowb=Object.keys(app.RB).some(function(k){return k[0]!=='n'&&k[0]!=='m'&&app.RB[k]<10});var rbk=!app.RSPIN&&nb&&app.WALLET<2,sp=$('rspin');sp.innerHTML=nb?'Sit out':'Spin';if(rbk){sp.innerHTML='Practice'+ARR}sp.classList.toggle('pri',rbk||!nb);sp.dataset.k=rbk?'earn':'rspin';sp.disabled=!rbk&&(app.RSPIN||lowb||rTotal()>app.WALLET);
  document.querySelectorAll('[data-k=rundo],[data-k=rclr]').forEach(function(x){x.disabled=rlShut()||nb});
  document.querySelectorAll('.rch').forEach(function(x){x.disabled=rlShut()||rbk});frBoard(sp,rbk);fire('drawn');
}
var CALLS: Record<string, [string, [string, number][]]>={voisins:['Voisins du zéro',[['m0-2-3',2],['m4-7',1],['m12-15',1],['m18-21',1],['m19-22',1],['m32-35',1],['m25-26-28-29',2]]],
 tiers:['Tiers du cylindre',[['m5-8',1],['m10-11',1],['m13-16',1],['m23-24',1],['m27-30',1],['m33-36',1]]],
 orph:['Orphelins',[['n1',1],['m6-9',1],['m14-17',1],['m17-20',1],['m31-34',1]]],
 zero:['Jeu zéro',[['m0-3',1],['m12-15',1],['n26',1],['m32-35',1]]]};
var RVIEW='grid';
function frBoard(b,broke){if(frOn()){app.Friends.board(b,broke)}}
export function rlShut(){return app.RSPIN||(frOn()&&app.Friends.shut())}
var TPOS={};
var TSEC={};

function placeGroup(list,label,cb?){
  if(rlShut()){return}var tot=0;list.forEach(function(x){tot+=x[1]});
  if(rTotal()+tot>app.WALLET){rCoach('<span class="b">Not enough in the pot for that.</span>');return}
  list.forEach(function(x){app.RB[x[0]]=(app.RB[x[0]]||0)+x[1]});if(cb)app.RCALL[cb]=(app.RCALL[cb]||0)+tot;app.RSTK.push({g:list,cb:cb,tot:tot});renderR();
  rCoach('<b>'+label+'</b>: '+list.length+' bets, £'+tot+' total.');
}
export function rtTap(v){
  var p=v.split(':');
  if(p[0]==='nb'){var i=ORD.indexOf(+p[1]),l: [string, number][]=[];for(var d=-2;d<=2;d++)l.push(['n'+ORD[(i+d+37)%37],app.RCHIP]);placeGroup(l,p[1]+' and neighbours ('+l.map(function(x){return x[0].slice(1)}).join(', ')+')')}
  else{var c=CALLS[p[1]];placeGroup(c[1].map(function(x){return[x[0],x[1]*app.RCHIP]}),c[0],p[1])}
}
export function buildTrack(){
  var W=360,H=176,m=13,R=H/2-m,cx1=m+R,cx2=W-m-R,cy=H/2,L=cx2-cx1,P=2*L+2*Math.PI*R,h='';
  function pos(s){s=((s%P)+P)%P;if(s<L)return[cx1+s,cy-R];s-=L;if(s<Math.PI*R){var a=-Math.PI/2+s/R;return[cx2+R*Math.cos(a),cy+R*Math.sin(a)]}s-=Math.PI*R;if(s<L)return[cx2-s,cy+R];s-=L;var b=Math.PI/2+s/R;return[cx1+R*Math.cos(b),cy+R*Math.sin(b)]}
  h+='<rect x="2" y="2" width="'+(W-4)+'" height="'+(H-4)+'" rx="'+(R+2)+'" fill="#0b3322" stroke="#d9b75f" stroke-width="1.5"/>';
  var off=-L/2-P/74;
  ORD.forEach(function(n,i){var q=pos(off+(i+.5)*P/37);TPOS[n]=q;h+='<g data-k="rt" data-v="nb:'+n+'"><circle cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="10.6" fill="'+(n===0?'#1f8a4c':isRed(n)?'#b3262c':'#1b1b1b')+'" stroke="rgba(255,255,255,.5)" stroke-width="1" id="tn'+n+'"/><text x="'+q[0].toFixed(1)+'" y="'+q[1].toFixed(1)+'" fill="#fff" font-size="9.5" font-weight="800" text-anchor="middle" dominant-baseline="central" pointer-events="none">'+n+'</text></g>'});
  var secs=[['zero','Zéro','4 chips'],['voisins','Voisins','9 chips'],['orph','Orphelins','5 chips'],['tiers','Tiers','6 chips']],bw=(L+64)/4;
  secs.forEach(function(s,i){var x=cx1-32+i*bw;TSEC[s[0]]=[x+bw/2,cy+24];h+='<g data-k="rt" data-v="cb:'+s[0]+'"><rect x="'+(x+3).toFixed(1)+'" y="'+(cy-34)+'" width="'+(bw-6).toFixed(1)+'" height="68" rx="10" fill="rgba(0,0,0,.3)" stroke="rgba(255,255,255,.35)" id="tc'+s[0]+'"/><text x="'+(x+bw/2).toFixed(1)+'" y="'+(cy-5)+'" fill="#f4efe1" font-size="12.5" font-weight="800" text-anchor="middle" pointer-events="none">'+s[1]+'</text><text x="'+(x+bw/2).toFixed(1)+'" y="'+(cy+13)+'" fill="#b5c2b3" font-size="10" text-anchor="middle" pointer-events="none">'+s[2]+'</text></g>'});
  $('tsvg').innerHTML=h+'<g id="tbots" pointer-events="none"></g><g id="tchips" pointer-events="none"></g>';
}
var LAYH=0;
export function setRView(v){if($('lay').offsetHeight)LAYH=$('lay').offsetHeight;RVIEW=v;$('track').style.minHeight=LAYH?LAYH+'px':'';$('lay').hidden=v!=='grid';$('track').hidden=v!=='track';$('rv_grid').setAttribute('aria-pressed',v==='grid');$('rv_track').setAttribute('aria-pressed',v==='track');renderR()}
export function placeR(k){
  if(rlShut()){return}document.querySelectorAll('#lay .hit').forEach(function(e){e.classList.remove('hit')});
  var rroom=app.WALLET-rTotal();if(app.RCHIP>rroom){var rf=[100,25,10,5,2].find(function(c){return c<=rroom});if(rf){app.RCHIP=rf}}
  var amt=app.RCHIP,note='';if(k[0]!=='n'&&k[0]!=='m'&&(app.RB[k]||0)+amt<10)note='Outside bets are £10 minimum. Add another £'+(10-(app.RB[k]||0)-amt)+' before you spin.';
  if(rTotal()+amt>app.WALLET){rCoach('<span class="b">Not enough in the pot for that.</span>');return}
  app.RB[k]=(app.RB[k]||0)+amt;app.RSTK.push([k,amt]);renderR();rCoach(note);
}
function rNet(net){return net?'<b class="'+netCls(net)+'">'+sgn(net)+'</b>':'Break even'}
/* pays the bets on the layout for number n and writes the spin down. Also used on opening, for a spin the app was closed on */
export function rlBook(n){
  var tot=rTotal(),ret=retFor(app.RB,n,SET.partage),net=ret-tot,m=0;for(var q=0;q<=36;q++){m+=retFor(app.RB,q,SET.partage)}var ex=tot-m/37;
  app.WALLET+=ret;saveW();ls('ct_stake',0);RS.spins++;RS.net+=net;RS.st=(RS.st||0)+tot;RS.exst=(RS.exst||0)+tot;RS.sm=(RS.sm||0)+(SET.partage?Object.keys(EVEN).reduce(function(a,k){return a+(app.RB[k]||0)},0):0);RS.ex=(RS.ex||0)+ex;if(app.RB['n'+n]){RS.bull=(RS.bull||0)+1}
  var d=dh();d.sp++;d.sx+=ex;dhSave();RSS++;ls('ct_rs',RS);histRl(n,net,ex);app.RHIST=[n].concat(app.RHIST).slice(0,20);ls('ct_rh',app.RHIST);return net}
/* may these chips be played? Says why not, and asks about a big bet */
export function rOk(){var tot=rTotal();
  var under=Object.keys(app.RB).filter(function(k){return k[0]!=='n'&&k[0]!=='m'&&app.RB[k]<10});
  if(under.length){rCoach('<span class="b">Outside bets (red/black, odd/even, high/low, dozens, columns) are £10 minimum each. Top up '+under.map(bName).join(', ')+'.</span>');return false}
  if(tot>app.WALLET){rCoach('<span class="b">Not enough in the pot.</span>');return false}
  if(SET.level==='coach'&&tot>app.WALLET*.1&&!app.RBOK){panShow(document.querySelector('#s_rp .laywrap'),'Coach',gbp(tot)+' is over 10% of your pot on one spin. The plan is about '+rPlan()+'.','<button class="btn" data-k="rbigok">Keep bet</button><button class="btn pri" data-k="rlow">Lower it</button>');return false}
  return true}
export async function spinR(){
  if(app.RSPIN||!rOk()){return}var tot=rTotal();
  app.RBOK=false;tipClose();rmsgHide();
  if(Date.now()-RSPT<400)return;
  fire('dealing');
  /* no chips down: the wheel spins without you, and only the number is kept */
  var out=!tot;if(!out){coolTick(tot)}var ws=out?[]:rWarn(app.RB,tot),stk0=app.RSTK.map(function(e){return e.g?{g:e.g.slice(),cb:e.cb,tot:e.tot}:e.slice()});
  if(app.RBNEW){rbSync(true)}app.RSPIN=true;if(!out){favNext();app.WALLET-=tot;saveW();app.RLAST={...app.RB}}renderR();
  var n=rnd(37);if(!out){ls('ct_stake',{g:'rl',a:tot,n:n,b:app.RB})}await wheelGo(n,SET.xdrop==='on');rlLand(n,tot,ws,stk0);
}
function rBg(n){if(n===0){return'#1f8a4c'}return isRed(n)?'#b3262c':'#161616'}
/* the wheel turns and the ball lands on n. xd: you drop the ball yourself. still: show the result at once */
export async function wheelGo(n,xd,still?){
  document.querySelectorAll('#lay .hit').forEach(function(e){e.classList.remove('hit')});
  $('rhub').textContent='';$('rhub').style.background='';
  var k=ORD.indexOf(n),st=360/37,jit=(Math.random()-.5)*st*.6;
  WANG=WANG-((WANG%360)+360)%360+360*(SET.anim==='fast'?4:7)+((360-k*st)%360)+jit;
  var w=$('wheel'),dur=SET.anim==='fast'?2.2:4.6;if(still||SET.anim==='off'){dur=0}
  if(dur){var W0=WANG-360*(SET.anim==='fast'?4:7)-((360-k*st)%360)-jit;$('wov').hidden=false;w.style.transition='none';w.style.transform='rotate('+W0+'deg)';w.getBoundingClientRect();
    w.style.transition='transform '+dur+'s cubic-bezier(.12,.6,.08,1)';w.style.transform='rotate('+WANG+'deg)';var bp=ballAnim(dur,k,st,W0,WANG,xd);fire('wheelTurns');
    if(xd){await new Promise(function(r){RSP=r;bp.then(r)})}else{await new Promise(function(r){RSP=r;setTimeout(r,dur*1000+60)})}RSP=null;BALLEND=true;rollStop();$('wskip').textContent='Tap to skip';$('wskip').classList.remove('drop');app.DROPGO=null;app.DROPARM=false;
    $('rhub').textContent=n;$('rhub').style.background=rBg(n);
    await new Promise(function(r){RSP=r;setTimeout(r,SET.anim==='fast'?500:1000)});RSP=null;$('wov').hidden=true}
  else{w.style.transition='none';w.style.transform='rotate('+WANG+'deg)'}
}
/* the ball is on n: pay the bets, say what happened and clear the board. At a shared table without the extras between spins */
export function rlLand(n,tot,ws,stk0){
  var net=0,out=!tot,fr=frOn();
  if(out){app.RHIST=[n].concat(app.RHIST).slice(0,20);ls('ct_rh',app.RHIST)}
  else{net=rlBook(n);psnAdd(net);if(!fr){winBack()}RLR={tot:tot,net:net};haptic(hapNet(net,tot*5));RLOSS=net<0?RLOSS+1:0;if(!fr){evPlay(net,tot)}winSnd(net,document.querySelector('#s_rp .laywrap'),net+tot)}
  $('rres').textContent=n;$('rres').style.background=rBg(n);
  var cell=document.querySelector('#lay [data-v="n'+n+'"]');if(cell)cell.classList.add('hit');
  var lost=0,nl=0,lines=Object.keys(app.RB).map(function(b){var r=retFor({[b]:app.RB[b]},n,SET.partage),d=r-app.RB[b];if(r===0){lost+=app.RB[b];nl++;return null}return bName(b)+' £'+app.RB[b]+': '+(d>0?'<span class="g">+£'+d+'</span>':'half back')}).filter(Boolean);
  if(nl)lines.push('<span class="b">'+(nl===1&&!lines.length?bName(Object.keys(app.RB)[0])+' ':nl+' losing bet'+(nl>1?'s':'')+' ')+'-£'+lost+'</span>');var said=lines.join(' · ');
  var pre='<b>'+n+' '+colName(n)+'.</b> '+(out?'You sat this one out.':rNet(net)+' this spin.')+'<div class="note" style="color:var(--ink)">'+lines+'</div>';
  if(SET.level==='score'&&!out)pre+=ws.length?'<div style="margin-top:4px"><b class="b">Your bet: '+ws.length+' issue'+(ws.length>1?'s':'')+'</b></div>'+ws.map(function(x){return'<div class="note" style="color:var(--red)">✗ '+x+'</div>'}).join(''):'<div style="margin-top:4px"><b class="g">Your bet: sensible ✓</b></div>';
  if(SET.level==='coach'&&!out){
    if(RLOSS>=3)pre+='<div class="note">'+RLOSS+' losses in a row is normal. Even red/black loses about half the time. Keep the same stake.</div>';
    else if(net>=50)pre+='<div class="note">Nice win. Wins don\'t make the next spin any luckier, so don\'t raise your stake.</div>';
    if(n===0&&!SET.partage&&Object.keys(app.RB).some(function(b){return EVEN[b]}))pre+='<div class="note">Zero is how the house wins. Some tables give half back on even-money bets. Ask.</div>';
  }
  var lw=document.querySelector('#s_rp .laywrap'),of=offTake(lw,'.stk,.rbd,#tchips circle'),bots=rbSettle(n);rSweep(n);if(bots){pre+='<div class="note">'+bots+'</div>'}setTimeout(function(){if(app.RBNEW&&!app.RSPIN){rbSync(true);renderR()}},SET.anim==='off'?0:2200*spd());if(rTotal(app.RB)>app.WALLET){app.RB={};app.RCALL={}}app.RSTK=stkKeep(stk0);app.RSPIN=false;RSPT=Date.now();renderR();offSweep(of,lw,'.stk,.rbd,#tchips circle');rCoach(pre);if(!fr){tipAsk(net,document.querySelector('#s_rp .laywrap'))}
}
export function showSideBoxes(){
  var sel=$('sanim'),ks=['pp','top','t3'].filter(function(k){return app.SIDE[k]});
  if(!ks.length||SET.anim==='off'){sel.hidden=true;return}
  sel.className='sanim';sel.innerHTML=ks.map(function(k){return'<div class="sa" data-sk="'+k+'"><div class="sl2">'+{pp:'Pairs',top:'Top 3',t3:'21+3'}[k]+'</div>'+stackHTML(chipsOf('spot',k,app.SIDE[k]),26)+'<div class="rs">…</div></div>'}).join('');
  sel.hidden=false;var tb=$('tbl').getBoundingClientRect(),mr=$('mine').getBoundingClientRect(),bc=document.querySelector('#mine .spot.pl');
  if(bc){sel.classList.add('bes');var br=bc.getBoundingClientRect(),cr=(document.querySelector('#mine .srow.pc .cards')||bc).getBoundingClientRect(),cx=br.left+br.width/2-tb.left-$('tbl').clientLeft,cy=br.top+4-tb.top-$('tbl').clientTop,els=ks.map(function(k){return sel.querySelector('[data-sk="'+k+'"]')});
    els.forEach(function(e,i){e.style.left=(cx+(i-(els.length-1)/2)*46-e.offsetWidth/2)+'px';e.style.top=(cy-e.offsetHeight/2)+'px'})}
  ks.forEach(function(k){var bx=sel.querySelector('[data-sk="'+k+'"]'),st=bx.querySelector('.stk'),p=G.sp&&G.sp[k];if(!p||!st)return;var r=st.getBoundingClientRect(),dx=p[0]-(r.left+r.width/2-tb.left),dy=p[1]-(r.top+r.height/2-tb.top);
    bx.style.animation='none';bx.style.transition='none';bx.style.transform='translate('+dx+'px,'+dy+'px)';bx.style.opacity='.0';bx.getBoundingClientRect();
    bx.style.transition='transform calc(.55s*var(--spd)) cubic-bezier(.3,.7,.3,1),opacity calc(.3s*var(--spd))';bx.style.transform='none';bx.style.opacity='1'});
}
var BALLEND=false;
function cbz(x1,y1,x2,y2){function c(a1,a2,t){return 3*a1*t*(1-t)*(1-t)+3*a2*t*t*(1-t)+t*t*t}return function(x){if(x<=0)return 0;if(x>=1)return 1;var lo=0,hi=1,t=x;for(var i=0;i<30;i++){t=(lo+hi)/2;if(c(x1,x2,t)<x)lo=t;else hi=t}return c(y1,y2,t)}}
var WEASE=cbz(.12,.6,.08,1);

function ballAnim(dur,k,st,W0,W1,xd){
  var res: any,pr=new Promise(function(r){res=r});
  var b=$('ball');if(!b){res();return pr}
  var hb=-1,hp=null,ht=0,hl=false,t0=performance.now(),spins=SET.anim==='fast'?3:5,pd=null,held=null,drop=null,a0=0,dT=0,pk0=0,autoT=null;BALLEND=false;
  function rot(t){return W0+(W1-W0)*WEASE(t)}
  function E(t){return 1-Math.pow(1-t,2.2)}
  function pocket(t){return k*st-90+rot(t)}
  var th0=pocket(.8)+360*spins*E(.8)+(Math.random()*.6-.3)*st;
  rollStart(xd?dur*.55+7.5:dur*.58);app.DROPEARLY=false;app.DROPARM=xd;if(xd){$('wskip').textContent='Tap to drop the ball';$('wskip').classList.add('drop')}
  function land(){if(!hl){hl=true;rollStop();haptic('land')}}
  function put(ang,r){var a=ang*Math.PI/180;b.setAttribute('cx',(r*Math.cos(a)).toFixed(2));b.setAttribute('cy',(r*Math.sin(a)).toFixed(2))}
  function frame(now){
    var tw=BALLEND?1:Math.min(1,(now-t0)/(dur*1000));
    if(BALLEND){put(pocket(1),104);land();res();return}
    if(xd){
      if(!held&&tw>=.55){held={t:now,a:th0-360*spins*E(.55),w:360*spins*2.2*Math.pow(.45,1.2)/(dur*1000)};$('wskip').textContent='Tap to drop the ball';$('wskip').classList.add('drop');
        app.DROPARM=false;app.DROPGO=function(){drop=now;};if(app.DROPEARLY){app.DROPGO=null;drop=now}}
      if(held){
        if(drop&&!dT){clearTimeout(autoT);$('wskip').textContent='Tap to skip';$('wskip').classList.remove('drop');rollStop();a0=held.a-held.w*Math.max(0,performance.now()-held.t);pk0=pocket(tw);dT=((a0-pk0)%360+360)%360;if(dT<120){dT+=360}drop=performance.now()}
        if(!dT){var el=now-held.t;put(held.a-held.w*el,141);requestAnimationFrame(frame);return}
        var u=Math.min(1,(now-drop)/500);if(u>.5&&hb<0){hb=0;haptic('bounce')}
        var eu=1-Math.pow(1-u,2.2),ang=a0-dT*eu+(pocket(tw)-pk0)*eu,r=141-37*u+7*Math.abs(Math.sin(u*Math.PI*2))*(1-u);
        if(u>=1){ang=pocket(tw);r=104;land()}
        put(ang,r);if(u>=1&&tw>=1){res();return}requestAnimationFrame(frame);return}
    }
    var t=tw,free=th0-360*spins*E(t),pk=pocket(t);
    var bl=t<.7?0:t>.9?1:(t-.7)/.2;bl=bl*bl*(3-2*bl);
    var d=((pk-free)%360+540)%360-180;if(t>=.7){if(pd!==null){while(d-pd>180)d-=360;while(pd-d>180)d+=360}pd=d}
    var to=free+d*bl,far=104;
    if(t<.58)far=141;else if(t<.86){var u2=(t-.58)/.28;far=141-37*u2+8*Math.abs(Math.sin(u2*Math.PI*3))*(1-u2)}
    if(t>=.58&&!xd)rollStop();
    if(t>=.58&&t<.86){var bn=Math.floor((t-.58)/.28*3);if(bn>hb){hb=bn;haptic('bounce')}}
    if(t>=.86&&t<1){var pq=Math.round(to/st);if(hp!==null&&pq!==hp&&now-ht>70){ht=now;haptic('tick')}hp=pq}
    if(t>=1)land();
    put(to,far);
    if(t<1)requestAnimationFrame(frame);else res();
  }
  requestAnimationFrame(frame);
  return pr;
}
export function skipSpin(){BALLEND=true;if(RSP){var w=$('wheel');w.style.transition='none';w.style.transform='rotate('+WANG+'deg)';RSP()}}

/* what this area listens for, once the page is there */
export function init() {
ringSetup();
addEventListener('resize',lzoom);
lzoom();
}
