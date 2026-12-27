/* The Practice page: the hub, units, drills, quizzes, Storm and Sudden death. */
import { app } from '../shared/state.svelte.ts';
import { EVEN, Engine, PAY, RK, bestAct, covers, info, isPair, retFor, rv } from '../../rules.js';
import { $, NAME, SET, addCoin, dealSnd, fbOn, fmToast, gbp, haptic, ls, mk, pTxt, rankOf, renderCoins, reward, rnd, sgn, upName, xauto, xclose, xmod } from '../shared/core.ts';
import { NAV, dh, dhSave, show } from '../shell/nav.ts';
import { DAY, WARM, coinMult, curStreak, dayUI, dtStack, goalTick, nudge, pr, warmStep } from '../shell/daily.ts';
import { GOLD, HOT, celebrate, dailyWheel, evCheck, evMult, evUse } from '../shell/events.ts';
import { GS, cH, draw, evMaybe, tl, why } from '../blackjack/blackjack.ts';
import { ORD, RS, adj, bName, ncls, rTotal, rcR } from '../roulette/roulette.ts';
import { seasonSaved } from '../shared/seasons.ts';
import { fmCheck } from '../shared/floor-managers.ts';
import { qRes, qZero } from '../shell/settings.ts';

export var UNITS=[
 {n:'Stiff hands',r:['Dealer 2–6: stand on 13–16. They have to hit and often bust.','Dealer 7–A: hit 13–16 until you reach 17.','Always stand on hard 17 or more.'],k:function(){return ks(['H13','H14','H15','H16','H17'])}},
 {n:'Twelves',r:['12 vs 4, 5, 6: stand.','12 vs 2 or 3: hit. Only a 10-card busts you.','12 vs 7–A: hit.'],k:function(){return ks(['H12'])}},
 {n:'Low totals & doubles',r:function(){return['8 or less: always hit.'].concat(kLines([['H9','9'],['H10','10'],['H11','11']]))},k:function(){return ks(['H8','H9','H10','H11'])}},
 {n:'Soft hands',r:function(){return kLines([['S20','A,9'],['S19','A,8'],['S18','A,7'],['S17','A,6'],['S16','A,5'],['S15','A,4'],['S14','A,3'],['S13','A,2']])},k:function(){return ks(['S13','S14','S15','S16','S17','S18','S19','S20'])}},
 {n:'Pairs',r:function(){return kLines([['P1','A,A'],['P8','8,8'],['P10','10,10'],['P5','5,5'],['P9','9,9'],['P2','2,2'],['P3','3,3'],['P7','7,7'],['P6','6,6'],['P4','4,4']])},k:function(){return ks(['P1','P2','P3','P4','P5','P6','P7','P8','P9','P10'])}},
 {n:'No-peek exceptions',r:function(){return[app.RULES.peek?'This table peeks: the dealer checks for blackjack first, so it never takes your doubles or splits.':'No hole card: a dealer blackjack takes doubles and splits too.'].concat(kLines([['H11','11'],['H10','10'],['P8','8,8'],['P1','A,A']]))},k:function(){return['H11|10','H11|1','H10|10','H10|1','P8|10','P8|1','P1|1','H11|9','P8|9','P1|10']}},
 {n:'Full mix',r:['Everything together, like a real table.','Take your time: right first, fast later.'],k:function(){return ALLK.slice()}}];

function kHard(t){if(t<=8){return[2,6]}if(t<=11){return[[2,7],[3,7],[2,9]][t-9]}return t>=17?[10,7]:[10,t-10]}
function kCards(k){var t=+k.slice(1);if(k[0]==='P'){return[t,t]}return k[0]==='S'?[1,t-11]:kHard(t)}
function kAct(k,u){var c=kCards(k);return bestAct(Engine(u,app.RULES,app.RULES.peek,c).options(c))}
function kLines(ks2){var U=[2,3,4,5,6,7,8,9,10,1],out=[],by={};ks2.forEach(function(x){var g={},ord=[];U.forEach(function(u,i){var a=kAct(x[0],u);if(!g[a]){g[a]=[];ord.push(a)}g[a].push(i)});
  var body=ord.length===1?'always '+NAME[ord[0]].toLowerCase():ord.map(function(a){var rs=[],st=g[a][0],pv=st;g[a].slice(1).concat([99]).forEach(function(i){if(i!==pv+1){rs.push(st===pv?uLbl(U[st]):uLbl(U[st])+'–'+uLbl(U[pv]));st=i}pv=i});return NAME[a].toLowerCase()+' vs '+rs.join(', ')}).join('; ');
  if(by[body]!==undefined){out[by[body]][0].push(x[1])}else{by[body]=out.length;out.push([[x[1]],body])}});
  return out.map(function(o){var l=o[0];return(l.length>1?l.slice(0,-1).join(', ')+' and '+l[l.length-1]:l[0])+': '+o[1]+'.'})}
function uLbl(u){return u===1?'A':String(u)}
function ks(pre){var a=[];[2,3,4,5,6,7,8,9,10,1].forEach(function(u){pre.forEach(function(p){a.push(p+'|'+u)})});return a}
export var PATH={u:0,done:[],plc:0};
export var UNIT=null;

function unitPick(){var U=UNITS[UNIT.u],k=U.k();if(UNIT.u>0&&UNIT.u<6&&rnd(10)<3){var pu=rnd(UNIT.u);k=UNITS[pu].k()}return k[rnd(k.length)]}
export function pathSheet(){var g=NAV.g,o=pathOf(g),P=o.P;xmod('<div class="xh">📘 '+(g==='rl'?'Roulette':'Blackjack')+' units</div><div class="upl">'+o.U.map(function(U,i){var st=P.done.indexOf(i)>=0?'d':i===P.u?'c':'l';
    return'<button class="up '+st+'" data-k="ustart" data-v="'+i+'"><i>'+(st==='d'?'✓':i+1)+'</i><span>'+U.n+'</span>'+(st==='c'?'<em>Next</em>':'')+'</button>'}).join('')+'</div>'+
  (g==='rl'||PATH.plc?'':'<button class="btn" data-k="plcgo" style="width:100%;margin-top:10px">Placement test: skip what you know (15 hands)</button>')+
  '<button class="btn" data-k="xclose" style="width:100%;margin-top:8px">Close</button>')}
export function unitCard(g,i){var U=pathOf(g).U[i],bj=g==='bj';xmod('<div class="xh">Unit '+(i+1)+': '+U.n+'</div><ul class="gl" style="margin:6px 0 10px">'+(typeof U.r==='function'?U.r():U.r).map(function(r){return'<li>'+r+'</li>'}).join('')+'</ul><p class="note" style="margin:0 0 12px">10 '+(bj?'hands':'questions')+'. Get 9 right to pass'+(bj&&i>0&&i<6?'; a few earlier hands are mixed in':'')+'.</p><div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="ubegin" data-v="'+g+'|'+i+'">Begin</button></div>')}
export function unitBegin(g,i){xclose();if(WARM){return}runClear();UNIT={g:g,u:i,n:0,c:0,p:[]};runGo(g)}
function unitAns(ok){if(!inG(UNIT))return;UNIT.n++;UNIT.p.push(ok?1:0);if(ok)UNIT.c++;dayUI()}
export function unitEnd(){var g=UNIT.g,u=UNIT.u,c=UNIT.c,pass=c>=9,o=pathOf(g),U=o.U,P=o.P;UNIT=null;
  var all=false;if(pass){if(!P.done.includes(u)){P.done.push(u);}var nx=0;while(P.done.includes(nx)&&nx<U.length-1){nx++;}P.u=nx;all=P.done.length>=U.length;savePath()}
  var ut=['Almost there','You need 9 to pass. Read the rules and try again.','<div class="row2"><button class="btn" data-k="xclose">Done</button><button class="btn pri" data-k="ustart" data-v="'+u+'">Try again</button></div>'];
  if(all){ut=['🎓 Path complete','Every unit passed. Keep sharp with '+(g==='bj'?'Smart mix':'the mixed quiz')+'.','<button class="btn pri" data-k="xclose" style="width:100%">Done</button>']}else if(pass){ut=['🎉 Unit passed','Next up: '+U[P.u].n+'.','<div class="row2"><button class="btn" data-k="xclose">Done</button><button class="btn pri" data-k="ustart" data-v="'+P.u+'">Next unit</button></div>']}
  xmod('<div class="xh">'+ut[0]+'</div><p><b>'+c+'/10</b> right. '+ut[1]+'</p>'+ut[2]);
  if(pass)celebrate();if(pass)setTimeout(function(){reward(pr(15),'Unit passed',document.querySelector('#xmod .xb'))},300);dayUI()}
