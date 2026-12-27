/* The card that hangs from the ? in the header: the blackjack chart with your weak spots, or the roulette payouts and the bet plan. */
import { bestAct, Engine, info, isPair, rv } from '@casino/rules';
import { $, app, csAt, csDraw, gbp, NAME, parts, RBETS, Screen, SET, upName } from '@casino/state';
import { NAV } from './nav.ts';

export const card=new Screen();
var CHART: any[]=[],CARD: any={tell:{t:''}};
/* the chart's rows, and what the rest of the card shows. A square is `me` when it is the hand on the table, and `sel` when it is the one explained */
export function chartNow(){return CHART}
export function cardNow(){return CARD}

/* the hand on the table, whoever's turn it is */
function csHand(){if(NAV.v==='play'){var y=parts.blackjack.G.seats.find(function(x){return x.you}),h=parts.blackjack.G.cur&&y&&y.hands.includes(parts.blackjack.G.cur.h)?parts.blackjack.G.cur.h:y&&y.hands[0];
    if(['bet','done','broke'].includes(parts.blackjack.G.phase)||!h||y.sit||h.cards.length<2||!parts.blackjack.G.dealer.length||info(h.cards).t>20){return null}
    if(parts.blackjack.G.phase==='act'){return{c:h.cards,u:parts.blackjack.G.cur.up,b:parts.blackjack.G.best,o:parts.blackjack.G.opts}}
    var u=rv(parts.blackjack.G.dealer[0].r),two=h.cards.length===2,o=parts.blackjack.legal(h.cards,u,{dbl:two&&(!h.split||app.RULES.das),split:isPair(h.cards)&&y.hands.length<4&&!h.aces});return{c:h.cards,u:u,b:bestAct(o),o:o}}
  if(NAV.v==='prac'&&app.DR&&!parts.practice.PTW&&(parts.practice.special()||parts.practice.SETS.bj)){if(parts.practice.PQ.amt===null){parts.practice.PQ.lk=true}return{c:app.DR.p,u:rv(app.DR.d.r),b:app.DR.best}}return null}
function csMark(h){var v=h.c.map(function(c){return rv(c.r)}),t=v.reduce(function(a,b){return a+b},0),ace=v.includes(1)&&t+10<=21;
  if(v.length===2&&v[0]===v[1]){app.CHSEC='P'}else{app.CHSEC=ace?'S':'H'}
  return app.CHSEC==='P'?(v[0]===1?'A,A':v[0]+','+v[0]):ace?'A,'+(t-1):t<=8?'5-8':t>=17?'17+':String(t)}
var CSTXT={H:['Hard hands','No Ace, or an Ace that has to count as 1.'],S:['Soft hands','An Ace counting as 11. One more card can’t bust you.'],P:['Pairs','Two cards of the same value.']};
/* the space above the chart explains one square: the one you tapped, or your hand if there is one */
function csTell(t,b,c,u,o){var d=SET.detail||'why',x=d!=='maths'?'':Object.keys(o).filter(function(a){return a!==b}).map(function(a){return NAME[a]+' '+gbp((o[b]-o[a])*10)}).join(', ');
  return{t:t+' vs '+upName(u),tag:NAME[b],look:b,html:parts.blackjack.why(c,u,b)+(x?'<br><b>Cost per £10:</b> '+x+'.':'')}}
