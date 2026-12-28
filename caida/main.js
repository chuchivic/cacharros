{
const $ = id => document.getElementById(id), cv = $('gl');
const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x)), mix = (a,b,t) => a+(b-a)*t, smooth = t => (t=clamp(t))*t*(3-2*t);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const MASS0 = 4.3e6, R0 = 900, LAT = 10*Math.PI/180;

/* ---------- WebGL ---------- */
const gl = cv.getContext('webgl2', {antialias:false, alpha:false, powerPreference:'high-performance'});
if(!gl) $('nogl').hidden = false;
let G = null;                                       // todo lo que hay que rehacer si se pierde el contexto
function program(vs, fs){
  const p = gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const o = gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); gl.attachShader(p,o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o));
  }
  gl.linkProgram(p);
  const u = {}, n = gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;
  for(let i=0;i<n;i++){ const a = gl.getActiveUniform(p,i); u[a.name] = gl.getUniformLocation(p,a.name); }
  return {p,u};
}
function target(w,h,fmt){
  const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,fmt[0],w,h,0,gl.RGBA,fmt[1],null);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  return {t,f,w,h};
}
const drop = r => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); };
function tri(){ gl.bindVertexArray(G.vao); gl.drawArrays(gl.TRIANGLES,0,3); }
function bind(i,t,type=gl.TEXTURE_2D){ gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(type,t); }
function init(){
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const fmt = hdr ? [gl.RGBA16F,gl.HALF_FLOAT] : [gl.RGBA8,gl.UNSIGNED_BYTE];
  G = {fmt, vao:gl.createVertexArray(), chain:[], scene:null,
    pScene:program(GLSL.quad,GLSL.scene), pPart:program(GLSL.partV,GLSL.partF), pDown:program(GLSL.quad,GLSL.down), pUp:program(GLSL.quad,GLSL.up), pFinal:program(GLSL.quad,GLSL.final)};
  const an = gl.getExtension('EXT_texture_filter_anisotropic');
  // ruido
  const pn = program(GLSL.quad,GLSL.noise), nt = target(512,512,[gl.RGBA8,gl.UNSIGNED_BYTE]);
  gl.viewport(0,0,512,512); gl.useProgram(pn.p); tri(); gl.bindTexture(gl.TEXTURE_2D,nt.t); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  if(an) gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
  G.noise = nt.t;
  // cielo
  const S = 1024, sky = gl.createTexture(), ps = program(GLSL.quad,GLSL.sky), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_CUBE_MAP,sky);
  for(let i=0;i<6;i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,fmt[0],S,S,0,gl.RGBA,fmt[1],null);
  gl.useProgram(ps.p); gl.uniform1f(ps.u.uSize,S); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.viewport(0,0,S,S);
  [[[0,0,-1],[0,-1,0],[1,0,0]],[[0,0,1],[0,-1,0],[-1,0,0]],[[1,0,0],[0,0,1],[0,1,0]],[[1,0,0],[0,0,-1],[0,-1,0]],[[1,0,0],[0,-1,0],[0,0,1]],[[-1,0,0],[0,-1,0],[0,0,-1]]].forEach((f,i)=>{
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,sky,0);
    gl.uniform3fv(ps.u.uX,f[0]); gl.uniform3fv(ps.u.uY,f[1]); gl.uniform3fv(ps.u.uZ,f[2]); tri(); });
  gl.bindTexture(gl.TEXTURE_CUBE_MAP,sky); gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
  gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if(an) gl.texParameterf(gl.TEXTURE_CUBE_MAP,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
  G.sky = sky;
  // partículas y tabla de lente
  G.pvao = gl.createVertexArray(); G.pbuf = gl.createBuffer(); gl.bindVertexArray(G.pvao); gl.bindBuffer(gl.ARRAY_BUFFER,G.pbuf);
  gl.bufferData(gl.ARRAY_BUFFER,Phys.pos.byteLength,gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  G.lut = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,G.lut); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  G.lutR = 0; size.w = 0;
}
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; });
cv.addEventListener('webglcontextrestored', init);