export var PLACE=null;

export function plcStart(){if(WARM){xclose();return}xclose();var keys=[];for(var u=0;u<6;u++){var k=UNITS[u].k();keys.push(k[rnd(k.length)],k[rnd(k.length)])}var all=ALLK;for(var i=0;i<3;i++)keys.push(all[rnd(all.length)]);
  runClear();PLACE={g:'bj',i:0,keys:keys,res:{},p:[]};runGo('bj')}
function plcAns(ok){if(!inG(PLACE))return;PLACE.p.push(ok?1:0);var u=Math.floor(PLACE.i/2);if(u<6){var r=PLACE.res[u]=PLACE.res[u]||[0,0];r[1]++;if(ok)r[0]++}PLACE.i++;dayUI()}
export function plcEnd(){var res=PLACE.res;PLACE=null;PATH.plc=1;for(var u=0;u<6;u++){if(res[u]&&res[u][0]===res[u][1]){if(!PATH.done.includes(u))PATH.done.push(u)}else break}PATH.u=0;while(PATH.done.includes(PATH.u)&&PATH.u<6){PATH.u++;}savePath();
  xmod('<div class="xh">📘 Placement done</div><p>'+(PATH.u?'Units 1–'+PATH.u+' done. ':'')+'Start at <b>Unit '+(PATH.u+1)+': '+UNITS[PATH.u].n+'</b>.</p><div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="ustart" data-v="'+PATH.u+'">Go</button></div>');dayUI()}
export var STORM=null;
var SUD=null;

function gateOff(){PTPEND=false;PTG='';ptWaitSet(false)}
export function stormStart(g){xclose();runClear();STORM={g:g,end:Date.now()+180000,n:0,c:0,combo:0,coins:0};runGo(g);stormTick(STORM)}
function stormTick(s){if(STORM!==s){return}if(NAV.g!==s.g||NAV.v!=='prac'||PTW||!$('xmod').hidden){s.end+=250;setTimeout(stormTick,250,s);return}var left=Math.max(0,s.end-Date.now());dayUI();if(left<=0){stormEnd();return}setTimeout(stormTick,250,s)}
function stormAns(ok){var s=inG(STORM);if(!s){return false}var bj=s.g==='bj',tb=document.querySelector((bj?'#s_bd':'#s_rq')+' .dtbl');s.n++;if(ok){s.c++;s.combo++;s.coins+=pr(2);if(s.combo%5===0)s.end+=5000}else{s.combo=0;s.end-=10000}
  fbOn(bj?'fbw':'qfbw',!ok);tb.classList.remove('fg','fr');void tb.offsetWidth;tb.classList.add(ok?'fg':'fr');setTimeout(function(){if(STORM===s){if(bj){newDrill();drShow()}else{newQ()}}},ok?220:1300);dayUI();return true}
function pbSave(k,g,v){k=pbKey(k,g);var best=app.PB[k]||0;if(v>best){app.PB[k]=v;ls('ct_pb',app.PB);return' · <b style="color:var(--gold)">New best!</b>'}return' · Best '+best}
function stormEnd(){var s=STORM,bt;STORM=null;if(s.g==='bj'){var dst=dh();dst.st=Math.max(dst.st||0,s.c);dhSave()}if(s.c>(app.PB[pbKey('storm',s.g)]||0))celebrate();bt=pbSave('storm',s.g,s.c);fbOn('fbw',false);fbOn('qfbw',false);
  xmod('<div class="xh">⚡ Storm over</div><p><b>'+s.c+'</b> right out of '+s.n+bt+'</p><p class="note" style="margin:0 0 12px">Coins earned: '+gbp(s.coins)+'</p><div class="row2"><button class="btn" data-k="xclose">Done</button><button class="btn pri" data-k="stormgo" data-v="'+s.g+'">Again</button></div>');
  if(s.coins)setTimeout(function(){reward(s.coins,'Storm',document.querySelector('#xmod .xb'))},300);dayUI()}
export function sudStart(g){xclose();runClear();SUD={g:g,run:0,lives:3};runGo(g)}
function sudAns(ok){var d=inG(SUD);if(!d){return}if(ok)d.run++;else d.lives--;dayUI();if(d.lives<=0){setTimeout(function(){if(SUD===d)sudEnd()},900)}}
function sudEnd(){var d=SUD;SUD=null;fbOn('fbw',false);fbOn('qfbw',false);
  xmod('<div class="xh">💀 '+(d.lives>0?'Run over':'Out of lives')+'</div><p>Run: <b>'+d.run+'</b> right'+pbSave('sudden',d.g,d.run)+'</p><div class="row2"><button class="btn" data-k="xclose">Done</button><button class="btn pri" data-k="sudgo" data-v="'+d.g+'">Again</button></div>');dayUI()}
export function lockPick(){xmod('<div class="xh">🔒 Lock the dealer card</div><p>Every hand will be against this card.</p><div class="kb" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">'+[2,3,4,5,6,7,8,9,10,1].map(function(u){return'<button class="btn" data-k="lockset" data-v="'+u+'" style="padding:12px 0;font-weight:800">'+(u===1?'A':u)+'</button>'}).join('')+'</div><button class="btn" data-k="xclose" style="width:100%;margin-top:10px">Cancel</button>')}
/* ---------- Practice: a hub, then one run at a time ---------- */
export var SETS={bj:null,rl:null};
/* the set of 10 in progress in each game */
export var RPATH={u:0,done:[]};

var RUNITS=[
 {n:'Payouts',m:'pay',r:function(){return['Straight 35 to 1, split 17, street 11, corner 8, six line 5.','Dozens and columns 2 to 1. Red, odd and high 1 to 1.','Add up the wins, then take off the bets that lost.',SET.partage?'Zero gives half back on 1 to 1 bets.':'Zero loses every 1 to 1 bet.']}},
 {n:'Odds',m:'odds',r:['A bet\'s chance is its numbers out of 37.','One number 2.7%, a dozen 32.4%, red 48.6%.','A bet with fewer numbers pays more, but wins less often.']},
 {n:'Check the croupier',m:'croup',r:['Work out each winning chip, then add them up.','A chip on a line or corner covers every number it touches.','Your stake stays yours, so don\'t count it as winnings.']},
 {n:'Call bets',m:'call',r:['Neighbours: a number and 2 each side, 5 chips.','Voisins: 17 numbers round zero, 9 chips.','Tiers: the 12 opposite, 6 chips. Orphelins: the 8 left, 5 chips.']},
 {n:'Full quiz',m:'mix',r:['Everything together, like a real table.','Take your time: right first, fast later.']}];
