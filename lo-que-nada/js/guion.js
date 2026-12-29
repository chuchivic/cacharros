// Qué hace el animal en cada momento y cómo te responde. No dibuja nada: main.js le pregunta y le cuenta lo que hace el dedo.
// Son cinco escenas seguidas. En las tres primeras nada por un camino marcado (RUTAS), pero el dedo lo desvía,
// la quietud lo acerca y los manotazos lo hunden. Entre una y otra se muda bajo tierra, donde no se le ve. README.md lo cuenta entero.
import * as A from './animal.js';
export const NIVEL = 39, NB = 20;                    // altura de la niebla, y cuántas piezas del cuerpo nota
const { L, K } = A, corta = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), S = (a, b, x) => { x = corta((x - a) / (b - a)); return x * x * (3 - 2 * x); }, GR = 9.8;
const via = (...p) => { const d = p[1].map((q, i) => q - p[0][i]), l = Math.hypot(...d), antes = p[0].map((q, i) => q - d[i] / l * (L + 30)); return A.camino([antes, ...p]); };   // por delante, sitio para el cuerpo entero
const ESCENAS = [
  { n: 'bulto', dura: 19.5, v: 19, ade: 30, alto: 84, ve: [5, 15], ruta: via([136, -54, -124], [104, 0, -84], [62, 13, -40], [12, 13, 0], [-42, 13, 26], [-98, 12, 38], [-150, 2, 34], [-206, -56, 16], [-280, -170, -20], [-370, -320, -70]) },
  { n: 'aleta', dura: 21.5, v: 15.5, ade: 20, alto: 100, ve: [6.5, 13.5], ruta: via([-138, -58, -60], [-112, -4, -16], [-78, 17, 26], [-36, 20, 60], [12, 20, 84], [62, 18, 98], [110, 6, 100], [156, -36, 90], [205, -100, 20], [280, -220, 0], [360, -360, -20]) },
  { n: 'costado', dura: 25, v: 16, ade: 40, alto: 100, ve: [6, 15], ruta: via([128, -48, 34], [100, 6, 60], [62, 38, 82], [16, 47, 95], [-34, 47, 94], [-84, 31, 78], [-128, -4, 50], [-170, -66, 16], [-230, -180, -30], [-300, -330, -80]) },
  { n: 'ojo', dura: 60, alto: 156 },
  { n: 'salto', dura: 1e9, alto: 138 }];
const SALTO = 8.2, CAE = SALTO + 9.1;
const vuelo = u => { const p = [-90 + 11.4 * u, 22 + (u < 0 ? 47 * u : 47 * u - GR * u * u / 2), -86 + 2.2 * u]; if (u > 8.9) { const w = u - 8.9, y = 22 + 47 * 8.9 - GR * 8.9 * 8.9 / 2; p[1] = y - 40 * w - 3 * w * w; p[0] -= 6 * w; } return p; };
// Dónde se asoma a mirarte: el ojo, y hacia dónde va el cuerpo
const OJO = [23, 119, 276], OCHO = [1, 3, 5, 7, 9, 11, 12, 13];

