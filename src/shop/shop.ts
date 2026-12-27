/* The shop: what there is, its window, buying and what unlocks what. */
import { cardsShut, clubName } from '../shell/nav.ts';
import { app } from '../shared/state.svelte.ts';
import { $, gbp, haptic, ls, pcls, plbl, saveW, walFmt, xmod } from '../shared/core.ts';
import { buildWheel } from '../roulette/roulette.ts';
import { FMD, fm, fmEq, fmOpen } from '../shared/floor-managers.ts';
import { celebrate, saleGet, saleLeft, salePrice } from '../shell/events.ts';
import { prizeCount, prizeRule, prizeWon } from '../shared/seasons.ts';
import { DAY, pushSoon } from '../shell/daily.ts';
import { BADGES, PATH, UNITS } from '../practice/practice.ts';
import { bProg, pcDraw } from '../shell/player-card.ts';
import { cH } from '../blackjack/blackjack.ts';
import { Engine, bestAct } from '../../rules.js';

/* ---------- shop ---------- */
export var SHOPI: any={
 felt:{n:'Table felt',it:[['green','Casino green',0,'#1e6d48'],['blue','Ocean blue',60,'#1e4e8c'],['red','Burgundy',90,'#7a1f2b'],['black','Midnight',150,'#25272b'],['purple','Royal purple',250,'#4b2a7a'],['gold','Gilded',1500,'#7a6020'],['navy','Midnight blue',2000,'#13234a'],['ginger','Gingerbread',0,'#8a5426']]},
 cb:{n:'Card backs',it:[['red','Classic red',0,'#9b2533'],['blue','Classic blue',50,'#24508f'],['green','Racing green',80,'#1f6a3e'],['gold','Gold leaf',300,'#b8922e'],['deco','Art Deco',600,'#1a1a1a'],['diamond','Diamond',2500,'#8fd3ff'],['royale','Royale stripes',400,'#7a1020'],['wrap','Wrapping paper',0,'#b3202c']]},
 chips:{n:'Chip sets',it:[['classic','Classic',0,'#c9302c'],['pastel','Pastel',120,'#f3a6b8'],['neon','Neon',300,'#39ff88'],['noir','Black & gold',900,'#d4af37'],['platinum','Platinum',1500,'#d9dde2']]},
 wheel:{n:'Wheel',it:[['wood','Walnut',0,'#5a3a1e'],['noir','Black & gold',400,'#111'],['neon','Neon',1200,'#2affd5'],['mahogany','Mahogany',800,'#6b1f12'],['sapphire','Sapphire',300,''],['rose','Rose gold',600,''],['deco','Art Deco',1000,''],['marble','Marble',1600,''],['stars','Starlight',2500,'']]},
 ball:{n:'Ball',it:[['ivory','Ivory',0,'#f4f1ea'],['gold','Gold',250,'#e7c45a'],['crystal','Crystal',800,'#bfe8ff'],['ruby','Ruby',1200,'#c3172e'],['rose','Rose gold',150,''],['pearl','Pearl',400,''],['jade','Jade',600,''],['eight','Eight ball',900,''],['glow','Glow',1500,'']]},
 cel:{n:'Celebrations',it:[['none','Simple',0,'#888'],['confetti','Confetti',150,'#ff5d8f'],['sparks','Gold sparks',400,'#ffd76a'],['fireworks','Fireworks',1000,'#7af'],['flames','Flames',900,'#ff7a1a'],['goldrain','Golden rain',2000,'#ffd76a'],['snow','Snowfall',0,'#fff']]},
 frame:{n:'Profile frames',it:[['none','None',0,'#444'],['silver','Silver',200,'#cfd6dd'],['gold','Gold',1000,'#e0bf63'],['diamond','Diamond',3000,'#9fe7ff'],['platinum','Platinum',4000,'#e5e4e2']]},
 art:{n:'Player card designs',it:[['plain','Plain',0,''],['suits','Suits',150,''],['deco','Deco fans',400,''],['banknote','Banknote',600,''],['wheel','Wheel',800,''],['royal','Royal flush',1200,''],['skyline','Skyline',2000,'']]},
 title:{n:'Titles',it:[['rookie','Rookie',0,''],['shark','Card Shark',500,''],['roller','High Roller',2000,''],['whale','Whale',5000,''],['prof','The Professor',1500,''],['ice','Ice cold',1500,'']]},
 cf:{n:'Card faces',it:[['classic','Classic',0,'#fffdf6','<i class="cfp"><b>A♠</b><b class="r">K♦</b></i>'],['four','Four-colour',150,'#fffdf6','<i class="cfp"><b>A♠</b><b class="r">K♥</b><b style="color:#1f5fd1">Q♦</b><b style="color:#1d8a3e">J♣</b></i>'],['jumbo','Jumbo',250,'#fffdf6','<i class="cfp" style="font-size:22px"><b>A♠</b></i>'],['vintage','Vintage',400,'#f1e3c2','<i class="cfp" style="font-family:Georgia,serif;color:#3a2a1a"><b>A♠</b><b style="color:#9b2b1f">K♦</b></i>'],['minimal','Minimal',700,'#fff','<i class="cfp" style="font-weight:400"><b>A</b><b class="r">K</b></i>'],['ivory','Ivory classic',600,'#f7f0dc','<i class="cfp" style="font-family:Georgia,serif;color:#2a2a2a"><b>A♠</b><b style="color:#a3201c">Q♥</b></i>']]},
 look:{n:'Strategy card looks',it:[['classic','Classic',0,''],['clear','Clear view',0,'','','','Colour-blind friendly'],['vintage','Vintage',250,''],['midnight','Midnight',500,''],['blueprint','Blueprint',900,''],['neon','Neon',1500,'']]},
 fd:{n:'Felt designs',it:[['plain','Plain',0,'#1e6d48'],['logo','Printed logo',200,'#1e6d48','<i class="fdp" style="background-image:url(&quot;data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 300 120\'><defs><path id=\'a\' d=\'M20 110 Q150 0 280 110\'/></defs><text font-family=\'Georgia,serif\' font-size=\'22\' letter-spacing=\'3\' fill=\'rgba(255,255,255,.16)\' text-anchor=\'middle\'><textPath href=\'%23a\' startOffset=\'50%\'>♠ CASINO TRAINER ♥</textPath></text></svg>&quot;)"></i>'],['goldleaf','Gold leaf 3:2',500,'#1e6d48','<i class="fdp" style="background-image:url(&quot;data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 300 120\'><defs><path id=\'a\' d=\'M20 110 Q150 0 280 110\'/></defs><text font-family=\'Georgia,serif\' font-size=\'17\' letter-spacing=\'3\' fill=\'%23e0bf63\' text-anchor=\'middle\'><textPath href=\'%23a\' startOffset=\'50%\'>BLACKJACK PAYS 3 TO 2</textPath></text></svg>&quot;)"></i>'],['velvet','Velvet',800,'#1e6d48','<i class="fdp vel"></i>']]},
 coin:{n:'Coins',it:[['gold','Gold',0,'radial-gradient(circle at 32% 28%,#fff6cf,#f1cf6a 22%,#d2a73c 52%,#a57d1c 78%)'],['silver','Silver',150,'radial-gradient(circle at 32% 28%,#fff,#e3e7ea 22%,#b4bcc2 52%,#7c858c 78%)'],['rose','Rose gold',300,'radial-gradient(circle at 32% 28%,#fff0ea,#f2bfae 22%,#d88f7c 52%,#a45f50 78%)'],['ancient','Ancient',600,'radial-gradient(circle at 32% 28%,#e8d9a8,#b99a55 25%,#8a6a2e 55%,#4f3a14 85%)'],['blackgold','Black & gold',800,'radial-gradient(circle at 32% 28%,#5a5a5a,#222 30%,#0a0a0a 70%,#d4af37 72%,#8a6a14 90%)'],['snow','Snow',0,'#fff']]},
 ce:{n:'Chip edges',it:[['dashed','Classic dashes',0,'#c9302c','<i class="cep" style="border-style:dashed"></i>'],['dotted','Dots',150,'#c9302c','<i class="cep" style="border-style:dotted"></i>'],['double','Double ring',300,'#c9302c','<i class="cep" style="border:4px double #fff"></i>'],['goldrim','Gold rim',700,'#c9302c','<i class="cep" style="border:3px solid #e0bf63;box-shadow:inset 0 0 0 2px #c9302c,inset 0 0 0 3px #fff"></i>'],['brass','Brass rim',900,'#c9302c','<i class="cep" style="border:3px solid #b5893a"></i>']]}};

