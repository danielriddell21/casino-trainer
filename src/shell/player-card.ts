/* The front of the player card: streak, badges and trophies. */
import { app } from '../shared/state.svelte.ts';
import { BADGES, DS, PATH, RQ, mastPct } from '../practice/practice.ts';
import { DAY, curStreak } from './daily.ts';
import { GS } from '../blackjack/blackjack.ts';
import { RS } from '../roulette/roulette.ts';
import { $, gbp, ls } from '../shared/core.ts';
import { evToast, msType, saleGet } from './events.ts';
import { frOn } from './settings.ts';
import { SHOP, SHOPI } from '../shop/shop.ts';
import { fm } from '../shared/floor-managers.ts';
import { shTitle } from './nav.ts';

/* ---- front of the player card: PCS is the part that is open ('' the card, s streak, p badges, t trophies), PCP what is picked in it. career.js fills PCAR ---- */
var PGIFT={scratch:['🎟️','Scratch card'],chip:['🪙','Gold chip'],wheel:['🎡','Bonus wheel'],env:['✉️','Floor manager envelope']};

/* how far a badge is: [now, target, how to write it], or null when it can't be counted */
export function bProg(n){var pc=function(v){return Math.floor(v*100)+'%'},m={'Chart 25%':[mastPct(),.25,pc],'Chart 50%':[mastPct(),.5,pc],'Chart master':[mastPct(),1,pc],'Path complete':[PATH.done.length,7],'Storm 20':[app.PB.storm,20],'Storm 40':[app.PB.storm,40],Survivor:[app.PB.sudden,25],'Payout pro':[RQ.pbs,10],'Week streak':[DAY.best,7],'Month streak':[DAY.best,30],'Season streak':[DAY.best,100],Regular:[GS.hands,500],'High mileage':[GS.hands,2000],'Wheel watcher':[RS.spins,500],
    Scholar:[DS.c+RQ.c,1000],'Hot hand':[Math.max(DS.bs||0,RQ.bs||0),50],Bankroll:[app.WALLET,1000,gbp],'High roller':[app.WALLET,5000,gbp],Natural:[GS.bj,25],'Cool head':[GS.coolb,50],'Good tipper':[GS.tips,10]}[n];
  return m?[m[0]||0,m[1],m[2]||function(v){return v.toLocaleString('en-GB')}]:null}
function bTxt(q){return q[2](q[0])+'\u00a0of\u00a0'+q[2](q[1])}
function bBar(q){return'<div class="pcbar"><i style="width:'+Math.round(Math.min(1,q[0]/q[1])*100)+'%"></i></div>'}
function bGot(b){return app.BGOT.includes(b[1])}
function bNext(){return BADGES.filter(function(b){return!bGot(b)&&bProg(b[1])}).sort(function(a,b){var p=bProg(a[1]),q=bProg(b[1]);return q[0]/q[1]-p[0]/p[1]})[0]}
function pcDays(n){return n+(n===1?' day':' days')}
function pcGift(d){return[3,7,14].includes(d)||d%30===0}
function pcNextGift(s){var d=s+1;while(!pcGift(d)){d++}return d}
function pcStamp(d,s,big?){var on=d<=s,g=pcGift(d),c=(on?'on':'')+(g?' gf':'')+(big&&app.PCP===d?' sel':''),h=g?(DAY.ms[d]?PGIFT[msType(d)][0]:'🎁')+'<em>'+d+'</em>':on?'<b style="--a:'+((d*47)%31-15)+'deg">♠</b>':d;
  return big?'<button data-k="pcp" data-v="'+d+'" class="'+c+'" aria-label="Day '+d+(on?', stamped':'')+(g?', gift':'')+'">'+h+'</button>':'<i class="'+c+'">'+h+'</i>'}
function pcPin(b,k?){var c='pin'+(bGot(b)?' got':'');return k===undefined?'<div class="'+c+'"><span>'+b[0]+'</span></div>':'<button data-k="pcp" data-v="'+k+'" class="'+c+(app.PCP===k?' sel':'')+'" aria-label="'+b[1]+(bGot(b)?', earned':'')+'"><span>'+b[0]+'</span></button>'}
/* up to 3 badges and trophies pinned to the front, oldest first. ct_pin: 'b' and a badge's name, or 't' and a trophy's number */
export function pinAll(){return ls('ct_pin')||[]}
/* what a pin shows: [name, picture, the side it opens, its place there], or null while it can't be shown */
export function pinGet(id){const v=id.slice(1),k=BADGES.findIndex(function(b){return b[1]===v});if(id[0]==='b'){return k>=0&&bGot(BADGES[k])?[v,'<span>'+BADGES[k][0]+'</span>','p',k]:null}
  const t=app.PCAR?.trophy(+v);return t?[t[0],t[1],'t',+v]:null}
