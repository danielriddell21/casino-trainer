/* Random events, the daily wheel, celebrations and casino tricks. */
/* milestones */
var MSP={3:20,7:50,14:0,30:200};
function msType(s){return s===3?'scratch':s===7?'chip':s===14?'wheel':s===30?'env':['scratch','chip','wheel','env'][(s/30)%4]}
var MSS=0;function milestone(s){if(DAY.ms[s]){return}MSS=s;MSLAB='Streak bonus';msShow(msType(s),MSP[s]!==undefined?MSP[s]:100,'<div class="xh">🔥 '+s+'-day streak!</div>',s)}
var MSLAB='Streak bonus';
/* random events (none in Coach mode), saved in ct_ev. e: house budget for Play prizes, w: wins in a row in Play, r: right answers in a row in Practice, b: wins or right answers at the top chance without an event, each a 5% better chance of a bigger prize (all three reset on leaving the tab), last: last event (never twice in a row), cn and ca: hands played in Coach since the last ask to switch, and asks so far */
var EVP={e:0,w:0,r:0,b:0,last:'',cn:0,ca:0},EVV='',EVWI=[.01,.03,.06,.12,.24];
var EVT={rain:[[1,65],[2,22],[5,10],[10,3]],chip:[[.5,22],[1,42],[2,20],[5,11],[10,4],[25,1]],scratch:[[.25,15],[.5,20],[1,35],[2,16],[5,9],[10,3],[25,1.3],[50,.5],[100,.2]],wheel:[[.25,14],[.5,18],[1,34],[2,18],[5,10],[10,4],[25,1.5],[50,.5]],slot:[[.25,12],[.5,15],[1,35],[2,25],[5,9.5],[10,3],[25,.5]]};
var EVMIN={rain:1,chip:.5,scratch:.25,wheel:1,slot:1},EVCAP={rain:5,chip:10,scratch:50,wheel:25,slot:10},EVRN={1:[.25,4],2:[.25,8],5:[.5,10],10:[1,10]};
function evSave(){ls('ct_ev',EVP)}
function evOff(){return SET.level==='coach'||WARM||DAY.wu<today()||RAIN}
function evZero(){Object.assign(EVP,{w:0,r:0,b:0});evSave()}
function evTab(){if(EVV&&EVV!==NAV.v){evZero()}EVV=NAV.v}
function evStep(n){return EVWI[Math.min(EVWI.length,Math.max(1,n))-1]}
function evMiss(n){if(n>=EVWI.length){EVP.b++}}
function evKind(L){var o=L.filter(function(k){return k!==EVP.last});return o[rnd(o.length)]}
function evDraw(t,b,max){var T=EVT[t],x=Math.random()*100,k=0;while(k<T.length-1&&x>=T[k][1]){x-=T[k][1];k++}if(k<T.length-1&&Math.random()<.05*b){k++}while(k>0&&T[k][0]>max){k--}return T[k][0]}
function evEdge(){if(NAV.g!=='rl'){return EDGE}return SET.partage?.0135:.027}
function evHead(){return EVP.w>=3?'On a roll! A little extra':'One from the house'}
/* Practice prizes stop at half the event's Play maximum (EVCAP) */
function evPrac(t,b){return Math.min(EVCAP[t],evDraw(t,b,100))}
/* the wheel and slot only show prizes this event can pay */
function evTops(t,max,pr){return EVT[t].map(function(x){return pr?Math.min(EVCAP[t],x[0]):x[0]}).filter(function(v){return v<=max})}
function evSeg(max,pr){var a=evTops('wheel',max,pr),o=[];for(var i=0;i<8;i++){o.push(a[a.length<8?i%a.length:i*3%8])}return o}
function evShow(t,amt,hd,max,pr){if(t==='rain'){coinRain(EVRN[amt][0],EVRN[amt][1]);return}if(t==='slot'){slotShow(amt,evTops('slot',max,pr).pop(),pr);return}
  xq(function(){MSLAB='Bonus';if(t==='wheel'){MWS=evSeg(max,pr);MWK=MWS.indexOf(amt)}msShow(t,amt,'<div class="xh">'+hd+'</div>')})}
