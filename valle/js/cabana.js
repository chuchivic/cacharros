// Lo que han hecho las manos: la cabaña, el puente, la valla y el columpio del cerezo. Todo son tablas, vigas y piedra.
import { malla, dibuja } from './gl.js';
import { AL_CENTRO } from './glsl.js';
import { MECE } from './arbol.js';
import { dado } from './azar.js';
import { CABANA, PUENTE, ARBOL, altura } from './terreno.js';
import { norma, cruz, punto, resta, suma, esc, largo } from './mat.js';

const MAT = { tabla: 0, viga: 1, teja: 2, piedra: 3, vidrio: 4, puerta: 5, marco: 6, cuerda: 7, lena: 8 };
const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mez = (a, b, t) => a + (b - a) * t;

/** El banco del carpintero: acumula caras con su material y sus medidas en metros, para que las vetas salgan a escala. */
class Taller {
  constructor() { this.P = []; this.N = []; this.U = []; this.I = []; }
  cara(a, b, c, d, mat, tono = 0, n = norma(cruz(resta(b, a), resta(d, a)))) {
    const k = this.P.length / 3, w = largo(resta(b, a)), h = largo(resta(d, a)); this.P.push(...a, ...b, ...c, ...d); this.U.push(0, 0, tono, mat, w, 0, tono, mat, w, h, tono, mat, 0, h, tono, mat);
    for (let i = 0; i < 4; i++) this.N.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); this.I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** Caja con centro c, ejes X, Y, Z y semimedidas a, b, e. */
  caja(c, X, Y, Z, a, b, e, mat, tono = 0) {
    const v = (i, j, k) => [0, 1, 2].map((q) => c[q] + X[q] * a * i + Y[q] * b * j + Z[q] * e * k), m = this;
    m.cara(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1), mat, tono); m.cara(v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1), mat, tono); m.cara(v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), mat, tono);
    m.cara(v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), mat, tono); m.cara(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1), mat, tono); m.cara(v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1), mat, tono);
  }
  /** Palo de p a q, de ancho y alto dados. */
  palo(p, q, an, al, mat = MAT.viga, tono = 0) { const X = norma(resta(q, p)), Z = norma(cruz(X, Math.abs(X[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), Y = cruz(Z, X); this.caja(esc(suma(p, q), .5), X, Y, Z, largo(resta(q, p)) / 2, al / 2, an / 2, mat, tono); }
  malla(gl) { return malla(gl, { atr: [[0, 3, new Float32Array(this.P)], [1, 4, new Int8Array(this.N), 0, true], [2, 4, new Float32Array(this.U)]], idx: new Uint32Array(this.I) }); }
}

// ---------- La cabaña: cumbrera a lo largo de U, fachada hacia V ----------
export const EJE = { U: [.961, 0, -.276], V: [.276, 0, .961], largo: 4.2, fondo: 3.1, muro: 2.7, vuela: .78, testero: .72, base: 2.15 };
const enCasa = (u, y, v) => [CABANA[0] + EJE.U[0] * u + EJE.V[0] * v, EJE.base + y, CABANA[1] + EJE.U[2] * u + EJE.V[2] * v];
/** Coordenadas de la casa de un punto del suelo: [a lo largo, hacia la fachada]. */
export const aCasa = (x, z) => { const a = x - CABANA[0], b = z - CABANA[1]; return [a * EJE.U[0] + b * EJE.U[2], a * EJE.V[0] + b * EJE.V[2]]; };
const MEDIO = EJE.fondo + EJE.vuela, CAIDA = MEDIO * 1.04, CUMBRE = EJE.muro + CAIDA * (1.12 * (EJE.fondo / MEDIO) - .12 * (EJE.fondo / MEDIO) ** 2) + .10;
/** El tejado, un poco vencido por los años. u y v van de -1 a 1; alza lo separa hacia arriba. */
const tejado = (u, v, alza = 0) => { const s = Math.abs(v), y = CUMBRE - CAIDA * (1.12 * s - .12 * s * s) - .13 * (1 - u * u) * (1 - .6 * s); return enCasa(u * (EJE.largo + EJE.testero), y + alza, v * MEDIO); };
export const CHIMENEA = enCasa(2.0, CUMBRE + 1.45, -.75);

function casa(T) {
  const { U, V, largo: L, fondo: F } = EJE, Y = [0, 1, 0], neg = (a) => esc(a, -1), muro = (x) => (1.12 * x - .12 * x * x) * CAIDA;
  T.caja(enCasa(0, .02, 0), U, Y, V, L + .10, .42, F + .10, MAT.piedra);                                              // zócalo
  // fachadas largas y testeros (los testeros siguen la curva del tejado)
  for (const s of [1, -1]) { const a = enCasa(-L * s, .44, F * s), b = enCasa(L * s, .44, F * s); T.cara(a, b, enCasa(L * s, EJE.muro + .1, F * s), enCasa(-L * s, EJE.muro + .1, F * s), MAT.tabla, .3 + .2 * s); }
  for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const v0 = mez(-1, 1, i / 10), v1 = mez(-1, 1, (i + 1) / 10), h = (v) => CUMBRE - muro(Math.abs(v) * F / MEDIO) - .12, q = [enCasa(L * s, .44, -v0 * F * s), enCasa(L * s, .44, -v1 * F * s), enCasa(L * s, h(v1), -v1 * F * s), enCasa(L * s, h(v0), -v0 * F * s)], k = T.U.length; T.cara(...q, MAT.tabla, .7, esc(U, s)); T.U[k + 1] = 0; for (const j of [2, 3]) T.U[k + j * 4 + 1] = (j === 2 ? h(v1) : h(v0)) - .44; T.U[k + 1 + 4] = 0; }
  // esquinas, dintel y vigas que asoman
  for (const a of [-1, 1]) for (const b of [-1, 1]) T.palo(enCasa(a * L, 0, b * F), enCasa(a * L, EJE.muro + .1, b * F), .24, .24, MAT.viga, .2);
  for (const s of [-1, 1]) for (let i = -4; i <= 4; i++) T.palo(enCasa(i * 1.02, EJE.muro + .02, s * (F - .1)), enCasa(i * 1.02, EJE.muro - .52, s * (F + .66)), .09, .12, MAT.viga, .4);
  // tejado: tablero de dos caras con canto
  const nu = 10, nv = 14; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const u0 = mez(-1, 1, i / nu), u1 = mez(-1, 1, (i + 1) / nu), v0 = mez(-1, 1, j / nv), v1 = mez(-1, 1, (j + 1) / nv), k = T.U.length;
    T.cara(tejado(u0, v1), tejado(u1, v1), tejado(u1, v0), tejado(u0, v0), MAT.teja, 0); const lx = (L + EJE.testero), a = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; a.forEach(([u, v], q) => { T.U[k + q * 4] = u * lx; T.U[k + q * 4 + 1] = Math.abs(v) * MEDIO * 1.45; });
    T.cara(tejado(u0, v0, -.13), tejado(u1, v0, -.13), tejado(u1, v1, -.13), tejado(u0, v1, -.13), MAT.viga, .5);
  }
  for (const s of [-1, 1]) for (let i = 0; i < nu; i++) { const a = mez(-1, 1, i / nu), b = mez(-1, 1, (i + 1) / nu), q = [tejado(a, s, -.15), tejado(b, s, -.15), tejado(b, s, .02), tejado(a, s, .02)]; T.cara(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), MAT.viga, .8, esc(V, s)); }
  for (const s of [-1, 1]) for (let j = 0; j < nv; j++) { const a = mez(-1, 1, j / nv), b = mez(-1, 1, (j + 1) / nv), q = [tejado(s, b, -.24), tejado(s, a, -.24), tejado(s, a, .03), tejado(s, b, .03)]; T.cara(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), MAT.marco, .15, esc(U, s)); }
  // chimenea
  T.caja(enCasa(2.0, (CUMBRE + 1.1) / 2 + 1.2, -.75), U, Y, V, .44, (CUMBRE + 1.1) / 2 - 1.2 + .1, .42, MAT.piedra); T.caja(enCasa(2.0, CUMBRE + 1.27, -.75), U, Y, V, .55, .08, .53, MAT.piedra, .4);
  // puerta y ventanas: [a lo largo, alto del centro, semiancho, semialto]
  const hueco = (pon, X, w, h, mat, marco = .1) => { const Z = cruz(X, Y); T.caja(pon(0, 0, .02), X, Y, Z, w + marco, h + marco, .05, MAT.marco); T.caja(pon(0, 0, .05), X, Y, Z, w, h, .05, mat); if (mat === MAT.vidrio) { T.caja(pon(0, 0, .10), X, Y, Z, .035, h, .03, MAT.marco, .1); T.caja(pon(0, h * .1, .10), X, Y, Z, w, .035, .03, MAT.marco, .1); } };
  const frente = (u, y) => (a, b, c) => enCasa(u + a, y + b, F + c), lado = (v, y) => (a, b, c) => enCasa(-L - c, y + b, v + a);
  hueco(frente(-.25, 1.45), U, .52, 1.0, MAT.puerta, .13); for (const u of [-2.55, 1.75]) { hueco(frente(u, 1.62), U, .62, .52, MAT.vidrio); T.caja(enCasa(u, .98, F + .16), U, Y, V, .78, .09, .13, MAT.viga, .9); }
  hueco(lado(.2, 1.62), V, .58, .52, MAT.vidrio); hueco(lado(0, 3.95), V, .34, .36, MAT.vidrio, .08);
  // corredor de tablas, dos pies derechos y la leña bajo el alero
  T.caja(enCasa(-.2, .12, F + .62), U, Y, V, L * .92, .07, .60, MAT.tabla, .1); T.caja(enCasa(-.25, .02, F + 1.42), U, Y, V, .8, .05, .22, MAT.piedra, .3);
  T.caja(enCasa(3.25, .92, F + .30), U, Y, V, .72, .72, .26, MAT.lena, .2); T.caja(enCasa(L + .34, .78, .8), V, Y, neg(U), 1.7, .72, .28, MAT.lena, .6);
}
// ---------- El puente ----------
const PA = PUENTE.x - PUENTE.largo / 2, PB = PUENTE.x + PUENTE.largo / 2, yA = altura(PA - .3, PUENTE.z) + .04, yB = altura(PB + .3, PUENTE.z) + .04;
const arco = (t, alza = 0, z = 0) => [mez(PA, PB, t), mez(yA, yB, t) + 1.12 * 4 * t * (1 - t) + alza, PUENTE.z + z];
function puente(T) {
  const r = dado(7), W = .95, n = 58, m = 16;
  for (let i = 0; i < n; i++) { const a = arco(i / n), b = arco((i + 1) / n), X = norma(resta(b, a)), Y = cruz([0, 0, 1], X), c = esc(suma(a, b), .5); T.caja([c[0], c[1] + r.gauss() * .008, c[2] + r.gauss() * .03], X, Y, [0, 0, 1], largo(resta(b, a)) * .44, .035, W + .06, MAT.tabla, r()); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < m; i++) { T.palo(arco(i / m, -.15, s * (W - .12)), arco((i + 1.03) / m, -.15, s * (W - .12)), .14, .24, MAT.viga, .3); T.palo(arco(i / m, 1.02, s * (W + .02)), arco((i + 1.03) / m, 1.02, s * (W + .02)), .11, .09, MAT.viga, .7); T.palo(arco(i / m, .55, s * W), arco((i + 1.03) / m, .55, s * W), .06, .07, MAT.viga, .6); }
    for (let i = 0; i <= 8; i++) { const t = lim(i / 8, .004, .996), p = arco(t, -.3, s * W), q = arco(t, 1.10 + (i % 8 ? 0 : .16), s * (W + .02)); T.palo(p, q, i % 8 ? .10 : .16, i % 8 ? .10 : .16, MAT.viga, r()); }
    for (const t of [.30, .70]) T.palo([arco(t)[0] + (t < .5 ? -.25 : .25), -1.9, PUENTE.z + s * (W + .12)], arco(t, -.2, s * (W - .1)), .17, .17, MAT.viga, .1);
  }
  for (const t of [.30, .70]) T.palo(arco(t, -.36, -W - .2), arco(t, -.36, W + .2), .16, .18, MAT.viga, .2);
  for (const [x, y] of [[PA, yA], [PB, yB]]) T.caja([x, y - .42, PUENTE.z], [1, 0, 0], [0, 1, 0], [0, 0, 1], .34, .40, W + .18, MAT.piedra, .5);
}
function valla(T, puntos, r) {
  const P = []; for (let i = 0; i < puntos.length - 1; i++) { const [a, b] = [puntos[i], puntos[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.1)); for (let k = 0; k < n; k++) P.push([mez(a[0], b[0], k / n), mez(a[1], b[1], k / n)]); } P.push(puntos.at(-1));
  const pie = P.map(([x, z]) => [x + r.gauss() * .07, altura(x, z), z + r.gauss() * .07]); pie.forEach((p) => T.palo([p[0], p[1] - .3, p[2]], [p[0] + r.gauss() * .06, p[1] + 1.12 + r.gauss() * .05, p[2] + r.gauss() * .06], .13, .13, MAT.viga, r()));
  for (let i = 0; i < pie.length - 1; i++) for (const h of [.46, .88]) { const a = suma(pie[i], [0, h + r.gauss() * .035, .07]), b = suma(pie[i + 1], [0, h + r.gauss() * .035, .07]), d = norma(resta(b, a)); T.palo(resta(a, esc(d, .16)), suma(b, esc(d, .16)), .055, .11, MAT.viga, r()); }
}
/** Dónde colgar el columpio: una rama baja, gruesa y tumbada a la derecha del tronco. */
function rama(nodos) { let m = null, p = -1e9; nodos.forEach((n) => { if (n.p[1] < 3.4 || n.p[1] > 5.9 || n.p[0] < 1.7 || n.p[0] > 5.4 || n.g < .022) return; const k = Math.min(n.g, .09) * 12 - Math.abs(n.p[0] - 3) * .4 - Math.max(0, n.p[1] - 4.2) * .75 + Math.min(n.p[2], 1.4) * .2; if (k > p) { p = k; m = n; } }); return m; }

