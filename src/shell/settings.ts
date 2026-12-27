/* Settings, on the back of the player card, and moving progress to another phone. */
import { app } from '../shared/state.svelte.ts';
import { $, APPV, BUILD, C2S, SET, c2Look, haptic, houseEdge, ls, saveSet, hapSync } from '../shared/core.ts';
import { botN, render, renderPlay, seatCount, seatOpen } from '../blackjack/blackjack.ts';
import { SHOP } from '../shop/shop.ts';
import { NAMES } from '../../rules.js';
import { fm } from '../shared/floor-managers.ts';
import { seasonApply, seasonNow, seasonSave, seasonSaved, shakeOn } from '../shared/seasons.ts';
import { DAY, pushRow } from './daily.ts';
import { PSC, shTitle } from './nav.ts';
import { noA } from '../shared/swipes.ts';
import { pcDraw } from './player-card.ts';
import { SETS, bankCoins, drEval, drShow, pracUI, saveSets } from '../practice/practice.ts';
import { badgeNow, evToast } from './events.ts';
import { LS, buildLay, renderR } from '../roulette/roulette.ts';

/* ---- Settings: one list on the back of the player card. PBACK: the back is showing; SROW: the open row; SASK: copy, paste or reset while it asks ---- */
export var PBACK=false;
var SASK='';
var SSEC='table';
var SJUMP=0;
export var SFLIP=false;

var SSECS=[['table','Table'],['coach','Coach'],['feel','Feel'],['you','You']];
function setKeep(){document.querySelectorAll('.srw.mnu select').forEach(function(e){$('oldset').firstElementChild.appendChild(e)})}
export function setLab(b,s?){return'<div class="l"><b>'+b+'</b>'+(s?'<small>'+s+'</small>':'')+'</div>'}
function setPills(k,opts,cur){return'<div class="pls">'+opts.map(function(o){return'<button data-k="'+(k==='dgoal'?k:'sv')+'" data-v="'+(k==='dgoal'?'':k+'|')+o[0]+'"'+(String(cur)===o[0]?' class="on"':'')+'>'+o[1]+'</button>'}).join('')+'</div>'}
export function setLine(b,s,ctl,stk?){return'<div class="srw'+(stk?' stk':'')+'">'+setLab(b,s)+ctl+'</div>'}
export function setSw(on,b,s,k,v,dis?){return'<div class="srw'+(dis?' dis':'')+'">'+setLab(b,s)+'<button class="sw'+(on?' on':'')+'" role="switch" aria-checked="'+on+'" aria-label="'+b+'"'+(dis?' disabled':'')+' data-k="'+k+'" data-v="'+v+'"></button></div>'}
function setTog(id,b,anim?,s?){var dis=anim&&SET.anim==='off',yes=id==='r_das'?'1':'on',no=id==='r_das'?'0':'off',on=$(id).value===yes;return setSw(on&&!dis,b,dis?'Needs animations on':s,'sv',id+'|'+(on?no:yes),dis)}
function setMenu(id,b){var e=$(id),o=e.options[e.selectedIndex];return'<div class="srw mnu" data-sel="'+id+'">'+setLab(b)+'<span class="val">'+(o?o.text:'')+'</span></div>'}
function setGrp(k,n,rows){return'<div class="gh" data-sec="'+k+'">'+n+'</div><div class="grp">'+rows.join('')+'</div>'}
/* a row shows its value; tapping it opens the choices under it */
function setRow(k,b,val,inner){var on=app.SROW===k;return'<div><button class="srw" data-k="setrow" data-v="'+k+'" aria-expanded="'+on+'">'+setLab(b)+'<span class="val">'+val+'</span></button>'+(on?inner:'')+'</div>'}
function setPick(id,b,opts,sub,cur?){cur=cur===undefined?$(id).value:String(cur);var o=opts.find(function(x){return x[0]===cur});return setRow(id,b,o?o[1]:cur,'<div class="op">'+(sub?'<small>'+sub+'</small>':'')+setPills(id,opts,cur)+'</div>')}
function setRules(){return setLine('Decks','',setPills('r_dk',[['8','8'],['6','6']],$('r_dk').value))+setLine("Dealer's 2nd card",'No peek: dealer blackjack also takes doubles and splits',setPills('r_pk',[['0','After players'],['1','Peeks']],$('r_pk').value),true)+
  setLine('Soft 17','',setPills('r_17',[['0','Stands'],['1','Hits']],$('r_17').value))+setMenu('r_db','Double on')+setTog('r_das','Double after split',false,'Not on split aces')+setLine('Shuffling','',setPills('r_cs',[['1','Continuous'],['0','Shoe']],$('r_cs').value))+
  '<small class="setn">Split aces get one card each. Not for Free Bet Blackjack.</small>'}