function evPlay(net,st){setTimeout(badgeCheck,1200);var P=EVP;if(SET.level==='coach'){coachAsk();evZero();return}if(net<0){P.w=0;P.b=0}P.e+=.75*st*Math.max(.003,evEdge());if(net>0){P.w++;if(!evPick()){evMiss(P.w)}}evSave()}
function lvlSet(v){SET.level=v;saveSet();syncUI();if(G.phase!=='confirm'&&G.phase!=='pause'){if(v!=='coach'&&G.coach&&G.coach.hd==='Hint')G.coach=null;render()}if(!RSPIN)rCoach()}
/* after 25 hands or spins in Coach, then every 100, three times at most: events only happen with the coach off */
function coachAsk(){var P=EVP;P.cn++;if(P.ca>2||P.cn<(P.ca?100:25)||WARM||DAY.wu<today()||!$('xmod').hidden){return}P.cn=0;P.ca++;
  setTimeout(function(){xauto('<div class="xh">You know the moves</div><p>Play without the coach and I\'ll slip you a bonus now and then.</p><div class="row2"><button class="btn" data-k="xclose">Stay in Coach</button><button class="btn pri" data-k="coachoff">Switch to Score</button></div>')},1500)}
function evPick(){var P=EVP,max=P.e;if(evOff()||!$('xmod').hidden||max<.25||Math.random()>=evStep(P.w)){return false}
  var t=evKind(Object.keys(EVT).filter(function(k){return EVMIN[k]<=max}));if(!t){return false}var amt=evDraw(t,P.b,max),hd=evHead();P.e-=amt;P.last=t;P.b=0;setTimeout(function(){evShow(t,amt,hd,max)},1500);return true}
var MWB=[50,75,100,60,150,80,120,90],MWS=MWB,MWK=0;
function msShow(t,amt,head,s){haptic('big');celebrate();
  if(t==='scratch'){xmod(head+'<p>Scratch all three panels.</p><div class="scr" id="scr"><div class="sv">'+[0,1,2].map(function(){return'<span>'+dwLbl(amt)+'</span>'}).join('')+'</div><canvas id="scc"></canvas></div><button class="btn" id="msok" data-k="scrgo" data-v="'+amt+'" data-l="Collect '+dwLbl(amt)+'" style="width:100%;margin-top:12px">Scratch, or tap to reveal</button>');setTimeout(scratchInit,50)}
  else if(t==='chip'){xmod(head+'<p>A gold chip from the house.</p><div class="gfelt"><button class="gchip" data-k="gflip" data-v="'+amt+'" aria-label="Gold chip, tap to turn it over"><span class="gfm">'+fmFace('happy',58)+'</span></button></div><p class="note" id="gnote" style="text-align:center;margin:8px 0 0">Tap the chip to turn it over</p>')}
  else if(t==='wheel'){if(s){MWS=MWB;MWK=rnd(8)}var seg=MWS;xmod(head+'<p>Spin the bonus wheel. Every slice wins.</p><div class="mwh"><div class="mptr">▼</div><svg viewBox="-100 -100 200 200" id="mwsv">'+seg.map(function(v,i){var a0=(i*45-90-22.5)*Math.PI/180,a1=((i+1)*45-90-22.5)*Math.PI/180,mid=(i*45-90)*Math.PI/180;return'<path d="M0 0 L'+(95*Math.cos(a0)).toFixed(1)+' '+(95*Math.sin(a0)).toFixed(1)+' A95 95 0 0 1 '+(95*Math.cos(a1)).toFixed(1)+' '+(95*Math.sin(a1)).toFixed(1)+'Z" fill="'+(i%2?'#b3262c':'#1b1b1b')+'" stroke="#e0bf63" stroke-width="1.5"/><text x="'+(66*Math.cos(mid)).toFixed(1)+'" y="'+(66*Math.sin(mid)).toFixed(1)+'" fill="#fff" font-size="13" font-weight="800" text-anchor="middle" dominant-baseline="middle" transform="rotate('+(i*45)+' '+(66*Math.cos(mid)).toFixed(1)+' '+(66*Math.sin(mid)).toFixed(1)+')">'+dwLbl(v)+'</text>'}).join('')+'<circle r="14" fill="#e0bf63"/></svg></div><button class="btn pri" data-k="mwspin" style="width:100%;margin-top:12px">Spin</button>')}
  else{xmod(head+'<div class="env" data-k="envopen"><div class="eflap"></div><div class="ebody"></div><div class="enote"><small>'+fm('happy',30)+' From the floor manager</small><b>'+s+' days in a row.</b><span>Here\'s '+dwLbl(amt)+' on the house.</span></div><div class="eseal">G</div></div><p class="note" style="text-align:center;margin:10px 0 0" id="envtip">Tap the envelope</p><button class="btn pri" id="msok" data-k="mscol" data-v="'+amt+'" style="width:100%;margin-top:10px" hidden>Collect '+dwLbl(amt)+'</button>')}
}
function scratchOpen(){var c=$('scc'),b=$('msok');c.style.transition='opacity .4s';c.style.opacity=0;if(b.dataset.k==='scrgo'){b.dataset.k='mscol';b.classList.add('pri');b.textContent=b.dataset.l;haptic('win')}}
function scratchInit(){var w=$('scr'),c=$('scc');if(!w||!c)return;var r=w.getBoundingClientRect(),dpr=devicePixelRatio||1;c.width=r.width*dpr;c.height=r.height*dpr;var x=c.getContext('2d');x.scale(dpr,dpr);
  var g=x.createLinearGradient(0,0,r.width,r.height);g.addColorStop(0,'#bfc5cc');g.addColorStop(.5,'#eef1f4');g.addColorStop(1,'#9aa2ab');x.fillStyle=g;x.fillRect(0,0,r.width,r.height);
  x.fillStyle='rgba(0,0,0,.35)';x.font='700 13px system-ui';x.textAlign='center';for(var i=0;i<3;i++)x.fillText('SCRATCH',r.width*(i*2+1)/6,r.height/2+4);
  x.globalCompositeOperation='destination-out';x.fillStyle='#000';var down=false,last=0;
  function at(e){var b=c.getBoundingClientRect();x.beginPath();x.arc(e.clientX-b.left,e.clientY-b.top,18,0,7);x.fill();var n=performance.now();if(n-last>60){last=n;haptic('tick');check()}}
  function check(){var d=x.getImageData(0,0,c.width,c.height).data,cl=0,tot=0;for(var i=3;i<d.length;i+=64){tot++;if(d[i]<40)cl++}if(cl/tot>.55){scratchOpen()}}
  c.addEventListener('pointerdown',function(e){down=true;c.setPointerCapture(e.pointerId);at(e)});c.addEventListener('pointermove',function(e){if(down)at(e)});c.addEventListener('pointerup',function(){down=false;check()})}
