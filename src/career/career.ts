/* Career mode: a secret story played on its own page. The app loads this only for players who have unlocked it.
   Map shapes: Natural Earth (public domain). Letter font: Pinyon Script (SIL Open Font License). */
import { haptic } from '../shared/core.ts';
import { sfx } from '../shared/sound.ts';
import { app } from '../shared/state.svelte.ts';
import { shAll, shRules, shopApply } from '../shop/shop.ts';
import { PSC } from '../shell/nav.ts';
import { PBACK } from '../shell/settings.ts';
import { pcDraw } from '../shell/player-card.ts';
import { flight, invite, map } from './map.ts';
import { KEEP, kp } from './art.ts';
import { ST, cur, extras, nextM, save, starsN, unlock, waits, won, won8 } from './progress.ts';
import { inPage, act, later, leave, play, pop, popShut, scene, sheet, sheetShut, still } from './stage.ts';
import { best, hisBet, opening, pay } from './table.ts';
import { SH } from './shift.ts';
import { inYourProfile } from './Popups.svelte';
import { onCard, trophies } from './PlayerCard.svelte';
import { V } from './venues.ts';
import Offer from './Offer.svelte';
import Shifts from './Shifts.svelte';
import Venue from './Venue.svelte';

/* ---- the letters ---- */
act.seal=()=>{const q=inPage('#invite');if(q.classList.contains('o1'))return;q.classList.add('o1');sfx('deal');later(()=>q.classList.add('o2'),still()?0:1500);later(()=>haptic('good'),still()?0:1600)};
act.notnow=()=>{unlock();pop(inYourProfile)};
act.closepop=popShut;
act.accept=()=>{unlock();const c=cur();ST.let=c;save();if(c>3)return flight(c);play.map='uk';map()};
act.exit=act.profile=()=>{leave();document.querySelector<HTMLElement>('[data-k=prof]').click()};

/* ---- what opens over the map ---- */
act.tables=()=>act.venue(6,null,true);
act.venue=(i,_,tables)=>{i=+i;if(i===6&&ST.job&&!tables)return sheet('Your shifts',Shifts);sheet(V[i].n,Venue,{i})};
act.shut=sheetShut;

/* ---- job offer ---- */
act.offer=(n=0)=>scene('offer',Offer,{n:+n});
act.takejob=()=>{ST.job=true;save();act.shift(0)};

/* ---- career mode on the player card ---- */
document.getElementById('pfront').addEventListener('click',e=>{if((e.target as HTMLElement).closest('.cgc')){haptic('tap');PSC.to(1);act.map()}});
extras();shopApply();shRules();if(!document.getElementById('shop').hidden)shAll();
function onCardNow(){const c=cur(),n=starsN(),v=V[Math.min(c,6)],k=ST.sh.findIndex(s=>!s),letter=waits();
 const [title,text]=letter?['A letter for you','Tap to open it']:!n?['Your invitation','Tap when you\'re ready']:c<7?[v.n,v.c+', '+(nextM(c)<3?'mission '+(nextM(c)+1)+' of 3':'boss table')]:!ST.job?['The Lucky Comet','The Legend wants a word']:k>=0?['The Lucky Comet','Shift '+(k+1)+' of 4, '+SH[k].n]:['You run the floor','Replay any table or shift'];
 return{title,text,stars:n,seal:letter?c:Math.min(c,6)}}
app.PCAR={box:()=>ST.on?{what:onCard,props:{line:onCardNow(),won:won8()}}:null,trophies:pick=>{const g=won8(),i=g.includes(pick)?pick:g[g.length-1];return{i,n:g.length,what:trophies,props:{i,won:g,line:onCardNow(),name:KEEP[i][0],tell:won(i)}}},trophy:i=>won8().includes(i)?[KEEP[i][0],kp(i,40)]:null};if(PSC.y<1&&!PBACK)pcDraw();
/* the app calls ask() once the unlock is earned; best, pay and hisBet are here for the tests */
app.Career={ask(){if(!ST.on){unlock();invite()}},best,pay,hisBet,opening};
