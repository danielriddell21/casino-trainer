/* Play with friends: the normal blackjack and roulette tables, with friends in the bots' seats.
   The table server (workers/tables/) runs every hand and spin. This file turns what it says into G, or RB and RBB, the state the Play tables draw, and sends taps back.
   Your pot stays on this phone: it moves by what the server's copy of it moved (S.b), so chips won in Practice are never lost, and closing the app never undoes a hand.
   S, kept in ct_fr while you have a seat: c code, n your number there, b the server's copy of your pot when last seen, p that pot before this hand, f the last round counted */
import { $, SET, VERB, c2Look, c2Put, gbp, haptic, ls, saveW, wait, xclose, xmod } from '../shared/core.ts';
import { app } from '../shared/state.svelte.ts';
import { evToast } from '../shell/events.ts';
import { ARR, BOTD, BOTT, G, bhPrune, bjBig, bjKeep, canDeal, coolTick, extras, favNext, finish, isNat, legal, render, renderCoach, rmsgHide, seatOpen, seatSeen, sideEdge, tbT, tipClose, userDecide, you } from '../blackjack/blackjack.ts';
import { c2Deal, c2Mine, me, rulesChanged, setLab, syncUI } from '../shell/settings.ts';
import { SHOP, shopApply } from '../shop/shop.ts';
import { pinAll } from '../shell/player-card.ts';
import { rOk, rWarn, rbSync, renderR, rlLand, wheelGo } from '../roulette/roulette.ts';
import { NAV, gameGo, show } from '../shell/nav.ts';
import * as Rules from '../../rules.js';
import { SEATS, bestAct, info, retFor, rv, sideRes } from '../../rules.js';
import { badgeCheck } from '../practice/practice.ts';


const SRV=window.FRSRV||'wss://casino-trainer-tables.cloudflare-vu79m.workers.dev/t/',TABLE={decks:8,peek:false,h17:false,dbl:'any',das:true,csm:true};
const BACK=[400,1000,2000,4000,8000];
let S=ls('ct_fr')||null,on=false,ws=null,up=false,V=null,due=0,Q=[],busy=false,tries=0,asked='',rd=0,cards={},bye=false,first=true,pong=0,retry=0,say='',zero=true,sent='{}',polled='',took=false;

const mine=v=>v.players.find(p=>p.n===v.me);
const sum=(b): number=>Object.values<number>(b).reduce((m,a)=>m+a,0);
const GAME={bj:'blackjack',rl:'roulette'};
const wheel=()=>V.game==='rl';
// somebody who has walked away gets their chips back instead of losing round after round
let touched=performance.now();const idle=()=>document.hidden||performance.now()-touched>app.Friends.away;
document.addEventListener('pointerdown',()=>{touched=performance.now()},true);
const keep=()=>ls('ct_fr',S);
const toast=t=>evToast('🎩 '+t);
const myBets=()=>Object.fromEntries([['main',G.bet],['pp',app.SIDE.pp],['top',app.SIDE.top],['t3',app.SIDE.t3],...V.players.filter(p=>p.n!==V.me).flatMap(p=>[['b'+p.n+'.main',app.BEHIND[p.name]],...Object.entries(app.BEHSIDE[p.name]||{}).map(x=>['b'+p.n+'.'+x[0],x[1]])])].filter(x=>x[1]>0));
// the bets behind other players as the server has them: [player, main, pp, top or t3, stake, key]
const backs=b=>Object.keys(b).map(k=>{const m=/^b(-?\d+)\.(\w+)$/.exec(k);return m&&[V.players.find(p=>p.n===+m[1]),m[2],b[k],k]}).filter(x=>x&&x[0]);
function backed(b){app.BEHIND={};app.BEHSIDE={};backs(b).forEach(([p,k,a])=>{if(k==='main'){app.BEHIND[p.name]=a}else{app.BEHSIDE[p.name]={...app.BEHSIDE[p.name],[k]:a}}})}