export function pinSet(id){let l=pinAll();if(l.includes(id)){l=l.filter(function(y){return y!==id})}else{l.push(id);if(l.length>3){const x=pinGet(l.shift());if(x){evToast('Pinned in place of '+x[0])}}}ls('ct_pin',l);pcDraw();if(frOn()){app.Friends.pins()}}
function pinBtn(id){const on=pinAll().includes(id);return'<button class="pcpn" data-k="pin" data-v="'+id+'" aria-pressed="'+on+'">'+(on?'Unpin':'Pin')+'</button>'}
function pinRow(){const h=pinAll().map(function(id){const x=pinGet(id),tr=x&&x[2]==='t'?' tr':'';return x?'<button class="pin got'+tr+'" data-k="pinsee" data-v="'+id+'" aria-label="'+x[0]+', pinned">'+x[1]+'</button>':''}).join('');return h?'<div class="pnr">'+h+'</div>':''}
function pcHead(a,b,sub?){return'<div class="pch"><div><small>'+a+'</small><b>'+b+'</b></div>'+(sub?'<button class="pcbk" data-k="pcs" data-v="">‹ Card</button>':'<div id="psbtn"><button id="psshop" data-k="shop">'+(saleGet()?'Shop · sale':'Shop')+'</button><button class="gear" data-k="open" aria-label="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill-rule="evenodd" d="M10 4.7L10.3 1.5L13.7 1.5L14 4.7L15.8 5.4L18.2 3.4L20.6 5.8L18.6 8.2L19.3 10L22.5 10.3L22.5 13.7L19.3 14L18.6 15.8L20.6 18.2L18.2 20.6L15.8 18.6L14 19.3L13.7 22.5L10.3 22.5L10 19.3L8.2 18.6L5.8 20.6L3.4 18.2L5.4 15.8L4.7 14L1.5 13.7L1.5 10.3L4.7 10L5.4 8.2L3.4 5.8L5.8 3.4L8.2 5.4ZM12 8.4a3.6 3.6 0 1 0 0 7.2a3.6 3.6 0 1 0 0-7.2Z"/></svg></button></div>')+'</div>'}
function pcSub(h,big,tell,end?){return h+'<div class="pa">'+big+'</div><div class="pb"><div class="pct">'+tell+'</div>'+(end||'')+'</div>'}
/* the streak: 30 stamps a card, then a new card */
function pcStreak(){var s=curStreak(),b=Math.floor(Math.max(0,s-1)/30)*30,h='',d,t,x;if(app.PCP===null){app.PCP=Math.min(b+30,pcNextGift(s))}d=app.PCP;for(var i=b+1;i<=b+30;i++){h+=pcStamp(i,s,true)}
  if(pcGift(d)){t='Day '+d+': '+(DAY.ms[d]?PGIFT[msType(d)][1]:'a surprise');x=d<=s?(DAY.ms[d]?'You’ve had this one.':'Yours. It opens soon.'):pcDays(d-s)+' to go. Miss a day and the stamps start again.'}
  else{t='Day '+d;x=d<=s?'Stamped. Your best streak is '+pcDays(DAY.best)+'.':'Hit your daily goal or do the warm-up to get a stamp.'}
  return pcSub(pcHead('Your streak',pcDays(s),true),'<div class="stp pcg" style="--n:5">'+h+'</div>','<b>'+t+'</b><p>'+x+'</p>')}
function pcBadges(){if(app.PCP===null){app.PCP=Math.max(0,BADGES.indexOf(bNext()))}var b=BADGES[app.PCP],q=bGot(b)?null:bProg(b[1]);
  return pcSub(pcHead('Your badges',app.BGOT.length+' of '+BADGES.length,true),'<div class="pcg" style="--n:'+Math.ceil(BADGES.length/6)+'">'+BADGES.map(pcPin).join('')+'</div>',(bGot(b)?pinBtn('b'+b[1]):'')+'<b>'+b[1]+(bGot(b)?' ✓':'')+'</b><p>'+b[2]+(q?' · '+bTxt(q):'')+'</p>'+(q?bBar(q):''))}
function pcTrophies(){var t=app.PCAR.trophies(app.PCP);return pcSub(pcHead('Career mode',t.n+(t.n===1?' trophy':' trophies'),true),t.all,pinBtn('t'+t.i)+t.tell,'<div class="pcar">'+t.card+'</div>')}
function pcCard(){var f=SHOPI.frame.it.find(function(x){return x[0]===SHOP.eq.frame}),s=curStreak(),a=Math.max(1,s-4),h='',n=bNext(),q=n&&bProg(n[1]),pot=gbp(app.WALLET);for(var d=a;d<a+7;d++){h+=pcStamp(d,s)}
  var got=app.BGOT.map(function(x){return BADGES.find(function(b){return b[1]===x})}).filter(Boolean).reverse(),row=got.concat(BADGES.filter(function(b){return!bGot(b)})).slice(0,6);
  return pcHead('Casino Trainer',(f&&f[0]!=='none'?f[1]:'House')+' card')+'<div class="pa"><div class="pcf">'+fm('happy',210)+pinRow()+'<b'+(pot.length>8?' class="l"':'')+'>'+pot+'</b><span>'+shTitle()+'</span></div>'+(app.PCAR?app.PCAR.box():'')+'</div>'+
   '<div class="pb"><button class="pbx" data-k="pcs" data-v="s"><div>'+(s?pcDays(s)+' in a row':'Start a streak')+'<span>gift in '+pcDays(pcNextGift(s)-s)+'</span></div><div class="stp">'+h+'</div></button>'+
   '<button class="pbx" data-k="pcs" data-v="p"><div>Badges<span>'+app.BGOT.length+' of '+BADGES.length+'</span></div><div class="row">'+row.map(function(b){return pcPin(b)}).join('')+'</div>'+(n?'<div class="nx"><span>Next: '+n[1]+'</span><span>'+bTxt(q)+'</span></div>'+bBar(q):'')+'</button></div>'}
export function pcDraw(anim?){if(!app.BGOT){app.BGOT=ls('ct_bdg')||[]}var car=app.PCAR&&app.PCAR.box();
  $('pfront').innerHTML='<div class="pfc'+(app.PCS?' sub':'')+(car?' car':'')+(anim?' in':'')+'">'+(app.PCS==='s'?pcStreak():app.PCS==='p'?pcBadges():app.PCS==='t'?pcTrophies():pcCard())+'</div>'}