export var SHOP={own:{},eq:{felt:'green',cb:'red',chips:'classic',wheel:'wood',ball:'ivory',cel:'none',frame:'none',title:'rookie',cf:'classic',fd:'plain',coin:'gold',ce:'dashed',art:'plain',look:'classic',fm:'a'}};

export function shopApply(){var b=document.body;Object.keys(SHOP.eq).forEach(function(k){b.dataset['s'+k]=SHOP.eq[k]});b.classList.toggle('artx',SHOP.eq.art!=='plain');b.classList.toggle('lkx',SHOP.eq.look!=='classic');clubName();if(app.Friends){app.Friends.look()}
  $('bgr').innerHTML=blStop(SHOP.eq.ball).map(function(x){return'<stop offset="'+x[1]+'%" stop-color="'+x[0]+'"/>'}).join('');$('ball').setAttribute('stroke',(BLS[SHOP.eq.ball]||BLS.ivory)[3]);if(typeof buildWheel==='function'&&$('wheel')){buildWheel()}}
/* free for everyone: no price and no rule */
function shFree(c,id){return c!=='fm'&&!shIt(c,id)[2]&&!SHOPU[c+'.'+id]}
export function owned(c,id){return shFree(c,id)||SHOP.own[c+'.'+id]||((SHOPU[c+'.'+id]||[])[0]==='season'&&uOpen(c,id))||(c==='fm'&&FMD[id]&&FMD[id][1]===0&&fmOpen(id))}
/* The window shows SHSEL, dressed over what you wear; only Use and Buy change SHOP.eq. SHF is the shelf tab, SHU the last purchase (for Undo), SHX each shelf's scroll */
var SHG: [string, string, string[]][]=[['table','Table',['felt','fd']],['cards','Cards',['cb','cf','look']],['chips','Chips',['chips','ce','coin']],['wheel','Wheel',['wheel','ball']],['you','You',['fm','frame','art','title','cel']]];
var SHN={felt:'Table colour',fd:'Table pattern',cb:'Card back',cf:'Card faces',chips:'Chip set',ce:'Chip edge',coin:'Coins',wheel:'Wheel',ball:'Ball',fm:'Floor manager',frame:'Card colour',art:'Card design',look:'Strategy card',title:'Title',cel:'Win effect'};
var SHSEL=['felt','green'];
var SHU=null;

function shGrp(c){return SHG.find(function(g){return g[2].includes(c)})[0]}
export function shIt(c,id){return SHOPI[c].it.find(function(x){return x[0]===id})}
function shSt(c,id){var x=shIt(c,id),o: any={x:x,own:!!owned(c,id),use:(c==='fm'?fmEq():SHOP.eq[c])===id,lk:!uOpen(c,id),pz:salePrice(c,id,x[2]),car:x[5]};o.sale=!o.own&&!o.lk&&o.pz<x[2];o.name=o.lk&&c==='fm'?'???':x[1];return o}
/* [rule, what it takes, progress 0 to 1 or null] */
function shNeed(c,id){var q=c==='fm'?[FMD[id][2],FMD[id][3]]:SHOPU[c+'.'+id];if(q[0]==='season'){return[uTxt(c,id),prizeCount(q[1])+' of '+prizeRule(q[1])[1]+' so far',prizeCount(q[1])/prizeRule(q[1])[1]]}if(q[0]==='push'){return[uTxt(c,id),'Home Screen app only',null]}if(q[0]==='streak'){return[uTxt(c,id),'Your best is '+DAY.best+(DAY.best===1?' day':' days'),DAY.best/q[1]]}if(q[0]==='unit'){return[c==='fm'?'Pass '+UNITS[q[1]].n:uTxt(c,id),'A unit in Practice',null]}
  var b=BADGES.find(function(z){return z[1]===q[1]}),n=bProg(q[1]);
  return[q[1]+' badge',b?b[2]:'',n?n[0]/n[1]:null]}
