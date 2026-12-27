// El gran cerezo. Las ramas crecen hacia puntos repartidos por la copa (colonización del espacio) y cada hoja y cada flor
// lleva escrito su propio calendario: cuándo brota, cuánto se adelanta su color, cuándo se suelta y dónde cae.
import { dado } from './azar.js';
import { ARBOL, altura, orilla, rio, CERCA } from './terreno.js';
import { f, ANIO, mod } from './tiempo.js';
import { malla, dibuja } from './gl.js';
import { AL_CENTRO, SUELO } from './glsl.js';
import { RUMBO } from './mundo.js';
import { norma, cruz, punto, resta, suma, esc, largo } from './mat.js';

// Las masas de la copa, compuestas a mano: [x, y, z, rx, ry, rz] desde el pie del tronco
const MASAS = [[-4.5, 6.9, .9, 2.7, 1.55, 2.3], [-2.3, 9.7, -.7, 2.7, 1.8, 2.5], [.7, 11.7, .1, 2.8, 1.8, 2.5], [3.5, 10.0, -.5, 2.6, 1.65, 2.4], [5.9, 7.4, .5, 2.6, 1.45, 2.3], [1.9, 7.9, 2.9, 2.5, 1.5, 2.0], [-1.7, 7.0, 3.1, 2.2, 1.3, 1.9],
  [.3, 8.2, -3.3, 2.7, 1.6, 2.1], [-4.7, 8.7, -2.2, 2.0, 1.3, 1.9], [4.9, 8.9, -2.5, 2.1, 1.3, 1.9], [8.1, 5.9, .2, 1.7, .95, 1.6], [-6.9, 5.5, -.4, 1.6, .9, 1.5], [3.5, 5.7, 3.4, 1.8, .95, 1.6], [-3.6, 5.1, 2.8, 1.5, .85, 1.4]].map(([x, y, z, a, b, c]) => [x, y > 5 ? 5 + (y - 5) * .87 : y, z, a, b * .97, c]);

