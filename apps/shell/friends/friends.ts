/* Play with friends: the normal blackjack and roulette tables, with friends in the bots' seats.
   The table server (workers/tables/) runs every hand and spin. This file turns what it says into G, or RB and RBB, the state the Play tables draw, and sends taps back.
   Your pot stays on this phone: it moves by what the server's copy of it moved (S.b), so chips won in Practice are never lost, and closing the app never undoes a hand.
   S, kept in ct_fr while you have a seat: c code, n your number there, b the server's copy of your pot when last seen, p that pot before this hand, f the last round counted */
import { join as joinPop, leaveTable, vote } from './Popups.svelte';
import './friends.css';
import Clock from './Clock.svelte';
import { table } from './Sheet.svelte';
import { flushSync, mount, unmount } from 'svelte';
import { bestAct, HOUSE_RULES, info, isCode, retFor, rv, SEATS, sideRes } from '@casino/rules';
import { $, app, c2Put, gbp, haptic, ls, parts, saveW, Screen, SET, sfx, sideBetsClear, VERB, wait, xclose, xmod } from '@casino/state';
import { evToast } from '../events.ts';
import { c2Deal, c2Mine, me, rulesChanged, syncUI } from '../settings.ts';
import { pinAll } from '../player-card.ts';
import { NAV, gameGo, show } from '../nav.ts';
import * as Rules from '@casino/rules';


const SRV=window.FRSRV||'wss://casino-trainer-tables.cloudflare-vu79m.workers.dev/t/',TABLE={...HOUSE_RULES,csm:true};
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
const myBets=()=>Object.fromEntries([['main',parts.blackjack.G.bet],['pp',app.SIDE.pp],['top',app.SIDE.top],['t3',app.SIDE.t3],...V.players.filter(p=>p.n!==V.me).flatMap(p=>[['b'+p.n+'.main',app.BEHIND[p.name]],...Object.entries(app.BEHSIDE[p.name]||{}).map(x=>['b'+p.n+'.'+x[0],x[1]])])].filter(x=>x[1]>0));
// the bets behind other players as the server has them: [player, main, pp, top or t3, stake, key]
const backs=b=>Object.keys(b).map(k=>{const m=/^b(-?\d+)\.(\w+)$/.exec(k);return m&&[V.players.find(p=>p.n===+m[1]),m[2],b[k],k]}).filter(x=>x&&x[0]);
function backed(b){app.BEHIND={};app.BEHSIDE={};backs(b).forEach(([p,k,a])=>{if(k==='main'){app.BEHIND[p.name]=a}else{app.BEHSIDE[p.name]={...app.BEHSIDE[p.name],[k]:a}}})}

