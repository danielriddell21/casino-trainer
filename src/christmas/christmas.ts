/* Christmas: snow, crackers and presents. Loaded only in season (js/seasons.js, which also has the dates, the Santa hat and the prizes), and joins the app through hook() */
import { prizeCount, prizeRule, prizeWon, seasonNow, seasonOf, seasonSave, seasonSaved, shakeAsks } from '../shared/seasons.ts';
import { $, SET, fmToast, haptic, hook, ls, reward, rnd, saveSet, xclose, xmod, xq } from '../shared/core.ts';
import { CARDS, CP, NAV, PSC, pgEl } from '../shell/nav.ts';
import { LZ, renderR } from '../roulette/roulette.ts';
import { curPanel } from '../shared/swipes.ts';
import { WEL } from '../shell/welcome.ts';
import { badgeNow, celebrate, dwLbl } from '../shell/events.ts';
import { app } from '../shared/state.svelte.ts';
import { renderSet, syncUI } from '../shell/settings.ts';
import { dtStack, pushSoon } from '../shell/daily.ts';
import { fm } from '../shared/floor-managers.ts';
import { pcDraw } from '../shell/player-card.ts';
import { sfx } from '../shared/sound.ts';
import { G, fitMine, render } from '../blackjack/blackjack.ts';
import { SHOP, shIt, shPic, shRules, shopApply } from '../shop/shop.ts';

var CHRISTMAS=seasonOf('christmas');
function xmOn(){return seasonNow()===CHRISTMAS}
document.head.insertAdjacentHTML('beforeend',`<style>/* ---- Christmas: snow and crackers ---- */
.xair{inset:0;width:100%;height:100%}
#xclip{position:fixed;inset:0;overflow:hidden;z-index:21;pointer-events:none;opacity:0}#xclip.on{opacity:1;transition:opacity .5s}#xclip.now{transition:none}.xair{position:fixed;pointer-events:none}.xsnow{position:absolute;pointer-events:none}
.xsnow.xin{position:absolute;inset:0;width:100%;height:100%;z-index:6;border-radius:inherit}
@keyframes xup{from{transform:translateY(26px) scale(.5);opacity:0}}
.xck{height:112px;display:grid;place-items:center;margin:4px -6px 8px;touch-action:none;cursor:grab;position:relative}
.xck svg{width:100%;height:100px;overflow:visible}.xck g.h{transition:transform .12s}
.xck.go g.h{transition:transform .5s cubic-bezier(.1,.7,.2,1),opacity .5s .15s}.xck.go .l{transform:translate(-90px,16px) rotate(-22deg);opacity:0}.xck.go .r{transform:translate(90px,16px) rotate(22deg);opacity:0}
.xck .bang{position:absolute;left:50%;top:50%;font:900 38px/1 Georgia,serif;color:#ffd76a;-webkit-text-stroke:1.5px #8a1f28;transform:translate(-50%,-50%) rotate(-8deg);animation:xbang .75s cubic-bezier(.2,.8,.3,1.4) both}
@keyframes xbang{0%{transform:translate(-50%,-50%) scale(.2) rotate(-8deg);opacity:0}35%{transform:translate(-50%,-50%) scale(1.25) rotate(-8deg);opacity:1}75%{opacity:1}100%{opacity:0}}
.xslip{background:#fbf6e9;color:#22180e;border-radius:3px;padding:12px 14px;font-size:16px;line-height:1.35;min-height:112px;margin:4px 0 12px;box-shadow:0 3px 9px rgba(0,0,0,.4);animation:xup .35s both;display:flex;flex-direction:column;justify-content:center;gap:8px;text-align:center}
.xslip b{color:#8a1f28;font-size:18px;min-height:25px}
.xdf{text-align:center;margin-bottom:2px}.xdg{display:flex;justify-content:center;gap:10px;margin:2px 0 14px}.xdg>span{flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:5px;font-size:13px}.xdg .shp{position:relative;display:grid;place-items:center;width:100%;height:68px;border-radius:10px;overflow:hidden}
.xwp{display:inline-block;width:118px;height:84px}.xwp .shp{position:relative;display:grid;place-items:center;width:100%;height:100%;border-radius:10px;overflow:hidden}</style>`);
function xStill(){return SET.anim==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches}

/* ---- snow. It settles on every page and on the two pull-down cards, and everything that moves pushes it: a finger, a swipe, a tap, a card, a chip, a pulled card, a scroll, the wheel.
   Each page has its own low-resolution depth map (X px a square). Words and numbers are warm zones it can't settle on, so nothing goes unreadable; it creeps a little way over the edges of buttons, cards and chips */
/* XRDY: everything is built and it may show. XOPEN: the app has just opened, so the snow is already lying there in full: growing it would repaint the whole screen ten times a second while the app starts */
var XRDY=false,XOPEN=true;
var XRUN=false,XSTART,XISON=null,XFC,XSL=0,XSN={},XBARS=[],XCUR='',XP=[],XFL=[],XPAR,XPON=false;
function xNoise(W,H,s){var gw=Math.ceil(W/s)+2,g=[],o=new Float32Array(W*H),X=[],F=[],x,y;for(var i=0;i<gw*(Math.ceil(H/s)+2);i++){g.push(Math.random())}
  /* the same across every row, so worked out once */for(x=0;x<W;x++){var u=x/s;X.push(Math.trunc(u));u-=X[x];F.push(u*u*(3-2*u))}
  for(y=0;y<H;y++){var fy=y/s,iy=Math.trunc(fy),k=iy*gw;fy-=iy;fy=fy*fy*(3-2*fy);for(x=0;x<W;x++){var a=k+X[x],f=F[x];o[y*W+x]=(g[a]*(1-f)+g[a+1]*f)*(1-fy)+(g[a+gw]*(1-f)+g[a+gw+1]*f)*fy}}return o}
/* the height that a share f of the map stands above, from a count of how many squares there are at each height: far quicker than sorting them */
function xTally(a){var n=new Uint32Array(4096);a.forEach(function(v){n[Math.min(4095,Math.trunc(v*4096))]++});return n}
function xCut(n,f){var t=0,i=4096;n.forEach(function(v){t+=v});t*=f;while(i>0&&t>0){t-=n[--i]}return i/4096}
function xSt(v){v=v<0?0:v>1?1:v;return v*v*(3-2*v)}
/* distance from a rounded box in map squares: under 0 inside it */
function xSdf(x,y,cx,cy,hx,hy,R){var dx=Math.abs(x+.5-cx)-hx+R,dy=Math.abs(y+.5-cy)-hy+R;return Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)-R}
/* ---- the painter. One hidden WebGL canvas turns a depth map into lit snow at full screen sharpness, then stamps it on the page's own canvas. No WebGL: a plain soft white */
/* how strong the light and shade is on the steps inside the snow: 1 as first drawn, 0 nearly none */
var XLN=.45;
/* how much snow: 0 a light covering, 1 nearly all white */
var XAM=.7;
var XRES=Math.min(2,devicePixelRatio||1),XGL=null;
var XFS=`#version 300 es
precision highp float;uniform sampler2D D,N;uniform vec2 S,G;uniform vec3 F;uniform float K;in vec2 p;out vec4 o;
float dep(vec2 q){if(q.y>F.x&&q.y<F.y){q.y+=F.z;}vec2 u=q/S*G-.5,f=fract(u),i=u-f,g=1.-f,w0=g*g*g/6.,w1=2./3.-.5*f*f*(2.-f),w2=2./3.-.5*g*g*(2.-g),w3=f*f*f/6.,a=w0+w1,b=w2+w3;
vec4 k=vec4(i-.5+w1/a,i+1.5+w3/b)/G.xyxy;return a.y*(a.x*texture(D,k.xy).r+b.x*texture(D,k.zy).r)+b.y*(a.x*texture(D,k.xw).r+b.x*texture(D,k.zw).r);}
float lev(vec2 q){if(q.y>F.x&&q.y<F.y){q.y+=F.z;}return texture(D,q/S).b;}
// D.b: softest of all, for the steps between levels. D.r is the depth rounded off, so drifts have the same soft corners as the panels and cards; D.g is smoother still, for the shading
float f(vec2 q){return dep(q);}
float wide(vec2 q){if(q.y>F.x&&q.y<F.y){q.y+=F.z;}return texture(D,q/S).g;}
void main(){float e=f(p),w=max(fwidth(e)*1.1,.05),a=smoothstep(.42-w,.42+w,e),fs=f(p-vec2(1.6,4.)),fk=f(p+vec2(1.1,2.2)),s=smoothstep(.1,.95,fs);if(e<.03&&s<.004){o=vec4(0);return;}
// v: a pillow's shading, light from the top left; n: gentle dips in the middle; m: piled up; ud: the lit rim
vec2 L=vec2(5.,8.);float v=wide(p-L)-wide(p+L),t=(texture(N,(p-L)/330.).r-texture(N,(p+L)/330.).r)*1.1,lit=clamp(.62-v*.62+t,0.,1.),u=f(p-vec2(1.1,1.9)),ud=1.-smoothstep(.42-w,.42+w,u),kd=1.-smoothstep(.42-w,.42+w,fk),m=0.;vec3 c,z=vec3(0.,.05,.03);float S=.42;
vec3 sh=vec3(.70,.80,.765),md=vec3(.925,.945,.915),hi=vec3(1.,.996,.975);
c=lit<.5?mix(sh,md,lit*2.):mix(md,hi,lit*2.-1.);c=mix(c,hi,max(ud*.7,m*.5));c=mix(c,sh*.94,kd*.45);
// the higher levels: each has a lit rim, a shaded foot and a shadow on the level below
c*=vec3(.93,.952,.943);float g0=lev(p),g1=lev(p-vec2(2.,4.5)),g2=lev(p-vec2(1.6,2.6)),g3=lev(p+vec2(2.2,4.));for(int i=0;i<2;i++){float h=1.34+.7*float(i),y=.22*(1.-K),up=smoothstep(h-.17-y,h+.17+y,g0),sd=smoothstep(h-.42,h+.42,g1)*(1.-up),rim=up*(1.-smoothstep(h-.2,h+.26,g2)),ft=up*(1.-smoothstep(h-.2,h+.34,g3));
c*=1.-sd*K*vec3(.2,.14,.15);vec3 t2=lit<.5?mix(sh*1.1,md,lit*2.):mix(md,hi,lit*2.-1.);t2*=i==0?vec3(.975,.985,.98):vec3(1.);t2=mix(t2,vec3(1.),rim*.6*K);t2=mix(t2,sh*1.06,ft*.42*K);c=mix(c,min(t2,1.),up);}
float dv=(.36+.3*(texture(N,p/300.).b*.5+texture(N,p/120.).g-.75))*smoothstep(.04,.2,e)*mix(.55,1.5,smoothstep(.1,.36,e))*(1.-a);c=mix(vec3(.93,.96,.94),c,a/max(a+dv,.001));a+=dv;s*=smoothstep(.3,.7,s);float q=a+s*S*(1.-a);o=vec4(c*a+z*s*S*(1.-a),q);}`;
var XNT=null;
function xNoiseTex(){if(XNT){return XNT}var Z=512,o=new Uint8Array(Z*Z*4);function lay(n,k){var g=[],i;for(i=0;i<n*n;i++){g.push(Math.random())}var I=[],J=[],U=[];for(i=0;i<Z;i++){var fx=i*n/Z,ix=Math.trunc(fx);I.push(ix);J.push((ix+1)%n);U.push(xSt(fx-ix))}for(var y=0;y<Z;y++){var fy=y*n/Z,iy=Math.trunc(fy),v=xSt(fy-iy),a=iy*n,b=(iy+1)%n*n;for(var x=0;x<Z;x++){var u=U[x],p=I[x],q=J[x];k[y*Z+x]+=(g[a+p]*(1-u)+g[a+q]*u)*(1-v)+(g[b+p]*(1-u)+g[b+q]*u)*v}}}
  function mix(ns){var s=new Float32Array(Z*Z),t=0;ns.forEach(function(q){var k=new Float32Array(Z*Z);lay(q[0],k);t+=q[1];for(var i=0;i<k.length;i++){s[i]+=k[i]*q[1]}});return s.map(function(v){return v/t})}
  var A=mix([[5,1],[11,.5],[23,.22]]),B=mix([[9,1],[21,.6],[47,.35]]);for(var i=0;i<Z*Z;i++){o[i*4]=A[i]*255;o[i*4+1]=B[i]*255;o[i*4+2]=Math.random()*255;o[i*4+3]=Math.random()<.004?120+Math.random()*135:0}XNT=o;return o}