// ---------- the connection. An iPhone drops it whenever the app leaves the screen, and doesn't always say so
function send(m){if(ws&&ws.readyState===1&&up){ws.send(JSON.stringify(m));return true}toast('Reconnecting…');return false}
function hang(){up=false;clearTimeout(retry);if(ws){ws.onopen=ws.onmessage=ws.onclose=null;ws.close();ws=null}}
function dial(){
  hang();if(!S){return}Q=[];
  const w=ws=new WebSocket(SRV+S.c);first=true;
  // a connection that never opens or never answers is dropped and tried again
  retry=setTimeout(lost,7000);
  w.onopen=()=>{const m=me(),e=SHOP.eq,look={};ls('ct_me',m);['cb','felt','fd','chips','ce','art','frame','title','fm'].forEach(k=>{look[k]=e[k]});
    w.send(JSON.stringify({k:'join',proto:Rules.PROTO,id:m.id,name:m.name,pot:app.WALLET,c2:$('s_c2').value,look:look,pins:pinAll(),bots:SET.bots}))};
  w.onmessage=e=>{
    pong=0;if(e.data==='pong'){return}
    const m=JSON.parse(e.data);if(m.no){refused(m.no);return}
    if(!up){up=true;tries=0;clearTimeout(retry)}
    m.at=performance.now();due=m.at+m.left;Q.push(m);run()};
  w.onclose=e=>{closed(e.code,e.reason)};
}
function lost(){
  hang();if(!S){return}
  tries++;if(on){render();clock()}
  // Safari can get stuck and refuse every new connection until the page is loaded again
  if(tries===5&&on&&navigator.onLine&&!document.hidden&&!sessionStorage.getItem('fr_re')){sessionStorage.setItem('fr_re','1');location.reload();return}
  retry=setTimeout(dial,BACK[Math.min(tries,BACK.length)-1]);
}
function closed(code,why){
  if(code===4000){stop('Your table is open on another screen');return}
  if(code===4001){gone(why==='table full'?'That table is full':"Couldn't join that table");return}
  if(code===4002){gone('Close the app and open it again to update, then join');return}
  if(code===4004){gone(on||S&&S.n?'Your table has closed':'No table has that code');return}
  lost();
}
function refused(why){
  if(why==='not enough chips'){toast('The table only knows the '+gbp(S.b)+' you sat down with. Leave and join again to bring more');if(on&&wheel()){chips(mine(V).bets);renderR()}else if(on){G.phase='bet';render()}}
  else if(why==='they just said no'){toast('They just said no. Give it a moment')}
  // a move the table didn't take: ask for it again
  else if(V&&V.phase==='act'&&asked){asked='';Q.push(V);run()}
  else if(why==='not at this table'||why==='join first'){dial()}
}
// asks if the line is still there. No answer in 2.5 seconds: dial again
function check(){if(!S||document.hidden){return}if(!ws||ws.readyState!==1||!up){tries=0;dial();return}
  const w=ws;pong=1;w.send('ping');setTimeout(()=>{if(pong&&ws===w){tries=0;dial()}},2500)}
document.addEventListener('visibilitychange',check);window.addEventListener('online',check);setInterval(()=>{if(up){check()}},20000);

// ---------- sitting down and leaving
function join(c){S={c:c,n:0,b:0,p:0,f:0};bye=false;tries=0;dial()}
function host(){
  const slow=setTimeout(()=>{toast('Opening a table…')},700);$('seatpop').hidden=true;
  fetch(SRV.replace(/^ws/,'http')+'new',{method:'POST'}).then(r=>{clearTimeout(slow);if(r.status===429){throw new Error('That is a lot of tables. Try again in a minute')}if(!r.ok){throw new Error('')}return r.json()},()=>{throw new Error('')}).then(r=>{join(r.code);say='host'}).catch(e=>{clearTimeout(slow);toast(e.message||"Couldn't open a table. Check your connection and try again")});
}
function askCode(bad?){
  const n=me().name;$('seatpop').hidden=true;
  xmod('<div class="xh">Join a table</div><p>Type the 5-letter code from your friend. You join as '+(n||'Player')+'.</p><input id="frc" class="frc" maxlength="5" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Table code"><p class="note b frbad"'+(bad?'':' hidden')+'>'+(bad||'')+'</p><div class="row2"><button class="btn" data-k="xclose">Cancel</button><button class="btn pri" data-k="frgo">Join</button></div>');
  $('frc').focus();
}
function go(){const c=$('frc').value.toUpperCase().trim();if(!/^[BCDFGHJ-NP-TV-XZ2-9]{5}$/.test(c)){const b=document.querySelector('.frbad');b.textContent="That code doesn't look right.";b.hidden=false;return}xclose();join(c)}
// nothing of yours is on the table between hands, so you can only leave then
function inHand(){return on&&(V.phase==='act'&&sum(mine(V).bets)>0||V.phase==='spin'&&sum(mine(V).bets)>0&&S.f!==V.round)}
const round=()=>wheel()?'spin':'hand';
function leave(){$('seatpop').hidden=true;if(!S){return}if(inHand()){bye=true;toast('You leave after this '+round());return}if(up){ws.send('{"k":"leave"}')}gone('You left the table')}
// the seat is gone, so a hand left unfinished can't be paid: its bet comes back
function refund(){if(S&&S.p>S.b){const back=S.p-S.b;app.WALLET+=back;saveW();toast(gbp(back)+' from your unfinished bet came back')}}
function gone(why){if(!on&&S&&!S.n&&why.includes('table')&&!why.startsWith('You')){S=null;ls('ct_fr',0);stop('');askCode(why+'.');return}refund();S=null;ls('ct_fr',0);stop(why)}
function stop(why){
  const was=on;hang();S=null;on=false;V=null;Q=[];asked='';bye=false;cards={};app.PEND=null;ballot();
  if(was){SET.partage=zero;c2Put(c2Mine());app.RSPIN=false;rbSync(true);renderR();app.RULES=Object.assign({},TABLE,ls('ct_r')||{});G.out=false;bjKeep();rulesChanged();syncUI();shopApply();render()}
  clock();if(why){toast(why)}
}