/* a selector list cut at its commas, but not inside brackets */
function selParts(s){var o=[],p=0;for(var i=0;i<s.length;i++){if(s.charAt(i)!==','){continue}var a=s.indexOf('(',i),b=s.indexOf(')',i);if(b<0||(a>=0&&a<b)){o.push(s.slice(p,i));p=i+1}}o.push(s.slice(p));return o}
/* lets every body[data-s…] rule dress a .pv too, and keeps the body's own out of it. Safe to run again: career mode adds rules later */
export function shRules(){var k=/^(html\[data-c2\] )?body\[data-s(felt|fd|cb|cf|chips|ce|coin|frame|art|look)\b/;[].forEach.call(document.styleSheets,function(ss){[].forEach.call(ss.cssRules,function(r){if(!r.selectorText||!r.selectorText.includes('body[data-s')||r.selectorText.includes('.pv')){return}
  var out=[];selParts(r.selectorText).forEach(function(s){s=s.trim();if(!k.test(s)){out.push(s);return}var no=':not(:where(.pv *))';out.push(/^body(\[[^\]]*\])+$/.test(s)?s:s.includes('::')?s.replace('::',no+'::'):s+no,s.replace('body','.pv'))});r.selectorText=out.join(',')})})}
function shData(eq){return Object.keys(eq).map(function(k){return' data-s'+k+'="'+eq[k]+'"'}).join('')}
function shCard(r,s){return cH({r:r,s:s,shown:true})}
/* wheels: rim, band, cone, metal. The pockets and their numbers never change, and rims stay dark so every ball shows. balls: light, body, shade, and a ring that keeps them clear of any pocket */
export var WHL={wood:['#3b2414','#5a3a1e','#0f4129','#d9b75f'],noir:['#000','#141414','#0a0a0a','#d4af37'],neon:['#03161d','#0b2633','#05121a','#2affd5'],mahogany:['#2a0e08','#6b1f12','#0f3a26','#e0bf63'],sapphire:['#081530','#1a3a7c','#0d2250','#d5dde8'],rose:['#2a1217','#6e3b40','#3f1c23','#f2bba9'],deco:['#0b0b0b','#23201a','#14120e','#e6cb7d'],marble:['#1a1a1e','#3c3b41','#ece7dc','#a87f33'],stars:['#090620','#251a52','#110b30','#c3b4ff']};
var BLS={ivory:['#fff','#ececec','#8f8f8f','#0006'],gold:['#fff6cf','#e7c45a','#8a6a14','#fff3c4'],crystal:['#ffffff','#cdeeff','#6fa9c9','#0006'],ruby:['#ffd0d6','#d21f3c','#6b0a18','#fff'],rose:['#fff0ea','#eda893','#a45f50','#fff'],pearl:['#fff','#f6d3e4','#b48fb0','#fff'],jade:['#d9fff0','#3fc79a','#11694c','#fff'],eight:['#fff','#17171a','#000','#fff'],glow:['#fdffe6','#d2ff3a','#8fce00','#f4ffc0']};

function blStop(b){var c=BLS[b]||BLS.ivory;return b==='eight'?[[c[0],0],[c[0],30],[c[1],34],[c[2],100]]:[[c[0],0],[c[1],55],[c[2],100]]}
function blCss(b){return'background:radial-gradient(circle at 35% 35%,'+blStop(b).map(function(x){return x[0]+' '+x[1]*.7+'%'}).join()+') border-box;border:2px solid '+(BLS[b]||BLS.ivory)[3]}
/* what is drawn on the cone, on a radius of 93 */
export function whDeco(w){var o='',i,P=function(r,d){var a=d*Math.PI/180;return(r*Math.cos(a)).toFixed(1)+' '+(r*Math.sin(a)).toFixed(1)};
  if(w==='deco'){for(i=0;i<24;i++){o+='<path d="M'+P(36,i*15)+'L'+P(90,i*15-4)+'A90 90 0 0 1 '+P(90,i*15+4)+'Z" fill="#e6cb7d" opacity="'+(i%2?.28:.6)+'"/>'}}
  if(w==='marble'){o='<g fill="none" stroke="#a9a196" stroke-linecap="round"><path d="M-74 -46Q-40 -52 -30 -24T10 6T44 62" stroke-width="2"/><path d="M-30 -24Q-52 6 -40 40T-18 84M10 6Q40 -8 52 -40T80 -34" stroke-width="1.2"/><path d="M-86 14Q-62 10 -47 16M20 -86Q14 -60 30 -44T48 -26M44 62Q60 50 76 46" stroke-width=".8"/></g>'}
  if(w==='stars'){for(i=0;i<46;i++){o+='<circle transform="translate('+P(40+(i*29)%50,i*137.5)+')" r="'+(.8+i%4*.45)+'" fill="'+(i%5?'#fff':'#ffe9a8')+'" opacity="'+(.55+i%3*.2)+'"/>'}[[66,-58],[74,70],[62,195]].forEach(function(p){o+='<path transform="translate('+P(p[0],p[1])+')" d="M0-9Q1-1 9 0Q1 1 0 9Q-1 1-9 0Q-1-1 0-9Z" fill="#fff"/>'})}
  return o}