/* go: called once it is ready, without holding up the page while the phone builds it */
function xGl(go?){if(XGL!==null){if(go){go()}return XGL}var c=document.createElement('canvas'),g=c.getContext('webgl2',{premultipliedAlpha:true,antialias:false,depth:false});if(!g){XGL=false;if(go){go()}return false}
  function up(go?){function sh(t,s){var k=g.createShader(t);g.shaderSource(k,s);g.compileShader(k);g.attachShader(P,k)}var P=g.createProgram();sh(g.VERTEX_SHADER,'#version 300 es\nuniform vec2 S;out vec2 p;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;p=v*S;gl_Position=vec4(v.x*2.-1.,1.-v.y*2.,0,1);}');sh(g.FRAGMENT_SHADER,XFS);g.linkProgram(P);if(!go){fin(P);return}var X=g.getExtension('KHR_parallel_shader_compile'),t=performance.now();
    (function wait(){if(X&&performance.now()-t<4000&&!g.getProgramParameter(P,X.COMPLETION_STATUS_KHR)){setTimeout(wait,30);return}fin(P);go()})()}
  function fin(P){if(!g.getProgramParameter(P,g.LINK_STATUS)){if(!g.isContextLost()){XGL=false}return}g.useProgram(P);
    var u: any={};['S','G','F','D','N','K'].forEach(function(k){u[k]=g.getUniformLocation(P,k)});g.uniform1i(u.N,1);g.pixelStorei(g.UNPACK_ALIGNMENT,1);
    [1,0].forEach(function(i){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);if(!i){[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T].forEach(function(w){g.texParameteri(g.TEXTURE_2D,w,g.CLAMP_TO_EDGE)})}else{g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,512,512,0,g.RGBA,g.UNSIGNED_BYTE,xNoiseTex())}});XGL={c:c,g:g,u:u}}
  XGL=false;up(go);
  /* iPhone drops it when the app goes to the background: build it again and repaint */
  c.addEventListener('webglcontextlost',function(e){e.preventDefault()});c.addEventListener('webglcontextrestored',function(){up();for(var k in XSN){XSN[k].dirty=true}CARDS.forEach(function(q){if(q.xs){q.xs.dirty=true}})});return XGL}
var XBLURT: any=null;
function xBlur(a,o,W,H){var t=XBLURT;if(!t||t.length!==a.length){t=XBLURT=new Float32Array(a.length)}var x,y,i,L=W*H;for(y=0;y<H;y++){for(x=0;x<W;x++){i=y*W+x;t[i]=(6*a[i]+4*(a[x?i-1:i]+a[x<W-1?i+1:i])+a[x>1?i-2:i]+a[x<W-2?i+2:i])/16}}for(i=0;i<L;i++){o[i]=(6*t[i]+4*(t[i<W?i:i-W]+t[i+W<L?i+W:i])+t[i<2*W?i:i-2*W]+t[i+2*W<L?i+2*W:i])/16}}
/* and sometimes it never gives it back: after a second and a half the painter is built afresh. Until then the page stays marked as unpainted */
var XLOST=0;
function xLost(S){S.dirty=true;XLOST=XLOST||performance.now();if(performance.now()-XLOST>1500){XLOST=0;XGL=null}}
/* career mode covers the whole app: the snow under it rests, and a finger there doesn't touch it */
function xCover(){var c=$('career');return!!c&&!c.hidden}
function xPaint(S){var w=Math.round(S.w*XRES),h=Math.round(S.h*XRES),L=xGl(),g=L&&L.g,k,i;if(g&&g.isContextLost()){xLost(S);return}XLOST=0;if(S.c.width!==w||S.c.height!==h){/* resizing a canvas empties it, and a phone may show that frame: draw a new one and leave the old in place until it is up */if(S.up){var was=S.c;S.c=was.cloneNode();was.after(S.c);setTimeout(function(){was.remove()},90)}S.up=true;S.c.width=w;S.c.height=h}k=S.c.getContext('2d');
  if(!L){var t=S.lo||(S.lo=document.createElement('canvas'));t.width=S.W;t.height=S.H;var q=t.getContext('2d'),m=q.createImageData(S.W,S.H);for(i=0;i<S.d.length;i++){m.data[i*4]=240;m.data[i*4+1]=246;m.data[i*4+2]=253;m.data[i*4+3]=245*xSt((S.d[i]-.2)/.4)}q.putImageData(m,0,0);k.clearRect(0,0,w,h);k.imageSmoothingQuality='high';k.drawImage(t,0,0,w,h);return}
  if(L.c.width<w||L.c.height<h){L.c.width=Math.max(w,L.c.width);L.c.height=Math.max(h,L.c.height)}g.viewport(0,L.c.height-h,w,h);var n=S.d.length,A=S.b1,B,C;if(!A||A.length!==n){A=S.b1=new Float32Array(n);S.b2=new Float32Array(n);S.b3=new Float32Array(n*3)}B=S.b2;C=S.b3;xBlur(S.d,A,S.W,S.H);xBlur(A,B,S.W,S.H);for(i=0;i<n;i++){C[i*3]=A[i]}xBlur(B,B,S.W,S.H);for(i=0;i<n;i++){C[i*3+2]=B[i];B[i]=Math.min(1,A[i])+.55*Math.max(0,Math.min(1.8,A[i]-1))}xBlur(B,B,S.W,S.H);xBlur(B,B,S.W,S.H);xBlur(B,B,S.W,S.H);for(i=0;i<n;i++){C[i*3+1]=B[i]}g.texImage2D(g.TEXTURE_2D,0,g.RGB16F,S.W,S.H,0,g.RGB,g.FLOAT,C);g.uniform2f(L.u.S,S.w,S.h);g.uniform1f(L.u.K,XLN);g.uniform2f(L.u.G,S.W,S.H);var f=S.sr||[0,0];g.uniform3f(L.u.F,f[0],f[1],(S.sf||0)*S.X);g.drawArrays(g.TRIANGLES,0,3);
  k.globalCompositeOperation='copy';k.drawImage(L.c,0,0,w,h,0,0,w,h);k.globalCompositeOperation='source-over'}
/* soft round pictures for everything in the air: a ball of snow lit from the top left, a wisp of powder, a flake out of focus */
var XSP=null;
function xSpr(){if(XSP){return XSP}function mk(st,x,y){var c=document.createElement('canvas');c.width=c.height=48;var g=c.getContext('2d'),r=g.createRadialGradient(x,y,1,24,24,23);st.forEach(function(s){r.addColorStop(s[0],s[1])});g.fillStyle=r;g.fillRect(0,0,48,48);return c}
  XSP={ball:mk([[0,'#fff'],[.6,'#fffdf6'],[.86,'#d5dccd'],[.94,'rgba(190,202,186,.9)'],[1,'rgba(190,202,186,0)']],17,15),wisp:mk([[0,'rgba(255,255,255,.5)'],[.4,'rgba(248,252,255,.24)'],[1,'rgba(240,247,255,0)']],24,24),flake:mk([[0,'#fff'],[.5,'rgba(255,255,255,.85)'],[1,'rgba(255,255,255,0)']],24,24)};return XSP}