/* only how many: who sits where, and how well they play, is picked at the blackjack table */
function setBots(){return setLine('How many','',setPills('s_nb',[['0','0'],['1','1'],['2','2'],['3','3'],['4','4']],botN()))+'<small class="setn">Tap a seat at the blackjack table to choose who plays.</small>'}
/* everyone at a table has their own £2 colour. P: the colours people would like, in order: the host, guests as they joined, then '' for each bot. The first to ask for a colour keeps it; the rest get one nobody has or asked for. near: a colour to leave until last; Match goes after it, as each set draws it differently */
export function c2Deal(P,near){var got=P.map(function(v,i){return v&&P.indexOf(v)===i?v:''}),L=C2S.slice(1).map(function(c){return c[0]}).sort(function(a,b){return Number(a===near)-Number(b===near)}).concat(C2S[0][0]).filter(function(v){return!got.includes(v)});return got.map(function(v){return v||L.shift()})}
/* you, then the four seats. The set's own £2 is gold on Noir, so there yellow is left until last; grey, the other lookalike (Platinum), is last anyway */
/* your own £2 now: at a shared table somebody ahead of you may have your colour */
export function c2Mine(){return frOn()&&app.Friends.c2||$('s_c2').value}
export function c2All(){return c2Deal([$('s_c2').value,'','','',''],SHOP.eq.chips==='noir'?C2S[1][0]:'')}
export function c2Dot(v){return'<i class="c2dot" style="'+c2Look(v)+'"></i>'}
function setChip(){return setLine('Your £2',SHOP.eq.chips&&SHOP.eq.chips!=='classic'&&$('s_c2').value===C2S[0][0]?'Matches your chip set':'','<div class="sws">'+C2S.map(function(c,i){return'<button data-k="sv" data-v="s_c2|'+c[0]+'" aria-label="'+(i?c[1]:'Match the chip set')+'" style="'+c2Look(c[0])+'"'+($('s_c2').value===c[0]?' class="on"':'')+'></button>'}).join('')+'</div>')}
/* the name and ID a shared table will know this phone by. The name comes from a list (NAMES in rules.js), so nothing needs moderating. ct_me stays on this phone: Move my progress and Start again leave it alone, or two phones would be one player */
export function me(){var m=ls('ct_me');if(!m||typeof m.id!=='string'||m.id.length!==32){m={id:Array.from(crypto.getRandomValues(new Uint8Array(16)),function(b){return b.toString(16).padStart(2,'0')}).join(''),name:''}}return m}
export function meName(n){var m=me();m.name=NAMES.includes(n)?n:'';ls('ct_me',m)}
function setName(){var n=(ls('ct_me')||{}).name||'';return setRow('name','Table name',n||'None','<div class="op"><small>What friends will see at a shared table</small><div class="pls nms">'+NAMES.map(function(x){return'<button data-k="mename" data-v="'+x+'"'+(x===n?' class="on"':'')+'>'+x+'</button>'}).join('')+'</div></div>')}
function setProg(){
  var mv=SASK==='paste'?'<div class="ask">'+setLab('Paste your code','It replaces everything on this phone')+'<textarea id="pxt" placeholder="CT1.…" aria-label="Your code"></textarea><p id="pxe" class="note" style="color:var(--red);margin:0 0 8px" hidden>That code doesn\'t look right. Copy it again.</p><div class="row2"><button class="btn" data-k="setask">Cancel</button><button class="btn" data-k="pxload">Load it</button></div></div>':
    SASK==='copy'?'<div class="ask">'+setLab('Your code','Copy all of it, then paste it on the other phone')+'<textarea id="pxt" readonly aria-label="Your code">'+pxCode()+'</textarea><div class="row2"><button class="btn" data-k="setask">Done</button></div></div>':
    setLine('Move my progress','','<button class="btn" data-k="pxout">Copy</button><button class="btn" data-k="setask" data-v="paste">Paste</button>');
  var rs=SASK==='reset'?'<div class="ask"><div class="fmsay">'+fm('sad',56)+'<div class="fmb"><p>Everything goes: stats, streak, badges, history and your shop items. You start again with £200. There\'s no undo.</p></div></div><div class="row2"><button class="btn" data-k="setask">Keep it all</button><button class="btn danger" data-k="resets">Reset</button></div></div>':
    setLine('Start again','Clears everything, back to £200','<button class="btn" data-k="setask" data-v="reset">Reset</button>');
  return[mv,rs]}
