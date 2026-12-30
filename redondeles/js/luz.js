// La luz: para cada punto de la escena se miran los rayos que le llegan de todo el Sol y cuántos pasan entre las hojas y el cartón.
// Los redondeles no están dibujados en ningún sitio: salen de esa cuenta. La explicación, en el README.
import * as T from 'three';
export const COPA = [10.2, 11.6, 13], TEJA = 3.4, AGUJERO = .16;   // alturas de las tres capas de hojas, lo que mide el dibujo que se repite y el del agujero, en metros
const PX = 1024, { PI, sin, cos } = Math;
export function hoja(c, r) {   // una hoja de plátano de sombra, con la punta hacia arriba y el rabo en el origen
  const puntas = [[-108, .62], [-54, .92], [0, 1.08], [54, .92], [108, .62]], en = (g, d) => [r * d * sin(g * PI / 180), -r * d * cos(g * PI / 180)];
  c.beginPath(); c.moveTo(...en(180, .1));
  puntas.forEach(([g, d], i) => { c.lineTo(...en(g - 17, d * .66)); c.lineTo(...en(g - 9, d * .76)); c.lineTo(...en(g, d)); c.lineTo(...en(g + 9, d * .76)); c.lineTo(...en(g + 17, d * .66)); if (i < 4) c.lineTo(...en(g + 27, .4)); });
  c.closePath(); }
export function copas(cuantas = [750, 700, 560], semilla = 7) {   // tres capas distintas, una por canal; el dibujo casa consigo mismo por los cuatro lados
  const random = () => { semilla = semilla + 0x6d2b79f5 | 0; let a = Math.imul(semilla ^ semilla >>> 15, 1 | semilla); a = a + Math.imul(a ^ a >>> 7, 61 | a) ^ a; return ((a ^ a >>> 14) >>> 0) / 4294967296; };   // siempre la misma copa, elegida a ojo
  const sale = new Uint8Array(PX * PX * 4), l = document.createElement('canvas'); l.width = l.height = PX; const c = l.getContext('2d', { willReadFrequently: true });
  cuantas.forEach((n, k) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, PX, PX); c.fillStyle = '#fff';
    for (let i = 0; i < n; i++) { const x = random() * PX, y = random() * PX, a = random() * 2 * PI, r = (.11 + random() * .09) / TEJA * PX, ap = .65 + .35 * random();
      for (const dx of [-PX, 0, PX]) for (const dy of [-PX, 0, PX]) { if (x + dx < -r * 1.2 || x + dx > PX + r * 1.2 || y + dy < -r * 1.2 || y + dy > PX + r * 1.2) continue;
        c.setTransform(cos(a), sin(a), -sin(a) * ap, cos(a) * ap, x + dx, y + dy); hoja(c, r); c.fill(); } }
    const d = c.getImageData(0, 0, PX, PX).data; for (let i = 0; i < d.length; i += 4) sale[i + k] = d[i + 3]; });
  const t = new T.DataTexture(sale, PX, PX); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