/* o: root() the page to read, reg() where the snow lies, cov how much of it fills up in the end, host a pull-down card */
function xClip(){var e=$('xclip');if(!e){e=document.createElement('div');e.id='xclip';if(xStill()){e.className='now'}document.body.appendChild(e)}return e}
class Snow {
  [key: string]: any;
  constructor(o){Object.assign(this,o);this.seen={};this.sk=0;this.c=document.createElement('canvas');this.c.className='xsnow'+(o.host?' xin':'');(o.host||(o.z?document.body:xClip())).appendChild(this.c);if(o.z){this.c.style.cssText='position:fixed;z-index:'+o.z}}
  size(){var r=this.reg();if(r.width<40||r.height<40){return false}var w=Math.round(r.width),h=Math.round(r.height),t=Math.round(r.top);this.top=this.host||this.bar?0:Math.max(0,Number.parseFloat(getComputedStyle(document.querySelector('.top')).paddingTop)-10);if(!this.host&&t!==this.t){this.t=t;this.c.style.top=t+'px'}if(w===this.w&&h===this.h){return true}
    this.w=w;this.h=h;var X=this.X=Math.max(2,Math.sqrt(w*h/60000)),W=this.W=Math.ceil(w/X),H=this.H=Math.ceil(h/X);this.sig='';this.sf=0;if(!this.host){this.c.style.left=Math.round(r.left)+'px';this.c.style.width=w+'px';this.c.style.height=h+'px'}
    this.pat();
    this.d=new Float32Array(W*H);this.zones();this.d=this.cap.map(function(v){return v*(XOPEN?1:.75)});this.dirty=true;return true}
  /* where the drifts lie: different every time */
  pat(){var W=this.W,H=this.H,k=2/this.X;
    this.n=xNoise(W,H,3);var b1=xNoise(W,H,24*k),b2=xNoise(W,H,13*k);this.b=b1.map(function(v,i){return v*.88+b2[i]*.12});this.z=xTally(this.b);this.v=xNoise(W,H,30*k);this.e=xNoise(W,H,15*k);this.lims();
    var q=xNoise(W,H,8*k),lo=1,hi=0,bt=0;q.forEach(function(v){lo=Math.min(lo,v);hi=Math.max(hi,v)});this.b.forEach(function(v){bt=Math.max(bt,v)});/* loose at the rim, firm in the middle, so a drift shrinks instead of getting holes */var B=this.b,L=this.lim;this.k=q.map(function(v,i){return .5*(v-lo)/(hi-lo)+.5*Math.max(0,Math.min(1,(B[i]-L)/(bt-L)))});}
  /* how far the drifts reach. Two higher levels stand on the first, and between the drifts lies a dusting, thicker in some places than others */
  lims(){var z=this.z,A=XAM,C=this.cov*(.16+.84*A);this.lim=xCut(z,C);this.l2=xCut(z,C*(.5+.2*A));this.l3=xCut(z,C*(.2+.18*A));}
  fresh(){if(this.W){this.pat();this.zones();var c=this.cap,d=this.d;for(var i=0;i<d.length;i++){if(c[i]<.1&&d[i]>c[i]){d[i]=c[i]}}this.dirty=true}}
  box(r){var T=this.c.getBoundingClientRect(),k=this.W/T.width,j=this.H/T.height;return[(r.left-T.left)*k,(r.top-T.top)*j,(r.right-T.left)*k,(r.bottom-T.top)*j]}
  /* back to the screen, for the bits that fly off */
  at(x,y){var T=this.c.getBoundingClientRect();return[T.left+x/this.W*T.width,T.top+y/this.H*T.height]}
  zones(same?){var Z=this.warm(),g=Z.map(function(z){return Math.round(z[0].left/2)+','+Math.round(z[0].top/2)+','+Math.round(z[0].width/2)+','+Math.round(z[0].height/2)}).join();var K=this.skins();g+=K.map(function(z){return Math.round(z[0].left/2)+'.'+Math.round(z[0].top/2)}).join();if(same&&g===this.sig){return}this.sig=g;this.hot=true;var W=this.W,H=this.H,X=this.X,s=this,m=new Float32Array(W*H),w0=new Float32Array(W*H).fill(1),b=this.b,i,x,y;
    if(!this.bar){for(i=0;i<m.length;i++){m[i]=Math.max(this.dust*(.75+1.1*this.v[i]),.95*xSt((b[i]-this.lim)/.2+.35))}
    /* drifts along the rail of a table, the edge of a card, and above the bar */
    (this.host?[this.c]:[].filter.call(this.root().querySelectorAll('.tbl,.laywrap'),function(e){return e.offsetWidth})).forEach(function(e){var q=s.box(e.getBoundingClientRect()),lo=s.host?4:7,O=s.host?0:20/X,x0=Math.max(0,Math.trunc(q[0]-O)),x1=Math.min(W,q[2]+O);for(y=Math.max(0,Math.trunc(q[1]-O));y<Math.min(H,q[3]+O);y++){for(x=x0;x<x1;x++){i=y*W+x;var u=Math.max(q[0]-x,0,x+1-q[2]),v=Math.max(q[1]-y,0,y+1-q[3]),d=Math.min(x-q[0],y-q[1],q[2]-1-x,q[3]-1-y)*X;m[i]=Math.max(m[i],xSt(u||v?1.3-Math.hypot(u,v)*X/(1+19*b[i]*b[i]*(.3+.7*XAM)):1.3-d/(lo+(s.host?14:26)*b[i]*(.15+.85*XAM))))}}});
    /* ragged at the sides, and only dusted behind the phone's own clock */
    if(!this.host){for(y=0;y<H;y++){for(x=0;x<W;x++){i=y*W+x;var ed=Math.min(x,W-1-x)*X/(4+44*b[i]),tp=(y*X-this.top)/(1+13*b[i]);if(ed<1.2){m[i]*=xSt(ed-.1)}if(this.top&&tp<1.2){m[i]=Math.max(this.dust*.8,m[i]*xSt(tp-.1))}}}}
    if(!this.host){for(y=Math.max(0,H-Math.ceil(22/X));y<H;y++){for(x=0;x<W;x++){i=y*W+x;m[i]=Math.max(m[i],xSt(1.25-(H-1-y)*X/(4+16*b[i])))}}}
    }
    /* thin near words and numbers, deep where there is nothing to read */
    var far=new Float32Array(W*H).fill(1),FR=24/X;Z.forEach(function(z){var q=s.box(z[0]),hx=(q[2]-q[0])/2,hy=(q[3]-q[1])/2,cx=(q[0]+q[2])/2,cy=(q[1]+q[3])/2;for(var y=Math.max(0,Math.floor(cy-hy-FR)),y1=Math.min(H,cy+hy+FR);y<y1;y++){for(var x=Math.max(0,Math.floor(cx-hx-FR)),x1=Math.min(W,cx+hx+FR);x<x1;x++){var e=Math.hypot(Math.max(0,Math.abs(x+.5-cx)-hx),Math.max(0,Math.abs(y+.5-cy)-hy))/FR,i=y*W+x;if(e<far[i]){far[i]=e}}}});
    for(i=0;i<m.length;i++){if(m[i]>.3){m[i]*=1+xSt((far[i]-.3)/.5)*(.8*xSt((b[i]-this.l2)/.13+.5)+.8*xSt((b[i]-this.l3)/.12+.5))}}
    /* buttons, switches, cards and chips keep clear, but here and there the snow has crept a little way over an edge, on any side */
    K.forEach(function(z){var q=s.box(z[0]),hx=(q[2]-q[0])/2,hy=(q[3]-q[1])/2,cx=(q[0]+q[2])/2,cy=(q[1]+q[3])/2,R=Math.min(z[1]/X,hx,hy),f=z[2],F=(f+z[3])/X,o=z[4]||0,x1=Math.min(W,cx+hx+F),y1=Math.min(H,cy+hy+F);
      for(var y=Math.max(0,Math.floor(cy-hy-F));y<y1;y++){for(var x=Math.max(0,Math.floor(cx-hx-F));x<x1;x++){var D=xSdf(x,y,cx,cy,hx,hy,R)*X,i=y*W+x,a=z[3]*(s.e[(i+o)%s.e.length]-.62+.16*XAM)/.3,c=a>0?.95*xSt((a-Math.abs(D))/7+.3):0,v=D<=0?0:xSt(D/f);if(D<f+z[3]){m[i]=Math.max(m[i]*v,c);w0[i]=Math.max(w0[i]*v,c>.3?1:0)}}}});
    Z.forEach(function(z){var q=s.box(z[0]),g=z[1]/X,f=((z[3]===undefined?5:z[3])+5)/X,hx=(q[2]-q[0])/2+g,hy=(q[3]-q[1])/2+g,cx=(q[0]+q[2])/2,cy=(q[1]+q[3])/2,R=Math.min((z[2]||12)/X,hx,hy),x1=Math.min(W,cx+hx+f),y1=Math.min(H,cy+hy+f);
      for(var y=Math.max(0,Math.floor(cy-hy-f));y<y1;y++){for(var x=Math.max(0,Math.floor(cx-hx-f));x<x1;x++){var e=xSdf(x,y,cx,cy,hx,hy,R);if(e<f){var v=e<=0?0:xSt(.12+.88*e/f);m[y*W+x]*=v;w0[y*W+x]*=v}}}});this.cap=m;this.w0=w0}
  /* words, icons, buttons, and whatever lies on the table */
  warm(){var z: any[][]=[],R=this.c.getBoundingClientRect(),root=this.root(),els=[root].concat(this.bar||this.host?[]:xHead()),ws=els.map(function(e){return document.createTreeWalker(e,4)}),n,r=document.createRange();function on(q){return q.width&&q.bottom>R.top&&q.top<R.bottom&&q.right>R.left&&q.left<R.right}
    ws.forEach(function(w){while((n=w.nextNode())){if(!n.data.trim()){continue}r.selectNodeContents(n);var q=r.getBoundingClientRect();if(on(q)&&n.parentNode.checkVisibility({visibilityProperty:true})){z.push([q,2])}}});
    els.forEach(function(E){E.querySelectorAll('svg,img,input,.mini,.pin,.cs button,.stp>*,.bdg,#psheet button:not(.pbx),#chart,.rch,.rtog button,.sw,.tipk,.ptbar').forEach(function(e){if(e.querySelector('text')&&e.id==='tsvg'||e.closest('.chips button,.stk,.chw,.ch3s,.card')){return}var q=e.getBoundingClientRect();if(on(q)&&e.checkVisibility({visibilityProperty:true})){z.push([q,0,e.matches('button')?12:5,2])}})});
    
    /* your seat's label is drawn by the stylesheet, so it has no text to find */
    if(root.contains($('mine'))&&$('mine').dataset.lab){var M=$('mine').getBoundingClientRect(),zf=M.width/$('mine').offsetWidth;z.push([{left:M.left+10*zf,top:M.top+5*zf,right:M.left+(10+6.3*$('mine').dataset.lab.length)*zf,bottom:M.top+19*zf,width:6.3*$('mine').dataset.lab.length*zf,height:14*zf},3])}
    return z}
  /* what lies on the table or stands out from it: [where, corner radius, gap, how far the snow may creep over, shift in the pattern] */
  skins(){var z=[],R=this.c.getBoundingClientRect();if(this.host){return z}for(var k in this.seen){var o=this.seen[k],w=o.b[2]-o.b[0];z.push([{left:o.b[0],top:o.b[1],right:o.b[2],bottom:o.b[3]},o.t==='o'?99:5,6,o.t==='o'?w*.18:w*.34,o.n])}
    (this.bar?[document.querySelector(this.bar)]:[].concat.apply([],[this.root()].concat(xHead()).map(function(E){return[].slice.call(E.querySelectorAll('.btn,.pls,.seg,.chips button,#wal,#scard,#hold'))})).concat(LZ.matches?xHead()[1]:[])).forEach(function(e){var q=e.getBoundingClientRect();if(q.width&&q.bottom>R.top&&q.top<R.bottom&&e.checkVisibility({visibilityProperty:true})){if(e.matches('#wal,#scard,#hold')){z.push([q,e.id==='hold'?999:9,3,9]);return}z.push([q,e.matches('.chips button')?99:e.matches('.nav')&&!LZ.matches?0:12,5,e.matches('.chips button')?9:15])}});return z}
  /* cards, chips and landed numbers dig themselves a space */
  sync(){if(!this.size()){return}var s=this,now={},R=this.c.getBoundingClientRect(),root=this.root(),old=Object.keys(s.seen).map(function(q){return s.seen[q]}).filter(function(o){return o.t==='o'});function add(e,t){var r=e.getBoundingClientRect(),k=t+Math.round(r.left/5)+','+Math.round(r.top/5)+','+Math.round(r.width/5),o=s.seen[k];if(!r.width||r.bottom<R.top||r.top>R.bottom||!e.checkVisibility({visibilityProperty:true})||!o&&e.getAnimations().some(function(a){return a.playState==='running'})){return}
      if(!o){var was=t==='o'&&old.find(function(q){return Math.abs(q.b[0]+q.b[2]-r.left-r.right)<6&&Math.abs(q.b[3]-r.bottom)<9});if(was){was.kept=true}else{s.dig(r,t==='o')}o={t:t,n:was?was.n:rnd(9999)}}o.b=[r.left,r.top,r.right,r.bottom];now[k]=o}
    if(!this.host&&!this.bar){root.querySelectorAll('.card').forEach(function(e){add(e,'c')});root.querySelectorAll('.stk,.chw,.ch3s,.rball,.rhead .hist span[class],#tchips circle').forEach(function(e){if(!e.parentNode.closest('.chw,.ch3s')){add(e,'o')}})}
    var gone=[];for(var q in s.seen){if(!now[q]){gone.push(s.seen[q])}}if(Date.now()-(s.haulAt||0)>=1500){gone.forEach(function(o){if(o.t==='o'&&!o.kept){s.jolt(o.b)}})}this.seen=now;this.zones(1)}
  /* where it may no longer lie it melts away in a moment, never in one frame */
  ease(dt){if(!this.hot||!this.W){return}var d=this.d,c=this.cap,w0=this.w0,h=false;for(var i=0;i<d.length;i++){if(d[i]>.02&&c[i]<d[i]-.02&&w0[i]<.3){d[i]=Math.max(c[i],d[i]-dt*5);h=true}}this.hot=h;this.dirty=true}
  dig(r,c){if(!this.W){return}var b=this.box(r),W=this.W,H=this.H,R=16/this.X,hit=0,hx=(b[2]-b[0])/2+1.5,hy=(b[3]-b[1])/2+1.5,cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,q=c?Math.min(hx,hy):4;for(var y=Math.max(0,Math.floor(cy-hy-R));y<Math.min(H,cy+hy+R);y++){for(var x=Math.max(0,Math.floor(cx-hx-R));x<Math.min(W,cx+hx+R);x++){
      var e=xSdf(x,y,cx,cy,hx,hy,q),i=y*W+x;if(e<1){hit+=this.d[i];this.d[i]=0}else if(e<R&&this.d[i]>.15){this.d[i]=Math.min(Math.max(1.35,this.d[i]),this.d[i]*Math.min(1,e/3)+.4*Math.sin(Math.PI*(e-1)/(R-1)))}}}
    if(hit>4){xPuff((r.left+r.right)/2,(r.top+r.bottom)/2,Math.min(16,4+hit/10),(r.right-r.left)/2,(r.bottom-r.top)/2)}this.dirty=true}
  /* whatever pushes through keeps the snow it moves: it goes in front and to the sides, and piles up */
  brush(px,py,rad,dx,dy){if(!this.W){return 0}var b=this.box({left:px,top:py,right:px,bottom:py}),W=this.W,H=this.H,d=this.d,w0=this.w0,cx=b[0],cy=b[1],R=rad/this.X,Q=9/this.X,l=Math.hypot(dx||0,dy||0),ux=l?dx/l:0,uy=l?dy/l:0,hit=0,sw=0,ring=[],x0=Math.max(0,Math.floor(cx-R-Q)),x1=Math.min(W,cx+R+Q+1);
    for(var y=Math.max(0,Math.floor(cy-R-Q));y<Math.min(H,cy+R+Q+1);y++){for(var x=x0;x<x1;x++){var e=Math.hypot(x-cx,y-cy),i=y*W+x;if(e<R){var z=d[i]*xSt((e/R-.78)/.6);hit+=d[i]-z;d[i]=z}else if(e<R+Q&&w0[i]>.5){var g=(x-cx)/e*ux+(y-cy)/e*uy,f=(l?Math.max(0,.3+g):.6)*Math.sin(Math.PI*(e-R)/Q);sw+=f;ring.push(i,f)}}}
    if(hit>.5&&sw){var q=hit*.85/sw;for(var j=0;j<ring.length;j+=2){i=ring[j];d[i]=Math.min(2.9,d[i]+Math.min(.5,q*ring[j+1]))}}
    if(hit>6){xPuff(px+ux*rad,py+uy*rad,2,8,8)}if(hit){this.act=.9;this.dirty=true}return hit}
  /* a heap too steep to stand slides outwards */
  slump(dt){if((this.act||0)<=0){return}this.act-=dt;var moved=false,c=this.cap,d=this.d,W=this.W,w0=this.w0,L=W*(this.H-1)-1,N=[1,-1,W,-W];for(var i=W+1;i<L;i++){var v=d[i];if(v>1.04&&v>c[i]+.1){var q=(v-Math.max(1,c[i]))*.16;for(var j=0;j<4;j++){var k=i+N[j];if(d[k]<v-.12&&w0[k]>.5){d[k]+=q;d[i]-=q;moved=true}}}}if(moved){this.dirty=true}}
  /* a chip picked up only disturbs the snow right around it */
  jolt(r){xPuff((r[0]+r[2])/2,(r[1]+r[3])/2,5,(r[2]-r[0])/2,(r[3]-r[1])/2);var b=this.box({left:r[0]-9,top:r[1]-9,right:r[2]+9,bottom:r[3]+9}),W=this.W;for(var y=Math.max(0,Math.trunc(b[1]));y<Math.min(this.H,b[3]);y++){for(var x=Math.max(0,Math.trunc(b[0]));x<Math.min(W,b[2]);x++){var i=y*W+x;this.d[i]*=.55+.5*this.n[i]}}this.act=.9;this.dirty=true}
  /* the table is cleared: the dealer's stack of cards or pile of chips ploughs its way off */
  haul(path,sec,r){if(xStill()||!this.W){return}var p=path(0);this.haulAt=Date.now();this.dr=(this.dr||[]).concat({x:p[0],y:p[1],p:path,s:sec,t:0,r:Math.max(8,Math.min(30,r))})}
  /* movement shakes it loose in clumps. The more it has just moved, the more comes off */
  shake(f,r,top?){if(!this.W){return}this.sk=Math.max(this.sk,Math.min(top||.8,this.sk+f));var W=this.W,H=this.H,b=r?this.box(r):[0,0,W,H],n=0;for(var y=Math.max(0,Math.trunc(b[1]));y<Math.min(H,b[3]);y++){for(var x=Math.max(0,Math.trunc(b[0]));x<Math.min(W,b[2]);x++){var i=y*W+x;var e=(this.k[i]-this.sk)/.13;if(this.d[i]&&e<1){if(e<0&&this.d[i]>.5&&Math.random()<.02&&n++<18){var p=this.at(x,y);xPuff(p[0],p[1],1,3,3,1)}this.d[i]=Math.min(this.d[i],xSt(e)*Math.max(1,this.cap[i]))}}}this.dirty=true}
  /* a pulled card pushes the snow down in front of it */
  plow(r,down){if(!this.W){return}this.unplow();var b=this.box(r),W=this.W,H=this.H,d=this.d,x0=Math.max(0,Math.trunc(b[0])),x1=Math.min(W,Math.ceil(b[2])),yb=b[3],F=14/this.X,hit=0,R=[];for(var y=Math.max(0,Math.trunc(b[1]));y<Math.min(H,yb+F);y++){for(var x=x0;x<x1;x++){var i=y*W+x;if(y<yb){if(d[i]>.2){hit++}d[i]=0}else if(down){var v=1.2*Math.sin(Math.PI*(1-(y-yb)/F)*.8)*(.55+.6*this.b[i])*xSt(Math.min(x-x0,x1-x)/F+.1);if(v>d[i]){R.push(i,d[i]);d[i]=v}}}}this.rg=R;
    if(hit>20){xPuff((r.left+r.right)/2,r.bottom,Math.min(9,hit/60),(r.right-r.left)/2,4)}this.dirty=true}
  /* the ridge travels with the card: it is lifted before each step, and gone once the card stops or turns back */
  unplow(){var R=this.rg;if(!R||!R.length){return}for(var j=0;j<R.length;j+=2){this.d[R[j]]=Math.min(this.d[R[j]],R[j+1])}this.rg=null;this.dirty=true}
  /* a list scrolls and its snow goes with it, losing a little. What leaves at one end comes in at the other, and the drift along the bar stays put */
  shift(r,dy){if(!this.W){return}this.sf=(this.sf||0)+dy/this.X;var n=Math.trunc(this.sf),b=this.box(r);b[3]=Math.min(b[3],this.H-Math.ceil(24/this.X));this.sr=[b[1]*this.X,b[3]*this.X];this.dirty=true;if(!n){return}this.sf-=n;var W=this.W,H=this.H,x0=Math.max(0,Math.trunc(b[0])),x1=Math.min(W,Math.trunc(b[2])),y0=Math.max(0,Math.trunc(b[1])),y1=Math.min(H,Math.trunc(b[3])),o=this.d.slice();for(var y=y0;y<y1;y++){for(var x=x0;x<x1;x++){var q=y+n;q=y0+((q-y0)%(y1-y0)+y1-y0)%(y1-y0);this.d[y*W+x]=o[q*W+x]}}this.hot=true;this.shake(Math.min(.03,Math.abs(dy)/2400),r)}
  grow(dt){if(!this.W||Date.now()<XHOLD){return}if(!this.mv){this.sk=Math.max(0,this.sk-dt*20)}var d=this.d,c=this.cap,h=false;for(var i=0;i<d.length;i++){if(d[i]<c[i]){d[i]=Math.min(c[i],d[i]+dt*(.4+1.2*this.n[i])*(.6+c[i]*.8));h=true}else if(d[i]>c[i]+.001){d[i]=Math.max(c[i],d[i]-dt*3.2);h=true}}if(h){this.dirty=true}}
  draw(){if(this.dirty&&this.W){this.dirty=false;xPaint(this);if(!this.bar&&!this.host){xClip().classList.add('on')}}}
  mvs(p,v){this.c.style[p]=v}
  tick(dt){var me=this;this.dr=(this.dr||[]).filter(function(o){o.t+=dt/o.s;var u=Math.min(1,o.t),q=o.p(u),x=q[0],y=q[1],dx=x-o.x,dy=y-o.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/7));XV=[dx/dt*.35,dy/dt*.35];for(var i=1;i<=n;i++){me.brush(o.x+dx*i/n,o.y+dy*i/n,o.r,dx,dy)}XV=[0,0];o.x=x;o.y=y;return u<1})}
}
/* ---- bits in the air, over everything but popups */
var XV=[0,0],XHOLD=0;
function xPuff(x,y,n,rx,ry,big?){if(xStill()||XP.length>260){return}for(var i=0;i<n;i++){var a=Math.random()*6.3,v=40+Math.random()*80,c=Math.cos(a),s=Math.sin(a);XP.push({x:x+c*rx*.8,y:y+s*ry*.8,vx:c*v+XV[0],vy:s*v-40+XV[1],t:0,l:(big?.6:.38)+Math.random()*.35,s:big?1.6+Math.random()*2.6:.8+Math.random()*1.5});if(i%2===0){XP.push({w:1,x:x+c*rx*.7,y:y+s*ry*.7,vx:c*v*.8+XV[0]*.7,vy:s*v*.6-16+XV[1]*.7,g:14,t:0,l:.55+Math.random()*.5,s:6+Math.random()*8})}}}
function xCv(c,z){var e=document.createElement('canvas');e.className=c;e.style.zIndex=z;document.body.appendChild(e);return e}
function xFit(c,x?){var q=XRES,W=Math.round((innerWidth+(x||0))*q),H=Math.round(innerHeight*q),g=c.getContext('2d');if(c.width!==W||c.height!==H){c.width=W;c.height=H}g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,innerWidth+(x||0),innerHeight);return g}
function xAir(dt){if(!XP.length&&!XWH){if(XPON){xFit(XPAR);XPON=false}return}XPON=true;var g=xFit(XPAR);var P=xSpr();xWheelDraw(g,P);
  XP=XP.filter(function(p){p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;var k=Math.exp(-(p.w?3.4:1.5)*dt),u=p.t/p.l,z=p.w?p.s*(1+1.6*u):p.s*1.15;p.vx*=k;p.vy=p.vy*k+(p.g===undefined?230:p.g)*dt;if(u<1){g.globalAlpha=p.w?.8*(1-u):Math.min(1,2.5*(1-u));g.drawImage(p.w?P.wisp:P.ball,p.x-z,p.y-z,z*2,z*2)}return u<1});g.globalAlpha=1}
