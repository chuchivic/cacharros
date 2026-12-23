// Piel, encías y dientes. El detalle viene horneado (poros.js) y la luz ya difundida (difusion.js); aquí se juntan con lo que hace la cara en cada momento.
import * as T from '../vendor/three/three.min.js'; import { GLSL_LUZ, uLuz } from './luz.js'; import { montarMalla } from './cabeza.js'; import { LABIO_FUERA } from './gesto.js'; import { estiloDe } from './personas.js'; import { hornear, ESCALA_UV } from './poros.js';
const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x-a)/(b-a))); return x*x*(3-2*x); };

const VS = /* glsl */`attribute vec3 aRep, aMas; attribute vec4 aCol, aZona, aZa, aZb; attribute float aTen; uniform vec4 uAi, uAd, uBi, uBd; varying vec3 vW, vN, vR, vM, vAr; varying vec4 vC, vZ; varying vec2 vUv;
void main() { vW = position; vN = normal; vR = aRep; vC = aCol; vM = aMas; vZ = aZona; vUv = uv; float l = smoothstep(-.9, .9, aRep.x); vAr = vec3(dot(aZa, mix(uAd, uAi, l)), dot(aZb, mix(uBd, uBi, l)), aTen); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const CABECERA = GLSL_LUZ + /* glsl */`varying vec3 vW, vN, vR, vM, vAr; varying vec4 vC, vZ; varying vec2 vUv; uniform sampler2D uColorT, uRel, uArrT, uDif; uniform vec4 uSangre; uniform float uPrieto, uGris;
#ifdef CARA
// pendiente de los poros y de las arrugas que tocan ahora, llevada de la piel desplegada a la cara de verdad
vec3 relieve(vec3 N, vec4 rel, vec2 act, float k) { vec2 g = (rel.rg * 2. - 1.) * k; if (act.x + act.y > .01) { vec4 a = texture2D(uArrT, vUv) * 2. - 1.; g += a.rg * act.x + a.ba * act.y; } vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, N), r2 = cross(N, dx); vec2 ux = dFdx(vUv), uy = dFdy(vUv); float D = dot(dx, r1); vec3 q = sign(D) * (dot(g, ux) * r1 + dot(g, uy) * r2) * ESCALA; float m = abs(D) * 1.6; q *= min(1., m / max(length(q), 1e-20)); vec3 n = abs(D) * N - q; float l = dot(n, n); return l > 1e-18 ? n / sqrt(l) : N; }
#endif
// luz directa sin difundir: la nuca y la costura
vec3 directa(vec3 N, vec3 L, vec3 R, float s, float ao) { float nl = dot(N, L), nr = dot(N, R); vec3 ss = vec3(pow(s, .80), s, s * .8 + s*s * .2); return uClave * vec3(cosArea(nl, .26), cosArea(nl, .15), cosArea(nl, .12)) * ss + uRecorteC * vec3(cosArea(nr, .12), cosArea(nr, .09), cosArea(nr, .08)) * smoothstep(.1, .6, ao) * (nr > -.25 ? sombraRecorte(vW, N) : 0.); }
`;
const FS_PIEL = CABECERA + /* glsl */`
void main() {
  if (!gl_FrontFacing && vM.z < .5) discard;
  float ao = clamp(vC.a, .004, 1.), labio = vM.x, hum = vM.y; vec3 V = normalize(uCam - vW), N = normalize(vN), Nb = N, L = normalize(uCaja - vW), R = normalize(uRecorte - vW), dif; float s, hondo = 0., px = length(fwidth(vW)); vec2 act = clamp(vAr.xy, 0., 1.3);
  float ap = clamp(vAr.z, .45, 1.9);                                                     // < 1 piel apretada, > 1 piel estirada
#ifdef CARA
  vec4 t = texture2D(uColorT, vUv), rel = texture2D(uRel, vUv); vec4 d = texture2D(uDif, vUv); dif = d.rgb; s = clamp(d.a, 0., 1.);
  act.x = min(1.35, act.x * (1. + .8 * clamp(1. - ap, -.6, .6))); Nb = relieve(N, rel, act, mix(1., .45, clamp((ap - 1.) * 1.6, 0., 1.))); if (!(dot(Nb, V) > .02)) Nb = N; hondo = rel.b * act.x + rel.a * act.y;
  if (vZ.w < .999) { float s1 = clamp(sombra(vW, N), 1e-4, 1.); dif = mix(directa(N, L, R, s1, ao), dif, vZ.w); s = mix(s1, s, vZ.w); }
#else
  vec4 t = texture2D(uColorT, vUv - vec2(1., 0.)); s = clamp(sombra(vW, N), 1e-4, 1.); dif = directa(N, L, R, s, ao);
#endif
  vec3 al = t.rgb * t.rgb; float gr = t.a;
  if (vM.z < .5) {   // la sangre: se va de donde la piel se estira o se aprieta y vuelve donde se amontona
    float est = clamp(ap - 1., -.55, .32), h = (est > 0. ? -est * .32 : -est * .5) * (1. - labio) + uSangre.x * vZ.y + uSangre.y * labio * .5 - uPrieto * (labio * .42) + uSangre.z * .5 * smoothstep(2., 5., vR.y) - .2 * hondo * (1. - labio);
    al *= exp(-h * vec3(.12, .78, .74)); al = mix(al, vec3(dot(al, vec3(.35, .5, .15))) * vec3(1.18, .97, .86), clamp(uPrieto * labio * .16, 0., .4)); al *= exp(-hondo * vec3(.22, .48, .56)); }
  al = mix(al, vec3(.26), uGris);
  float nl = dot(N, L), nb = dot(Nb, L), nv = max(.02, dot(N, V)), s2 = dot(N, R) > -.35 ? sombraRecorte(vW, N) : 0., pie = smoothstep(-16.6, -8.8, vW.y + .10 * abs(vW.x)); vec3 aoC = pow(vec3(ao), vec3(.78, 1.05, 1.12)) * (1. - .45 * hondo);
  dif = max(dif * .3, dif + uClave * s * (nb - nl) * smoothstep(-.1, .3, nl) * vec3(.42, .72, .85));
  vec3 c = al * (dif / PI + ambiente(Nb) * aoC);
  // brillo: dos capas de grasa, ancha y estrecha; con el poro lejano la rugosidad crece para que no chispee
  float rug = mix(gr, .20, hum) + .06 * smoothstep(.02, .10, px), f0 = .028, oc = smoothstep(.0, .45, ao) * (1. - .6 * hondo);
  float esp = brillo(Nb, V, L, rug, f0, .16) * .86 + brillo(Nb, V, L, rug * .55, f0, .16) * mix(.17, .5, hum); c += uClave * esp * s * oc + uRecorteC * brillo(Nb, V, R, rug * .9, f0, .1) * smoothstep(.15, .7, ao) * s2;
  if (hum > .02) c += uClave * 4. * .03 * hum * reflejoCaja(vW, reflect(-V, Nb), 11.) * s;
  // vello: una pelusa que solo se ve de canto, cuando la luz la atraviesa
  { float f = pow(1. - nv, 4.) * (1. - labio) * (1. - hum) * step(vM.z, .5) * smoothstep(.2, .7, ao); c += f * (uClave * smoothstep(-.5, .7, nl) * s * .030 + uRecorteC * smoothstep(-.6, .6, dot(N, R)) * s2 * .045) * vec3(1., .86, .74); }
  if (vM.z > .5) c *= .10;                                            // por dentro de la boca y de la cuenca
  if (!(c.r + c.g + c.b < 27.)) c = al * .3;                            // un valor imposible sería una mota blanca
  gl_FragColor = vec4(clamp(c, 0., 1.6) * pie * pie, 1.);
}`;
// Lo que comparten porcelana y bronce: un estudio reflejado
const REFLEJOS = /* glsl */`uniform sampler2D uGri;
vec3 estudio(vec3 P, vec3 R, float b, float s) { vec3 c = ambiente(R) * 1.1 * smoothstep(-1.1, .5, R.y); c += uClave * 1.35 * reflejoCaja(P, R, b) * s; vec3 r = normalize(uRecorte - P); float k = max(0., dot(R, r)), n = 260. / (b * b * .32 + 1.); c += uRecorteC * 2.6 * pow(k, n) * (n + 8.) / 60.; c += vec3(.5, .56, .62) * .10 * reflejoPantalla(P, R); return c; }
`;
const FS_PORCELANA = CABECERA + REFLEJOS + /* glsl */`
void main() {
  if (!gl_FrontFacing && vM.z < .5) discard; float ao = clamp(vC.a, .004, 1.), labio = vM.x; vec3 V = normalize(uCam - vW), N = normalize(vN), L = normalize(uCaja - vW), R = normalize(uRecorte - vW), dif; float s, aa = length(fwidth(vW)), ap = clamp(vAr.z, .45, 1.9);
#ifdef CARA
  vec4 g = texture2D(uGri, vUv), d = texture2D(uDif, vUv); dif = d.rgb; s = clamp(d.a, 0., 1.); if (vZ.w < .999) { float s1 = clamp(sombra(vW, N), 1e-4, 1.); dif = mix(directa(N, L, R, s1, ao), dif, vZ.w); s = mix(s1, s, vZ.w); }
#else
  vec4 g = texture2D(uGri, vUv - vec2(1., 0.)); s = clamp(sombra(vW, N), 1e-4, 1.); dif = directa(N, L, R, s, ao);
#endif
  // las grietas se abren donde la cara tira de ellas: el barniz no sabe arrugarse
  float tira = clamp(abs(ap - 1.) * 1.6 + .55 * max(vAr.x, vAr.y), 0., 1.2), ancho = .0035 + .042 * tira * g.a, dg = g.r * .16, grieta = smoothstep(ancho + aa * .7 + .002, max(0., ancho - aa * .6), dg) * step(vM.z, .5), borde = smoothstep(ancho + .05, ancho, dg) * (1. - grieta), fina = smoothstep(.10 + aa * 3., .0, g.b) * .5 * smoothstep(.12, .03, aa);
  vec3 lum = mix(vec3(dif.g), dif, .30), al = vec3(.69, .665, .62) * (1. + (g.g - .5) * .05); al = mix(al, vec3(.62, .22, .19), vZ.y * .34 * smoothstep(.2, .7, ao)); al = mix(al, vec3(.42, .065, .060), smoothstep(.35, .75, labio) * .86); al = mix(al, al * vec3(.72, .64, .55), clamp(fina * .55 + borde * .30, 0., 1.)); al = mix(al, vec3(.035, .024, .018), grieta);
  vec3 c = al * (lum / PI + ambiente(N) * pow(ao, 1.1)); float nv = max(.0, dot(N, V)), F = .045 + .955 * pow(1. - nv, 5.); vec3 Nr = normalize(N + (g.g - .5) * .035 * vec3(1., .6, 0.) * smoothstep(0., .4, dg));
  c += estudio(vW, reflect(-V, Nr), 1.6, s) * F * 2.4 * (1. - grieta) * (1. - fina * .5) * smoothstep(.0, .5, ao); if (vM.z > .5) c *= .10; if (!(c.r + c.g + c.b < 40.)) c = al * .3; float pie = smoothstep(-16.6, -8.8, vW.y + .10 * abs(vW.x)); gl_FragColor = vec4(clamp(c, 0., 2.6) * pie * pie, 1.);
}`;
const FS_BRONCE = CABECERA + REFLEJOS + /* glsl */`
void main() {
  if (!gl_FrontFacing && vM.z < .5) discard; float ao = clamp(vC.a, .004, 1.), hondo = 0.; vec3 V = normalize(uCam - vW), N = normalize(vN), Nb = N, L = normalize(uCaja - vW), R = normalize(uRecorte - vW), dif; float s; vec2 act = clamp(vAr.xy, 0., 1.3);
#ifdef CARA
  vec4 rel = texture2D(uRel, vUv), d = texture2D(uDif, vUv); vec3 ma = texture2D(uColorT, vUv).rgb; Nb = relieve(N, rel, act * 1.15 + .16, 1.0); if (!(dot(Nb, V) > .02)) Nb = N; hondo = rel.b * (act.x + .16) + rel.a * (act.y + .16); dif = d.rgb; s = clamp(d.a, 0., 1.); if (vZ.w < .999) { float s1 = clamp(sombra(vW, N), 1e-4, 1.); dif = mix(directa(N, L, R, s1, ao), dif, vZ.w); s = mix(s1, s, vZ.w); }
#else
  vec3 ma = texture2D(uColorT, vUv - vec2(1., 0.)).rgb; s = clamp(sombra(vW, N), 1e-4, 1.); dif = directa(N, L, R, s, ao);
#endif
  float n1 = ruido3(vR * .9 + 4.), n2 = ruido3(vR * 3.4), n3 = ruido3(vR * 13.); float roce = clamp(smoothstep(.74, 1., ao) * .55 + vZ.x * .55 + (n1 - .5) * .8 + (n2 - .5) * .2, 0., 1.);       // donde se toca, brilla; en los huecos, cardenillo
  float ver = clamp(smoothstep(.72, .25, ao) * .85 * (1. - .8 * vM.x) + hondo * .5 + smoothstep(.60, .80, n1 * .6 + n2 * .4) * .30 - roce * .15, 0., .85) * (.55 + .7 * n3);
  float rug = mix(.40, .25, roce) + .07 * n3, nv = max(0., dot(Nb, V)), F = pow(1. - nv, 5.); vec3 metal = mix(vec3(.235, .115, .055), vec3(.66, .345, .155), roce * roce) * (.86 + .28 * n2); vec3 lustre = metal + (1. - metal) * F * .5;
  vec3 refl = estudio(vW, reflect(-V, Nb), 3. + rug * 34., s) * smoothstep(.0, .55, ao) * .62 + uClave * brillo(Nb, V, L, rug, 1., .20) * s * .55 + (dot(N, R) > -.35 ? uRecorteC * brillo(Nb, V, R, rug, 1., .12) * smoothstep(.15, .7, ao) * sombraRecorte(vW, N) * .8 : vec3(0.));
  vec3 gris = vec3(dot(dif, vec3(.2, .6, .2))), c = lustre * (refl + gris / PI * .07) * (1. - ver * .85) + mix(vec3(.030, .016, .009), vec3(.085, .185, .150) * mix(.30, 1., smoothstep(.08, .5, ao)), ver) * (gris / PI + ambiente(Nb) * ao) * mix(.8, 1., ver); c *= 1. - .35 * hondo;
  if (vM.z > .5) c *= .10; if (!(c.r + c.g + c.b < 40.)) c = metal * .1; float pie = smoothstep(-16.6, -8.8, vW.y + .10 * abs(vW.x)); gl_FragColor = vec4(clamp(c, 0., 2.6) * pie * pie, 1.);
}`;
const VS_BOCA = /* glsl */`attribute vec3 aRep; attribute vec4 aCol; attribute vec3 aMas; varying vec3 vW, vN, vR, vM; varying vec4 vC; void main() { vW = position; vN = normal; vR = aRep; vC = aCol; vM = aMas; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FS_BOCA = GLSL_LUZ + /* glsl */`varying vec3 vW, vN, vR, vM; varying vec4 vC; uniform float uAbre, uDiente, uGris, uBronce; uniform vec3 uBoca;
void main() {
  vec3 V = normalize(uCam - vW), N = normalize(vN), L = normalize(uCaja - vW); float s = sombra(vW, N), fondo = vM.x; vec3 P = vR;
  float luz = exp(-fondo / (.55 + uAbre * 1.15)) * smoothstep(-.05, .9, uAbre + .35 * exp(-fondo * 2.)); vec3 al = vC.rgb; vec3 Nb = N;
  if (uDiente > .5) { float c = vM.y; al = mix(vec3(.50, .40, .27), vec3(.60, .54, .44), smoothstep(.05, .75, c)); al = mix(al, vec3(.50, .50, .49), smoothstep(.86, 1., c) * .5); al *= .93 + .12 * ruido3(P * vec3(9., 3., 9.)); al *= mix(.55, 1., smoothstep(.0, .14, c)); Nb = normalize(N + .05 * (vec3(ruido3(P * vec3(11., 5., 11.)), ruido3(P * vec3(7., 9., 7.) + 5.), .5) - .5)); }
  else { float n = ruido3(P * 6.); al *= .85 + .3 * n; Nb = normalize(N + .16 * (vec3(ruido3(P * 13.), ruido3(P * 13. + 7.), ruido3(P * 13. + 3.)) - .5)); }
  al = mix(al, vec3(.3), uGris * .6); al = mix(al, uDiente > .5 ? vec3(.30, .165, .07) : vec3(.045, .025, .014), uBronce); float nl = dot(N, L), wr = uDiente > .5 ? .35 : .3; vec3 c = al * (uClave * vec3(cosArea(nl, wr + .1), cosArea(nl, wr), cosArea(nl, wr)) * mix(s, s * .7 + .3 * luz, .35) / PI * mix(luz, 1., .35) + (ambiente(N) + uClave * .035) * luz);
  float rg = uDiente > .5 ? .16 : .26; c += (uClave * (brillo(Nb, V, L, rg, .04, .16) * s + .035 * 3.2 * reflejoCaja(vW, reflect(-V, Nb), uDiente > .5 ? 4. : 8.) * s)) * luz; gl_FragColor = vec4(c * mix(.25, 1., luz), 1.);
}`;

export function crearCuerpo(r, m, def, gesto, ao, dif, N) {
  const es = estiloDe(m.quien), B = def.base, V = def.n, P0 = gesto.R0, R = m.rangos, D = Object.fromEntries(['jawOpen'].map(n => [n, def.forma(def.id[n])]));
  const geo = (M, din = true) => { const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(M.tri, 1)); for (const [n, a] of [['position', M.pos], ['normal', M.nor]]) { const t = new T.BufferAttribute(a, 3); t.setUsage(T.DynamicDrawUsage); g.setAttribute(n, t); } return g; };
  const Mp = montarMalla(m, ['Face'], ['BackHead']); Mp.medirTension(); Mp.actualizar(B); const n = Mp.nv, rep = Float32Array.from(Mp.pos), col = new Float32Array(n*4), mas = new Float32Array(n*3), zon = new Float32Array(n*4), za = new Float32Array(n*4), zb = new Float32Array(n*4), aoV = Mp.repartir(Float32Array.from(ao, x => x/255)), dentroV = new Float32Array(V); for (const [a, b] of [R.boca, R.cuencaI, R.cuencaD]) dentroV.fill(1, a, b); const den = Mp.repartir(dentroV);
  const poli = LABIO_FUERA.slice(0, 11).concat(LABIO_FUERA.slice(11).reverse()).map(i => [P0[i*3], P0[i*3+1]]); const dPol = (x, y) => { let d = 1e9, c = false; for (let i = 0, j = poli.length-1; i < poli.length; j = i++) { const [ax, ay] = poli[j], [bx, by] = poli[i], ex = bx-ax, ey = by-ay, t = Math.min(1, Math.max(0, ((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey))); d = Math.min(d, Math.hypot(x-ax-ex*t, y-ay-ey*t)); if ((ay > y) !== (by > y) && x < (bx-ax)*(y-ay)/(by-ay)+ax) c = !c; } return c ? -d : d; };
  const linea = [61, 78, 80, 81, 82, 13, 312, 311, 310, 308, 291].map(i => { const j = { 80: 88, 81: 178, 82: 87, 13: 14, 312: 317, 311: 402, 310: 318 }[i] ?? i; return [(P0[i*3]+P0[j*3])/2, (P0[i*3+1]+P0[j*3+1])/2]; });
  const e = (x, y, cx, cy, rx, ry) => Math.exp(-(((x-cx)/rx)**2) - (((y-cy)/ry)**2)), nz = [P0[3], P0[4]], bordes = ['I', 'D'].map(k => [...m.ojos[k].sup, ...m.ojos[k].inf].map(v => [B[v*3], B[v*3+1], B[v*3+2]]));
  for (let i = 0; i < n; i++) {
    const x = rep[i*3], y = rep[i*3+1], z = rep[i*3+2], ax = Math.abs(x); let c = [...es.piel]; const mez = (d, k) => { for (let j = 0; j < 3; j++) c[j] += (d[j]-c[j])*k; };
    const fr = suave(2, 5, z); if (z > -3) { mez([.50, .235, .165], .55*es.rubor*fr*e(ax, y, 4.6, -.6, 2.6, 2.3)); mez([.49, .215, .155], .62*fr*e(x, y, nz[0], nz[1]-.1, 1.5, 1.6)); mez([.45, .24, .18], .4*fr*e(x, y, 0, -9.3, 2.2, 1.4)); }
    mez([.50, .215, .155], .6*suave(7.3, 8.4, ax)*(1-suave(2, 3.4, z))*suave(-4.5, -3, y)*(1-suave(4.2, 5.6, y))*suave(-3, -1.5, z));
    for (const k of 'ID') { const o = m.ojos[k].c; mez([.33, .185, .165], .5*es.ojera*fr*e(x, y, o[0]*.94, o[1]-1.35, 1.7, .62)); mez([.40, .205, .150], .5*fr*e(x, y, o[0], o[1]+.75, 1.7, .55)); mez([.36, .17, .13], .5*fr*e(x, y, o[0]*.5, o[1]-.15, .5, .7)); }
    let lb = 0, hu = 0; if (z > 5 && ax < 3.4 && y < -2 && y > -8) { const d = dPol(x, y); lb = 1 - suave(-.10, .07, d); if (lb > 0) { mez(es.labio[0], lb*es.labio[1]); let q = 9; for (let j = 0; j < linea.length-1; j++) { const [a, b] = linea[j], [f, g] = linea[j+1], t = Math.min(1, Math.max(0, (x-a)/((f-a)||1))); q = Math.min(q, Math.hypot(x-a-(f-a)*t, y-b-(g-b)*t)); } hu = lb * (1 - suave(.05, .30, q)) * .75; mez([.29, .10, .09], lb*(1-suave(.0, .22, q))*.7); } }
    if (z > 6) for (const b of bordes) { let q = 9; for (const p of b) q = Math.min(q, Math.hypot(x-p[0], y-p[1], z-p[2])); if (q < .5) { const k = 1 - suave(.07, .20, q); mez([.47, .20, .165], .75*k); hu = Math.max(hu, .85*k); } }
// zonas: poro, rubor, grasa y distancia a la costura; y dónde vive cada arruga
    const q = i*4, sd = x > 0 ? 'I' : 'D', oj = m.ojos[sd].c, ox = Math.abs(oj[0]), oy = oj[1], al = Math.abs(P0[(x > 0 ? 291 : 61)*3]), cy = P0[(x > 0 ? 291 : 61)*3+1], cj = P0[(x > 0 ? 334 : 105)*3+1], by = P0[152*3+1];
    zon.set([fr*Math.max(e(x, y, nz[0], nz[1]+.3, 1.7, 2.2), .85*e(ax, y, 2.6, nz[1]+.2, 1.6, 1.8), .55*e(x, y, 0, cj+2, 3.2, 2.2), .5*e(x, y, 0, by+1, 1.6, 1.2)), fr*Math.max(e(ax, y, 4.4, -.5, 2.3, 1.9), .7*e(x, y, nz[0], nz[1], 1.3, 1.2), 0) + .8*suave(7.3, 8.4, ax)*(1-suave(2, 3.4, z))*suave(-6, -4.8, y), fr*Math.max(e(x, y, nz[0], nz[1]+1.4, 1.1, 2.6), .8*e(x, y, 0, cj+1.8, 3.4, 1.9), .5*e(x, y, 0, by+1, 1.4, 1)), 1], q);
    const f1 = suave(1, 4, z), bajoCeja = suave(cj+.1, cj+.9, y); za.set([f1*bajoCeja*(1-suave(1.6, 3.6, ax)), f1*bajoCeja*suave(1.6, 3.6, ax), suave(ox+.8, ox+1.7, ax)*e(0, y, 0, oy+.1, 1, 2.4)*suave(-1, 1.5, z), f1*(1-suave(oy-2.2, oy-1.2, y))*suave(by-.5, by+1.2, y)*suave(.8, 1.5, ax)], q); za[q+2] = Math.max(za[q+2], .8*f1*e(ax, y, ox, oy-1.15, 1.9, .75));
    zb.set([f1*e(x, y, 0, cj-.1, 1.5, 1.7), f1*e(ax, y, .6, oy-.75, 1.4, 1.1), 0, f1*e(x, y, 0, cy, al*1.35, 1.75)*suave(nz[1]-1.4, nz[1]-1.9, y)], q); zb[q+2] = f1*e(ax, y, al*1.05, cy-.9, .8, 1.3);
    col.set([...c, aoV[i]], i*4); mas.set([lb, hu, den[i] > .5 ? 1 : .4*Math.min(1, Math.max(suave(8, 8.7, ax)*suave(-5.5, -4, y)*(1-suave(4.2, 5.2, y))*(1-suave(3, 4.5, z)), .75*Math.max(...[129, 358, 98, 327, 2].map(j => Math.exp(-((x-P0[j*3])**2 + (y-P0[j*3+1]-.15)**2 + (z-P0[j*3+2])**2)/.55)))))], i*3);   // z: 1 = por dentro; hasta .4 = lo fina que es la carne (orejas y aletas de la nariz)
  }
  const g = geo(Mp); g.setAttribute('aRep', new T.BufferAttribute(rep, 3)); g.setAttribute('aCol', new T.BufferAttribute(col, 4)); g.setAttribute('aMas', new T.BufferAttribute(mas, 3));
  { // distancia a la costura entre cara y nuca
    const cose = new Set(), nCara = new Set(Mp.tri.subarray(0, Mp.corte)), cp = new Map(); for (const v of nCara) cp.set(Mp.pid[v], v); for (let t = Mp.corte; t < Mp.tri.length; t++) { const p = Mp.pid[Mp.tri[t]]; if (cp.has(p)) cose.add(cp.get(p)); } const l = [...cose].map(v => [rep[v*3], rep[v*3+1], rep[v*3+2]]); for (const v of nCara) { let q = 9; for (const p of l) { const d = (rep[v*3]-p[0])**2 + (rep[v*3+1]-p[1])**2 + (rep[v*3+2]-p[2])**2; if (d < q) q = d; } zon[v*4+3] = suave(.05, 1.2, Math.sqrt(q)); } }
  for (const [k, a, t] of [['aZona', zon, 4], ['aZa', za, 4], ['aZb', zb, 4], ['uv', Mp.uv, 2]]) g.setAttribute(k, new T.BufferAttribute(a, t)); { const t = new T.BufferAttribute(Mp.ten, 1); t.setUsage(T.DynamicDrawUsage); g.setAttribute('aTen', t); }
  const horno = hornear(r, m, gesto, g, Mp.corte, N), uA = Object.fromEntries(['uAi', 'uAd', 'uBi', 'uBd', 'uSangre'].map(k => [k, { value: new T.Vector4() }])), uPrieto = { value: 0 }, tx = t => ({ value: t.texture });
  const uGris = { value: 0 }, uAbre = { value: 0 }, uBoca = { value: new T.Vector3() }, u = { ...uLuz, uGris, uAbre, uBoca };
  g.addGroup(0, Mp.corte, 0); g.addGroup(Mp.corte, Infinity, 1);
  const uGri = [{ value: null }, { value: null }], uP = { ...u, ...uA, uPrieto, uRel: tx(horno.relieve), uArrT: tx(horno.arrugas), uDif: dif.sale }, fs = { piel: FS_PIEL, porcelana: FS_PORCELANA, bronce: FS_BRONCE }, hechos = {}; let gri;
  const hacer = (que, cara) => new T.ShaderMaterial({ uniforms: { ...uP, uColorT: tx(cara ? horno.color : horno.nuca), uGri: uGri[cara ? 0 : 1] }, defines: cara ? { CARA: 1, ESCALA: ESCALA_UV.toFixed(1) } : {}, vertexShader: VS, fragmentShader: fs[que], side: T.DoubleSide });
  const vestir = que => { if (que === 'porcelana' && !gri) { gri = hornear(r, m, gesto, g, Mp.corte, N, true); uGri[0].value = gri.cara.texture; uGri[1].value = gri.nuca.texture; } piel.material = hechos[que] ||= [hacer(que, true), hacer(que, false)]; uBronce.value = que === 'bronce' ? 1 : 0; }, uBronce = { value: 0 };
  const piel = new T.Mesh(g, null); vestir('piel'); dif.poner(g, Mp.corte);
  // ── dientes y encías ──
  const zl = P0[13*3+2], dientes = []; { const [a, b] = R.dientes; for (let v = a; v < b; v += 3) dientes.push([B[v*3], B[v*3+1], B[v*3+2]]); }
  const uno = (gr, di) => { const M = montarMalla(m, di ? [] : [], [gr]); M.actualizar(B); const n = M.nv, r2 = Float32Array.from(M.pos), c2 = new Float32Array(n*4), m2 = new Float32Array(n*3); let y0 = {};
    if (di) { const comp = new Int32Array(n).fill(-1), par = [...Array(M.nf).keys()], ra = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }; for (let q = 0; q < M.qp.length; q += 4) for (let j = 1; j < 4; j++) par[ra(M.qp[q+j])] = ra(M.qp[q]); for (let i = 0; i < n; i++) { const c = comp[i] = ra(M.pid[i]), y = r2[i*3+1]; (y0[c] ||= [1e9, -1e9, 0, 0]); y0[c][0] = Math.min(y0[c][0], y); y0[c][1] = Math.max(y0[c][1], y); y0[c][2] += y; y0[c][3]++; }
      const med = (B[R.dientes[0]*3+1] + B[(R.dientes[1]-1)*3+1])/2; for (let i = 0; i < n; i++) { const [a, b, s, k] = y0[comp[i]], sup = s/k > (P0[13*3+1]+P0[14*3+1])/2 - .35, t = (r2[i*3+1]-a)/(b-a); m2[i*3+1] = sup ? 1 - t : t; } }
    for (let i = 0; i < n; i++) { const x = r2[i*3], y = r2[i*3+1], z = r2[i*3+2]; m2[i*3] = Math.max(0, zl - .75 - z + .10*Math.abs(x)); if (!di) { let q = 9; for (const p of dientes) { const d = (x-p[0])**2+(y-p[1])**2+(z-p[2])**2; if (d < q) q = d; } q = Math.sqrt(q); const k = suave(.45, .95, q); c2.set([.43+(.36-.43)*k, .155+(.115-.155)*k, .14+(.105-.14)*k, 1], i*4); } }
    const g2 = geo(M); g2.setAttribute('aRep', new T.BufferAttribute(r2, 3)); g2.setAttribute('aCol', new T.BufferAttribute(c2, 4)); g2.setAttribute('aMas', new T.BufferAttribute(m2, 3)); const me = new T.Mesh(g2, new T.ShaderMaterial({ uniforms: { ...u, uDiente: { value: di ? 1 : 0 }, uBronce }, vertexShader: VS_BOCA, fragmentShader: FS_BOCA })); return { M, me }; };
  const en = uno('GumsTongue', false), dt = uno('Teeth', true), partes = [{ M: Mp, me: piel }, en, dt]; for (const p of partes) p.me.frustumCulled = false;
  return { partes, horno, uGris, uAbre, actualizar(P) { for (const { M, me } of partes) { if (M !== Mp && uAbre.value < .015 && me.userData.ya) { me.visible = false; continue; } me.visible = true; me.userData.ya = 1; M.actualizar(P); me.geometry.attributes.position.needsUpdate = me.geometry.attributes.normal.needsUpdate = true; if (M === Mp) me.geometry.attributes.aTen.needsUpdate = true; } }, u: { ...uA, uPrieto }, vestir, dispose() { horno.dispose(); gri?.dispose(); for (const k in hechos) for (const x of hechos[k]) x.dispose(); } };
}