var DRILLS={bj:[['smart','Smart mix',['A','8']],['all','Real mix',['K','5']],['hard','Hard',['10','6']],['soft','Soft',['A','7']],['pairs','Pairs',['8','8']],['nopeek','No peek',['?','10']],['lock','Dealer card',['6']],['weak','Mistakes']],
 rl:[['mix','Mixed quiz','32'],['pay','Payouts','35:1'],['odds','Odds','2.7%'],['croup','Croupier','£?'],['call','Call bets','9 chips'],['weak','Mistakes']]};
export function inG(x){return x&&x.g===NAV.g?x:null}
export function special(){return WARM||inG(UNIT)||inG(PLACE)||inG(STORM)||inG(SUD)}
export function setFull(){var s=SETS[NAV.g];return!special()&&s&&s.n>=10}
function drillMode(g){return!WARM&&![UNIT,PLACE,STORM,SUD].some(function(x){return x&&x.g===g})&&SETS[g]?SETS[g].m:g==='bj'?'smart':'mix'}
export function pathOf(g){return g==='rl'?{U:RUNITS,P:RPATH}:{U:UNITS,P:PATH}}
function savePath(){ls('ct_path',PATH);ls('ct_rpath',RPATH)}
/* mistakes: blackjack hands due again, roulette questions not yet right 3 times running */
function mistakes(g){if(g==='rl'){return Object.keys(RQW).filter(function(k){return RQW[k][1]>0&&RQW[k][2]<3}).sort(function(a,b){return RQW[b][1]-RQW[a][1]})}
  var td=today();return weakKeys().filter(function(k){return SR[k].d<=td}).sort(function(a,b){return SR[b].m-SR[a].m})}
function keyLabel(k){var p=k.split('|'),n=+p[0].slice(1),t=p[0][0];return(t==='P'?uLbl(n)+','+uLbl(n):(t==='S'?'Soft ':'Hard ')+(n===8?'≤8':n===17&&t==='H'?'17+':n))+' vs '+uLbl(+p[1])}
export function runClear(){UNIT=PLACE=STORM=SUD=null}
function runGo(g){NAV.g=g;NAV.v='prac';show();gateOff();fbOn('fbw',false);fbOn('qfbw',false);if(g==='bj'){newDrill();drShow();dealSnd()}else{Q=null;newQ()}PQ.t=Date.now();dayUI();haptic('tap')}
export function saveSets(){ls('ct_setc',SETS)}
export function begin(g,m,u?){runClear();SETS[g]={m:m,u:u||0,n:0,c:0,coins:0,p:[]};saveSets();runGo(g)}
export function runStop(){if(inG(STORM)){stormEnd();return}if(inG(SUD)){sudEnd();return}runClear();SETS[NAV.g]=null;saveSets();fbOn('fbw',false);fbOn('qfbw',false);dayUI()}
function setTick(ok,coins){var g=NAV.g,s=SETS[g];if(special()||!s||s.n>=10){return}s.n++;s.p.push(ok?1:0);if(ok){s.c++;s.coins+=coins}saveSets();dayUI();if(s.n>=10){setTimeout(function(){setPop(g)},900)}}
export function setPop(g){var s=SETS[g];if(!s||s.n<10||s.pop){return}s.pop=1;var n=mistakes(g).length;
  xauto('<div class="xh">'+drillName(g)+' done</div><p><b>'+s.c+'/10</b> right · +'+gbp(s.coins)+'</p>'+(n?'<p class="note" style="margin:0 0 8px">'+n+(n===1?' mistake':' mistakes')+' left to fix.</p>':'')+'<div class="row2"><button class="btn" data-k="setdone" data-v="'+g+'">Back to Practice</button><button class="btn pri" data-k="setagain" data-v="'+g+'">Go again</button></div>')}
function drillName(g){var s=SETS[g],m=drillMode(g);if(m==='weak'){return'Fix mistakes'}if(m==='lock'){return'Dealer shows '+uLbl(s.u)}return DRILLS[g].find(function(x){return x[0]===m})[1]}
function pbKey(k,g){return g==='rl'?'r'+k:k}
export function chalPop(k){var g=NAV.g,b=app.PB[pbKey(k,g)],st=k==='storm';xmod('<div class="xh">'+(st?'⚡ Storm':'💀 Sudden death')+'</div><p>'+(st?'3 minutes. Answer as many as you can.':'No timer. 3 wrong answers and the run ends.')+'</p>'+(st?'<p class="note" style="margin:0 0 12px">Right answers move on instantly. Every 5 in a row adds 5 seconds. A wrong answer costs 10 seconds.'+(b?' Best: '+b+'.':'')+'</p>':b?'<p class="note">Best run: '+b+'</p>':'')+'<div class="row2"><button class="btn" data-k="xclose">Cancel</button><button class="btn pri" data-k="'+(st?'stormgo':'sudgo')+'" data-v="'+g+'">Start</button></div>')}
/* the slim bar during a run */
function pips(p,n){for(var h='',i=0;i<n;i++){h+='<i class="'+(i<p.length?(p[i]?'y':'n'):i===p.length?'c':'')+'"></i>'}return'<span class="ppips">'+h+'</span>'}
function runBar(){var u=inG(UNIT),s=inG(STORM),d=inG(SUD),t,x;
  if(WARM){t='Warm-up';x=pips(WARM.p,13)}else if(u){t='Unit '+(u.u+1)+': '+pathOf(u.g).U[u.u].n;x=pips(u.p,10)}else if(inG(PLACE)){t='Placement';x=pips(PLACE.p,PLACE.keys.length)}
  else if(s){var l=Math.ceil(Math.max(0,s.end-Date.now())/1000);t='⚡ Storm';x='<span class="prun'+(l<=10?' hot':'')+'">'+Math.floor(l/60)+':'+('0'+l%60).slice(-2)+' · '+s.c+' right</span>'}
  else if(d){var v=Math.max(0,d.lives);t='💀 Sudden death';x='<span class="prun">'+'❤'.repeat(v)+'<span style="opacity:.3">'+'❤'.repeat(3-v)+'</span> · '+d.run+' right</span>'}
  else{t=drillName(NAV.g);x=pips(SETS[NAV.g].p,10)}
  return(WARM?'':'<button class="pstop" data-k="prstop" aria-label="Stop">✕</button>')+'<span class="pttl"><b>'+t+'</b>'+x+'</span>'+(HOT>0?'<span class="dhot">🔥×2 · '+HOT+'</span>':'')+(GOLD?'<span class="dhot" style="color:#ffd76a">✨×5</span>':'')+goalRing()}
function goalRing(){var c=DAY.cd===today()?DAY.cnt:0,g=DAY.goal;return'<span class="dring" style="--p:'+Math.min(1,c/g)+'"><i></i><b>'+Math.min(c,g)+'/'+g+'</b></span>'}
/* the hub */
function coinSum(){return app.PCOINS.reduce(function(t,c){return t+c.a},0)}
export function bankCoins(from?){var a=coinSum();if(!a){return}app.PCOINS=[];ls('ct_coins',app.PCOINS);renderCoins();reward(a,'Coins',from);pracUI()}
function pcard(r,i){return'<span class="pkc'+(r==='?'?' bk':i%2?' r':'')+'">'+(r==='?'?'':r)+'</span>'}
function pcards(l){return l.map(pcard).join('')}
function hubHero(g,mis){var n=mis.length,bj=g==='bj',t=n?'Fix '+n+(n===1?' mistake':' mistakes'):bj?'Smart mix':'Mixed quiz',s=n?mis.slice(0,2).map(bj?keyLabel:String).join(', ')+(n>2?' and more':''):bj?'Weak spots and tricky hands':'Payouts, odds and call bets',
  a=bj?'<span class="fan">'+pcards(n?kCards(mis[0].split('|')[0]).map(uLbl):['A','8'])+'</span>':'<span class="fan"><span class="ball rd">32</span></span>';
  return'<button class="phero" data-k="prgo" data-v="'+(n?'weak':bj?'smart':'mix')+'">'+a+'<b>'+t+'</b><small>'+s+'</small><span class="go">Start 10 '+(bj?'hands':'questions')+'</span></button>'}