// ---------- what the server says, one message at a time, at the speed of a real deal
async function run(){
  if(busy){return}busy=true;
  while(Q.length){
    // a hand against the bots is finished first
    while(!on&&S&&(!seatOpen()||app.RSPIN)){await new Promise(r=>{setTimeout(r,300)})}
    const v=Q.shift();if(!S||!v){break}
    if(Q.length>3||document.hidden){app.SKIP=true}
    try{await play(v)}catch(e){console.error(e)}
  }
  busy=false;
}
function sit(){
  on=true;app.BEHIND={};app.BEHSIDE={};app.BSTK=[];app.RULES=Object.assign({},TABLE);zero=SET.partage;SET.partage=true;rulesChanged();syncUI();sessionStorage.removeItem('fr_re');
  if(!S.n){NAV.v='play'}
  if(say==='host'){say='';sheet()}else if(!S.n){toast('You joined table '+S.c)}
}
async function play(v){
  const m=mine(v),fresh=first,old=V;if(!m){return}
  first=false;V=v;const moved=!on||!old||old.game!==v.game;if(!on){sit()}look();if(moved){move(old)}
  if(old&&old.vote&&!old.vote.soon&&!v.vote&&!moved){toast((old.host===v.me&&!took?'Not enough said yes. ':'')+'Staying on '+GAME[v.game])}
  if(!v.vote){took=false}ballot();
  if(S.n!==m.n){refund();S.n=m.n;S.b=S.p=m.pot;S.f=0}
  if(fresh){asked=''}
  if(wheel()){await spin(v,m,fresh,old)}
  else if(v.phase==='bet'){betting(m,fresh,old)}
  else if(v.phase==='act'||v.phase==='pay'){await hand(v,m,fresh,old)}
  clock();
  if(bye&&!inHand()){leave()}
}
// the pot on this phone moves by what the server's copy moved
function pot(m){const d=m.pot-S.b;S.b=m.pot;if(V.phase!=='act'&&V.phase!=='spin'){S.p=m.pot}if(d){app.WALLET=Math.max(0,app.WALLET+d);saveW()}keep()}
// the table has changed game, or you have just sat down: its page, with a clean layout
function move(old){
  G.bet=0;Object.assign(app.SIDE,{pp:0,top:0,t3:0});backed({});app.BSTK=[];if(old){$('seatpop').hidden=true}G.phase='bet';G.out=false;G.coach=null;app.PEND=null;asked='';app.RB={};app.RCALL={};app.RSTK=[];sent='{}';tipClose();
  if(wheel()){app.RHIST=V.spins.slice()}
  seats();if(NAV.v==='play'){show()}
  if(old&&old.game!==V.game){toast('The table moved to '+GAME[V.game])}
}

