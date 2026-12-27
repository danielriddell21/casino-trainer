/* The page career mode is played on: it covers the app and has styles of its own. One scene is open at a time, with a sheet and a popup over it */
import { mount } from 'svelte';
import { ac, app, fetched, haptic, hapWatch, hook, Screen, SET } from '@casino/state';
import { cur } from './progress.ts';
import CSS from './career.css?inline';
import Stage from './Stage.svelte';

export const host=document.createElement('div');host.id='career';host.hidden=true;document.body.append(host);
const root=host.attachShadow({mode:'open'}),style=document.createElement('style');style.textContent=CSS;
export const ph=document.createElement('main');ph.id='ph';root.append(style,ph);
export const inPage=s=>root.querySelector(s);
export const still=()=>SET.anim==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches,pace=t=>still()?0:SET.anim==='fast'?t/2:t;

/* the open scene, which side of the map it is on, and the game or shift being played */
export const play: {scene: string; map: string; table: any; shift: any}={scene:'',map:'uk',table:null,shift:null};
/* what fills the page: a component for the scene and the sheet, a snippet for the popup, each with its props. A new object is drawn from scratch */
let ON: any={scene:null,sheet:null,pop:null};
export const stage=new Screen();
export function stageNow(){return ON}
function put(x){ON=Object.assign({},ON,x);stage.redraw()}
let timers=[];
export const later=(f,t)=>timers.push(setTimeout(f,t));
export const every=(f,t)=>timers.push(setInterval(f,t));
export function quiet(){timers.forEach(clearTimeout);timers.forEach(clearInterval);timers=[]}
export function scene(id,what,props={}){host.hidden=false;host.classList.toggle('noanim',still());host.classList.toggle('fast',SET.anim==='fast');host.classList.toggle('inv',id==='invite'&&!cur());quiet();play.table=play.shift=null;play.scene=id;put({scene:{id,what,props},sheet:null,pop:null});if(id!=='table')tune(tuneOf(id))}
export function sheet(name,what,props={}){put({sheet:{name,what,props}})}
export function sheetShut(){put({sheet:null})}
export function pop(what,props={}){put({pop:{what,props}})}
export function popShut(){put({pop:null})}
export function leave(){quiet();play.table=play.shift=null;play.scene='';host.hidden=true;put({scene:null,sheet:null,pop:null});tune('')}

/* what each button does, by its data-a */
export const act: any={};
ph.addEventListener('click',e=>{const t=e.target as HTMLElement,b=t.closest<HTMLButtonElement>('[data-a]');if(b&&!b.disabled){haptic(b.dataset.a==='mv'&&b.dataset.v!==play.map?'tick':'tap');act[b.dataset.a]?.(b.dataset.v,b)}else if(t.id==='sheet')sheetShut()});

/* ---- music: music.ts has the tunes, this only says which one fits the screen ('' for none). The first invitation stays silent ---- */
let tuneFor='';
let coming=false;
export function tune(name){
 tuneFor=SET.mus==='off'||SET.snd==='off'?'':name;
 if(app.Music)return tunePlay();
 if(!tuneFor||coming)return;
 coming=true;
 fetched('music',()=>import('./music.ts')).then(tunePlay,()=>{/* no connection: asked for again on the next screen */}).finally(()=>{coming=false})}
function tunePlay(){const a=tuneFor&&ac();if(a)app.Music.play(tuneFor,a);else app.Music.stop()}
hook('soundNew',()=>{if(app.Music)tunePlay()});
function tuneOf(id){if(id==='shift'||id==='offer')return'venue6';return id==='invite'&&!cur()?'':play.map}

mount(Stage,{target:ph});
hapWatch(ph,'[data-a]');
