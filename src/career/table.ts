/* The blackjack tables: three missions in every casino, then the boss. Cards are counted and paid by rules.js, the same as in Play */
import * as Rules from '../../rules.js';
import { Engine } from '../../rules.js';
import { SET, haptic, rnd } from '../shared/core.ts';
import { sfx } from '../shared/sound.ts';
import { Screen } from '../shared/screen.svelte.ts';
import { hapNet } from '../shell/events.ts';
import { P, cur, gbp, kk, nextM, prize, save, secWon, slip } from './progress.ts';
import { map } from './map.ts';
import { act, later, pace, ph, play, pop, scene, tune } from './stage.ts';
import { bossWins, brokePop, secretPop, wonPop } from './Popups.svelte';
import { BT, PRIZE, V } from './venues.ts';
import Table from './Table.svelte';

export const rf=()=>rnd(1e6)/1e6;
export const draw=()=>({r:'A23456789TJQK'[rf()*13|0],s:'♠♥♦♣'[rf()*4|0]});
/* cards are counted and paid by rules.js, the same as in Play */
export const{info:tot,natural:nat}=Rules;
const{outcome}=Rules,val=c=>Rules.rv(c.r);
export const label=(h,sp?)=>{const x=tot(h);return nat(h)&&!sp?'Blackjack':x.t>21?x.t+' bust':(x.soft&&x.t<21?'Soft ':'')+x.t};
/* the app's own engine, on its default rules, so career mode and the coach never disagree */
const CR={decks:8,peek:false,h17:false,dbl:'any',das:true},n10=val;
export function best(h,up,can?){const v=h.map(n10),o=Engine(n10(up),CR,false,v).options(v),k=['S','H','D','P'].filter(x=>o[x]!==undefined&&(x!=='D'||can?.d)&&(x!=='P'||can?.p)),m=k.reduce((a,b)=>o[b]>o[a]?b:a,k[0]);return{m:m.toLowerCase(),v:o[m],ok:a=>o[m]-o[a.toUpperCase()]<.005}}
/* career tables deal a little kinder than a real casino, and the felt says so. Only your first two cards and the dealer's first are helped:
   they are dealt twice, and the second set counts if it suits a mission for doubles or soft hands and the first doesn't, or, one hand in four, if it is the better one.
   Every card after that is a plain draw, so the coach's advice stays right */
const KIND=.25,BOTH={d:true,p:true};
const SUITS={dbl:o=>!nat(o.me)&&best(o.me,o.up,BOTH).m==='d',soft:o=>!nat(o.me)&&tot(o.me).soft};
const first=()=>({me:[draw(),draw()],up:draw()}),worth=o=>nat(o.me)?1.5:best(o.me,o.up,BOTH).v;
export function opening(goal){const a=first(),suits=SUITS[goal];if(!suits&&rf()>=KIND)return a;const b=first();
 if(suits){if(suits(a)!==suits(b))return suits(a)?a:b;if(rf()>=KIND)return a}
 return worth(b)>worth(a)?b:a}