// ---------- roulette: everyone's chips on one layout, and one wheel. Your own chips go to the server as you put them down
function chips(b){if(JSON.stringify(b)!==JSON.stringify(app.RB)){app.RB={...b};app.RCALL={};app.RSTK=Object.keys(app.RB).map(k=>[k,app.RB[k]])}sent=JSON.stringify(app.RB)}
function shut(){return on&&wheel()&&(!up||V.phase!=='bet'||mine(V).ready)}
function theirs(){app.RBB={};app.RBNEW=false;V.players.filter(p=>p.n!==V.me).forEach(p=>{app.RBB[p.at]={t:p.bot,b:{...p.bets}}});seats()}
async function spin(v,m,fresh,old){
  if(fresh){chips(m.bets)}
  // a new round starts with nothing down at the server, so chips that stayed on are sent again
  if(v.phase==='bet'){if(!old||old.phase!=='bet'){sent=JSON.stringify(m.bets);if(idle()){app.RB={};app.RCALL={};app.RSTK=[]}}pot(m);theirs();c2Put(c2Mine());renderR();return}
  if(S.f===v.round){if(v.phase==='pay'){pot(m);renderR()}return}
  // the server's word on what was down when the wheel started
  chips(m.bets);if(!old||old.phase==='bet'||fresh){theirs()}
  if(v.phase==='spin'){pot(m)}
  const tot=sum(m.bets),ws=tot?rWarn(app.RB,tot):[],stk=app.RSTK.map(e=>e.g?{g:e.g.slice(),cb:e.cb,tot:e.tot}:e.slice());
  app.RBOK=false;tipClose();rmsgHide();app.RSPIN=true;if(tot){coolTick(tot);favNext();app.RLAST={...app.RB}}renderR();
  // a phone that comes back late sees the number, not the spin
  await wheelGo(v.n,false,v.phase==='pay'||document.hidden||v.at+v.left-performance.now()<3000);
  if(!on){app.RSPIN=false;renderR();return}
  // rlBook pays the bets now. The server does it a moment later, so its copy of the pot is moved on here
  const ret=retFor(m.bets,v.n,true),end=v.phase==='spin'?m.pot+ret:m.pot;
  app.RHIST=v.spins.slice(v.phase==='pay'?1:0);app.WALLET+=end-S.b-ret;S.b=S.p=end;S.f=v.round;rlLand(v.n,tot,ws,stk);app.WALLET=Math.max(0,app.WALLET);saveW();keep();setTimeout(badgeCheck,1200);
}
// renderR calls this each time the layout is drawn: the main button, and any change to your chips goes out
function board(b,broke){
  const no=!up?'Reconnecting…':{bet:'Waiting…',spin:'Spinning…',pay:'Next spin soon'}[V.phase];
  if(shut()||app.RSPIN){b.textContent=no;b.disabled=true;b.classList.remove('pri');b.dataset.k='rspin';return}
  const j=JSON.stringify(app.RB);
  if(!broke&&j!==sent&&!document.hidden&&send({k:'bet',b:app.RB})){sent=j}
}
function rready(){if(shut()||app.RSPIN||!rOk()){return}app.RBOK=false;tipClose();if(send({k:'ready'})){mine(V).ready=true;renderR()}}

// ---------- changing game: the host asks, and more than half have to say yes
// true: the table deals with it, so the page stays where it is
function game(g){
  if(NAV.v!=='play'){return false}
  if(g===V.game){return true}
  if(V.host!==V.me){xmod('<div class="xh">Leave your table?</div><p>Only the host can move the table to '+GAME[g]+'. To play it now, leave first.</p><div class="row2"><button class="btn" data-k="xclose">Stay</button><button class="btn pri" data-k="frout" data-v="'+g+'">Leave table</button></div>');return true}
  if(V.vote){return true}
  if(send({k:'game',v:g})&&V.phase!=='bet'){toast(V.players.some(p=>!p.bot&&p.n!==V.me)?'Your friends are asked after this '+round():'You change game after this '+round())}
  return true;
}
// the popup follows the vote. Another popup that is open is left alone until it closes
function ballot(){
  const t=on&&V&&V.vote,x=$('xmod'),mineOpen=!x.hidden&&!!x.querySelector('.frvote');
  if(!t||t.soon||(t.said&&V.host!==V.me)||took){polled='';if(mineOpen){xclose()}return}
  if(!mineOpen){if(!x.hidden){return}polled=''}
  const boss=V.host===V.me,k=[t.v,t.yes,t.all].join();
  if(k!==polled){polled=k;
    xmod('<div class="xh">'+(boss?'Asking your friends':'Change to '+GAME[t.v]+'?')+'</div><p>'+(boss?'More than half have to say yes to '+GAME[t.v]+'.':'The host wants to change game. Chips you have down come back.')+'</p><div class="frvote"><b>'+t.yes+' of '+t.all+' said yes</b><i></i></div>'+
      (boss?'<button class="btn" data-k="frstay" style="width:100%">Cancel</button>':'<div class="row2"><button class="btn" data-k="frno">No, stay</button><button class="btn pri" data-k="fryes">Yes, change</button></div>'))}
  x.querySelector('.frvote i').textContent=Math.max(0,Math.ceil((V.at+t.left-performance.now())/1000))+'s';
}
function answer(yes){const t=V&&V.vote;if(t&&send({k:'vote',g:t.v,v:yes})){t.said=true;if(yes&&t.all-t.yes>1){toast('You said yes. Waiting for the others')}ballot()}}