/* a spinning wheel or slot (els) that settles after ms, then done(). Tapping it or its button skips: it eases to its place in a quarter second. Taps in the first 400ms don't count, so a double tap on Spin can't skip */
var FXSK=null,FXT=0;
function fxRun(els,btn,ms,done){var run={go:false},t0=Date.now(),t=setTimeout(fin,ms);function fin(){FXSK=null;done()}
  if(btn&&ms>400){btn.disabled=false;btn.dataset.k='fxskip';btn.textContent='Tap to skip'}
  FXSK=function(){if(run.go||Date.now()-t0<400){return}run.go=true;clearTimeout(t);FXT=Date.now()+270;
    els.forEach(function(el){var to=el.style.transform,at=getComputedStyle(el).transform;el.style.transition='none';el.style.transform=at;el.getBoundingClientRect();el.style.transition='transform .25s ease-out';el.style.transform=to});setTimeout(fin,270)};
  return run}
/* right after a skip the result buttons ignore taps, so a second tap can't collect or pay by accident */
function fxHold(){return Date.now()-FXT<400}
function wheelSpin(btn){var seg=MWS,k=MWK,sv=$('mwsv');btn.disabled=true;var rot=360*5+(360-k*45),dur=wspd(3.2);sv.style.transition=dur?'transform '+dur+'s cubic-bezier(.15,.7,.1,1)':'none';sv.style.transform='rotate('+rot+'deg)';
  fxRun([sv],btn,dur*1000+100,function(){haptic('big');btn.outerHTML='<button class="btn pri" data-k="mscol" data-v="'+seg[k]+'" style="width:100%;margin-top:12px">Collect '+dwLbl(seg[k])+'</button>'})}