function hubHTML(){var g=NAV.g,o=pathOf(g),U=o.U,P=o.P,all=P.done.length>=U.length,mis=mistakes(g),s=curStreak(),m=coinMult(),wait=coinSum();
  return'<div class="phg">'+goalRing()+'<span class="gt">'+(wait?'<button class="pcol" data-k="bank" aria-label="Collect your coins">Collect '+gbp(wait).replace('.00','')+'</button>':'today')+'</span><span class="dst1'+(DAY.last===today()?' on':'')+'">🔥 '+s+(s===1?' day':' days')+'</span>'+(m>1?'<span class="dmul">×'+m+(Date.now()<DAY.dbl?' ⏱':'')+'</span>':'')+'</div>'+hubHero(g,mis)+
  '<div class="phb lrn"><h3>Learn<button data-k="path">All units</button></h3><button class="prw" data-k="'+(all?'path':'ustart')+'" data-v="'+P.u+'"><span>'+(all?'Path complete':U[P.u].n)+'<small>'+(all?'Tap to go over any unit':'Unit '+(P.u+1)+' of '+U.length)+'</small></span><i class="pdots">'+U.map(function(_,i){return'<i class="'+(P.done.includes(i)?'d':i===P.u?'c':'')+'"></i>'}).join('')+'</i></button></div>'+
  '<div class="phb drl"><h3>Drill</h3><div class="ptg'+(g==='rl'?' p3':'')+'">'+DRILLS[g].filter(function(x){return x[0]!=='nopeek'||!app.RULES.peek}).map(function(x){var w=x[0]==='weak';return'<button class="ptl" data-k="prgo" data-v="'+x[0]+'"'+(w&&!mis.length?' disabled':'')+'><span class="n">'+(w?mis.length||'✓':g==='bj'?pcards(x[2]):x[2])+'</span>'+x[1]+'</button>'}).join('')+'</div></div>'+
  '<div class="phb chl"><h3>Challenge</h3><div class="ptg two2">'+[['storm','Storm','3 minutes'],['sudden','Sudden death','3 lives']].map(function(x){var b=app.PB[pbKey(x[0],g)];return'<button class="prw" data-k="prgo" data-v="'+x[0]+'"><span>'+x[1]+'<small>'+x[2]+'</small></span>'+(b?'<em>Best '+b+'</em>':'')+'</button>'}).join('')+'</div></div>'}
export function pracUI(){var sec=$(NAV.g==='bj'?'s_bd':'s_rq'),on=!!(special()||SETS[NAV.g]),el=sec.querySelector(on?'.drow':'.phub'),h=on?runBar():hubHTML();sec.classList.toggle('ishub',!on);if(el.pcHtml!==h){el.pcHtml=h;el.innerHTML=h}}
var NPK=['H11|10','H11|1','H10|10','H10|1','P8|10','P8|1','P1|1'];
export function wkStat(pre){var n=0,m=0;Object.keys(WK).forEach(function(k){if(pre.some(function(p){return k.indexOf(p+'|')===0})){n+=WK[k][0];m+=WK[k][1]}});return[n,n?(n-m)/n:0]}
export function mastPct(){var c=0;ALLK.forEach(function(k){if(mastered(k))c++});return c/ALLK.length}
/** icon, name, what to do, and whether it is done
    @type {any[][]} */
export const BADGES: any[][]=[
 ['🌱','First steps','10 right answers in Practice',function(){return DS.c+RQ.c>=10}],
 ['🔟','Keep the 20','Never split 10s, 20 times',function(){var s=wkStat(['P10']);return s[0]-Math.round(s[0]*(1-s[1]))>=20}],
 ['🪨','Stiff upper lip','100 hands of 12–16 at 90%+',function(){var s=wkStat(['H12','H13','H14','H15','H16']);return s[0]>=100&&s[1]>=.9}],
 ['🂡','Soft touch','50 soft hands at 90%+',function(){var s=wkStat(['S13','S14','S15','S16','S17','S18','S19','S20']);return s[0]>=50&&s[1]>=.9}],
 ['✂️','Pair master','50 pairs at 90%+',function(){var s=wkStat(['P1','P2','P3','P4','P5','P6','P7','P8','P9','P10']);return s[0]>=50&&s[1]>=.9}],
 ['🂠','No-peek pro','All no-peek plays mastered',function(){return NPK.every(mastered)}],
 ['📗','Chart 25%','A quarter of the chart mastered',function(){return mastPct()>=.25}],
 ['📘','Chart 50%','Half the chart mastered',function(){return mastPct()>=.5}],
 ['🏆','Chart master','The whole chart mastered',function(){return mastPct()>=1}],
 ['🎓','Path complete','All 7 units passed',function(){return PATH.done.length>=7}],
 ['⚡','Storm 20','20 right in one Storm',function(){return(app.PB.storm||0)>=20}],
 ['🌩️','Storm 40','40 right in one Storm',function(){return(app.PB.storm||0)>=40}],
 ['💀','Survivor','A 25-hand Sudden death run',function(){return(app.PB.sudden||0)>=25}],
 ['🎯','Payout pro','10 roulette payouts in a row',function(){return(RQ.pbs||0)>=10}],
 ['🔥','Week streak','7 days in a row',function(){return DAY.best>=7}],
 ['🌕','Month streak','30 days in a row',function(){return DAY.best>=30}],
 ['🃏','Regular','500 hands in Play',function(){return GS.hands>=500}],
 ['🎰','High mileage','2,000 hands in Play',function(){return GS.hands>=2000}],
 ['🎡','Wheel watcher','500 roulette spins',function(){return RS.spins>=500}],
 ['💯','Sharp','95% right moves over 200+ Play hands',function(){return GS.hands>=200&&GS.dec>0&&GS.ok/GS.dec>=.95}],
 ['🧠','Scholar','1,000 right answers in Practice',function(){return DS.c+RQ.c>=1000}],
 ['🌶️','Hot hand','50 right in a row in Practice',function(){return Math.max(DS.bs||0,RQ.bs||0)>=50}],
 ['💰','Bankroll','Grow your pot to £1,000',function(){return app.WALLET>=1000}],
 ['💎','High roller','Grow your pot to £5,000',function(){return app.WALLET>=5000}],
 ['🌟','Season streak','100 days in a row',function(){return DAY.best>=100}],
 ['♠️','Natural','25 blackjacks dealt to you in Play',function(){return(GS.bj||0)>=25}],
 ['🎱','Bullseye','Win a single-number roulette bet',function(){return(RS.bull||0)>=1}],
 ['🧊','Cool head','50 hands or spins in a row at 7.5% of your pot or less',function(){return(GS.coolb||0)>=50}],
 ['🤝','Good tipper','Tip the dealer 10 times',function(){return(GS.tips||0)>=10}],
 ['🎟️','Lucky dip','Win £25 or more from a random event',function(){return!!GS.lucky}],
 ['☃️','Merry Christmas','Open the app from 1 Dec to 5 Jan',function(){return!!ls('ct_xday')}],
 ['👼','Snow angel','Clear a whole table of snow by finger',function(){return!!seasonSaved('christmas').ang}],
 ['🏔️','Avalanche','Shake your phone to clear the snow',function(){return!!seasonSaved('christmas').ava}],
 ['🙄','Bah humbug','Turn off Seasonal effects in Settings',function(){return!!seasonSaved('christmas').hum}]];