function betting(m,fresh,old){
  pot(m);app.PEND=null;asked='';
  if(fresh&&sum(m.bets)){G.bet=m.bets.main||0;['pp','top','t3'].forEach(k=>{app.SIDE[k]=m.bets[k]||0});backed(m.bets)}
  if(G.dealer.length||!['bet','busy'].includes(G.phase)){bjKeep()}
  G.out=false;G.phase=m.ready?'busy':'bet';app.CM='bet';const back=bhPrune();seats();render();seatSeen();
  if(back&&!fresh&&old&&old.phase==='bet'&&!m.ready){send({k:'bet',b:myBets()})}
  // chips left down from the last hand play again, as in roulette
  if(old&&old.phase!=='bet'&&!fresh&&tbT()){if(idle()){G.bet=0;Object.assign(app.SIDE,{pp:0,top:0,t3:0});backed({});render()}else if(canDeal()){send({k:'bet',b:myBets()})}}
}
// Left to right the others sit in the order they play: the host first, then the seats
function order(v){const m=mine(v),s=m.at<0?SEATS:[-1].concat(SEATS.filter(a=>a!==m.at));return at=>at===m.at?null:SEATS[s.indexOf(at)]}
function tag(p){
  if(p.bot){return BOTT[p.bot]}if(!p.on){return'Away'}
  const b=sum(p.bets),bet=V.phase==='bet';
  if(b&&(bet||wheel()||p.hands.length)){return gbp(b)+(bet&&p.ready?' · Ready':'')}
  return bet&&!p.ready?'Betting':'Sitting out'}
function chairs(v){const C=colours(),at=order(v),L=v.players.map(p=>{const me=p.n===v.me;return{p:p,you:me,name:me?'You':p.name,at:at(p.at),c2:C[p.n],type:p.bot||'pro',tag:tag(p),ins:0,sit:!p.hands.length,hands:[{cards:[],bet:me?G.bet:p.bets.main||0}]}});return L.sort((a,b)=>Number(b.you)-Number(a.you))}
function seats(){G.seats=chairs(V);G.seats.forEach(s=>{s.sit=false});G.dealer=[];G.hole=null;G.active=null;cards={}}
// the same card object as last time, so only new cards are dealt in
function card(k,c,shown){const o=cards[k];if(o&&o.r===c.r&&o.s===c.s){return o}return(cards[k]={r:c.r,s:c.s,shown:shown,fresh:!shown})}
function begin(v,m){
  rd=v.round;cards={};app.SKIP=false;document.body.classList.remove('skipping');
  const had=extras();G.out=!sum(m.bets);G.log=[];G.sideNet=0;G.sideMsg='';G.wk={m:0};G.bsRes={};G.bsDone=true;G.coach=null;G.lastBet=G.bet;G.stk=app.BSTK.slice();app.BSTK=[];
  $('seatpop').hidden=true;tipClose();
  backed(m.bets);if(!G.out&&tbT()<had){toast('Your chips behind a player who sits out came back')}
  if(G.out){return}
  G.bet=m.bets.main||0;coolTick(sum(m.bets));
  // only side bets are paid before the hands are, so what is won so far is theirs
  const c=m.hands.length?m.hands[0].cards:[],out=[];G.sideNet=m.won-m.hands.reduce((t,h)=>t+(h.w||0)*h.bet,0)-rode(m).reduce((t,x)=>t+x[1]*x[0],0);
  ['pp','top','t3'].forEach(k=>{const a=m.bets[k]||0;app.SIDE[k]=a;if(!a){return}
    const nm={pp:'Perfect Pairs',top:'Top 3',t3:'21+3'}[k],r=c[1]?sideRes(k,c[0],c[1],v.dealer[0]):null;
    G.log.push({side:nm,amt:a,edge:sideEdge(k).e});
    if(m.side[k]){G.wk[k]=1;out.push(nm+': <b class="g">'+m.side[k]+(r&&r[0]===m.side[k]?' +£'+a*r[1]:'')+'</b>')}else{out.push(nm+': <span class="b">lost £'+a+'</span>')}});
  backs(m.bets).forEach(([p,k,a,id])=>{
    if(k==='main'){G.log.push({behind:p.name,type:p.bot||'friend',amt:a});return}
    const nm={pp:'Perfect Pairs',top:'Top 3',t3:'21+3'}[k]+' behind '+p.name,q=p.hands[0].cards,r=q[1]?sideRes(k,q[0],q[1],v.dealer[0]):null,won=m.side[id];
    G.log.push({side:nm,amt:a,edge:sideEdge(k).e});
    if(won){G.wk['s:'+p.name+':'+k]=1;out.push(nm+': <b class="g">'+won+(r&&r[0]===won?' +£'+a*r[1]:'')+'</b>')}else{out.push(nm+': <span class="b">lost £'+a+'</span>')}});
  G.sideMsg=out.join(' · ');
}
// the bets behind that are paid with somebody's first hand: [what £1 won, stake]
const rode=m=>backs(m.bets).filter(x=>x[1]==='main'&&x[0].hands.length).map(x=>[x[0].hands[0].w||0,x[2]]);
// what the last player did, for the label over their seat
function did(old,v){
  if(!old||old.phase!=='act'||old.round!==v.round||!old.turn){return null}
  const t=old.turn,of=x=>(x.players.find(p=>p.n===t.n)||{}).hands,a=of(old),b=of(v);
  if(!a||!b||t.n===v.me){return null}
  const more=b[t.h].cards.length>a[t.h].cards.length,same=v.turn&&v.turn.n===t.n&&v.turn.h===t.h;
  let k='S';if(b.length>a.length){k='P'}else if(b[t.h].dbl){k='D'}else if(more){k='H'}
  if(k==='S'&&same){return null}
  return{n:t.n,lbl:VERB[k]}}