function wspd(s){if(SET.anim==='off'){return 0}return SET.anim==='fast'?s/2:s}
/* ---------- celebrations ---------- */
function celXtra(t,p,i){var sp=p.style;if(t==='flames'){sp.left=(35+Math.random()*30)+'vw';sp.top='72vh';sp.setProperty('--dx',((Math.random()-.5)*70)+'px');sp.setProperty('--dy',(-140-Math.random()*220)+'px');sp.background=['#ff7a1a','#ffb02e','#ff3d2e','#ffd76a'][i%4];sp.color=sp.background}
  else if(t==='snow'){var z=Math.random(),w=6+z*16;sp.left=(Math.random()*104-2)+'vw';sp.top='-5vh';sp.width=sp.height=w+'px';sp.setProperty('--dx',((Math.random()-.5)*150)+'px');sp.setProperty('--dy',(innerHeight*(.55+z*.55))+'px');sp.setProperty('--r',((Math.random()-.5)*420)+'deg');sp.animationDuration=(3.1-z*1.1)+'s';sp.animationDelay=(Math.random()*.25)+'s';if(z<.45){p.classList.add('dot')}}
  else if(t==='goldrain'){sp.left=(Math.random()*100)+'vw';sp.top='-2vh';sp.setProperty('--dx',((Math.random()-.5)*30)+'px');sp.setProperty('--dy',(320+Math.random()*380)+'px');sp.background=['#ffd76a','#e0bf63','#fff1b8'][i%3]}}
function celebrate(force){var t=SHOP.eq.cel;if(t==='none'||SET.anim==='off'||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){return}var n=t==='fireworks'?3:1,host=document.body;sfx(t==='flames'||t==='goldrain'||t==='snow'?'sparks':t);if(t==='snow'&&typeof xGust==='function'){xGust()}
  for(var b=0;b<n;b++)(function(b){setTimeout(function(){var cx=t==='fireworks'?(20+Math.random()*60):50,cy=t==='fireworks'?(20+Math.random()*30):35;
    for(var i=0;i<(t==='confetti'?40:t==='snow'?54:28);i++){var p=document.createElement('i');p.className='cfx '+t;var a=Math.random()*Math.PI*2,d=80+Math.random()*140;p.style.left=cx+'vw';p.style.top=cy+'vh';
      p.style.setProperty('--dx',(Math.cos(a)*d)+'px');p.style.setProperty('--dy',(Math.sin(a)*d+(t==='confetti'?160:40))+'px');p.style.setProperty('--r',(Math.random()*720)+'deg');
      if(t==='confetti')p.style.background=['#ff5d8f','#ffd76a','#7af','#86e0ac','#c58aff'][i%5];if(t==='fireworks')p.style.background=['#ffd76a','#7af','#ff7a7a','#86e0ac'][b%4];
      celXtra(t,p,i);
      host.appendChild(p);setTimeout(function(q){return function(){q.remove()}}(p),t==='snow'?3400:1500)}},b*350)})(b)}
/* ---------- daily wheel ---------- */
var DWP=[[.25,30],[50,.5],[.5,20],[10,5],[1,18],[25,1.5],[2,15],[5,10]];
function dwLbl(v){return v<1?Math.round(v*100)+'p':'£'+v}
var DWQ=false;function dailyWheel(){if(DWQ||DAY.dw===today()){return}DWQ=true;var seg=DWP.map(function(x){return x[0]});
  xauto('<div class="xh">🎡 Daily spin</div><p>5 right answers today earns a free spin.</p><div class="mwh"><div class="mptr">▼</div><svg viewBox="-100 -100 200 200" id="mwsv">'+seg.map(function(v,i){var a0=(i*45-90-22.5)*Math.PI/180,a1=((i+1)*45-90-22.5)*Math.PI/180,mid=(i*45-90)*Math.PI/180,tx=(66*Math.cos(mid)).toFixed(1),ty=(66*Math.sin(mid)).toFixed(1);return'<path d="M0 0 L'+(95*Math.cos(a0)).toFixed(1)+' '+(95*Math.sin(a0)).toFixed(1)+' A95 95 0 0 1 '+(95*Math.cos(a1)).toFixed(1)+' '+(95*Math.sin(a1)).toFixed(1)+'Z" fill="'+dwFill(v,i)+'" stroke="#e0bf63" stroke-width="1.5"/><text x="'+tx+'" y="'+ty+'" fill="#fff" font-size="13" font-weight="800" text-anchor="middle" dominant-baseline="middle" transform="rotate('+(i*45)+' '+tx+' '+ty+')">'+dwLbl(v)+'</text>'}).join('')+'<circle r="14" fill="#e0bf63"/></svg></div><div class="row2" style="margin-top:12px"><button class="btn" data-k="dwskip">Skip</button><button class="btn pri" data-k="dwspin">Spin</button></div>')}