function setHTML(){
  var ride={ride:'Winning bets stay, lost ones are swept',clear:'Every bet comes off the table',auto:'Your whole bet goes back on'}[$('s_ride').value],on=[['off','Off']],mode='Also on your strategy card';
  return setGrp('table','Table',[setPick('s_ride','After a hand or spin',[['ride','Let it ride'],['clear','Clear'],['auto','Auto rebet']],ride),setRow('rules','Blackjack rules',(app.EDGE*100).toFixed(2)+'% edge',setRules()),setRow('bots','Other players',botN()||'None',setBots()),
      setPick('zr','When zero lands',[['1','Half back'],['0','Lose all']],'Roulette: red/black, odd/even and high/low'),setChip()])+
    setGrp('coach','Coach',[setPick('s_lvl','Play mode',[['coach','Coach'],['score','Score'],['clean','Clean']],mode),setPick('s_det','Hint detail',[['short','Short'],['why','Why'],['maths','Maths']],mode),
      setPick('s_exp','Explain other players',[['all','Every move'],['mistakes','Mistakes']].concat(on),'Pause to show what they did'),setPick('s_tiph','Tips hide after',[['10','10s'],['5','5s'],['2','2s'],['off','Never']],'Tap a tip, deal or spin to clear it sooner')])+
    setGrp('feel','Feel',[setPick('s_anim','Animations',[['on','On'],['fast','Fast']].concat(on),'Tap the table or wheel to skip'),setPick('s_snd','Sounds',[['on','On'],['fallback','If no haptics']].concat(on),'Cards, ball and winnings')].concat((ls('ct_career')||{}).on&&SET.snd!=='off'?[setTog('s_mus','Career music')]:[],[setTog('s_hap','Haptics'),setTog('s_swp','Swipe gestures'),setTog('s_xmas','Seasonal effects')],(seasonNow()||{}).shake&&window.DeviceMotionEvent?[setTog('s_xshk','Shake gestures')]:[]))+
    '<div class="grp exp">'+[setTog('s_xdrop','Tap to drop the ball',true),setTog('s_xrev',"Tap to turn the card",true),setTog('s_xcol','Tap to collect coins')].join('').replaceAll('</b>','</b><i class="pill">Experimental</i>')+'</div>'+
    setGrp('you','You',[setPick('dgoal','Daily goal',[['10','10'],['20','20'],['40','40']],'Right answers a day to keep your streak. The warm-up counts too.',DAY.goal),setName(),pushRow()].concat(setProg()))}
export function renderSet(){if(!PBACK){return}
  var b=$('profbody'),top=b.scrollTop;setKeep();
  $('cbtabs').innerHTML=SSECS.map(function(t){return'<button data-k="setjump" data-v="'+t[0]+'">'+t[1]+'</button>'}).join('');$('cbname').textContent=String(shTitle());$('cbver').textContent='Casino Trainer v'+APPV+' · build '+BUILD;
  b.innerHTML=setHTML();
  b.querySelectorAll('.srw.mnu').forEach(function(r){var e=$(r.dataset.sel);r.appendChild(e);e.addEventListener('change',function(){setTimeout(renderSet,0)},{once:true})});
  b.scrollTop=top;setMark(SSEC);setSpy()}