function shWheel(w,b,big?){var c=WHL[w]||WHL.wood,a=2*Math.PI/37,P=function(r,t){return(r*Math.sin(t)).toFixed(1)+' '+(-r*Math.cos(t)).toFixed(1)},s='<svg class="shw" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="99" fill="'+c[0]+'"/><circle r="93" fill="'+c[1]+'"/><circle r="80" fill="'+c[3]+'"/>';
  [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26].forEach(function(n,i){var t=(i-.5)*a,u=(i+.5)*a;s+='<path d="M'+P(78,t)+'A78 78 0 0 1 '+P(78,u)+'L'+P(48,u)+'A48 48 0 0 0 '+P(48,t)+'Z" fill="'+(n?i%2?'#b3212d':'#141414':'#1c8a4b')+'" stroke="'+c[3]+'" stroke-width=".5"/>'+(big?'<text transform="rotate('+(i*360/37)+') translate(0 -69)" font-size="7" font-weight="700" fill="#fff" text-anchor="middle">'+n+'</text>':'')});
  return s+'<circle r="48" fill="'+c[1]+'"/><circle r="34" fill="'+c[2]+'" stroke="'+c[3]+'" stroke-width="1.5"/><g transform="scale(.36)">'+whDeco(w)+'</g><path d="M-24 0H24M0-24V24" stroke="'+c[3]+'" stroke-width="5" stroke-linecap="round"/><circle r="9" fill="'+c[3]+'"/><circle cx="-26" cy="-50" r="'+(big?5:8)+'" fill="'+BLS[b][1]+'" stroke="'+BLS[b][3]+'"/></svg>'}
/* the strategy card in the window: real plays from the chart, under the player's rules */
var LKC: {k: string, h: string} | null=null;
function shChart(){var u=[2,3,4,5,6,7,8,9,10,1],k=JSON.stringify(app.RULES);if(LKC&&LKC.k===k){return LKC.h}
  var h='<table><tr><th></th>'+u.map(function(x){return'<th>'+(x===1?'A':x)+'</th>'}).join('')+'</tr>'+[[4,4],[5,5],[8,8],[9,9],[10,10]].map(function(c){return'<tr><th>'+c+'</th>'+u.map(function(x){var b=bestAct(Engine(x,app.RULES,app.RULES.peek,c).options(c));return'<td class="a'+b+'">'+(b==='P'?'Sp':b)+'</td>'}).join('')+'</tr>'}).join('')+'</table>';LKC={k:k,h:h};return h}
/* the money from Practice: its colour is its value, and data-scoin tints it */
function shCoin(a){return'<span class="pcoin '+pcls(a)+'"><b>'+plbl(a)+'</b></span>'}
function shStage(g,eq,h){var o,f=eq.fm,cw=Math.round(h*(g==='cards'?.3:.24));
  if(g==='cards'){o='<div class="cards" style="--cw:'+cw+'px">'+shCard('9','♣')+'<div class="card back"></div></div><div class="cards" style="--cw:'+cw+'px">'+shCard('A','♠')+shCard('K','♥')+shCard('Q','♦')+'</div>'}
  else if(g==='table'){o='<div class="cards" style="--cw:'+cw+'px">'+shCard('9','♣')+'<div class="card back"></div></div><div class="bt"><div class="cards hnd" style="--cw:'+cw+'px">'+shCard('A','♠')+shCard('K','♥')+'</div><div class="spt"><div class="stk1"><span class="chip c25" style="top:8px">£25</span><span class="chip c5" style="top:3px">£5</span><span class="chip c2" style="top:-2px">£2</span></div></div></div>'}
  else if(g==='chips'){o='<div class="shfan">'+[2,5,10,25,100].map(function(c){return'<span class="chip c'+c+'">£'+c+'</span>'}).join('')+'</div><div class="shcn">'+[.25,.5,1,2].map(function(a){return shCoin(a)}).join('')+'</div>'}
  else if(g==='wheel'||g==='ball'){o=shWheel(eq.wheel,eq.ball,true)+(g==='ball'?'<span class="shb shbb" style="'+blCss(eq.ball)+'">'+(eq.ball==='eight'?'<b>8</b>':'')+'</span>':'')}
  else if(g==='look'){o='<div class="lkc big">Pairs'+shChart()+'</div>'}
  else if(g==='art'){o='<div class="shm big"><small>Casino Trainer</small>'+(eq.frame==='none'?'House':shIt('frame',eq.frame)[1])+' card<b>'+gbp(app.WALLET)+'</b><small>'+shIt('title',eq.title)[1]+'</small></div>'}
  else if(g==='fm'){var kn=fmOpen(f),wd=h>=200,px=Math.round(Math.min(300,h*(wd?.8:.72)));o='<div class="shfm'+(kn?'':' shdk')+'">'+fm('happy',px,f)+'<div style="height:'+Math.round(px*1.25)+'px"><div class="fmb">'+(kn?FMD[f][15]:'We haven\'t met yet.')+'</div>'+(kn&&wd?'<div class="rw"><span><i>'+fm('wow',54,f)+'</i>Win</span><span><i>'+fm('sad',54,f)+'</i>Loss</span>'+(eq.art==='plain'?'<span><i class="shm'+(['none','marquee'].includes(eq.frame)?' dk':'')+'">'+fm('happy',78,f)+'</i>Your card</span>':'')+'</div>':'')+'</div></div>'}
  else{o='<div class="shm"><small>'+(eq.frame==='none'?'House':shIt('frame',eq.frame)[1])+' card</small>'+shIt('title',eq.title)[1]+'<b>'+gbp(app.WALLET)+'</b></div><div class="shboss'+(fmOpen(f)?'':' shdk')+'">'+fm('happy',Math.round(Math.min(170,h*.55)),f)+'</div>'}
  return'<div class="pv"'+shData(eq)+' style="width:100%;height:100%"><div class="tbl"><div class="shs">'+o+'</div></div></div>'}