var DWROT=0;function dwSpin(btn){var r=Math.random()*100,acc=0,k=0;for(var i=0;i<DWP.length;i++){acc+=DWP[i][1];if(r<acc){k=i;break}}var v=DWP[k][0],sv=$('mwsv');btn.disabled=true;var skb=document.querySelector('#xmod [data-k=dwskip]');if(skb){skb.disabled=true}
  var off=0;if(v<5&&Math.random()<.4){var nb=[(k+1)%8,(k+7)%8],big=nb.filter(function(j){return DWP[j][0]>=10})[0];if(big!==undefined)off=(big===(k+1)%8?-1:1)*19}
  var base=DWROT-DWROT%360+360*5+(360-k*45)%360;DWROT=base;var dur=wspd(3);sv.style.transition=dur?'transform '+dur+'s cubic-bezier(.15,.7,.1,1)':'none';sv.style.transform='rotate('+(base+off)+'deg)';
  fxRun([sv],btn,dur*1000+100,function(){haptic(v>=10?'big':'good');if(v>=10){celebrate(true);}btn.parentNode.outerHTML='<div id="dwres"><p style="text-align:center;font-size:18px;margin:12px 0 6px"><b>'+dwLbl(v)+'</b>'+dwTag(v,off)+'</p><div class="row2"><button class="btn" data-k="dwre">Re-spin £5</button><button class="btn pri" data-k="dwcol" data-v="'+v+'">Collect</button></div></div>'})}
/* ---------- random events ---------- */
var GOLD=false,HOT=0;
function evCheck(ok){if(!ok||inG(STORM)||inG(UNIT)||inG(PLACE)||evOff()){return}if(Math.random()>=evStep(EVP.r)){if(!PQ.lk){evMiss(EVP.r)}evSave();return}var t=evKind(Object.keys(EVT).concat('gold','hot')),b=EVP.b;EVP.last=t;EVP.b=0;EVP.r=0;evSave();
  setTimeout(function(){if(t==='gold'){GOLD=true;evToast(fm('wow',22)+' Golden hand next: get it right for 5× coins');dayUI()}else if(t==='hot'){HOT=5;evToast('🔥 Hot streak: your next 5 right answers pay double');dayUI()}else evShow(t,evPrac(t,b),'One from the house',50,true)},700)}
function evToast(t,sad){var e=document.createElement('div');e.className='dtoast fmt';e.style.borderColor='var(--gold)';e.style.color='var(--gold)';e.innerHTML=fmToast(t);var long=e.textContent.length>44;if(long){e.style.animationDelay='0s,4.4s'}document.body.appendChild(e);dtStack(e);setTimeout(function(){e.remove()},long?5000:2800);haptic(sad?'bad':'good')}
function noMoney(){evToast('Not enough in the pot',true)}
function evMult(){var m=1;if(GOLD)m*=5;if(HOT>0)m*=2;return m}
var T0=Date.now(),SESSN=0,SALECHK=0;function warmed(){return SESSN>=15&&Date.now()-T0>=5*60000}
function evUse(ok){SESSN++;if(!ok||SET.level==='coach'){EVP.r=0;EVP.b=0}else if(!PQ.lk){EVP.r++}evSave();if(!SALECHK&&warmed()&&!PSUB){SALECHK=1;setTimeout(saleMaybe,1500)}if(GOLD){GOLD=false;var tb=document.querySelector('.panel:not([hidden]) .dtbl');if(tb){tb.classList.remove('golden')}}if(ok&&HOT>0){HOT--}dayUI()}
/* floor manager's slot machine: the prize is drawn first, the reels are set to show it; 40% of pairs stage a near miss on 7s */
var SLM=null,SLT={.25:'mix',.5:'mix',1:'pair',2:'pair',5:'three',10:'three'};
function slSym(k){var w=fmEq();if(k==='7')return'<b class="s7">7</b>';if(k.charAt(0)==='f'){var m=k.split(':');return fmFace(m[1],38,m[2]||w)}return'<b class="'+('♥♦'.includes(k)?'sr':'sb')+'">'+k+'</b>'}
function slBase(){var w=fmEq(),o=['j','g','b','h'].filter(function(x){return x!==w})[0];return['7','♠','♥','♦','♣','f:happy:'+w,'f:wow:'+o]}
function slOut(v){var p=[v===SLM.top&&v>=5?'777':SLT[v],v],B=slBase(),nb=B.slice(1),a=nb[rnd(nb.length)],line,near=false;
  if(p[0]==='777'){line=['7','7','7']}else if(p[0]==='three'){line=[a,a,a]}else if(p[0]==='pair'){near=Math.random()<.4;if(near){line=['7','7','f:wink:'+fmEq()]}else{var b=nb.filter(function(x){return x!==a})[rnd(nb.length-1)];line=[a,a,b];line.splice(rnd(3),0,line.pop())}}
  else{line=[];var pool=B.slice();for(var i=0;i<3;i++){line.push(pool.splice(rnd(pool.length),1)[0])}}
  return{t:p[0],v:p[1],line:line,near:near}}