/* ---------- Resolución adaptativa ---------- */
const size = {w:0,h:0,scale:1,cap:9,acc:0,n:0,lock:0};
{ const small = Math.min(innerWidth,innerHeight)<600; size.scale = Math.min(devicePixelRatio||1, small?1.25:1); }
function resize(){
  const W = cv.clientWidth, H = cv.clientHeight, max = Math.sqrt(5.5e6/(W*H+1));
  const s = Math.min(size.lock||size.scale, max), w = Math.max(2,Math.round(W*s)), h = Math.max(2,Math.round(H*s));
  if(w===size.w && h===size.h || !w) return;
  size.w=w; size.h=h; cv.width=w; cv.height=h;
  if(G.scene) drop(G.scene); G.chain.forEach(drop); G.chain=[];
  G.scene = target(w,h,G.fmt);
  for(let i=0,a=w,b=h;i<6 && Math.min(a,b)>8;i++){ a=Math.max(1,a>>1); b=Math.max(1,b>>1); G.chain.push(target(a,b,G.fmt)); }
}
function adapt(ms){
  if(size.lock || ms>2500) return;                   // pestaña en segundo plano
  size.acc += ms; size.n++;
  if(size.acc < 900) return;
  const avg = size.acc/size.n, top = Math.min((devicePixelRatio||1)*1.25, 2); size.acc = size.n = 0;
  if(avg > 24){ size.cap = size.scale*.97; size.scale = Math.max(.3, size.scale*clamp(18/avg,.55,.88)); }
  else if(avg < 17.6 && size.scale < Math.min(top,size.cap)*.99) size.scale = Math.min(top, size.cap, size.scale*1.12);
}

/* ---------- Cámara ---------- */
const V = {add:(a,b,s=1)=>a.map((v,i)=>v+b[i]*s), mul:(a,s)=>a.map(v=>v*s), cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm:a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}};
function camera(az, lat, pitch, yaw, roll){
  const r = [Math.cos(lat)*Math.cos(az),Math.cos(lat)*Math.sin(az),Math.sin(lat)], n = [-Math.sin(lat)*Math.cos(az),-Math.sin(lat)*Math.sin(az),Math.cos(lat)];
  const f = V.mul(r,-1); let F = V.add(V.mul(f,Math.cos(pitch)),n,Math.sin(pitch)), U = V.add(V.mul(n,Math.cos(pitch)),f,-Math.sin(pitch)), R = V.cross(F,U);
  const F2 = V.add(V.mul(F,Math.cos(yaw)),R,Math.sin(yaw)); R = V.norm(V.cross(F2,U)); F = F2;
  const R2 = V.add(V.mul(R,Math.cos(roll)),U,Math.sin(roll)), U2 = V.add(V.mul(U,Math.cos(roll)),R,-Math.sin(roll));
  return {r, m:new Float32Array([...R2,...U2,...F])};
}
const tanV = () => { const a = cv.clientWidth/Math.max(cv.clientHeight,1); return Math.max(.52, .5/a); };

/* ---------- Estado ---------- */
const S = {mode:'story', p:0, r:R0, eps:R0-2, pitch:0, yaw:0, roll:0, exp:1, fade:0, fadeTo:1, time:200, speed:9, fallT:0, mx:0,my:0, sx:0,sy:0,
  f:{az:.4,lat:.24,r:30,vaz:0,vlat:0,rt:30,mass:MASS0,out:20,outS:20,dop:1,dopS:1,temp:1}};