// the players and the dealer as this message has them. The cards not seen before come back in the order a dealer deals: a card each, the dealer's, a second each; then the dealer's last cards
function lay(v,fresh,act){
  const L=chairs(v),D=v.dealer.map((c,i)=>card('d'+i,c,fresh)),all=[];
  L.filter(s=>!s.sit).forEach(s=>{
    s.hands=s.p.hands.map((h,i)=>({cards:h.cards.map((c,j)=>card(s.p.n+'.'+i+'.'+j,c,fresh)),bet:h.bet,split:!!h.split,aces:!!h.aces,dbl:!!h.dbl,done:!!h.done}));
    if(act&&act.n===s.p.n){s.lbl=act.lbl}
    s.hands.forEach(h=>{h.cards.forEach((c,j)=>{all.push([h.cards,c,j*2])})})});
  D.forEach((c,j)=>{all.push([D,c,j?1000+j:1])});
  return{L:L,D:D,deal:all.filter(x=>x[1].fresh).sort((x,y)=>x[2]-y[2])}}
async function hand(v,m,fresh,old){
  const again=asked===key(v)&&v.phase==='act';
  if(v.round!==rd||fresh){begin(v,m)}
  const t=lay(v,fresh,did(old,v)),big=t.deal.length>2;
  t.deal.forEach(x=>{x[0].splice(x[0].indexOf(x[1]),1)});
  if(!again){app.PEND=null;G.phase='busy';G.active=null;if(G.coach&&G.coach.btns){G.coach=null}}
  G.seats=t.L;G.dealer=t.D;G.hole=null;
  if(v.turn){G.active={seat:t.L.find(x=>x.p.n===v.turn.n),hi:v.turn.h}}
  for(const x of t.deal){x[1].fresh=false;x[0].push(x[1]);render();await wait(x[0]===t.D?480:300);if(!on){return}}
  if(v.phase==='pay'){settle(v,m);return}
  pot(m);render();
  if(G.sideMsg&&big){G.coach={hd:'Result',html:G.sideMsg};renderCoach()}
  if(v.turn.n===v.me&&!again&&!Q.length){turn(v)}
}
function settle(v,m){
  if(G.out){pot(m);finish();return}
  if(S.f===v.round){pot(m);G.phase='done';G.seats.forEach(score);render();return}
  // finish() pays the hand; take that much off what the server's copy moved, so it is only paid once
  const paid=m.hands.reduce((t,h)=>t+h.bet*(1+h.w),0)+rode(m).reduce((t,x)=>t+x[1]*(1+x[0]),0);
  app.WALLET+=m.pot-S.b-paid;S.b=S.p=m.pot;S.f=v.round;finish();app.WALLET=Math.max(0,app.WALLET);saveW();keep();setTimeout(badgeCheck,1200);
}
function score(s){s.hands.forEach((h,i)=>{const p=s.p.hands[i];if(!p){return}const t=info(h.cards).t;h.net=p.w*h.bet;h.res=['Lose','Push','Win'][Math.sign(p.w)+1];if(t>21){h.res='Bust'}else if(isNat(s,h)&&p.w>0){h.res='Blackjack'}})}
// one decision: a split leaves the same hand with two cards again, so the number of hands counts too
const key=v=>{if(!v.turn){return''}const H=v.players.find(p=>p.n===v.turn.n).hands;return[v.round,v.turn.n,v.turn.h,H.length,H[v.turn.h].cards.length].join('.')};
// your move: the same coach, mistake check and score as any hand
function turn(v){
  const t=v.turn,h=you().hands[t.h],u=rv(G.dealer[0].r),o=legal(h.cards,u,{dbl:v.can.includes('D'),split:v.can.includes('P')}),k=key(v);
  asked=k;haptic('good');if(NAV.g!=='bj'||NAV.v!=='play'){toast('Your turn at the table')}
  userDecide(h,o,bestAct(o),u).then(a=>{if(asked===k&&!send({k:'act',v:a,r:v.round,h:t.h,c:h.cards.length})){asked=''}});
}