/* the printed names jump to a section, and follow the list as it scrolls */
function setSecs(){return Array.from($('profbody').querySelectorAll('.gh[data-sec]'))}
function setMark(v){SSEC=v;$('cbtabs').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.v===v);b.setAttribute('aria-current',b.dataset.v===v)})}
export function setSpy(){if(!PBACK||Date.now()<SJUMP){return}var b=$('profbody'),y=b.offsetTop+b.scrollTop,cur='table';setSecs().forEach(function(h){if(h.offsetTop-y<90){cur=h.dataset.sec}});
  setMark(b.scrollTop>4&&b.scrollTop+b.clientHeight>=b.scrollHeight-24?'you':cur)}
export function setJump(v){var b=$('profbody'),h=setSecs().find(function(x){return x.dataset.sec===v});SJUMP=Date.now()+600;setMark(v);haptic('tap');
  b.scrollTo({top:h.offsetTop-b.offsetTop-8,behavior:noA()?'auto':'smooth'})}
export function setAsk(v){SASK=v||'';SJUMP=Date.now()+600;SSEC='you';renderSet();var q=document.querySelector('.nset .ask');if(q){q.scrollIntoView({block:'nearest'})}}
/* which side of the card is showing */
export function setFace(back){PBACK=back;app.SROW='';SASK='';SSEC='table';SJUMP=0;setKeep();$('psheet').classList.toggle('back',back);$('psheet').setAttribute('aria-label',back?'Settings':'Player card');$('profbody').classList.toggle('nset',back);if(back){renderSet()}else{pcDraw()}$('profbody').scrollTop=0}
/* half a turn out, swap sides, half a turn in */
export function setFlip(back,d?){var s=$('psheet'),g=(d||(back?1:-1))*90,f=SET.anim==='fast'?.6:1,at=s.style.rotate||'y 0deg';if(SFLIP||PBACK===back){return}
  if(noA()||matchMedia('(prefers-reduced-motion:reduce)').matches){s.style.rotate='';setFace(back);return}
  SFLIP=true;s.style.transformOrigin='50% 50%';
  s.style.rotate='';s.animate([{rotate:at},{rotate:'y '+g+'deg'}],{duration:190*f,easing:'ease-in'}).onfinish=function(){if(PSC.y<1){setFace(back)}
    s.animate([{rotate:'y '+-g+'deg'},{rotate:'y 0deg'}],{duration:260*f,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=function(){s.style.transformOrigin='';SFLIP=false}}}
function pxCode(){var o={};try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('ct_')===0&&k!=='ct_me'&&k!=='ct_fr')o[k]=localStorage.getItem(k)})}catch(e){}return'CT1.'+btoa(unescape(encodeURIComponent(JSON.stringify(o))))}
export function pxOut(){var b=document.querySelector('.nset [data-k=pxout]'),no=function(){setAsk('copy');$('pxt').select()};
  try{navigator.clipboard.writeText(pxCode()).then(function(){b.textContent='Copied ✓';setTimeout(function(){b.textContent='Copy'},2000)},no)}catch{/* no clipboard here: show the code to copy by hand */no()}}
export function dwFill(v,i){if(v>=25){return'#b8922e'}return i%2?'#b3262c':'#1b1b1b'}
export function dwTag(v,off){if(v>=25){return' 🎉'}return off?' <small class="note">so close…</small>':''}
export function pxLoad(){var v=($('pxt').value||'').trim(),o=null;try{if(!v.startsWith('CT1.')){throw new Error('not a progress code')}o=JSON.parse(decodeURIComponent(escape(atob(v.slice(4)))));if(!o||typeof o!=='object'||Array.isArray(o)||typeof o.ct_w!=='string'||!Object.keys(o).some(function(k){return/^ct_(s|day|bdg|shop|path)$/.test(k)})){throw new Error('no progress in code')}}catch{/* bad code: show the error */$('pxe').hidden=false;return}
  try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('ct_')===0&&k!=='ct_me')localStorage.removeItem(k)});Object.keys(o).forEach(function(k){if(k.indexOf('ct_')===0&&k!=='ct_me'&&typeof o[k]==='string')localStorage.setItem(k,o[k])});ls('ct_noask',1)}catch(e){}location.reload()}