const OBRA = {
  vs: `layout(location=0) in vec3 p;layout(location=1) in vec4 n;layout(location=2) in vec4 u;out vec3 vP;out vec3 vN;out vec3 vU;flat out float vM;
#ifdef COLUMPIO
uniform vec4 cuelga;${MECE}
#endif
void main(){vec3 P=p;vec3 N=n.xyz;
#ifdef COLUMPIO
  // péndulo: lo mueve el mismo viento, a su compás
  vec3 w=viento(cuelga.xz+ARBOL);float a=length(w.xz)*.30*sin(mTiempo.z*1.42)*(.6+.4*sin(mTiempo.z*.13))+mSacude.x*.35*sin(mSacude.y*2.2),b=length(w.xz)*.10*sin(mTiempo.z*1.17+1.),c=cos(a),s=sin(a);
  P=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z+p.y*b);N=vec3(N.x*c-N.y*s,N.x*s+N.y*c,N.z);P+=mece(cuelga.xyz,cuelga.w)+PIE;
#endif
  vU=u.xyz;vM=u.w;
#ifndef SOMBRA
  float e=smoothstep(.75,.95,N.y)*manto(P.y,.5,.5,1.)*abierto(P)*mNieve.y;P.y+=e*.42;
#endif
  vP=P;vN=N;gl_Position=vVP*vec4(P,1.);}`,
  fs: `in vec3 vP;in vec3 vN;in vec3 vU;flat in float vM;out vec4 o;${AL_CENTRO}
void main(){
#ifdef SOMBRA
  o=vec4(1.);
#else
  if(vPlano.x>.5&&vP.y<vPlano.y)discard;
  vec2 uv=proy(vP);vec3 N=normalize(vN);bool tumba=vM<.5||vM>1.5&&vM<2.5;Trazo t=trazo(uv,tumba?1.:2.,2.7);vec3 P=alCentro(vP,uv,t.d*.7,7.);float duda=t.id-.5,h=vP.y-${EJE.base.toFixed(2)},emi=0.,ao=1.;vec3 c;
  float r=textureLod(uRuido,vU.xy*vec2(.31,.9)+vU.z*3.7,0.).g,ancho=max(fwidth(vU.y),1e-3);
  if(vM<.5){float k=floor(vU.y/.27+.001),f=fract(vU.y/.27);c=mix(vec3(.175,.095,.055),vec3(.33,.19,.105),azar1(k*3.71+vU.z*19.)*.6+r*.4);c*=1.-.45*smoothstep(.12+ancho,.0,min(f,1.-f));}
  else if(vM<1.5)c=mix(vec3(.120,.075,.052),vec3(.235,.150,.100),vU.z*.5+r*.5);
  else if(vM<2.5){float fi=vU.y/.36,k=floor(fi),x=vU.x/.34+.5*mod(k,2.)+azar1(k)*.4,q=azar2(vec2(floor(x),k));c=mix(vec3(.185,.080,.058),vec3(.33,.150,.100),q*.75+duda*.3+.12);c*=1.-.38*smoothstep(.80,1.,fract(fi));c=mix(c,vec3(.13,.16,.07),smoothstep(.62,.95,textureLod(uRuido,vP.xz/7.,0.).g+duda*.2)*.5);}
  else if(vM<3.5){float q=textureLod(uRuido,vec2(floor(vU.x/.42+.5*mod(floor(vU.y/.26),2.)),floor(vU.y/.26))*.137+vU.z,0.).a;c=dia(F_roca,0.).rgb*mix(.62,1.15,q);}
  else if(vM<4.5){c=vec3(.035,.045,.055);emi=1.;}
  else if(vM<5.5){float f=fract(vU.x/.21);c=vec3(.055,.135,.135)*(.8+.4*azar1(floor(vU.x/.21)))*(1.-.4*smoothstep(.12,0.,min(f,1.-f)));}
  else if(vM<6.5)c=vec3(.66,.56,.42)*(1.-vU.z*2.2);
  else if(vM<7.5)c=vec3(.40,.32,.22);
  else{vec2 q=vU.xy/.17,i=floor(q+vec2(.5*mod(floor(q.y),2.),0.));vec2 f=fract(q+vec2(.5*mod(floor(q.y),2.),0.))-.5;float d=length(f),b=azar2(i+7.);c=mix(vec3(.50,.32,.18),vec3(.30,.17,.095),b)*(1.-.8*smoothstep(.34,.50,d))*(1.-.18*step(.5,fract(d*9.)));}
  if(vP.x>${(CABANA[0] - 9).toFixed(1)}&&vM!=2.&&vP.z<${(CABANA[1] + 8).toFixed(1)}&&N.y<.7)ao=mix(1.,.50,smoothstep(1.5,2.9,h)*step(h,3.4))*mix(.72,1.,smoothstep(-.1,.9,h));
  if(N.y<-.3)ao*=.45;c*=mix(vec3(1.),vec3(.70,.72,.76),mClima.x*.6);
  float s=solRelieve(vP)*sombraNube(vP);if(s>0.)s*=sombraCerca(P+N*.09+mLuz.xyz*.04,1.4);
  vec3 L=ilumina(c,N,s,ao,duda*.8);
  if(emi>.5){vec3 v=normalize(vP-vOjo.xyz),re=reflect(v,N);re.y=abs(re.y);L=mix(L,mix(mHoriz.rgb,mMedio.rgb,sat(re.y*3.))*.55,.6);L=mix(L,vec3(1.75,.86,.30)*(.72+.5*r+.10*sin(mTiempo.z*1.3+vP.x)),mVentana.x*.96);}
  else L+=c*vec3(1.6,.72,.24)*mVentana.x*.32*smoothstep(3.4,1.,length(vP.xz-vec2(${enCasa(-.4, 0, EJE.fondo + .4).map((v) => v.toFixed(2)).filter((_, i) => i !== 1).join(',')})))*smoothstep(3.,.4,h);
  // nieve: en lo que mira al cielo y no tiene nada encima
  float ni=smoothstep(.45,.75,N.y+duda*.2)*abierto(vP);ni*=abs(vM-2.)<.5?smoothstep(.02,.5,mNieve2.x-r*.35):manto(vP.y,.5+duda*.4,.5,1.);
  L=mix(L,nevado(normalize(N+vec3(0,.4,0)),s,1.,duda),sat(ni)*step(emi,.5));L=mix(L,L*1.1+vec3(.05,.06,.075),mNieve2.y*.45*smoothstep(.2,.8,N.y));
  L*=1.+duda*.14+(t.cerda-.5)*.14;o=vec4(aire(L,vP),1.);
#endif
}`,
};
// La nieve del tejado: una manta que engorda, se redondea en la cumbre y en el alero, y al fundirse se abre por corros
const MANTA = {
  vs: `layout(location=0) in vec3 p;layout(location=1) in vec3 q;out vec3 vP;out vec3 vN;out float vE;
float grueso(vec2 k,vec3 p){float bo=min(min(1.-abs(k.x),1.-abs(k.y))*4.5,1.);float r=textureLod(uRuido,p.xz/5.3,0.).g;float a=sat((mNieve2.x*1.45-r*.62)/.8);return a*sqrt(max(0.,1.-(1.-bo)*(1.-bo)));}
void main(){float g=grueso(q.xy,p);vE=g;vP=p+vec3(0.,g*(.40+.09*sin(q.x*7.))*(1.+.35*(1.-abs(q.y)))+.012,0.);
  float e=.05;vec2 d=vec2(grueso(q.xy+vec2(e,0.),p)-g,grueso(q.xy+vec2(0.,e),p)-g)*vec2(.42/${((EJE.largo + EJE.testero) * .05).toFixed(3)},.42/${(MEDIO * .05).toFixed(3)});
  vec3 U=vec3(${EJE.U.join(',')}),V=vec3(${EJE.V.join(',')});vN=normalize(vec3(0,1,0)+V*(sign(q.y)*.78*smoothstep(0.,.22,abs(q.y))*mix(1.,.8,g)-d.y)-U*d.x);gl_Position=vVP*vec4(vP,1.);}`,
  fs: `in vec3 vP;in vec3 vN;in float vE;out vec4 o;void main(){
  if(vE<.035||(vPlano.x>.5&&vP.y<vPlano.y))discard;Trazo t=trazo(proy(vP),1.,1.9);float s=solRelieve(vP)*sombraNube(vP);if(s>0.)s*=sombraCerca(vP+normalize(vN)*.12,1.4);
  vec3 L=nevado(normalize(vN),s,.98,(t.id-.5)*.8);o=vec4(aire(L*(1.+(t.id-.5)*.07+(t.cerda-.5)*.07),vP),1.);}`,
};

