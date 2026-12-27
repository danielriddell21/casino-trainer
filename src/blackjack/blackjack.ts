/* The blackjack table: shoe, seats, bets, the hand, the coach and the strategy card. */
import { BOTN, Engine, RK, SEATS, SU, bestAct, botPlay, dealerDist, dealerStops, info, isPair, legalMoves, natural, outcome, ppResult, probs, rv, shoeOf, sideRes, t3Result } from '../../rules.js';
import { $, NAME, SET, VERB, chipFly, dealSnd, fire, fmPan, fmTip, gbp, haptic, input, ls, pieces, rnd, saveSet, saveW, sgn, spd, upName, wait, winSnd } from '../shared/core.ts';
import { app } from '../shared/state.svelte.ts';
import { hCards, hDeck, histBj } from '../history/history.ts';
import { rbSync, renderR, rlBook, showSideBoxes } from '../roulette/roulette.ts';
import { evPlay, evToast, hapNet, psnAdd, winBack } from '../shell/events.ts';
import { c2All, c2Dot, frOn, setLab, syncUI } from '../shell/settings.ts';
import { NAV } from '../shell/nav.ts';
import { BADGES, SR, WK, mastered, rec } from '../practice/practice.ts';
import { careerAsk } from '../shell/start.ts';
import { SHOPI, shRules } from '../shop/shop.ts';
import { FMD, fm } from '../shared/floor-managers.ts';

// ---------- hand helpers
export function tl(cards){
  if(!cards.length)return'';var i=info(cards);
  if(i.t>21)return'Bust '+i.t;
  if(i.t===21)return'21';
  if(isPair(cards)){var v=rv(cards[0].r);return'Pair of '+(v===1?'Aces':v+'s')}
  return(i.soft?'Soft ':'')+i.t;
}
export function cH(c){
  if(c.back){var k='card back'+(!c.shown?' in':'');if(!c.shown){dealSnd()}c.shown=true;return'<div class="'+k+'"></div>'}
  var red=c.s==='♥'||c.s==='♦',k2='card'+(red?' red':'')+' su'+{'♠':'s','♥':'h','♦':'d','♣':'c'}[c.s];
  if(!c.shown){k2+=' in';dealSnd()}else if(c.flipNow){k2+=' flip';dealSnd()}
  c.shown=true;c.flipNow=false;
  return'<div class="'+k2+'"><span class="cr">'+c.r+'<br>'+c.s+'</span><span class="cs">'+c.s+'</span></div>';
}
function bustP(u){var k=JSON.stringify(app.RULES)+'|'+u;if(app.BC[k]===undefined){app.BC[k]=dealerDist(u,app.RULES,app.RULES.peek,probs(app.RULES,[u])).bust;}return app.BC[k]}
function exR(s,w){return{s:s,w:w}}
function exDn(up,du){if(up>=2&&up<=6){return'Dealer '+du+' is weak: they must hit to 17 and often bust.'}if(up>=9||up===1){return'Dealer '+du+' is strong: they often finish on 19 or 20.'}return'Dealer '+du+' usually finishes on 17 or more.'}
function anUp(du){return(du==='Ace'||du==='8'||du===8?'an ':'a ')+du}
function exLow(dn){return dn.charAt(0).toLowerCase()+dn.slice(1)}
function exA(X){if(X.bst==='P'){return exR('Split aces: each one is a great start.','Each ace is a great start: any 10, J, Q or K makes 21. Together they’re only a soft 12.')}if(!X.np){return exR('Hit soft 12.','Your soft 12 can’t bust with one card. Take a card.')}return exR('No-peek: don’t split aces against an Ace.','A dealer blackjack would take both bets, and against an Ace that’s too likely. Hit your soft 12.')}
function ex8(X){if(X.bst==='P'){return exR('Split 8s: 16 is the worst hand.','16 is the worst total: too high to hit, too low to win. Two hands starting on 8 can each reach 18.')}if(X.np){return exR('No-peek: hit 16 instead of splitting.','A dealer blackjack would take both bets. Against '+anUp(X.du)+' that’s too risky, so just hit the 16.')}
  if(X.bst==='S'){return exR('Stand on 16 here.',X.dn+' Let them take the risk.')}return exR('Hit 16.',X.dn+' Standing on 16 usually loses, so take a card.')}
function ex10(){return exR('Never split 10s: 20 is a winner.','20 is one of the best hands in the game. Splitting throws away a likely win for two uncertain hands.')}
function ex5(X){if(X.bst==='P'){return null}var end='Against '+anUp(X.du)+', just hit.';if(X.bst==='D'){end='Double it like any 10.'}if(X.bst!=='D'&&X.lo&&X.lo.D===undefined){end='You can’t double here, so hit.'}
  return exR('Treat 5,5 as 10.','Two 5s make a strong 10. Splitting leaves two weak hands starting on 5. '+end)}
function ex9(X){if(X.bst==='P'){return exR('Split 9s: two 9s beat one 18 here.',X.weak?X.dn+' Get twice the money out: 9 is a decent start.':'18 is good but not great against this card. Two hands starting on 9 each have a good chance of 19 or better.')}
  if(X.up===7){return exR('Keep 18: dealer 7 usually makes 17.','Dealer 7 most often ends on 17, so your 18 is already a winner. Don’t break it up.')}return exR('Keep 18 against a strong card.','The dealer is strong. Splitting puts more money out when you’re behind; 18 is your best shot.')}
function ex4(X){if(X.bst==='P'){return exR('Split 4s only vs 5 or 6.','Only against 5 and 6, the dealer’s weakest cards'+(app.RULES.das?': you can then double if you catch a 6 or 7.':'.'))}
  if(X.up===5||X.up===6||!app.RULES.das){return exR('Hit 8: you can’t bust.','8 can’t bust, and two hands starting on 4 are weak'+(app.RULES.das?'':' when you can’t double after splitting')+'. Just take a card.')}return exR('Hit 8: you can’t bust.','8 can’t bust and splitting 4s only pays against a 5 or 6. Just take a card.')}
var EXP={1:exA,8:ex8,10:ex10,5:ex5,9:ex9,4:ex4};
function exPair(X){var f=EXP[X.pv],r=f?f(X):null;if(r||X.bst!=='P'){return r}
  if(!X.weak){return exR('Split: two hands beat one weak total.',X.dn+' Your '+X.t+' is a poor hand, and each '+X.pv+' can grow into 17 or better.')}return exR('Split: the dealer is weak.',X.dn+' Splitting gets more money out on better starts.')}
function exD(X){var t=X.t;if(X.i.soft){return exR('Double: soft hand vs weak dealer.','One card can’t bust you, and '+exLow(X.dn)+(t===18||(t===19&&app.RULES.h17&&X.up===6)?' Can’t double? Stand.':' Get more money in.'))}
  if(t===11){return exR('Double 11: one card can make 21.','11 is the best doubling hand: a 10-value card gives you 21 and you can’t bust. Get double money in.')}if(t===10){return exR('Double 10: a high card gives 20.','Any 10-value card gives you 20, which usually wins. You can’t bust, so get double money in.')}
  return exR('Double 9 vs a weak dealer.','9 can grow strong, and '+exLow(X.dn)+' Get more money in.')}
function exSoftS(t){if(t>=19){return exR('Stand: soft '+t+' is strong.','Soft '+t+' already beats most dealer totals. Don’t mess with a good hand.')}return exR('Stand on soft 18 here.','Soft 18 beats or ties the dealer’s likely 17 or 18 against this card. Hitting is more likely to make it worse.')}
function exS(X){var t=X.t;if(X.i.soft){return exSoftS(t)}if(t>=19){return exR('Stand: '+t+' is a strong hand.',t+' beats most dealer totals, and almost any card would bust you.')}if(t>=17){return exR('Stand: hitting '+t+' busts too often.','Most cards would bust you. '+t+' isn’t a great total, but hitting makes it worse far more often than better.')}
  if(!X.weak){return exR('Stand: a close call here.','Both choices usually lose here. With these exact cards, standing loses slightly less often.')}return exR('Stand: let the dealer bust.',X.dn+' Don’t bust first: let them take the risk.')}
function exNp(X){var two=X.np&&X.cards.length===2;if(two&&X.t===11){return exR('No-peek: hit 11, don’t double.','A dealer blackjack would take your double too, and against '+anUp(X.du)+' that’s too likely. Just hit.')}if(two&&X.t===10&&!X.i.soft){return exR('Hit 10: dealer too strong to double.','Against '+anUp(X.du)+', and with no peek, doubling puts too much at risk. You still can’t bust, so hit.')}return null}
function exH(X){var t=X.t,n=exNp(X);if(n){return n}if(X.i.soft){return exR('Hit: soft hands can’t bust.',(t===18?'Soft 18 often loses to what '+anUp(X.du)+' goes on to make. ':'Soft '+t+' isn’t enough to win. ')+'You can’t bust with one card, so hit to improve.')}
  if(t<=11){return exR('Hit: you can’t bust.','No card can bust you, so taking one can only help.')}if(t===12&&(X.up===2||X.up===3)){return exR('Hit 12 vs 2 or 3.','Only 10-value cards bust you, and a 2 or 3 isn’t weak enough to wait on. Take a card.')}
  if(X.weak){return exR('Hit: a close call here.','The dealer is weak, but with these exact cards hitting wins slightly more often.')}return exR('Hit: '+t+' won’t win standing.',X.dn+' Standing on '+t+' usually loses. Hitting loses less often.')}
function explain(cards,up,bst,lo){
  var i=info(cards),du=upName(up),X: any={cards:cards,up:up,bst:bst,lo:lo,i:i,t:i.t,du:du,np:!app.RULES.peek&&(up===10||up===1),weak:up>=2&&up<=6,dn:exDn(up,du)};
  if(isPair(cards)&&!(lo&&lo.P===undefined)){X.pv=rv(cards[0].r);var p=exPair(X);if(p){return p}}
  if(bst==='D'){return exD(X)}return bst==='S'?exS(X):exH(X);
}
function chartBest(cards,up){try{var i=info(cards),c;if(cards.length===2&&rv(cards[0].r)===rv(cards[1].r))c=[rv(cards[0].r),rv(cards[0].r)];else if(i.soft&&i.t<21&&i.t>=13)c=[1,i.t-11];else{var t=i.t;c=t<=8?[2,6]:t===9?[2,7]:t===10?[3,7]:t===11?[2,9]:t>=17?[10,7]:[10,t-10]}
  var co=Engine(up,app.RULES,app.RULES.peek,c).options(c),b=bestAct(co);if(b==='D'&&cards.length>2){delete co.D;b=bestAct(co)}return b}catch{/* odd hand the chart doesn't cover */return null}}