function esqueleto() {
  const r = dado(2024), A = [];
  MASAS.forEach(([x, y, z, a, b, c], k) => { const n = Math.round(46 * (a * b * c) ** .72) + 40; for (let i = 0; i < n; i++) { const d = r.esfera(), q = Math.cbrt(mez(.10, 1, r())); A.push([x + d[0] * q * a, y + d[1] * q * b, z + d[2] * q * c, k]); } });
  const N = [], nodo = (p, padre) => { N.push({ p, padre, hijos: 0, h: [] }); if (padre >= 0) { N[padre].hijos++; N[padre].h.push(N.length - 1); } return N.length - 1; };
  let u = nodo([0, -.35, 0], -1); for (const p of [[.06, .3, 0], [.24, .85, .03], [.44, 1.4, .05], [.52, 1.95, .02], [.40, 2.5, -.05], [.18, 3.0, -.09]]) u = nodo(p, u);
  const cerca = A.map(() => [1e9, 0]), vivos = A.map((_, i) => i); let nuevos = N.map((_, i) => i).slice(4);
  for (let it = 0; it < 90 && vivos.length; it++) {
    for (const i of vivos) for (const j of nuevos) { const p = N[j].p, d = (p[0] - A[i][0]) ** 2 + (p[1] - A[i][1]) ** 2 + (p[2] - A[i][2]) ** 2; if (d < cerca[i][0]) cerca[i] = [d, j]; }
    const tira = new Map(); for (let q = vivos.length - 1; q >= 0; q--) { const i = vivos[q], [d, j] = cerca[i]; if (d < .42 * .42) { vivos.splice(q, 1); continue; } if (d > 9 * 9) continue; const v = norma(resta(A[i], N[j].p)), t = tira.get(j) || [0, 0, 0]; tira.set(j, suma(t, v)); }
    nuevos = []; const paso = it < 12 ? .46 : .34;
    for (const [j, v] of tira) {
      const n = N[j], ant = n.padre >= 0 ? norma(resta(n.p, N[n.padre].p)) : [0, 1, 0]; if (n.hijos > 2) continue;
      let d = norma(suma(suma(norma(v), esc(ant, .55)), [r.gauss() * .10, .06 + r.gauss() * .10, r.gauss() * .10])); const p = suma(n.p, esc(d, paso));
      if (n.h.some((m) => largo(resta(N[m].p, p)) < .12)) continue; nuevos.push(nodo(p, j));
    }
    if (!nuevos.length) break;
  }
  // ramillas en las puntas: en invierno son la copa
  const finos = N.length; for (let i = 7; i < finos; i++) { const n = N[i], k = n.hijos === 0 ? 4 : n.hijos === 1 && r() < .42 ? 1 : 0; n.punta = n.hijos === 0; for (let q = 0; q < k; q++) { const ant = norma(resta(n.p, N[n.padre].p)), e = r.esfera(); let d = norma(suma(esc(ant, .8), [e[0] * .9, e[1] * .7 + .16, e[2] * .9])), u = i, l = r.entre(.16, .30); for (let s = 0; s < 2 + (r() < .5); s++) { u = nodo(suma(N[u].p, esc(d, l)), u); N[u].fina = true; d = norma(suma(d, [r.gauss() * .22, .08 + r.gauss() * .16, r.gauss() * .22])); l *= .8; } } }
  // suaviza los tramos y reparte el grosor: la sección de una rama es la suma de las que salen de ella
  for (let v = 0; v < 2; v++) { const Q = N.map((n) => n.p); N.forEach((n, i) => { if (n.padre < 4 || n.hijos !== 1 || n.fina) return; const h = n.h[0]; n.p = suma(esc(Q[i], .5), esc(suma(Q[n.padre], Q[h]), .25)); }); }
  const E = 2.02; N.forEach((n) => { n.s = 0; }); for (let i = N.length - 1; i > 0; i--) { const n = N[i]; if (!n.hijos) n.s = n.fina ? .0062 ** E : .011 ** E; n.g = n.s ** (1 / E); N[n.padre].s += n.s; } N[0].g = N[0].s ** (1 / E);
  N.forEach((n) => { n.L = n.padre < 0 ? 0 : N[n.padre].L + largo(resta(n.p, N[n.padre].p)); n.g = Math.max(n.g * 1.0, .0075); if (n.p[1] < 1.4) n.g *= 1 + .85 * Math.exp(-Math.max(0, n.p[1]) / .42); n.peso = lim((n.L - 2.4) / 11) ** 1.25 * (n.fina ? 1.12 : 1); });
  return { N, r, A };
}
const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mez = (a, b, t) => a + (b - a) * t;

