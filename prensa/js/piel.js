// La piel de las cosas: la malla fina que sigue a la de la física y sus materiales. El dibujo sale de la forma en reposo (aRep),
// así que la etiqueta, las rayas y los ojos se deforman con lo que hay debajo.
import * as T from 'three'; import { LATA, SANDIA, OJO, PICO } from './cosas.js';
const RUIDO = `float az(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ru(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(az(i),az(i+vec3(1,0,0)),f.x),mix(az(i+vec3(0,1,0)),az(i+vec3(1,1,0)),f.x),f.y),mix(mix(az(i+vec3(0,0,1)),az(i+vec3(1,0,1)),f.x),mix(az(i+vec3(0,1,1)),az(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const PINTA = {
  lata: `float a=atan(vRep.x,vRep.z)/6.28318530718,b=fract(a);float u=fwidth(a)<fwidth(b)?a:b;float R=length(vRep.xz),et=step(${(LATA.r * .87).toFixed(3)},R)*step(.13,vRep.y)*step(vRep.y,${(LATA.h - .13).toFixed(3)});
    vec3 e=texture2D(uMapa,vec2(u*2.+.5,(vRep.y-.13)/${(LATA.h - .26).toFixed(3)})).rgb;vec3 me=vec3(.80,.81,.83);
    if(vRep.y>${(LATA.h - .15).toFixed(3)}&&R<${(LATA.r * .7).toFixed(3)}){vec2 q=vRep.xz-vec2(0.,.2);float d=length(q*vec2(1.,.85));me*=1.-.75*smoothstep(.2,.19,d)*smoothstep(.17,.18,d);vec2 g=vRep.xz-vec2(0.,-.06);float l=length(g*vec2(1.3,.8));me*=1.-.5*smoothstep(.15,.14,l)*smoothstep(.12,.13,l);}
    diffuseColor.rgb=mix(me,e,et);brillo=mix(.26,.3,et);metal=mix(1.,.5,et);`,
  sandia: `vec3 q=(vRep-vec3(0.,${SANDIA[1]},0.))/vec3(${SANDIA.map(a => a.toFixed(2)).join(',')});float R=length(q),an=atan(q.z,q.y),lar=1.-q.x*q.x*.6;
    float w=ru(q*5.)*.9+ru(q*13.)*.5+ru(q*31.)*.2,s=sin(an*8.+(w-.8)*mix(2.6,2.1,uPlaya));float ra=smoothstep(-.05,.45,s*lar+.12*(w-.8));vec3 cl=mix(vec3(.36,.56,.17),vec3(.52,.70,.27),ru(q*22.)),os=mix(vec3(.025,.13,.045),vec3(.05,.21,.07),ru(q*17.));vec3 v=mix(cl,os,ra);
    v=mix(v,vec3(.42,.36,.15),smoothstep(.985,.998,abs(q.x))*(1.-uPlaya));float co=abs(fract(an/6.2831853*6.)-.5)*2.;v=mix(v,v*.72,uPlaya*smoothstep(.985,.992,co));brillo=mix(.42,.22,uPlaya);
    if(uPlaya<.5){vec3 pu=mix(vec3(.80,.055,.05),vec3(.93,.16,.12),ru(q*16.));vec3 ce=floor(q*7.),f=fract(q*7.)-.5;float pe=az(ce+3.);vec3 o=(vec3(az(ce),az(ce+7.),az(ce+13.))-.5)*.5;pu=mix(pu,vec3(.035,.016,.01),step(.72,pe)*smoothstep(.2,.16,length((f-o)*vec3(1.,.7,1.))));vec3 bl=vec3(.86,.93,.68);vec3 de=mix(pu,bl,smoothstep(.86,.93,R));v=mix(de,v,smoothstep(.972,.985,R));brillo=mix(.12,brillo,smoothstep(.97,.985,R));
      if(uGrieta>0.){vec3 g=q*2.6+ (ru(q*9.)-.5)*.35,ig=floor(g),fg=fract(g);float d1=9.,d2=9.;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec3 c=vec3(i,j,k),p=c+vec3(az(ig+c),az(ig+c+5.),az(ig+c+11.))-fg;float d=dot(p,p);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}float gr=sqrt(d2)-sqrt(d1),an2=uGrieta*(.05+.1*ru(q*3.+2.));float k2=smoothstep(an2,an2*.45,gr)*step(1.-uGrieta*1.25,ru(q*2.3+7.));v=mix(v,mix(vec3(.75,.05,.05),bl,smoothstep(an2*.4,an2*.7,gr)),k2*step(.97,R));}}
    diffuseColor.rgb=v;`,
  pato: `vec3 q=vec3(vRep.xy,abs(vRep.z));vec3 v=mix(vec3(1.,.60,.02),vec3(1.,.68,.05),ru(q*3.));float pi=length((q-vec3(${PICO.map(a => a.toFixed(2)).join(',')}))/vec3(.38,.165,.34));float pc=smoothstep(1.03,.97,pi)*step(.88,q.x);v=mix(v,vec3(.95,.20,.02),pc);v*=1.-.45*pc*smoothstep(.014,.004,abs(q.y-1.555));
    brillo=mix(.3,.62,uPlast);if(uPlast>.5)v*=.90+.16*ru(vRep*7.);vec3 oj=(q-vec3(${OJO.map(a => a.toFixed(2)).join(',')}))/vec3(.15,.185,.15);float d=length(oj);vec3 pp=q-vec3(.945,1.8+uMira*.07,.335);if(d<1.){float bo=smoothstep(1.,.96,d);vec3 o=mix(vec3(.98),vec3(.015),smoothstep(.082,.076,length(pp)));o=mix(o,vec3(1.),smoothstep(.03,.024,length(pp-vec3(.02,.045,-.02))));if(q.y>1.985-uSueno*.37)o=v*.82;v=mix(v,o,bo);brillo=.12;}
    diffuseColor.rgb=v;`,
};
let etiqueta; function mapa() { // la etiqueta de la lata, dibujada
  if (etiqueta) return etiqueta; const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), W = 1024; g.fillStyle = '#c8141c'; g.fillRect(0, 0, W, W); g.fillStyle = '#fff3dc'; const ola = (y, a, f) => { g.beginPath(); g.moveTo(0, W); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / W * 2 * Math.PI + f) * a); g.lineTo(W, W); g.fill(); }; ola(760, 46, 0); g.fillStyle = '#ffb81f'; ola(812, 46, .3); g.fillStyle = '#c8141c'; ola(858, 46, .6);
  g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 46; i++) { const r = 3 + Math.random() ** 3 * 22; g.globalAlpha = .25 + Math.random() * .5; g.beginPath(); g.arc(Math.random() * W, 60 + Math.random() * 640, r, 0, 7); g.fill(); } g.globalAlpha = 1;
  g.save(); g.translate(W / 2, 410); g.scale(1, .62); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 420px "Lilita One",Impact,"Arial Black",system-ui,sans-serif'; g.lineJoin = 'round'; g.lineWidth = 46; g.strokeStyle = '#5e0508'; g.strokeText('BRUP', 10, 14); g.fillStyle = '#fff3dc'; g.fillText('BRUP', 0, 0); g.restore(); g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.font = '700 54px system-ui,sans-serif'; g.fillText('sabor a cola', W / 2, 960);
  etiqueta = new T.CanvasTexture(c); etiqueta.colorSpace = T.SRGBColorSpace; etiqueta.wrapS = T.RepeatWrapping; etiqueta.anisotropy = 8; return etiqueta;
}
export function material(cosa, ver) {
  const m = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .4, metalness: 0, side: cosa == 'lata' ? T.DoubleSide : T.FrontSide, clearcoat: { sandia: .35, playa: .8, goma: .55 }[ver] || 0, clearcoatRoughness: .2 });
  const u = m.userData.u = { uGrieta: { value: 0 }, uPlaya: { value: +(ver == 'playa') }, uPlast: { value: +(ver == 'plastilina') }, uMira: { value: 0 }, uSueno: { value: 0 }, uFacetas: { value: 0 }, uMapa: { value: cosa == 'lata' ? mapa() : null } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec3 aRep;varying vec3 vRep;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRep=aRep;');
    s.fragmentShader = `varying vec3 vRep;uniform float uGrieta,uPlaya,uPlast,uMira,uSueno,uFacetas;uniform sampler2D uMapa;\n${RUIDO}\n` + s.fragmentShader.replace('#include <color_fragment>', `float brillo=.4,metal=0.;{${PINTA[cosa]}}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=brillo;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif(uFacetas>0.){vec3 fx=dFdx(vViewPosition),fy=dFdy(vViewPosition);vec3 nf=normalize(cross(fx,fy));if(dot(nf,normal)<0.)nf=-nf;normal=normalize(mix(normal,nf,uFacetas));}`);
  }; m.customProgramCacheKey = () => 'prensa-' + cosa; return m;
}
// Una vuelta de Loop: cada arista gana un punto y todo se redondea. Se guarda como una lista de pesos y se aplica en cada cuadro
function fina(tri, n) {
  const A = new Map, V = Array.from({ length: n }, () => new Set), pun = Array.from({ length: n }, () => null), t = [], k = (a, b) => Math.min(a, b) * 65536 + Math.max(a, b); for (let i = 0; i < tri.length; i += 3) for (let j = 0; j < 3; j++) { const a = tri[i + j], b = tri[i + (j + 1) % 3], o = tri[i + (j + 2) % 3], c = k(a, b); V[a].add(b); V[b].add(a); if (!A.has(c)) A.set(c, { a, b, o: [], i: n + A.size }); A.get(c).o.push(o); }
  V.forEach((s, i) => { const m = s.size, b = m == 3 ? 3 / 16 : 3 / (8 * m); pun[i] = [[i, 1 - m * b], ...[...s].map(j => [j, b])]; }); for (const { a, b, o, i } of A.values()) pun[i] = o.length > 1 ? [[a, .375], [b, .375], [o[0], .125], [o[1], .125]] : [[a, .5], [b, .5]];
  for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]], d = A.get(k(a, b)).i, e = A.get(k(b, c)).i, f = A.get(k(c, a)).i; t.push(a, d, f, b, e, d, c, f, e, d, e, f); } const ini = [0], idx = [], pes = []; for (const p of pun) { for (const [j, w] of p) { idx.push(j); pes.push(w); } ini.push(idx.length); } return { n: pun.length, tri: Uint16Array.from(t), ini: Uint32Array.from(ini), idx: Uint16Array.from(idx), pes: Float32Array.from(pes) };
}
const FINAS = {};
export class Piel {
  constructor(cosa, ver, forma, n) {
    this.f = cosa == 'lata' ? null : FINAS[cosa] ||= fina(forma.tri, n); const N = this.f ? this.f.n : n, tri = this.f ? this.f.tri : forma.tri, g = this.g = new T.BufferGeometry; this.pos = new Float32Array(N * 3); this.nor = new Float32Array(N * 3); this.tri = tri; g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3)); const rep = new Float32Array(N * 3); this.pasa(forma.quieto || forma.x, rep); g.setAttribute('aRep', new T.BufferAttribute(rep, 3)); g.setIndex(new T.BufferAttribute(tri, 1));
    this.m = new T.Mesh(g, material(cosa, ver)); this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; this.pon(forma.x);
  }
  pasa(x, a) { const f = this.f; if (!f) { for (let i = 0; i < a.length; i++) a[i] = x[i]; return; } for (let i = 0; i < f.n; i++) { let X = 0, Y = 0, Z = 0; for (let k = f.ini[i]; k < f.ini[i + 1]; k++) { const j = f.idx[k] * 3, w = f.pes[k]; X += x[j] * w; Y += x[j + 1] * w; Z += x[j + 2] * w; } a[i * 3] = X; a[i * 3 + 1] = Y; a[i * 3 + 2] = Z; } }
  pon(x) {
    const { pos: p, nor: n, tri } = this; this.pasa(x, p); n.fill(0); for (let t = 0; t < tri.length; t += 3) { const a = tri[t] * 3, b = tri[t + 1] * 3, c = tri[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x1 = uy * vz - uz * vy, y1 = uz * vx - ux * vz, z1 = ux * vy - uy * vx; for (const i of [a, b, c]) { n[i] += x1; n[i + 1] += y1; n[i + 2] += z1; } }
    for (let i = 0; i < n.length; i += 3) { const l = 1 / (Math.hypot(n[i], n[i + 1], n[i + 2]) || 1); n[i] *= l; n[i + 1] *= l; n[i + 2] *= l; } this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
  fuera() { this.m.removeFromParent(); this.g.dispose(); this.m.material.dispose(); }
}