var SHC={none:'<path d="M20 26l5 5 10-11" stroke="#b5c2b3" stroke-width="4" fill="none" stroke-linecap="round"/>',confetti:[[8,10,20],[24,6,0],[42,12,-30],[14,26,50],[34,24,0],[24,38,20],[44,36,40]].map(function(p,i){return'<rect x="'+p[0]+'" y="'+p[1]+'" width="7" height="4" fill="'+['#ff5d8f','#ffd76a','#6bd3ff','#86e0ac'][i%4]+'" transform="rotate('+p[2]+' '+p[0]+' '+p[1]+')"/>'}).join(''),sparks:'<path d="M12 12h0M45 14h0M37 26h0M28 41h0M8 42h0" stroke="#ffd76a" stroke-width="5" stroke-linecap="round"/><path d="M28 7h0M19 28h0M48 38h0" stroke="#ffd76a" stroke-width="8" stroke-linecap="round"/>',fireworks:[0,1,2,3,4,5,6,7,8,9].map(function(i){return'<path d="M28 25V4" transform="rotate('+i*36+' 28 25)" stroke="#7ab0ff" stroke-width="3" stroke-linecap="round" stroke-dasharray="8 4"/>'}).join(''),flames:'<path d="M28 4c3 10 14 14 14 27a14 14 0 0 1-28 1c0-7 4-9 5-15 4 2 5 5 5 8 4-6 5-13 4-21z" fill="#ff7a1a"/><path d="M28 24c2 5 6 7 6 13a6 6 0 0 1-12 0c0-5 5-7 6-13z" fill="#ffd76a"/>',snow:[[17,17,12],[40,31,10],[40,9,5],[14,40,5]].map(function(q){return'<g transform="translate('+q[0]+' '+q[1]+') scale('+q[2]/12+')" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none">'+[0,60,120].map(function(a){return'<path d="M0 -11V11M-3.5 -9L0 -5.5L3.5 -9M-3.5 9L0 5.5L3.5 9" transform="rotate('+a+')"/>'}).join('')+'</g>'}).join(''),goldrain:'<path d="M10 5v10M24 2v10M38 7v10M50 3v10M16 21v10M31 18v10M45 23v10M9 36v9M24 36v9M39 38v9" stroke="#ffd76a" stroke-width="4" stroke-linecap="round"/>'};
/* a tile's picture: the real thing, not a swatch */
export function shPic(c,id){var x=shIt(c,id),bg='#17573a',eq: any={},i='';eq[c]=id;
  if(c==='felt'){return'<span class="shp pv" data-sfelt="'+id+'"><span class="tbl"></span></span>'}
  if(c==='fd'){return'<span class="shp pv" data-sfd="'+(id==='logo'||id==='goldleaf'?'plain':id)+'"><span class="tbl">'+(id==='logo'||id==='goldleaf'?x[4]:'')+'</span></span>'}
  if(c==='cb'){i='<span class="card back"></span>'}
  else if(c==='cf'){i='<span class="two">'+shCard('A','♠')+shCard('K','♥')+(id==='four'?shCard('Q','♦')+shCard('J','♣'):'')+'</span>'}
  else if(c==='chips'){i='<span class="two"><span class="chip c2">£2</span><span class="chip c5">£5</span></span>'}
  else if(c==='ce'){i='<span class="two"><span class="chip c2">£2</span><span class="chip c10">£10</span></span>'}
  else if(c==='coin'){i='<span class="two" style="align-items:center">'+shCoin(.5)+shCoin(2)+'</span>'}
  else if(c==='wheel'){i='<span style="position:absolute;width:150%;left:-25%;top:6px">'+shWheel(id,'ivory')+'</span>'}
  else if(c==='ball'){i='<span class="shb" style="'+blCss(id)+'"></span>'}
  else if(c==='look'){i='<span class="lkc">'+['H','S','D','P'].map(function(a){return'<i class="a'+a+'">'+(a==='P'?'Sp':a)+'</i>'}).join('')+'</span>'}
  else if(c==='frame'||c==='art'){if(c==='art'){eq.frame=SHOP.eq.frame}i='<span class="shm"></span>'}
  else if(c==='fm'){i=fm('happy',62,id);bg='radial-gradient(circle at 50% 40%,#2a7a52,#123d27)'}
  else{i=c==='title'?'<span class="ttl">'+x[1]+'</span>':'<svg viewBox="0 0 56 50" width="56" height="50" aria-hidden="true">'+SHC[id]+'</svg>';bg='#0f2f20'}
  return'<span class="shp pv'+(c==='fm'&&!fmOpen(id)?' shdk':'')+'"'+shData(eq)+' style="background:'+bg+'">'+i+'</span>'}
function shTile(c,id,bar){var s: any=shSt(c,id),n=s.lk?shNeed(c,id):null,t=n?n[0].replace(/ badge$/,'').replace('Turn on n','N'):s.use?'In use':s.car?'From '+s.car:s.x[6]?'Colour blind':s.own?'Yours':(s.sale?'<s>£'+s.x[2].toLocaleString()+'</s>':'')+'£'+s.pz.toLocaleString();
  return'<button class="shi'+(SHSEL.join('.')===c+'.'+id?' on':'')+(n?' lk':'')+'" data-k="shpick" data-v="'+c+'.'+id+'"><span>'+shPic(c,id)+(n?'<u>🔒</u>':s.use?'<u class="use">✓</u>':s.sale?'<u class="sale">-'+saleGet().pct+'%</u>':'')+'</span><b>'+s.name+'</b><small>'+t+'</small>'+(bar?'<i><i style="width:'+Math.max(4,Math.min(100,n[2]*100))+'%"></i></i>':'')+'</button>'}
function shBtn(c,id,s){var u=SHU&&SHU[0]===c&&SHU[1]===id;if(u){return'<button class="btn" data-k="shundo">Undo</button>'}if(s.lk){return'<button class="btn lk" disabled>🔒 '+shNeed(c,id)[0]+'</button>'}if(s.use){return'<button class="btn" disabled>✓ In use</button>'}if(s.own){return'<button class="btn pri" data-k="shuse">Use it</button>'}
  if(app.WALLET<s.pz){return'<button class="btn" data-k="shearn">'+gbp(Math.ceil(s.pz-app.WALLET))+' short · Practise</button>'}return'<button class="btn pri" data-k="shbuy" data-v="'+s.pz+'">Buy · £'+s.pz.toLocaleString()+'</button>'}