function slStrip(fin,n,near){var B=slBase(),c=[];for(var i=0;i<n;i++){c.push(B[rnd(B.length)])}c[0]=B[1+rnd(4)];c[1]=fin;c[2]=near?'7':B[1+rnd(4)];return c}
/* v: the prize drawn for the free pull, top: the best it could pay, re: offer the paid re-pull (Practice only) */
function slotShow(v,top,re){xq(function(){SLM={v:v,top:top,re:re};MSLAB='Slot';xmod('<div class="fmsay" id="slsay">'+fm('happy',76)+'<div class="fmb"><div class="xh">One on the house</div><p style="margin:0">Fancy a free pull?</p></div></div>'+slBox()+'<div id="slres" style="padding-top:16px"><button class="btn pri" data-k="slpull" style="width:100%">Pull</button></div>')})}
function slBox(){var B=slBase();return'<div class="slm"><div class="slt">★ LUCKY 7s ★</div><div class="slw" id="slw">'+[0,1,2].map(function(i){return'<div class="slr"><div class="sls">'+[B[1+i],B[(i+5)%7],B[2+i]].map(function(k){return'<i>'+slSym(k)+'</i>'}).join('')+'</div></div>'}).join('')+'</div><button class="slv" data-k="slpull" aria-label="Pull the lever"></button></div>'}
function slPull(){if(!SLM||SLM.on)return;SLM.on=1;var o=slOut(SLM.v),lv=document.querySelector('#xmod .slv'),rs=$('slres');SLM.o=o;if(rs){rs.lastChild.outerHTML='<button class="btn pri" style="width:100%" disabled>Good luck…</button>'}var run;if(lv){lv.classList.add('dn');setTimeout(function(){lv.classList.remove('dn')},300)}haptic('tap');sfx('chip');
  var reels=document.querySelectorAll('#slw .slr'),last=0,h=reels[0].firstChild.firstChild.offsetHeight||46;reels.forEach(function(r,i){var slow=o.near&&i===2,n=18+i*6+(slow?8:0),c=slStrip(o.line[i],n,slow),st=r.firstChild,d=wspd(slow?3.6:1.1+i*.45);
    st.innerHTML=c.map(function(k){return'<i>'+slSym(k)+'</i>'}).join('');st.style.transition='none';st.style.transform='translateY('+(-(n-3)*h)+'px)';st.getBoundingClientRect();
    st.style.transition=d?'transform '+d+'s '+(slow?'cubic-bezier(.1,.6,.05,1)':'cubic-bezier(.2,.75,.25,1.02)'):'none';st.style.transform='translateY(0)';last=Math.max(last,d);setTimeout(function(){if(!run.go){haptic('tick');sfx('tap')}},d*1000)});
  run=fxRun([].map.call(reels,function(r){return r.firstChild}),rs&&rs.lastChild,last*1000+150,slDone)}
function slDone(){var o=SLM.o,v=o.v,w=$('slw'),say=$('slsay'),big=o.t==='777'||o.t==='three';if(!w)return;
  if(o.t!=='mix'){w.classList.add('won');w.querySelectorAll('.slr').forEach(function(r,i){if(o.t!=='pair'||o.line[i]===o.line.filter(function(x,j,a){return a.indexOf(x)!==j})[0])r.classList.add('wf')})}
  var hd=o.near?['wink','So close…','Two sevens. The third one just rolled by.']:o.t==='777'?['wow','Jackpot!','Three sevens. Don\'t get used to it.']:o.t==='three'?['wow','Three of a kind!','Not bad at all.']:o.t==='pair'?['happy','A pair','Small win.']:['wink','No line','Have a little something anyway.'];
  if(say){say.outerHTML='<div class="fmsay" id="slsay">'+fm(hd[0],76)+'<div class="fmb"><div class="xh">'+hd[1]+'</div><p style="margin:0">'+hd[2]+'</p></div></div>'}
  haptic(big?'big':'good');if(big){celebrate(true)}
  $('slres').innerHTML='<div'+(SLM.re?' class="row2" style="margin:0"><button class="btn" data-k="slre">Pull again £5</button>':'>')+'<button class="btn pri" data-k="mscol" style="width:100%" data-v="'+v+'">Collect '+dwLbl(v)+'</button></div>'}
