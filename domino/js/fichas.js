// Las fichas: una malla que se repite, con el canto redondeado de verdad y los puntos calculados en cada píxel (nítidos en la pequeña y en la del tamaño de un armario).
import * as T from 'three';
import { FICHA } from './juego.js';
const { tan, PI, max, min, random } = Math, NMAX = 720;
export const COLORES = ['#e2452f', '#f0952a', '#1d9a8e', '#2f66c8', '#8b3d96'].map(c => new T.Color(c).multiplyScalar(.78)), ORO = new T.Color('#e3a72f').multiplyScalar(.8);

// Cubo de tres por tres (o más) casillas por cara: las de los lados se doblan y hacen el canto. sg dice a qué esquina va cada punto
function canto(m) {
  const n = 2 * m + 2, N = [], S = [], I = []; for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const b = N.length / 3; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const f = q => q <= m ? [-1, tan(PI / 4 * (m - q) / m)] : [1, tan(PI / 4 * (q - m - 1) / m)], [su, u] = f(i), [sv, v] = f(j), a = [0, 0, 0], c = [0, 0, 0]; a[e] = s; a[(e + 1) % 3] = su * u; a[(e + 2) % 3] = sv * v; c[e] = s; c[(e + 1) % 3] = su; c[(e + 2) % 3] = sv; const l = Math.hypot(...a); N.push(...a.map(x => x / l)); S.push(...c); }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const p = b + j * n + i, q = [p, p + 1, p + n + 1, p, p + n + 1, p + n]; I.push(...(s > 0 ? q : q.reverse())); } }
  const g = new T.InstancedBufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(S, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const VERT = 'attribute vec3 medio;\n', BULTO = 'float ra=medio.y*.042;vec3 transformed=position*(medio-ra)+normal*ra;\n';
class Tanda {
  constructor(s, m, n) {
    const g = canto(m); this.n = n; this.at = {}; for (const [q, k] of [['medio', 3], ['tinte', 3], ['cara', 3]]) { const a = this.at[q] = new T.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(q, a); }
    const mat = new T.MeshPhysicalMaterial({ roughness: .34, clearcoat: .5, clearcoatRoughness: .22, envMapIntensity: .75 }); mat.onBeforeCompile = h => {
      h.vertexShader = VERT + 'attribute vec3 tinte;attribute vec3 cara;varying vec3 vL,vNl,vT,vC,vM;\n' + h.vertexShader.replace('#include <begin_vertex>', BULTO + 'vL=transformed;vNl=normal;vT=tinte;vC=cara;vM=medio;\n');
      h.fragmentShader = `varying vec3 vL,vNl,vT,vC,vM;
float punto(vec2 p,vec2 c){return length(p-c);}
float puntos(vec2 p,float v){v=floor(v+.5);float d=9.;vec2 a=abs(p);if(mod(v,2.)>.5)d=length(p);if(v>1.5)d=min(d,min(punto(p,vec2(-.28,.28)),punto(p,vec2(.28,-.28))));if(v>3.5)d=min(d,punto(a,vec2(.28)));if(v>5.5)d=min(d,punto(vec2(a.x,p.y),vec2(.28,0.)));return d;}
` + h.fragmentShader.replace('#include <color_fragment>', `
vec3 marfil=vec3(.86,.80,.68),oscuro=vT*.55;vec3 base=mix(mix(marfil,vT,.10),vT,vC.z);vec3 tinta=mix(vT*.8,vec3(.95,.91,.82),vC.z);
if(abs(vNl.z)>.8){vec2 p=vL.xy/vM.y;float v=p.y>0.?vC.x:vC.y;vec2 q=vec2(p.x,abs(p.y)-.5);if(p.y<0.)q.y=-q.y;float d=puntos(q,v),w=fwidth(p.x)*1.2+.004;
 float m=1.-smoothstep(.088-w,.088+w,d);base=mix(base,tinta*(.86+.14*smoothstep(-.09,.09,q.y-floor(q.y+.5))),m);
 float r=1.-smoothstep(.012,.012+w,abs(p.y));r*=1.-smoothstep(.36,.38,abs(p.x));base=mix(base,tinta*.8,r*.8);}
diffuseColor.rgb=base*(.80+.20*smoothstep(-1.,-.55,vL.y/vM.y));`); };
    const o = this.o = new T.InstancedMesh(g, mat, n); o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    const d = o.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = h => { h.vertexShader = VERT + h.vertexShader.replace('#include <begin_vertex>', BULTO); }; s.add(o); this.i = 0;
  }
  mete(f, p, q, c) { const i = this.i++; if (i >= this.n) return; M.compose(p, q, U); M.toArray(this.o.instanceMatrix.array, i * 16); const { medio, tinte, cara } = this.at; medio.setXYZ(i, FICHA.ancho * f.k * f.w / 2, FICHA.alto * f.k / 2, FICHA.grueso * f.k / 2); tinte.setXYZ(i, c.r, c.g, c.b); cara.setXYZ(i, f.va, f.vb, f.pinta); }
  acaba() { this.o.count = this.i; this.i = 0; this.o.instanceMatrix.needsUpdate = true; for (const a of Object.values(this.at)) a.needsUpdate = true; }
}
const M = new T.Matrix4, U = new T.Vector3(1, 1, 1), P = new T.Vector3, Q = new T.Quaternion, Q2 = new T.Quaternion, EJE = new T.Vector3;
export class Fichas {
  constructor(s, fina) { this.normal = new Tanda(s, fina ? 2 : 1, NMAX); this.grandes = new Tanda(s, 5, 12); }
  // amago: cuánto se inclina la primera, para pedir el toque
  pon(j, dt, amago) {
    const a = j.resto * 240; for (const f of j.fichas) { const c = f.c, o = f.pose; f.va ??= 1 + (random() * 6 | 0); f.vb ??= 1 + (random() * 6 | 0); f.pinta ??= 0;
      if (j.fase == 'levanta' && o) { P.set(o.x, o.y, o.z); Q.set(o.qx, o.qy, o.qz, o.qw); } else { P.set(c.ax + (c.x - c.ax) * a, c.ay + (c.y - c.ay) * a, c.az + (c.z - c.az) * a); Q.set(c.bx, c.by, c.bz, c.bw).slerp(Q2.set(c.qx, c.qy, c.qz, c.qw), min(1, a)); }
      f.pinta += (((f.cae || f.toco || f.por && c.derecha < .99) && j.fase != 'levanta' && j.fase != 'pon' ? 1 : 0) - f.pinta) * min(1, dt * 9); // la ola las va pintando
      const v = j.t - f.nace; if (f.propia && v < .13) P.y += 1.5 * (1 - (v / .13) ** 2); if (amago && f == j.primera) { const h = FICHA.alto / 2, g = FICHA.grueso / 2, s = Math.sin(f.giro), k = Math.cos(f.giro), u = Math.sin(amago), w = Math.cos(amago); P.x += s * (g - g * w + h * u); P.z += k * (g - g * w + h * u); P.y += h * w + g * u - h; Q.premultiply(Q2.setFromAxisAngle(EJE.set(k, 0, -s), amago)); }
      (f.k > 3 ? this.grandes : this.normal).mete(f, P, Q, f.w > 1 ? ORO : COLORES[(f.orden / 5 | 0) % 5]); }
    this.normal.acaba(); this.grandes.acaba();
  }
}