function shWin(){var c=SHSEL[0],id=SHSEL[1],s: any=shSt(c,id),e=Object.assign({},SHOP.eq,{fm:fmEq()});e[c]=id;
  $('shstg').innerHTML=shStage(c==='art'||c==='look'||c==='fm'||c==='ball'?c:shGrp(c),e,$('shstg').clientHeight||220);$('shpot').textContent=walFmt(app.WALLET);$('shsale').hidden=!s.sale;$('shsale').textContent=s.sale?'−'+saleGet().pct+'%':'';
  $('shinf').innerHTML='<div aria-live="polite"><b>'+s.name+'</b><small>'+(SHU?'Bought and in use':s.lk?shNeed(c,id)[1]:s.car?'Won in '+s.car:s.x[6]?s.x[6]+' · free':c==='cb'?'On the dealer\'s hidden card':SHN[c]+(s.sale?' · ends in '+saleLeft():''))+'</small></div>'+shBtn(c,id,s)}
function shShelves(){if(app.SHF!=='all'){return SHG.find(function(g){return g[0]===app.SHF})[2].map(function(k){return[SHN[k],SHOPI[k].it.map(function(x){return[k,x[0]]})]})}
  var a=[];Object.keys(SHOPI).forEach(function(c){SHOPI[c].it.forEach(function(x,i){if(i){a.push([c,x[0],shSt(c,x[0])])}})});
  var nx=a.filter(function(t){return t[2].lk&&shNeed(t[0],t[1])[2]!==null}).map(function(t){return[t[0],t[1],shNeed(t[0],t[1])[2]]}).sort(function(p,q){return q[2]-p[2]});
  /** @type {any[]} */
  var shelves=[['Ready to buy',a.filter(function(t){return!t[2].own&&!t[2].lk}).sort(function(p,q){return p[2].pz-q[2].pz})],['Nearly unlocked',nx.slice(0,8),true],['Won in career mode',a.filter(function(t){return t[2].car&&t[2].own})],['Yours',a.filter(function(t){return t[2].own&&!t[2].car})]];
  return shelves.filter(function(l: any){return l[1].length})}
export function shAll(){var b=$('shbody'),y=b.scrollTop;b.querySelectorAll('.shst').forEach(function(s){app.SHX[s.dataset.n]=s.scrollLeft});
  $('shtab').innerHTML=[['all','For you']].concat(SHG as any[]).map(function(g){return'<button data-k="shtab" data-v="'+g[0]+'" aria-pressed="'+(g[0]===app.SHF)+'"'+(g[0]===app.SHF?' class="on"':'')+'>'+g[1]+'</button>'}).join('');var on=$('shtab').querySelector('.on');$('shtab').scrollLeft=on.offsetLeft-$('shtab').offsetLeft-120;
  b.innerHTML=shShelves().map(function(l){return'<h3>'+l[0]+'</h3><div class="shf"><div class="shst" data-n="'+l[0]+'">'+l[1].map(function(t){return shTile(t[0],t[1],l[2])}).join('')+'</div></div>'}).join('');
  b.scrollTop=y;b.querySelectorAll('.shst').forEach(function(s){s.scrollLeft=app.SHX[s.dataset.n]||0});shWin()}
/* the page underneath rests while the shop is open */
function shOver(on){['.wrap','.nav','#hang'].forEach(function(q){document.querySelector(q).inert=on})}
/* k is "category.item"; without it the window shows the flash sale, or your table */
export function shOpen(k?){var s=saleGet();SHU=null;app.SHX={};app.SHF=k?shGrp(k.split('.')[0]):'all';SHSEL=k?k.split('.'):s&&!owned(s.c,s.id)?[s.c,s.id]:['felt',SHOP.eq.felt];cardsShut();shRules();$('shop').hidden=false;shOver(true);$('shx').focus({preventScroll:true});$('shbody').innerHTML='';shAll();var t=$('shbody').querySelector('.on');if(k&&t){t.scrollIntoView({block:'nearest',inline:'center'})}}
export function shShut(){if($('shop').hidden){return}$('shop').hidden=true;shOver(false);$('shstg').innerHTML=$('shbody').innerHTML=''}
export function shPick(k){SHSEL=k.split('.');SHU=null;haptic('tap');$('shbody').querySelectorAll('.shi').forEach(function(b){b.classList.toggle('on',b.dataset.v===k)});shWin();if(SHSEL[0]==='cel'&&uOpen('cel',SHSEL[1])){var o=SHOP.eq.cel;SHOP.eq.cel=SHSEL[1];celebrate(true);SHOP.eq.cel=o}}
function shWear(c,id){SHOP.eq[c]=id;ls('ct_shop',SHOP);shopApply();pcDraw();shAll()}
export function shUse(){if(!owned(SHSEL[0],SHSEL[1])){return}haptic('tap');shWear(SHSEL[0],SHSEL[1])}
export function shBuy(){var c=SHSEL[0],id=SHSEL[1],s=shSt(c,id),b=$('shinf').querySelector('[data-k=shbuy]'),pz=Math.min(s.pz,b?+b.dataset.v:s.pz);/* the price shown stands, even if the sale just ended */
  if(s.own||s.lk||app.WALLET<pz){shAll();return}SHU=[c,id,pz,c==='fm'?fmEq():SHOP.eq[c]];app.WALLET-=pz;saveW();SHOP.own[c+'.'+id]=1;pushSoon();haptic('big');shWear(c,id);celebrate(true)}
export function shUndo(){var u=SHU;if(!u){return}SHU=null;app.WALLET+=u[2];saveW();delete SHOP.own[u[0]+'.'+u[1]];pushSoon();shWear(u[0],u[3])}
/** what unlocks each item, by category.item: a badge, streak, unit or season's prize
    @type {Record<string, any[]>} */