export function pay(h,d,bet,sp?){return bet*outcome(h,d,sp)}export function hisBet(g){const m=g.v.min,ahead=g.him>g.pot;const x=[m,ahead?m*5:m,m*2,m*3,g.hl?g.hl*2:m,Math.round(g.him*.1/m)*m,m*4][g.i];return Math.min(g.him,Math.max(m,x))}
export const felt=new Screen();
function table(i,k){const v=V[i],boss=k===3;scene('table',Table);play.table={i,k,boss,v,pot:v.min*20,him:v.min*20,bet:v.min,n:0,prog:0,right:0,moves:0,ph:'bet',hs:[],at:0,de:[],bs:[],msg:''};drawT();tune((boss?'boss':'venue')+i)}
act.play=v=>{const[i,k]=v.split(',').map(Number);table(i,k)};
/* what the table shows. seen is how many cards were already down, so only new ones are dealt in */
let SHOWS=null;
export function feltNow(){return SHOWS}
function drawT(){const g=play.table,v=g.v,m=v.ms[g.k],min=v.min,on=g.ph==='play',can: any=on?cando(g):{},up=g.boss?0:m[0]==='up'?Math.max(0,g.pot-min*20)/min:g.prog,o=g.seen||{me:[],de:0,bs:0};
 SHOWS={i:g.i,boss:g.boss?v.boss:null,look:g.boss?BT[g.i]:v,venue:v.n,what:(g.boss?'Boss table':'Mission '+(g.k+1))+' · '+kk(min)+' min',pot:gbp(g.pot),him:gbp(g.him),hand:Math.min(10,g.n+(g.ph==='bet'?1:0)),
  goal:g.boss?null:{text:m[2],part:Math.min(100,up/m[1]*100),far:m[0]==='up'?gbp(up*min):Math.min(up,m[1])+'/'+m[1]},small:ph.clientHeight<600,
  dealer:{cards:g.de,old:o.de,label:g.de.length?label(g.de):''},rival:{cards:g.bs,old:o.bs,label:g.bs.length?label(g.bs):'Waiting',bet:g.hb?gbp(g.hb):'No bet'},on,
  hands:g.hs.map((h,n)=>({cards:h.c,old:o.me[n]||0,label:label(h.c,h.sp),bet:gbp(h.b),on:on&&g.hs.length>1&&n===g.at})),bet:gbp(g.bet),note:g.note,msg:g.msg,
  chips:[1,2,5,10].map((x,j)=>({n:x*min,text:kk(x*min),on:g.bet===x*min,off:g.ph!=='bet'||x*min>g.pot,colour:['#b8323c','#2a5fa8','#2f7d4a','#1c1c21'][j]})),
  moves:[['h','Hit',1],['s','Stand',1],['d','Double',can.d],['p','Split',can.p]],wait:g.ph==='wait'||g.bet>g.pot};
 felt.redraw();g.seen={me:g.hs.map(h=>h.c.length),de:g.de.length,bs:g.bs.length}}
act.leave=()=>{const g=play.table;if(g&&g.n){const down=g.pot<g.v.min*20;if(down||(g.boss&&g.pot<g.him))slip(g.i,down)}map()};
act.chip=v=>{sfx('chip');play.table.bet=+v;drawT()};
const cando=g=>{const h=g.hs[g.at],two=h.c.length===2&&g.pot>=h.b;return{d:two&&!h.ace,p:two&&g.hs.length<2&&val(h.c[0])===val(h.c[1])}};
act.deal=()=>{const g=play.table;if(g.ph!=='bet'||g.bet>g.pot)return;sfx('deal');g.n++;g.seen=null;g.msg=g.note='';const o=opening(g.boss?'':g.v.ms[g.k][0]);g.hs=[{c:o.me,b:g.bet}];g.at=0;g.de=[o.up];g.pot-=g.bet;
 if(g.boss){g.hb=hisBet(g);g.him-=g.hb;g.bs=[draw(),draw()]}else g.bs=[];
 g.ph='play';if(nat(g.hs[0].c))g.ph='wait';drawT();if(g.ph==='wait')later(finish,pace(700))};
act.mv1=a=>{const g=play.table;if(g.ph!=='play')return;const h=g.hs[g.at],can=cando(g);if((a==='d'&&!can.d)||(a==='p'&&!can.p))return;const b=best(h.c,g.de[0],can),ok=b.ok(a);g.moves++;if(ok)g.right++;g.note=ok||SET.level!=='coach'?'':'Coach: '+{h:'hit',s:'stand',d:'double',p:'split'}[b.m]+' was the move';
 if(!g.boss&&g.v.ms[g.k][0]==='right')g.prog=ok?g.prog+1:0;
 if(a!=='s')sfx('deal');
 if(a==='p'){const c=h.c.pop(),ace=c.r==='A';g.pot-=h.b;h.sp=true;h.ace=ace;h.c.push(draw());g.hs.push({c:[c,draw()],b:h.b,sp:true,ace});if(g.seen)g.seen.me=[1,1];if(ace)g.at=2}
 else if(a!=='s'){if(a==='d'){g.pot-=h.b;h.b*=2;h.dd=true}h.c.push(draw())}
 if(a==='s'||a==='d')g.at++;
 while(g.at<g.hs.length&&tot(g.hs[g.at].c).t>=21)g.at++;
 if(g.at>=g.hs.length){g.ph='wait';drawT();later(finish,pace(600))}else drawT()};