/* the wheel starts with snow on it and flings it off as it turns */
var XWH=null;
function xWheel(){if(xStill()||!xmOn()||$('wov').hidden){return}var P=[],f=SET.anim==='fast'?.55:1;for(var i=0;i<96;i++){var rim=i<66;P.push({a:Math.random()*6.283,r:rim?.86+Math.random()*.15:.3+Math.random()*.4,s:rim?3.5+Math.random()*4:3+Math.random()*3.5,b:Math.random()*6.3,t:(.35+Math.random()*1.5)*f})}XWH={P:P,t0:performance.now()}}
function xWheelDraw(g,P){if(!XWH){return}var r=document.querySelector('.wb').getBoundingClientRect(),R=r.width/2,cx=r.left+R,cy=r.top+R,m=new DOMMatrix(getComputedStyle($('wheel')).transform),w=Math.atan2(m.b,m.a),t=(performance.now()-XWH.t0)/1000;if(!R||$('wov').hidden){XWH=null;return}
  XWH.P=XWH.P.filter(function(p){var a=p.a+w,x=cx+Math.cos(a)*p.r*R,y=cy+Math.sin(a)*p.r*R;if(t>p.t){var v=200+Math.random()*220,o=70+Math.random()*130;for(var i=0;i<3;i++){XP.push({x:x+Math.random()*5,y:y+Math.random()*5,vx:-Math.sin(a)*v+Math.cos(a)*o+Math.random()*40,vy:Math.cos(a)*v+Math.sin(a)*o+Math.random()*40,g:330,t:0,l:.7+Math.random()*.5,s:p.s*(.25+Math.random()*.3)})}XP.push({w:1,x:x,y:y,vx:-Math.sin(a)*v*.7,vy:Math.cos(a)*v*.7,g:20,t:0,l:.7,s:9});return false}
    p.x=x;p.y=y;p.w=a;return true});XWH.P.forEach(function(p){[[p.b+2.4,.9,.62],[p.b,.95,.78],[0,0,1.05]].forEach(function(q){var X=p.x+Math.cos(q[0]+p.w)*q[1]*p.s,Y=p.y+Math.sin(q[0]+p.w)*q[1]*p.s,z=p.s*q[2]*1.1;g.drawImage(P.ball,X-z,Y-z,z*2,z*2)})});if(!XWH.P.length){XWH=null}}