/* the chart itself: worked out again only when the rules, your answers or what is picked in it changed */
export function drawChart(){
  if(!app.chartDirty)return;app.chartDirty=false;
  function row(name,c,key){return{name:name,cells:UPS.map(function(u){
    var E=Engine(u,app.RULES,app.RULES.peek,c),o=E.options(c),b=bestAct(o),t=b;
    if(b==='D'){var vs=c[0]+c[1],a=c[0]===1||c[1]===1;t=E.stand(a&&vs+10<=21?vs+10:vs)>E.hit(vs,a)?'Ds':'D'}
    var sr=parts.practice.SR[key+'|'+u],miss=sr&&sr.m>0&&sr.b<2;
    return{v:name+'|'+u+'|'+c.join(','),t:t==='P'?'Sp':t,missed:miss?sr.m:undefined,
      look:'a'+t+(miss?' miss':'')+(parts.practice.mastered(key+'|'+u)?' ms':' um')+(app.CHCOL&&app.CHCOL!==u?' dim':'')+(app.CHCOL===u?' hc':'')}})}}
  var R: any[]=[],x;
  if(app.CHSEC==='H'){R.push(row('5-8',[2,6],'H8'));[[2,7],[3,7],[2,9],[10,2],[10,3],[10,4],[10,5],[10,6]].forEach(function(c){R.push(row(String(c[0]+c[1]),c,'H'+(c[0]+c[1])))});R.push(row('17+',[10,7],'H17'))}
  else if(app.CHSEC==='S'){for(x=2;x<=9;x++)R.push(row('A,'+x,[1,x],'S'+(11+x)))}
  else{for(x=2;x<=10;x++)R.push(row(x+','+x,[x,x],'P'+x));R.push(row('A,A',[1,1],'P1'))}
  /* one line round each patch of weak spots */
  function weak(r,c){return R[r]&&R[r].cells[c]&&R[r].cells[c].missed}
  R.forEach(function(q,r){q.cells.forEach(function(d,c){if(weak(r,c)){d.look+=' gm'+(weak(r-1,c)?'':' et')+(weak(r+1,c)?'':' eb')+(weak(r,c-1)?'':' el')+(weak(r,c+1)?'':' er')}})});
  CHART=R;card.redraw();
}
export const UPS=[2,3,4,5,6,7,8,9,10,1];
export function csRender(open?){
  var bj=NAV.g==='bj',tell: any=null,me='';
  if(open){app.CSEL=null}
  if(bj){var H=csHand();if(open){app.CHCOL=0;if(H){csMark(H)}}app.chartDirty=true;
    if(H){var hu=H.u===11?1:H.u,hv=H.c.map(function(c){return rv(c.r)});me=csMark2(H)+'|'+hu+'|';tell=csTell('Your '+parts.blackjack.tl(H.c).toLowerCase().replace('aces','Aces'),H.b,H.c,hu,H.o||Engine(hu,app.RULES,app.RULES.peek,hv).options(hv))}
    if(app.CSEL){var p=app.CSEL.split('|'),u=+p[1],c=p[2].split(',').map(Number),o=Engine(u,app.RULES,app.RULES.peek,c).options(c);tell=csTell((app.CHSEC==='H'?'Hard ':'')+p[0],bestAct(o),c.map(function(x,i){return{r:x===1?'A':String(x),s:'♠♥'[i]}}),u,o)}
    tell=tell||{t:CSTXT[app.CHSEC][0],html:CSTXT[app.CHSEC][1]+' Tap a square to see why.'}}
  else{if(NAV.v==='prac'&&parts.practice.Q&&parts.practice.PQ.amt===null&&(parts.practice.special()||parts.practice.SETS.rl)){parts.practice.PQ.lk=true}if(open){app.RCSEC='pay'}
    tell=csBet(RBETS.find(function(x){return x[0]===app.CSEL}))||{t:'Roulette card',html:(app.RCSEC==='pay'?'Tap a bet to see what £10 wins. ':'')+(SET.partage?'Zero gives half back on 1 to 1 bets.':'Zero loses every 1 to 1 bet.')};
    if(app.RCSEC==='plan'&&$('rplan').hidden){parts.roulette.renderPlan()}}
  CARD={bj:bj,tell:tell,detail:SET.detail||'why',me:me,sel:app.CSEL};
  if(bj){drawChart()}else{card.redraw()}
  csModes()}
function csBet(b){if(!b||app.RCSEC!=='pay'){return null}var em=b[3]===1,d=SET.detail||'why';
  return{t:b[1],tag:b[3]+' to 1',look:'P',html:'£10 wins £'+b[3]*10+', and your £10 comes back too.'+(d==='short'?'':' It covers '+b[2]+' of the 37 numbers. '+(em&&SET.partage?'If zero lands, you get £5 back.':em?'Zero loses it.':b[2]<5?'You can include zero in it.':'Zero loses it.'))+(d==='maths'?'<br>It wins '+(b[2]/37*100).toFixed(1)+'% of the time and costs about '+(em&&SET.partage?'14p':'27p')+' per £10 on average.':'')}}
function csMark2(h){var k=app.CHSEC,l=csMark(h),s=app.CHSEC;app.CHSEC=k;return s===k?l:'none'}
function csModes(){document.querySelectorAll('#csmode .cs').forEach(function(c){csDraw(c,csAt(c))})}