export var SHOPU={'felt.blue':['badge','First steps'],'felt.red':['streak',3],'felt.black':['unit',0],'felt.purple':['unit',3],'felt.gold':['badge','Chart 50%'],
 'cb.wrap':['season','crack'],'felt.ginger':['season','day'],'cb.blue':['badge','First steps'],'cb.green':['unit',1],'cb.gold':['streak',7],'cb.deco':['badge','Keep the 20'],'cb.diamond':['badge','Chart master'],
 'chips.pastel':['streak',3],'chips.neon':['unit',2],'chips.noir':['badge','Soft touch'],
 'wheel.noir':['badge','Payout pro'],'wheel.neon':['streak',14],'ball.gold':['streak',3],'ball.crystal':['badge','Storm 20'],
 'wheel.sapphire':['unit',3],'wheel.rose':['streak',7],'wheel.deco':['badge','Keep the 20'],'wheel.marble':['badge','Sharp'],'wheel.stars':['badge','Month streak'],'ball.rose':['badge','First steps'],'ball.pearl':['unit',4],'ball.jade':['streak',7],'ball.eight':['badge','Survivor'],'ball.glow':['badge','Storm 40'],
 'coin.snow':['badge','Merry Christmas'],'cel.snow':['badge','Merry Christmas'],'cel.confetti':['badge','First steps'],'cel.sparks':['unit',2],'cel.fireworks':['badge','Storm 40'],
 'art.suits':['badge','First steps'],'art.deco':['unit',1],'art.banknote':['streak',7],'art.wheel':['badge','Payout pro'],'art.royal':['badge','Pair master'],'art.skyline':['badge','Month streak'],
 'look.vintage':['streak',3],'look.midnight':['unit',4],'look.blueprint':['badge','Chart 50%'],'look.neon':['badge','Chart master'],
 'frame.silver':['streak',3],'frame.gold':['streak',7],'frame.diamond':['badge','Month streak'],
 'title.shark':['badge','Pair master'],'title.roller':['badge','Survivor'],'title.whale':['badge','Path complete'],
 'cf.four':['badge','First steps'],'cf.jumbo':['unit',0],'cf.vintage':['unit',2],'cf.minimal':['badge','Chart 25%'],
 'fd.logo':['streak',3],'fd.goldleaf':['unit',4],'fd.velvet':['badge','Week streak'],
 'coin.silver':['streak',3],'coin.rose':['unit',3],'coin.ancient':['badge','Stiff upper lip'],
 'cb.royale':['badge','Regular'],'felt.navy':['badge','High mileage'],'wheel.mahogany':['badge','Wheel watcher'],'title.prof':['badge','Sharp'],'cf.ivory':['badge','Scholar'],'cel.flames':['badge','Hot hand'],'chips.platinum':['badge','Bankroll'],'frame.platinum':['badge','High roller'],'coin.blackgold':['badge','Natural'],'ball.ruby':['badge','Bullseye'],'title.ice':['badge','Cool head'],'ce.brass':['badge','Good tipper'],'cel.goldrain':['badge','Lucky dip'],
 'ce.dotted':['unit',0],'ce.double':['unit',1],'ce.goldrim':['badge','Pair master']};

function uRule(t,a){if(t==='season'){return prizeWon(a)}if(t==='unit'){return PATH.done.includes(a)}if(t==='streak'){return(DAY.best||0)>=a}if(!app.BGOT){app.BGOT=ls('ct_bdg')||[]}return app.BGOT.includes(a)}
export function uOpen(c,id){if(c==='fm'){return fmOpen(id)}if(SHOPI[c].it[0][0]===id||SHOP.own[c+'.'+id]){return true}var q=SHOPU[c+'.'+id];return!q||uRule(q[0],q[1])}
function uTxt(c,id){if(c==='fm'){return FMD[id][4]}var q=SHOPU[c+'.'+id];if(q[0]==='season'){return prizeRule(q[1])[0]}return q[0]==='unit'?'Pass '+UNITS[q[1]].n:q[0]==='streak'?q[1]+'-day streak':q[1]+' badge'}
export function shSeed(){if(ls('ct_shmig')){return}var seen=ls('ct_shu')||[];Object.keys(SHOPU).forEach(function(k){var a=k.split('.');if(uOpen(a[0],a[1])&&!seen.includes(k)){seen.push(k)}});ls('ct_shu',seen);ls('ct_shmig',1)}
export function shCheck(){shRules();var seen=ls('ct_shu')||[],k=Object.keys(SHOPU).find(function(k){var a=k.split('.');return!seen.includes(k)&&uOpen(a[0],a[1])});if(!k){return}
  var a=k.split('.'),x=SHOPI[a[0]].it.find(function(i){return i[0]===a[1]});seen.push(k);ls('ct_shu',seen);if(SHOP.own[k]||!x[2]){return}app.FMPOP=true;haptic('win');
  xmod('<div style="text-align:center"><span style="display:inline-block;width:102px;height:72px">'+shPic(a[0],a[1])+'</span></div><div class="xh" style="text-align:center">Unlocked: '+x[1]+'</div><p style="text-align:center">'+SHOPI[a[0]].n+'. You can buy it for £'+x[2].toLocaleString()+'.</p><div class="row2"><button class="btn" data-k="xclose">Later</button><button class="btn pri" data-k="shsee" data-v="'+k+'">See shop</button></div>')}