/* ---- the flakes coming down */
function xFall(dt){if(xStill()){if(XFL.length){XFL=[];xFit(XFC)}return}var g=xFit(XFC),P=xSpr();while(XFL.length<38){var z=Math.random();XFL.push({x:Math.random()*innerWidth,y:Math.random()*innerHeight,z:z,o:Math.random()*6,w:.6+Math.random()*.9})}
  XL2+=dt;var wd=Math.sin(XL2*.31)*9+Math.sin(XL2*.83)*5;XFL.forEach(function(f){var n=f.z>.9,s=n?4.5+f.z*2:1+f.z*1.7;f.o+=dt*f.w;f.y+=(20+38*f.z)*dt;f.x+=(wd*(.4+f.z)+Math.cos(f.o)*11)*dt;if(f.y>innerHeight+8){f.y=-8;f.x=Math.random()*innerWidth}if(f.x<-10){f.x=innerWidth+8}else if(f.x>innerWidth+10){f.x=-8}g.globalAlpha=n?.3:.5+.42*f.z;g.drawImage(P.flake,f.x-s,f.y-s,s*2,s*2)});g.globalAlpha=1}
var XL2=0;
/* ---- the pages */
/* one layer from the top of the screen to the bar: the header lies under the same snow as the table */
function xHead(){return LZ.matches?[document.querySelector('.top'),document.querySelector('.nav')]:[document.querySelector('.top')]}
function xReg(){var n=document.querySelector('.nav').getBoundingClientRect(),b=LZ.matches?innerHeight:n.top;return{left:-28,top:0,width:innerWidth+56,height:b}}
function xKey(){return NAV.v==='hist'?'hist':NAV.g+NAV.v}
function xPage(){var k=xKey();if(!XSN[k]){XSN[k]=new Snow({root:function(){return NAV.v==='hist'?$('hist'):curPanel()||$('s_bp')},reg:xReg,dust:k==='rlplay'?.12:.2,cov:{bjplay:.74,rlplay:.62,hist:.7}[k]||.7})}return XSN[k]}
/* the bottom bar, upright only: snow just creeps over its edge */
function xBars(){if(!XBARS.length){XBARS=[new Snow({bar:'.nav',z:31,root:function(){return document.querySelector('.nav')},reg:function(){var b=document.querySelector('.nav').getBoundingClientRect();return{left:0,top:b.top-16,width:innerWidth,height:LZ.matches?0:innerHeight-b.top+16}},dust:0,cov:.3})]}return XBARS}
function xSheet(c){if(!c.xs){var e=c===PSC?$('psheet'):$('csheet');c.xs=new Snow({host:e,root:function(){return e},reg:function(){return{left:0,top:0,width:e.offsetWidth,height:e.offsetHeight}},dust:0,cov:.34})}return c.xs}
function xSync(){[0,330].forEach(function(t){setTimeout(function(){if(xmOn()&&!xPage().mv){xPage().sync()}},t)})}
/* another page or game: its own snow, a bit shaken by the move */
function xTurn(){var k=xKey(),was=XCUR;if(k===XCUR){return}if(was){XOPEN=false}if(XSN[XCUR]){XSN[XCUR].gone=Date.now()}XCUR=k;for(var q in XSN){XSN[q].c.style.display=q===k&&xmOn()?'':'none'}var S=xPage();S.c.style.display=xmOn()?'':'none';S.mvs('transition','');S.mvs('transform','');S.mvs('opacity','');S.mv=false;if(S.gone&&S.W&&Date.now()-S.gone>3e3){S.fresh();var c0=S.cap;S.d=S.d.map(function(v,i){return Math.min(v,c0[i])})}S.sync();if(S.gone){S.grow(Math.min(1,(Date.now()-S.gone)/18e3+.35))}if(was){S.shake(.25)}S.dirty=true}
function xSlide(S,x){var l=S.lx||0,f=Math.abs(x-l);S.mv=true;S.lx=x;S.mvs('transition','none');S.mvs('transform','translateX('+x+'px)');XV=[Math.max(-420,Math.min(420,(x-l)*22)),0];S.shake(f/700,null,.5);XV=[0,0]}
var XL=0,XG=0,XY=0,XCP=0;
(function(){XFC=xCv('xair',21);XPAR=xCv('xair',78);var od=0;
  function loop(n){if(!xmOn()){XRUN=false;return}requestAnimationFrame(loop);if(document.hidden||n-XL<12){return}var dt=Math.min(.1,(n-XL)/1000);XL=n;xAir(dt);if(!$('shop').hidden||xCover()){return}od+=dt;if(od>.03){xFall(od);od=0}var S=xPage();
    /* a phone that can't keep up gets a coarser picture, not a jerky one */
    xAvaRun(dt);if(S.dirty||XP.length){XSL=XSL*.95+dt*.05;if(XSL>.036&&XRES>1){XRES=Math.max(1,XRES-.5);XSL=0;S.dirty=true}}S.ease(dt);if(!S.mv&&S.sk&&!XP.length){S.sk=Math.max(0,S.sk-dt)}if(Math.abs(CP-XCP)>.004){XCP=CP;var ch=$('cchip').getBoundingClientRect(),nv=document.querySelector('.nav'),cx=ch.left+ch.width/2;slid(nv,cx,ch.width/2+4);if(!LZ.matches&&!S.mv){S.brush(cx,nv.getBoundingClientRect().top-4,15)}}var pop=!$('xmod').hidden||!$('wov').hidden,up: any=null;
    CARDS.forEach(function(c){var X=c.xs;if(c.y>=1){if(c.xb){for(var u in XSN){XSN[u].unplow();XSN[u].fast=6}S.fresh()}c.xb=null;return}up=c;if(!X){X=xSheet(c)}if(!c.xb){var q=X.host.style,k=[q.transform,q.visibility];q.transform='none';q.visibility='visible';X.sync();X.ease(1);X.grow(.5);q.transform=k[0];q.visibility=k[1]}var r=X.host.getBoundingClientRect();if(c.xb===null||c.xb===undefined||Math.abs(r.bottom-c.xb)>.5){X.shake(c.xb?Math.min(.2,Math.abs(r.bottom-c.xb)/1500):0,null,.45);S.plow(r,!c.xb||r.bottom>c.xb);c.xb=r.bottom;c.rest=0}else if(++c.rest===2){S.unplow()}});
    var slow=n-XG>100,g=Math.min(1,(n-XG)/1000);if(slow){XG=n}
    xBars().forEach(function(B){if(slow&&n-(B.sy||0)>900){B.sy=n;B.sync()}if(!B.W){return}B.ease(dt);if(slow){B.grow(g/12)}B.draw()});
    if(up){if(up.xs.W){up.xs.ease(dt)}if(slow&&c0(up)){if(n-XY>700){XY=n;up.xs.sync()}up.xs.grow(g/16)}up.xs.draw();S.draw();return}
    if(pop){S.draw();return}
    S.tick(dt);S.slump(dt);if(slow&&!S.mv){if(n-XY>700){XY=n;S.sync()}S.grow(g/18*(S.fast>0?3:1));S.fast-=g}S.draw()}
  function c0(c){return c.y<.01&&c.rest>3}
  /* ---- everything that pushes it */
  hook('drawn',xSync);
  hook('shown',function(){if(xmOn()){xTurn();xSync()}});
  hook('bigWin',function(what){if(xmOn()){setTimeout(crackShow,what==='number'?1500:1700)}});
  hook('dealing',function(){CHRISTMAS.worn='';xCount('day')});
  hook('wheelTurns',xWheel);
  hook('celebrated',function(effect){if(effect==='snow'){xGust()}});
  hook('swept',function(path,sec,r){if(xmOn()){xPage().haul(path,sec,r)}});
  hook('dragged',function(el,d,can){if(!xmOn()){return}if(el===pgEl()){xSlide(xPage(),can?d:d*.25)}else{CARDS.forEach(function(c){if(c.y<1&&c.xs){c.xs.shake(Math.min(.03,Math.abs(d-(c.fd||0))/900),null,.4);c.fd=d}})}});
  hook('letGo',function(el){var S=xPage();if(el===pgEl()&&S.mv){S.lx=0;S.mvs('transition','transform .25s cubic-bezier(.2,.8,.3,1)');S.mvs('transform','');setTimeout(function(){S.mv=false;S.mvs('transition','');xSync()},270)}});
  /* the snow of one page slides out with it, and the next one's slides in */
  var turning=false;
  hook('leaving',function(el,dir){turning=xmOn()&&el===pgEl();if(!turning){return}var S=xPage(),w=Math.min(innerWidth,600),x=dir*-w*.6;xSlide(S,S.lx||0);S.shake(.15,null,.5);S.mvs('transition','transform .16s ease-in,opacity .16s');S.mvs('transform','translateX('+x+'px)');S.mvs('opacity',0);});
  hook('arrived',function(dir){if(!turning){return}turning=false;for(var k in XSN){XSN[k].lx=0;XSN[k].mv=false}var w=Math.min(innerWidth,600),N=xPage(),c=N.c;N.mvs('transition','none');N.mvs('transform','translateX('+dir*w*.45+'px)');N.mvs('opacity',0);N.mv=true;c.getBoundingClientRect();N.mvs('transition','transform .26s cubic-bezier(.2,.8,.3,1),opacity .2s');N.mvs('transform','');N.mvs('opacity','');setTimeout(function(){N.mvs('transition','');N.mv=false;N.lx=0;xSync()},300)});
  /* a finger leaves a trail, whatever else it is doing */
  function on(t){var h=t.closest&&t.closest('.hcard');if(h){return CARDS.map(function(c){return c.xs}).find(function(x){return x&&x.host===h})}return t.closest&&t.closest('#shop,#career,.cmod,.sheet,.tdrop,#tpan,.nav,#wov')?null:xPage()}
  /* a thumb or the rolling chip pushes the snow off the switch it slides on */
  function slid(e,x,w){var B=e.closest('.nav')&&!LZ.matches?xBars()[0]:xPage(),r=e.getBoundingClientRect();for(var y=r.top-4;y<r.bottom+5;y+=10){B.brush(x,y,Math.min(22,w))}}
  var f=null;addEventListener('pointerdown',function(e){f=xmOn()&&e.isPrimary!==false?{x:e.clientX,y:e.clientY,S:on(e.target),sl:e.target.closest&&e.target.closest('.seg,.pls,.nav'),t:0,id:e.pointerId}:null},true);
  addEventListener('pointermove',function(e){if(!f||e.pointerId!==f.id){return}if(f.sl){slid(f.sl,e.clientX,24)}if(!f.S){return}var dx=e.clientX-f.x,dy=e.clientY-f.y,d=Math.hypot(dx,dy);if(!f.m&&d<8){return}f.m=true;XV=[Math.max(-300,Math.min(300,dx*18)),Math.max(-300,Math.min(300,dy*18))];var n=Math.max(1,Math.ceil(d/8)),h=0;for(var i=1;i<=n;i++){h+=f.S.brush(f.x+dx*i/n,f.y+dy*i/n,17,dx,dy)}XV=[0,0];XHOLD=Date.now()+1600;xAngel(f.S);f.x=e.clientX;f.y=e.clientY;if(h>8&&Date.now()-f.t>90){f.t=Date.now();haptic('tick')}},true);
  ['pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(){f=null},true)});
  /* a tap knocks it off the thing you tapped; opening a day or a round shakes the list under it */
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button,[data-k]'),sl=b&&b.closest('.seg,.pls'),S=b&&xmOn()&&on(b);if(sl&&xmOn()){var c=b.getBoundingClientRect();slid(sl,c.left+c.width/2,c.width/2)}if(!S||!S.W){return}var r=b.getBoundingClientRect();if(!sl&&r.width*r.height<S.w*S.h*.35&&!b.closest('#mine,#lay,#tsvg,.seat')){S.dig(r)}
    var L=b.closest('#hlist');if(L){S.shake(.4,{left:r.left,right:r.right,top:r.top-6,bottom:S.c.getBoundingClientRect().bottom})}xSync()},true);
  document.addEventListener('scroll',function(e){var t=e.target;if(!xmOn()||!t.getBoundingClientRect){return}var S=on(t),y=t.scrollTop,d=y-(t._xy||0);t._xy=y;if(!S||!d||Math.abs(d)>400){return}var R=t.getBoundingClientRect();S.shift(R,d);S.zones()},true);
  addEventListener('resize',function(){setTimeout(xSync,120)});
  XSTART=function(){if(!XRUN){XRUN=true;XL=performance.now();requestAnimationFrame(loop)}}})();
