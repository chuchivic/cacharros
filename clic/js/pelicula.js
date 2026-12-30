// La película: qué se ve en cada segundo. cuadro(t, forma) es una función pura del reloj, así que cualquier instante se puede repetir igual.
// luz: metros de camino que lleva la luz (30 cm son un nanosegundo).
const sua = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mez = (a, b, t) => a + (b - a) * t, mez3 = (a, b, t) => a.map((x, i) => mez(x, b[i], t));
export const CLIC = 6, VUELVE = 39.4, APAGA = 43.1, DURA = 45.6;
export function planos(D) { const S = D.sitios, B = D.bombilla, o = S.hocico, g = S.gato, c = S.cara, e = S.ella, ojo = S.ojos[1], E = D.espejo;
  const v = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  // de, a: dónde está la cámara al empezar y al acabar. ve, va: hacia dónde mira. pie: lo que cambia con el móvil de pie
  return [
    { n: 'oscuro', t: [0, 6.25], luz: [0, 0], de: [1.02, 1.42, 1.22], a: [.86, 1.4, 1.02], ve: [-.45, .92, -.9], va: [-.45, .95, -.9], fov: 60, exp: 1.5, foco: 2.4, pie: { de: [.75, 1.5, 1.6], a: [.6, 1.46, 1.35], ve: [-.42, 1.05, -.9], va: [-.42, 1.08, -.9], fov: 74 } },
    { n: 'bombilla', t: [6.25, 9.4], luz: [.004, .34], cae: 1.5, de: v(B, .36, -.2, .52), a: v(B, .5, -.26, .74), ve: v(B, 0, .035, 0), va: v(B, 0, .0, 0), fov: 40, exp: .1, expA: .17, foco: .66, pie: { fov: 62 } },
    { n: 'burbuja', t: [9.4, 13.6], luz: [.3, .93], de: [1.0, 1.36, 1.28], a: [.8, 1.34, 1.08], ve: [-.25, 1.15, -.35], va: [-.28, 1.08, -.4], fov: 58, exp: .32, foco: 1.7, pie: { de: [.62, 1.42, 1.62], a: [.5, 1.4, 1.42], fov: 72, ve: [-.2, 1.2, -.3], va: [-.22, 1.1, -.35] } },
    { n: 'nota', t: [13.6, 17.1], luz: [.93, 1.125], de: [.2, 1.17, .98], a: [.1, 1.19, .84], ve: [-.05, .78, .2], va: [-.06, .77, .24], fov: 44, exp: .13, foco: .86, des: .5, pie: { de: [.02, 1.36, 1.06], a: [-.02, 1.36, .95], fov: 50, ve: [-.05, .76, .2], va: [-.055, .76, .235] } },
    { n: 'sombras', t: [17.1, 22.1], luz: [1.2, 2.72], cae: 1.1, de: [1.32, 1.62, 1.42], a: [1.12, .86, 1.24], ve: [-.75, .8, -.55], va: [-.85, .62, -.5], fov: 62, exp: .3, foco: 1.9, pie: { de: [1.5, 1.6, 1.3], a: [1.42, .98, 1.2], ve: [-.62, .85, -.45], va: [-.78, .72, -.42], fov: 78 } },
    { n: 'gato', t: [22.1, 30.2], luz: [1.93, 2.62], cae: 1.35, de: v(o, .4, .1, .2), a: v(o, .4, .15, .17), ve: v(g, .05, .015, .02), va: v(g, .03, .05, .0), fov: 34, exp: .4, foco: .43, des: .55, cara: 1, pie: { fov: 58, de: v(o, .4, .13, .2), a: v(o, .42, .17, .2), ve: v(g, .1, .04, -.015), va: v(g, .075, .06, -.03) } },
    { n: 'espejo', t: [30.2, 36.6], luz: [3.15, 5.6], de: [.14, 1.5, -.42], a: [.25, 1.48, -1.0], ve: [.5, 1.48, -2.2], va: [.44, 1.34, -2.2], fov: 46, fovA: 37, exp: .3, foco: 3.4, foco0: 1.7, des: .3, pie: { de: [.2, 1.5, -.2], a: [.27, 1.48, -.85], fov: 58, fovA: 46, ve: [.46, 1.48, -2.2], va: [.42, 1.36, -2.2] } },
    { n: 'calle', t: [36.6, DURA], luz: [2.0, 10.2], hasta: VUELVE, cae: 1.35, de: [-4.7, .55, -5.6], a: [-4.55, .7, -5.0], ve: [-4.75, 1.55, 0], va: [-4.6, 1.6, 0], fov: 58, exp: .62, foco: 5.6, des: .2, pie: { de: [-4.4, .3, -5.4], a: [-4.3, .4, -4.8], ve: [-4.35, 1.9, 0], va: [-4.3, 1.95, 0], fov: 74 } }]; }
