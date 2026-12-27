/* The front of the player card: streak, badges and trophies. */
import { app, gbp, ls, parts, Screen } from '@casino/state';
import { DAY, curStreak } from './daily.ts';
import { evToast, msType, saleGet } from './events.ts';
import { frOn } from './settings.ts';
import { shTitle } from './nav.ts';

/* ---- front of the player card: PCS is the part that is open ('' the card, s streak, p badges, t trophies), PCP what is picked in it. career.ts fills PCAR ---- */
var PGIFT={scratch:['🎟️','Scratch card'],chip:['🪙','Gold chip'],wheel:['🎡','Bonus wheel'],env:['✉️','Floor manager envelope']};

/* how far a badge is: [now, target, how to write it], or null when it can't be counted */
export function bProg(n){var pc=function(v){return Math.floor(v*100)+'%'},m={'Chart 25%':[parts.practice.mastPct(),.25,pc],'Chart 50%':[parts.practice.mastPct(),.5,pc],'Chart master':[parts.practice.mastPct(),1,pc],'Path complete':[parts.practice.PATH.done.length,7],'Storm 20':[app.PB.storm,20],'Storm 40':[app.PB.storm,40],Survivor:[app.PB.sudden,25],'Payout pro':[parts.practice.RQ.pbs,10],'Week streak':[DAY.best,7],'Month streak':[DAY.best,30],'Season streak':[DAY.best,100],Regular:[parts.blackjack.GS.hands,500],'High mileage':[parts.blackjack.GS.hands,2000],'Wheel watcher':[parts.roulette.RS.spins,500],
    Scholar:[parts.practice.DS.c+parts.practice.RQ.c,1000],'Hot hand':[Math.max(parts.practice.DS.bs||0,parts.practice.RQ.bs||0),50],Bankroll:[app.WALLET,1000,gbp],'High roller':[app.WALLET,5000,gbp],Natural:[parts.blackjack.GS.bj,25],'Cool head':[parts.blackjack.GS.coolb,50],'Good tipper':[parts.blackjack.GS.tips,10]}[n];
  return m?[m[0]||0,m[1],m[2]||function(v){return v.toLocaleString('en-GB')}]:null}
function bTxt(q){return q[2](q[0])+'\u00a0of\u00a0'+q[2](q[1])}
function bGot(b){return app.BGOT.includes(b[1])}
function bNext(){return parts.practice.BADGES.filter(function(b){return!bGot(b)&&bProg(b[1])}).sort(function(a,b){var p=bProg(a[1]),q=bProg(b[1]);return q[0]/q[1]-p[0]/p[1]})[0]}
function pcDays(n){return n+(n===1?' day':' days')}
function pcGift(d){return[3,7,14].includes(d)||d%30===0}
function pcNextGift(s){var d=s+1;while(!pcGift(d)){d++}return d}
function pcStamp(d,s){var on=d<=s,g=pcGift(d);return{d:d,on:on,look:(on?'on':'')+(g?' gf':''),gift:g?(DAY.ms[d]?PGIFT[msType(d)][0]:'🎁'):'',open:app.PCP===d}}
function pcBadge(b){return{icon:b[0],name:b[1],about:b[2],got:bGot(b)}}
function pcFar(b){var q=b&&bProg(b[1]);return q?{name:b[1],text:bTxt(q),part:q[0]/q[1]}:null}
function pcCount(){return app.BGOT.length+' of '+parts.practice.BADGES.length}
/* up to 3 badges and trophies pinned to the front, oldest first. ct_pin: 'b' and a badge's name, or 't' and a trophy's number */
export function pinAll(){return ls('ct_pin')||[]}
/* what a pin shows: [name, picture, the side it opens, its place there], or null while it can't be shown */
export function pinGet(id){const v=id.slice(1),k=parts.practice.BADGES.findIndex(function(b){return b[1]===v});if(id[0]==='b'){return k>=0&&bGot(parts.practice.BADGES[k])?[v,'<span>'+parts.practice.BADGES[k][0]+'</span>','p',k]:null}
  const t=app.PCAR?.trophy(+v);return t?[t[0],t[1],'t',+v]:null}
export function pinSet(id){let l=pinAll();if(l.includes(id)){l=l.filter(function(y){return y!==id})}else{l.push(id);if(l.length>3){const x=pinGet(l.shift());if(x){evToast('Pinned in place of '+x[0])}}}ls('ct_pin',l);pcDraw();if(frOn()){app.Friends.pins()}}
/* each side works out what it shows. Which one is open is app.PCS, and what is picked on it app.PCP */
var FACES={
  '':function(){var f=parts.shop.SHOPI.frame.it.find(function(x){return x[0]===parts.shop.SHOP.eq.frame}),s=curStreak(),a=Math.max(1,s-4),days=[],d;for(d=a;d<a+7;d++){days.push(pcStamp(d,s))}
    var got=app.BGOT.map(function(x){return parts.practice.BADGES.find(function(b){return b[1]===x})}).filter(Boolean).reverse();
    return{frame:(f&&f[0]!=='none'?f[1]:'House')+' card',sale:saleGet(),pot:gbp(app.WALLET),title:shTitle(),streak:s?pcDays(s)+' in a row':'Start a streak',gift:pcDays(pcNextGift(s)-s),days:days,count:pcCount(),next:pcFar(bNext()),
      badges:got.concat(parts.practice.BADGES.filter(function(b){return!bGot(b)})).slice(0,6).map(pcBadge),
      pins:pinAll().map(function(id){var x=pinGet(id);return x&&{id:id,name:x[0],picture:x[1],trophy:x[2]==='t'}}).filter(Boolean)}},
  s:function(){var s=curStreak(),b=Math.floor(Math.max(0,s-1)/30)*30,days=[],d,name,about;if(app.PCP===null){app.PCP=Math.min(b+30,pcNextGift(s))}d=app.PCP;for(var i=b+1;i<=b+30;i++){days.push(pcStamp(i,s))}
    if(pcGift(d)){name='Day '+d+': '+(DAY.ms[d]?PGIFT[msType(d)][1]:'a surprise');about=d<=s?(DAY.ms[d]?'You’ve had this one.':'Yours. It opens soon.'):pcDays(d-s)+' to go. Miss a day and the stamps start again.'}
    else{name='Day '+d;about=d<=s?'Stamped. Your best streak is '+pcDays(DAY.best)+'.':'Hit your daily goal or do the warm-up to get a stamp.'}
    return{streak:pcDays(s),days:days,name:name,about:about}},
  p:function(){if(app.PCP===null){app.PCP=Math.max(0,parts.practice.BADGES.indexOf(bNext()))}var all=parts.practice.BADGES.map(pcBadge),b=parts.practice.BADGES[app.PCP];
    return{count:pcCount(),all:all,open:all[app.PCP],far:bGot(b)?null:pcFar(b),pinned:pinAll().includes('b'+b[1])}},
  t:function(){var t=app.PCAR.trophies(app.PCP);return{count:t.n+(t.n===1?' trophy':' trophies'),open:t.i,what:t.what,props:t.props,pinned:pinAll().includes('t'+t.i)}}};
export const front=new Screen();
var FRONT: any=null;
export function frontNow(){return FRONT}
export function pcDraw(enters?){if(!app.BGOT){app.BGOT=ls('ct_bdg')||[]}
  FRONT=Object.assign({side:app.PCS,career:app.PCAR&&app.PCAR.box(),enters:enters},FACES[app.PCS]());front.redraw()}