function coinRain(cv,n){var all=n*cv;if(SET.anim==='off'||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){reward(all,'Coin rain');evToast(fm('wow',22)+' Coin rain! '+gbp(all)+' to your pot');return}var L=document.createElement('div');L.className='rainl';document.body.appendChild(L);var got=0;sfx('rain');
  evToast(fm('wow',22)+' Coin rain! Tap or swipe the coins');var fl=L.getBoundingClientRect().height+4;for(var i=0;i<n;i++){var c=document.createElement('button');c.className='rcoin';c.dataset.k='rain';c.style.left=(5+Math.random()*85)+'%';L.appendChild(c);rainGone(c,c.animate([{transform:'translateY(0) rotate(0deg)'},{transform:'translateY('+Math.round(fl-Math.random()*40)+'px) rotate(360deg)'}],{duration:1600+Math.random()*800,delay:Math.random()*2200,easing:'cubic-bezier(.45,0,.9,.6)',fill:'both'}))}
  RAIN={add:function(el){if(!el.isConnected)return;got++;el.remove();WALLET+=cv;saveW();haptic('coin');rainLeft(L)}};rainSweep(L);L.end=function(){L.end=function(){};L.classList.add('out');setTimeout(function(){L.remove();RAIN=null;if(got){evToast('🪙 You grabbed '+gbp(got*cv))}},400)};setTimeout(function(){L.end()},5200)}
/* a landed coin can be grabbed for half a second, then it's gone */
function rainGone(c,a){a.onfinish=function(){setTimeout(function(){var L=c.parentNode;c.remove();if(L){rainLeft(L)}},500)}}
function rainLeft(L){if(!L.querySelector('.rcoin')){L.end()}}
/* a finger anywhere on the rain layer grabs every coin within 30px of it, so a swipe sweeps them up */
function rainSweep(L){var on=false;function hit(e){if(!RAIN)return;L.querySelectorAll('.rcoin').forEach(function(c){var r=c.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);if(dx*dx+dy*dy<900){RAIN.add(c)}})}
  L.addEventListener('pointerdown',function(e){on=true;hit(e)});L.addEventListener('pointermove',function(e){if(on)hit(e)});L.addEventListener('pointerup',function(){on=false});L.addEventListener('pointercancel',function(){on=false})}
var RAIN=null;
/* ---------- dark patterns ---------- */
function repairCost(){return 50*Math.pow(2,DAY.rep||0)}
function streakLost(){var td=today();if(!DAY.streak||DAY.last>=td-1||DAY.lostSeen===td){return;}var lost=DAY.streak,canFix=DAY.last===td-2;DAY.lostSeen=td;if(!canFix){DAY.streak=0}saveDay();
  xauto('<div class="sadm">'+fm('sad',76)+'</div><div class="xh" style="text-align:center">The floor manager is disappointed</div><div class="crack">🔥<b>'+lost+'</b></div><p style="text-align:center">You threw away a <b>'+lost+'-day streak</b>. I thought we had something going.</p>'+
   (canFix?'<p class="note" style="text-align:center;margin:0 0 12px">You can still repair it today. Tomorrow it\'s gone for good.</p><div class="row2"><button class="btn" data-k="srgo">Let it go</button><button class="btn pri" data-k="srep">Repair for £'+repairCost()+'</button></div>':'<button class="btn" data-k="xclose" style="width:100%">Start again</button>'))}
function streakRepair(){var c=repairCost();if(WALLET<c){noMoney();return}WALLET-=c;saveW();DAY.last=today()-1;DAY.rep=(DAY.rep||0)+1;saveDay();xclose();dayUI();celebrate(true);evToast('🔥 '+DAY.streak+'-day streak repaired. Next repair costs £'+repairCost())}
/* flash sales */
function saleGet(){var s=ls('ct_sale');if(s&&s.until>Date.now())return s;return null}
function saleMaybe(force){if(saleGet()){return}if(!force&&Math.random()>.35){return}var cats=Object.keys(SHOPI),pool=[];cats.forEach(function(c){SHOPI[c].it.forEach(function(x){if(x[2]>0&&!SHOP.own[c+'.'+x[0]]&&uOpen(c,x[0]))pool.push([c,x[0],x[1],x[2]])})});if(!pool.length)return;
  var p=pool[rnd(pool.length)],pct=[30,40,50][rnd(3)];ls('ct_sale',{c:p[0],id:p[1],pct:pct,until:Date.now()+(1+rnd(3))*3600000});setTimeout(function(){evToast('🛍 Flash sale: '+p[2]+' '+pct+'% off. Ends soon!')},2500)}
