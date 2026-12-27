// El bosque: cada árbol es un puñado de toques de pincel sobre la forma de su copa. Cinco especies, cada árbol con su adelanto.
import { malla, dibuja } from './gl.js';
import { dado, ruido, fbm } from './azar.js';
import { OJO, bosque, orilla, camino, ABANICO, CABANA, ARBOL } from './terreno.js';
import { FILA } from './calendario.js';
import { norma } from './mat.js';

const ESPECIE = [['abeto', 1], ['haya', 0], ['abedul', 0], ['arce', 0], ['roble', 0]];
const TOQUE = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 c;layout(location=2) in vec4 n;layout(location=3) in vec4 e;layout(location=4) in vec4 b;
uniform vec4 ajuste;out vec2 vU;out vec3 vP;flat out vec4 vH;flat out vec3 vR;flat out vec3 vL;flat out vec4 vN;
void main(){
  float esp=floor(e.x+.5),az=e.z/255.,desf=e.y-128.,con=step(esp,.5),b2=fract(az*37.7),b3=fract(az*91.3);
  vec3 C=c.xyz;float r=length(C.xz-vOjo.xz),t=c.w*ajuste.x;
  // viento: la copa entera se inclina y cada toque tiembla
  vec3 w=viento(C.xz);float alto=e.w/255.;C.xz+=w.xz*alto*(.55+.25*sin(mVientoF.z*1.3+az*30.))*(1.-.5*con);C.y-=length(w.xz)*alto*.10;
  float F=con>.5?${FILA.abeto}.:${FILA.haya - 1}.+esp;vec4 col=dia(F,desf);float hoja=con>.5?1.:col.a;
  vec3 cam=normalize(vOjo.xyz-C),X=normalize(cross(vec3(0,1,0),cam)),Y=cross(cam,X);
  float g=con>.5?(b2-.5)*.35:(az-.5)*6.28+(sin(mVientoF.z*2.3+az*50.)*.06)*length(w.xz);vec2 k=vec2(q.x*cos(g)-q.y*sin(g),q.x*sin(g)+q.y*cos(g));
  vec3 P=C+(X*k.x+Y*k.y*(con>.5?1.05:.92))*t*(con>.5?1.:mix(.92,1.,hoja));
  float celda=con>.5?floor(b2*2.):floor(b2*4.);vU=(vec2(celda,con)+vec2(q.x*.5+.5,.5-q.y*.5)*.98+.01)/vec2(4.,2.);
  vP=P;vec3 N=normalize(n.xyz);vN=vec4(N,con);
  // luz: una por toque
  vec3 pie=vec3(C.x,b.x,C.z);float s=solRelieve(pie+vec3(0,2,0))*sombraNube(pie);if(r<150.&&s>0.)s*=mix(1.,sombraCerca(C+mLuz.xyz*t*1.1+N*t*.3,3.),.85);
  float ao=n.w,du=az-.5;vec3 cla=con>.5?dia(${FILA.abetoLuz}.,desf).rgb:col.rgb;
  vec3 pig=con>.5?mix(col.rgb*.86,cla,smoothstep(-.15,.85,N.y+du*1.2)*.72):col.rgb*(.84+.34*b2);pig=mix(pig,pig*vec3(1.16,1.02,.78),b3*.5);
  vec3 lu=ilumina(pig,N,s,ao,du);float contra=pow(sat(dot(-cam,mLuz.xyz)),3.)*.8+.10;lu+=(1.-con)*pig*vec3(1.05,1.1,.6)*mLuzC.rgb*s*contra*sat(.4-dot(N,mLuz.xyz)*.6)*.6;
  vec3 ram=mix(vec3(.150,.112,.112),vec3(.33,.29,.29),esp==2.?.75:b3*.22);ram=ilumina(ram,normalize(N+vec3(0,.2,0)),s,ao*1.05,du);
  float al=b.x+(C.y-b.x)*.6,ni=manto(al,b2*.6+.2,.4,1.)*mix(mNieve2.x,1.,smoothstep(40.,160.,b.x));ni=max(ni*mix(.55,1.,sat(mNieve.w+smoothstep(40.,160.,b.x))),mNieve2.y*.35);
  vec3 bl=nevado(normalize(N+vec3(0,.7,0)),s,mix(ao,1.,.5),du);
  vH=vec4(aire(lu,C),hoja);vR=aire(ram,C);vL=aire(bl,C);vN.w=ni*(con>.5?1.:-1.)+(con>.5?.001:-.001);
  gl_Position=(hoja<.01&&ni<.02&&con<.5&&c.w<.8)?vec4(2.,2.,2.,1.):vVP*vec4(P,1.);
}`,
  fs: `in vec2 vU;in vec3 vP;flat in vec4 vH;flat in vec3 vR;flat in vec3 vL;flat in vec4 vN;out vec4 o;uniform sampler2D uToques;