/* the snow win effect lays some of it on the table */
function xGust(){if(!xmOn()){return}var S=xPage();if(S.W){for(var i=1;i<9;i++){setTimeout(function(){S.grow(.06)},i*220)}}}

/* ---- shake the phone and all the snow on the page slides off the bottom, bar and open card too. It starts to settle again after a few seconds */
var XAV=null,XAVT=0;
function xAva(){var S=xPage();if(XAV||!S.W||!xmOn()||WEL||!$('xmod').hidden||!$('wov').hidden||!$('shop').hidden||xCover()){return false}
  var L=[S].concat(xBars(),CARDS.filter(function(c){return c.y<1&&c.xs}).map(function(c){return c.xs})).filter(function(s){return s.W});if(!L.some(function(s){return!s.bar&&s.d.reduce(function(a,v){return a+(v>.42?1:0)},0)>s.d.length*.04})){return false}
  L.forEach(function(s){s.unplow();s.dr=[]});XHOLD=Date.now()+5000;XAVT=Date.now()+45e3;haptic('big');
  if(xStill()){L.forEach(xBare);xAvaWon()}else{XAV={L:L,t:0,y:0,s:SET.anim==='fast'?.45:.85}}return true}
function xBare(s){s.d.fill(0);s.dirty=true}
/* the whole layer gathers speed, throwing up powder along its top edge as it goes */
function xAvaRun(dt){if(!XAV){return}var A=XAV;A.t+=dt/A.s;var y=(innerHeight+40)*A.t*A.t;
  A.L.forEach(function(s){var n=Math.min(s.H,Math.round(y/s.X)-Math.round(A.y/s.X));if(n>0){s.d.copyWithin(n*s.W,0,(s.H-n)*s.W);s.d.fill(0,0,n*s.W);s.dirty=true}});
  XV=[0,Math.min(420,(y-A.y)/dt*.5)];for(var i=0;i<4;i++){xPuff(Math.random()*innerWidth,y+Math.random()*60,2,16,14,1)}XV=[0,0];A.y=y;
  if(A.t>=1){A.L.forEach(xBare);XAV=null;xAvaWon()}}