// Recorrido: [avance, distancia, cabeceo°, giro°, alabeo°, exposición]. La distancia se interpola en logaritmo.
const KEYS = [[0,900,-1.5,-10,-14,1.7],[.09,520,-2,-9,-14,1.6],[.26,88,-3.5,-6,-13,1.25],[.44,30,-4,-3,-9,.85],[.62,13.5,-2.5,-1,-4,.52],[.8,4.3,24,0,3,.42]];
function storyAt(p){
  const wide = cv.clientWidth > cv.clientHeight ? 1 : .15;
  if(p >= .8){                                       // hacia el horizonte: cada tramo divide entre diez lo que falta
    const t = clamp((p-.8)/.2), e = 2.3*Math.pow(10,-5.4*Math.pow(t,1.25)), r = 2+e, a = Phys.shadowFall(r)*180/Math.PI;
    const k = smooth(t*1.5);
    return {r, eps:e, pitch:mix(24, a+4, k), yaw:0, roll:mix(3,-4,smooth(t)), exp:mix(.42,.4,t)};
  }
  let i=0; while(i<KEYS.length-2 && p>KEYS[i+1][0]) i++;
  const a=KEYS[i], b=KEYS[i+1], t=(p-a[0])/(b[0]-a[0]), s=smooth(t), r=Math.exp(mix(Math.log(a[1]),Math.log(b[1]),t));
  return {r, eps:r-2, pitch:mix(a[2],b[2],s), yaw:mix(a[3],b[3],s)*wide, roll:mix(a[4],b[4],s), exp:mix(a[5],b[5],s)};
}

/* ---------- Textos y relojes ---------- */
const nf = (x,d=0) => x.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const put = (el,t) => { if(el._t!==t){ el._t=t; el.textContent=t; } };
const mono = (el,t) => { if(el._t!==t){ el._t=t; el.replaceChildren(...[...t].map(c=>{ if(!/\d/.test(c)) return document.createTextNode(c); const i=document.createElement('i'); i.textContent=c; return i; })); } };
const two = n => String(n).padStart(2,'0');
const clock = s => { s=Math.floor(s); return `${Math.floor(s/86400)} d ${two(Math.floor(s/3600)%24)}:${two(Math.floor(s/60)%60)}:${two(s%60)}`; };
const km = x => x>=1e6 ? nf(x/1e6,x<1e7?1:0)+' millones de km' : x>=1 ? nf(x)+' km' : nf(x*1000)+' m';
const secs = [...document.querySelectorAll('#story section>div')];
function hud(){
  const M = MASS0*Phys.SUN_S, mine = (Phys.tauLeft(R0)-Phys.tauLeft(S.r))*M, late = Phys.lag(R0,S.r,S.eps)*M, rate = S.r/S.eps;
  mono($('ck1'),clock(mine)); mono($('ck2'),clock(mine+late));
  put($('rate'), rate<1.05 ? 'Van casi a la par' : `${rate<20?nf(rate,rate<10?1:0):nf(rate)} s allí por cada segundo tuyo`);
  mono($('dist'), km(S.eps*MASS0*Phys.SUN_KM));
}
const SAY = [[.5,4.6,'Has cruzado. No había ninguna puerta.'],[6,10.4,'Prueba a volver atrás.'],[11.8,17,'El centro ya no es un lugar. Es un momento, y está en tu futuro.'],[18.4,23,'El universo entero se está aplastando en una línea.'],[24.2,27.2,'Mírala bien.']];
let nudge = 0;