// ---------- the connection. An iPhone drops it whenever the app leaves the screen, and doesn't always say so
function send(m){if(ws&&ws.readyState===1&&up){ws.send(JSON.stringify(m));return true}toast('Reconnecting…');return false}
function hang(){up=false;clearTimeout(retry);if(ws){ws.onopen=ws.onmessage=ws.onclose=null;ws.close();ws=null}}
function dial(){
  hang();if(!S){return}Q=[];
  const code=String(S.c);
  // a saved code no table could have: the seat is given up as if the table had closed
  if(!isCode(code)){retry=setTimeout(closed,0,4004,'');return}
  const w=ws=new WebSocket(SRV+code);first=true;
  // a connection that never opens or never answers is dropped and tried again
  retry=setTimeout(lost,7000);
  w.onopen=()=>{const m=me(),e=parts.shop.SHOP.eq,look={};ls('ct_me',m);['cb','felt','fd','chips','ce','art','frame','title','fm'].forEach(k=>{look[k]=e[k]});
    w.send(JSON.stringify({k:'join',proto:Rules.PROTO,id:m.id,name:m.name,pot:app.WALLET,c2:$('s_c2').value,look:look,pins:pinAll(),bots:SET.bots}))};
  w.onmessage=e=>{
    pong=0;if(e.data==='pong'){return}
    const m=JSON.parse(e.data);if(m.no){refused(m.no);return}
    if(!up){up=true;tries=0;clearTimeout(retry)}
    m.at=performance.now();due=m.at+m.left;Q.push(m);void run()};
  w.onclose=e=>{closed(e.code,e.reason)};
}
function lost(){
  hang();if(!S){return}
  tries++;if(on){parts.blackjack.render();clock()}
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
  if(why==='not enough chips'){toast('The table only knows the '+gbp(S.b)+' you sat down with. Leave and join again to bring more');if(on&&wheel()){chips(mine(V).bets);parts.roulette.renderR()}else if(on){parts.blackjack.G.phase='bet';parts.blackjack.render()}}
  else if(why==='they just said no'){toast('They just said no. Give it a moment')}
  // too many taps in a row: the last ones are sent again in a moment
  else if(why==='slow down'){setTimeout(again,1500)}
  // a move the table didn't take: ask for it again
  else if(V&&V.phase==='act'&&asked){asked='';Q.push(V);void run()}
  else if(why==='not at this table'||why==='join first'){dial()}
}
// your chips as they are now, for a table that missed some
function again(){
  if(!on||!up||V.phase!=='bet'||mine(V).ready){return}
  if(wheel()){sent='';parts.roulette.renderR()}
  else if(parts.blackjack.G.phase==='bet'){send({k:'bet',b:myBets()})}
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
// after a code that didn't work, bad is why, and the code is still there to put right
function askCode(bad='',code=''){
  const n=me().name;$('seatpop').hidden=true;
  xmod(joinPop,{name:n||'Player',bad:bad,code:code});
  $('frc').focus();$('frc').select();
}
function go(){const c=$('frc').value.toUpperCase().trim();if(!isCode(c)){askCode("That isn't a table code",c);return}xclose();join(c)}
// nothing of yours is on the table between hands, so you can only leave then
function inHand(){return on&&(V.phase==='act'&&sum(mine(V).bets)>0||V.phase==='spin'&&sum(mine(V).bets)>0&&S.f!==V.round)}
const round=()=>wheel()?'spin':'hand';
function leave(){$('seatpop').hidden=true;if(!S){return}if(inHand()){bye=true;toast('You leave after this '+round());return}if(up){ws.send('{"k":"leave"}')}gone('You left the table')}
// the seat is gone, so a hand left unfinished can't be paid: its bet comes back
function refund(){if(S&&S.p>S.b){const back=S.p-S.b;app.WALLET+=back;saveW();toast(gbp(back)+' from your unfinished bet came back')}}
function gone(why){if(!on&&S&&!S.n&&why.includes('table')&&!why.startsWith('You')){const code=S.c;S=null;ls('ct_fr',0);stop('');askCode(why,code);return}refund();S=null;ls('ct_fr',0);stop(why)}
function stop(why){
  const was=on;hang();S=null;on=false;V=null;Q=[];asked='';bye=false;cards={};app.PEND=null;ballot();
  if(was){SET.partage=zero;c2Put(c2Mine());app.RSPIN=false;parts.roulette.rbSync(true);parts.roulette.renderR();app.RULES=Object.assign({},TABLE,ls('ct_r')||{});parts.blackjack.G.out=false;parts.blackjack.bjKeep();rulesChanged();syncUI();parts.shop.shopApply();parts.blackjack.render()}
  clock();if(why){toast(why)}
}

// ---------- what the server says, one message at a time, at the speed of a real deal
async function run(){
  if(busy){return}busy=true;
  while(Q.length){
    // a hand against the bots is finished first
    while(!on&&S&&(!parts.blackjack.seatOpen()||app.RSPIN)){await new Promise(r=>{setTimeout(r,300)})}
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
  parts.blackjack.G.bet=0;sideBetsClear();app.BSTK=[];if(old){$('seatpop').hidden=true}parts.blackjack.G.phase='bet';parts.blackjack.G.out=false;parts.blackjack.G.coach=null;app.PEND=null;asked='';app.RB={};app.RCALL={};app.RSTK=[];sent='{}';parts.blackjack.tipClose();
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
  if(v.phase==='bet'){if(!old||old.phase!=='bet'){sent=JSON.stringify(m.bets);if(idle()){app.RB={};app.RCALL={};app.RSTK=[]}}pot(m);theirs();c2Put(c2Mine());parts.roulette.renderR();return}
  if(S.f===v.round){if(v.phase==='pay'){pot(m);parts.roulette.renderR()}return}
  // the server's word on what was down when the wheel started
  chips(m.bets);if(!old||old.phase==='bet'||fresh){theirs()}
  if(v.phase==='spin'){pot(m)}
  const tot=sum(m.bets),ws=tot?parts.roulette.rWarn(app.RB,tot):[],stk=app.RSTK.map(e=>e.g?{g:e.g.slice(),cb:e.cb,tot:e.tot}:e.slice());
  app.RBOK=false;parts.blackjack.tipClose();parts.blackjack.rmsgHide();app.RSPIN=true;if(tot){parts.blackjack.coolTick(tot);parts.blackjack.favNext();app.RLAST={...app.RB}}parts.roulette.renderR();
  // a phone that comes back late sees the number, not the spin
  await parts.roulette.wheelGo(v.n,false,v.phase==='pay'||document.hidden||v.at+v.left-performance.now()<3000);
  if(!on){app.RSPIN=false;parts.roulette.renderR();return}
  // rlBook pays the bets now. The server does it a moment later, so its copy of the pot is moved on here
  const ret=retFor(m.bets,v.n,true),end=v.phase==='spin'?m.pot+ret:m.pot;
  app.RHIST=v.spins.slice(v.phase==='pay'?1:0);app.WALLET+=end-S.b-ret;S.b=S.p=end;S.f=v.round;parts.roulette.rlLand(v.n,tot,ws,stk);app.WALLET=Math.max(0,app.WALLET);saveW();keep();setTimeout(parts.practice.badgeCheck,1200);
}
// renderR calls this each time the layout is drawn: any change to your chips goes out, and while they can't change it gives the main button instead
function board(broke){
  if(shut()||app.RSPIN){return{t:!up?'Reconnecting…':{bet:'Waiting…',spin:'Spinning…',pay:'Next spin soon'}[V.phase],k:'rspin',off:true}}
  const j=JSON.stringify(app.RB);
  if(!broke&&j!==sent&&!document.hidden&&send({k:'bet',b:app.RB})){sent=j}
}
function rready(){if(shut()||app.RSPIN||!parts.roulette.rOk()){return}app.RBOK=false;parts.blackjack.tipClose();if(send({k:'ready'})){mine(V).ready=true;parts.roulette.renderR()}}

// ---------- changing game: the host asks, and more than half have to say yes
// true: the table deals with it, so the page stays where it is
function game(g){
  if(NAV.v!=='play'){return false}
  if(g===V.game){return true}
  if(V.host!==V.me){xmod(leaveTable,{g:g,game:GAME[g]});return true}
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
    xmod(vote,{host:boss,game:GAME[t.v],yes:t.yes,all:t.all})}
  x.querySelector('.frvote i').textContent=Math.max(0,Math.ceil((V.at+t.left-performance.now())/1000))+'s';
}
function answer(yes){const t=V&&V.vote;if(t&&send({k:'vote',g:t.v,v:yes})){t.said=true;if(yes&&t.all-t.yes>1){toast('You said yes. Waiting for the others')}ballot()}}

function betting(m,fresh,old){
  pot(m);app.PEND=null;asked='';
  if(fresh&&sum(m.bets)){parts.blackjack.G.bet=m.bets.main||0;['pp','top','t3'].forEach(k=>{app.SIDE[k]=m.bets[k]||0});backed(m.bets)}
  if(parts.blackjack.G.dealer.length||!['bet','busy'].includes(parts.blackjack.G.phase)){parts.blackjack.bjKeep()}
  parts.blackjack.G.out=false;parts.blackjack.G.phase=m.ready?'busy':'bet';app.CM='bet';const back=parts.blackjack.bhPrune();seats();parts.blackjack.render();parts.blackjack.seatSeen();
  if(back&&!fresh&&old&&old.phase==='bet'&&!m.ready){send({k:'bet',b:myBets()})}
  // chips left down from the last hand play again, as in roulette
  if(old&&old.phase!=='bet'&&!fresh&&parts.blackjack.tbT()){if(idle()){parts.blackjack.G.bet=0;sideBetsClear();parts.blackjack.render()}else if(parts.blackjack.canDeal()){send({k:'bet',b:myBets()})}}
}
// Left to right the others sit in the order they play: the host first, then the seats
function order(v){const m=mine(v),s=m.at<0?SEATS:[-1].concat(SEATS.filter(a=>a!==m.at));return at=>at===m.at?null:SEATS[s.indexOf(at)]}
function tag(p){
  if(p.bot){return parts.blackjack.BOTT[p.bot]}if(!p.on){return'Away'}
  const b=sum(p.bets),bet=V.phase==='bet';
  if(b&&(bet||wheel()||p.hands.length)){return gbp(b)+(bet&&p.ready?' · Ready':'')}
  return bet&&!p.ready?'Betting':'Sitting out'}
function chairs(v){const C=colours(),at=order(v),L=v.players.map(p=>{const me=p.n===v.me;return{p:p,you:me,name:me?'You':p.name,at:at(p.at),c2:C[p.n],type:p.bot||'pro',tag:tag(p),ins:0,sit:!p.hands.length,hands:[{cards:[],bet:me?parts.blackjack.G.bet:p.bets.main||0}]}});return L.sort((a,b)=>Number(b.you)-Number(a.you))}
function seats(){parts.blackjack.G.seats=chairs(V);parts.blackjack.G.seats.forEach(s=>{s.sit=false});parts.blackjack.G.dealer=[];parts.blackjack.G.hole=null;parts.blackjack.G.active=null;cards={}}
// the same card object as last time, so only new cards are dealt in
function card(k,c,shown){const o=cards[k];if(o&&o.r===c.r&&o.s===c.s){return o}return(cards[k]={r:c.r,s:c.s,shown:shown,fresh:!shown})}
function begin(v,m){
  rd=v.round;cards={};app.SKIP=false;document.body.classList.remove('skipping');
  const had=parts.blackjack.extras();parts.blackjack.G.out=!sum(m.bets);parts.blackjack.G.log=[];parts.blackjack.G.sideNet=0;parts.blackjack.G.sideMsg='';parts.blackjack.G.wk={m:0};parts.blackjack.G.bsRes={};parts.blackjack.G.bsDone=true;parts.blackjack.G.coach=null;parts.blackjack.G.lastBet=parts.blackjack.G.bet;parts.blackjack.G.stk=app.BSTK.slice();app.BSTK=[];
  $('seatpop').hidden=true;parts.blackjack.tipClose();
  backed(m.bets);if(!parts.blackjack.G.out&&parts.blackjack.tbT()<had){toast('Your chips behind a player who sits out came back')}
  if(parts.blackjack.G.out){return}
  parts.blackjack.G.bet=m.bets.main||0;parts.blackjack.coolTick(sum(m.bets));
  // only side bets are paid before the hands are, so what is won so far is theirs
  const c=m.hands.length?m.hands[0].cards:[],out=[];parts.blackjack.G.sideNet=m.won-m.hands.reduce((t,h)=>t+(h.w||0)*h.bet,0)-rode(m).reduce((t,x)=>t+x[1]*x[0],0);
  // name: what the server says it won. The amount is only shown when this phone reads the cards the same way
  const side=(k,a,name,r,behind)=>{
    parts.blackjack.G.log.push({side:parts.blackjack.sideName(k,behind),amt:a,edge:parts.blackjack.sideEdge(k).e});
    out.push(parts.blackjack.sideText(k,a,name?[name,r&&r[0]===name?r[1]:0]:null,behind))};
  ['pp','top','t3'].forEach(k=>{const a=m.bets[k]||0;app.SIDE[k]=a;if(!a){return}
    const r=c[1]?sideRes(k,c[0],c[1],v.dealer[0]):null;if(m.side[k]){parts.blackjack.G.wk[k]=1}
    side(k,a,m.side[k],r,'')});
  backs(m.bets).forEach(([p,k,a,id])=>{
    if(k==='main'){parts.blackjack.G.log.push({behind:p.name,type:p.bot||'friend',amt:a});return}
    const q=p.hands[0].cards,r=q[1]?sideRes(k,q[0],q[1],v.dealer[0]):null;if(m.side[id]){parts.blackjack.G.wk['s:'+p.name+':'+k]=1}
    side(k,a,m.side[id],r,p.name)});
  parts.blackjack.G.sideMsg=out.join(' · ');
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
  if(!again){app.PEND=null;parts.blackjack.G.phase='busy';parts.blackjack.G.active=null;if(parts.blackjack.G.coach&&parts.blackjack.G.coach.btns){parts.blackjack.G.coach=null}}
  parts.blackjack.G.seats=t.L;parts.blackjack.G.dealer=t.D;parts.blackjack.G.hole=null;
  if(v.turn){parts.blackjack.G.active={seat:t.L.find(x=>x.p.n===v.turn.n),hi:v.turn.h}}
  for(const x of t.deal){x[1].fresh=false;x[0].push(x[1]);parts.blackjack.render();await wait(x[0]===t.D?480:300);if(!on){return}}
  if(v.phase==='pay'){settle(v,m);return}
  pot(m);parts.blackjack.render();
  if(parts.blackjack.G.sideMsg&&big){parts.blackjack.G.coach={hd:'Result',html:parts.blackjack.G.sideMsg};parts.blackjack.renderCoach()}
  if(v.turn.n===v.me&&!again&&!Q.length){turn(v)}
}
function settle(v,m){
  if(parts.blackjack.G.out){pot(m);parts.blackjack.finish();return}
  if(S.f===v.round){pot(m);parts.blackjack.G.phase='done';parts.blackjack.G.seats.forEach(score);parts.blackjack.render();return}
  // finish() pays the hand; take that much off what the server's copy moved, so it is only paid once
  const paid=m.hands.reduce((t,h)=>t+h.bet*(1+h.w),0)+rode(m).reduce((t,x)=>t+x[1]*(1+x[0]),0);
  app.WALLET+=m.pot-S.b-paid;S.b=S.p=m.pot;S.f=v.round;parts.blackjack.finish();app.WALLET=Math.max(0,app.WALLET);saveW();keep();setTimeout(parts.practice.badgeCheck,1200);
}
function score(s){s.hands.forEach((h,i)=>{const p=s.p.hands[i];if(!p){return}const t=info(h.cards).t;h.net=p.w*h.bet;h.res=['Lose','Push','Win'][Math.sign(p.w)+1];if(t>21){h.res='Bust'}else if(parts.blackjack.isNat(s,h)&&p.w>0){h.res='Blackjack'}})}
// one decision: a split leaves the same hand with two cards again, so the number of hands counts too
const key=v=>{if(!v.turn){return''}const H=v.players.find(p=>p.n===v.turn.n).hands;return[v.round,v.turn.n,v.turn.h,H.length,H[v.turn.h].cards.length].join('.')};
// your move: the same coach, mistake check and score as any hand
function turn(v){
  const t=v.turn,h=parts.blackjack.you().hands[t.h],u=rv(parts.blackjack.G.dealer[0].r),o=parts.blackjack.legal(h.cards,u,{dbl:v.can.includes('D'),split:v.can.includes('P')}),k=key(v);
  asked=k;haptic('good');sfx('good');if(NAV.g!=='bj'||NAV.v!=='play'){toast('Your turn at the table')}
  void parts.blackjack.userDecide(h,o,bestAct(o),u).then(a=>{if(asked===k&&!send({k:'act',v:a,r:v.round,h:t.h,c:h.cards.length})){asked=''}});
}

// ---------- the table on screen
function look(){if(!on||!V){return}['cb','felt','fd'].forEach(k=>{if(V.look[k]){document.body.dataset['s'+k]=V.look[k]}})}
function main(){
  const no=t=>({t,k:'deal',off:true});
  if(!up){return no('Reconnecting…')}
  if(parts.blackjack.G.phase==='bet'){
    if(parts.blackjack.tbT()){return{t:'Deal',k:'deal',pri:true,off:!parts.blackjack.canDeal()}}
    if(app.WALLET<10){return{t:'Practice',k:'earn',pri:true}}
    return V.players.length>1?{t:'Sit out',k:'deal'}:no('Deal')}
  if(V.phase==='act'){const p=V.players.find(x=>x.n===V.turn.n);return no(p.n===V.me?'Your turn':p.name+"'s turn")}
  return no(V.phase==='bet'?'Waiting…':'Next hand soon');
}
// the clock moves to whichever game's table is played on
export const ticks=new Screen();
let TICKS: any={},CLOCK=null,clockOn=null;
export const ticksNow=()=>TICKS;
function clock(){
  const at=on?(wheel()?$('rres'):$('tbl')):null;
  if(at!==clockOn&&CLOCK){void unmount(CLOCK);CLOCK=null}
  clockOn=at;if(!on){return}
  ballot();
  const s=Math.ceil((due-performance.now())/1000),run=up&&s>0&&s<60&&(V.phase==='bet'||V.phase==='act'),me=V.phase==='act'?V.turn.n===V.me:wheel()?!shut():parts.blackjack.G.phase==='bet';
  if(TICKS.code!==S.c||TICKS.left!==(run?s:0)||TICKS.hurry!==(me&&s<6)){TICKS={code:S.c,left:run?s:0,hurry:me&&s<6};ticks.redraw()}
  if(!CLOCK){CLOCK=wheel()?mount(Clock,{target:at.parentElement,anchor:at.nextSibling}):mount(Clock,{target:at});flushSync()}
}
setInterval(()=>{if(on){clock()}},250);
// everyone at the table, you first. The host can change a bot; anyone else opens their player card
function people(boss){
  const C=colours();
  return V.players.slice().sort((a,b)=>Number(b.n===V.me)-Number(a.n===V.me)).map(p=>{
    const own=p.n===V.me,swap=p.bot&&boss,to=swap?{k:'seatadd',v:p.at,tag:'Change'}:own?{tag:tag(p)}:{k:'seatv',v:p.name,tag:tag(p)+' ›'};
    return{name:own?'You':p.name,colour:C[p.n],is:p.bot?parts.blackjack.BOTT[p.bot]:p.n===V.host?'Host':'',...to}});
}
// at: the seat that was tapped, when the host can change who sits there
function sheet(at?){
  app.SPN='';const free=V.host===V.me&&V.phase==='bet',boss=free&&at!==undefined,p=boss?V.players.find(x=>x.at===at):null,who=wheel()&&!boss;
  parts.blackjack.sheetShow(table,{code:S.c,leave:inHand()?'Leave after this '+round():'Leave table',people:who?people(free):null,empty:who&&free&&V.players.length<5?SEATS.find(i=>!V.players.some(p=>p.at===i)):undefined,
    bots:boss&&!p?Object.keys(parts.blackjack.BOTT).map(t=>({v:at+'|'+t,name:parts.blackjack.BOTT[t],about:parts.blackjack.BOTD[t]})):null,bot:p&&p.bot?{v:at+'|',name:p.name,about:parts.blackjack.BOTT[p.bot]}:null});
}
function share(){
  const t='Join my table in Casino Trainer. At the blackjack table, tap a + seat, then Join with a code: '+S.c;
  if(navigator.share){navigator.share({text:t}).catch(()=>{/* closed without sharing */});return}
  navigator.clipboard.writeText(S.c).then(()=>{toast('Code copied')},()=>{toast('Your code is '+S.c)});
}
function ready(){const b=myBets();parts.blackjack.G.coach=null;if(parts.blackjack.tbT()&&!parts.blackjack.canDeal()){return}if(send({k:'bet',b:b})){send({k:'ready'});parts.blackjack.G.phase='busy';parts.blackjack.render()}}
// taps this table answers itself. true: done, the app does nothing more
const TAPS={
  frhost:host,frjoin(){askCode()},frgo:go,frleave:leave,frshare:share,frsheet(){sheet()},
  fryes(){answer(true)},frno(){answer(false)},frstay(){took=send({k:'stay'});ballot()},
  frout(v){xclose();const later=inHand();leave();if(!later){gameGo(v)}},
  frbot(v){const b=V.bots.slice();b[+v[0]]=v.slice(2);$('seatpop').hidden=true;send({k:'bots',v:b})},
};
const AT={
  deal(){if(parts.blackjack.G.phase==='bet'&&!parts.blackjack.bjBig()){ready()}},bbigok:ready,again(){/* the next hand comes by itself */},
  bchip(v){app.CHIPB=+v;parts.blackjack.render()},seatadd(v){sheet(+v)},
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
  if(!wheel()&&['spot','bundo','clr','blow','bhspot','bhundo','bhclr'].includes(k)){if(parts.blackjack.G.phase!=='bet'){return true}setTimeout(()=>{if(on&&parts.blackjack.G.phase==='bet'){send({k:'bet',b:myBets()})}},0)}
  return false;
}
app.Friends={away:90000,get on(){return on},get at(){return V.game},get c2(){return V?colours()[V.me]:''},own:()=>({...SET,partage:zero}),others:others,game:game,shut:shut,board:board,tap:tap,main:main,seats:seats,look:look,get boss(){return V.host===V.me&&V.phase==='bet'},hosts:n=>n===V.host,pins(){if(up){send({k:'pins',v:pinAll()})}}};
if(S){dial()}