export function cuadro(P, t, pie, quieto) { t = Math.max(0, Math.min(DURA, t)); const p = P.find(q => t < q.t[1]) || P.at(-1), q = pie ? { ...p, ...p.pie } : p, x = (t - p.t[0]) / (p.t[1] - p.t[0]), m = quieto ? .6 : x * (1.25 - .25 * x), fl = quieto ? 0 : 1, r = { n: p.n, x };
  const h = p.hasta ? Math.min(1, (t - p.t[0]) / (p.hasta - p.t[0])) : x; r.luz = mez(p.luz[0], p.luz[1], Math.pow(h, p.cae || 1)); if (p.hasta && t > p.hasta) r.luz = p.luz[1] + (t - p.hasta) * 60;
  r.pos = mez3(q.de, q.a, m); r.mira = mez3(q.ve, q.va, m); r.fov = q.fovA ? mez(q.fov, q.fovA, sua(.25, 1, x)) : q.fov; for (let k = 0; k < 3; k++) { r.pos[k] += fl * .0035 * Math.sin(t * (.7 + .23 * k) + k * 2.1); r.mira[k] += fl * .004 * Math.sin(t * (.53 + .19 * k) + k); }
  r.exp = p.expA ? mez(p.exp, p.expA, x) : p.exp; r.foco = p.foco0 ? mez(p.foco0, p.foco, sua(.3, .62, x)) : p.foco; r.des = p.des || 0; r.noche = 1; r.abre = 0; r.chispa = 0; r.pupila = 0;
  if (p.n == 'oscuro') { r.exp *= .35 + .65 * sua(0, 3.2, t); }
  if (p.cara) { const y = t - p.t[0]; r.abre = sua(3.1, 3.75, y) * (1 - .5 * sua(5.6, 6.6, y)); r.chispa = sua(3.25, 3.55, y) * Math.exp(-Math.max(0, y - 3.6) * 1.1); r.pupila = sua(3.4, 5.2, y); const k = sua(4.7, 6.7, y), ca = pie ? 1.0 : .82; // del ojo a la cara: el foco se va con la luz
    const D = p.caraD; r.pos = mez3(r.pos, D.pos.map((q, i) => q + (pie ? [.07, .02, .05][i] : 0)), k * fl + (quieto && y > 5 ? 1 : 0)); r.mira = mez3(r.mira, D.mira, k * fl + (quieto && y > 5 ? 1 : 0)); r.foco = mez(r.foco, D.foco, sua(4.5, 6.2, y)); }
  if (p.n == 'calle') r.exp *= mez(1, .8, sua(p.hasta, p.hasta + .6, t));
  // el mundo de fuera del rayo: anda, se para con el clic y vuelve
  const f = CLIC + .12; r.mundo = t < f ? t : f + .3 * (1 - Math.exp(-(t - f) / .3)) + .0012 * (t - f) + Math.max(0, t - VUELVE); r.anda = t < f ? 1 : t > VUELVE ? sua(VUELVE, VUELVE + .12, t) : Math.exp(-(t - f) / .3);
  r.destello = quieto ? 0 : t > VUELVE - .3 ? Math.exp(-Math.max(0, t - VUELVE) * 7) * sua(VUELVE - .3, VUELVE, t) : 0; r.apaga = t > APAGA ? Math.exp(-(t - APAGA) / .035) : 1;
  let fu = sua(0, 1.2, t) * (1 - sua(DURA - 1, DURA, t)); if (quieto) for (const q of P.slice(1)) fu *= Math.min(1, .12 + Math.abs(t - q.t[0]) / .35); r.fundido = fu; return r; }
export function prepara(D) { const P = planos(D), S = D.sitios, g = P.find(p => p.cara); g.caraD = { pos: [S.cara[0] + .52, S.cara[1] + .04, S.cara[2] + .3], mira: [S.cara[0] + .03, S.cara[1] - .055, S.cara[2] + .02], foco: .58 }; return P; }
