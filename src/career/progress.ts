/* How far career mode has come (ct_career), what it has given out, and the secret rewards */
import { FMD, fmBosses, fmEq } from '../shared/floor-managers.ts';
import { SET, ls, saveW } from '../shared/core.ts';
import { app } from '../shared/state.svelte.ts';
import { BADGES } from '../practice/practice.ts';
import { SHOP, SHOPI, SHOPU } from '../shop/shop.ts';
import { BD, CB, CHP, FDB, LINES2 } from './art.ts';
import { V } from './venues.ts';
import LETTERS from './pinyon-script.woff2?inline';

/* a won boss joins the app's own floor managers; before that they only exist in career mode */
fmBosses(BD);
app.TIPX=(l,md)=>{const L=LINES2[fmEq()];return L&&l==='Result'?md==='wow'?L[0]:md==='sad'?L[1]:'':''};
export const mgr=i=>V[i]?.boss[0],mgrN=i=>i===3?'Old-school gent':V[i]?.boss[1];
function join(i){const k=mgr(i);if(!k)return;SHOP.own['fm.'+k]=1;if('bl'.includes(k)){FMD[k][2]='';FMD[k][15]='You beat me fair and square. I\'ll run your floor now.';return}if(FMD[k])return;const d=BD[k].d;d[0]=mgrN(i);d[4]='Beat '+d[0];d[15]=LINES2[k][2];FMD[k]=d;SHOPI.fm.it.push([k,d[0],0,'#1f5e3b','',V[i].c]);const seen=ls('ct_fmu')||[];if(!seen.includes(k)){seen.push(k);ls('ct_fmu',seen)}}

/** icon, name, what for
    @type {[string, string, string][]} */
export const BADGE=[['🎪','Pier pressure','Beat Candyfloss Kit in Blackpool'],['🎤','Encore','Beat Sonny Mills in Manchester'],['🥃','Second opinion','Beat Dr Munro in Edinburgh'],['🏛️','Old money','Beat Lord Ashby in London'],['👑','Coup de grâce','Beat Le Comte in Monte Carlo'],['🤠','Last one standing','Beat Ruby Vance in Dallas'],['☄️','End of the legend','Beat The Legend in Las Vegas'],['🔑','Both sides of the table','Finish career mode']];
/* secret rewards for how a casino is beaten, after the bonus challenges of a good heist game: three badges, then three trophies (KEEP 8 to 10). Nothing shows until one is earned */
export const SEC=[['🧤','Clean gloves','Three stars at every table in one casino'],['🎧','No earpiece','Win every table in one casino with the coach off'],['🏃','Quick exit','Clean out a boss before the tenth hand'],['','Not a scratch','Clear a casino without going broke, losing to its boss or walking out while down'],['','Same crew','Beat all seven bosses with the same floor manager'],['','Gambler Mastermind','All 28 tables in order: coach off, one floor manager, never broke']];
/* each boss gives pieces of the types the shop already sells: [type, id, name] */
export const GIVE=[[['fd','kit','Seaside rock'],['cb','kit','Candy stripe']],[['fd','sonny','Stage lights'],['chips','sonny','Blue note']],[['fd','munro','Highland weave'],['cb','munro','Tartan']],[['fd','ashby','Club quilt'],['chips','ashby','Private club']],[['fd','comte','Riviera fans'],['cb','comte','Harlequin']],[['fd','ruby','Texas sunset'],['cb','ruby','Sunburst']],[['fd','legend','Neon nights'],['cb','legend','Neon rings']],[['fd','pitboss','Pinstripe'],['title','house','The House'],['frame','marquee','Marquee lights']]];
export const TYP={fd:'Felt design',cb:'Card back',chips:'Chips',title:'Title',frame:'Profile frame',cel:'Celebration',cf:'Card faces',felt:'Table felt'};
const EX=[['chips','pastel','Pastel','x'],['cel','sparks','Gold sparks','x'],['cf','vintage','Vintage','x'],['cf','ivory','Ivory classic','x'],['cb','diamond','Diamond','x'],['cel','fireworks','Fireworks','x'],['felt','gold','Gilded','x'],['cel','goldrain','Golden rain','x']];GIVE.forEach((g,i)=>g.push(EX[i]));
const shopItem: (i: number, gift: any[]) => any[]=(i,[c,id,n])=>[id,n,0,c==='fd'?'#1e6d48':c==='title'?'':c==='frame'?'#b3182b':'#14402b',c==='fd'?`<i class="fdp" style='right:auto;bottom:auto;width:250%;height:250%;transform:scale(.4);transform-origin:0 0;background:${FDB[i]}'></i>`:c==='cb'?`<i class="card back" style="width:30px;height:42px;border-width:2px;${CB[i]}"></i>`:c==='chips'?`<i class="chip" style="width:36px;height:36px;font-style:normal;${CHP(i)}">£10</i>`:'',V[Math.min(i,6)].c];