void main(){
  if(vPlano.x>.5&&vPlano.x<1.5&&vP.y<vPlano.y)discard;
  vec4 t=texture(uToques,vU);float um=1.-vH.a*.93,h=t.r-um;float con=step(0.,vN.w),ni=abs(vN.w);
  float ah=sat(h/max(fwidth(t.r),.02)+.5)*step(.02,vH.a),ar=(1.-con)*sat((t.g-.42)/max(fwidth(t.g),.02)+.5)*.92,a=max(ah,ar);
#ifdef SOMBRA
  if(ah+ar*.6<.5)discard;o=vec4(1.);
#else
  if(a<(vPlano.x>.5?.5:.03))discard;
  vec3 c=mix(vR,vH.rgb*(mix(.80+.42*t.a,.42+.98*t.a,con)+.14*(t.b-.5)),ah);
  float nv=mix(smoothstep(.35,.62,t.a*.7+vN.y*.55+(t.b-.5)*.25)*ah+ar*.55*step(ah,.5),smoothstep(.42,.60,t.a*.62+vN.y*.42+(t.b-.5)*.2),con);
  c=mix(c,vL*(.88+.2*t.a),sat(nv*ni*1.1));o=vec4(c,a);
#endif
}`,
};
// Troncos y ramas gordas: trazos que miran a la cámara
const PALO = {
  vs: `layout(location=0) in vec2 q;layout(location=1) in vec4 a;layout(location=2) in vec4 b;layout(location=3) in vec4 e;out vec3 vP;flat out vec3 vC;out float vX;