function finish(){const g=play.table;
 if(g.boss&&!g.bd){g.bd=true;while(!nat(g.bs)&&tot(g.bs).t<21&&best(g.bs,g.de[0]).m==='h')g.bs.push(draw())}
 const live=g.hs.some(h=>tot(h.c).t<=21)||(g.boss&&tot(g.bs).t<=21);
 if(live&&tot(g.de).t<17){g.de.push(draw());sfx('deal');drawT();return later(finish,pace(520))}
 g.bd=false;let r=0;const m=g.v.ms[g.k],t=g.boss?'':m[0];
 g.hs.forEach(h=>{const x=pay(h.c,g.de,h.b,h.sp);g.pot+=h.b+x;r+=x;if(x>0&&(t==='win'||(t==='dbl'&&h.dd)||(t==='soft'&&tot(h.c).soft&&(h.sp||!nat(h.c)))))g.prog++});
 if(g.boss){const z=pay(g.bs,g.de,g.hb);g.him+=g.hb+z;g.hl=z<0?g.hb:0}
 if(t==='row')g.prog=r>0?g.prog+1:r<0?0:g.prog;
 g.msg=r>0?'You win '+gbp(r):r<0?'You lose '+gbp(-r):'Push';
 g.ph='bet';drawT();haptic(hapNet(r,g.v.min*6));if(r>0)sfx('chip');
 const won=!g.boss&&(t==='up'?g.pot-g.v.min*20>=m[1]*g.v.min:g.prog>=m[1]);
 if(won){g.ph='wait';later(won1,pace(900))}
 else if(g.pot<g.v.min){g.ph='wait';later(broke,pace(900))}
 else if(g.boss&&(g.n>=10||g.him<g.v.min)){g.ph='wait';later(()=>g.pot>g.him?won1():lost(),pace(900))}
 else if(g.bet>g.pot)g.bet=g.v.min;
 drawT()}/* they get a popup of their own, after the one for the win */
let SB=[];
function won1(){const g=play.table,p=g.moves?g.right/g.moves:1,s=p===1?3:p>=.9?2:1,first=!P[g.i][g.k],i=g.i;P[i][g.k]=Math.max(P[i][g.k],s);SB=secWon(g);save();if(g.boss)prize(i,PRIZE[i]);haptic('big');
 pop(wonPop,{i,k:g.k,boss:g.boss?g.v.boss:null,title:g.boss?g.v.boss[1]+' is beaten':first&&nextM(i)===3?'The boss will see you':'Mission complete',stars:s,part:Math.round(p*100),first,more:SB.length>0})}
function lost(){const g=play.table;slip(g.i);pop(bossWins,{i:g.i,boss:g.v.boss,him:gbp(g.him),me:gbp(g.pot)})}
function broke(){const g=play.table;slip(g.i,true);pop(brokePop,{i:g.i,k:g.k,city:g.v.c,start:gbp(g.v.min*20)})}
function secret(){const l=SB;SB=[];haptic('big');const t=l.filter(b=>!b[0]).length,one=l.length===1;let h=one?'reward':'rewards';if(!t)h=one?'badge':'badges';if(t===l.length)h=one?'trophy':'trophies';pop(secretPop,{title:'Secret '+h,list:l})}
act.map=()=>{if(SB.length)return secret();play.map=cur()>3?'intl':'uk';map()};