/* ---------- Cambios de modo ---------- */
const root = document.documentElement;
const travel = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
function show(mode){
  S.mode = mode; root.classList.toggle('lock', mode!=='story');
  $('story').hidden = mode==='free'; $('story').style.visibility = mode==='story'?'':'hidden';
  $('inside').hidden = mode!=='fall'; $('free').hidden = mode!=='free'; $('end').hidden = mode!=='end'; $('end').classList.remove('on');
  $('hud').classList.remove('on'); $('shade').style.opacity = mode==='story'?1:0;
}
function cross(){ show('fall'); S.fallT = 0; nudge = 0; Sound.thud(); $('say').className=''; }
function finish(){ show('end'); S.fade = S.fadeTo = 0; setTimeout(()=>{ if(S.mode==='end'){ $('end').classList.add('on'); $('efree').focus({preventScroll:true}); } }, 2600); }
function toStory(){ show('story'); scrollTo({top:0,behavior:'instant'}); S.p = 0; S.fade = 0; S.fadeTo = 1; Phys.clear(); location.hash = 'caida'; }
function toFree(){ show('free'); S.fade = 0; S.fadeTo = 1; S.f.r = 60; S.f.rt = 30; location.hash = 'explorar'; labels(); }
$('go').onclick = async () => { await Sound.toggle(true); sndLabel(); scrollTo({top:travel()*.14, behavior:calm?'instant':'smooth'}); };
$('tofree').onclick = $('efree').onclick = toFree; $('again').onclick = $('back').onclick = toStory; $('skip').onclick = finish;
const sndLabel = () => { $('snd').textContent = Sound.on?'Silenciar':'Activar sonido'; $('snd').setAttribute('aria-pressed',Sound.on); };
$('snd').onclick = async () => { await Sound.toggle(); sndLabel(); };
// El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
for (const t of ['pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if ($('snd').getAttribute('aria-pressed') === 'true') Sound.toggle(true).then(sndLabel); }, true);
document.querySelectorAll('[data-how]').forEach(b=>b.onclick=()=>$('how').showModal()); $('howx').onclick=()=>$('how').close();
$('how').addEventListener('click',e=>{ if(e.target===$('how')) $('how').close(); });

addEventListener('hashchange',()=>{ if(!G) return; if(location.hash==='#explorar' && S.mode!=='free') toFree(); else if(location.hash!=='#explorar' && S.mode==='free') toStory(); });
history.scrollRestoration = 'manual';

/* ---------- Modo libre ---------- */
const REFS = [[769e3,'la órbita de la Luna'],[116e6,'la órbita de Mercurio'],[299e6,'la órbita de la Tierra'],[1.557e9,'la órbita de Júpiter'],[9.0e9,'la órbita de Neptuno']];
let msgT = 0;
const say = (t,s=6) => { $('msg').textContent = t; $('msg').classList.add('on'); clearTimeout(msgT); msgT = setTimeout(()=>$('msg').classList.remove('on'), s*1000); };
function labels(){
  const f = S.f, D = 2*Phys.BC*f.mass*Phys.SUN_KM, ref = [...REFS].reverse().find(r=>D>=r[0]*.3)||REFS[0], q = D/ref[0];
  const m = f.mass/1e6; put($('omass'), m>=995 ? '1.000 millones de soles' : nf(m,m<1.05?0:m<10?1:0)+' millones de soles'.replace('millones',m<1.05?'millón':'millones'));
  put($('odisk'), f.out<7 ? 'sin disco' : km(f.out*f.mass*Phys.SUN_KM));
  put($('r1'), `Su sombra mide ${km(D)}`);
  put($('r2'), `${q<.95?'El '+nf(q*100)+' % del ancho de':q<1.05?'Tan ancha como':nf(q,1)+' veces el ancho de'} ${ref[1]}`);
  put($('r3'), `Aquí, un segundo son ${dur(S.speed*f.mass*Phys.SUN_S)}`);
}
const dur = s => s<90 ? nf(s)+' segundos' : s<5400 ? nf(s/60)+' minutos' : s<172800 ? nf(s/3600,s<36000?1:0)+' horas' : nf(s/86400,1)+' días';
$('mass').oninput = e => { S.f.mass = Math.pow(10,+e.target.value); labels(); };
$('disk').oninput = e => { S.f.out = +e.target.value; labels(); };
$('dop').onclick = () => { const on = S.f.dop = 1-S.f.dop; $('dop').textContent = on?'Quitar efecto Doppler':'Poner efecto Doppler'; $('dop').setAttribute('aria-pressed',!!on);
  say(on?'Así se vería: un lado mucho más brillante.':'Sin Doppler, los dos lados brillan igual. Así se mostró en «Interstellar».'); };
document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>{
  const s = Phys.launch(b.dataset.star, S.f.az, S.f.mass);
  say(s.rt<2 ? 'Con esta masa, el horizonte llega antes que la marea.' : s.kind==='orbita' && s.rt>12 ? 'Demasiado cerca para seguir entera.' : 'La marea la romperá a '+km(s.rt*S.f.mass*Phys.SUN_KM)+' del centro.',5);
});
$('meas').onclick = () => { const m = measure(S.f.r), dev = (m.b/Phys.BC-1)*100;
  say(`Radio medido en la imagen: ${nf(m.b,3)} GM/c². La teoría dice ${nf(Phys.BC,3)}. Diferencia: ${nf(Math.abs(dev),2)} %.`, 11); };
// Cuenta los píxeles oscuros de una línea trazada con el mismo sombreador.
function measure(r, fall=0){
  const W = 4096, th = fall?Phys.shadowFall(r):Phys.shadowStatic(r), span = Math.tan(Math.min(th*1.6,1.5)), t = target(W,1,[gl.RGBA8,gl.UNSIGNED_BYTE]), c = camera(0,LAT,0,0,0);
  drawScene(t,{r,fall,cam:c,tan:span/W,shift:[0,0],mask:1});
  const px = new Uint8Array(W*4); gl.readPixels(0,0,W,1,gl.RGBA,gl.UNSIGNED_BYTE,px); drop(t);
  let n=0; for(let i=0;i<W;i++) n += px[i*4]<128; const a = Math.atan(n/W*span);
  return {a, th, b: fall ? r*Math.sin(a)/(1-Math.sqrt(2/r)*Math.cos(a)) : r*Math.sin(a)/Math.sqrt(1-2/r)};
}

/* ---------- Entrada ---------- */
const ptr = new Map(); let pinch = 0;
cv.addEventListener('pointerdown',e=>{ ptr.set(e.pointerId,[e.clientX,e.clientY]); if(S.mode==='free') cv.setPointerCapture(e.pointerId); });
addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){ S.mx = e.clientX/innerWidth*2-1; S.my = e.clientY/innerHeight*2-1; }
  const q = ptr.get(e.pointerId); if(!q || S.mode!=='free') return;
  const dx=e.clientX-q[0], dy=e.clientY-q[1]; ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===1){ S.f.vaz=-dx*.0045; S.f.vlat=dy*.0035; S.f.az+=S.f.vaz; S.f.lat+=S.f.vlat; }
  else { const [a,b]=[...ptr.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(pinch) S.f.rt=clamp(S.f.rt*pinch/d,4,120); pinch=d; }
});
for(const t of ['pointerup','pointercancel']) addEventListener(t,e=>{ ptr.delete(e.pointerId); pinch=0; });
addEventListener('wheel',e=>{ if(S.mode==='free' && e.target===cv) S.f.rt=clamp(S.f.rt*Math.exp(e.deltaY*.0012),4,120); if(S.mode==='fall') back(e.deltaY<0); },{passive:true});
let ty=0; addEventListener('touchstart',e=>ty=e.touches[0].clientY,{passive:true}); addEventListener('touchmove',e=>{ if(S.mode==='fall') back(e.touches[0].clientY-ty>14); },{passive:true});
function back(up){ if(up && S.fallT>1.5 && S.fallT<23) nudge = Math.max(nudge, S.fallT+2.6); }
addEventListener('keydown',e=>{
  if(S.mode==='fall'){ if(e.key==='Escape') finish(); if(/ArrowUp|PageUp|Home/.test(e.key)) back(true); }
  if(S.mode==='free' && !/INPUT/.test(document.activeElement.tagName)){ const k={ArrowLeft:['az',-.08],ArrowRight:['az',.08],ArrowUp:['lat',.06],ArrowDown:['lat',-.06]}[e.key]; if(k){ S.f[k[0]]+=k[1]; e.preventDefault(); } if(e.key==='+') S.f.rt=clamp(S.f.rt*.88,4,120); if(e.key==='-') S.f.rt=clamp(S.f.rt*1.14,4,120); }
});