/* what this area listens for, once the page is there */
export function init() {
/* Player card designs, drawn in one ink on 370 by 690; each becomes a mask in --art. Put in a style sheet of their own so shRules can dress a .pv in them */
(function(){var P=Math.PI,f=function(n){return n.toFixed(1)};
var SU={s:'M0-10C-3-5-9-2-9 3a4.500 4.500 0 0 0 7.500 3.300C-1.500 8-2.500 9.500-4 11H4C2.500 9.500 1.500 8 1.500 6.300A4.500 4.500 0 0 0 9 3C9-2 3-5 0-10z',h:'M0 10C-4 5-10 1-10-4a5 5 0 0 1 10-2 5 5 0 0 1 10 2C10 1 4 5 0 10z',d:'M0-11L8 0 0 11-8 0z',c:'M0-10a4.600 4.600 0 0 1 4 7 4.600 4.600 0 1 1-2.500 7.500C1.700 7 2.500 9 4 11H-4C-2.500 9-1.700 7-1.500 4.500A4.600 4.600 0 1 1-4-3a4.600 4.600 0 0 1 4-7z'};
function suit(k,x,y,z,r?,o?){return'<path d="'+SU[k]+'" transform="translate('+f(x)+' '+f(y)+') rotate('+(r||0)+') scale('+z+')"'+(o?' opacity="'+o+'"':'')+'/>'}
var o={
 suits:function(){var s='',k='shcd',n=0;for(var y=0;y<13;y++){for(var x=0;x<7;x++){s+=suit(k[(x+y*3)%4],(x+(y%2)/2)*62+4,y*56+16,1.25,((n++*37)%5-2)*8)}}return s},
 banknote:function(){var s='<g fill="none" stroke="#000" stroke-width="1">',ros=function(cx,cy,R,a,n,m){for(var j=0;j<m;j++){var d='';for(var i=0;i<=360;i+=2){var t=i*P/180,r=R+a*Math.sin(n*t+j*2*P/m);d+=(i?'L':'M')+f(cx+r*Math.cos(t))+' '+f(cy+r*Math.sin(t))}s+='<path d="'+d+'z"/>'}};
  for(var q=0;q<11;q++){var d='';for(var x=-10;x<=380;x+=6){d+=(x<0?'M':'L')+x+' '+f(170+34*Math.sin(x/46+q*.29)+18*Math.sin(x/19-q*.29)+q*3)}s+='<path d="'+d+'"/>'}
  ros(262,190,112,16,12,7);ros(262,190,74,18,9,7);ros(262,190,32,17,6,6);ros(-6,20,84,16,10,6);return s+'</g>'},
 deco:function(){var s='<g fill="none" stroke="#000">';for(var y=0;y<14;y++){for(var x=-1;x<6;x++){var cx=x*74+(y%2)*37+37,cy=y*37+74;[36,28,20,12].forEach(function(r,i){s+='<path d="M'+(cx-r)+' '+cy+'A'+r+' '+r+' 0 0 1 '+(cx+r)+' '+cy+'" stroke-width="'+(i?1.4:3)+'"/>'});for(var a=30;a<180;a+=30){s+='<path d="M'+f(cx+12*Math.cos(a*P/180))+' '+f(cy-12*Math.sin(a*P/180))+'L'+f(cx+36*Math.cos(a*P/180))+' '+f(cy-36*Math.sin(a*P/180))+'" stroke-width="1"/>'}}}return s+'</g>'},
 wheel:function(){var s='',cx=270,cy=215,a=2*P/37,N=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],pt=function(r,t){return f(cx+r*Math.sin(t))+' '+f(cy-r*Math.cos(t))};
  s+='<g fill="none" stroke="#000"><circle cx="270" cy="215" r="206" stroke-width="7"/><circle cx="270" cy="215" r="194"/><circle cx="270" cy="215" r="106" stroke-width="2"/><circle cx="270" cy="215" r="70" stroke-width="3"/><path d="M270 159v112M214 215h112" stroke-width="10" stroke-linecap="round"/></g><circle cx="270" cy="215" r="19"/>';
  N.forEach(function(n,i){var t=(i-.5)*a,u=t+a;s+='<path d="M'+pt(156,t)+'A156 156 0 0 1 '+pt(156,u)+'L'+pt(108,u)+'A108 108 0 0 0 '+pt(108,t)+'z" opacity="'+(i%2?.95:.35)+'"/><text transform="translate('+pt(168,i*a).replace(' ',',')+') rotate('+f(i*360/37)+')" text-anchor="middle" font-family="system-ui,sans-serif" font-size="17" font-weight="800">'+n+'</text>'});return s},
 royal:function(){var s='',C=[['10','s'],['J','s'],['Q','s'],['K','s'],['A','s']];C.forEach(function(c,i){var r=-28+i*14;s+='<g transform="translate(185 500) rotate('+r+') translate(-52 -385) scale(.84)"><rect width="124" height="174" rx="11" fill="#fff" fill-opacity="0" stroke="#000" stroke-width="3"/><rect x="8" y="8" width="108" height="158" rx="6" fill="none" stroke="#000" stroke-width="1"/><text x="25" y="38" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="28">'+c[0]+'</text>'+suit(c[1],25,54,.85)+(i===4?suit('s',62,96,3.6):suit(c[1],62,96,2.2,0,.7))+'</g>'});return s},
 skyline:function(){var s='<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#fff"/><stop offset=".68" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m"><rect width="370" height="690" fill="url(#g)"/></mask></defs><g mask="url(#m)">',x=0,h=[120,190,150,250,170,120,225,290,180,140,210,160,240,130],w=[30,24,34,26,30,22,30,24,34,26,22,30,28,30];h.forEach(function(b,i){var y=400-b;s+='<path fill-rule="evenodd" d="M'+x+' 690V'+y+(i%4===3?'l'+w[i]/2+'-26 '+w[i]/2+' 26':i%4===1?'h'+w[i]/2+'v-24h2v24H'+(x+w[i]):'h'+w[i])+'V690z';for(var r=0;r<Math.floor(b/16)-1;r++){for(var c=0;c<Math.floor((w[i]-6)/8);c++){if((r*7+c*3+i*5)%4){s+='M'+(x+5+c*8)+' '+(y+10+r*16)+'h4v7h-4z'}}}s+='" opacity="'+(i%2?1:.7)+'"/>';x+=w[i]-2});
  s+='<circle cx="306" cy="84" r="25"/>';for(var i=0;i<34;i++){s+='<circle cx="'+(i*97)%370+'" cy="'+(12+(i*53)%150)+'" r="'+(1+i%3*.5)+'"/>'}return s+'</g>'}};
var e=document.createElement('style');e.id='arts';e.textContent=Object.keys(o).map(function(k){return'body[data-sart='+k+']{--art:url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="370" height="690" viewBox="0 0 370 690">'+o[k]()+'</svg>').replaceAll("'",'%27')+'")}'}).join('\n');document.head.appendChild(e)})();
}