export function badgeCheck(){if(!app.BGOT)app.BGOT=ls('ct_bdg')||[];var now=Date.now();if(now-app.BCT<800)return;app.BCT=now;
  BADGES.forEach(function(b){var got=false;try{got=b[3]()}catch(e){}if(got&&!app.BGOT.includes(b[1])){app.BGOT.push(b[1]);ls('ct_bdg',app.BGOT);var t=document.createElement('div');t.className='dtoast fmt';t.style.borderColor='var(--gold)';t.style.color='var(--gold)';t.innerHTML=fmToast('Badge: '+b[0]+' '+b[1],'wow');document.body.appendChild(t);dtStack(t);setTimeout(function(){t.remove()},2800);haptic('win')}});fmCheck()}
/* croupier payout drill */
export var QKEY='';

export function qkSet(v){QKEY=v}
function qShort(t){var a='What does ',b=' pay?',c='Chance that ',d=' wins on one spin?';if(t.startsWith(a)&&t.endsWith(b)&&t.length>=a.length+b.length){return t.slice(a.length,-b.length)+' payout'}if(t.startsWith(c)&&t.endsWith(d)&&t.length>=c.length+d.length){return t.slice(c.length,-d.length)+' chance'}return t}
function croupQ(){var n=1+rnd(36),p=rcR(n),bets=[],used={};
  var opts=[['n'+n,35]];var nb=[];for(var q=1;q<=36;q++)if(adj(n,q))nb.push(q);
  if(nb.length){var o=nb[rnd(nb.length)];opts.push(['m'+Math.min(n,o)+'-'+Math.max(n,o),17])}
  var cl=p.c===2?1:p.c,rr=p.r<12?p.r:p.r-1,b0=3*rr-2+cl;opts.push(['m'+[b0,b0+1,b0+3,b0+4].join('-'),8]);
  opts.push(['m'+[3*p.r-2,3*p.r-1,3*p.r].join('-'),11]);
  var k=1+rnd(3);shuffle(opts).slice(0,k).forEach(function(x){bets.push([x[0],[2,2,5,5,10][rnd(5)]*(1+rnd(2)),x[1]])});
  var win=bets.reduce(function(s,x){return s+x[1]*x[2]},0);
  var check=rnd(10)<3,paid=check?(rnd(2)?win:win-[2,5,10][rnd(3)]):0;
  var html='<div class="qbets">'+bets.map(function(x){return'<span>£'+x[1]+' '+bName(x[0])+'</span>'}).join('')+'</div>Ball lands on <span class="ball '+ncls(n)+'">'+n+'</span>';
  var exp=bets.map(function(x){return bName(x[0])+': £'+x[1]+' × '+x[2]+' = £'+x[1]*x[2]}).join('<br>')+'<br><b>Winnings: £'+win+'</b> (your stakes stay on the table).';
  if(check)return{html:html+'<div style="margin-top:8px"><b>Croupier pays you £'+paid+'. Right?</b></div>',opts:['✓ Correct','✗ Short'],ans:paid===win?'✓ Correct':'✗ Short',exp:exp,cat:'pay',key:'Check the croupier'};
  return{html:html+'<div style="margin-top:8px"><b>Winnings you should get?</b></div>',kp:true,ans:String(win),exp:exp,cat:'pay',key:'Picture bets'}}
function callQ(){var t=rnd(4);
  if(t===0){var C: [string, number][]=[['Voisins du zéro',9],['Tiers du cylindre',6],['Orphelins',5],['Jeu zéro',4],['Neighbours of a number',5]],x=C[rnd(C.length)],u=[2,5][rnd(2)],a=x[1]*u,o=shuffle([a,a+u,a-u,a+2*u].filter(function(v,i,s){return v>0&&s.indexOf(v)===i})).slice(0,4);if(o.indexOf(a)<0)o[0]=a;
    return{html:'<b>'+x[0]+' at £'+u+' a chip. Total stake?</b>',opts:shuffle(o).map(function(v){return'£'+v}),ans:'£'+a,exp:x[0]+' uses '+x[1]+' chips, so £'+u+' × '+x[1]+' = £'+a+'.',cat:'call',key:x[0]+' stake'}}
  if(t===1){var i=rnd(37),n=ORD[i],nb=[-2,-1,0,1,2].map(function(d){return ORD[(i+d+37)%37]}),wr=function(){var j=rnd(37);return[-2,-1,0,1,2].map(function(d){return ORD[(j+d+37)%37]}).join('-')},right=nb.join('-'),o2=[right];while(o2.length<4){var w=wr();if(o2.indexOf(w)<0&&w.indexOf('-'+n+'-')<0)o2.push(w)}
    return{html:'<b>Neighbours of '+n+' (2 each side on the wheel)?</b>',opts:shuffle(o2),ans:right,exp:'On the wheel '+n+' sits between '+nb[1]+' and '+nb[3]+'. The 5-number bet is '+nb.join(', ')+'.',cat:'call',key:'Neighbours'}}
  var n2=rnd(37),sec=secOf(n2);
  return{html:'<b>Which sector is '+n2+' in?</b>',opts:['Voisins','Tiers','Orphelins'],ans:sec,exp:n2+' is in '+sec+'. Voisins: 22 to 25 round zero. Tiers: 27 to 33 opposite. Orphelins: the two gaps between.',cat:'call',key:'Sectors'}}
function secOf(n){var V=[22,18,29,7,28,12,35,3,26,0,32,15,19,4,21,2,25],T=[27,13,36,11,30,8,23,10,5,24,16,33];return V.indexOf(n)>=0?'Voisins':T.indexOf(n)>=0?'Tiers':'Orphelins'}
function kpHTML(){return'<div class="kpd"><div class="kpv" id="kpv">£'+(QKEY||'')+'</div>'+[1,2,3,'⌫',4,5,6,0,7,8,9,'OK'].map(function(k){return'<button class="btn'+(k==='OK'?' pri':'')+'" data-k="qkey" data-v="'+k+'">'+k+'</button>'}).join('')+'</div>'}
// ---------- weak-spot tracking
export var WK=ls('ct_wk')||{};
export var SR=ls('ct_sr')||{};

var SRI=[0,1,3,7,14];
export function today(){var d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/86400000)}
var ALLK=(function(){var a=[],ups=[2,3,4,5,6,7,8,9,10,1];ups.forEach(function(u){for(var t=8;t<=17;t++)a.push('H'+t+'|'+u);for(t=13;t<=20;t++)a.push('S'+t+'|'+u);for(t=1;t<=10;t++)a.push('P'+t+'|'+u)});return a})();
function srRec(k,ok){var e=SR[k]||(SR[k]={b:0,d:0,n:0,m:0}),td=today();e.n++;
  if(!ok){e.m++;e.b=0;e.d=td}else if(e.d<=td){e.b=Math.min(4,e.b+1);e.d=td+SRI[e.b]}
  ls('ct_sr',SR)}