/* ---------- Dibujo ---------- */
function drawScene(t, c){
  const {p,u} = G.pScene; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER,t.f); gl.viewport(0,0,t.w,t.h); gl.disable(gl.BLEND);
  bind(0,G.sky,gl.TEXTURE_CUBE_MAP); bind(1,G.noise); gl.uniform1i(u.uSky,0); gl.uniform1i(u.uNoise,1);
  gl.uniform2f(u.uRes,t.w,t.h); gl.uniformMatrix3fv(u.uCam,false,c.cam.m); gl.uniform3fv(u.uRad,c.cam.r); gl.uniform2fv(u.uShift,c.shift);
  gl.uniform1f(u.uR,c.r); gl.uniform1f(u.uFall,c.fall); gl.uniform1f(u.uTan,c.tan); gl.uniform1f(u.uTime,S.time);
  gl.uniform1f(u.uTemp,c.temp||5700); gl.uniform1f(u.uOut,Math.max(c.out||20,6.01)); gl.uniform1f(u.uDop,c.dop??1); gl.uniform1f(u.uDisk,c.disk??1); gl.uniform1f(u.uStars,1); gl.uniform1f(u.uGain,c.gain||1); gl.uniform1i(u.uMask,c.mask||0);
  tri();
}
function drawStars(c){
  if(!Phys.stars.some(s=>s.on)) return;
  if(Math.abs(G.lutR/c.r-1)>.002){ G.lutR=c.r; bind(0,G.lut); gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,Phys.NF,Phys.NS,0,gl.RED,gl.FLOAT,Phys.buildLut(c.r)); }
  const {p,u} = G.pPart; gl.useProgram(p); bind(0,G.lut); gl.uniform1i(u.uLut,0);
  gl.uniformMatrix3fv(u.uCam,false,c.cam.m); gl.uniform3fv(u.uRad,c.cam.r); gl.uniform2fv(u.uShift,c.shift); gl.uniform1f(u.uR,c.r); gl.uniform1f(u.uTan,c.tan); gl.uniform1f(u.uAsp,size.w/size.h);
  gl.uniform1f(u.uPx,Math.max(1,size.h/900*Math.sqrt(30/c.r)));
  gl.bindVertexArray(G.pvao); gl.bindBuffer(gl.ARRAY_BUFFER,G.pbuf); gl.bufferSubData(gl.ARRAY_BUFFER,0,Phys.pos);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE);
  for(let i=0;i<2;i++){ gl.uniform1f(u.uImg,i); gl.drawArrays(gl.POINTS,0,Phys.N); }
  gl.disable(gl.BLEND);
}
function post(exp, bloom){
  let src = G.scene; gl.useProgram(G.pDown.p); gl.uniform1i(G.pDown.u.uT,0);
  G.chain.forEach((t,i)=>{ gl.bindFramebuffer(gl.FRAMEBUFFER,t.f); gl.viewport(0,0,t.w,t.h); bind(0,src.t); gl.uniform2f(G.pDown.u.uPx,1/t.w,1/t.h); gl.uniform1f(G.pDown.u.uFirst,i?0:1); tri(); src=t; });
  gl.useProgram(G.pUp.p); gl.uniform1i(G.pUp.u.uT,0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE);
  for(let i=G.chain.length-1;i>0;i--){ const a=G.chain[i], b=G.chain[i-1]; gl.bindFramebuffer(gl.FRAMEBUFFER,b.f); gl.viewport(0,0,b.w,b.h); bind(0,a.t); gl.uniform2f(G.pUp.u.uPx,1/b.w,1/b.h); gl.uniform2f(G.pUp.u.uSrc,1/a.w,1/a.h); gl.uniform1f(G.pUp.u.uK,.8); tri(); }
  gl.disable(gl.BLEND);
  const {p,u} = G.pFinal; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,size.w,size.h);
  bind(0,G.scene.t); bind(1,G.chain[0].t); gl.uniform1i(u.uT,0); gl.uniform1i(u.uB,1); gl.uniform2f(u.uRes,size.w,size.h);
  gl.uniform1f(u.uExp,exp); gl.uniform1f(u.uBloom,bloom); gl.uniform1f(u.uFade,S.fade); gl.uniform1f(u.uSeed,calm?0:Math.random()); tri();
}