export function why(cards,up,bst,lo?){
  var e=explain(cards,up,bst,lo),d=SET.detail||'why';
  if(d==='short')return e.s;
  if(d==='maths')return e.w+' <span style="color:var(--mut)">(Dealer '+upName(up)+' busts about '+Math.round(bustP(up)*100)+'%.)</span>';
  return e.w;
}
export function evMaybe(o,bst,bet,mine){return SET.detail==='maths'?evList(o,bst,bet,mine):''}
function evList(o,bst,bet,mine){var h='<div class="evs">';['S','H','D','P'].forEach(function(x){if(o[x]!==undefined)h+='<span'+(x===bst?' style="font-weight:800"':'')+'>'+NAME[x]+(x===mine?' (you)':'')+'</span><span'+(x===bst?' style="font-weight:800"':'')+'>'+sgn(o[x]*bet)+'</span>'});return h+'</div>'}
// ---------- shoe
var SHOE=[],CUT=0,SHOEDK=0;
function newShoe(){SHOE=shoeOf(app.RULES.decks,rnd);CUT=Math.floor(SHOE.length*.25);SHOEDK=app.RULES.decks}
export function draw(){if(!SHOE.length)newShoe();var c=SHOE.pop();return{r:c.r,s:c.s}}
// ---------- blackjack game
export var BOTT={pro:'Pro',avg:'Casual',bad:'Hunch player'};

export var GS=Object.assign({hands:0,net:0,dec:0,ok:0,cost:0},ls('ct_gs')||{});

export function saveGS(){ls('ct_gs',GS)}
export function coolTick(st){GS.cool=st<=app.WALLET*.075?(GS.cool||0)+1:0;GS.coolb=Math.max(GS.coolb||0,GS.cool);saveGS()}

function bsT(){var t=0;for(var n in app.BEHSIDE)for(var k in app.BEHSIDE[n])t+=app.BEHSIDE[n][k];return t}
function bsTxt(n){var b=app.BEHSIDE[n];if(!b)return'';var p=[];if(b.pp)p.push('Pairs £'+b.pp);if(b.t3)p.push('21+3 £'+b.t3);if(b.top)p.push('Top3 £'+b.top);return p.join(' · ')}
export var G: any={phase:'bet',bet:10,lastBet:10,seats:[],dealer:[],hole:null,coach:null,active:null,mythShown:false};

export function tbT(){var t=G.bet+app.SIDE.pp+app.SIDE.top+app.SIDE.t3+bsT();for(var k in app.BEHIND){t+=app.BEHIND[k]}return t}
export function canDeal(){var side=app.SIDE.pp+app.SIDE.top+app.SIDE.t3,bt=0,ok=true;for(var k in app.BEHIND){bt+=app.BEHIND[k];if(app.BEHIND[k]<10)ok=false}var bs=bsT(),tot=G.bet+side+bt+bs;if(!ok||tot<=0||tot>app.WALLET){return false;}if(G.bet>0){return G.bet>=10;}return side===0&&(bt>=10||bs>0)}
/* a hand in progress is saved at every step (ct_stake), shoe included, so closing the app neither loses it nor undoes it: it carries on with the same cards.
   at: 'deal' before the first card, 'play' once the side bets are settled. h.done marks the hands already played */
function bjStk(a,at?){G.stkA=a;if(at){G.at=at}ls('ct_stake',a>0?{g:'bj',a:a,at:G.at,r:bjPack()}:0)}
var HOLD=['seats','dealer','hole','log','wk','sideNet','sideMsg','bsRes','stk','bet','lastBet','mythShown'];
function bjPack(){var r={side:app.SIDE,behind:app.BEHIND,behside:app.BEHSIDE,shoe:hCards(SHOE),cut:CUT,dk:SHOEDK};HOLD.forEach(function(k){r[k]=G[k]});return r}
function bjUnpack(t){var r=t.r,sh=hDeck(r.shoe);if(sh.length<20||!Array.isArray(r.log)||!r.seats.some(function(x){return x.you&&x.hands.length})||!Array.isArray(r.dealer)||(t.at==='play'&&!r.dealer.length)){throw new Error('not a hand')}
  HOLD.forEach(function(k){G[k]=r[k]});app.SIDE=r.side;app.BEHIND=r.behind;app.BEHSIDE=r.behside;SHOE=sh;CUT=r.cut;SHOEDK=r.dk;G.stkA=t.a;G.at=t.at;G.bsDone=t.at==='play';G.phase='busy';G.coach=G.active=null;G.seats.forEach(function(x){x.lbl=null})}
/* on opening: a saved spin pays what it landed on, a saved hand is put back on the table. Anything unreadable gives the stake back. Answers with where to carry on from */
export function stkBack(t){if(!t||!(t.a>0)){return''}
  if(t.g==='rl'&&Number.isInteger(t.n)&&t.b){app.RB=t.b;var net=rlBook(t.n);app.RB={};setTimeout(function(){evToast('◎ Your last spin landed on '+t.n+': '+(net?sgn(net):'break even'))},1500);return''}
  if(t.r&&(t.at==='deal'||t.at==='play')){try{bjUnpack(t);setTimeout(function(){evToast('♠ Your blackjack hand is still on the table')},1500);return t.at}catch{/* not a hand we can read: give the stake back */bjClear()}}
  app.WALLET+=t.a;saveW();ls('ct_stake',0);setTimeout(function(){evToast('↩️ '+gbp(t.a)+' back: the last '+(t.g==='rl'?'spin':'hand')+' never finished')},1500);return''}