// ---------- the table on screen
function look(){if(!on||!V){return}['cb','felt','fd'].forEach(k=>{if(V.look[k]){document.body.dataset['s'+k]=V.look[k]}})}
function main(){
  const no=t=>'<button class="btn" data-k="deal" disabled>'+t+'</button>';
  if(!up){return no('Reconnecting…')}
  if(G.phase==='bet'){
    if(tbT()){return'<button class="btn pri" data-k="deal"'+(canDeal()?'':' disabled')+'>Deal</button>'}
    if(app.WALLET<10){return'<button class="btn pri" data-k="earn">Practice'+ARR+'</button>'}
    return V.players.length>1?'<button class="btn" data-k="deal">Sit out</button>':no('Deal')}
  if(V.phase==='act'){const p=V.players.find(x=>x.n===V.turn.n);return no(p.n===V.me?'Your turn':p.name+"'s turn")}
  return no(V.phase==='bet'?'Waiting…':'Next hand soon');
}
function clock(){
  let b=$('frbar');if(!on){if(b){b.remove()}return}
  ballot();
  if(!b){b=document.createElement('button');b.id='frbar';b.dataset.k='frsheet'}
  if(wheel()){const a=$('rres');if(b.previousElementSibling!==a){a.after(b)}}else if(b.parentNode!==$('tbl')){$('tbl').appendChild(b)}
  const s=Math.ceil((due-performance.now())/1000),run=up&&s>0&&s<60&&(V.phase==='bet'||V.phase==='act'),me=V.phase==='act'?V.turn.n===V.me:wheel()?!shut():G.phase==='bet';
  const h='<b>'+S.c+'</b>'+(run?'<i'+(me&&s<6?' class="low"':'')+'>'+s+'</i>':'');if(b._h!==h){b._h=h;b.innerHTML=h;b.setAttribute('aria-label','Table '+S.c)}
}
setInterval(()=>{if(on){clock()}},250);
function rows(){return'<div class="hd" style="margin-top:14px">Or a friend</div><div class="grp seatwho"><button class="srw" data-k="frhost">'+setLab('Host a table','You get a code to share')+'<span class="val">+</span></button><button class="srw" data-k="frjoin">'+setLab('Join with a code',"Sit at a friend's table")+'<span class="val">+</span></button></div>'}
// roulette has no seats to look at, so the sheet says who is here and which colour is theirs
function who(){
  const C=colours(),boss=V.host===V.me&&V.phase==='bet',row=(p,t)=>'<span class="frwho"><i class="rbd" style="'+c2Look(C[p.n])+'"></i>'+setLab(p.n===V.me?'You':p.name,p.bot?BOTT[p.bot]:p.n===V.host?'Host':'')+'</span><span class="val">'+t+'</span>';
  return'<div class="grp seatwho" style="margin-top:14px">'+V.players.slice().sort((a,b)=>Number(b.n===V.me)-Number(a.n===V.me)).map(p=>p.bot&&boss?'<button class="srw" data-k="seatadd" data-v="'+p.at+'">'+row(p,'Change')+'</button>':p.n===V.me?'<div class="srw">'+row(p,tag(p))+'</div>':'<button class="srw" data-k="seatv" data-v="'+p.name+'">'+row(p,tag(p)+' ›')+'</button>').join('')+
    (boss&&V.players.length<5?'<button class="srw" data-k="seatadd" data-v="'+SEATS.find(i=>!V.players.some(p=>p.at===i))+'">'+setLab('Add a bot','')+'<span class="val">+</span></button>':'')+'</div>'}