function srDue(){var td=today();return Object.keys(SR).filter(function(k){return SR[k].d<=td&&(SR[k].b>0||SR[k].m>0)})}
function srUnseen(){return ALLK.filter(function(k){return!SR[k]})}
export function mastered(k){return SR[k]&&SR[k].b>=2}
function cellKey(vals,up){
  var h=0,a=false;vals.forEach(function(v){h+=v;if(v===1)a=true});var s=a&&h+10<=21,t=s?h+10:h;
  if(vals.length===2&&vals[0]===vals[1])return'P'+vals[0]+'|'+up;
  if(s)return t>=13&&t<=20?'S'+t+'|'+up:null;
  if(t<=8)return'H8|'+up;if(t>=17)return'H17|'+up;return'H'+t+'|'+up;
}
export function rec(vals,up,a,o,bst){
  var k=cellKey(vals,up);if(!k)return;var e=WK[k]||(WK[k]=[0,0,0]);
  e[0]++;if(a!==bst&&o[bst]-o[a]>=.005){e[1]++;e[2]=0}else e[2]++;
  srRec(k,!(a!==bst&&o[bst]-o[a]>=.005));var de=dh();de.bn++;if(!(a!==bst&&o[bst]-o[a]>=.005))de.bc++;de.bx+=Math.max(0,o[bst]-o[a])*10;dhSave();
  ls('ct_wk',WK);app.chartDirty=true;
}
function weakKeys(){return Object.keys(SR).filter(function(k){return SR[k].m>0&&SR[k].b<2&&WK[k]})}
// ---------- blackjack practice (drill)
(function(){var sc=ls('ct_setc')||{};if(sc.n){sc={bj:{m:'smart',u:0,n:sc.n,c:sc.c,coins:sc.coins,p:Array.from({length:sc.n},function(_,i){return i<sc.c?1:0})}}}/* older versions saved one set for both games */['bj','rl'].forEach(function(g){var x=sc[g];if(x&&x.n<10&&Array.isArray(x.p)&&DRILLS[g].some(function(d){return d[0]===x.m})){SETS[g]=x}})})();export var DS={c:0,n:0,st:0,cost:0,...ls('ct_t')};

export function drEval(){var v=app.DR.p.map(function(c){return rv(c.r)});app.DR.o=Engine(rv(app.DR.d.r),app.RULES,app.RULES.peek,v).options(v);app.DR.best=bestAct(app.DR.o)}
function margin(o){var a=[];for(var k in o)a.push(o[k]);a.sort(function(x,y){return y-x});return a.length>1?a[0]-a[1]:1}
function genFromKey(k){
  var p=k.split('|'),t=p[0][0],n=+p[0].slice(1),up=+p[1],a,b;
  if(t==='P'){a=b=n}else if(t==='S'){a=1;b=n-11}
  else if(n<=8){var q=[[2,6],[3,5],[2,5]][rnd(3)];a=q[0];b=q[1]}
  else if(n>=17){a=10;b=7}
  else{do{a=2+rnd(9);b=n-a}while(b<2||b>10||a===b)}
  return{p:[mk(rankOf(a)),mk(rankOf(b))],d:mk(rankOf(up))};
}
function rndUp(){return rv(RK[rnd(13)])}
var RECENT=[];
export function newDrill(){PTPEND=false;var LOCKU=SETS.bj?SETS.bj.u:0;
  if(UNIT&&UNIT.g==='bj'){app.DR=genFromKey(unitPick());drEval();return}
  if(PLACE){app.DR=genFromKey(PLACE.keys[Math.min(PLACE.i,PLACE.keys.length-1)]);drEval();return}
  var m=drillMode('bj'),tries=0;
  if(m==='weak'){var wk=mistakes('bj');if(!wk.length){wk=weakKeys()}wk=wk.filter(function(k){return RECENT.indexOf(k)<0});if(wk.length){app.DR=genFromKey(wk[rnd(Math.min(wk.length,4))]);drEval();return}m='smart'}/* no mistake to repeat yet: fill the set from the smart mix */
  if(m==='lock'&&LOCKU){var lk=ALLK.filter(function(k){return+k.split('|')[1]===LOCKU&&k!=='H17|'+LOCKU&&k!=='H8|'+LOCKU});var ld=lk.filter(function(k){return SR[k]&&SR[k].d<=today()&&RECENT.indexOf(k)<0});var pk=ld.length&&rnd(2)?ld[rnd(ld.length)]:lk[rnd(lk.length)];app.DR=genFromKey(pk);drEval();return}
  if(m==='smart'){var du=srDue().filter(function(k){return RECENT.indexOf(k)<0}),un=srUnseen(),r=rnd(100);
    if(du.length&&r<65){du.sort(function(a,b){return SR[a].b-SR[b].b});var pick=du[rnd(Math.min(du.length,4))];app.DR=genFromKey(pick);drEval();return}
    if(un.length&&r<85){app.DR=genFromKey(un[rnd(un.length)]);drEval();return}m='tricky'}
  if(m==='nopeek'){var nk=['H11|10','H11|1','P8|10','P8|1','P1|1','H10|10','H10|1','H11|9','P8|9','P1|10'];app.DR=genFromKey(nk[rnd(nk.length)]);drEval();return}
  if(m==='pairs'){app.DR=genFromKey('P'+(1+rnd(10))+'|'+rndUp());drEval();return}
  if(m==='soft'){app.DR=genFromKey('S'+(13+rnd(8))+'|'+rndUp());drEval();return}
  do{
    var t;app.DR=({p:[mk(RK[rnd(13)]),mk(RK[rnd(13)])],d:mk(RK[rnd(13)])});t=info(app.DR.p);if(t.t===21)continue;
    drEval();var pr=isPair(app.DR.p);
    if(m==='hard'){if(t.soft||pr||t.t<8||(t.t>=17&&rnd(3)))continue;break}
    if(m!=='tricky')break;
    if(!t.soft&&!pr&&(t.t<=8||t.t>=17))continue;if(t.soft&&t.t>=20)continue;
    if(margin(app.DR.o)<.25||app.DR.best==='D'||app.DR.best==='P')break;
  }while(++tries<400);
}
export var PQ={t:Date.now(),lk:false,amt:null};

export var PTW=false;