/* ---------- Bucle ---------- */
const glow = T => 1/(Math.exp(26160/T)-1);
function update(dt){
  const ease = k => 1-Math.exp(-dt*k), rad = Math.PI/180;
  S.fade += (S.fadeTo-S.fade)*ease(1.6); S.sx += (S.mx-S.sx)*ease(2.5); S.sy += (S.my-S.sy)*ease(2.5);
  const c = {shift:[0,0], tan:tanV(), fall:1};
  if(S.mode==='story'){
    const p = clamp(scrollY/travel()); S.p += (p-S.p)*(calm?1:ease(4.5));
    Object.assign(S, storyAt(S.p)); S.time += dt*(calm?0:S.speed);
    if(p>.996 && S.p>.985) return cross(), update(0);
    secs.forEach((el,i)=>{ const b=el.parentElement.getBoundingClientRect(), H=innerHeight, a = i? clamp((H*.35-b.top)/(H*.3)):1, z = clamp((b.bottom-H*1.02)/(H*.3)); el.style.opacity = i===secs.length-1? a : Math.min(a,z); el.style.visibility = Math.min(a,i===secs.length-1?1:z)<.01?'hidden':''; });
    $('hud').classList.toggle('on', S.p>.075); hud();
    Sound.update(clamp(Math.log(900/S.r)/Math.log(450)), null, false);
  } else if(S.mode==='fall'){
    // 28,2 segundos reales: el tiempo propio que queda entre el horizonte y el centro.
    const M = MASS0*Phys.SUN_S, T = Phys.tauLeft(2)*M; S.fallT += dt; S.time += dt/M;
    const left = Math.max(T-S.fallT,0), k = S.fallT/T; S.r = Math.max(Phys.rOfTau(left/M),.004); S.eps = S.r-2;
    if(left<=0) return finish(), update(0);
    const a = Phys.shadowFall(S.r)/rad; S.pitch = a+4*(1-k*k); S.yaw = Math.sin(k*3)*7; S.roll = mix(-4,0,smooth(k*1.1)); S.exp = mix(.4,.55,k);
    mono($('left'), nf(left,1)+' s');
    const t = S.fallT, el = $('say'), line = t<nudge ? 'Ya no hay atrás.' : (SAY.find(s=>t>=s[0]&&t<s[1])||[])[2];
    if(line) put(el,line); el.classList.toggle('on',!!line);
    Sound.update(1,k,false);
  } else if(S.mode==='end'){ S.fade=0; Sound.update(1,1,true); return null; }
  else {
    const f=S.f; if(!ptr.size){ f.az+=f.vaz; f.lat+=f.vlat; f.vaz*=Math.exp(-dt*3); f.vlat*=Math.exp(-dt*3); if(!calm) f.az+=dt*.012; }
    f.lat=clamp(f.lat,-1.5,1.5); f.r+=(f.rt-f.r)*ease(2.2); f.outS+=(f.out-f.outS)*ease(5); f.dopS+=(f.dop-f.dopS)*ease(4); S.time+=dt*(calm?2:S.speed);
    S.r=f.r;
    for(const e of Phys.step(dt*S.speed)){ if(e==='entera'){ say('Se la ha tragado entera, sin romperla.'); Sound.thud(); } }
    const T = 5700*Math.pow(MASS0/f.mass,.12), portrait = cv.clientHeight>cv.clientWidth;
    Object.assign(c,{fall:0,r:f.r,cam:camera(f.az,f.lat,0,0,-.12),shift:[0,portrait?-.08:-.1],out:f.outS,disk:clamp(f.outS-6),dop:f.dopS,temp:T,gain:Math.pow(glow(5700)/glow(T),.85)});
    S.exp=.85; Sound.update(clamp(Math.log(140/f.r)/Math.log(60))*.7,null,false);
    return c;
  }
  const sway = calm?0:1, sm = S.mode==='fall'?1.6:clamp(3-S.p*2,1,3);
  c.r=S.r; c.cam=camera(.4,LAT,(S.pitch-S.sy*sm*sway)*rad,(S.yaw+S.sx*sm*1.4*sway)*rad,S.roll*rad);
  return c;
}
let last = 0;
function frame(now){
  requestAnimationFrame(frame);
  const ms = now-last; last = now; if(!G || gl.isContextLost()) return;
  adapt(ms); tick(Math.min(ms/1000,.25));
}
function tick(dt){
  resize(); const c = update(dt);
  if(!c){ gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT); return; }
  drawScene(G.scene,c); if(S.mode==='free') drawStars(c); post(S.exp,.16);
}
if(gl){
  try{ init(); labels(); window.caida = {S,Phys,size,measure,tick,cross,finish,toFree,travel};
    if(location.hash==='#explorar') toFree();
    if(!window.CAIDA_MANUAL) requestAnimationFrame(t=>{ last=t; frame(t); });
  }catch(e){ console.error(e); $('nogl').hidden=false; }
}
}