function xAvaWon(){if(!seasonSaved('christmas').ava){seasonSave('christmas','ava',1);badgeNow()}}
/* a shake is four hard pushes, each against the one before. Walking, or putting the phone down, is not */
var XSH={n:0,t:0,x:0,y:0,z:0},XSG=null;
function xMotion(e){if(document.hidden||!xmOn()||SET.xshk==='off'){return}var a=e.acceleration,g=e.accelerationIncludingGravity;
  if(!a||a.x===null){if(!g||g.x===null){return}if(!XSG){XSG={x:g.x,y:g.y,z:g.z}}['x','y','z'].forEach(function(k){XSG[k]+=(g[k]-XSG[k])*.1});a={x:g.x-XSG.x,y:g.y-XSG.y,z:g.z-XSG.z}}
  app.SHAKEOK=true;if(Math.hypot(a.x,a.y,a.z)<13){return}var now=Date.now(),late=now-XSH.t>600;if(!late&&a.x*XSH.x+a.y*XSH.y+a.z*XSH.z>=0){return}
  XSH={n:late?1:XSH.n+1,t:now,x:a.x,y:a.y,z:a.z};if(XSH.n>=4){XSH.n=0;xAva()}}
addEventListener('devicemotion',xMotion);
/* asks for motion, only ever from the switch in Settings or the popup */
function shkGet(){if(app.SHAKEOK||!shakeAsks()){return}window.DeviceMotionEvent.requestPermission().then(function(r){if(r==='granted'){app.SHAKEOK=true;syncUI();renderSet()}else{shkNo()}},shkNo)}
function shkNo(){SET.xshk='off';saveSet();syncUI();renderSet();var t=document.createElement('div');t.className='dtoast fmt';t.innerHTML=fmToast('No motion access. Reopen the app to try again','sad');document.body.appendChild(t);dtStack(t);setTimeout(function(){t.remove()},3200)}
document.addEventListener('click',function(e){var b=e.target.closest?.('[data-x=shkyes],[data-x=shkno]');if(!b){return}
  var y=b.dataset.x==='shkyes';SET.xshk=y?'on':'off';saveSet();syncUI();xclose();if(y){shkGet()}});
function shkTell(){if(SET.xshk||!shakeAsks()||!xmOn()){return}xq(function(){xmod('<div class="fmsay">'+fm('wink',76)+'<div class="fmb"><div class="xh">Snowed in?</div><p>Shake your phone and it all slides off. It asks to use motion first. The switch is in Settings.</p></div></div><div class="row2"><button class="btn" data-x="shkno">Not now</button><button class="btn pri" data-x="shkyes">Continue</button></div>')})}
/* the presents come first: this waits for the next time the app is opened */
if(ls('ct_xday')){setTimeout(shkTell,2300)}

/* on or off, from the setting or the calendar */
function xApply(){var on=xmOn();if(!XRDY||on===XISON){return}XISON=on;document.querySelectorAll('.xsnow,.xair').forEach(function(c){c.style.display=on?'':'none'});XCUR='';pcDraw();if(on){xTurn();xSync();XSTART()}else{XP=[];XWH=null;CHRISTMAS.worn=''}}
hook('season',xApply);hook('shakeWanted',shkGet);

/* ---- crackers: a blackjack, or a number that comes up. Pays 25p to £1 (47.5p on average), about 2p a hand: under 75% of the house edge */
var XJ=[['What does Santa become when he loses all his chips?','Saint Nickel-less.'],['What did the roulette ball get for Christmas?','Pocket money.'],['Why does Rudolph always bet on red?','He thinks he nose best.'],['Why was the turkey thrown out of the card room?','Fowl play.'],['How do snowmen pay at the table?','Cold, hard cash.'],['Why don\'t reindeer play blackjack?','Too many bucks at stake.'],['What do blackjack dealers send at Christmas?','Cards.'],['Why did the snowman stand on 12?','He was afraid of a meltdown.'],['What do you get if you cross a snowman with a card shark?','Frostbite.']],XJI=rnd(XJ.length),XCK=null;
/* the paper crown from a cracker, worn until the next hand or spin */
function xCrown(colour){return'<path d="M-31 -14 L-34 -46 L-21 -33 L-12 -52 L0 -35 L12 -52 L21 -33 L34 -46 L31 -14 Q0 -25 -31 -14Z" fill="'+colour+'"/><path d="M-21 -33 L-19 -18 M0 -35 V-20 M21 -33 L19 -18" stroke="#000" stroke-opacity=".22" stroke-width="1.6"/><path d="M-31 -14 L-32 -24 Q0 -35 32 -24 L31 -14 Q0 -25 -31 -14Z" fill="#fff" opacity=".22"/>'}
var XCOL=['#8b4fc0','#2f9e5b','#e0457b','#e8a91c','#2f7fd0'];
function crackSvg(){function half(s){var g='<g class="h '+(s<0?'l':'r')+'" style="transform-origin:160px 50px"><g transform="translate(160 50) scale('+s+' 1)"><path d="M0 -25 H62 Q70 0 62 25 H0Z" fill="#b3202c"/><path d="M0 -25 H62 Q64 -20 65 -14 H0Z" fill="#fff" opacity=".16"/><path d="M62 -25 Q76 -12 82 -9 Q84 0 82 9 Q76 12 62 25 Q70 0 62 -25Z" fill="#7d141e"/><path d="M80 -9 Q100 -20 132 -31 L124 -20 L136 -11 L126 0 L136 11 L124 20 L132 31 Q100 20 80 9 Q84 0 80 -9Z" fill="#b3202c"/><path d="M86 -5 L118 -17 M87 0 L120 0 M86 5 L118 17" stroke="#7d141e" stroke-width="2"/><rect x="76" y="-11" width="8" height="22" rx="4" fill="#e0bf63"/><rect x="48" y="-25" width="6" height="50" fill="#e0bf63"/>';return g+'</g></g>'}
  return'<svg viewBox="0 0 320 100" aria-hidden="true">'+half(-1)+half(1)+'<g class="h m"><circle cx="160" cy="50" r="17" fill="#f4ead2" stroke="#e0bf63" stroke-width="3"/><path d="M160 39 C153 47 149 50 149 54 C149 59 155 60 158 57 L156 62 H164 L162 57 C165 60 171 59 171 54 C171 50 167 47 160 39Z" fill="#1b1b20"/></g></svg>'}