/** Tubos de las ramas y, encima, una tira de nieve que engorda. */
function corteza(N) {
  const hijos = N.map(() => []); N.forEach((n, i) => { if (n.padre >= 0) hijos[n.padre].push(i); });
  const P = [], Q = [], E = [], I = [], nP = [], nE = [], nI = [];
  const cadena = (ini, desde) => {
    let i = ini; const C = [desde]; while (i >= 0) { C.push(i); const h = hijos[i]; if (!h.length) break; let m = h[0]; for (const q of h) if (N[q].g > N[m].g) m = q; for (const q of h) if (q !== m) pend.push([q, i]); i = m; }
    const g0 = desde >= 0 ? Math.min(N[desde].g, N[ini].g * 1.12) : N[ini].g; const pts = C.filter((c) => c >= 0), lados = N[ini].g > .16 ? 11 : N[ini].g > .06 ? 7 : N[ini].g > .02 ? 5 : 3; let lado = null, base = -1, nb = -1;
    pts.forEach((c, k) => {
      const n = N[c], a = N[pts[Math.max(0, k - 1)]].p, b = N[pts[Math.min(pts.length - 1, k + 1)]].p, d = norma(resta(b, a)), g = k === 0 && desde >= 0 ? g0 : n.g * (k === pts.length - 1 ? .45 : 1);
      lado = lado ? norma(resta(lado, esc(d, punto(lado, d)))) : norma(cruz(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); const otro = cruz(d, lado), s = P.length / 3;
      for (let q = 0; q < lados; q++) { const w = (q / lados) * Math.PI * 2, nn = suma(esc(lado, Math.cos(w)), esc(otro, Math.sin(w))), bulto = g > .12 ? 1 + .10 * Math.sin(w * 3 + n.L * .9) + .05 * Math.sin(w * 7 - n.L * 2.1) : 1, p = suma(n.p, esc(nn, g * bulto)); P.push(...p); Q.push(nn[0] * 127, nn[1] * 127, nn[2] * 127, 0); E.push(255 * lim(n.peso), 255 * lim(n.g / .5), 255 * lim(1 - Math.abs(d[1])), 255 * (n.fina ? 1 : 0)); }
      if (base >= 0) for (let q = 0; q < lados; q++) { const t = (q + 1) % lados; I.push(base + q, base + t, s + q, s + q, base + t, s + t); } base = s;
      // nieve: sólo donde la rama va tumbada
      const hor = 1 - d[1] * d[1]; if (hor > .2 && n.L > 2.6) {
        const arr = norma(resta([0, 1, 0], esc(d, d[1]))), lat = cruz(d, arr), alza = (.022 + Math.min(.10, n.g * .8)) * Math.min(1, hor * 1.5), ns = nP.length / 3;
        for (const [l, h] of [[-1, 0], [-.62, .75], [.62, .75], [1, 0]]) { const p = suma(n.p, suma(esc(lat, (g + .004) * l * .98), esc(arr, g * Math.sqrt(1 - l * l * .9) * .9))); nP.push(...p); nE.push(127 * l, 255 * h > 127 ? 127 : 127 * h, 127 * lim(alza / .13), 127 * lim(n.peso)); }
        if (nb >= 0) for (let q = 0; q < 3; q++) nI.push(nb + q, nb + q + 1, ns + q, ns + q, nb + q + 1, ns + q + 1); nb = ns;
      } else nb = -1;
    });
  };
  const pend = [[1, 0]]; while (pend.length) cadena(...pend.pop());
  return { ramas: { P: new Float32Array(P), Q: new Int8Array(Q), E: new Uint8Array(E), I: new Uint32Array(I) }, nieve: { P: new Float32Array(nP), E: new Int8Array(nE), I: new Uint32Array(nI) } };
}

/** Dónde cae algo que se suelta en p: el viento lo lleva hacia el río. */
function dondeCae(p, r, lleva) { const h = Math.max(0, p[1]), q = lleva * h * r.entre(.15, 1.15) ** 1.4; return [p[0] + ARBOL[0] + RUMBO[0] * q + r.gauss() * (1.1 + h * .14), p[2] + ARBOL[1] + RUMBO[1] * q + r.gauss() * (1.1 + h * .14)]; }

function follaje(N, r, A, cuantas, flor) {
  const finos = []; N.forEach((n, i) => { if (n.fina || n.punta) finos.push(i); });
  const S = { a: new Float32Array(cuantas * 4), n: new Int8Array(cuantas * 4), d: new Int8Array(cuantas * 4), f: new Float32Array(cuantas * 4), c: new Float32Array(cuantas * 4) };
  const centro = [.7, 7.6, 0];
  for (let i = 0; i < cuantas; i++) {
    const n = N[finos[(r() * finos.length) | 0]], e = r.esfera(), s = r.entre(.03, flor ? .16 : .30), p = [n.p[0] + e[0] * s, n.p[1] + e[1] * s * .8 - (flor ? 0 : .05), n.p[2] + e[2] * s];
    // la masa a la que pertenece manda en la luz: así la copa se lee en volúmenes y no en confeti
    let m = null, md = 1e9; for (const M of MASAS) { const d = ((p[0] - M[0]) / M[3]) ** 2 + ((p[1] - M[1]) / M[4]) ** 2 + ((p[2] - M[2]) / M[5]) ** 2; if (d < md) { md = d; m = M; } }
    const nm = norma([(p[0] - m[0]) / m[3], (p[1] - m[1]) / m[4] + .12, (p[2] - m[2]) / m[5]]), nc = norma([(p[0] - centro[0]) / 7, (p[1] - centro[1]) / 5, (p[2] - centro[2]) / 5]), nn = norma(suma(suma(esc(nm, .74), esc(nc, .42)), esc(e, .22)));
    const dentro = lim(1.12 - Math.sqrt(md)), ao = lim(1.02 - .55 * dentro - .30 * lim((9 - p[1]) / 6) * lim(.4 - nm[1] * .6 + .2) - .25 * lim(-nm[1]));
    S.a.set([p[0], p[1], p[2], n.peso], i * 4); S.n.set([nn[0] * 127, nn[1] * 127, nn[2] * 127, ao * 127], i * 4);
    const fuera = norma(resta(p, n.p)), dir = norma(suma(suma(esc(fuera, .8), esc(nm, .5)), [r.gauss() * .3, -.42, r.gauss() * .3])); S.d.set([dir[0] * 127, dir[1] * 127, dir[2] * 127, 127 * (.62 + .38 * r())], i * 4);
    const alto = lim((p[1] - 5) / 8), sol = lim(.5 - nc[0] * .5), g = r(), z = r();
    if (flor) { const abre = f(4, 5) + 13 * r() * .8 + 4 * (1 - alto) + 2 * r.gauss() * .4, cae = f(4, 23) + 15 * z + 3 * (1 - alto); S.f.set([mod(abre, ANIO), 0, mod(cae - abre, ANIO), g], i * 4); const G = dondeCae(p, r, .85); S.c.set([G[0], G[1], mod(cae + 5 + r.entre(8, 22) - abre, ANIO), r()], i * 4); }
    else {
      const brota = f(4, 14) + 25 * (.65 * r() + .35 * (1 - alto)), desf = (r() - .5) * 24 + 26 * (alto - .45) + 14 * (sol - .5) - 9 * dentro, cae = f(10, 9) + 44 * z ** .82 - desf * .42 + 5 * (1 - alto);
      S.f.set([mod(brota, ANIO), desf, mod(cae - brota, ANIO), g], i * 4); const G = dondeCae(p, r, .95); S.c.set([G[0], G[1], mod(f(3, 6) + r() * 24 - brota, ANIO), r()], i * 4);
    }
  }
  return S;
}

// ---------- Sombreadores ----------
export const MECE = `
/** Balanceo de algo del árbol que en calma está en p (desde el pie). peso: 0 tronco, 1 punta. Lo comparten ramas, nieve, hojas y flores. */
vec3 mece(vec3 p,float peso){
  vec3 w=viento(p.xz+ARBOL);float t=mVientoF.z,h=max(p.y,0.)/13.,k=length(w.xz),f=p.x*.31+p.z*.23+p.y*.17;
  vec2 lado=vec2(-mViento.y,mViento.x);
  p.xz+=w.xz*h*h*.30*(1.+.22*sin(t*.9));
  float o=sin(t*1.55+f)+.45*sin(t*2.9+f*2.3);
  p.xz+=(w.xz*(.34+.16*o)+lado*k*.13*sin(t*1.25+f*1.4))*peso;p.y+=(-.12*k+.13*k*sin(t*2.05+f*1.7))*peso;
  float s=mSacude.x*sin(mSacude.y*15.+f*.6);p.xz+=vec2(.30,.16)*s*(peso*.9+h*h*.12);p.y+=.12*mSacude.x*sin(mSacude.y*19.+f)*peso;
  return p;
}
const vec3 PIE=vec3(ARBOL.x,PIEY,ARBOL.y);
`;
const RAMA = {
  vs: `layout(location=0) in vec3 p;layout(location=1) in vec4 n;layout(location=2) in vec4 e;out vec3 vP;out vec3 vN;out vec4 vE;${MECE}
void main(){vec3 q=mece(p,e.x);vP=q+PIE;vN=n.xyz;vE=e;gl_Position=vVP*vec4(vP,1.);}`,
  fs: `in vec3 vP;in vec3 vN;in vec4 vE;out vec4 o;${AL_CENTRO}
void main(){
#ifdef SOMBRA
  o=vec4(1.);
#else
  if(vPlano.x>.5&&vPlano.x<1.5&&vP.y<vPlano.y)discard;
  vec2 uv=proy(vP);Trazo t=trazo(uv,2.,1.35);vec3 N=normalize(vN),P=alCentro(vP,uv,t.d*.8,14.);float duda=t.id-.5,y=P.y-PIEY;
  float r=textureLod(uRuido,vec2(atan(N.x,N.z)*.6,y*.35),0.).g,gordo=smoothstep(.05,.4,vE.y);
  vec3 c=mix(vec3(.125,.088,.082),vec3(.205,.150,.128),r*.7+duda*.5);c=mix(c,vec3(.20,.145,.13),(1.-gordo)*.5);
  c=mix(c,vec3(.36,.27,.22),gordo*smoothstep(.80,.94,textureLod(uRuido,vec2(atan(N.x,N.z)*.35,y*2.6),0.).b)*.5);   // las lentejuelas de la corteza del cerezo
  c=mix(c,vec3(.13,.17,.07),gordo*smoothstep(.55,.9,r+.35*(1.-smoothstep(0.,2.6,y))-.25*N.x)*.65);
  float s=solRelieve(vP)*sombraNube(vP);if(s>0.)s*=sombraCerca(P+N*.05,1.6);float ao=mix(.55,1.,smoothstep(-.2,1.6,y))*mix(1.,.80,smoothstep(3.5,8.,y));
  vec3 L=ilumina(c,N,s,ao,duda);
  float ni=mNieve.w*smoothstep(.30,.72,N.y+duda*.35)*smoothstep(.02,.10,vE.y)+mNieve.w*gordo*smoothstep(.62,.95,-N.z*.35-N.x*.55+r*.75+duda*.2)*.55*smoothstep(.5,0.,y/6.);
  L=mix(L,nevado(normalize(N+vec3(0,.6,0)),s,ao,duda),sat(ni));L=mix(L,L*1.15+vec3(.05,.06,.075),mNieve2.y*.5*smoothstep(.0,.6,N.y));
  L*=1.+duda*.18+(t.cerda-.5)*.18;o=vec4(aire(L,vP),1.);
#endif
}`,
};
const COPO = {                                                  // la nieve de las ramas
  vs: `layout(location=0) in vec3 p;layout(location=1) in vec4 e;out vec3 vP;out vec3 vN;out float vS;${MECE}
void main(){float a=mNieve.w;vec3 q=mece(p,e.w)+vec3(0.,e.y*e.z*.17*a*(.7+.6*textureLod(uRuido,p.xz*.35+p.y*.2,0.).g),0.);vP=q+PIE;vN=normalize(vec3(e.x*.6,.55+e.y,0.));vS=solRelieve(vP)*sombraNube(vP)*sombraCerca(vP+mLuz.xyz*.35,1.);gl_Position=a<.004?vec4(2.,2.,2.,1.):vVP*vec4(vP,1.);}`,
  fs: `in vec3 vP;in vec3 vN;in float vS;out vec4 o;void main(){
  Trazo t=trazo(proy(vP),1.,1.6);vec3 L=nevado(normalize(vN+vec3(0,.3,0)),vS,1.,t.id-.5);o=vec4(aire(L*(1.+(t.cerda-.5)*.1),vP),smoothstep(0.,.25,mNieve.w));}`,
};
/** Hojas y flores. FLOR cambia el dibujo; SOMBRA deja sólo la silueta. */
const HOJA = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 a;layout(location=2) in vec4 n;layout(location=3) in vec4 d;layout(location=4) in vec4 f;layout(location=5) in vec4 g;
uniform vec4 ajuste,vuelo;out vec2 vQ;out vec3 vP;flat out vec3 vC;flat out vec2 vA;${MECE}${SUELO}
vec3 gira(vec3 v,vec3 e,float w){float c=cos(w),s=sin(w);return v*c+cross(e,v)*s+e*dot(e,v)*(1.-c);}
void main(){
  float edad=mod(mTiempo.x-f.x,365.),az=f.w,b2=fract(az*17.31),b3=fract(az*71.7),b4=fract(az*233.1);
#ifdef FLOR
  float dura=mix(4.,7.,b2),crece=smoothstep(0.,5.,edad);
#else
  float dura=mix(6.,12.,b2),crece=smoothstep(0.,16.,edad);
#endif
  float u=(edad-f.z)/dura,fin=1.-smoothstep(g.z,g.z+9.,edad);bool cayendo=u>0.&&u<1.,suelo=u>=1.;
#ifdef VUELO
  bool puesta=edad<f.z;float cae;if(vuelo.x<.5){puesta=puesta&&f.z-edad<vuelo.y;float T=13.+9.*b4;cae=fract(mTiempo.z/T+az*7.)*T/(6.+3.*b3);}else{puesta=puesta&&b4<vuelo.y;cae=(vuelo.z-b2*1.2)/(4.2+2.6*b3);}
  if(!puesta||cae<=0.||cae>=1.||crece<.3){gl_Position=vec4(2.,2.,2.,1.);return;}u=cae;cayendo=true;suelo=false;
#endif
  float tam=(.115+.085*d.w)*ajuste.x*crece*fin;vec3 P,X,Y,N=n.xyz;float ao=n.w,visto=1.;
  vec3 A=mece(a.xyz,a.w)+PIE;
  if(!suelo&&!cayendo){
    vec3 w=viento(A.xz);float k=length(w.xz);X=normalize(d.xyz);vec3 lado=normalize(cross(X,vec3(0,1,.01)));
    X=gira(X,lado,(.35*sin(mVientoF.z*4.1+az*60.)+.25*sin(mVientoF.z*6.7+b2*50.))*min(k,1.)+k*.25+mSacude.x*.5*sin(mSacude.y*24.+az*40.));
    Y=normalize(cross(X,normalize(mix(N,normalize(vOjo.xyz-A),.55)+vec3(b2-.5,b3-.5,b4-.5)*.9)));P=A+X*tam*.9;
  }else{
    // el viaje: del sitio donde estaba al sitio donde cae, meciéndose y dando vueltas; depende sólo de la fecha
    float y=textureLod(uAltura,(g.xy-vec2(${CERCA.x0}.,${CERCA.z0}.))/${CERCA.lado}.,0.).r,agua=step(y,mRio.x+.02);y=max(y,mRio.x)+.025+.05*b3*(1.-agua);vec3 G=vec3(g.x,y,g.y);
    float v=clamp(u,0.,1.),env=4.*v*(1.-v),vu=v*(3.+3.*b3)*6.2831853+az*40.;
    P=mix(A,G,vec3(v*v*(1.6-.6*v),v+.05*env*sin(vu*.5),v*v*(1.6-.6*v)));P.xz+=vec2(cos(az*6.283),sin(az*6.283))*sin(vu)*env*(.55+.5*b2);P.y+=.16*env*cos(vu*2.);
    float yaw=b4*6.2831853+v*(b2-.5)*30.*(1.-v*.5),inc=mix(1.1,.10+.22*b2,smoothstep(.86,1.,v))+env*.8*sin(vu+1.);
    X=vec3(cos(yaw),0.,sin(yaw));Y=vec3(-sin(yaw),0.,cos(yaw));Y=normalize(Y*cos(inc)+vec3(0,1,0)*sin(inc));N=normalize(mix(normalize(vec3(b2-.5,.8,b3-.5)),vec3(0,1,0),step(1.,u)));ao=mix(.95,.62+.35*b2,step(1.,u));
    if(agua>.5&&suelo){float s=edad-f.z-dura;P.z+=s*5.;P.x+=s*1.6;tam*=1.-smoothstep(.2,2.2,s);}
    if(suelo)P=mix(P,G,step(1.,u)*(1.-agua));
    visto=cayendo?ajuste.y:1.;
#ifdef VUELO
    visto=smoothstep(0.,.03,u)*smoothstep(1.,.93,u);
#endif
#ifdef FLOR
#ifdef VUELO
    tam*=.68;
#else
    tam*=.52;
#endif
#else
    tam*=mix(1.,.94,v);
#endif
  }
#ifdef FLOR
  if(!suelo&&!cayendo){vec3 cam=normalize(vOjo.xyz-A);X=normalize(cross(cam,vec3(0,1,0)));Y=cross(X,cam);X=normalize(X+(b2-.5)*.5*cam);tam*=1.18;float ro=az*6.283;vec3 X2=X*cos(ro)+Y*sin(ro);Y=Y*cos(ro)-X*sin(ro);X=X2;P=A;}
#endif
  tam*=visto;vQ=q;vec3 W=P+(X*q.x+Y*q.y*.72)*tam;
#ifdef FLOR
  W=P+(X*q.x+Y*q.y)*tam;
#endif
  vP=W;vA=vec2(az,suelo?1.:0.);gl_Position=tam<.004?vec4(2.,2.,2.,1.):vVP*vec4(W,1.);
#ifndef SOMBRA
  float s=solRelieve(P)*sombraNube(P);if(s>0.)s*=suelo?sombraCerca(P+vec3(0,.05,0),2.):mix(sombraCerca(P+mLuz.xyz*.22+N*.12,2.5),1.,.12);
#ifdef FLOR
  vec3 c=mix(vec3(.78,.32,.43),vec3(.80,.60,.64),smoothstep(0.,.7,b3*.9+.2*crece));c=mix(c,vec3(.78,.24,.36),(1.-crece)*.75);if(suelo)c*=.92;
#else
  vec3 c=dia(F_cerezo,f.y*(suelo?.5:1.)).rgb;float seca=suelo?smoothstep(20.,90.,edad-f.z):0.;c=mix(c,vec3(.17,.10,.065),seca*.75);
  c*=.86+.30*b3;c=mix(c,c*vec3(1.18,1.02,.80),b4*.6);
#endif
  float du=az-.5;vec3 Nh=normalize(N+vec3(b2-.5,b3-.5,b4-.5)*.35);
#ifdef FLOR
  c=deNoche(c);vec3 am=ambiente(Nh);am=mix(am,dot(am,vec3(.30,.50,.20))*vec3(1.20,.94,1.03),.60);vec3 L=c*(am*mix(ao,1.,.25)*1.22+mLuzC.rgb*vec3(1.02,.98,.96)*rampa(dot(Nh,mLuz.xyz)+du*.26)*s*1.06);
#else
  vec3 L=ilumina(c,Nh,s,ao,du);
#endif
  // a contraluz la hoja se enciende
  float con=pow(sat(dot(normalize(P-vOjo.xyz),mLuz.xyz)),2.5)*.9+.12;if(!suelo)L+=c*vec3(1.05,1.12,.62)*mLuzC.rgb*s*con*sat(.35-dot(N,mLuz.xyz)*.65)*.75;
#ifdef FLOR
  L+=c*vec3(1.,.70,.80)*dot(mSombraC.rgb,vec3(.3,.5,.2))*.30;L=templa(L,.50);
#endif
  L=mix(L,L*1.1+vec3(.05,.06,.07),mNieve2.y*.4);
  vC=aire(L*(.94+.12*b2),P);
#else
  vC=vec3(0.);
#endif
}`,
  fs: `in vec2 vQ;in vec3 vP;flat in vec3 vC;flat in vec2 vA;out vec4 o;
void main(){
  if(vPlano.x>.5&&vPlano.x<1.5&&vP.y<vPlano.y)discard;
#ifdef FLOR
  float r=length(vQ),an=atan(vQ.y,vQ.x)+vA.x*6.;float borde=.62+.30*abs(cos(an*2.5)),d=borde-r;float a=sat(d/max(fwidth(d),1e-3)+.5);
  vec3 c=vC*(1.-.22*smoothstep(.30,.05,r))*(1.+.08*smoothstep(.3,.9,r));c=mix(c,vC*vec3(.95,.62,.60),smoothstep(.20,.06,r)*.7);
#else
  float w=.94*pow(max(1.-vQ.x*vQ.x,0.),.72)*(1.-.20*vQ.x),d=w-abs(vQ.y);float a=sat(d/max(fwidth(d),1e-3)+.5);
  vec3 c=vC*(1.+.10*vQ.y-.10*smoothstep(.10,.0,abs(vQ.y))*step(-.8,vQ.x));
#endif
#ifdef SOMBRA
  if(a<.5)discard;o=vec4(1.);
#else
  if(a<(vPlano.x>.5?.5:.02))discard;o=vec4(c,a);
#endif
}`,
};

export async function creaArbol(px) {
  const { gl, q } = px, { N, r, A } = esqueleto(), c = corteza(N), y = altura(...ARBOL), d = { PIEY: y.toFixed(3) };
  const p = { rama: px.pr('rama', RAMA, d), ramaS: px.pr('ramaS', RAMA, { ...d, SOMBRA: 1 }), copo: px.pr('copo', COPO, d), hoja: px.pr('hoja', HOJA, d), hojaS: px.pr('hojaS', HOJA, { ...d, SOMBRA: 1 }), flor: px.pr('flor', HOJA, { ...d, FLOR: 1 }), florS: px.pr('florS', HOJA, { ...d, FLOR: 1, SOMBRA: 1 }), hojaV: px.pr('hojaV', HOJA, { ...d, VUELO: 1 }), florV: px.pr('florV', HOJA, { ...d, FLOR: 1, VUELO: 1 }) }; Object.assign(px.p, p);
  const mR = malla(gl, { atr: [[0, 3, c.ramas.P], [1, 4, c.ramas.Q, 0, true], [2, 4, c.ramas.E, 0, true]], idx: c.ramas.I }), mN = malla(gl, { atr: [[0, 3, c.nieve.P], [1, 4, c.nieve.E, 0, true]], idx: c.nieve.I });
  const cuadro = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), haz = (S) => malla(gl, { atr: [[0, 2, cuadro], [1, 4, S.a, 1], [2, 4, S.n, 1, true], [3, 4, S.d, 1, true], [4, 4, S.f, 1], [5, 4, S.c, 1]], n: 4, modo: gl.TRIANGLE_STRIP });
  const H = follaje(N, r, A, 30000, false), F = follaje(N, r, A, 17000, true), mH = haz(H), mF = haz(F);
  const ajusta = (n, k, vuela) => { const pr = px.usa(n); gl.uniform4f(pr.u.ajuste, 1 / Math.sqrt(k), vuela, 0, 0); };
  const hay = (dia, a, b) => mod(dia - a, ANIO) < mod(b - a, ANIO);
  px.arbol = { nodos: N, pie: [ARBOL[0], y, ARBOL[1]], hojas: H, masas: MASAS };
  return {
    datos: { nodos: N.length, triangulos: c.ramas.I.length / 3 },
    sombra(px) {
      const D = px.e.dia; px.usa('ramaS'); dibuja(gl, mR);
      if (hay(D, f(4, 10), f(12, 6))) { ajusta('hojaS', q.hojas * .6, 0); dibuja(gl, mH, q.hojas * .6); }
      if (hay(D, f(4, 2), f(5, 20))) { ajusta('florS', q.hojas * .6, 0); dibuja(gl, mF, q.hojas * .6); }
    },
    dibuja(px, reflejo) {
      const D = px.e.dia, k = q.hojas * (reflejo ? .6 : 1), v = px.vuela ?? 0; px.usa('rama'); dibuja(gl, mR); if (px.e.nieve.ramas > .004) { px.usa('copo'); dibuja(gl, mN); }
      if (q.msaa && !reflejo) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      if (hay(D, f(4, 10), f(4, 9))) { ajusta('hoja', k, v); dibuja(gl, mH, k); }
      if (hay(D, f(4, 2), f(6, 10))) { ajusta('flor', k, v); dibuja(gl, mF, k); }
      if (reflejo) { gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); return; }
      // las que caen ahora mismo: más cuanto más viento
      const quieta = 1 - v, w = .5 + 1.3 * px.e.viento.fuerza, vuelo = (n, m, parte, a, b, c) => { const pr = px.p[n]; ajusta(n, 1, 1); gl.uniform4f(pr.u.vuelo, a, b, c, 0); dibuja(gl, m, parte); };
      if (quieta > .05) { if (hay(D, f(9, 28), f(12, 2))) vuelo('hojaV', mH, .3, 0, 1.5 * w * quieta, 0); if (hay(D, f(4, 20), f(5, 22))) vuelo('florV', mF, .35, 0, .8 * w * quieta, 0); }
      for (const t of px.suelta ?? []) if (t >= 0 && t < 8.5) { if (hay(D, f(4, 20), f(12, 2))) vuelo('hojaV', mH, 1, 1, px.e.estaciones[3] > .3 ? .035 : .012, t); if (hay(D, f(4, 6), f(5, 22))) vuelo('florV', mF, 1, 1, .17, t); }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    },
  };
}