function bjClear(){app.SIDE={pp:0,top:0,t3:0};app.BEHIND={};app.BEHSIDE={};SHOE=[];G.log=[];G.hole=null;G.dealer=[]}
export function extras(){var t=app.SIDE.pp+app.SIDE.top+app.SIDE.t3+bsT();for(var k in app.BEHIND)t+=app.BEHIND[k];return t}
var SEC={};function sideDeck(){var cs=[];RK.forEach(function(rr){SU.forEach(function(su){cs.push({r:rr,s:su})})});return cs}
function ppEdge(D,cs){var ev=0,tot=0;for(var i=0;i<52;i++){for(var j=0;j<52;j++){var w=D*(D-(i===j?1:0)),x=ppResult(cs[i],cs[j]);ev+=w*(x?x[1]:-1);tot+=w}}return{e:-ev/tot,w:0}}
function triRow(k,D,cs,i,j,A){var w2=D*(D-(i===j?1:0));for(var l=0;l<52;l++){var w=w2*(D-(l===i?1:0)-(l===j?1:0));if(w<=0){continue}var x=sideRes(k,cs[i],cs[j],cs[l]);A.ev+=w*(x?x[1]:-1);A.win+=x?w:0;A.tot+=w}}
function triEdge(k,D,cs){var A={ev:0,win:0,tot:0};for(var i=0;i<52;i++){for(var j=0;j<52;j++){triRow(k,D,cs,i,j,A)}}return{e:-A.ev/A.tot,w:A.win/A.tot}}
export function sideEdge(k){var D=app.RULES.decks,key=k+D;if(!SEC[key]){SEC[key]=k==='pp'?ppEdge(D,sideDeck()):triEdge(k,D,sideDeck())}return SEC[key]}
export function edgePct(x){return(Math.round(x*1000)/10)+'%'}
/* the other players from left to right, the same at both games (at roulette only their chips show). at: their place in SET.bots; the name and £2 colour go with the seat, so nobody changes when someone else sits down or leaves */
export function others(){if(frOn()){return app.Friends.others()}var C=c2All();return SEATS.filter(function(i){return SET.bots[i]}).map(function(i){var t=SET.bots[i];return{you:false,type:t,name:BOTN[t][i],at:i,c2:C[i+1]}})}
/* you are dealt first and act first, then the others from left to right */
function buildSeats(){return[{you:true,name:'You',hands:[{cards:[],bet:G.bet}]}].concat(others().map(function(o){return Object.assign(o,{hands:[{cards:[],bet:10}]})}))}
export function you(){for(var i=0;i<G.seats.length;i++)if(G.seats[i].you)return G.seats[i]}
export function bhPrune(){var nm={},back=0;buildSeats().forEach(function(x){nm[x.name]=1});Object.keys(app.BEHIND).forEach(function(n){if(!nm[n]){back+=app.BEHIND[n];delete app.BEHIND[n]}});Object.keys(app.BEHSIDE).forEach(function(n){if(!nm[n]){for(var kd in app.BEHSIDE[n]){back+=app.BEHSIDE[n][kd];}delete app.BEHSIDE[n]}});if(back){app.BSTK=app.BSTK.filter(function(u){return u[0]!=='behind'&&u[0]!=='bside'||nm[u[1]]});evToast('↩️ '+gbp(back)+' behind a player who left came off the table')}return back}
export function seatOpen(){return['bet','done','broke'].includes(G.phase)}
/* a change of players or order clears a finished hand off the table first */
function seatSync(){saveSet();syncUI();rbSync();renderR();if(!seatOpen()){return}if(G.phase==='done'){bjKeep()}else{bhPrune();previewSeats()}render()}
export function botN(){return SET.bots.filter(Boolean).length}
/* from Settings, a number: fills the lowest empty seats, empties the highest */
export function seatCount(n){while(botN()<n){var i=SET.bots.indexOf('');SET.bots[i]=['pro','bad','avg','avg'][i]}while(botN()>n){SET.bots[SET.bots.findLastIndex(Boolean)]=''}seatSync()}
export function seatSet(i,t){if(!seatOpen()){return}SET.bots[i]=t;$('seatpop').hidden=true;haptic('tap');seatSync()}
export function previewSeats(){if(frOn()){app.Friends.seats();return}G.seats=buildSeats();G.dealer=[];G.hole=null;G.active=null}
export function isNat(s,h){return!h.split&&natural(h.cards)}
export function legal(cards,up,ctx){return legalMoves(cards,up,app.RULES,ctx)}
function botAct(type,cards,o){return botPlay(type,cards,o,Math.random)}
function dLabel(){var d=info(G.dealer);if(G.dealer.length===1){return G.dealer[0].r==='A'?'A':String(d.t)}if(d.t>21){return'bust '+d.t}return(d.soft&&d.t<21&&!G.hole?'soft ':'')+d.t}
/* an empty seat: a card with a + between hands, only its outline while one is played */
function seatFree(at){return seatOpen()?'<button class="seat free" data-k="seatadd" data-v="'+at+'" aria-label="Add a player to seat '+(at+1)+'"><i>+</i></button>':'<div class="seat free"><i></i></div>'}
export function renderPlay(){
  var dc=G.dealer.concat(G.hole?[G.hole]:[]);
  $('dcards').innerHTML=dc.map(cH).join('');var zb=document.querySelector('#s_bp .zone .revb');if(G.revWait&&!zb){$('dcards').parentNode.insertAdjacentHTML('beforeend','<button class="revb" data-k="reveal"><span>Tap for the dealer\'s last card</span></button>')}else if(!G.revWait&&zb)zb.remove();
  if(G.dealer.length){$('dtot').style.visibility='visible';$('dtot').textContent='Dealer '+dLabel()}else $('dtot').style.visibility='hidden';
  $('arc').textContent='Blackjack pays 3:2 · '+(app.RULES.h17?'Hits':'Stands on')+' soft 17';
  $('seats').innerHTML=SEATS.map(function(at,x){
    var s=G.seats.find(function(x){return x.at===at});if(!s){return seatFree(at)}
    var on=G.active&&G.active.seat===s;
    var bsd=bsTxt(s.name);
    var grp=[];if(app.BEHIND[s.name])grp.push(stackHTML(chipsOf('behind',s.name,app.BEHIND[s.name]),22));var bsx=app.BEHSIDE[s.name];if(bsx&&!G.bsDone)['pp','top','t3'].forEach(function(kk){if(bsx[kk]){var rr=G.bsRes&&G.bsRes[s.name]&&G.bsRes[s.name][kk];grp.push('<span class="bss'+(rr?' '+rr.c:'')+'">'+(rr?'<i>'+rr.t+'</i>':'')+stackHTML(greedyChips(bsx[kk]),16)+'</span>')}});
    var sideLR=x<2?'l':'r';
    var bet=G.phase==='bet',low=bet&&app.BEHIND[s.name]<10,bstk=grp.length&&!bet?'<span class="sbst '+sideLR+'">'+grp.join('')+'</span>':'';
    return'<div class="seat'+(on?' on':'')+'"'+((app.BEHIND[s.name]||bsd)?' style="border-color:var(--gold);cursor:pointer"':'')+' data-k="seatv" data-v="'+s.name+'" style="cursor:pointer"'+'>'+bstk+(s.lbl?'<span class="lbl">'+s.lbl+'</span>':'')+'<div class="nm">'+s.name+'</div><div class="ty'+(low?' b':'')+'">'+(low?'£10 behind at least':s.tag||BOTT[s.type])+'</div>'+(bet?'<div class="bhs'+(grp.length?' has':'')+'">'+(app.BEHIND[s.name]?stackHTML(chipsOf('behind',s.name,app.BEHIND[s.name]),26):bsd?'£'+bhSum(s.name):'Behind')+'</div>':s.hands.length>1?'<div class="hw hws">'+s.hands.map(function(h){var it=info(h.cards);return'<div class="mh"><div class="cards" style="--cw:15px">'+h.cards.map(cH).join('')+'</div><div class="mt">'+(h.cards.length?(it.t>21?'Bust':it.t):'')+(h.res?' <b class="'+(h.net>0?'g':h.net<0?'b':'')+'">'+(h.res==='Blackjack'?'BJ':h.res.charAt(0))+'</b>':'')+'</div></div>'}).join('')+'</div>':'<div class="hw">'+s.hands.map(function(h){return'<div><div class="cards">'+h.cards.map(cH).join('')+'</div><div class="ty">'+(h.cards.length?tl(h.cards):'')+(h.res?' · <b class="'+(h.net>0?'g':h.net<0?'b':'')+'">'+h.res+'</b>':'')+'</div></div>'}).join('')+'</div>')+'</div>';
  }).join('');
  var y=you(),cw=y.hands.length>3?30:y.hands.length>2?36:y.hands.length>1?46:58,mt=y.hands.reduce(function(a,h){return a+h.bet},0);
  $('mine').dataset.lab='You'+(G.phase!=='bet'&&!y.sit&&mt?' · £'+mt:'')+(y.hands.length>1?' · '+y.hands.length+' hands':'');$('mine').classList.toggle('on',!!(G.active&&G.active.seat===y));
  if(G.phase==='bet'){
    function spot(k,lab,amt,cls){return'<div class="spot '+cls+'" data-k="spot" data-v="'+k+'"><span class="sl">'+lab+'</span>'+(amt?stackHTML(chipsOf('spot',k,amt),cls==='sm'?30:38):'')+'</div>'}
    $('mine').innerHTML='<div class="spots"><div class="srow">'+spot('pp','Pairs',app.SIDE.pp,'sm')+spot('top','Top 3',app.SIDE.top,'sm')+spot('t3','21+3',app.SIDE.t3,'sm')+'</div>'+spot('main','Bet',G.bet,'mn')+'</div>';
    $('skiph').hidden=true;return;
  }
  if(y.hands.length===1&&!y.sit){var h0=y.hands[0];
    $('mine').innerHTML='<div class="spots"><div class="srow pc"><div class="cards">'+h0.cards.map(cH).join('')+'</div><span class="tot"'+(h0.cards.length?'':' style="visibility:hidden"')+'>'+(tl(h0.cards)||'-')+'</span></div><div class="spot mn pl"'+(G.phase==='done'?' data-k="spot" data-v="main"':'')+'><span class="sl">Bet</span>'+resTag(h0)+(G.phase==='done'&&!G.bet?'':stackHTML(fitChips(((G.stk||[]).filter(function(u){return u[0]==='spot'&&u[1]==='main'}).map(function(u){return u[2]})),h0.bet),38))+'</div></div>';
    $('skiph').hidden=true;return}
  $('mine').innerHTML=y.hands.map(function(h,i){
    var on=G.active&&G.active.seat===y&&G.active.hi===i;
    if(y.sit)return'<div class="hand"><div class="note" style="margin:0">'+(G.out?'Sitting this one out':'Sitting out · playing behind')+'</div></div>';
    return'<div class="hand'+(on?' on':'')+'" style="--cw:'+cw+'px"><div class="cards">'+h.cards.map(cH).join('')+'</div><span class="tot"'+(h.cards.length?'':' style="visibility:hidden"')+'>'+(tl(h.cards)||'-')+'</span><div class="hchip">'+stackHTML(fitChips(((G.stk||[]).filter(function(u){return u[0]==='spot'&&u[1]==='main'}).map(function(u){return u[2]})),h.bet),38)+''+(h.res?'<span class="res '+(h.net>0?'g':h.net<0?'b':'')+'">'+h.res+(h.net?' '+sgn(h.net):'')+'</span>':'')+'</div></div>';
  }).join('');
  $('skiph').hidden=true;
}
export function renderCoach(){var c=G.coach,d=$('bdrop'),top=c&&!c.btns;$('rtoast').hidden=true;$('tnote').hidden=true;$('coach').className='';
  var vis=top&&NAV.g==='bj'&&NAV.v==='play';d.hidden= !vis;var nh=top?fmTip(c.hd||coachHd(),c.html):'';if(d._h!==nh){d._h=nh;d.innerHTML=nh;if(top){dropPlace(d,$('tbl'));dropArm('bdrop',bdropHide)}}
  var tp=$('tpan');if(tp&&c&&!top&&NAV.g==='bj'&&NAV.v==='play'){var ph=c.hd+c.html+c.btns;if(tp._h!==ph||tp.hidden){panShow($('tbl'),c.hd||'Coach',c.html,c.btns,'wow');tp._h=ph;tp.classList.add('bjp')}}else if(tp&&tp.classList.contains('bjp')){tp.hidden=true;tp.classList.remove('bjp');tp._h=''}
  $('coach').innerHTML=''}
var DROPT={};function dropArm(id,fn){clearTimeout(DROPT[id]);var t=SET.tiph||'10';if(t!=='off')DROPT[id]=setTimeout(fn,t*1000)}
function bdropHide(){if(G.coach&&(G.phase==='bet'||!G.coach.btns)){G.coach=null;renderCoach()}}
export function rmsgHide(){var m=document.getElementById('rmsg');if(m)m.hidden=true}
function dropPlace(el,host){el._host=host;var r=host&&host.getBoundingClientRect();if(!r||!r.width){return}el.style.setProperty('--dt',Math.round(r.top+8)+'px');el.style.setProperty('--dl',Math.round(r.left+8)+'px');el.style.setProperty('--dr',Math.round(innerWidth-r.right+8)+'px')}
export function rShow(h,pre,lbl?){var m=document.getElementById('rmsg'),l=pre?'Table':'Coach';if(pre&&pre.includes(' this spin.')){l='Spin'}if(lbl){l=lbl}dropPlace(m,document.querySelector('#s_rp .laywrap'));m.hidden=false;m.innerHTML=fmTip(l,h);dropArm('rmsg',rmsgHide)}
function dropSetup(){var m=document.getElementById('rmsg'),b=document.createElement('div');if(m){document.body.appendChild(m)}b.id='bdrop';b.className='coach tdrop';b.hidden=true;document.body.appendChild(b);var p=document.createElement('div');p.id='tpan';p.className='coach';p.hidden=true;document.body.appendChild(p)}
var FAV=ls('ct_fav')||0;
function tipAmt(){return Math.round((app.WALLET-Math.floor(app.WALLET))*100)/100}
export function favNext(){tipClose();var on=FAV>0;if(on){FAV--;ls('ct_fav',FAV)}document.body.classList.toggle('fav',on)}
export function panShow(host,hd,txt,btns,md?){var p=$('tpan');if(!p||!host){return}var r=host.getBoundingClientRect();p._host=host;p.classList.remove('bjp');p._h='';p.style.setProperty('--pm',Math.round(r.height-16)+'px');
  p.innerHTML=fmPan(hd,txt,md)+'<div class="row2">'+btns+'</div>';
  panPlace(p,r)}
function panPlace(p,r){p.style.setProperty('--pm',Math.round(r.height-16)+'px');p.style.setProperty('--pl',Math.round(r.left+8)+'px');p.style.setProperty('--pr',Math.round(innerWidth-r.right+8)+'px');p.style.setProperty('--pb',Math.round(innerHeight-r.bottom+8)+'px');p.hidden=false}
function fitTxt(el){if(!el){return;}el.style.fontSize='';el.style.letterSpacing='';var f=Number.parseFloat(getComputedStyle(el).fontSize),n=0;while(n<8&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)){f-=.5;n++;el.style.fontSize=f+'px'}}
export function fitBars(){fitTxt(document.querySelector('#s_bp .bchips .note'));fitTxt(document.querySelector('#s_rp .rbar .t'))}
export function fitMine(){var m=$('mine');if(!m){return;}var hs=Array.prototype.slice.call(m.children),g=10*(hs.length-1),f=1;hs.forEach(function(e){e.style.zoom=''});var mr=m.getBoundingClientRect(),sc=m.offsetWidth?mr.width/m.offsetWidth:1,cw=m.clientWidth*sc;g*=sc;for(var n=0;n<3;n++){var w=0;hs.forEach(function(e){w+=e.getBoundingClientRect().width});if(w+g<=cw+1){break;}f=Math.max(.45,f*(cw-g)/w);hs.forEach(function(e){e.style.zoom=f})}}
export function tipAsk(net,host){if(net>0){tipPan(host)}}
export function tipPan(host){var f=tipAmt();if(f<=0){return}var a=f<1?Math.round(f*100)+'p':gbp(f);
  panShow(host,'Dealer','Tip the dealer '+a+'?','<button class="btn" data-k="tipno">Keep it</button><button class="btn pri" data-k="tip">Tip '+a+'</button>')}