export const ST=Object.assign({on:false,P:null,job:false,sh:[0,0,0,0],got:[],sec:[]},ls('ct_career')||{});
/* progress on the secret rewards. nc: tables won with the coach off (bits), cl: tables cleared in a row in each casino, cr: who ran the floor at each boss, n and w: how far the full run is, and with whom */
ST.x=Object.assign({nc:[0,0,0,0,0,0,0],cl:[0,0,0,0,0,0,0],cr:['','','','','','',''],n:0,w:''},ST.x);
if(ST.P&&ST.P.length===6){ST.P.splice(5,0,[0,0,0,0]);ST.got=ST.got.filter(i=>i<5);ST.job=false;ST.sh=[0,0,0,0]}
export const save=()=>{ST.P=P;ls('ct_career',ST)};
export const gbp=n=>(n<0?'-£':'£')+Math.abs(n).toLocaleString('en-GB');
export const kk=n=>n>=1000?'£'+(n/1000).toString().replace(/\.0$/,'')+'k':'£'+n;
export const P: number[][]=ST.P||Array.from({length:7},()=>[0,0,0,0]);
export const starsN=()=>P.flat().concat(ST.sh).reduce((a,b)=>a+b,0);
export const cur=()=>{const i=P.findIndex(a=>!a[3]);return i<0?7:i};
export const nextM=i=>{const k=P[i].findIndex(s=>!s);return k<0?3:k};
export const waits=()=>{const c=cur();return c>0&&c<7&&(ST.let||0)<c};
export const won=i=>{if(i<7)return`Won from ${V[i].boss[1]} in ${V[i].c}`;return i===7?'Handed over by The Legend':SEC[i-5][2]};
/* the shelf on the player card: what was won, and one "?" while there are more to win */
export const won8=()=>[...[...ST.got].sort((a,b)=>a-b),...ST.sec.filter(k=>k>2).sort((a,b)=>a-b).map(k=>k+5)];
export const more=()=>ST.got.length<8;

export function unlock(){ST.on=true;save();extras()}
/* badges and boss tables join the app's own lists once career mode is open */
export function extras(){ST.got.forEach(own);if(P.some(clean)&&!ST.sec.includes(0))ST.sec.push(0);ST.sec.forEach(secOwn)}
const clean=a=>a.every(n=>n===3);
function secOwn(k){if(k<3&&!BADGES.some(b=>b[1]===SEC[k][1]))BADGES.push([...SEC[k],()=>true])}
function pin(n){if(!app.BGOT)app.BGOT=ls('ct_bdg')||[];if(!app.BGOT.includes(n))app.BGOT.push(n);ls('ct_bdg',app.BGOT)}
/* a table is won: moves the secret rewards on, and gives back the ones just earned */
export function secWon(g){const{i,k}=g,x=ST.x,w=fmEq(),off=SET.level!=='coach',at=i*4+k;
 if(off){x.nc[i]|=1<<k;if(!at&&(!x.n||x.w!==w)){x.n=1;x.w=w}else if(at===x.n&&x.w===w)x.n++}
 if(x.cl[i]===k)x.cl[i]++;
 if(g.boss)x.cr[i]=w;
 const won=[clean(P[i]),x.nc[i]===15,g.boss&&g.n<10&&g.him<g.v.min,x.cl[i]===4,x.cr.every(c=>c&&c===x.cr[0]),x.n===28];
 return SEC.filter((b,n)=>{if(!won[n]||ST.sec.includes(n))return false;ST.sec.push(n);secOwn(n);if(n<3)pin(b[1]);return true})}
/* a casino is no longer clean; going broke, or leaving with less than you came with, also ends the full run */
export function slip(i,down?){ST.x.cl[i]=0;if(down)ST.x.n=0;save()}
function own(i){if(!BADGES.some(b=>b[1]===BADGE[i][1]))BADGES.push([...BADGE[i],()=>true]);GIVE[i].forEach(g=>{const k=g[0]+'.'+g[1],it=SHOPI[g[0]].it;if(!it.some(x=>x[0]===g[1])){it.push(shopItem(i,g));SHOPU[k]=['badge',BADGE[i][1]]}SHOP.own[k]=1});join(i)}
export function prize(i,n){if(ST.got.includes(i))return;ST.got.push(i);app.WALLET+=n;saveW();own(i);ls('ct_shop',SHOP);pin(BADGE[i][1]);const sn=ls('ct_shu')||[];GIVE[i].forEach(g=>sn.push(g[0]+'.'+g[1]));ls('ct_shu',sn);save()}
{const st=document.createElement('style');st.textContent='@font-face{font-family:"Pinyon Script";src:url('+LETTERS+') format("woff2")}'+GIVE.map((l,i)=>l.filter(g=>!g[3]).map(([c,id])=>c==='fd'?`body[data-sfd=${id}] .tbl:not(.qb)::before{content:'';background:${FDB[i]};opacity:1}`:c==='cb'?`body[data-scb=${id}] .card.back{${CB[i]}}`:c==='frame'?`body[data-sframe=${id}] {--tier:linear-gradient(135deg,#d8303f,#8d0f1f 55%,#c22635);--tink:#ffe9a0}body[data-sframe=${id}] .wal{box-shadow:0 0 0 5px #b3182b,0 0 14px #ff5b5b99;outline:3px dotted #ffe9a0;outline-offset:1px}`:c==='chips'?`body[data-schips=${id}] :is(.chip,.rch,.chips button):not(#x){${CHP(i)}}`:'').join('')).join('')+`.sl{flex:none}.bsay{margin-top:3px;font-style:italic;color:var(--gold)}`;document.head.append(st)}