export async function creaCabana(px) {
  const { gl } = px, T = new Taller(), r = dado(33); casa(T); puente(T);
  valla(T, [[13.8, -60.4], [13.0, -65.5], [13.4, -71.5], [15.6, -77]], r); valla(T, [[17.8, -58.9], [23.4, -57.6], [29.6, -58.4], [35.2, -61.6]], r);
  const mO = T.malla(gl);
  // manta del tejado: malla apretada junto a los bordes
  const linea = (n) => { const L = []; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1; L.push(Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.5)); } return L; }, A = linea(26), B = linea(22), P = [], Q = [], I = [];
  A.forEach((u, i) => B.forEach((v, j) => { P.push(...tejado(u * 1.012, v * 1.015, .01)); Q.push(u, v, 0); if (i && j) { const a = (i - 1) * B.length + j - 1, b = i * B.length + j - 1; I.push(a, b, a + 1, a + 1, b, b + 1); } })); const mM = malla(gl, { atr: [[0, 3, new Float32Array(P)], [1, 3, new Float32Array(Q)]], idx: new Uint32Array(I) });
  // columpio
  const n = rama(px.arbol.nodos), C = new Taller(), hondo = n ? n.p[1] + px.arbol.pie[1] - altura(ARBOL[0] + n.p[0], ARBOL[1] + n.p[2]) - .62 : 3, dir = { y: px.arbol.pie[1] };
  for (const s of [-1, 1]) C.palo([s * .33, .05, 0], [s * .30, -hondo, 0], .045, .045, MAT.cuerda); C.caja([0, -hondo, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], .44, .035, .15, MAT.tabla, .9); const mC = C.malla(gl), D = { PIEY: dir.y.toFixed(3), COLUMPIO: 1 };
  Object.assign(px.p, { obra: px.pr('obra', OBRA), obraS: px.pr('obraS', OBRA, { SOMBRA: 1 }), columpio: px.pr('columpio', OBRA, D), columpioS: px.pr('columpioS', OBRA, { ...D, SOMBRA: 1 }), manta: px.pr('manta', MANTA) });
  const col = (p) => { gl.uniform4f(px.usa(p).u.cuelga, ...n.p, n.peso); dibuja(gl, mC); };
  return {
    datos: { triangulos: (T.I.length + I.length) / 3, columpio: n && n.p.map((v) => +v.toFixed(1)) },
    sombra(px) { px.usa('obraS'); dibuja(gl, mO); if (n) col('columpioS'); },
    dibuja(px) { px.usa('obra'); dibuja(gl, mO); if (n) col('columpio'); if (px.e.nieve.tejado > .003) { px.usa('manta'); dibuja(gl, mM); } },
  };
}