export function rPlan(){return gbp(Math.max(2,Math.round(app.WALLET*.05)))}
export function tipClose(){var p=$('tpan');if(p)p.hidden=true}
function tipBar(g){return g==='bj'?document.querySelector('#ctl .chips'):document.querySelector('#s_rp .rchips')}
function tipIcons(f){return pieces(f).map(function(v){var p=Math.round(v*100);return'<i class="m'+p+'">'+p+'p</i>'}).join('')}
function tipOne(g,ok,f){var bar=tipBar(g);if(!bar){return}var k=Math.round(f*100),on=k>0&&ok,b=bar.querySelector('.tipk');bar.classList.toggle('tipon',on);if(!on){if(b){b.remove()}return}if(b&&b.dataset.a===String(k)){return}if(!b){b=document.createElement('button');b.className='tipk';b.dataset.k='tipk';b.dataset.v=g;bar.insertBefore(b,bar.firstChild)}b.dataset.a=k;b.title='Tip the dealer '+k+'p';b.innerHTML=tipIcons(f)}
export function tipCoins(){var f=tipAmt();tipOne('bj',G.phase==='bet',f);tipOne('rl',!app.RSPIN,f)}
function coachHd(){return G.phase==='bet'?'Table':'Coach'}
function bjSweep(){var m=SET.ride||'ride',k=G.wk||{m:0};if(m==='auto'){return}var all=m==='clear';if(all||k.m<0){G.bet=0}
  ['pp','top','t3'].forEach(function(x){if(all||!k[x]){app.SIDE[x]=0}});
  Object.keys(app.BEHIND).forEach(function(n){if(all||!k['b:'+n]){delete app.BEHIND[n]}});
  Object.keys(app.BEHSIDE).forEach(function(n){Object.keys(app.BEHSIDE[n]).forEach(function(kd){if(all||!k['s:'+n+':'+kd]){delete app.BEHSIDE[n][kd]}});if(!Object.keys(app.BEHSIDE[n]).length){delete app.BEHSIDE[n]}})}
function resTag(h){if(!h.res){return''}return'<span class="res '+netCls(h.net)+'">'+h.res+(h.net?' '+sgn(h.net):'')+'</span>'}
function bresTxt(bw,ba){if(bw>0){return'<b class="g">+£'+(ba*bw)+'</b>'}return bw<0?'<b class="b">-£'+ba+'</b>':'push'}
export function bjKeep(){bhPrune();G.bet=Math.min(G.bet,Math.floor(app.WALLET/5)*5);if(G.bet<10){G.bet=0;}if(G.bet+extras()>app.WALLET){app.SIDE={pp:0,top:0,t3:0};app.BEHIND={};app.BEHSIDE={}}app.BSTK=[];G.phase='bet';previewSeats();G.coach=null}
export function bjBig(){if(SET.level!=='coach'||!canDeal()){return false;}var tot=G.bet+extras();if(tot<=Math.max(app.WALLET*.1,10)){return false;}var adv=Math.max(10,Math.round(app.WALLET*.05/5)*5);
  G.coach={hd:'Coach',html:gbp(tot)+' is over 10% of your pot on one hand. About 5% a hand ('+gbp(adv)+' here) keeps you in the game longer.',btns:'<button class="btn" data-k="bbigok">Keep bet</button><button class="btn pri" data-k="blow">Lower it</button>'};render();return true}
export function bjDeal(){G.stk=app.BSTK.slice();app.BSTK=[];var tbr=$('tbl').getBoundingClientRect();G.sp={};['pp','top','t3'].forEach(function(kk){var se=document.querySelector('#mine [data-v="'+kk+'"] .stk');if(se&&app.SIDE[kk]){var rr=se.getBoundingClientRect();G.sp[kk]=[rr.left+rr.width/2-tbr.left,rr.top+rr.height/2-tbr.top]}});void round()}
/* no chips down at a table with other players: Deal becomes Sit out. They play the hand without you, and nothing is paid, counted or saved */
export function bjSkip(){return tbT()===0&&app.WALLET>=10&&botN()>0}
function bjMain(p,bet){if(frOn()){return app.Friends.main()}if(p==='broke'){return'<button class="btn pri" data-k="earn">Practice'+ARR+'</button>'}if(bjSkip()&&(bet||p==='done')){return'<button class="btn" data-k="'+(bet?'deal':'again')+'">Sit out</button>'}if(p==='done'){return'<button class="btn pri" data-k="again">'+(tbT()>0&&canDeal()?'Deal':'New bet')+'</button>'}return'<button class="btn pri" data-k="deal"'+(bet&&canDeal()?'':' disabled')+'>Deal</button>'}
function dWord(d,dbj){if(d.t>21){return'busts'}return dbj?'has blackjack':'has '+d.t}
export function netCls(net){if(net>0){return'g'}return net<0?'b':''}
export function tipDealer(){if(tipAmt()<=0){return}GS.tips=(GS.tips||0)+1;saveGS();tipClose();app.WALLET=Math.floor(app.WALLET);saveW();FAV=1;ls('ct_fav',FAV);document.body.classList.add('fav');haptic('good');
  var r='<b>Thanks! Good luck.</b>';
  if(NAV.g==='bj'){G.coach={hd:'Dealer',html:r};renderCoach()}else rShow(r,'','Dealer')}

function renderCtl(){
  var p=G.phase,bet=p==='bet',act=p==='act',o=G.opts||{},h='';
  if(p==='bet'||p==='done'||p==='broke')app.CM='bet';else if(p!=='busy')app.CM='act';

  if(app.CM==='act'){var gl=act&&SET.level==='coach'&&!G.coach;
  h+='<div class="acts2">'+['H','S','D','P'].map(function(a){return'<button class="btn'+(gl&&a===G.best?' best':'')+'" data-k="in" data-v="'+a+'"'+(act&&o[a]!==undefined?'':' disabled')+'>'+NAME[a]+'</button>'}).join('')+'</div>';
  }else{h+='<div class="bchips" style="margin-top:0"><span class="note" style="margin:0">On table <b style="color:var(--ink);font-size:14px">'+gbp(tbT())+'</b><br><span style="white-space:nowrap">£10 a hand · £5 side bets</span></span><div class="chips">'+[2,5,10,25,100].map(function(v){return'<button data-k="bchip" data-v="'+v+'" class="c'+v+(app.CHIPB===v?' on':'')+'"'+((bet||p==='done')&&v!==2?'':' disabled')+(v===2?' title="Not used at this table (£10 minimum)"':'')+'>£'+v+'</button>'}).join('')+'</div></div>';
  var main=bjMain(p,bet);
  h+='<div class="row3" style="grid-template-columns:1fr 1fr 1.6fr;margin-top:14px"><button class="btn" data-k="bundo"'+(bet&&app.BSTK.length?'':' disabled')+'>Undo</button><button class="btn" data-k="clr"'+((bet||p==='done')&&tbT()>0?'':' disabled')+'>Clear</button>'+main+'</div>';
  }$('ctl').innerHTML=h;tipCoins();fitBars();
  var gp=GS.dec?Math.round(GS.ok/GS.dec*100):null;
  $('gst').innerHTML='<div><b>'+GS.hands+'</b>hands</div><div><b class="'+netCls(GS.net)+'">'+pmSign(GS.net)+stm(GS.net)+'</b>net</div><div><b class="'+rmCls(gp)+'">'+(SET.level==='clean'||gp===null?'-':gp+'%')+'</b>right moves</div>';
}
/* the table is cleared the way a dealer does it, on copies above the page, so the next hand or spin never waits. A season can follow the same path ('swept').
   offTake copies what is there before the redraw; then offCards scoops the hands into one stack, offLost pulls lost bets to the dealer's tray and offSweep gathers losing chips into a pile */
var OFFL=null,HADC=0,WASD=false;
export function offClear(){if(OFFL){OFFL.remove();OFFL=null}}
function offBox(e){var r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]}
function offKey(e){var b=offBox(e);return e.nodeName+Math.round((b[0]+b[2])/8)+','+Math.round(b[3]/4)}
function offWho(e){var s=e.closest('[data-k=seatv]');return s?s.dataset.v:e.closest('#mine')?'you':''}
/* a chip on the racetrack is a circle and its label in the drawing: copy both into a small drawing of their own */
function offCopy(e){if(e.nodeName!=='circle'){var c=e.cloneNode(true);c.classList.remove('in','flip');c.style.setProperty('--cw',getComputedStyle(e).getPropertyValue('--cw'));return c}
  var s=document.createElementNS('http://www.w3.org/2000/svg','svg'),b=e.getBBox(),w=b.width+2;s.setAttribute('viewBox',(b.x-1)+' '+(b.y-1)+' '+w+' '+w);s.style.width=s.style.height=offBox(e)[2]-offBox(e)[0]+'px';s.append(e.cloneNode(),e.nextSibling.cloneNode(true));return s}
export function offTake(root,sel){if(SET.anim==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches){return null}
  return[].filter.call(root.querySelectorAll(sel),function(e){return e.getBoundingClientRect().width&&e.checkVisibility({visibilityProperty:true,opacityProperty:true})}).map(function(e){var b=offBox(e);return{k:offKey(e),who:offWho(e),hand:e.parentNode,x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,w:b[2]-b[0],c:offCopy(e),z:e.offsetWidth?(b[2]-b[0])/e.offsetWidth:1}})}
function offIn(t,a,b){var u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
/* a hand's way through [time, x, y] points: one smooth curve, a little slower at each */
function offPath(P){return function(t){var i=1;while(i<P.length-1&&t>P[i][0]){i++}var a=P[i-1],b=P[i],o=P[i-2]||a,n=P[i+1]||b,v=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))),u=v*.45+offIn(v,0,1)*.55,u2=u*u,u3=u2*u;
  return[1,2].map(function(k){return(2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*(b[k]-o[k])/2+(3*u2-2*u3)*b[k]+(u3-u2)*(n[k]-a[k])/2})}}