function crackShow(){xq(function(){var r=Math.random();XCK={v:r<.5?.25:r<.8?.5:1,j:XJ[XJI++%XJ.length]};haptic('good');
  xmod('<div class="fmsay">'+fm('happy',76)+'<div class="fmb"><div class="xh">Pull a cracker?</div><p>That win earns you one. Grab an end.</p></div></div><div class="xck" id="xck">'+crackSvg()+'</div><button class="btn pri" data-x="pull" style="width:100%">Pull</button>');
  var c=$('xck'),x0=null;c.addEventListener('pointerdown',function(e){x0=e.clientX;c.setPointerCapture(e.pointerId)});c.addEventListener('pointermove',function(e){if(x0===null){return}var d=Math.min(34,Math.abs(e.clientX-x0));c.querySelector('.l').style.transform='translateX('+(-d*.5)+'px)';c.querySelector('.r').style.transform='translateX('+(d*.5)+'px)';if(d>=34){x0=null;crackPull()}});
  ['pointerup','pointercancel'].forEach(function(n){c.addEventListener(n,function(){if(x0===null){return}x0=null;c.querySelectorAll('.h').forEach(function(h){h.style.transform=''})})})})}
function crackPull(){var c=$('xck');if(!c||c.classList.contains('go')){return}c.classList.add('go');c.querySelectorAll('.h').forEach(function(h){h.style.transform=''});c.querySelector('.m').remove();c.insertAdjacentHTML('beforeend','<span class="bang">BANG!</span>');document.querySelector('#xmod [data-x=pull]').disabled=true;haptic('big');sfx('snap');xPaper(c);
  setTimeout(function(){CHRISTMAS.worn=xCrown(XCOL[rnd(XCOL.length)]);xmod('<div class="fmsay">'+fm('proud',76)+'<div class="fmb"><div class="xh">The hat suits me</div><p>And there\'s a joke in here.</p></div></div><div class="xslip"><span>'+XCK.j[0]+'</span><b id="xans"></b></div><button class="btn pri" data-x="joke" style="width:100%">Go on…</button>')},xStill()?0:720)}
function xPaper(el){if(xStill()){return}var r=el.getBoundingClientRect();for(var i=0;i<30;i++){var p=document.createElement('i'),a=Math.random()*6.3,d=60+Math.random()*130;p.className='cfx confetti';p.style.cssText='left:'+(r.left+r.width/2)+'px;top:'+(r.top+r.height/2)+'px;background:'+XCOL[i%5]+';--dx:'+Math.cos(a)*d+'px;--dy:'+(Math.sin(a)*d+90)+'px;--r:'+Math.random()*720+'deg';document.body.appendChild(p);setTimeout(function(q){q.remove()},1500,p)}}
function crackJoke(b){$('xans').textContent=XCK.j[1];document.querySelector('#xmod .fmsay').innerHTML=fm('wink',76)+'<div class="fmb"><div class="xh">I\'m here all week</div><p>'+dwLbl(XCK.v)+' fell out too. It\'s yours.</p></div>';b.dataset.x='crack';b.textContent='Collect '+dwLbl(XCK.v);haptic('win')}

document.addEventListener('click',function(e){var b=e.target.closest('[data-x]');if(!b){return}var k=b.dataset.x;
  if(k==='pull'){crackPull()}else if(k==='joke'){crackJoke(b)}else if(k==='crack'){reward(XCK.v,'Cracker',b);xclose();xCount('crack')}});
/* one heavy piece at a time, with room for the page to draw in between: the grain, the painter, then the snow itself */
setTimeout(function(){xNoiseTex();setTimeout(function(){xGl(function(){setTimeout(function(){fitMine();XRDY=true;xApply();if(xmOn()){xBars()[0].sync()}setTimeout(function(){XOPEN=false;fitMine();xSync()},400)},0)})},0)},0);
/* ---- Open the app on any day of the season, 1 December to 5 January, and the snowman, snow coins, the snow win effect and a badge are yours for good */
function xDayGot(){return!!ls('ct_xday')}
function xDay(force){var d=new Date();if(!force&&(xDayGot()||!xmOn())){return}
  if(!xDayGot()){ls('ct_xday',d.getFullYear());SHOP.own['coin.snow']=SHOP.own['cel.snow']=1;ls('ct_shop',SHOP);app.BCT=0;
    var f=ls('ct_fmu')||[],s=ls('ct_shu')||[];if(!f.includes('m')){f.push('m');ls('ct_fmu',f)}['coin.snow','cel.snow'].forEach(function(k){if(!s.includes(k)){s.push(k)}});ls('ct_shu',s);
    if(!app.BGOT){app.BGOT=ls('ct_bdg')||[]}if(!app.BGOT.includes('Merry Christmas')){app.BGOT.push('Merry Christmas');ls('ct_bdg',app.BGOT)}pcDraw();if(typeof pushSoon==='function'){pushSoon()}}
  shRules();xq(function(){haptic('win');function p(i,n){return'<span>'+i+'<b>'+n+'</b></span>'}
    xmod('<div class="xdf">'+fm('happy',118,'m')+'</div><div class="xh" style="text-align:center">Merry Christmas!</div><p style="text-align:center">You dropped in for Christmas, so I\'m yours to keep. I brought presents.</p><div class="xdg">'+p(shPic('coin','snow'),'Snow coins')+p(shPic('cel','snow'),'Snowfall')+p('<span class="shp" style="background:#0f2f20;font-size:34px">☃️</span>','Badge')+'</div><div class="row2"><button class="btn" data-x="dlater">Keep my look</button><button class="btn pri" data-x="dwear">Use them all</button></div>');
    var o=SHOP.eq.cel;SHOP.eq.cel='snow';celebrate(true);SHOP.eq.cel=o})}
document.addEventListener('click',function(e){var b=e.target.closest('[data-x=dlater],[data-x=dwear]');if(!b){return}if(b.dataset.x==='dwear'){SHOP.eq.fm='m';SHOP.eq.coin='snow';SHOP.eq.cel='snow';ls('ct_shop',SHOP);shopApply();pcDraw();fmRe();haptic('big')}xclose()});
/* the manager's face wherever it is already on the page */
function fmRe(){try{render();renderR()}catch(e){/* mid-hand: the next draw shows it */}}
setTimeout(xDay,1800);document.addEventListener('visibilitychange',function(){if(!document.hidden){setTimeout(xDay,900)}});

function xCount(k){if(prizeWon(k)||!xmOn()){return}var d=new Date();if(k==='day'){var l=seasonSaved('christmas').y===CHRISTMAS.year(d)&&seasonSaved('christmas').day||[],n=(d.getMonth()+1)*100+d.getDate();if(l.includes(n)){return}seasonSaved('christmas').y=CHRISTMAS.year(d);seasonSave('christmas','day',l.concat(n))}else{seasonSave('christmas',k,(seasonSaved('christmas')[k]||0)+1)}
  if(prizeCount(k)>=prizeRule(k)[1]){seasonSave('christmas','got',(seasonSaved('christmas').got||[]).concat(k));setTimeout(xWin,k==='day'?400:900,prizeRule(k)[2],prizeRule(k)[0])}}
function xWin(k,why){var a=k.split('.'),x=shIt(a[0],a[1]),s=ls('ct_shu')||[];if(!s.includes(k)){s.push(k);ls('ct_shu',s)}shRules();
  function go(){if(G.phase!=='bet'&&G.phase!=='done'||app.RSPIN){setTimeout(go,900);return}xq(function(){haptic('win');xmod('<div style="text-align:center"><span class="xwp">'+shPic(a[0],a[1])+'</span></div><div class="xh" style="text-align:center">Unlocked: '+x[1]+'</div><p style="text-align:center">'+why+': done. It\'s yours to keep.</p><div class="row2"><button class="btn" data-x="dlater">Later</button><button class="btn pri" data-x="wear" data-v="'+k+'">Use it</button></div>')})}go()}
document.addEventListener('click',function(e){var b=e.target.closest('[data-x=wear]');if(b){var a=b.dataset.v.split('.');SHOP.eq[a[0]]=a[1];ls('ct_shop',SHOP);shopApply();pcDraw();xclose()}});
/* Snow angel: a finger has cleared nearly all of the snow off a table */
function xAngel(S){if(seasonSaved('christmas').ang||Date.now()<XAVT||NAV.v!=='play'||S!==xPage()||!S.W){return}var e=S.root().querySelector('.tbl,.laywrap');if(!e||Date.now()-(S.at0||0)<250){return}S.at0=Date.now();var b=S.box(e.getBoundingClientRect()),n=0,t=0,q=14/S.X;for(var y=Math.max(0,Math.trunc(b[1]+q));y<Math.min(S.H,b[3]-q);y++){for(var x=Math.max(0,Math.trunc(b[0]+q));x<b[2]-q;x++){var i=y*S.W+x;if(S.cap[i]>.5){t++;if(S.d[i]>.42){n++}}}}
  if(t>400&&n/t<.12){seasonSave('christmas','ang',1);haptic('big');badgeNow()}}