void main(){
  float h=q.y*.5+.5;vec3 A=a.xyz,B=b.xyz,w=viento(A.xz);float al=e.w/255.;B.xz+=w.xz*al*.6;A.xz+=w.xz*al*.25*step(.5,e.z/255.);
  vec3 P=mix(A,B,h),cam=normalize(vOjo.xyz-P),l=normalize(cross(B-A,cam));float g=mix(a.w,b.w,h);P+=l*q.x*max(g,length(vOjo.xyz-P)*vRes.z*.55);
  vP=P;vX=q.x;float az=e.y/255.,ab=step(1.5,e.x)*step(e.x,2.5);vec3 c=mix(mix(vec3(.13,.098,.088),vec3(.20,.16,.14),az),vec3(.62,.58,.54),ab);
  vec3 N=normalize(cam*.6+vec3(-.3,.25,0.));float s=solRelieve(P)*sombraNube(P);if(length(P.xz)<150.&&s>0.)s*=sombraCerca(P+mLuz.xyz*.5,2.);
  c=ilumina(c,N,s,mix(.55,.9,h),az-.5);c=mix(c,nevado(vec3(0,1,0),s,1.,0.),mNieve.w*.5*smoothstep(.35,.9,length((B-A).xz)/max(length(B-A),.01)));vC=aire(c,P);gl_Position=vVP*vec4(P,1.);
}`,
  fs: `in vec3 vP;flat in vec3 vC;in float vX;out vec4 o;void main(){if(vPlano.x>.5&&vPlano.x<1.5&&vP.y<vPlano.y)discard;
#ifdef SOMBRA
  o=vec4(1.);
#else
  Trazo t=trazo(proy(vP),2.,1.8);o=vec4(vC*(1.-.24*vX+(t.id-.5)*.22),1.);
#endif
}`,
};

export async function creaBosque(px) {
  const { gl, q } = px, y0 = px.terreno.rapida, r = dado(1917), T = [], L = [];
  const planta = (x, z, esp, H, R, det) => {
    const y = y0(x, z), d = Math.hypot(x - OJO[0], z - OJO[2]), cam = norma([OJO[0] - x, OJO[1] - y - H * .5, OJO[2] - z]), desf = Math.round(128 + r.gauss() * 7 + 9 * ruido(x / 60, z / 60) - Math.min(30, y * .045)), az0 = r();
    const pon = (px, py, pz, t, n, ao) => { const dd = n[0] * cam[0] + n[1] * cam[1] + n[2] * cam[2]; if (dd < -.25) return; T.push([px, py, pz, t, n, Math.max(0, Math.min(1, ao)), esp, desf, (r() * 255) | 0, Math.min(255, ((py - y) / 16) * 255) | 0, y]); };
    if (esp === 0) {
      const pisos = det > 1 ? 12 : det > 0 ? 6 : 3, vuelta = det > 1 ? 10 : det > 0 ? 6 : 3, tuerce = r.gauss() * .03;
      for (let i = 0; i < pisos; i++) { const v = (i + .3) / pisos, piso = r.entre(.82, 1.14), rad = R * (.06 + .98 * v ** .92) * piso, yy = y + H * (1 - v * .89), k = i === 0 ? 1 : Math.max(2, Math.round(vuelta * (.30 + .75 * v))), a0 = r() * 6.28; for (let j = 0; j < k; j++) { const a = a0 + (j / k) * 6.283 + r.gauss() * .2, c = Math.cos(a), s = Math.sin(a), l = r.entre(.72, 1.18); pon(x + tuerce * H * (1 - v) + c * rad * .66 * l, yy - rad * .16 * l + r.gauss() * H * .008, z + s * rad * .66 * l, (det > 1 ? 1 : det > 0 ? 1.25 : 1.55) * (R * .13 + rad * .50) * r.entre(.85, 1.15), norma([c, .50, s]), .42 + .50 * (1 - v) + .20 * r()); } }
    } else {
      const lob = det > 1 ? 5 + ((r() * 3) | 0) : det > 0 ? 3 : 1, esb = esp === 2 ? .62 : 1, cy = y + H * .62, ry = H * .40;
      for (let l = 0; l < lob; l++) {
        const a = r() * 6.28, m = l ? R * esb * r.entre(.35, .62) : 0, lx = x + Math.cos(a) * m, lz = z + Math.sin(a) * m, ly = cy + (l ? r.entre(-.30, .52) * ry : ry * .30), lr = (l ? r.entre(.46, .68) : .74) * (lob === 1 ? 1.25 : 1), n = det > 1 ? 15 : det > 0 ? 9 : 6;
        for (let i = 0; i < n; i++) { const e = r.esfera(); if (e[1] < -.55) continue; const nn = norma([e[0], e[1] * .9 + .16, e[2]]), px = lx + e[0] * R * esb * lr, py = ly + e[1] * ry * lr * .95, pz = lz + e[2] * R * esb * lr, h = (py - (cy - ry)) / (2 * ry); pon(px, py, pz, (det > 1 ? .40 : det > 0 ? .56 : .82) * R * lr * r.entre(.8, 1.2) * 1.35, nn, .50 + .45 * h + .16 * e[1]); }
      }
    }
    if (det > 0) {                                              // tronco y, en los de hoja, las ramas que se ven en invierno
      const g = H * (esp === 2 ? .010 : .018), tx = x + r.gauss() * .02 * H, tz = z + r.gauss() * .02 * H; L.push([x, y - .3, z, g, tx, y + H * (esp ? .72 : .5), tz, g * .35, esp, az0 * 255, 0, 120]);
      if (esp && det > 1) for (let i = 0; i < 8; i++) { const h = r.entre(.28, .66), a = r() * 6.28, l = R * (esp === 2 ? .55 : .95) * r.entre(.5, .95), X = x + (tx - x) * h, Z = z + (tz - z) * h; L.push([X, y + H * h * .95, Z, g * .42, X + Math.cos(a) * l, y + H * (h + r.entre(.14, .36)), Z + Math.sin(a) * l, g * .10, esp, r() * 255, 255, 170]); }
    }
  };
  const elige = (x, z, y) => { const c = fbm(x / 130 + 7, z / 130 - 3, 3) + y / 420 + r.gauss() * .16; if (c > .10) return 0; const k = r() + .35 * ruido(x / 45, z / 45); return k < .34 ? 1 : k < .56 ? 2 : k < .78 ? 3 : 4; };
  // en tres franjas, cada vez más suelto y con menos toques
  for (const [r0, r1, celda, det] of [[46, 165, 5.2, 2], [165, 520, 8.6, 1], [520, 1750, 18.5, 0]]) {
    const lim = r1 * Math.sin(((ABANICO.giro - 6) * Math.PI) / 180);
    for (let z = -r1; z < 0; z += celda) for (let x = -lim; x < lim; x += celda) {
      const X = x + r() * celda, Z = z + r() * celda, d = Math.hypot(X, Z), az = Math.abs(Math.atan2(X, -Z)) * 57.3, k = r(); if (d < r0 || d >= r1 || az > ABANICO.giro - 7) continue; if (az > 46 && k < .45) continue;
      const y = y0(X, Z); if (y < .6) continue; const b = bosque(X, Z, y); if (r() > b * (det ? .92 : .80)) continue; const e = elige(X, Z, y), v = r.entre(.72, 1.22) * (y > 260 ? .8 : 1);
      if (e === 0) planta(X, Z, 0, 15.5 * v, 3.1 * v, det); else planta(X, Z, e, (e === 2 ? 12.5 : 11.5) * v, (e === 2 ? 3.4 : 4.6) * v, det);
    }
  }
  // los colocados a mano: marcan la cabaña y la ribera
  for (const [x, z, e, H, R] of [[31, -78, 0, 17, 3.5], [35, -74, 0, 13.5, 3], [28.5, -84, 0, 19, 3.8], [34.5, -86, 0, 16, 3.4], [12.5, -80, 2, 12.5, 3], [10.8, -82.5, 2, 10.5, 2.6], [38, -62, 1, 12.5, 5], [44, -58, 3, 11, 4.4], [25, -90, 1, 13, 5], [18, -93, 4, 12, 4.6], [-22, -62, 1, 12, 4.8], [-34, -58, 0, 18.5, 3.4], [-40, -66, 0, 16, 3.2], [-35, -52, 3, 11, 4.4], [-27, -70, 4, 12.5, 5], [-15.5, -76, 2, 12, 3], [-18, -79, 2, 10, 2.6], [47, -44, 0, 15.5, 3.3], [51, -47, 0, 13, 3], [43, -39, 3, 10.5, 4.4]]) planta(x, z, e, H, R, 2);
  // matas: por la orilla y al borde del bosque
  const rm = dado(311); for (let i = 0; i < 340; i++) { const z = -66 - 190 * rm() ** 1.3, x = rm.entre(-1, 1) * (22 - z * .85), [d] = orilla(x, z); if (d < .8 || camino(x, z) < 2.4 || Math.hypot(x - CABANA[0], z - CABANA[1]) < 9 || (z > -110 && x > -24 && x < 14)) continue; const b = bosque(x, z, y0(x, z)), p = Math.max(d < 7 && z < -92 ? .30 : 0, b > .1 && b < .9 ? .7 : 0), R = rm.entre(.55, 1.25), k = rm(); if (rm() > p) continue; planta(x, z, k < .5 ? 1 : k < .75 ? 3 : 4, R * 1.5, R * 1.15, 1); }
  r.baraja(T); r.baraja(L);
  const n = T.length, a = new Float32Array(n * 4), nn = new Int8Array(n * 4), e = new Uint8Array(n * 4), b = new Float32Array(n * 4); T.forEach((t, i) => { a.set([t[0], t[1], t[2], t[3]], i * 4); nn.set([t[4][0] * 127, t[4][1] * 127, t[4][2] * 127, t[5] * 127], i * 4); e.set([t[6], t[7], t[8], t[9]], i * 4); b[i * 4] = t[10]; });
  const lA = new Float32Array(L.length * 4), lB = new Float32Array(L.length * 4), lE = new Uint8Array(L.length * 4); L.forEach((l, i) => { lA.set(l.slice(0, 4), i * 4); lB.set(l.slice(4, 8), i * 4); lE.set(l.slice(8, 12), i * 4); });
  const cuadro = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const mT = malla(gl, { atr: [[0, 2, cuadro], [1, 4, a, 1], [2, 4, nn, 1, true], [3, 4, e, 1], [4, 4, b, 1]], n: 4, modo: gl.TRIANGLE_STRIP }), mL = malla(gl, { atr: [[0, 2, cuadro], [1, 4, lA, 1], [2, 4, lB, 1], [3, 4, lE, 1]], n: 4, modo: gl.TRIANGLE_STRIP });
  Object.assign(px.p, { toque: px.pr('toque', TOQUE), toqueS: px.pr('toqueS', TOQUE, { SOMBRA: 1 }), palo: px.pr('palo', PALO), paloS: px.pr('paloS', PALO, { SOMBRA: 1 }) });
  const pon = (p, k) => gl.uniform4f(px.usa(p).u.ajuste, 1 / Math.sqrt(k), 0, 0, 0);
  return {
    datos: { toques: n, palos: L.length },
    sombra(px) { pon('toqueS', q.bosque); dibuja(gl, mT, q.bosque); px.usa('paloS'); dibuja(gl, mL); },
    dibuja(px, reflejo) { const k = q.bosque * (reflejo ? .6 : 1); px.usa('palo'); dibuja(gl, mL); if (q.msaa && !reflejo) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); pon('toque', k); dibuja(gl, mT, k); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); },
  };
}