/* L: the copies, each with at(ms) giving [x, y, turn, size, width of the face, shown]. Everything goes under the table's rail on its way out */
function offPlay(L,root,ms,path,r){offClear();var T=root.getBoundingClientRect(),e=root.clientLeft,W=OFFL=document.createElement('div'),n=Math.ceil(ms/22);W.className='offl';W.setAttribute('aria-hidden','true');W.style.clipPath='inset('+(T.top+e)+'px '+(innerWidth-T.right+e)+'px '+(innerHeight-T.bottom+e)+'px '+(T.left+e)+'px round 14px)';document.body.appendChild(W);
  L.forEach(function(o,i){var c=o.c,K=[];W.appendChild(c);c.style.left=o.x-(c.offsetWidth||o.w)/2+'px';c.style.top=o.y-(c.offsetHeight||o.w)/2+'px';for(var j=0;j<=n;j++){var q=o.at(ms*j/n);K.push({transform:'translate('+(q[0]-o.x).toFixed(1)+'px,'+(q[1]-o.y).toFixed(1)+'px) rotate('+q[2].toFixed(1)+'deg) scale('+(o.z*q[3]*q[4]).toFixed(3)+','+(o.z*q[3]).toFixed(3)+')',opacity:q[5]})}
    var a=c.animate(K,{duration:ms*spd(),fill:'both'});if(!i){a.onfinish=function(){W.remove();if(OFFL===W){OFFL=null}}}});
  fire('swept',function(u){return path(u*ms)},ms*spd()/1000,r)}
/* hand by hand in the order they were dealt, the dealer's own last, each squared onto the stack. Then it is turned face down and goes to the discard tray, on the dealer's right */
function offCards(L,root){if(!L||!L.length){return}var H=[],T=root.getBoundingClientRect(),ord=G.seats.map(function(s){return s.you?'you':s.name});L.forEach(function(o){var h=H.find(function(q){return q.el===o.hand});if(!h){H.push(h={el:o.hand,n:o.who?ord.indexOf(o.who):99,L:[]})}h.L.push(o)});H.sort(function(a,b){return a.n-b.n});
  var S=Math.max.apply(null,L.map(function(o){return o.w}))*.8,step=Math.min(230,760/Math.max(1,H.length-1)),P=[],all=[];H.forEach(function(h,i){var x=0,y=0;h.t=130+i*step;h.L.forEach(function(o){x+=o.x/h.L.length;y+=o.y/h.L.length;o.t=h.t;all.push(o)});if(!i){P.push([0,x,y])}P.push([h.t,x,y])});
  var e=P[P.length-1],end=e[0]+470,back=document.createElement('div');P.push([e[0]+150,e[1]-S*.35,e[2]+S*.12],[end,T.left-S*.9,T.top+S*1.1]);var path=offPath(P),f0=e[0]+30,f1=e[0]+210;
  function stack(t){var p=path(t),q=path(t-30);return[p[0],p[1],Math.max(-9,Math.min(9,(p[0]-q[0])*.45))]}
  all.forEach(function(o,i){var jx=(Math.random()-.5)*3,jy=(Math.random()-.5)*3-i*.25,jr=(Math.random()-.5)*5,k=S/o.w;o.at=function(t){var p=stack(t),w=offIn(t,o.t-130,o.t),u=offIn(t,f0,f1);return[o.x+(p[0]+jx-o.x)*w,o.y+(p[1]+jy-o.y)*w,(p[2]+jr)*w,1+(k-1)*w,Math.max(.02,1-2*u),u<.5?1:0]}});
  back.className='card back';back.style.setProperty('--cw',S+'px');all.push({c:back,x:e[1],y:e[2],w:S,z:1,at:function(t){var p=stack(t),u=offIn(t,f0,f1);return[p[0],p[1]-all.length*.25,p[2],1,Math.max(.02,2*u-1),u<.5?0:1]}});
  offPlay(all,root,end,path,S*.5)}
/* a bet that lost is pulled in to the dealer's chip tray, at the top of the table */
function offLost(L,root){if(!L){return}var k=G.wk||{};L=L.filter(function(o){if(o.who==='you'){return k.m<0&&!$('mine').querySelector('.stk')}return o.who&&!k['b:'+o.who]&&![].some.call(root.querySelectorAll('.sbst>.stk'),function(e){return offWho(e)===o.who})});if(!L.length){return}
  var T=root.getBoundingClientRect(),P=[],end;L.sort(function(a,b){return b.y-a.y}).forEach(function(o,i){o.t=60+i*150;if(!i){P.push([0,o.x,o.y])}P.push([o.t,o.x,o.y])});end=P[P.length-1][0]+520;P.push([end,T.left+T.width/2,T.top-L[0].w]);var path=offPath(P);
  L.forEach(function(o,i){o.at=function(t){var p=path(t),w=offIn(t,o.t-110,o.t);return[o.x+(p[0]+(i%2?9:-9)*(i?1:0)-o.x)*w,o.y+(p[1]+i*4-o.y)*w,0,1,1,1]}});offPlay(L,root,end,path,L[0].w*.5)}
/* the losing chips are swept up from the far end of the board into one growing pile, off past the zero to the wheel. Winners stay */
export function offSweep(L,root,sel){if(!L){return}var left=[].map.call(root.querySelectorAll(sel),offKey);L=L.filter(function(o){return!left.includes(o.k)});if(!L.length){return}
  var T=root.getBoundingClientRect(),X=!$('lay').hidden&&$('lay').classList.contains('hz'),a=X?'x':'y',b=X?'y':'x',end=1050,N=60,far=Math.max.apply(null,L.map(function(o){return o[a]})),out=(X?T.left:T.top)-34,M=[],n=0,sum=0,c;L.sort(function(p,q){return q[a]-p[a]});c=L[0][b];
  for(var i=0;i<=N;i++){var u=i/N,v=u*.35+offIn(u,0,1)*.65,at=far+(out-far)*v;while(n<L.length&&L[n][a]>=at-6){sum+=L[n][b];L[n].t=Math.max(90,u*end);n++}c+=(sum/Math.max(1,n)-c)*.16;M.push(X?[at,c]:[c,at])}
  function path(t){var q=Math.max(0,Math.min(N-.001,t/end*N)),j=Math.floor(q),f=q-j;return[0,1].map(function(k){return M[j][k]+(M[j+1][k]-M[j][k])*f})}
  L.forEach(function(o,i){var g=Math.random()*6.3,d=Math.min(24,3.4*Math.sqrt(i))*(.75+Math.random()*.4),dx=Math.cos(g)*d,dy=Math.sin(g)*d,tw=(Math.random()-.5)*70;o.at=function(t){var p=path(t),w=offIn(t,o.t-90,o.t+110);return[o.x+(p[0]+dx-o.x)*w,o.y+(p[1]+dy-o.y)*w,tw*w,1,1,1]}});offPlay(L,root,end,path,Math.min(26,9+2.6*Math.sqrt(L.length)))}
