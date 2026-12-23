// Piel, encías y dientes. La piel es todavía la provisional de la fase 2: color por zonas, poro fino y difusión por canal.
import * as T from '../vendor/three/three.min.js'; import { GLSL_LUZ, uLuz } from './luz.js'; import { montarMalla } from './cabeza.js'; import { LABIO_FUERA } from './gesto.js'; import { estiloDe } from './personas.js';
const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x-a)/(b-a))); return x*x*(3-2*x); };

const VS = /* glsl */`attribute vec3 aRep; attribute vec4 aCol; attribute vec3 aMas; varying vec3 vW, vN, vR, vM; varying vec4 vC; void main() { vW = position; vN = normal; vR = aRep; vC = aCol; vM = aMas; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FS_PIEL = GLSL_LUZ + /* glsl */`varying vec3 vW, vN, vR, vM; varying vec4 vC; uniform float uGris;
float celdas(vec3 p) { vec3 i = floor(p), f = fract(p); float d = 1.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 g = vec3(x, y, z), o = vec3(az(i+g), az(i+g+17.), az(i+g+31.)); vec3 r = g + o - f; d = min(d, dot(r, r)); } return sqrt(d); }
void main() {
  if (!gl_FrontFacing && vM.z < .5) discard;
  float ao = clamp(vC.a, .004, 1.), labio = vM.x, hum = vM.y; vec3 V = normalize(uCam - vW), N = normalize(vN); float px = length(fwidth(vW)), det = smoothstep(.055, .012, px);
  // relieve: poro y grano de piel; en el labio, surcos verticales
  float h = 0.; if (det > .01 && vM.z < .5) { h = (smoothstep(0., .55, celdas(vR * vec3(23., 20., 23.))) * .42 + ruido3(vR * 41.) * .25 + ruido3(vR * vec3(9., 17., 9.)) * .4) * (1. - labio) * (1.-hum); h += labio * (ruido3(vR * vec3(17., 2.5, 9.)) * 1.1 + ruido3(vR * vec3(31., 6., 12.)) * .5) * (1. - .8*hum); }
  vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, N), r2 = cross(N, dx); float D = dot(dx, r1); vec3 g = sign(D) * (dFdx(h) * r1 + dFdy(h) * r2) * .012 * det; g *= min(1., .7 * abs(D) / max(length(g), 1e-20)); vec3 Nb = abs(D) * N - g; float ln = dot(Nb, Nb); Nb = ln > 1e-16 ? Nb / sqrt(ln) : N; if (!(dot(Nb, V) > 0.)) Nb = N;
  vec3 al = vC.rgb; float m1 = ruido3(vR * 1.1), m2 = ruido3(vR * 3.7 + 9.), m3 = ruido3(vR * 12.); al *= 1. + (m1 - .5) * vec3(.10, .17, .19) + (m2 - .5) * vec3(.07, .12, .13) + (m3 - .5) * .07 * (1. - labio); al = mix(al, vec3(.26), uGris);
  vec3 L = normalize(uCaja - vW), R = normalize(uRecorte - vW); float s = clamp(sombra(vW, N), 1e-4, 1.), nl = dot(N, L), nb = dot(Nb, L); vec3 ss = vec3(pow(s, .80), s, s * .8 + s*s * .2); float s2 = sombraRecorte(vW, N), pie = smoothstep(-16.6, -8.8, vW.y + .10 * abs(vW.x));
  vec3 dif = mix(vec3(cosArea(nb, .12)), vec3(cosArea(nl, .30), cosArea(nl, .17), cosArea(nl, .13)), vec3(.85, .6, .5)); vec3 aoC = pow(vec3(ao), vec3(.78, 1.05, 1.12));
  vec3 c = al * (uClave * dif * ss / PI + ambiente(N) * aoC); float nr = dot(N, R); c += al * uRecorteC * vec3(cosArea(nr, .3), cosArea(nr, .12), cosArea(nr, .1)) / PI * smoothstep(.1, .6, ao) * s2;
  float rug = mix(mix(.47, .40, vM.x), .20, hum), f0 = .028; float esp = brillo(Nb, V, L, rug, f0, .16) * .80 + brillo(Nb, V, L, rug * .55, f0, .16) * mix(.16, .5, hum); c += uClave * esp * s * smoothstep(.0, .45, ao) + uRecorteC * brillo(Nb, V, R, .42, f0, .1) * smoothstep(.15, .7, ao) * s2;
  if (hum > .02) c += uClave * 4. * .03 * hum * reflejoCaja(vW, reflect(-V, Nb), 11.) * s;
  if (vM.z > .5) c *= .10;                                            // por dentro de la boca y de la cuenca
  if (!(c.r + c.g + c.b < 27.)) c = al * .3;                            // un valor imposible sería una mota blanca
  gl_FragColor = vec4(clamp(c, 0., 1.6) * pie * pie, 1.);
}`;
const FS_BOCA = GLSL_LUZ + /* glsl */`varying vec3 vW, vN, vR, vM; varying vec4 vC; uniform float uAbre, uDiente, uGris; uniform vec3 uBoca;
void main() {
  vec3 V = normalize(uCam - vW), N = normalize(vN), L = normalize(uCaja - vW); float s = sombra(vW, N), fondo = vM.x; vec3 P = vR;
  float luz = exp(-fondo / (.55 + uAbre * 1.15)) * smoothstep(-.05, .9, uAbre + .35 * exp(-fondo * 2.)); vec3 al = vC.rgb; vec3 Nb = N;
  if (uDiente > .5) { float c = vM.y; al = mix(vec3(.50, .40, .27), vec3(.60, .54, .44), smoothstep(.05, .75, c)); al = mix(al, vec3(.50, .50, .49), smoothstep(.86, 1., c) * .5); al *= .93 + .12 * ruido3(P * vec3(9., 3., 9.)); al *= mix(.55, 1., smoothstep(.0, .14, c)); Nb = normalize(N + .05 * (vec3(ruido3(P * vec3(11., 5., 11.)), ruido3(P * vec3(7., 9., 7.) + 5.), .5) - .5)); }
  else { float n = ruido3(P * 6.); al *= .85 + .3 * n; Nb = normalize(N + .16 * (vec3(ruido3(P * 13.), ruido3(P * 13. + 7.), ruido3(P * 13. + 3.)) - .5)); }
  al = mix(al, vec3(.3), uGris * .6); float nl = dot(N, L), wr = uDiente > .5 ? .35 : .3; vec3 c = al * (uClave * vec3(cosArea(nl, wr + .1), cosArea(nl, wr), cosArea(nl, wr)) * mix(s, s * .7 + .3 * luz, .35) / PI * mix(luz, 1., .35) + (ambiente(N) + uClave * .035) * luz);
  float rg = uDiente > .5 ? .16 : .26; c += (uClave * (brillo(Nb, V, L, rg, .04, .16) * s + .035 * 3.2 * reflejoCaja(vW, reflect(-V, Nb), uDiente > .5 ? 4. : 8.) * s)) * luz; gl_FragColor = vec4(c * mix(.25, 1., luz), 1.);
}`;

export function crearCuerpo(m, def, gesto, ao) {
  const es = estiloDe(m.quien), B = def.base, V = def.n, P0 = gesto.R0, R = m.rangos, D = Object.fromEntries(['jawOpen'].map(n => [n, def.forma(def.id[n])]));
  const geo = (M, din = true) => { const g = new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(M.tri, 1)); for (const [n, a] of [['position', M.pos], ['normal', M.nor]]) { const t = new T.BufferAttribute(a, 3); t.setUsage(T.DynamicDrawUsage); g.setAttribute(n, t); } return g; };
  const Mp = montarMalla(m, ['Face'], ['BackHead']); Mp.actualizar(B); const n = Mp.nv, rep = Float32Array.from(Mp.pos), col = new Float32Array(n*4), mas = new Float32Array(n*3), aoV = Mp.repartir(Float32Array.from(ao, x => x/255)), dentroV = new Float32Array(V); for (const [a, b] of [R.boca, R.cuencaI, R.cuencaD]) dentroV.fill(1, a, b); const den = Mp.repartir(dentroV);
  const poli = LABIO_FUERA.slice(0, 11).concat(LABIO_FUERA.slice(11).reverse()).map(i => [P0[i*3], P0[i*3+1]]); const dPol = (x, y) => { let d = 1e9, c = false; for (let i = 0, j = poli.length-1; i < poli.length; j = i++) { const [ax, ay] = poli[j], [bx, by] = poli[i], ex = bx-ax, ey = by-ay, t = Math.min(1, Math.max(0, ((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey))); d = Math.min(d, Math.hypot(x-ax-ex*t, y-ay-ey*t)); if ((ay > y) !== (by > y) && x < (bx-ax)*(y-ay)/(by-ay)+ax) c = !c; } return c ? -d : d; };
  const linea = [61, 78, 80, 81, 82, 13, 312, 311, 310, 308, 291].map(i => { const j = { 80: 88, 81: 178, 82: 87, 13: 14, 312: 317, 311: 402, 310: 318 }[i] ?? i; return [(P0[i*3]+P0[j*3])/2, (P0[i*3+1]+P0[j*3+1])/2]; });
  const e = (x, y, cx, cy, rx, ry) => Math.exp(-(((x-cx)/rx)**2) - (((y-cy)/ry)**2)), nz = [P0[3], P0[4]], bordes = ['I', 'D'].map(k => [...m.ojos[k].sup, ...m.ojos[k].inf].map(v => [B[v*3], B[v*3+1], B[v*3+2]]));
  for (let i = 0; i < n; i++) {
    const x = rep[i*3], y = rep[i*3+1], z = rep[i*3+2], ax = Math.abs(x); let c = [...es.piel]; const mez = (d, k) => { for (let j = 0; j < 3; j++) c[j] += (d[j]-c[j])*k; };
    const fr = suave(2, 5, z); if (z > -3) { mez([.50, .235, .165], .55*es.rubor*fr*e(ax, y, 4.6, -.6, 2.6, 2.3)); mez([.49, .215, .155], .62*fr*e(x, y, nz[0], nz[1]-.1, 1.5, 1.6)); mez([.45, .24, .18], .4*fr*e(x, y, 0, -9.3, 2.2, 1.4)); }
    mez([.50, .215, .155], .6*suave(7.3, 8.4, ax)*(1-suave(2, 3.4, z))*suave(-4.5, -3, y)*(1-suave(4.2, 5.6, y))*suave(-3, -1.5, z));
    for (const k of 'ID') { const o = m.ojos[k].c; mez([.33, .185, .165], .62*es.ojera*fr*e(x, y, o[0]*.94, o[1]-1.35, 1.7, .62)); mez([.40, .205, .150], .5*fr*e(x, y, o[0], o[1]+.75, 1.7, .55)); mez([.36, .17, .13], .5*fr*e(x, y, o[0]*.5, o[1]-.15, .5, .7)); }
    let lb = 0, hu = 0; if (z > 5 && ax < 3.4 && y < -2 && y > -8) { const d = dPol(x, y); lb = 1 - suave(-.10, .07, d); if (lb > 0) { mez(es.labio[0], lb*es.labio[1]); let q = 9; for (let j = 0; j < linea.length-1; j++) { const [a, b] = linea[j], [f, g] = linea[j+1], t = Math.min(1, Math.max(0, (x-a)/((f-a)||1))); q = Math.min(q, Math.hypot(x-a-(f-a)*t, y-b-(g-b)*t)); } hu = lb * (1 - suave(.05, .30, q)) * .75; mez([.29, .10, .09], lb*(1-suave(.0, .22, q))*.7); } }
    if (z > 6) for (const b of bordes) { let q = 9; for (const p of b) q = Math.min(q, Math.hypot(x-p[0], y-p[1], z-p[2])); if (q < .5) { const k = 1 - suave(.07, .20, q); mez([.47, .20, .165], .75*k); hu = Math.max(hu, .85*k); } }
    { const cab = suave(5.6, 8.6, y + .28*Math.max(0, -z) + .10*ax*suave(5, 8, ax)); mez([.385, .262, .205], .5*cab*(ax < 9 ? 1 : 0)); }
    col.set([...c, aoV[i]], i*4); mas.set([lb, hu, den[i] > .5 ? 1 : 0], i*3);
  }
  const g = geo(Mp); g.setAttribute('aRep', new T.BufferAttribute(rep, 3)); g.setAttribute('aCol', new T.BufferAttribute(col, 4)); g.setAttribute('aMas', new T.BufferAttribute(mas, 3));
  const uGris = { value: 0 }, uAbre = { value: 0 }, uBoca = { value: new T.Vector3() }, u = { ...uLuz, uGris, uAbre, uBoca };
  const piel = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...u }, vertexShader: VS, fragmentShader: FS_PIEL, side: T.DoubleSide }));
  // ── dientes y encías ──
  const zl = P0[13*3+2], dientes = []; { const [a, b] = R.dientes; for (let v = a; v < b; v += 3) dientes.push([B[v*3], B[v*3+1], B[v*3+2]]); }
  const uno = (gr, di) => { const M = montarMalla(m, di ? [] : [], [gr]); M.actualizar(B); const n = M.nv, r2 = Float32Array.from(M.pos), c2 = new Float32Array(n*4), m2 = new Float32Array(n*3); let y0 = {};
    if (di) { const comp = new Int32Array(n).fill(-1), par = [...Array(M.nf).keys()], ra = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }; for (let q = 0; q < M.qp.length; q += 4) for (let j = 1; j < 4; j++) par[ra(M.qp[q+j])] = ra(M.qp[q]); for (let i = 0; i < n; i++) { const c = comp[i] = ra(M.pid[i]), y = r2[i*3+1]; (y0[c] ||= [1e9, -1e9, 0, 0]); y0[c][0] = Math.min(y0[c][0], y); y0[c][1] = Math.max(y0[c][1], y); y0[c][2] += y; y0[c][3]++; }
      const med = (B[R.dientes[0]*3+1] + B[(R.dientes[1]-1)*3+1])/2; for (let i = 0; i < n; i++) { const [a, b, s, k] = y0[comp[i]], sup = s/k > (P0[13*3+1]+P0[14*3+1])/2 - .35, t = (r2[i*3+1]-a)/(b-a); m2[i*3+1] = sup ? 1 - t : t; } }
    for (let i = 0; i < n; i++) { const x = r2[i*3], y = r2[i*3+1], z = r2[i*3+2]; m2[i*3] = Math.max(0, zl - .75 - z + .10*Math.abs(x)); if (!di) { let q = 9; for (const p of dientes) { const d = (x-p[0])**2+(y-p[1])**2+(z-p[2])**2; if (d < q) q = d; } q = Math.sqrt(q); const k = suave(.45, .95, q); c2.set([.43+(.36-.43)*k, .155+(.115-.155)*k, .14+(.105-.14)*k, 1], i*4); } }
    const g2 = geo(M); g2.setAttribute('aRep', new T.BufferAttribute(r2, 3)); g2.setAttribute('aCol', new T.BufferAttribute(c2, 4)); g2.setAttribute('aMas', new T.BufferAttribute(m2, 3)); const me = new T.Mesh(g2, new T.ShaderMaterial({ uniforms: { ...u, uDiente: { value: di ? 1 : 0 } }, vertexShader: VS, fragmentShader: FS_BOCA })); return { M, me }; };
  const en = uno('GumsTongue', false), dt = uno('Teeth', true), partes = [{ M: Mp, me: piel }, en, dt]; for (const p of partes) p.me.frustumCulled = false;
  return { partes, uGris, uAbre, actualizar(P) { for (const { M, me } of partes) { if (M !== Mp && uAbre.value < .015 && me.userData.ya) { me.visible = false; continue; } me.visible = true; me.userData.ya = 1; M.actualizar(P); me.geometry.attributes.position.needsUpdate = me.geometry.attributes.normal.needsUpdate = true; } } };
}