// at: the seat that was tapped, when the host can change who sits there
function sheet(at?){
  app.SPN='';const boss=V.host===V.me&&V.phase==='bet'&&at!==undefined,p=boss?V.players.find(x=>x.at===at):null;let h=wheel()&&!boss?who():'';
  if(boss&&!p){h='<div class="hd" style="margin-top:14px">Or add a bot</div><div class="grp seatwho">'+Object.keys(BOTT).map(t=>'<button class="srw" data-k="frbot" data-v="'+at+'|'+t+'">'+setLab(BOTT[t],BOTD[t])+'<span class="val">+</span></button>').join('')+'</div>'}
  if(p&&p.bot){h='<div class="grp seatwho" style="margin-top:14px"><button class="srw" data-k="frbot" data-v="'+at+'|">'+setLab(p.name,BOTT[p.bot])+'<span class="val">Remove</span></button></div>'}
  $('seatpop').querySelector('.spc').innerHTML='<div class="hd">Your table</div><div class="note" style="margin:0">At blackjack, friends tap a + seat, then Join with a code</div><div class="frcode">'+S.c+'</div><div class="row2"><button class="btn" data-k="frleave">'+(inHand()?'Leave after this '+round():'Leave table')+'</button><button class="btn pri" data-k="frshare">Share code</button></div>'+h+'<button class="btn" data-k="spclose" style="width:100%;margin-top:10px">Close</button>';
  $('seatpop').hidden=false;
}
function share(){
  const t='Join my table in Casino Trainer. At the blackjack table, tap a + seat, then Join with a code: '+S.c;
  if(navigator.share){navigator.share({text:t}).catch(()=>{/* closed without sharing */});return}
  navigator.clipboard.writeText(S.c).then(()=>{toast('Code copied')},()=>{toast('Your code is '+S.c)});
}
function ready(){const b=myBets();G.coach=null;if(tbT()&&!canDeal()){return}if(send({k:'bet',b:b})){send({k:'ready'});G.phase='busy';render()}}
// taps this table answers itself. true: done, the app does nothing more
const TAPS={
  frhost:host,frjoin(){askCode()},frgo:go,frleave:leave,frshare:share,frsheet(){sheet()},
  fryes(){answer(true)},frno(){answer(false)},frstay(){took=send({k:'stay'});ballot()},
  frout(v){xclose();const later=inHand();leave();if(!later){gameGo(v)}},
  frbot(v){const b=V.bots.slice();b[+v[0]]=v.slice(2);$('seatpop').hidden=true;send({k:'bots',v:b})},
};
const AT={
  deal(){if(G.phase==='bet'&&!bjBig()){ready()}},bbigok:ready,again(){/* the next hand comes by itself */},
  bchip(v){app.CHIPB=+v;render()},seatadd(v){sheet(+v)},
  seatset(v){TAPS.frbot(v)},
  rspin:rready,rbigok(){app.RBOK=true;rready()},
};
// everyone's £2 colour: the host's wish first, then in the order people joined; bots take what is left
function colours(){const L=V.players.filter(p=>!p.bot).sort((a,b)=>Number(b.n===V.host)-Number(a.n===V.host)||a.n-b.n).concat(V.players.filter(p=>p.bot)),C=c2Deal(L.map(p=>p.c2),'');return Object.fromEntries(L.map((p,i)=>[p.n,C[i]]))}
function others(){const C=colours();return V.players.filter(p=>p.n!==V.me).map(p=>({you:false,type:p.bot||'pro',name:p.name,at:p.at,c2:C[p.n]}))}
function tap(k,v){
  if(TAPS[k]){TAPS[k](v);return true}
  if(!on){return false}
  if(AT[k]){AT[k](v);return true}
  if(!wheel()&&['spot','bundo','clr','blow','bhspot','bhundo','bhclr'].includes(k)){if(G.phase!=='bet'){return true}setTimeout(()=>{if(on&&G.phase==='bet'){send({k:'bet',b:myBets()})}},0)}
  return false;
}
document.head.insertAdjacentHTML('beforeend','<style>#frbar{position:absolute;top:8px;left:8px;z-index:3;display:flex;flex:none;gap:7px;align-items:center;height:30px;padding:0 10px;border:1px solid rgba(224,191,99,.55);border-radius:15px;background:rgba(0,0,0,.35);color:var(--gold);font-family:inherit;letter-spacing:.06em}#s_rp #frbar{position:static}.frwho{flex:1;display:flex;align-items:center;gap:10px;min-width:0}#seatpop .frwho+.val{font-size:13.5px}#seatpop .seatwho .srw+.srw{border-top:1px solid var(--line)}.frwho .rbd{flex:none;width:18px;height:18px}.frvote{display:flex;justify-content:space-between;margin:0 0 12px;padding:9px 12px;border-radius:10px;background:rgba(0,0,0,.3)}.frvote i{font-style:normal;color:var(--gold);font-weight:800;font-variant-numeric:tabular-nums}#frbar i{font-style:normal;color:var(--ink);min-width:15px;text-align:right;font-variant-numeric:tabular-nums}#frbar i.low{color:var(--red)}.frcode{margin:12px 0;text-align:center;font-size:38px;font-weight:900;letter-spacing:.2em;text-indent:.2em;color:var(--gold);user-select:text;-webkit-user-select:text}.frc{display:block;width:100%;box-sizing:border-box;margin:0 0 12px;padding:10px;border:1px solid var(--gold);border-radius:12px;background:rgba(0,0,0,.3);color:var(--ink);font-family:inherit;font-size:26px;font-weight:800;line-height:1.2;text-align:center;letter-spacing:.25em;text-transform:uppercase}</style>');
app.Friends={away:90000,get on(){return on},get at(){return V.game},get c2(){return V?colours()[V.me]:''},own:()=>({...SET,partage:zero}),others:others,game:game,shut:shut,board:board,tap:tap,main:main,rows:rows,seats:seats,look:look,get boss(){return V.host===V.me&&V.phase==='bet'},hosts:n=>n===V.host,pins(){if(up){send({k:'pins',v:pinAll()})}}};
if(S){dial()}