export function render(){var n=G.dealer.length,t=$('tbl'),d=G.phase==='done'||G.phase==='broke',C=HADC&&!n?offTake(t,'.card'):null,B=n&&d&&!WASD?offTake(t,'#mine .stk,.sbst>.stk'):null;HADC=n;WASD=d;renderPlay();fitMine();renderCoach();renderCtl();offCards(C,t);offLost(B,t);fire('drawn')}
async function pause(html,hd){
  var ph=G.phase;G.phase='pause';
  G.coach={hd:hd||'Coach',html:html,btns:'<button class="btn" data-k="less">'+(SET.explain==='all'?'Mistakes only':'Stop pausing')+'</button><button class="btn pri" data-k="in" data-v="c">Continue</button>'};
  render();await input();G.coach=null;G.phase=ph;render();
}
async function round(){
  bhPrune();G.out=bjSkip();if(!G.out&&!canDeal())return;
  fire('dealing');
  if(G.out){tipClose()}else{favNext()}G.phase='busy';G.coach=null;G.sideNet=0;G.sideMsg='';G.bsRes={};G.bsDone=false;G.wk={m:0};
  if(app.RULES.csm)newShoe();else if(!SHOE.length||SHOE.length<CUT||SHOEDK!==app.RULES.decks){newShoe();G.coach={hd:'Dealer',html:'New shoe: '+app.RULES.decks+' decks shuffled.'}}
  if(!G.out){coolTick(G.bet+extras());G.lastBet=G.bet}app.WALLET-=G.bet+extras();saveW();G.log=[];
  G.seats=buildSeats();you().sit=G.bet<=0;G.dealer=[];G.hole=null;G.active=null;bjStk(G.bet+extras(),'deal');app.SKIP=false;document.body.classList.remove('skipping');
  render();showSideBoxes();await wait(200);
  return bjFrom('deal');
}
export async function bjFrom(at){if(at==='deal'){await bjDealOut()}return bjPlayOut()}
async function bjDealOut(){
  for(var r=0;r<2;r++){
    for(var i=0;i<G.seats.length;i++){if(G.seats[i].sit)continue;G.seats[i].hands[0].cards.push(draw());render();await wait(320)}
    if(r===0){G.dealer.push(draw());render();await wait(320)}
  }
  if(app.RULES.peek){G.hole=draw();G.hole.back=true;render();await wait(320)}
  G.coach=null;
  var yc=you().hands[0].cards,sm=[],w0=app.WALLET;
  if(app.SIDE.pp){var pr=ppResult(yc[0],yc[1]);if(pr){G.wk.pp=1;app.WALLET+=app.SIDE.pp*(pr[1]+1);G.sideNet+=app.SIDE.pp*pr[1];sm.push('Perfect Pairs: <b class="g">'+pr[0]+' +£'+app.SIDE.pp*pr[1]+'</b>')}else{G.sideNet-=app.SIDE.pp;sm.push('Perfect Pairs: <span class="b">lost £'+app.SIDE.pp+'</span>')}G.log.push({side:'Perfect Pairs',amt:app.SIDE.pp,edge:sideEdge('pp').e})}
  if(app.SIDE.t3){var tr=t3Result(yc[0],yc[1],G.dealer[0]);if(tr){G.wk.t3=1;app.WALLET+=app.SIDE.t3*(tr[1]+1);G.sideNet+=app.SIDE.t3*tr[1];sm.push('21+3: <b class="g">'+tr[0]+' +£'+app.SIDE.t3*tr[1]+'</b>')}else{G.sideNet-=app.SIDE.t3;sm.push('21+3: <span class="b">lost £'+app.SIDE.t3+'</span>')}G.log.push({side:'21+3',amt:app.SIDE.t3,edge:sideEdge('t3').e})}
  if(app.SIDE.top){var tp=t3Result(yc[0],yc[1],G.dealer[0]),tpay={'Suited trips':270,'Straight flush':180,'Three of a kind':90};if(tp&&tpay[tp[0]]){G.wk.top=1;app.WALLET+=app.SIDE.top*(tpay[tp[0]]+1);G.sideNet+=app.SIDE.top*tpay[tp[0]];sm.push('Top 3: <b class="g">'+tp[0]+' +£'+app.SIDE.top*tpay[tp[0]]+'</b>')}else{G.sideNet-=app.SIDE.top;sm.push('Top 3: <span class="b">lost £'+app.SIDE.top+'</span>')}G.log.push({side:'Top 3',amt:app.SIDE.top,edge:sideEdge('top').e})}
  var SN={pp:['Perfect Pairs',sideEdge('pp').e],t3:['21+3',sideEdge('t3').e],top:['Top 3',sideEdge('top').e]};
  for(var bsn in app.BEHSIDE){var bsx=G.seats.filter(function(s){return s.name===bsn})[0];if(!bsx)continue;var bcs=bsx.hands[0].cards;
    ['pp','t3','top'].forEach(function(kd){var am=app.BEHSIDE[bsn][kd];if(!am)return;var rs=sideRes(kd,bcs[0],bcs[1],G.dealer[0]);
      G.bsRes[bsn]=G.bsRes[bsn]||{};G.bsRes[bsn][kd]=rs?{c:'w',t:'+£'+am*rs[1]}:{c:'l',t:'✕'};
      if(rs){G.wk['s:'+bsn+':'+kd]=1;app.WALLET+=am*(rs[1]+1);G.sideNet+=am*rs[1];sm.push(SN[kd][0]+' behind '+bsn+': <b class="g">'+rs[0]+' +£'+am*rs[1]+'</b>')}else{G.sideNet-=am;sm.push(SN[kd][0]+' behind '+bsn+': <span class="b">lost £'+am+'</span>')}
      G.log.push({side:SN[kd][0]+' behind '+bsn,amt:am,edge:SN[kd][1]})})}
  for(var bn in app.BEHIND){var bs=G.seats.filter(function(s){return s.name===bn})[0];if(bs)G.log.push({behind:bn,type:bs.type,amt:app.BEHIND[bn]})}
  var sa=[];['pp','top','t3'].forEach(function(k){if(!app.SIDE[k])return;var res=k==='pp'?ppResult(yc[0],yc[1]):k==='t3'?t3Result(yc[0],yc[1],G.dealer[0]):(function(){var t=t3Result(yc[0],yc[1],G.dealer[0]),tp={'Suited trips':270,'Straight flush':180,'Three of a kind':90};return t&&tp[t[0]]?[t[0],tp[t[0]]]:null})();sa.push({k:k,lab:{pp:'Pairs',top:'Top 3',t3:'21+3'}[k],am:app.SIDE[k],res:res,chips:chipsOf('spot',k,app.SIDE[k])})});
  /* from here the side bets are paid, so the pot and the hand are saved together. The pot shows it once the chips land */
  var bhx=0;for(var bk in app.BEHIND){bhx+=app.BEHIND[bk];}G.sideMsg=sm.join(' · ');ls('ct_w',app.WALLET);bjStk(G.bet+bhx,'play');
  if(sa.length&&SET.anim!=='off'){var sel=$('sanim');sa.forEach(function(x){var bx=sel.querySelector('[data-sk="'+x.k+'"]');if(!bx)return;bx.className='sa '+(x.res?'w':'l');bx.querySelector('.rs').textContent=sel.classList.contains('bes')?(x.res?'+£'+x.am*x.res[1]:'-£'+x.am):x.res?x.res[0]+' +£'+x.am*x.res[1]:'Lost £'+x.am});sel.hidden=false;await wait(900);sel.classList.add('go');await wait(1000);sel.hidden=true;sel.className='sanim'}else $('sanim').hidden=true;
  if(Object.keys(G.bsRes).length&&SET.anim!=='off'){render();await wait(1500)}G.bsDone=true;render();
  if(sm.length){saveW();chipFly($('mine'),app.WALLET-w0,app.WALLET-w0);G.coach={hd:'Result',html:G.sideMsg};render();await wait(1300)}
}
async function bjPlayOut(){
  var up=rv(G.dealer[0].r);
  if(G.hole&&(up===1||up===10)){
    var hv=rv(G.hole.r),bj=(up===1&&hv===10)||(up===10&&hv===1);
    G.coach={hd:'Dealer',pk:1,html:bj?'Dealer has blackjack.':'No blackjack. Play on.'};render();await wait(800);
    if(bj){revealHole();render();await wait(400);return finish()}
  }
  for(var j=0;j<G.seats.length;j++)await playSeat(G.seats[j]);
  await dealerPlay();finish();
}
async function playSeat(seat){
  if(seat.sit)return;
  var up=rv(G.dealer[0].r);
  for(var hi=0;hi<seat.hands.length;hi++){
    var h=seat.hands[hi];if(h.done){continue}G.active={seat:seat,hi:hi};render();
    if(h.cards.length===1){await wait(200);h.cards.push(draw());h.done=!!h.aces;bjStk(G.stkA);render();await wait(320);if(h.aces)continue}
    if(isNat(seat,h)){if(seat.you){G.coach={hd:'Result',html:'Blackjack! Pays 3:2 unless the dealer also makes blackjack.'};render();await wait(900)}else{seat.lbl='Blackjack!';render();await wait(600);seat.lbl=null}continue}
    while(true){
      var i=info(h.cards);if(i.t>=21)break;
      var afford=seat.you?app.WALLET>=h.bet:true;
      var ctx={dbl:h.cards.length===2&&(!h.split||app.RULES.das)&&afford,split:isPair(h.cards)&&seat.hands.length<4&&!h.aces&&afford};
      var o=legal(h.cards,up,ctx),bst=bestAct(o),a;
      if(seat.you)a=await userDecide(h,o,bst,up);
      else{a=botAct(seat.type,h.cards,o);await narrate(seat,h,a,o,bst,up)}
      if(a==='S'){h.done=true;bjStk(G.stkA);break}
      if(a==='H'){h.cards.push(draw());bjStk(G.stkA);render();await wait(340);continue}
      if(a==='D'){if(seat.you){app.WALLET-=h.bet;saveW();G.stkA+=h.bet}h.bet*=2;h.dbl=h.done=true;h.cards.push(draw());bjStk(G.stkA);render();await wait(380);break}
      if(a==='P'){
        if(seat.you){app.WALLET-=h.bet;saveW();G.stkA+=h.bet}
        var c2=h.cards.pop(),ac=rv(c2.r)===1;h.split=true;h.aces=ac;
        seat.hands.splice(hi+1,0,{cards:[c2],bet:h.bet,split:true,aces:ac});bjStk(G.stkA);render();await wait(250);
        h.cards.push(draw());h.done=ac;bjStk(G.stkA);render();await wait(340);if(ac){break}
      }
    }
    render();
  }
  G.active=null;
}
function mkWhy(cb,bst,na){if(na){return'(You can’t '+NAME[cb].toLowerCase()+' now'+(cb==='P'&&you().hands.length>=4?': 4 hands is the limit':': not enough in the pot')+'.) '}return cb&&cb!==bst?'(The chart says '+NAME[cb]+'; this is a rare exception.) ':''}
function mkHead(cb,bst,na){var t='For these exact cards, best is '+NAME[bst];if(cb===bst){t='Basic strategy says '+NAME[bst]}else if(na){t='Best here is '+NAME[bst]}
  return'<b>'+t+'.</b> '+mkWhy(cb,bst,na)}
export async function userDecide(h,o,bst,up){
  G.phase='act';G.opts=o;G.best=bst;G.cur={h:h,up:up};render();
  var a: any=await input(),loss=o[bst]-o[a],close=loss<.005;
  rec(h.cards.map(function(c){return rv(c.r)}),up,a,o,bst);
  GS.dec++;if(a===bst||close)GS.ok++;else GS.cost+=loss*h.bet;saveGS();
  G.log.push({cards:tl(h.cards),up:up,a:a,bst:bst,loss:loss*h.bet,ok:a===bst||close});
  if(a!==bst&&!close&&SET.level==='coach'){
    G.phase='confirm';
    var cb=chartBest(h.cards,up),na=cb&&cb!==bst&&o[cb]===undefined;G.coach={hd:'Coach',html:mkHead(cb,bst,na)+NAME[a]+' costs you about '+gbp(loss*h.bet)+' here on average. '+why(h.cards,up,bst,o)+evMaybe(o,bst,h.bet,a),btns:'<button class="btn" data-k="in" data-v="'+a+'">Keep '+NAME[a].toLowerCase()+'</button><button class="btn pri" data-k="in" data-v="'+bst+'">Use '+NAME[bst].toLowerCase()+'</button>'};
    render();a=await input();G.coach=null;
  }else if(!G.coach||!G.coach.pk)G.coach=null;
  G.phase='busy';render();return a;
}
async function narrate(seat,h,a,o,bst,up){
  seat.lbl=VERB[a];render();
  var loss=o[bst]-o[a],bad=a!==bst&&loss>=.005;
  if(SET.level==='coach'&&(SET.explain==='all'||(SET.explain==='mistakes'&&bad))){
    var t='<b>'+seat.name+'</b> ('+BOTT[seat.type]+') has <b>'+tl(h.cards)+'</b> vs dealer '+upName(up)+' and <b>'+VERB[a].toLowerCase()+'</b>. ';
    t+=bad?'<span class="b">✗ Mistake. Best play is '+NAME[bst]+'</span> (costs them ~'+gbp(loss*h.bet)+'). ':'<span class="g">✓ Correct.</span> ';
    t+=why(h.cards,up,bst);
    if(bad&&!G.mythShown){G.mythShown=true;t+='<div class="note">Myth buster: a bad player "taking the dealer\'s bust card" doesn\'t change your odds. Unseen cards are random either way.</div>'}
    await pause(t,'What '+seat.name+' did');
  }else await wait(600);
  seat.lbl=null;
}
export var ARR='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="vertical-align:-3px;margin-left:4px"><path d="M4 12h15M13 5l7 7-7 7" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';


