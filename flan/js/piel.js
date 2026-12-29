// Lo que se ve de un postre: una malla fina que sigue a los 114 puntos de la física, su color por dentro y el caramelo por encima.
import * as T from 'three';
import { NV, radio } from './fisica.js';
import { NP, mapa, enDisco } from './caramelo.js';
const { sin, cos, PI, hypot, max, min, sqrt } = Math, SEG = 72;

// ---------- la malla: un perfil girado, con los cantos redondos ----------
const FORMA = { flan: { canto: .085, pie: .035, onda: 0 }, gelatina: { canto: .15, pie: .04, onda: .055, n: 12 }, pudin: { canto: .17, pie: .05, onda: 0 } }, geos = new Map;
export function geometria(c) {
  if (geos.has(c.tipo)) return geos.get(c.tipo); const P = c.P, f = FORMA[c.tipo], H = P.alto, per = [];
  for (let i = 0; i <= 9; i++) per.push([(P.arriba - f.canto) * (i / 9) + 1e-4, H]);
  const lado = y => radio(P, y / H); for (let i = 1; i <= 7; i++) { const a = i / 7 * PI / 2, y = H - f.canto * (1 - cos(a)); per.push([lado(y) - f.canto * (1 - sin(a)) * .98, y]); }
  const y0 = H - f.canto, y1 = f.pie; for (let i = 1; i <= 16; i++) { const y = y0 + (y1 - y0) * i / 16; per.push([lado(y), y]); }
  for (let i = 1; i <= 4; i++) { const a = i / 4 * PI / 2; per.push([lado(0) - f.pie * (1 - cos(a)), f.pie * (1 - sin(a))]); } per.push([lado(0) * .5, 0], [1e-4, 0]);
  const L = per.length, n = L * (SEG + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tan = new Float32Array(n * 3), uv = new Float32Array(n * 2), i0 = new Float32Array(n * 4), i1 = new Float32Array(n * 4), w0 = new Float32Array(n * 4), w1 = new Float32Array(n * 4), ix = [];
  const pto = (k, a) => { const [r, y] = per[Math.max(0, Math.min(L - 1, k))], q = f.onda ? 1 + f.onda * (cos(a * f.n) - .3) * min(1, r / P.arriba) ** 3 * min(1, max(0, y / H * 1.6)) : 1, h = f.onda && k < 10 ? .05 * (1 - (r / P.arriba) ** 2) : 0; return [cos(a) * r * q, y + h, sin(a) * r * q]; }, M = mapa(c), X = c.X;
  for (let k = 0, q = 0; k < L; k++) for (let s = 0; s <= SEG; s++, q++) {
    const a = s / SEG * 2 * PI, p = pto(k, a), e = pto(k + 1, a).map((v, j) => v - pto(k - 1, a)[j]), g = pto(k, a + .01).map((v, j) => v - pto(k, a - .01)[j]); let N = [g[1] * e[2] - g[2] * e[1], g[2] * e[0] - g[0] * e[2], g[0] * e[1] - g[1] * e[0]], l = hypot(...N); N = l > 1e-9 ? N.map(v => v / l) : [0, p[1] > .1 ? 1 : -1, 0]; if (k == 0) N = [0, 1, 0]; if (k == L - 1) N = [0, -1, 0]; if (N[0] * p[0] + N[1] * (p[1] - H / 2) + N[2] * p[2] < 0) N = N.map(v => -v);
    pos.set(p, q * 3); nor.set(N, q * 3); const d = enDisco(M, ...p, 1) || [cos(a) * 1.2, sin(a) * 1.2]; uv.set([d[0] / 2 + .5, d[1] / 2 + .5], q * 2);
    // hacia dónde crece u en la piel
    const tapa = k < 11, ca = cos(a), sa = sin(a), el = hypot(...e) || 1, er = tapa ? [ca, 0, sa] : e.map(v => v / el), t = [ca * er[0] + sa * sa, ca * er[1], ca * er[2] - sa * ca]; tan.set(t, q * 3);
    // de qué puntos de la física cuelga: los ocho más cercanos, y el noveno a cero para que no haya saltos
    const pe = []; for (let i = 0; i < NV; i++) { const x = X[i * 3] / c.tam, y = X[i * 3 + 1] / c.tam, z = X[i * 3 + 2] / c.tam, D = ((x - p[0]) ** 2 + (z - p[2]) ** 2) / .42 + (y - p[1]) ** 2 / .1; if (D < 1) pe.push([(1 - D) ** 2, i]); } pe.sort((a, b) => b[0] - a[0]); const m = pe[8]?.[0] || 0; let W = 0; for (let i = 0; i < 8; i++) if (pe[i]) W += pe[i][0] -= m;
    for (let i = 0; i < 8; i++) { const [w, v] = pe[i] || [0, 0]; (i < 4 ? i0 : i1)[q * 4 + i % 4] = v; (i < 4 ? w0 : w1)[q * 4 + i % 4] = w / W; }
    if (k < L - 1 && s < SEG) { const A = q, B = q + SEG + 1; ix.push(A, A + 1, B, A + 1, B + 1, B); }
  }
  const G = new T.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aTan', tan, 3], ['i0', i0, 4], ['i1', i1, 4], ['w0', w0, 4], ['w1', w1, 4]]) G.setAttribute(n, new T.BufferAttribute(a, k)); G.setIndex(ix); geos.set(c.tipo, G); return G;
}

// ---------- los sombreadores ----------
const VERT = `attribute vec4 i0,i1,w0,w1;attribute vec3 aTan;uniform sampler2D tPuntos,tPeli;uniform float uTam;varying vec3 vRe,vMundo,vTu,vTv;varying vec2 vDi;vec4 hA,hB,hC;
void hueso(){hA=hB=hC=vec4(0.);for(int k=0;k<4;k++){int a=int(i0[k]),b=int(i1[k]);hA+=w0[k]*texelFetch(tPuntos,ivec2(a,0),0)+w1[k]*texelFetch(tPuntos,ivec2(b,0),0);hB+=w0[k]*texelFetch(tPuntos,ivec2(a,1),0)+w1[k]*texelFetch(tPuntos,ivec2(b,1),0);hC+=w0[k]*texelFetch(tPuntos,ivec2(a,2),0)+w1[k]*texelFetch(tPuntos,ivec2(b,2),0);}}
vec3 mueve(vec3 p){vec4 q=vec4(p*uTam,1.);return vec3(dot(hA,q),dot(hB,q),dot(hC,q));}
vec3 gira(vec3 n){return normalize(vec3(dot(cross(hB.xyz,hC.xyz),n),dot(cross(hC.xyz,hA.xyz),n),dot(cross(hA.xyz,hB.xyz),n)));}
vec3 lleva(vec3 t){return vec3(dot(hA.xyz,t),dot(hB.xyz,t),dot(hC.xyz,t));}`;
export const viste = s => { // la misma piel sirve para verse, para dar sombra y para teñir la luz
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT)
    .replace('#include <beginnormal_vertex>', 'hueso();vec3 objectNormal=gira(normal);vRe=position;vDi=uv;vTu=normalMatrix*lleva(aTan);vTv=normalMatrix*lleva(cross(aTan,normal));')
    .replace('#include <begin_vertex>', 'vec3 transformed=mueve(position)+objectNormal*.13*(1.-exp(-textureLod(tPeli,uv,0.).r/.13))*uTam;vMundo=transformed;');
};
const RUIDO = `float r3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0.,57.,113.,170.)+dot(i,vec3(1.,57.,113.));vec4 k=mix(fract(sin(a)*43758.5),fract(sin(a+1.)*43758.5),f.x);vec2 m=mix(k.xz,k.yw,f.y);return mix(m.x,m.y,f.z);}`;
// Lectura suave de una textura pequeña: sin ella, el caramelo sale a cuadros
export const SUAVE = `vec4 suave(sampler2D t,vec2 u,float N){vec2 p=u*N-.5,i=floor(p),f=p-i,g=1.-f,a=g*g*g/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,c=(4.-6.*g*g+3.*g*g*g)/6.,d=f*f*f/6.,s=a+b,r=c+d;vec4 o=vec4(i.x-.5+b.x/s.x,(i.x+1.5+d.x/r.x),(i.y-.5+b.y/s.y),(i.y+1.5+d.y/r.y))/N;return s.x*s.y*texture2D(t,o.xz)+r.x*s.y*texture2D(t,o.yz)+s.x*r.y*texture2D(t,o.xw)+r.x*r.y*texture2D(t,o.yw);}`;
// La luz del sol antes de llegar: los cuarterones de la ventana y lo que tiñen las gelatinas
export const LUZ = `uniform sampler2D tGel;uniform float uGel;uniform vec3 uSol,uCorre;
vec3 tinte(vec4 c,float mio){if(uGel<.5)return vec3(1.);vec2 u=c.xy/c.w;vec4 g=texture2D(tGel,u);float d=c.z/c.w;return mix(vec3(1.),exp(-max(g.rgb,0.))*(1.+.35*mio),smoothstep(.0,.006,d-g.a));}
float vano(vec2 w){float x=abs(fract(w.x/7.+.5)-.5)*7.;float m=smoothstep(2.35,2.1,x)*smoothstep(.2,.5,w.y)*smoothstep(10.6,10.2,w.y);vec2 f=vec2(abs(x-.78),abs(fract(w.y/2.3)-.5)*2.3);f.x=min(f.x,x>1.5?abs(x-2.3):9.);return m*(1.-.85*smoothstep(.16,.05,f.x))*(1.-.85*smoothstep(1.05,1.12,f.y));}
float ventana(vec3 p){if(uCorre.z>.5){float t=(p.z+6.)/-uSol.z;return .16+.84*vano(vec2(p.x+uCorre.x+uSol.x*t,p.y+uCorre.y+uSol.y*t));}vec2 q=p.xz-uSol.xz*(p.y/uSol.y);q=vec2(q.x*.82-q.y*.57,q.x*.57+q.y*.82)-vec2(.35,.5);vec2 a=abs(q);float m=smoothstep(12.,8.5,a.x)*smoothstep(12.,8.5,a.y);vec2 f=abs(fract(q/vec2(3.7,3.3)+.5+vec2(.5,.36))-.5)*vec2(3.7,3.3);return m*(1.-.8*smoothstep(.34,.08,f.x))*(1.-.8*smoothstep(.34,.08,f.y));}`;
const SOMBRA = 'vDirectionalShadowCoord[ i ] ) : 1.0;';
export const luces = (extra = '', mio = '1.') => { const c = T.ShaderChunk.lights_fragment_begin; if (!c.includes(SOMBRA)) throw Error('three ha cambiado sus luces'); return c.replace(SOMBRA, SOMBRA + `\n directLight.color*=ventana(vMundo)*tinte(vDirectionalShadowCoord[ i ],${mio});`).replace('RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT', 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n' + extra + '\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT'); };

// Cada postre: su color, cuánto entra la luz por color y cómo brilla. sab: lo que se come la gelatina de cada color
export const ASPECTO = {
  flan: { color: '#f7d88a', entra: [.5, .33, .17], brillo: .34, capa: .85 },
  pudin: { color: '#3d1c0f', entra: [.2, .08, .04], brillo: .3, capa: 1 },
  gelatina: { sabores: [{ n: 'fresa', s: [.18, 3.1, 2.5] }, { n: 'lima', s: [1.75, .12, 2.6] }, { n: 'naranja', s: [.1, .95, 3.6] }, { n: 'mora', s: [1.5, 2.7, .55] }] }
};

export class Piel {
  constructor(c, luz, { barato = false, sabor = 0 } = {}) {
    this.c = c; const g = geometria(c), gel = c.tipo == 'gelatina', A = ASPECTO[c.tipo];
    this.puntos = new T.DataTexture(new Float32Array(NV * 3 * 4), NV, 3, T.RGBAFormat, T.FloatType); this.peli = new T.DataTexture(new Uint16Array(NP * NP * 4), NP, NP, T.RGBAFormat, T.HalfFloatType); this.peli.magFilter = this.peli.minFilter = T.LinearFilter; this.peli.needsUpdate = true; this.vista = -1;
    const u = this.u = { tPuntos: { value: this.puntos }, tPeli: { value: this.peli }, uTam: { value: c.tam }, uEntra: { value: new T.Vector3(...(A.entra || [1, 1, 1])) }, uSemilla: { value: Math.random() * 50 }, uSab: { value: new T.Vector3(...(gel ? A.sabores[sabor % 4].s : [0, 0, 0])) }, ...luz };
    const m = this.m = gel ? new T.MeshPhysicalMaterial({ roughness: .07, transmission: barato ? 0 : 1, thickness: 1.1 * c.tam, ior: 1.34, envMapIntensity: 1.15, specularIntensity: 1, transparent: barato, opacity: barato ? .72 : 1, color: '#fff' }) : new T.MeshPhysicalMaterial({ color: A.color, roughness: A.brillo + .12, clearcoat: A.capa, clearcoatRoughness: .16, envMapIntensity: .95 });
    m.shadowSide = T.FrontSide; m.defines = { ...m.defines, ...(gel ? { GEL: '' } : { [c.tipo.toUpperCase()]: '' }), ...(barato ? { BARATO: '' } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); viste(s);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRe,vMundo,vTu,vTv;varying vec2 vDi;uniform sampler2D tPeli;uniform float uTam,uSemilla;uniform vec3 uEntra,uSab;float cara;vec3 paso;' + RUIDO + SUAVE)
        .replace('void main() {', LUZ + `
#ifdef USE_SHADOWMAP
// cuánta luz llega por dentro: lo que ha recorrido desde donde entra, según el mapa de sombras
vec3 dentro(vec4 c,vec3 e){vec3 q=c.xyz/c.w,s=vec3(0.);float g=r3(vec3(gl_FragCoord.xy,1.)*.7)*6.28;mat2 R=mat2(cos(g),sin(g),-sin(g),cos(g));for(int k=0;k<6;k++){float a=float(k)*2.4,r=.006+.0045*float(k);float d=unpackRGBAToDepth(texture2D(directionalShadowMap[0],q.xy+R*vec2(cos(a),sin(a))*r));float t=max(0.,(q.z-d)*FONDO);s+=exp(-t/e)*.62+exp(-t/(e*2.6))*.38;}return s/6.;}
#endif
void main() {`)
        .replace('#include <color_fragment>', `#include <color_fragment>
vec4 pe=dot(vDi-.5,vDi-.5)>.27?vec4(0.):suave(tPeli,vDi,${NP}.);float gr=max(0.,pe.r-.0035);gr=.13*(1.-exp(-gr/.13));cara=smoothstep(.0,.009,gr);vec3 pS=vRe*9.+uSemilla;
#ifdef FLAN
{float y=vRe.y;vec3 q=vRe*vec3(13.,17.,13.)+uSemilla;float po=r3(q)*r3(q*2.3+4.);diffuseColor.rgb*=.93+.13*r3(pS*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.42,.1),.24*smoothstep(.7,1.,r3(pS*.5)));float tp=smoothstep(.80,.905,y+.05*r3(vRe*vec3(5.,0.,5.)+uSemilla)-.025);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.12,.026)*(.8+.4*r3(pS*.4)),tp*.93);diffuseColor.rgb*=1.-.3*smoothstep(.56,.72,po);}
#endif
#ifdef PUDIN
diffuseColor.rgb*=.8+.4*r3(pS*.6);
#endif
#ifdef GEL
diffuseColor.rgb=vec3(1.);
#endif
paso=exp(-gr*vec3(30.,54.,112.));diffuseColor.rgb*=paso;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.09,cara);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float k=.95/(.35+uTam*.65);vec3 inc=(pe.g*vTu+pe.b*vTv)*k;normal=normalize(normal-inc*cara);
#ifndef GEL
if(cara<.99){float a=r3(vRe*26.+uSemilla),b=r3(vRe*26.+uSemilla+vec3(.35,0.,0.)),d=r3(vRe*26.+uSemilla+vec3(0.,.35,0.));normal=normalize(normal+(1.-cara)*.09*vec3(a-b,a-d,0.));}
#endif
}`)
        .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\nvec3 clearcoatNormal=normal;\n#endif').replace('#include <clearcoat_normal_fragment_maps>', '')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoatRoughness=mix(material.clearcoatRoughness,.045,cara);material.clearcoat=mix(material.clearcoat,1.,cara);\n#endif')
        .replace('#include <lights_fragment_begin>', luces(gel ? '' : `
#ifdef USE_SHADOWMAP
{vec3 L=directionalLight.color*ventana(vMundo)*tinte(vDirectionalShadowCoord[ i ],0.);reflectedLight.directDiffuse+=L*material.diffuseColor*dentro(vDirectionalShadowCoord[ i ],uEntra*uTam)*.30*(.55+.45*smoothstep(-.9,.6,dot(geometryNormal,directLight.direction)));}
#endif`, '0.'))
        .replace('#include <transmission_fragment>', gel ? `
#ifdef USE_TRANSMISSION
material.transmission=transmission;material.transmissionAlpha=1.;material.thickness=thickness;material.attenuationDistance=1e9;material.attenuationColor=vec3(1.);
{vec3 v=normalize(cameraPosition-vWorldPosition),n=inverseTransformDirection(normal,viewMatrix);float fi=max(.1,abs(dot(n,v)));vec4 tr=getIBLVolumeRefraction(n,v,.06,material.diffuseColor,material.specularColor,material.specularF90,vWorldPosition,modelMatrix,viewMatrix,projectionMatrix,material.dispersion,material.ior,material.thickness,vec3(1.),1e9);
float lar=1.05*uTam*mix(.3,1.,fi);tr.rgb*=exp(-uSab*lar)*paso;
// el sol que se queda dentro y enciende la gelatina
#ifdef USE_SHADOWMAP
vec3 q=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;float sb=0.;for(int k=0;k<8;k++){float a=float(k)*2.4,r=.004*float(k+1);sb+=step(q.z-.012,unpackRGBAToDepth(texture2D(directionalShadowMap[0],q.xy+r*vec2(cos(a),sin(a)))))*.125;}vec3 lu=directionalLights[0].color*ventana(vMundo)*mix(.25,1.,sb);tr.rgb+=lu*exp(-uSab*(.25+.55*vRe.y))*paso*(.03+.11*pow(1.-fi,1.6)+.05*smoothstep(.5,.0,vRe.y));
#endif
totalDiffuse=mix(totalDiffuse,tr.rgb,material.transmission);}
#endif
#ifdef BARATO
totalDiffuse=(directionalLights[0].color*.10*ventana(vMundo)+.42)*exp(-uSab*.8)*paso;
#endif` : '#include <transmission_fragment>');
    };
    m.customProgramCacheKey = () => c.tipo + barato;
    const o = this.o = new T.Mesh(g, m); o.frustumCulled = false; o.castShadow = !gel; o.receiveShadow = true;
    const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'hueso();vec3 transformed=mueve(position);').replace('#include <common>', '#include <common>\n' + VERT); }; o.customDepthMaterial = d; this.d = d;
    if (gel) { // lo que tiñe: la suma de fondos menos frentes da el grueso que atraviesa la luz; en alfa, dónde empieza
      const l = this.l = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, blendEquationAlpha: T.MinEquation, vertexShader: VERT + 'void main(){hueso();gl_Position=projectionMatrix*viewMatrix*vec4(mueve(position),1.);}', fragmentShader: `uniform vec3 uSab;void main(){float d=gl_FragCoord.z;gl_FragColor=vec4(uSab*d*FONDO*.62*(gl_FrontFacing?-1.:1.),d);}`.replace('FONDO', luz.fondo) }); this.ol = new T.Mesh(g, l); this.ol.frustumCulled = false; }
    m.defines.FONDO = luz.fondo; this.mueve();
  }
  mueve() { const { x, F, X } = this.c, d = this.puntos.image.data; for (let i = 0; i < NV; i++) for (let k = 0; k < 3; k++) { const f = i * 9 + k * 3, q = (k * NV + i) * 4; d[q] = F[f]; d[q + 1] = F[f + 1]; d[q + 2] = F[f + 2]; d[q + 3] = x[i * 3 + k] - F[f] * X[i * 3] - F[f + 1] * X[i * 3 + 1] - F[f + 2] * X[i * 3 + 2]; } this.puntos.needsUpdate = true; }
  moja(p) { // el grosor del caramelo y su pendiente
    if (p.version == this.vista && this.vista >= 0) return; this.vista = p.version; const d = this.peli.image.data, h = p.h, k = 1 / (2 * p.M.dx), H = T.DataUtils.toHalfFloat, de = p.M.dentro; for (let j = 0, q = 0; j < NP; j++) for (let i = 0; i < NP; i++, q++) { const a = h[q], l = i && de[q - 1] ? h[q - 1] : a, r = i < NP - 1 && de[q + 1] ? h[q + 1] : a, t = j && de[q - NP] ? h[q - NP] : a, b = j < NP - 1 && de[q + NP] ? h[q + NP] : a; if (!a && !l && !r && !t && !b && !d[q * 4]) continue; d[q * 4] = H(de[q] ? a : (l || r || t || b)); d[q * 4 + 1] = H((r - l) * k); d[q * 4 + 2] = H((b - t) * k); } this.peli.needsUpdate = true; }
  fuera() { this.o.removeFromParent(); this.ol?.removeFromParent(); this.puntos.dispose(); this.peli.dispose(); this.m.dispose(); this.d.dispose(); this.l?.dispose(); }
}