export function ptWaitSet(on){PTW=on;document.body.classList.toggle('ptwait',on);document.querySelectorAll('#s_bd .dtbl,#s_rq .dtbl').forEach(function(t){var o=t.querySelector('.ptgo');if(!o){o=document.createElement('button');o.className='ptgo';o.dataset.k='ptgo';t.appendChild(o)}o.hidden=!on;if(on){o.innerHTML='<span class="tap">👆</span><span class="t">'+(((special()||SETS[NAV.g]||{}).p||[]).length?'Resume':'Tap when you\'re ready')+'</span><span class="s">The clock starts when you tap.</span>'}})}
function ptDone(){if(NAV.g==='bj'){return !!(app.DR&&app.DR.locked)}return !!(Q&&Q.done)}
var PTG='',PTPEND=false;
export function ptGate(){if(inG(STORM)||inG(SUD)||ptDone()||!(special()||SETS[NAV.g])){return}if(PTW&&PTG===NAV.g){return}PTG=NAV.g;PTW=true;PTPEND=true;if(NAV.g==='bj'){document.querySelectorAll('[data-k=dr]').forEach(function(b){b.disabled=false})}else{$('qopts').innerHTML='<button class="btn" data-k="qa" disabled></button>'.repeat(4)}ptWaitSet(true)}
export function ptGo(){var pend=PTPEND;PTPEND=false;PTG='';ptWaitSet(false);if(pend){if(NAV.g==='bj'){newDrill();drShow()}else{newQ()}}if(NAV.g==='bj'&&NAV.v==='prac'){dealSnd()}PQ.t=Date.now();if(app.DR&&!app.DR.locked){app.DR.t0=performance.now()}haptic('tap')}
function ptReset(){PQ={t:Date.now(),lk:false,amt:null}}
function ptFrac(){if(PTW){return 1}var e=(Date.now()-PQ.t)/1000;return Math.max(0,1-.25*Math.floor(e/5))}
function ptAmt(base){if(PQ.amt===null){var a=base*ptFrac();if(PQ.lk){a/=2}PQ.amt=Math.max(.25,Math.round(a*4)/4)}return PQ.amt}
export function ptBar(){document.querySelectorAll('#s_bd .dtbl,#s_rq .dtbl').forEach(function(t){if(!t.querySelector('.ptbar')){var b=document.createElement('div');b.className='ptbar';b.innerHTML='<i></i>';t.appendChild(b)}});document.querySelectorAll('.ptbar>i').forEach(function(i){var f=PQ.amt===null?ptFrac():0;if(PQ.lk){f/=2}i.style.width=Math.max(f>0?6:0,f*100)+'%'})}
export function drShow(){ptReset();
  $('dr_d').innerHTML=cH(app.DR.d);$('dr_p').innerHTML=app.DR.p.map(cH).join('');$('dr_t').textContent=tl(app.DR.p);
  document.querySelectorAll('[data-k=dr]').forEach(function(b){b.disabled=app.DR.o[b.dataset.v]===undefined});
  $('fb').className='fb';$('fb').textContent=app.DR.p.length>2?'Hand continues. Pick the best play.':'Dealer shows '+upName(rv(app.DR.d.r))+'. Pick the best play.';
  $('drnx').hidden=true;fbOn('fbw',false);app.DR.locked=false;app.DR.t0=performance.now();var gtb=document.querySelector('#s_bd .dtbl');if(gtb)gtb.classList.toggle('golden',GOLD);
}
export function drUpd(){ls('ct_t',DS)}
export function drAnswer(a){
  if(app.DR.locked||PTW||(inG(SUD)&&SUD.lives<=0)){return;}app.DR.locked=true;
  var o=app.DR.o,loss=o[app.DR.best]-o[a],close=loss<.005,ok=a===app.DR.best||close,up=rv(app.DR.d.r);
  rec(app.DR.p.map(function(c){return rv(c.r)}),up,a,o,app.DR.best);var rk0=cellKey(app.DR.p.map(function(c){return rv(c.r)}),up);if(rk0){RECENT.push(rk0);if(RECENT.length>6)RECENT.shift()}
  DS.n++;if(ok){DS.c++;DS.st++;DS.bs=Math.max(DS.bs||0,DS.st)}else{DS.st=0;DS.cost+=loss*10}
  var head=a===app.DR.best?'<b class="g">✓ '+NAME[app.DR.best]+'</b>':close?'<b class="g">Close call.</b> '+NAME[app.DR.best]+' is a hair better, '+NAME[a]+' is fine.':'<b class="b">✗ Best play: '+NAME[app.DR.best]+'</b> <span class="b">(your pick costs ~£'+(loss*10).toFixed(2)+' per £10)</span>';
  var dt=app.DR.t0?(performance.now()-app.DR.t0)/1000:0;head+='<span class="dtm'+(dt<=3?' f':'')+'">'+dt.toFixed(1)+'s</span>';
  var em=evMult(),ramt=ptAmt(pr(DS.st%5===0?12:2)*em);if(ok){head+='<span class="rwd">+'+pTxt(ramt)+(coinMult()*em>1?' (×'+coinMult()*em+')':'')+'</span>'}$('fb').className='fb '+(ok?'good':'bad');$('fb').innerHTML=head+'<div class="note" style="color:var(--ink)">'+why(app.DR.p,up,app.DR.best)+'</div>'+evMaybe(o,app.DR.best,10,a);
  document.querySelectorAll('[data-k=dr]').forEach(function(b){b.disabled=true});
  app.DR.next=null;
  if(a==='H'&&app.DR.best==='H'&&!inG(UNIT)&&!inG(PLACE)&&!WARM){var np=app.DR.p.concat([draw()]),t=info(np);if(t.t<21){app.DR.next=np;$('drnx').textContent='Next card'}else{$('fb').innerHTML+='<div class="note">Next card: '+np[np.length-1].r+' → '+(t.t>21?'bust':'21')+'.</div>';$('drnx').textContent='Next hand'}}
  else $('drnx').textContent='Next hand';
  $('drnx').hidden=false;fbOn('fbw',true);drUpd();setTimeout(function(){haptic(ok?(DS.st%5===0?'win':'good'):'bad')},30);unitAns(ok);plcAns(ok);warmStep(ok);if(ok)goalTick();
  if(stormAns(ok)){return}sudAns(ok);
  evUse(ok);var dwf=ok&&DAY.dw!==today()&&DAY.cd===today()&&DAY.cnt>=5&&!special();if(dwf){setTimeout(dailyWheel,1000)}else{evCheck(ok);nudge()}setTick(ok,ok?ramt:0);if(ok&&DS.st%5===0)celebrate();
  if(ok){var ra=[ramt,DS.st%5===0?'🔥 '+DS.st+' in a row':''];if(SET.xcol==='on')addCoin(ra[0]);else reward(ra[0],ra[1],$('fb'))}
}
// ---------- roulette practice (quiz)
export var RQ=Object.assign({c:0,n:0,st:0,bs:0},ls('ct_rq')||{});
export var Q=null;
var RQT=ls('ct_rqt')||{};
var RQW=ls('ct_rqw')||{};

export function qUpd(){ls('ct_rq',RQ)}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=rnd(i+1),t=a[i];a[i]=a[j];a[j]=t}return a}
function qMix(){var mr=rnd(10);if(mr<4){return'pay'}if(mr<6){return'odds'}return mr<8?'croup':'call'}
function qOdds(){
  var B=[['a single number (straight)','2.7%'],['a split (2 numbers)','5.4%'],['a street (3 numbers)','8.1%'],['a corner (4 numbers)','10.8%'],['a six line (6 numbers)','16.2%'],['a dozen','32.4%'],['a column','32.4%'],['red','48.6%'],['odd','48.6%'],['19-36','48.6%']],x=B[rnd(B.length)];
  var P=[['a single number','35:1'],['a split','17:1'],['a street','11:1'],['a corner','8:1'],['a six line','5:1'],['a dozen','2:1'],['black','1:1']];
  if(rnd(2)){var y=P[rnd(P.length)],po=shuffle(['35:1','17:1','11:1','8:1','5:1','2:1','1:1'].filter(function(v){return v!==y[1]})).slice(0,3).concat([y[1]]);return{html:'<b>What does '+y[0]+' pay?</b>',opts:shuffle(po),ans:y[1],exp:'A bet on '+y[0]+' pays '+y[1]+'.'}}
  var all=['2.7%','5.4%','8.1%','10.8%','16.2%','32.4%','48.6%'],oo=shuffle(all.filter(function(v){return v!==x[1]})).slice(0,3).concat([x[1]]);return{html:'<b>Chance that '+x[0]+' wins on one spin?</b>',opts:shuffle(oo),ans:x[1],exp:'There are 37 pockets including zero. '+x[1]+' = numbers covered ÷ 37. Zero is why it\'s just under the fair odds.'}}
function qBetKey(t){if(t==='n'){return'n'+rnd(37)}if(t==='d'||t==='c'){return t+(1+rnd(3))}return t}
function qBets(){var types=['n','n','n','red','black','odd','even','low','high','d','c'],nb=1+rnd(3),bets: Record<string, number>={};
  while(Object.keys(bets).length<nb){var t=types[rnd(types.length)],k=qBetKey(t);if(bets[k]){continue}if(t==='red'&&bets.black||t==='black'&&bets.red){continue}bets[k]=k[0]==='n'?[2,5,10][rnd(3)]:[10,20][rnd(2)]}
  return bets}