function revealHole(){G.hole.back=false;G.hole.flipNow=true;G.dealer.push(G.hole);G.hole=null}
function dStop(c){var d=info(c);return dealerStops(d.t,d.soft,app.RULES.h17)}
async function tapWait(){G.revWait=true;render();await new Promise(function(r){app.REVR=r});G.revWait=false}
function liveIn(s){return!s.sit&&s.hands.some(function(h){return info(h.cards).t<=21&&!isNat(s,h)})}
async function dealerDraw(yl){while(!dStop(G.dealer)){var c=draw();if(yl&&dStop(G.dealer.concat([c]))){await tapWait()}G.dealer.push(c);render();await wait(520)}}
async function dealerPlay(){
  G.active=null;G.phase='busy';
  var live=G.seats.some(liveIn);
  var yl=SET.xrev==='on'&&SET.anim!=='off'&&liveIn(you());
  var c2=G.hole||draw(),n2=G.dealer.concat([c2]),wt=yl&&(!live||dStop(n2)||info(n2).t===21);
  if(wt&&!G.hole){c2.back=true;G.hole=c2}if(wt)await tapWait();
  if(G.hole)revealHole();else G.dealer.push(c2);
  render();await wait(520);
  var d=info(G.dealer);
  if(live&&!(G.dealer.length===2&&d.t===21)){await dealerDraw(yl)}
}
function review(){
  if(SET.level==='clean')return'';
  if(!G.log.length)return'<div class="note">No decisions to grade this hand.</div>';
  var gl=G.log.filter(function(d){return!d.side&&d.type!=='friend'}),bad=gl.filter(function(d){return d.behind?d.type!=='pro':!d.ok}).length;
  return(gl.length?'<div style="margin-top:8px"><b class="'+(bad?'b':'g')+'">Your play: '+(bad?bad+' mistake'+(bad>1?'s':''):'perfect ✓')+'</b></div>':'<div class="note">No decisions to grade this hand.</div>')+'<div class="note" style="color:var(--ink)">'+G.log.map(function(d){if(d.behind)d.ok=d.type==='pro';
    if(d.side)return'• '+d.side+' side bet £'+d.amt+(d.edge?' (costs ~'+Math.round(d.edge*1000)/10+'%, '+gbp(Math.round(d.amt*d.edge*100)/100)+' on average)':' (jackpot-style bet: most of your £5 is gone on average)');
    if(d.behind)return d.type==='friend'?'• Played behind '+d.behind:(d.type==='pro'?'✓':'✗')+' Played behind '+d.behind+' ('+BOTT[d.type]+': £10 behind costs '+bhCost(d.type)+')';
    return(d.ok?'✓ ':'✗ ')+NAME[d.a]+' on '+d.cards+' vs '+upName(d.up)+(d.ok?'':' · best was <b>'+NAME[d.bst]+'</b> (costs ~'+gbp(Math.round(d.loss*100)/100)+')');
  }).join('<br>')+'</div>';
}
export function finish(){
  var d=info(G.dealer),dbj=natural(G.dealer),net=0,y=you(),lostExtra=false,w0=app.WALLET;
  G.seats.forEach(function(s){
    if(s.sit)s.hands.forEach(function(h){h.res='';h.net=0});else s.hands.forEach(function(h){
      var i=info(h.cards),nat=isNat(s,h),w=outcome(h.cards,G.dealer,h.split);
      h.net=w*h.bet;h.res=nat&&!dbj?'Blackjack':i.t>21?'Bust':w>0?'Win':w<0?'Lose':'Push';
      if(s.you){app.WALLET+=h.bet+h.net;net+=h.net;G.wk.m+=h.net;if(nat){GS.bj=(GS.bj||0)+1}if(dbj&&(h.dbl||h.split))lostExtra=true}
    });
    if(!s.you&&app.BEHIND[s.name]){var h0=s.hands[0],bw=h0.net/h0.bet,ba=app.BEHIND[s.name];if(bw>=0){G.wk['b:'+s.name]=1}app.WALLET+=ba+ba*bw;net+=ba*bw;s.bres=bresTxt(bw,ba);G.sideMsg=(G.sideMsg?G.sideMsg+' · ':'')+'Behind '+s.name+': '+s.bres}
  });
  if(G.out){G.phase='done';G.active=null;G.coach={hd:'Result',html:'Dealer '+dWord(d,dbj)+'. You sat this one out.'};render();return}
  net+=G.sideNet||0;
  saveW();bjStk(0);GS.hands++;GS.net+=net;saveGS();histBj(y,dbj,net);
  winSnd(net,document.getElementById('mine'),app.WALLET-w0);
  psnAdd(net);if(!frOn()){winBack()}haptic(hapNet(net,30));  G.phase=app.WALLET<10?'broke':'done';G.active=null;bjSweep();
  if(!frOn()){evPlay(net,G.lastBet+extras())}
  G.coach={hd:'Result',html:'Dealer '+dWord(d,dbj)+'. This hand: <b class="'+netCls(net)+'">'+(net===0?'push':sgn(net))+'</b>.'+(lostExtra?' The no-peek rule took your double/split as well.':'')+(G.sideMsg?'<div class="note" style="color:var(--ink)">'+G.sideMsg+'</div>':'')+review()};if(!frOn()){tipAsk(net,$('tbl'))}
  if(y.hands.some(function(h){return h.res==='Blackjack'})){fire('bigWin','blackjack')}
  render();if(!frOn()){careerAsk()}
}
export var BOTD={pro:'Plays perfectly',avg:'Slips about 1 move in 5',bad:'Never hits 12 or more, splits 10s'};

/* who can take an empty seat. friends.js adds its rows */
export function showFree(at){app.SPN='';
  $('seatpop').querySelector('.spc').innerHTML='<div class="hd">Who sits here?</div><div class="grp seatwho">'+Object.keys(BOTT).map(function(t){return'<button class="srw" data-k="seatset" data-v="'+at+'|'+t+'">'+setLab(BOTT[t],BOTD[t])+'<span class="val">+</span></button>'}).join('')+'</div>'+(app.Friends?app.Friends.rows():'')+
    '<button class="btn" data-k="spclose" style="width:100%;margin-top:10px">Cancel</button>';$('seatpop').hidden=false}
/* the sheet of the player whose seat is tapped: their card, and under it the felt for betting behind them, or the hand they are playing.
   SPN is whose it is ('' for any other sheet), SPP the pin that is open, SPE what went wrong. BHC: what £1 behind each bot costs on average at the default rules, from 13 million hands or more each: the bet follows their first hand and never doubles or splits */
var SPP=-1;
var SPE='';
var BHC={pro:.0232,avg:.1016,bad:.1482};
var BHK=[['pp','Pairs'],['top','Top 3'],['t3','21+3'],['main','Behind']];

function bhOf(n,k){return(k==='main'?app.BEHIND[n]:(app.BEHSIDE[n]||{})[k])||0}
function bhSum(n){return BHK.reduce(function(t,k){return t+bhOf(n,k[0])},0)}
function bhAdd(n,k,a){var v=bhOf(n,k)+a;if(k==='main'){if(v>0){app.BEHIND[n]=v}else{delete app.BEHIND[n]}return}var b=app.BEHSIDE[n]=app.BEHSIDE[n]||{};if(v>0){b[k]=v}else{delete b[k]}if(!Object.keys(b).length){delete app.BEHSIDE[n]}}
function bhMine(u){return(u[0]==='behind'||u[0]==='bside')&&u[1]===app.SPN}
function bhCost(t){var d=app.RULES.decks===8&&!app.RULES.peek&&!app.RULES.h17&&app.RULES.dbl==='any'&&app.RULES.das;return'about '+(BHC[t]<.1?Math.round(BHC[t]*1000)+'p':'£'+(BHC[t]*10).toFixed(2))+(d?'':' at the default rules')}
/* what the bots wear: the same card as anyone, put together to show their experience. art and fm go by seat, as names do. The Shop's own items and badges only */
var BOTW={pro:{look:{frame:'platinum',title:'prof'},art:['deco','royal','skyline','banknote'],pins:['bChart master','bSharp','bHigh mileage']},avg:{look:{frame:'silver',title:'shark'},art:['suits','plain','plain','suits'],fm:['c','d','h','f'],pins:['bRegular','bChart 25%']},bad:{look:{frame:'none',title:'rookie'},art:['plain','wheel','plain','wheel'],fm:['j','i','e','b'],pins:['bBullseye']}};
function botP(s){var w=BOTW[s.type];return{look:Object.assign({art:w.art[s.at],fm:w.fm&&w.fm[s.at]},w.look),pins:w.pins}}
/* a friend's pin as this phone knows it: a badge or trophy it hasn't met is left out, so career mode stays a secret */
function pinOf(id){var v=id.slice(1),b=id[0]==='b'&&BADGES.find(function(x){return x[1]===v});if(b){return['<span>'+b[0]+'</span>',b[1],b[2],'']}var t=id[0]==='t'&&app.PCAR?app.PCAR.trophy(+v):null;return t?[t[1],t[0],'A career trophy',' tr']:null}
function seatCard(s,free){var bot=!s.p||!!s.p.bot,p=bot?botP(s):s.p,L=p.look||{},it=function(c){return SHOPI[c].it.find(function(x){return x[0]===L[c]})||SHOPI[c].it[0]},f=it('frame')[0],art=it('art')[0],P=(p.pins||[]).map(pinOf).filter(Boolean),o=P[SPP];
  return'<div class="pv pcv'+(f==='none'?' dk':'')+(art==='plain'?'':' artd')+'" data-sframe="'+f+'" data-sart="'+art+'">'+(art!=='plain'?'':fm('happy',190,FMD[L.fm]?L.fm:'a'))+
    '<div class="pvt"><span>'+c2Dot(s.c2||'')+(bot?'House player':app.Friends.hosts(p.n)?'Host':'Friend')+'</span>'+(free?'<button data-k="seatset" data-v="'+s.at+'|">Remove</button>':'')+'</div>'+
    (P.length?'<div class="pnr">'+P.map(function(x,i){return'<button class="pin got'+x[3]+'" data-k="spin" data-v="'+i+'" aria-label="'+x[1]+'" aria-pressed="'+(i===SPP)+'">'+x[0]+'</button>'}).join('')+'</div>':'')+
    '<b class="pvn">'+s.name+'</b><div class="pvs">'+(o?o[1]+'<i>'+o[2]+'</i>':it('title')[1]+(bot?' · '+BOTT[s.type]+'<i>'+BOTD[s.type]+'</i>':''))+'</div></div>'}
function seatBet(s){var n=s.name,t=bhSum(n),bot=!s.p||s.p.bot;
  return'<div class="bhf">'+BHK.map(function(k){var a=bhOf(n,k[0]),m=k[0]==='main';return'<button class="spot '+(m?'mn':'sm')+'" data-k="bhspot" data-v="'+k[0]+'" aria-label="'+k[1]+', £'+a+'"><span class="sl">'+k[1]+'</span>'+(a?stackHTML(m?chipsOf('behind',n,a):greedyChips(a),m?38:30):'')+'</button>'}).join('')+'</div>'+
    '<p class="bhn'+(SPE?' b':'')+'">'+(SPE||'<b>'+n+' plays, you win or lose with them.</b> '+(bot?SET.level==='clean'?'':'Each £10 behind costs '+bhCost(s.type)+' on average.':'If they sit out, your chips come back.'))+'</p>'+
    '<div class="bhr"><span>Behind '+n+'<b>£'+t+'</b></span><div class="chips">'+[5,10,25,100].map(function(v){return'<button data-k="bhchip" data-v="'+v+'" class="c'+v+(v===app.CHIPB?' on':'')+'" aria-pressed="'+(v===app.CHIPB)+'">£'+v+'</button>'}).join('')+'</div></div>'+
    '<div class="bhb"><button class="btn" data-k="bhundo"'+(app.BSTK.some(bhMine)?'':' disabled')+'>Undo</button><button class="btn" data-k="bhclr"'+(t?'':' disabled')+'>Clear</button><button class="btn pri" data-k="bhdone">Done</button></div>'}
