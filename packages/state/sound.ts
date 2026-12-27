/* Sound effects, all made on the phone: the audio itself, when it may play, and every sound by name (sfx). */
import { SET, fire } from './core.ts';

let AC=null;
export function ac(){if(!AC){let C=window.AudioContext||window.webkitAudioContext;if(!C){return null}try{if(navigator.audioSession){navigator.audioSession.type='playback'}}catch(e){/* older iPhone: obeys the ringer switch */}AC=new C()}if(AC.state!=='running'){AC.resume().catch(function(){/* closed, or not allowed before a tap */})}return AC}
function sndOn(){return SET.snd!=='off'}
function tone(f,t,d,g,type?,f2?){let a=AC,o=a.createOscillator(),v=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.005);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(a.destination);o.start(t);o.stop(t+d+.02)}
let NB=null;function noiseBuf(){if(!NB){NB=AC.createBuffer(1,AC.sampleRate*1,AC.sampleRate);let d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return NB}
function noise(t,d,g,ftype,f,q){let a=AC,s=a.createBufferSource(),fl=a.createBiquadFilter(),v=a.createGain();s.buffer=noiseBuf();fl.type=ftype||'bandpass';fl.frequency.value=f||3000;fl.Q.value=q||1;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(v).connect(a.destination);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
/* before the first tap a phone holds every sound back and plays it late, so there are none until then */
const untouched = () => navigator.userActivation?.hasBeenActive === false;
export function sfx(kind,force?){if(untouched()||!force&&!sndOn()){return}let a=ac();if(!a){return}let t=a.currentTime+.005;try{switch(kind){
  case'tap':noise(t,.02,.08,'bandpass',2500,2);break;
  case'chip':noise(t,.03,.35,'bandpass',2600,3);noise(t+.035,.03,.22,'bandpass',3200,3);break;
  case'coin':tone(1760,t,.09,.12);tone(2640,t+.01,.07,.06);break;
  case'hold':tone(330,t,.15,.15,'triangle');break;
  case'bounce':noise(t,.05,.35,'lowpass',1400,1);tone(320,t,.07,.18,'sine',140);break;
  case'tick':noise(t,.015,.18,'bandpass',4200,4);break;
  case'land':noise(t,.04,.3,'lowpass',1200,1);tone(120,t,.22,.35,'sine',70);break;
  case'good':tone(880,t,.1,.14);tone(1320,t+.09,.14,.14);break;
  case'bad':tone(220,t,.22,.14,'triangle',170);break;
  case'win':[660,880,1320].forEach(function(f,i){tone(f,t+i*.09,.18,.13)});break;
  case'big':[523,659,784,1047,1319].forEach(function(f,i){tone(f,t+i*.08,.25,.12)});noise(t+.4,.3,.05,'highpass',6000,1);break;
  case'lose':tone(196,t,.3,.14,'triangle',147);break;
  case'deal':noise(t,.07,.12,'bandpass',1800,.7);break;
  case'rain':[0,.12,.25,.4,.55,.7].forEach(function(d,i){tone(1500+(i%3)*400,t+d,.08,.08)});break;
  case'confetti':noise(t,.08,.3,'highpass',3000,1);[880,1175,1568].forEach(function(f,i){tone(f,t+.05+i*.06,.12,.1)});break;
  case'sparks':[0,.05,.1,.16,.22].forEach(function(d,i){noise(t+d,.02,.22,'bandpass',5000+i*400,6)});break;
  case'fireworks':[0,.5,1].forEach(function(d){noise(t+d,.25,.4,'lowpass',900,1);noise(t+d+.12,.35,.12,'highpass',4000,1)});break;
  case'snap':noise(t,.05,.3,'bandpass',2200,.8);noise(t,.09,.14,'lowpass',900,1);break;
  case'chips':[0,.06,.13,.19,.24].forEach(function(d,i){noise(t+d,.03,.3-i*.03,'bandpass',2400+i*300,3)});break;
}}catch(e){}}
let ROLL=null;
export function rollStart(d) {
  const a = sndOn() && ac();
  if (!a) return;
  try {
    const t = a.currentTime;
    const s = a.createBufferSource();
    const fl = a.createBiquadFilter();
    const v = a.createGain();
    s.buffer = noiseBuf();
    s.loop = true;
    fl.type = 'bandpass';
    fl.Q.value = 2.5;
    fl.frequency.setValueAtTime(1700, t);
    fl.frequency.exponentialRampToValueAtTime(500, t + d);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(0.09, t + 0.15);
    v.gain.setValueAtTime(0.09, t + d * 0.4);
    v.gain.exponentialRampToValueAtTime(0.02, t + d);
    s.connect(fl).connect(v).connect(a.destination);
    s.start(t);
    ROLL = { s, v };
  } catch { /* no rolling sound: the spin goes on without it */ }
}
export function rollStop() {
  if (!ROLL || !AC) return;
  try {
    const t = AC.currentTime;
    ROLL.v.gain.cancelScheduledValues(t);
    ROLL.v.gain.setValueAtTime(ROLL.v.gain.value, t);
    ROLL.v.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    ROLL.s.stop(t + 0.15);
  } catch { /* already stopped */ }
  ROLL = null;
}

/* iPhone takes the sound away when the app is left, and may hand it back 'interrupted', or 'running' with its clock stopped, and then nothing is heard.
   So coming back is checked by the clock: ask it to go on, then stop and start it, and if it still stands, make a new one at the next tap */
let checking = false;
let dead = false;
const CHECK = 300;
const moment = (ms: number) => new Promise<void>(done => { setTimeout(done, ms); });

async function clockMoves(audio: AudioContext) {
  const from = audio.currentTime;
  await moment(CHECK);
  return audio.currentTime > from;
}

/* a lost sound may never answer, so nothing here waits for it longer than a moment */
async function ask(answer: Promise<void>) {
  await Promise.race([answer.catch(() => { /* the clock tells */ }), moment(CHECK)]);
}

async function wake() {
  if (!AC || checking || document.hidden) return;
  checking = true;
  const audio: AudioContext = AC;
  if (audio.state !== 'running') await ask(audio.resume());
  let alive = await clockMoves(audio);
  if (!alive) {
    await ask(audio.suspend());
    await ask(audio.resume());
    alive = await clockMoves(audio);
  }
  checking = false;
  dead = !alive && !document.hidden;
}

/* fire('soundNew'): whoever keeps something playing starts it again on the new one */
function renew() {
  if (!dead) return;
  dead = false;
  const old: AudioContext = AC;
  AC = null;
  ROLL = null;
  ac();
  fire('soundNew');
  void ask(old.close());
}

/* what this area listens for, once the page is there */
export function init() {
document.addEventListener('visibilitychange', () => { void wake(); });
window.addEventListener('pageshow', () => { void wake(); });
/* a finger's touch only counts as leave to play once it lifts */
document.addEventListener('pointerup', renew, {capture: true});
document.addEventListener('pointerdown',function(){if((SET.snd||'on')!=='off')ac()},{capture:true});
}