// ---------- settings UI
export function syncUI(){
  $('r_dk').value=app.RULES.decks;$('r_pk').value=app.RULES.peek?1:0;$('r_17').value=app.RULES.h17?1:0;$('r_db').value=app.RULES.dbl;$('r_das').value=app.RULES.das?1:0;$('r_cs').value=app.RULES.csm?1:0;
  $('s_nb').value=botN();$('s_lvl').value=SET.level;$('s_det').value=SET.detail||'why';$('s_exp').value=SET.explain;$('s_tiph').value=SET.tiph||'10';$('s_ride').value=SET.ride||'ride';$('s_anim').value=SET.anim;$('s_hap').value=SET.hap||'on';$('s_snd').value=SET.snd||'on';$('s_mus').value=SET.mus||'on';$('s_swp').value=SET.swipe||'off';$('s_xdrop').value=SET.xdrop||'off';$('s_xrev').value=SET.xrev||'off';$('s_xcol').value=SET.xcol||'on';$('s_xmas').value=SET.xmas||'on';$('s_xshk').value=shakeOn()?'on':'off';$('zr').value=SET.partage?'1':'0';
}
export function qRes(a,p,win,hb){if(win){return'£'+a+' × '+p+' = +£'+a*p}return hb?'half back, -£'+(a/2):'loses -£'+a}
export function qZero(n){if(n!==0){return''}return SET.partage?'<br>Zero: even-money bets get half back; other outside bets lose.':'<br>Zero: every outside bet loses.'}
function npoSync(){if(app.RULES.peek&&SETS.bj&&SETS.bj.m==='nopeek'){SETS.bj=null;saveSets()}pracUI()}
export function rulesChanged(){npoSync();
  app.EDGE=houseEdge(app.RULES);app.BC={};app.chartDirty=true;
  $('edge').innerHTML='House edge with perfect play: <b>'+(app.EDGE*100).toFixed(2)+'%</b>, about '+(app.EDGE*1000).toFixed(0)+'p per £10 hand. Each mistake adds to that.';
  if(app.DR){drEval();if(!app.DR.locked)drShow()}
  renderPlay();
}
/* friends.js runs the shared table */
export function frOn(){return!!(app.Friends&&app.Friends.on)}
export function frLoad(){import('../friends/friends.ts').catch(function(){/* no connection: the app plays on without friends */})}

/* what this area listens for, once the page is there */
export function init() {
if('serviceWorker' in navigator&&/github\.io$/.test(location.hostname)){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
['r_dk','r_pk','r_17','r_db','r_das','r_cs'].forEach(function(i){$(i).onchange=function(){if(frOn()){syncUI();evToast('🎩 A shared table has its own rules');return}
  app.RULES={decks:+$('r_dk').value,peek:$('r_pk').value==='1',h17:$('r_17').value==='1',dbl:$('r_db').value,das:$('r_das').value==='1',csm:$('r_cs').value==='1'};ls('ct_r',app.RULES);rulesChanged()}});
['s_lvl','s_det','s_exp','s_tiph','s_ride','s_anim','s_hap','s_snd','s_mus','s_swp','s_xdrop','s_xrev','s_xcol','s_xmas','zr'].forEach(function(i){$(i).onchange=function(){
  SET.level=$('s_lvl').value;SET.detail=$('s_det').value;SET.explain=$('s_exp').value;SET.tiph=$('s_tiph').value;SET.ride=$('s_ride').value;SET.anim=$('s_anim').value;SET.hap=$('s_hap').value;hapSync();SET.snd=$('s_snd').value;SET.mus=$('s_mus').value;SET.swipe=$('s_swp').value;SET.xdrop=$('s_xdrop').value;SET.xrev=$('s_xrev').value;SET.xcol=$('s_xcol').value;var xo=SET.xmas;SET.xmas=$('s_xmas').value;if(xo!=='off'&&SET.xmas==='off'&&!seasonSaved('christmas').hum){seasonSave('christmas','hum',1);setTimeout(badgeNow,0)}setTimeout(seasonApply,0);if(SET.xcol==='off'){bankCoins()}if(frOn()&&$('zr').value==='0'){$('zr').value='1';evToast('🎩 A shared table has its own rules')}SET.partage=$('zr').value==='1';
  saveSet();syncUI();renderR();if(seatOpen()){render()}}});
$('s_nb').onchange=function(){seatCount(+$('s_nb').value)};
LS.addEventListener&&LS.addEventListener('change',function(){buildLay();renderR()});
}
