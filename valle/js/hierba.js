// La hierba y las flores del prado. La raíz de cada brizna tiene el color del suelo que pisa; la punta, el de la estación.
import { malla, dibuja } from './gl.js';
import { SUELO } from './glsl.js';
import { dado, ruido, fbm } from './azar.js';
import { OJO, ARBOL, orilla, camino, bosque, altura } from './terreno.js';
import { f, ANIO, mod, ventana } from './tiempo.js';
import { norma } from './mat.js';
import { aCasa } from './cabana.js';

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const DOBLA = `
/** Cómo dobla el viento algo que crece en P y mide h: devuelve el desplazamiento de su punta. */
vec3 dobla(vec3 P,float h,float az){vec3 w=viento(P.xz);float k=length(w.xz),t=mVientoF.z;vec2 v=w.xz*(.62+.20*sin(t*2.6+az*40.+P.x*.8))+vec2(-mViento.y,mViento.x)*k*.12*sin(t*3.3+az*70.);float l=length(v);v*=min(1.,1.05/max(l,1e-3));return vec3(v.x*h,-h*.42*dot(v,v),v.y*h);}
`;
const BRIZNA = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 p;layout(location=2) in vec4 n;layout(location=3) in vec4 m;
uniform vec4 ajuste;out vec3 vP;out vec3 vC;${SUELO}${DOBLA}
void main(){
  vec3 P=p.xyz;float az=p.w,b2=fract(az*37.7),b3=fract(az*91.3),b4=fract(az*271.9),d=length(P-vOjo.xyz);
  float espiga=step(.80,b4)*mHierba.y,h=mHierba.x*(.50+.62*b2+.42*m.w)*mix(1.,.62,m.y)*mix(1.,.72,m.x)*(1.+.42*espiga)*ajuste.x;
  h*=1.-.35*mClima.x;                                          // la lluvia la tumba un poco
  vec3 cam=normalize(vOjo.xyz-P);float g=b3*6.2831853;vec2 dir=vec2(cos(g),sin(g));vec3 lado=normalize(mix(vec3(cam.z,0,-cam.x),vec3(dir.y,0,-dir.x),.38));
  float y=q.y,an=max(.020+.018*b3,d*vRes.z*.62)*ajuste.x*(1.-y*y*.92);an*=mix(1.,1.+1.5*sin(sat((y-.62)/.38)*3.1416)*step(.62,y),espiga);
  vec3 du=dobla(P,h,az);vec3 cae=vec3(dir.x,0,dir.y)*h*(.16+.34*b2*b2)+du;
  vec3 W=P+vec3(0,h*y*(1.-.10*y),0)+cae*y*y+lado*q.x*an;W.y-=.03;
  vec3 N=normalize(n.xyz);vec4 cv=cieloVisto(P);
  vec3 raiz=colorPrado(P,m);float hj=hojarasca(P);raiz=mix(raiz,dia(F_cerezo,(b3-.5)*40.).rgb*.8,sat(hj*1.5-.6*b4)*.7);
  float a=textureLod(uRuido,P.xz/61.,0.).r,ds=(a-.5)*16.+(b2-.5)*14.;vec3 punta=mix(dia(F_pradoLuz,ds).rgb*.72,dia(F_ribera,ds).rgb*1.15,m.z*.55);punta=mix(punta,dia(F_pradoSeco,ds).rgb*.86,smoothstep(.62,.95,a)*.5);
  vec3 c=mix(raiz*.92,punta*(.84+.34*b3),y*y*.55+y*.40);c=mix(c,dia(F_pajizo,ds).rgb*(.50+.22*b2),espiga*smoothstep(.55,.75,y));
  c=mix(c,vec3(.62,.68,.74),mNieve2.y*.62*y);
  float s=solRelieve(P)*sombraNube(P);if(s>0.)s*=mix(1.,sombraCerca(P+vec3(0,h*.5,0)+N*.1,2.),.92);
  float ao=mix(.62,1.,cv.r*cv.r)*mix(.74,1.06,y);
  vec3 L=ilumina(c,normalize(N+vec3((b3-.5)*.4,0.,(b4-.5)*.4)),s,ao,(b2-.5)*.8);
  float con=pow(sat(dot(-cam,mLuz.xyz)),2.5)*.9+.12;L+=c*vec3(1.05,1.10,.6)*mLuzC.rgb*s*con*y*.42;
  L*=1.+.34*y*(viento(P.xz).y-.35)*sat(mViento.z*2.2);             // las ondas del viento se ven porque la hierba enseña el envés
  float ni=manto(P.y,textureLod(uRuido,P.xz/23.,0.).g*.55+textureLod(uRuido,P.xz/140.,0.).r*.45,cv.g,1.);L=mix(L,nevado(vec3(0,1,0),s,1.,0.),ni*.42*y);
  vP=W;vC=aire(L,W);gl_Position=(m.x>.62||h<.03)?vec4(2.,2.,2.,1.):vVP*vec4(W,1.);
}`,
  fs: 'in vec3 vP;in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}',
};
// Las flores: cada especie tiene sus semanas y cada flor, su día.
export const FLORES = [
  // [abre, plena, declina, acaba, tamaño, altura sobre la hierba, dibujo, color, color del centro]
  { n: 'azafrán',   v: [f(3, 6), f(3, 18), f(4, 2), f(4, 16)],   t: .085, h: .10, k: 1, c: [.52, .36, .78], o: [.95, .62, .12] },
  { n: 'narciso',   v: [f(3, 26), f(4, 8), f(4, 24), f(5, 6)],   t: .095, h: .22, k: 0, c: [.98, .86, .30], o: [.96, .58, .08] },
  { n: 'ranúnculo', v: [f(4, 22), f(5, 10), f(6, 16), f(7, 4)],  t: .062, h: .95, k: 2, c: [.98, .80, .10], o: [.86, .60, .05] },
  { n: 'margarita', v: [f(4, 28), f(5, 18), f(7, 10), f(8, 2)],  t: .076, h: 1.0, k: 0, c: [.84, .83, .78], o: [.92, .64, .10] },
  { n: 'amapola',   v: [f(5, 14), f(5, 30), f(6, 28), f(7, 16)], t: .100, h: 1.05, k: 2, c: [.86, .11, .055], o: [.08, .03, .05] },
  { n: 'espliego',  v: [f(6, 10), f(6, 28), f(8, 10), f(9, 2)],  t: .125, h: 1.0, k: 3, c: [.36, .27, .72], o: [.52, .42, .86] },
  { n: 'cólquico',  v: [f(8, 30), f(9, 14), f(10, 6), f(10, 24)], t: .092, h: .12, k: 1, c: [.76, .46, .78], o: [.96, .74, .25] },
];
const FLOR = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 p;layout(location=2) in vec4 v;layout(location=3) in vec4 c;layout(location=4) in vec4 e;
out vec2 vQ;out vec3 vP;flat out vec3 vC;flat out vec3 vO;flat out vec2 vK;${DOBLA}
float vent(float x,vec4 v){x=v.x+mod(x-v.x,365.);return smoothstep(v.x,v.y,x)*(1.-smoothstep(v.z,v.w,x));}
void main(){
  float az=p.w,b2=fract(az*37.7),b3=fract(az*91.3),k=vent(mTiempo.x+(b2-.5)*9.,v),abre=smoothstep(b3*.72,b3*.72+.28,k);
  float d=length(p.xyz-vOjo.xyz),cierra=1.-.45*smoothstep(4.,-6.,mSol.w),h=max(mHierba.x*e.y,.07)*(.82+.4*b2)*(.3+.7*abre);vec3 B=p.xyz+vec3(0,h,0)+dobla(p.xyz,h,az);
  float t=max(e.x*(.8+.45*b3),d*vRes.z*2.1)*abre*mix(1.,cierra,step(e.z,2.5));vec3 cam=normalize(vOjo.xyz-B),X=normalize(cross(vec3(0,1,0),cam)),Y=normalize(mix(cross(cam,X),vec3(-cam.x,.35,-cam.z),.3));
  float g=(e.z>2.5)?(b2-.5)*.3:az*6.283;vec2 r=vec2(q.x*cos(g)-q.y*sin(g),q.x*sin(g)+q.y*cos(g));if(e.z<2.5)r.y*=.80;else r*=vec2(.42,1.35);
  vec3 W=B+(X*r.x+Y*r.y)*t;vQ=q;vP=W;vK=vec2(e.z,az);
  float s=solRelieve(p.xyz)*sombraNube(p.xyz);if(s>0.)s*=sombraCerca(B+vec3(0,.1,0),2.);vec3 N=normalize(vec3(0,1,0)+cam*.5);float con=pow(sat(dot(-cam,mLuz.xyz)),2.5)*.7;
  vec3 pc=c.rgb*(.86+.28*b2);vec3 am=ambiente(N),pn=deNoche(pc);am=mix(am,dot(am,vec3(.30,.50,.20))*vec3(1.04,1.,.99),.5*(1.-mSombraC.w));vC=aire(templa(pn*(am*1.06+mLuzC.rgb*rampa(dot(N,mLuz.xyz)+(az-.5)*.26)*s)+pc*mLuzC.rgb*s*con*.6,.62),W);vO=aire(ilumina(vec3(e.w,c.w,c.w*.18),N,s,1.,0.),W);
  gl_Position=abre<.02?vec4(2.,2.,2.,1.):vVP*vec4(W,1.);
}`,
  fs: `in vec2 vQ;in vec3 vP;flat in vec3 vC;flat in vec3 vO;flat in vec2 vK;out vec4 o;
void main(){
  float r=length(vQ),an=atan(vQ.y,vQ.x),b,ce=.26;vec3 c=vC;
  if(vK.x<.5){b=.70+.26*abs(cos(an*4.+vK.y*9.));}                 // margaritas y narcisos: pétalos sueltos
  else if(vK.x<1.5){b=.62+.32*pow(abs(cos(an*1.5)),.6);ce=.20;}    // azafranes: copa de tres
  else if(vK.x<2.5){b=.82+.12*cos(an*4.+vK.y*6.);ce=.20;c*=1.-.25*smoothstep(.2,.9,r)*step(.5,fract(an*.8+vK.y));}
  else{b=.92-.35*abs(vQ.y)+.10*sin(vQ.y*17.);ce=-1.;c*=.85+.35*step(.5,fract(vQ.y*3.+vK.y));}
  float d=b-r,a=sat(d/max(fwidth(r),1e-3)+.5);if(a<(vPlano.x>.5?.5:.03))discard;c=mix(c,vO,smoothstep(ce+.06,ce-.02,r));o=vec4(c*(1.+.10*vQ.y),a);
}`,
};