function salePrice(c,id,base){var s=saleGet();return s&&s.c===c&&s.id===id?Math.round(base*(100-s.pct)/100):base}
function saleLeft(){var s=saleGet();if(!s)return'';var m=Math.max(0,Math.round((s.until-Date.now())/60000));return Math.floor(m/60)+'h '+('0'+m%60).slice(-2)+'m'}
/* expiring coins */
function coinExpire(){var now=Date.now(),n=PCOINS.length;var nts=PCOINS.some(function(c){return!c.ts});PCOINS=PCOINS.filter(function(c){c.ts=c.ts||now;return now-c.ts<7*864e5});if(nts&&PCOINS.length===n){ls('ct_coins',PCOINS)}if(PCOINS.length<n){ls('ct_coins',PCOINS);renderCoins();evToast('💨 '+(n-PCOINS.length)+' uncollected coin'+(n-PCOINS.length>1?'s':'')+' expired')}}
/* win-back */
var PSN=0,WBK=false;function psnAdd(n){PSN+=n}function hapNet(n,big){if(n>=big){return'big'}if(n>0){return'win'}return n<0?'lose':'tap'}
function winBack(){if(WBK||PSN>-30){return;}WBK=true;var dn=-PSN;setTimeout(function(){if(PSN>-30){WBK=false;return}xauto('<div class="xh">😬 Rough run</div><p>You\'re down £'+dn.toFixed(0)+' this session.</p><p class="note" style="margin:0 0 12px">Win it back: <b>2× practice coins for 10 minutes</b>, starting now.</p><div class="row2"><button class="btn" data-k="xclose">No thanks</button><button class="btn pri" data-k="wbgo">Win it back</button></div>')},1200)}
// ---------- Christmas, 1 December to 5 January. Snow, crackers and presents are in christmas.js, fetched only in season; what is won there is kept all year
function xmDate(d){return d.getMonth()===11||d.getMonth()===0&&d.getDate()<6}
/* shaking the phone clears the snow. iPhone forgets it gave permission every time the app closes, so there the switch is off at each start and only turning it on asks: never ask by itself. SHKOK: allowed this visit */
function shkAsk(){return!!window.DeviceMotionEvent&&typeof DeviceMotionEvent.requestPermission==='function'}
var SHKOK=false;
function shkOn(){return SET.xshk!=='off'&&(SHKOK||!shkAsk())}
$('s_xshk').onchange=function(){SET.xshk=$('s_xshk').value;saveSet();if(SET.xshk==='on'&&window.Xmas){Xmas.motion()}};
function xmOn(){return SET.xmas!=='off'&&xmDate(new Date())}
/* ---- earned through the season. ct_xrw: crack (crackers pulled), day (dates played this season, month*100+date), y (the year it began), got (won for good), ang and hum (the two badges) */
/* the Shop asks before this script has run, so both are read through functions */
var XRW;
function xR(){return XRW||(XRW=ls('ct_xrw')||{})}
/* the 5 days in January belong to the season that began the year before */
function xYear(){var d=new Date();return d.getFullYear()-(d.getMonth()<6?1:0)}
function xRule(k){return{crack:['Pull 3 crackers',3,'cb.wrap'],day:['Play 5 days at Christmas',5,'felt.ginger']}[k]}
function xSave(k,v){xR()[k]=v;ls('ct_xrw',XRW)}
function xNum(k){var v=xR()[k];return k==='day'?(xR().y===xYear()&&v?v.length:0):v||0}
function xWon(k){return(xR().got||[]).includes(k)}
function badgeNow(){BCT=0;badgeCheck();pcDraw()}
/* starts it, or stops it when the season ends or the setting is turned off */
function xmApply(){if(window.Xmas){Xmas.apply()}else if(xmOn()&&!$('xmjs')){var s=document.createElement('script');s.id='xmjs';s.src=fileAddress('js/christmas.js');s.onerror=function(){s.remove()};document.head.appendChild(s)}}