export const uniformes = n => ({ uRayo: { value: new Float32Array(n * 3) }, uMedio: { value: new T.Vector2 }, uSepara: { value: .001 }, uHojas: { value: null }, uAgujero: { value: null }, uCarton: { value: new T.Vector4(0, 0, -1, .25) }, uGana: { value: new T.Vector3(1, 1, 1) }, uT: { value: 0 }, uAire: { value: 1 }, uBorde: { value: 1.7 } });
const VERT = 'varying vec3 vP; varying vec2 vU; void main(){ vU=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
const frag = (n, recorta, forma) => `precision highp float; varying vec3 vP; varying vec2 vU;
uniform vec3 uRayo[${n}]; uniform vec2 uMedio; uniform float uSepara,uT,uAire,uBorde; uniform sampler2D uHojas,uAgujero; uniform vec4 uCarton; uniform vec3 uGana;
const vec3 COPA=vec3(${COPA.map(v => v.toFixed(2))});
const mat2 G1=mat2(.96,.28,-.28,.96),G2=mat2(.6,-.8,.8,.6),G3=mat2(-.28,.96,-.96,-.28);
// Cada capa se mece a su aire: al resbalar unas sobre otras, los huecos se abren y se cierran
vec2 mece(vec2 p,float f){ return uAire*vec2(sin(uT*.9+f+p.x*1.3+p.y*.7)+.5*sin(uT*2.1+f*2.+p.y*3.1),.7*sin(uT*.7+f*1.7+p.x*.9-p.y*1.1)+.4*sin(uT*2.7+p.x*4.)); }
${forma ? 'uniform sampler2D uForma;' : ''}
void main(){ ${forma ? 'if(texture2D(uForma,vU).a<.5) discard;' : ''} ${recorta ? 'if(textureLod(uAgujero,(vP.xz-uCarton.xy)/' + AGUJERO + '+.5,0.).r>.5) discard;' : ''}
  vec3 d=COPA-vP.y; vec2 a=vP.xz+uMedio*d.x,b=vP.xz+uMedio*d.y,c=vP.xz+uMedio*d.z;
  float cubre=1.-smoothstep(-.25,.25,a.x-uBorde+.25*sin(a.y*2.3)+.15*sin(a.y*5.7));
  vec2 ma=mece(a,0.)*.030,mb=mece(b,2.)*.036,mc=mece(c,4.)*.042;
  vec3 lod=log2(max(uSepara*d*${(PX / TEJA).toFixed(1)}*1.15,1.));
  float ch=uCarton.z-vP.y,lodC=log2(max(uSepara*ch*${(512 / AGUJERO).toFixed(1)}*1.15,1.)),filo=max(uSepara*ch,.0006); bool carton=uCarton.z>0.&&ch>.002;
  float L=0.;
  for(int i=0;i<${n};i++){ vec3 r=uRayo[i]; float t=1.;
    if(cubre>.002){ vec2 p=vP.xz;
      t=(1.-textureLod(uHojas,G1*(p+r.xy*d.x+ma)/${TEJA.toFixed(1)},lod.x).r)*(1.-textureLod(uHojas,G2*(p+r.xy*d.y+mb)/${TEJA.toFixed(1)},lod.y).g)*(1.-textureLod(uHojas,G3*(p+r.xy*d.z+mc)/${TEJA.toFixed(1)},lod.z).b);
      t=mix(1.,t*uGana.x,cubre); }
    if(carton){ vec2 k=vP.xz+r.xy*ch-uCarton.xy,o=abs(k)-uCarton.w; float fuera=smoothstep(-filo,filo,max(o.x,o.y)),g=0.; k=k/${AGUJERO}+.5;
      if(k.x>0.&&k.y>0.&&k.x<1.&&k.y<1.) g=textureLod(uAgujero,k,lodC).r*uGana.y;
      t*=fuera+g; }
    L+=r.z*t; }
  L*=uGana.z; L=L<1.?L:2.-1./L;   // lo que pasa de pleno sol se frena, sin quemarse
  gl_FragColor=vec4(L,L,L,1.); }`;
export const materialLuz = (n, u, recorta, forma) => new T.ShaderMaterial({ uniforms: forma ? { ...u, uForma: { value: forma } } : u, vertexShader: VERT, fragmentShader: frag(n, recorta, forma), side: T.DoubleSide });
// A un material normal de three.js se le multiplica el sol por lo que dice la cuenta, ya hecha en otra imagen del mismo encuadre
export function alSol(m, luz, extra) { const trozo = T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=texture2D(uLuz,gl_FragCoord.xy/uPx).r;');
  m.onBeforeCompile = s => { Object.assign(s.uniforms, luz); s.fragmentShader = 'uniform sampler2D uLuz; uniform vec2 uPx;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', trozo); extra?.(s); }; m.customProgramCacheKey = () => 'sol' + (extra ? 'x' : ''); return m; }