export function guion(cam, calma = false) {
  const an = A.cuerpo(), g = { an, escena: 0, t: 0, total: 0, fin: false, visto: 0,
    A: new Float32Array(NB * 4), B: new Float32Array(NB * 4), VA: new Float32Array(NB * 4), VB: new Float32Array(NB * 4),   // el cuerpo a trozos y su velocidad
    Bi: new Float32Array(32), Bv: new Float32Array(32),   // lo que la niebla en planta nota: sitio, empuje y ancho; velocidad y surco
    ola: [0, 0, 0, 0], sal: [0, 0, 0, 0], canto: [0, 0, 0, 0], marea: [0, 0, 1, 0], domo: 0, caja: null, alto: 100, muda: true, peso: 0, tapa: NIVEL + 48,
    sopla: 0, chorrea: 0, moja: 1, tiembla: [0, 0], mira: [0, 0, 1], miedo: 0, cerca: 0, cara: 0, hondo: 1, hora: 0, sucesos: [] };
  let dist = 0, rastro = null, lat = [0, 0], baja = 0, prisa = 1, quieto = 0, susto = 0, huye = 0, soplado = 0, hechos = new Set(), repe = 0, prev = false, asoma = 0, mirado = 0, seFue = false, giroOjo = [0, 0], parpado = 0, guiño = 2.2, rizo = null, tt = 0;
  const ox = new Float32Array(K), oy = new Float32Array(K), oz = new Float32Array(K), xA = new Float32Array(NB * 4), xB = new Float32Array(NB * 4);
  const una = (k, f) => { if (!hechos.has(k)) { hechos.add(k); f(); } };
  const canta = (tono, fuerza = 1) => { const p = A.punto(an, .1 * L, 0, 0), s = g.escena > 2 ? [OJO[0] - 40, OJO[2] - 90] : [p[0], p[2]]; rizo = { x: s[0], z: s[1], r: 0, k: fuerza }; g.sucesos.push({ q: 'canto', tono, fuerza, x: s[0], z: s[1] }); };
  // Por donde ha pasado la cabeza: el cuerpo entero va detrás
  function nuevoRastro(r, d) { const o = []; for (let s = d - L - 24; s <= d; s += 2) o.push([s, ...r.en(s)]); for (let i = 1; i < o.length; i++) o[i][0] = o[i - 1][0] + Math.hypot(o[i][1] - o[i - 1][1], o[i][2] - o[i - 1][2], o[i][3] - o[i - 1][3]);
    return { get largo() { return o.at(-1)[0]; }, pon(p) { const u = o.at(-1), e = Math.hypot(p[0] - u[1], p[1] - u[2], p[2] - u[3]); if (e < .02) return; const w = o.at(-2); if (e < .9 && u[0] - w[0] < 1.2) { o.pop(); o.push([w[0] + Math.hypot(p[0] - w[1], p[1] - w[2], p[2] - w[3]), ...p]); } else o.push([u[0] + e, ...p]); if (o.length > 900) o.splice(0, 300); },
      en(s) { let a = 0, b = o.length - 1; while (b - a > 1) { const m = a + b >> 1; o[m][0] <= s ? a = m : b = m; } const f = corta((s - o[a][0]) / (o[b][0] - o[a][0] || 1)); return [1, 2, 3].map(k => o[a][k] + (o[b][k] - o[a][k]) * f); } }; }
  function entra(i) { g.escena = i; g.t = 0; g.visto = 0; soplado = 0; hechos = new Set(); lat = [0, 0]; baja = 0; prev = false; g.muda = true; g.caja = null; g.alto = ESCENAS[i].alto; ox.fill(0); oy.fill(0); oz.fill(0); asoma = mirado = 0; seFue = false; parpado = 1; huye = susto = 0; const r = ESCENAS[i].ruta; if (r) { dist = r.marca(1) + ESCENAS[i].ade; rastro = nuevoRastro(r, dist); } }

  // Nadar: el camino de la escena más lo que el dedo lo haya apartado
  function nada(dt, E, dedo) {
    const antes = dist; prisa += ((huye > 0 ? 1.5 : 1) - prisa) * Math.min(1, dt * 2); dist += E.v * prisa * dt; const p = E.ruta.en(dist), q = E.ruta.en(antes - 1), h = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1, nx = -(p[2] - q[2]) / h, nz = (p[0] - q[0]) / h;
    let ex = 0, ez = 0; if (dedo) { const c = A.punto(an, .06 * L, 0, 0), dx = c[0] - dedo.x, dz = c[2] - dedo.z, e = Math.hypot(dx, dz), l = nx * dx + nz * dz >= 0 ? 1 : -1, k = Math.exp(-((e / 85) ** 2)) * 13; ex = nx * l * k; ez = nz * l * k; }
    lat[0] += (ex - lat[0] * .12) * dt; lat[1] += (ez - lat[1] * .12) * dt; { const l = Math.hypot(...lat); if (l > 44) { lat[0] *= 44 / l; lat[1] *= 44 / l; } }
    baja += ((huye > 0 ? 44 : 0) - baja) * Math.min(1, dt * (huye > 0 ? .8 : .45));
    rastro.pon([p[0] + lat[0], p[1] - baja + 3 * g.cerca, p[2] + lat[1] + 28 * g.cerca]);
    // y cada vértebra se aparta por su cuenta de donde está el dedo
    for (let i = 0; i < K; i++) { let tx = 0, tz = 0, ty = huye > 0 ? -24 * S(0, 1.1, 5 - huye - i / K * 1.4) : 0; if (dedo) { const a = Math.max(0, i - 1) * 4, b = Math.min(K - 1, i + 1) * 4, fx = an.P[a] - an.P[b], fz = an.P[a + 2] - an.P[b + 2], h = Math.hypot(fx, fz) || 1, dx = an.P[i * 4] - ox[i] - dedo.x, dz = an.P[i * 4 + 2] - oz[i] - dedo.z, l = -fz / h * dx + fx / h * dz >= 0 ? 1 : -1, k = Math.exp(-(dx * dx + dz * dz) / 1500); tx = -fz / h * l * k * 19; tz = fx / h * l * k * 19; ty -= 7 * k; }
      const r = (v, t, a) => v[i] += (t - v[i]) * (1 - Math.exp(-dt * a)); r(ox, tx, tx ** 2 + tz ** 2 > ox[i] ** 2 + oz[i] ** 2 ? 2.6 : .7); r(oz, tz, tx ** 2 + tz ** 2 > ox[i] ** 2 + oz[i] ** 2 ? 2.6 : .7); r(oy, ty, ty < oy[i] ? 2 : .6); }
    for (const v of [ox, oy, oz]) { let a = v[0]; for (let i = 1; i < K - 1; i++) { const b = v[i]; v[i] = b * .7 + (a + v[i + 1]) * .15; a = b; } }
  }
  const pega = (d, i) => { an.al.set(d, 0); an.al.set(i, 4); };
  function postura() {
    const t = g.t, s = Math.sin(tt * .8), e = ESCENAS[g.escena], des = (i, p) => { p[0] += ox[i]; p[1] += oy[i]; p[2] += oz[i]; };
    if (e.ruta) {
      // En la segunda se tumba de lado y saca una aleta del pecho, tan alta como el campanario
      const saca = g.escena === 1 && !huye ? S(5, 7.6, t) * S(15.2, 12.4, t) : 0; g.saca = (g.saca || 0) + (saca - (g.saca || 0)) * .2; const k = g.saca, c = [-.34 + .12 * s, -.35, .75, .1], v = [.04 + .10 * Math.sin(t * 1.1), .30 + .14 * Math.sin(t * 1.1 - .9), .12, .95];
      A.sigue(an, rastro, rastro.largo, tt, { brio: .8, ladeo: g.escena === 1 ? 1.35 * k : g.escena === 2 ? .12 : 0, desvia: des }); const l = c.map((q, i) => q + (v[i] - q) * k); pega(c, l);
    } else if (g.escena === 3) {
      const c = .80 + .03 * Math.sin(t * .5), h = Math.PI + .10 + .03 * Math.sin(t * .37), f = [Math.cos(h) * Math.cos(c), Math.sin(c), Math.sin(h) * Math.cos(c)], sube = asoma * asoma * (3 - 2 * asoma), falta = 112 * (1 - sube), M = (.42 - .212) * L, b = 1.1 * Math.sin(t * .8);
      A.vuela(an, { p: [OJO[0] - f[0] * (M + falta), OJO[1] + b - f[1] * (M + falta) - 4.5, OJO[2] - f[2] * (M + falta) - 13], cabeceo: c, rumbo: h, giro: .10, arco: -.25, comba: -.10 }); pega([-.5 + .1 * s, -.3, .9, 0], [-.5 + .1 * s, -.3, .9, 0]); an.cola = .1 * s;
    } else {
      const u = t - SALTO, w = Math.max(0, u), sal = S(-.4, 2.6, u), cae = S(5.8, 9.2, u);
      A.vuela(an, { p: vuelo(Math.max(-8, u)), cabeceo: (69 - 8.8 * Math.min(w, 12)) * Math.PI / 180, rumbo: .16, giro: -.25 - 2.15 * S(-.2, 8.4, u), arco: -.30 * S(-2, .6, u) + .95 * S(.6, 4, u) - .30 * cae, comba: .28 * S(.5, 3, u) - .2 * cae, retuerce: .75 * S(0, 2.4, u) * (1 - .6 * cae) });
      pega([-.9 + 1.25 * sal + .28 * Math.sin(u * 1.1), -.55 + 1.0 * S(.8, 4.4, u) - .7 * cae, .95 - .75 * sal + .2 * cae, .25 * sal], [-1.0 + 1.05 * S(.3, 3.4, u) + .2 * Math.sin(u * 1.0 + 1), -.6 + .9 * S(1.4, 5, u) - .5 * cae, 1.0 - .6 * S(.3, 3.4, u) + .1 * cae, .2 * sal]); an.cola = .22 * Math.cos(u * 1.3) - .12; }
  }
  // Hacia dónde mira: a ti o, si lo mueves, al dedo
  function mirada(dt, dedo) { const i = .212 * L / (L / (K - 1)) | 0, o = i * 4, e = A.punto(an, .212 * L, -.0175 * L, -.07 * L), b = dedo?.mundo || cam, d = b.map((q, k) => q - e[k]), l = Math.hypot(...d), f = [0, 1, 2].map(k => an.P[o + k] - an.P[o + 4 + k]), n = Math.hypot(...f), x = -(d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / n / l, y = (d[0] * an.U[o] + d[1] * an.U[o + 1] + d[2] * an.U[o + 2]) / l, m = Math.max(1, Math.hypot(x, y) / .5); g.eOjo = e;
    for (const [k, v] of [[0, x / m], [1, y / m]]) giroOjo[k] += (v - giroOjo[k]) * (1 - Math.exp(-dt * 5)); guiño -= dt; if (guiño < -.42) guiño = 2.4 + 2.2 * Math.abs(Math.sin(tt * 7.3)); const cierra = guiño < 0 ? Math.sin(-guiño / .42 * Math.PI) : 0, pa = Math.max(cierra, seFue ? S(.98, .7, asoma) : S(.93, .72, asoma), g.miedo); parpado += (pa - parpado) * (1 - Math.exp(-dt * 14)); g.mira = [giroOjo[0], giroOjo[1], parpado]; }

  // dedo: {x, z, v (pantallas por segundo), mundo} o null
  g.paso = (dt, dedo) => {
    const E = ESCENAS[g.escena], t = g.t += dt; g.total += dt; tt += dt; g.sucesos.length = 0;
    // Quieto o a manotazos
    const v = dedo ? dedo.v : 0; if (v > .05) quieto = 0; else quieto += dt; if (g.escena < 4 && huye <= 0) susto = Math.max(0, susto + (v > 1.6 ? (v - 1.4) * 1.5 : -.4) * dt); else susto = 0;
    if (susto > 1 && huye <= 0) { huye = 5; susto = 0; g.sucesos.push({ q: 'susto' }); } huye = Math.max(0, huye - dt); g.miedo += ((huye > 0 ? 1 : 0) - g.miedo) * (1 - Math.exp(-dt * 4)); g.cerca += ((quieto > 2.5 && huye <= 0 ? 1 : 0) - g.cerca) * (1 - Math.exp(-dt * (quieto > 2.5 ? .32 : .8)));
    if (E.ruta) nada(dt, E, dedo);
    if (g.escena === 3) { // sube si te estás quieto; si no paras, tarda, pero acaba subiendo
      const quiere = t > 2.6 && huye <= 0 && !seFue && (quieto > 1 || t > 13 || asoma > .55 && v < 1); asoma = corta(asoma + dt * (quiere ? .21 : seFue ? -.26 : huye > 0 ? -.6 : -.12)); if (asoma > .9) mirado += dt; if (!seFue && (mirado > 8.5 || t > 34)) seFue = true; }
    postura();
    // El cuerpo a trozos, y su velocidad: lo que ha cambiado desde el cuadro anterior
    xA.set(g.A); xB.set(g.B); const bu = A.bultos(an); bu.forEach((q, i) => { g.A.set(q.slice(0, 4), i * 4); g.B.set(q.slice(4), i * 4); }); for (let i = bu.length; i < NB; i++) { g.A.set([0, -900, 0, .1], i * 4); g.B.set([0, -900, 0, .1], i * 4); }
    for (let i = 0; i < NB * 4; i++) if (i % 4 < 3) { g.VA[i] = prev ? corta((g.A[i] - xA[i]) / dt, -60, 60) : 0; g.VB[i] = prev ? corta((g.B[i] - xB[i]) / dt, -60, 60) : 0; } prev = true;
    const u = t - SALTO, w = g.escena === 4 ? t - CAE : -99, salta = g.escena === 4;
    for (let i = 0; i < 8; i++) { const j = OCHO[i] * 4, y = g.A[j + 1] + g.A[j + 3] * .5, k = S(NIVEL - 46, NIVEL - 17, y) * S(NIVEL + 24, NIVEL + 6, y) * (g.escena === 3 ? 0 : 1); g.Bi.set([g.A[j], g.A[j + 2], k * S(4.2, 1.4, i) * (g.escena ? 1 : 1.45), g.A[j + 3] * .7 + (g.escena ? 14 : 17)], i * 4); g.Bv.set([g.VA[j], g.VA[j + 2], E.ruta ? k * S(.8, 3.6, i) : 0, 0], i * 4); }
    // El salto: primero se abomba, luego revienta, y al caer corre la ola
    g.domo = salta && u > -3.4 && u < -.3 ? S(-3.4, -.8, u) : 0; if (g.domo) { const v = vuelo(-.3); g.Bi.set([v[0] + 12, v[2], g.domo * 1.4, 36], 0); g.Bv.fill(0, 0, 4); }
    const f = vuelo(9.1); g.sal = !salta ? [0, 0, 0, 0] : w > -.25 && w < 1.2 ? [f[0] + 4, f[2], 12 + 34 * S(-.25, 1.2, w), .95 * S(1.2, .5, w)] : u > -.9 && u < .5 ? [-82, -84, 9 + 8 * S(-.9, .5, u), .55 * S(.5, -.2, u)] : [0, 0, 0, 0];
    g.ola = w > .2 ? [f[0], f[2], w > 12 ? 900 : Math.min(900, 18 + 60 * (w - .2) - .6 * Math.max(0, w - 2) ** 2), S(.2, .7, w)] : [0, 0, 0, 0];
    // La niebla sube ladera arriba para que pueda asomarse
    g.marea = [OJO[0] - 4, OJO[2] - 22, 95, g.escena === 3 ? 56 * S(0, .22, Math.max(asoma, .22 * S(.6, 4, t) * (seFue ? 0 : 1))) : 0];
    // Resopla en cuanto le asoman los orificios
    if (g.escena === 2) { const p = A.punto(an, .165 * L, .058 * L, 0); if (!soplado && p[1] > NIVEL + 9 && p[0] < 34) { soplado = t; g.sucesos.push({ q: 'soplo', x: p[0] }); } } g.sopla = soplado && t - soplado < 1.5 && !(huye > 0) ? S(1.5, .5, t - soplado) : 0;
    g.chorrea = salta ? S(-.2, .3, u) * S(4.5, 1.5, u) : 0; g.brote = salta && u > -.7 && u < .6 ? { x: -84, z: -86, r: 20, k: S(-.7, -.2, u), v: 34 } : w > -.1 && w < 1.1 ? { x: f[0] + 4, z: f[2], r: 26, k: 1.6 * S(1.1, .4, w), v: 40 } : null;
    const te = w > 0 ? Math.exp(-w * 1.1) * .0075 : salta && u > -1 && u < 2 ? .0012 : 0; g.tiembla = calma ? [0, 0] : [te * Math.sin(w * 31) * .6, te * Math.sin(w * 37 + 1)]; g.moja = salta && u > 0 ? 1 - .45 * S(1, 7, u) : 1;
    if (g.escena === 3) mirada(dt, dedo);
    // La caja va con él. Se apaga antes de mudarse
    if (E.ruta) { let W = 0, x = 0, z = 0, y = -99; for (let i = 0; i < K; i++) { const w = S(-34, 6, an.P[i * 4 + 1]) + 1e-4; W += w; x += w * an.P[i * 4]; z += w * an.P[i * 4 + 2]; y = Math.max(y, an.P[i * 4 + 1]); } g.caja = [x / W, 0, z / W]; g.peso = S(0, 1.2, t) * S(E.dura, E.dura - 1.3, t) * S(-38, -14, y); }
    else if (g.escena === 3) { g.caja = [OJO[0] - 6, 0, OJO[2] - 26]; g.peso = S(.2, 1.4, t) * (seFue ? S(0, .16, asoma) : 1); } else { g.caja = [-34, 0, -78]; g.peso = S(SALTO - 5, SALTO - 4, t) * S(CAE + 15, CAE + 13, t); }
    g.base = g.escena === 3 ? 34 : 0; g.tapa = NIVEL + 48 + (w > .2 && w < 14 ? 22 : 0); g.activa = g.peso > 0 || t < .1; g.hora = salta ? S(5, 26, w) : 0;
    // El canto
    const C = [[1.2, 0], [8, 1], [14, 2]], D = [[3, 1], [14, 0]], O = [[.8, 0]]; for (const [s, tono] of [C, D, O, [[1, 2]], []][g.escena]) if (t > s) una('c' + s, () => canta(tono, [.75, .9, 1, 1][g.escena]));
    if (g.escena === 3 && mirado > 2.2) una('hola', () => canta(3, .5)); if (salta && w > 9) una('lejos', () => canta(0, .28)); if (salta && w > 19) una('lejos2', () => canta(1, .18));
    if (salta) { if (u > -3.2) una('hincha', () => g.sucesos.push({ q: 'hincha' })); if (u > -.4) una('rompe', () => g.sucesos.push({ q: 'rompe' })); if (w > 0) una('cae', () => g.sucesos.push({ q: 'cae' })); if (w > 1.6) una('campana', () => g.sucesos.push({ q: 'campana' })); if (w > 9.5) g.fin = true; }
    if (rizo) { rizo.r += 52 * dt; rizo.k *= Math.exp(-dt * .28); if (rizo.r > 420) rizo = null; } g.canto = rizo ? [rizo.x, rizo.z, rizo.r, rizo.k] : [0, 0, 0, 0];
    // Cuánto hay de él a la vista, para no pasar de escena sin que se haya visto
    if (E.ruta) { if (t > E.ve[0] && t < E.ve[1] && huye <= 0) g.visto += dt; g.hondo = S(NIVEL + 10, NIVEL - 30, A.punto(an, .3 * L, 0, 0)[1]); } else g.hondo = g.escena === 3 ? 1 - asoma : u > 0 && w < 0 ? 0 : 1; g.asoma = asoma;
    if (E.ruta ? t > E.dura : g.escena === 3 && seFue && asoma <= 0 && t > 6) { if (E.ruta && g.escena && g.visto < (E.ve[1] - E.ve[0]) * .5 && repe < 2) { repe++; entra(g.escena); } else entra(g.escena + 1); }
  };
  g.empieza = () => { g.total = 0; g.fin = false; repe = 0; quieto = 0; g.cerca = g.miedo = 0; rizo = null; entra(0); };
  g.salta = (i, s = 0) => { entra(i); g.t = s; if (ESCENAS[i].ruta && s) { const r = ESCENAS[i].ruta; dist = r.marca(1) + ESCENAS[i].ade + ESCENAS[i].v * s; rastro = nuevoRastro(r, dist); } };
  g.empieza(); return g;
}