function seatHand(s){var n=s.name,a=app.BEHIND[n]||0,L=(G.sideMsg||'').split(' · ').filter(function(x){return x.toLowerCase().includes('behind '+n.toLowerCase()+': ')}).map(function(x){return x.replace(' behind '+n,'')}),many=s.hands.length>1,cs=function(c,t){return'<div><div class="cards" style="--cw:'+(many?34:46)+'px">'+c.map(function(x){return cH(Object.assign({},x,{shown:true}))}).join('')+'</div>'+t+'</div>'};
  return'<div class="bhf">'+(s.hands[0].cards.length?s.hands.map(function(h){return cs(h.cards,'£'+h.bet+(h.dbl?' doubled':'')+' · '+tl(h.cards)+(h.res?' · <b class="'+netCls(h.net)+'">'+h.res+'</b>':''))}).join('')+(G.dealer.length?cs(G.dealer,'Dealer '+dLabel()):''):'<span>'+(s.tag||'Waiting for cards')+'</span>')+'</div>'+
    '<p class="bhn">'+((a&&!s.bres?['£'+a+' behind '+n]:[]).concat(L).join('<br>')||'You have nothing behind '+n+' this hand.')+'</p>'+
    '<div class="row2">'+(G.phase==='done'&&!frOn()?'<button class="btn" data-k="spclose">Close</button><button class="btn pri" data-k="bhnew">Bet behind</button>':'<button class="btn" data-k="spclose" style="grid-column:1/-1">Close</button>')+'</div>'}
export function showSeat(name){
  var s=G.seats.find(function(x){return x.name===name&&!x.you}),wh=frOn()&&app.Friends.at==='rl',h;if(!s){return}if(app.SPN!==name){app.SPN=name;SPP=-1;SPE=''}
  shRules();h=wh?'<button class="btn" data-k="spclose" style="width:100%">Close</button>':G.phase==='bet'?seatBet(s):seatHand(s);
  $('seatpop').querySelector('.spc').innerHTML='<div class="pcs'+(wh?' one':'')+'"><div class="sgrab"></div>'+seatCard(s,frOn()?app.Friends.boss&&!!s.p.bot&&!wh:seatOpen())+'<div class="pcb">'+h+'</div></div>';$('seatpop').hidden=false;
}
/* the players changed while a sheet was open: it follows them, or closes with the one who left */
export function seatSeen(){if($('seatpop').hidden||!app.SPN){return}if(G.seats.some(function(x){return x.name===app.SPN&&!x.you})){showSeat(app.SPN)}else{$('seatpop').hidden=true}}
export function bhTap(k,v){SPE='';
  if(k==='spin'){SPP=SPP===+v?-1:+v}
  else if(k==='bhchip'){app.CHIPB=+v;render()}
  else if(k==='bhnew'){if(G.phase==='done'){bjKeep();render()}}
  else if(k==='bhdone'){if(bhOf(app.SPN,'main')>0&&bhOf(app.SPN,'main')<10){SPE='Behind needs at least £10.'}else{$('seatpop').hidden=true;return}}
  else if(G.phase==='bet'){
    if(k==='bhspot'){var room=app.WALLET-G.bet-extras(),c=[100,25,10,5].find(function(x){return x<=Math.max(5,app.CHIPB)&&x<=room});if(c){app.CHIPB=c;bhAdd(app.SPN,v,c);app.BSTK.push([v==='main'?'behind':'bside',app.SPN,c,v])}else{SPE='Not enough in the pot for that.'}}
    if(k==='bhundo'){var i=app.BSTK.findLastIndex(bhMine);if(i>=0){bhOff(app.BSTK.splice(i,1)[0])}}
    if(k==='bhclr'){delete app.BEHIND[app.SPN];delete app.BEHSIDE[app.SPN];app.BSTK=app.BSTK.filter(function(u){return!bhMine(u)})}
    G.coach=null;render()}
  showSeat(app.SPN)}
export function bhOff(u){bhAdd(u[1],u[0]==='behind'?'main':u[3],-u[2])}
export function greedyChips(a){var out=[],d=[100,25,10,5,2];d.forEach(function(x){while(a>=x-1e-9&&out.length<5000){out.push(x);a-=x}});return out}
export function fitChips(list,amt){var t=0;list.forEach(function(x){t+=x});if(!list.length||!amt)return amt?greedyChips(amt):[];if(t===amt)return list;if(t*2===amt)return list.concat(list);return greedyChips(amt)}
export function chipsOf(k,v,amt){var src=G.phase==='bet'?app.BSTK:(G.stk||[]);return fitChips(src.filter(function(u){return u[0]===k&&u[1]===v}).map(function(u){return u[2]}),amt)}
export function stackHTML(list,cs){if(!list.length)return'';var MAX=6,show=list.slice(-MAX),more=list.length-show.length,h='<span class="stk" style="width:'+cs+'px;height:'+(cs+(show.length-1)*3)+'px">';show.forEach(function(v,i){h+='<span class="chip '+chipCls(v)+'" style="width:'+cs+'px;height:'+cs+'px;bottom:'+(i*3)+'px;font-size:'+Math.round(cs*.27)+'px;border-width:'+(cs<26?2:3)+'px">'+(i===show.length-1?'£'+v:'')+'</span>'});if(more)h+='<span class="stkm">+'+more+'</span>';return h+'</span>'}
export function chipCls(a){return'c'+(a>=100?'100':a>=25?'25':a>=10?'10':a>=5?'5':'2')}
// ---------- blackjack guide: chart, progress, rules
function chartEdges(){var R=[...document.querySelectorAll('#chart tr')].map(function(tr){return[...tr.querySelectorAll('td')]});
  function st(r,c){var td=R[r]&&R[r][c];if(!td){return''}if(td.classList.contains('miss')){return'm'}return''}
  R.forEach(function(row,r){row.forEach(function(td,c){var s=st(r,c);if(!s){return}td.classList.add('gm');if(st(r-1,c)!==s){td.classList.add('et')}if(st(r+1,c)!==s){td.classList.add('eb')}if(st(r,c-1)!==s){td.classList.add('el')}if(st(r,c+1)!==s){td.classList.add('er')}})})}
export function drawChart(){
  if(!app.chartDirty)return;app.chartDirty=false;
  var ups=[2,3,4,5,6,7,8,9,10,1],h='<tr><th class="rl"></th>'+ups.map(function(u){return'<th data-k="chcol" data-v="'+u+'"'+(app.CHCOL===u?' class="hc"':'')+'>'+(u===1?'A':u)+'</th>'}).join('')+'</tr>';
  document.querySelectorAll('#chsec button').forEach(function(b){b.classList.toggle('on',b.dataset.v===app.CHSEC)});
  function row(lab,c,key){
    h+='<tr><th class="rl">'+lab+'</th>';
    ups.forEach(function(u){
      var E=Engine(u,app.RULES,app.RULES.peek,c),o=E.options(c),b=bestAct(o),t=b;
      if(b==='D'){var vs=c[0]+c[1],a=c[0]===1||c[1]===1;t=E.stand(a&&vs+10<=21?vs+10:vs)>E.hit(vs,a)?'Ds':'D'}
      var w=WK[key+'|'+u],sr=SR[key+'|'+u],miss=sr&&sr.m>0&&sr.b<2,ms=mastered(key+'|'+u);
      h+='<td data-k="chc" data-v="'+lab+'|'+u+'|'+c.join(',')+'" class="a'+t+(miss?' miss':'')+(ms?' ms':' um')+(app.CHCOL&&app.CHCOL!==u?' dim':'')+(app.CHCOL===u?' hc':'')+'"'+(miss?' data-m="'+sr.m+'"':'')+'>'+(t==='P'?'Sp':t)+'</td>';
    });h+='</tr>';
  }
  if(app.CHSEC==='H'){row('5-8',[2,6],'H8');[[2,7],[3,7],[2,9],[10,2],[10,3],[10,4],[10,5],[10,6]].forEach(function(c){row(String(c[0]+c[1]),c,'H'+(c[0]+c[1]))});row('17+',[10,7],'H17')}
  else if(app.CHSEC==='S'){for(var x=2;x<=9;x++)row('A,'+x,[1,x],'S'+(11+x))}
  else{for(x=2;x<=10;x++)row(x+','+x,[x,x],'P'+x);row('A,A',[1,1],'P1')}
  $('chart').innerHTML=h;chartEdges();
}
export function stm(a){a=Math.abs(a);if(a<1000){return'£'+a.toFixed(2)}if(a<9999.5){return'£'+Math.round(a).toLocaleString('en-GB')}if(a>=999500){return'£'+(a/1e6).toFixed(1)+'m'}return'£'+(a/1000).toFixed(a<99950?1:0)+'k'}
export function pmSign(v){if(v>0){return'+'}return v<0?'-':''}
function rmCls(gp){if(gp===null||SET.level==='clean'){return''}if(gp>=95){return'g'}return gp<85?'b':''}
export function vbCls(sp){if(sp===null){return''}if(sp>=80){return'g'}return sp<50?'b':''}

/* what this area listens for, once the page is there */
export function init() {
dropSetup();
window.addEventListener('resize',function(){setTimeout(function(){var p=$('tpan');if(p&&!p.hidden&&p._host){panPlace(p,p._host.getBoundingClientRect())}document.querySelectorAll('.tdrop').forEach(function(d){if(!d.hidden&&d._host)dropPlace(d,d._host)});fitBars();fitMine()},60)});
(function(){var q=0;function tag(){q=0;document.querySelectorAll('div[data-k],span[data-k]').forEach(function(e){if(!e.hasAttribute('role')){e.setAttribute('role','button');e.tabIndex=0}})}new MutationObserver(function(){if(!q){q=requestAnimationFrame(tag)}}).observe(document.body,{childList:true,subtree:true});tag();document.addEventListener('keydown',function(e){var t=e.target;if((e.key==='Enter'||e.key===' ')&&t&&t.getAttribute&&t.getAttribute('role')==='button'&&t.tagName!=='BUTTON'){e.preventDefault();t.click()}})})();
}