export async function creaHierba(px) {
  const { gl, q } = px, y0 = px.terreno.rapida, r = dado(88), B = [], masc = (x, z, y) => [1 - sm(.35, 1.25, camino(x, z) + .35 * ruido(x * .9, z * .9)), bosque(x, z, y), 1 - sm(0, 26, orilla(x, z)[0]), .5 + .5 * fbm(x / 60, z / 60, 3)];
  const suelo = (x, z) => { const e = .6, y = y0(x, z), n = norma([y0(x - e, z) - y0(x + e, z), 2 * e, y0(x, z - e) - y0(x, z + e)]); return [y, n]; };
  const puede = (x, z) => { const d = orilla(x, z)[0]; if (d < .7 + .5 * ruido(x / 2, z / 2)) return false; const [u, v] = aCasa(x, z); if (Math.abs(u) < 4.7 && v > -3.4 && v < 4.7) return false; if (Math.hypot(x - ARBOL[0], z - ARBOL[1]) < .85) return false; return true; };
  // matas: más juntas cerca, donde se ven una a una. La cuenta por metro cae con la distancia
  const N = 118000, R0 = 10, R1 = 150, e = .42; let n = 0, intentos = 0;
  while (n < N && intentos++ < N) {
    const d = (R0 ** e + (R1 ** e - R0 ** e) * r()) ** (1 / e), g = r.entre(-47, 47) * Math.PI / 180, cx = OJO[0] + d * Math.sin(g), cz = OJO[2] - d * Math.cos(g); if (!puede(cx, cz)) continue;
    const [yc, nn] = suelo(cx, cz), m = masc(cx, cz, yc); if (yc > 60 || r() < m[1] * .55) continue; const k = 4 + ((r() * 5) | 0), s = .10 + d * .0035;
    const gx = -nn[0] / nn[1], gz = -nn[2] / nn[1]; for (let i = 0; i < k && n < N; i++, n++) { const dx = r.gauss() * s, dz = r.gauss() * s; B.push([cx + dx, yc + gx * dx + gz * dz, cz + dz, r(), nn, m]); }
  }
  const haz = (B) => {
    const n = B.length, P = new Float32Array(n * 4), Q = new Int8Array(n * 4), M = new Uint8Array(n * 4); B.forEach((b, i) => { P.set(b.slice(0, 4), i * 4); Q.set([b[4][0] * 127, b[4][1] * 127, b[4][2] * 127, 0], i * 4); M.set(b[5].map((v) => v * 255), i * 4); });
    return malla(gl, { atr: [[0, 2, new Float32Array([-1, 0, 1, 0, -1, .42, 1, .42, -.9, .75, .9, .75, 0, 1])], [1, 4, P, 1], [2, 4, Q, 1, true], [3, 4, M, 1, true]], n: 7, modo: gl.TRIANGLE_STRIP });
  };
  r.baraja(B); const mB = haz(B);
  // la que queda a los pies de la cámara: sólo se ve en las pantallas de pie
  const rp = dado(89), C = []; for (let i = 0; i < 9000; i++) {
    const x = rp.entre(-17, 15), z = rp.entre(-13, 5), d = Math.hypot(x, z), a = Math.abs(Math.atan2(x, -z)) * 57.3; if (d > 10.3 && a < 47 || !puede(x, z)) continue; const e = .4, y = altura(x, z), nn = norma([altura(x - e, z) - altura(x + e, z), 2 * e, altura(x, z - e) - altura(x, z + e)]), m = masc(x, z, y), k = 4 + ((rp() * 5) | 0);
    for (let q = 0; q < k; q++) { const dx = rp.gauss() * .13, dz = rp.gauss() * .13; C.push([x + dx, y - (nn[0] * dx + nn[2] * dz) / nn[1], z + dz, rp(), nn, m]); }
  }
  rp.baraja(C); const mC = haz(C);
  // flores, en corros: cada especie tiene sus rincones
  const F = []; FLORES.forEach((e, k) => { let hay = 0, t = 0; const quiero = [1700, 900, 2200, 1900, 1500, 1900, 1500][k]; while (hay < quiero && t++ < quiero * 30) { const d = (R0 ** .5 + (105 ** .5 - R0 ** .5) * r()) ** 2, g = r.entre(-44, 44) * Math.PI / 180, x = d * Math.sin(g), z = -d * Math.cos(g); if (!puede(x, z) || camino(x, z) < 1.1) continue; const c = fbm(x / 15 + k * 13.7, z / 15 - k * 7.1, 3) + .25 * ruido(x / 3.1 + k, z / 3.1); if (c < .20 || r() > sm(.20, .46, c)) continue; const y = y0(x, z); if (y > 40 || bosque(x, z, y) > .3) continue; F.push([x, y, z, r(), k]); hay++; } });
  r.baraja(F); const nf = F.length, fp = new Float32Array(nf * 4), fv = new Float32Array(nf * 4), fc = new Float32Array(nf * 4), fe = new Float32Array(nf * 4); F.forEach(([x, y, z, a, k], i) => { const e = FLORES[k], v0 = e.v[0]; fp.set([x, y, z, a], i * 4); fv.set(e.v.map((d) => v0 + mod(d - v0, ANIO)), i * 4); fc.set([...e.c.map((c) => c ** 1.6), e.o[1] ** 2], i * 4); fe.set([e.t, e.h, e.k, e.o[0] ** 2], i * 4); });
  const mF = malla(gl, { atr: [[0, 2, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])], [1, 4, fp, 1], [2, 4, fv, 1], [3, 4, fc, 1], [4, 4, fe, 1]], n: 4, modo: gl.TRIANGLE_STRIP });
  Object.assign(px.p, { brizna: px.pr('brizna', BRIZNA), florprado: px.pr('florprado', FLOR) });
  return {
    datos: { briznas: n, flores: nf },
    dibuja(px, reflejo) {
      if (reflejo) return; const k = q.hierba; if (px.e.nieve.espesor < .30) { const p = px.usa('brizna'); gl.uniform4f(p.u.ajuste, Math.min(1.5, k ** -.35), 0, 0, 0); dibuja(gl, mB, k); if (px.cam.aspecto < 1.3) dibuja(gl, mC, k); }
      if (px.e.dia > f(3, 1) && px.e.dia < f(10, 28)) { px.usa('florprado'); if (q.msaa) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); dibuja(gl, mF, Math.min(1, k * 1.4)); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
    },
  };
}
