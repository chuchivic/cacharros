// El esquiador y las reglas de la bajada. Sin dibujo ni navegador, como fisica.js: lo usan main.js y pruebas/bajada.mjs.
// Rumbo a: 0 es ladera abajo (+z) y crece hacia la derecha (+x). El dedo solo dice a qué rumbo se quiere ir (quiere).
//   arriba   espera en lo alto
//   baja     corre; al pasar de CORTA, sus huellas rompen la placa
//   llega    ha pasado de META: frena en la plaza y se cuenta lo cerca que ha estado
//   pillado  rueda dentro del alud, asoman los esquís y sale (fases: rueda, hundido, sale)
import { X0, LX, S, mez, tierra, casaEn, CASAS } from './terreno.js';
export const SALE = -172, CORTA = -164, META = -50, LADO = 38, CERCA = 14, PASO = 16.5, VENTAJA = 12;   // CERCA: a partir de cuántos metros puntúa
const G = 9.81, ROCE = .0095, corta = (x, a, b) => x < a ? a : x > b ? b : x;

export function esquiador(s, arboles = []) {
  // Los árboles, por filas de 8 m: solo se miran los de al lado
  const filas = new Map(); for (let i = 0; i < arboles.length; i += 6) { const f = Math.floor(-arboles[i + 2] / 8); (filas.get(f) ?? filas.set(f, []).get(f)).push([arboles[i], arboles[i + 2], arboles[i + 3], i / 6]); }
  const e = { estado: 'arriba', x: 0, y: 0, z: SALE, v: 0, a: 0, giro: 0, quiere: 0, aire: 0, vy: 0, t: 0, tf: 0, roto: false, hueco: 99, min: 99, puntos: 0, gana: 0, saltos: 0, golpes: 0, tumbo: 0, hondo: 0, rueda: 0, lanza: 0, fase: '', sucesos: [] };
  const avisa = (tipo, f = 1) => e.sucesos.push({ tipo, x: e.x, z: e.z, f });
  e.coloca = x => { Object.assign(e, { estado: 'arriba', x: corta(x, -LADO, LADO), z: SALE, v: 0, a: 0, giro: 0, quiere: 0, aire: 0, vy: 0, t: 0, tf: 0, roto: false, hueco: 99, min: 99, puntos: 0, gana: 0, saltos: 0, golpes: 0, tumbo: 0, hondo: 0, rueda: 0, lanza: 0, valla: false, rampa: null, arbol: -1, fase: '', dx: 0, dz: 0 }); e.sucesos.length = 0; s.refugio = null; s.ola = null; e.y = s.suelo(e.x, e.z); };
  e.sale = () => { e.estado = 'baja'; e.v = 6; e.t = e.tf = 0; };
  // Lo que falta para que el alud lo toque: la nieve en marcha que viene por detrás, en un pasillo de 9 m
  function mide() { let g = 99; const p = s.p; for (let i = 0; i < p.n; i++) { const X = p.x[i] - e.x, Z = e.z - p.z[i]; if (Z < 0 || Z > g + 1 || X > 4.5 || X < -4.5) continue; if (p.vz[i] < 2.5) continue; const d = Math.hypot(X * .6, Z) - .7; if (d < g) g = d; }
    for (const b of s.bloques) { const X = b.x - e.x, Z = e.z - b.z; if (Z < 0 || Math.abs(X) > 6 || b.vz < 2.5) continue; g = Math.min(g, Math.hypot(X * .6, Z) - 2.6); } return Math.max(.1, g); }
  const flujo = () => { const i = corta((e.x - X0) / s.FD | 0, 1, s.FX - 2), j = corta(-e.z / s.FD | 0, 1, s.FZ - 2), k = j * s.FX + i, m = s.FM[k]; return { h: s.FH[k], u: m > 1 ? s.FU[k] / m : 0, w: m > 1 ? s.FW[k] / m : 0 }; };
  e.paso = dt => { e.t += dt; e.tf += dt; const suelo = s.suelo(e.x, e.z);
    if (e.estado === 'arriba') { e.y = suelo; return; }
    if (e.estado === 'pillado') { pillado(dt); return; }
    const llega = e.estado === 'llega', vuela = e.aire > 0;
    // Girar: en el aire, casi nada; tras un tropezón, tampoco
    const q = llega ? e.frena * 1.35 : e.tumbo > 0 ? e.a : corta(e.quiere, -1.15, 1.15), a0 = e.a; e.a += corta((q - e.a) * 9, llega ? -7 : -3.4, llega ? 7 : 3.4) * dt * (vuela ? .25 : 1); e.giro = (e.a - a0) / dt; e.tumbo = Math.max(0, e.tumbo - dt);
    const ux = Math.sin(e.a), uz = Math.cos(e.a), [gx, gz] = s.grad(e.x, e.z), p = corta(gx * ux + gz * uz, -1, 1), c = 1 / Math.sqrt(1 + p * p);
    if (!vuela) e.v += (-G * p * c - .5 - ROCE * e.v * e.v - .22 * e.v * Math.abs(e.giro) - (llega ? 30 : 0)) * dt;
    e.v = Math.max(llega ? 0 : 1.5, e.v); const L = e.v * c * dt; e.dx = ux * e.v * c; e.dz = uz * e.v * c; e.x += ux * L; e.z += uz * L;
    if (Math.abs(e.x) > LX / 2 - 6) { e.x = corta(e.x, X0 + 6, X0 + LX - 6); e.a *= .5; }
    if (llega) for (const k of [...CASAS, ...s.coches]) if (k.w ? casaEn(k, e.x, e.z, .9) : Math.hypot(k.x - e.x, k.z - e.z) < 2.6) { e.x -= ux * L; e.z -= uz * L; e.v = 0; }
    const y1 = s.suelo(e.x, e.z);
    if (vuela) { e.aire += dt; e.vy -= G * dt; e.y += e.vy * dt; if (e.y <= y1 && e.aire < .35) e.y = y1 + .02;   // aún sube por la cuesta del montoncito
      else if (e.y <= y1) { avisa('cae', Math.min(1, e.aire)); e.y = y1; e.aire = 0; } } else e.y = y1;
    if (!vuela && !llega) for (const m of s.montones) if (m.vivo && m !== e.rampa && s.suelo(m.x, m.z) - tierra(m.x, m.z) > 1.3 && Math.hypot(m.x - e.x, m.z - e.z) < 2.5 && e.v > 6) { e.rampa = m; e.aire = dt; e.vy = (tierra(e.x + ux * 7, e.z + uz * 7) - tierra(e.x, e.z)) / 7 * e.v * c + 2.8 + .17 * e.v; e.saltos++; avisa('salta'); break; }
    if (!vuela && !llega && !e.valla && e.z > -57) { e.valla = true; e.aire = dt; e.vy = 3; avisa('salta', .5); }   // la valla del prado se salta sola
    if (!llega && e.y - y1 < 3.5) for (const o of filas.get(Math.floor(-e.z / 8)) || []) if (Math.hypot(o[0] - e.x, o[1] - e.z) < 1.15 && e.arbol !== o[3]) { e.arbol = o[3]; e.golpes++; e.v *= .3; e.tumbo = .45; avisa('arbol', o[3]); break; }
    if (!e.roto && e.z > CORTA) { e.roto = true; s.corta(e.x, e.z); s.ola = e.z - VENTAJA; s.vOla = 0; }
    if (llega) Object.assign(s.refugio, { x: e.x, z: e.z, r: Math.max(3, e.min) });   // la nieve se para donde dice la frase; con menos de 3 m no se le vería
    const f = flujo(); if (e.roto) { const g = s.ola == null ? mide() : Math.max(.1, Math.min(mide(), e.z - s.ola)); e.hueco = g; if (!llega && e.lanza > 1.2) { e.min = Math.min(e.min, g); } }
    // El paso del alud: el suyo, unos 16,5 m/s. Si se queda atrás aprieta; si lo tiene en los talones se acopla a él: yendo recto se escapa poco a poco; en curva, se lo come
    if (e.roto && !llega) { e.lanza += dt; const vz = e.v * c * uz, suyo = PASO * mez(.84, 1, S(-138, -100, e.z)) * S(-.6, 2.2, e.lanza) * (1 + .35 * S(17, 30, e.hueco)); s.brio = 1.2; s.ritmo = s.vOla = suyo + (Math.min(suyo, vz + mez(-.7, 1.9, S(.22, .6, Math.abs(e.a)))) - suyo) * S(6.5, 2.5, e.hueco); s.olaX = e.x; }
    e.gana = !llega && e.roto && e.lanza > .5 && e.hueco < CERCA ? (1 - e.hueco / CERCA) ** 2 * e.v * 2.2 * (vuela ? 2 : 1) : 0; e.puntos += e.gana * dt;
    // En la placa, si la ola lo adelanta se le hunde el suelo
    if (!vuela && s.ola != null && e.roto && s.ola > e.z + .6) { pilla(); return; }
    // Pisar nieve en marcha frena; si va más deprisa que él, se lo lleva
    if (!vuela && !llega && f.h > .22) { const va = Math.hypot(f.u, f.w); if (va > 3 && va > e.v * .82) { e.hondo += dt; } else { e.v -= e.v * Math.min(.5, f.h * .5) * dt; e.hondo = Math.max(0, e.hondo - dt); } if (e.hondo > .12) { pilla(); return; } } else e.hondo = Math.max(0, e.hondo - dt * 2);
    if (!llega && e.z > META) { e.estado = 'llega'; e.tf = 0; s.brio = 1; s.ritmo = 0; e.gana = 0; e.frena = e.x > -1.5 ? 1 : -1; s.refugio = { x: e.x, z: e.z, r: 1 }; avisa('llega'); } };
  function pilla() { e.estado = 'pillado'; e.fase = 'rueda'; e.tf = 0; s.brio = 1; s.ritmo = 0; s.vOla = PASO; e.min = 0; e.gana = 0; e.aire = 0; e.falta = Math.max(1, Math.round(META - e.z)); avisa('pilla'); }
  function pillado(dt) { const f = flujo(); if (e.fase === 'rueda') { const k = Math.min(1, dt * 3); e.dx += (f.u - e.dx) * k; e.dz += (f.w - e.dz) * k; e.x = corta(e.x + e.dx * dt, X0 + 5, X0 + LX - 5); e.z = Math.min(-47, e.z + e.dz * dt); e.v = Math.hypot(e.dx, e.dz); e.rueda += e.v * dt * .55; e.y = s.suelo(e.x, e.z) + .5 + Math.min(1.4, f.h) + .5 * Math.abs(Math.sin(e.rueda * .5)); if (e.tf > .9 && (e.v < 2.2 || e.tf > 2.4)) { e.fase = 'hundido'; e.tf = 0; e.v = 0; avisa('hunde'); } }
    else { e.y += (s.suelo(e.x, e.z) + Math.min(.8, f.h) - e.y) * Math.min(1, dt * 6); if (e.fase === 'hundido' && e.tf > 1.5) { e.fase = 'sale'; e.tf = 0; avisa('sale'); } } }
  e.coloca(0); return e; }