function qLand(bets){if(rnd(10)<7){var cand=[];for(var i=0;i<=36;i++){if(retFor(bets,i,SET.partage)>0){cand.push(i)}}return cand.length?cand[rnd(cand.length)]:rnd(37)}return rnd(37)}
function qSpin(){
  var bets=qBets(),ks=Object.keys(bets),n=qLand(bets);
  var net=retFor(bets,n,SET.partage)-rTotal(bets),opts=[net];
  var wonOnly=0,withStake=0,p36=0;ks.forEach(function(b){var a=bets[b],win=b[0]==='n'?+b.slice(1)===n:covers(b,n);if(win){var p=b[0]==='n'?35:PAY[b];wonOnly+=a*p;withStake+=a*(p+1);p36+=a*(b[0]==='n'?36:p)}else{withStake-=a;p36-=a}});
  [wonOnly,withStake,p36,net+10,net-10,-net,net+2].forEach(function(v){if(opts.indexOf(v)<0&&opts.length<4)opts.push(v)});
  var exp=ks.map(function(b){var a=bets[b],win=b[0]==='n'?+b.slice(1)===n:covers(b,n),p=b[0]==='n'?35:PAY[b],hb=!win&&n===0&&SET.partage&&EVEN[b];return bName(b)+': '+qRes(a,p,win,hb)}).join('<br>');
  var er=0;for(var q=0;q<=36;q++){er+=retFor(bets,q,SET.partage)}var tot=rTotal(bets),avg=tot-er/37,mx='Maths: over all 37 pockets these bets get back £'+(er/37).toFixed(2)+' of your £'+tot+' on average, a loss of £'+avg.toFixed(2)+' a spin ('+(avg/tot*100).toFixed(1)+'%).';
  return{html:'<div class="note" style="margin:0 0 4px">Your bets</div><div class="qbets">'+ks.map(function(b){return'<span>£'+bets[b]+' on '+bName(b)+'</span>'}).join('')+'</div>Ball lands on <span class="ball '+ncls(n)+'">'+n+'</span><div style="margin-top:10px"><b>What\'s your result for this spin?</b></div>',opts:shuffle(opts.map(function(v){return sgn(v).replace('.00','')})),ans:sgn(net).replace('.00',''),exp:exp+'<br><b>Total: '+sgn(net).replace('.00','')+'</b>'+qZero(n),mx:mx};}
function qKeySet(m){Q.cat=m;Q.key=m==='pay'?'Spin results':qShort(Q.html.replace(/<[^<>]+>/g,''));Q.key=Q.key.charAt(0).toUpperCase()+Q.key.slice(1)}
function qHap(ok){if(!ok){return'bad'}return RQ.st%5===0?'win':'good'}
function qMake(m){if(m==='mix'){m=qMix()}Q=m==='croup'?croupQ():m==='call'?callQ():m==='odds'?qOdds():qSpin();if(!Q.key){qKeySet(m)}}
/* the drill a saved question comes from, so a mistake is looked for in the right place */
function qCat(k){if(k==='Spin results'){return'pay'}if(k==='Picture bets'||k==='Check the croupier'){return'croup'}return/ stake$|^Neighbours$|^Sectors$/.test(k)?'call':'odds'}
export function newQ(){PTPEND=false;ptReset();var last=Q&&Q.key,m=WARM?'pay':UNIT&&UNIT.g==='rl'?RUNITS[UNIT.u].m:drillMode('rl');
  if(m==='weak'){var wk=mistakes('rl').filter(function(k){return k!==last}),t=0;do{qMake(wk.length?qCat(wk[rnd(wk.length)]):'mix')}while(wk.length&&wk.indexOf(Q.key)<0&&++t<300)}else{qMake(m)}
  $('qcard').innerHTML=Q.html;renderCoins();$('qcard').classList.toggle('golden',GOLD);
  qkSet('');if(Q.kp){$('qopts').innerHTML=kpHTML()}else{$('qopts').innerHTML=Q.opts.map(function(o){return'<button class="btn" data-k="qa" data-v="'+o+'">'+o+'</button>'}).join('')}
  $('qfb').className='fb';$('qfb').textContent='Pick an answer.';$('qnx').hidden=true;fbOn('qfbw',false);Q.done=false;
}
function qOk(){var m=coinMult()*evMult();return'<b class="g">✓ Correct.</b><span class="rwd">+'+pTxt(ptAmt(pr(RQ.st%5===0?12:2)*evMult()))+(m>1?' (×'+m+')':'')+'</span> '}
function qBad(){return'<b class="b">✗ It\'s '+(Q.kp?'£':'')+Q.ans+'.</b> '}
function qExp(){if(SET.detail==='short'){return''}var mx=SET.detail==='maths'?'<br><small>'+(Q.mx||'Maths: 37 pockets, but every bet pays as if there were 36. Each £1 comes back as 36/37 = 97.3p on average: a 2.7% house edge.')+'</small>':'';return'<div class="note" style="color:var(--ink)">'+Q.exp+mx+'</div>'}
export function hdet(a,b,c){var d=SET.detail||'why';return a+(d==='short'?'':' '+b)+(d==='maths'?' '+c:'')}
export function qAnswer(v,btn){
  if(Q.done||(inG(SUD)&&SUD.lives<=0)){return;}Q.done=true;var ok=v===Q.ans;RQ.n++;var tc=RQT[Q.cat]=RQT[Q.cat]||[0,0];tc[0]++;if(ok){tc[1]++;}var wk=RQW[Q.key]=RQW[Q.key]||[0,0,0];wk[0]++;if(ok)wk[2]++;else{wk[1]++;wk[2]=0}ls('ct_rqt',RQT);ls('ct_rqw',RQW);var dq=dh();dq.qn++;if(ok){dq.qc++;}dhSave();if(ok){RQ.c++;RQ.st++;RQ.bs=Math.max(RQ.bs,RQ.st)}else {RQ.st=0;}if(Q.cat==='pay'){RQ.pst=ok?(RQ.pst||0)+1:0;RQ.pbs=Math.max(RQ.pbs||0,RQ.pst)}
  document.querySelectorAll('[data-k=qa]').forEach(function(b){b.disabled=true;if(b.dataset.v===Q.ans)b.classList.add('right');else if(b===btn)b.classList.add('wrong')});
  $('qfb').className='fb '+(ok?'good':'bad');$('qfb').innerHTML=(ok?qOk():qBad())+qExp();
  $('qnx').hidden=false;fbOn('qfbw',true);qUpd();setTimeout(function(){haptic(qHap(ok))},30);unitAns(ok);warmStep(ok);if(ok){goalTick()}if(stormAns(ok)){return}sudAns(ok);var qam=ptAmt(pr(RQ.st%5===0?12:2)*evMult());evUse(ok);var dwq=ok&&DAY.dw!==today()&&DAY.cd===today()&&DAY.cnt>=5&&!special();if(dwq){setTimeout(dailyWheel,1000)}else{evCheck(ok);nudge()}setTick(ok,ok?qam:0);if(ok){var rq=[qam,RQ.st%5===0?'🔥 '+RQ.st+' in a row':''];if(SET.xcol==='on')addCoin(rq[0]);else reward(rq[0],rq[1],$('qfb'))}
}

/* what this area listens for, once the page is there */
export function init() {
document.addEventListener('visibilitychange',function(){if(!document.hidden&&NAV.v==='prac'){ptGate()}});
}
