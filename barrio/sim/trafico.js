// Coches, bicis y tranvías: carriles, semáforos, cesión de paso y adelantamientos
import { BOX, RW } from './ciudad.js';

export const CICLO = 14.4, VERDE = 6.2;               // minutos de la maqueta
const FRENO = 6, B_AIRE = 0.5;

export class Trafico {
  constructor(sim) {
    this.sim = sim; this.C = sim.C; this.veh = [];
    for (const n of this.C.cruces) { n.dentro = []; n.sem = { eje: n.id % 2 ? 'x' : 'z', ini: 240 * 13 + n.desfase % 5, rojo: false, pide: { x: -9, z: -9 } }; }
    for (const c of this.C.carriles) { c.veh = []; c.ult = null; c.cerrojo = -1; }
    for (const e of this.C.enlaces) { e.veh = []; e.ult = null; }
    for (const p of this.C.pasos) { p.gente = 0; p.espera = -99; p.urge = -99; }
    this.stats = { rojos: 0, viajes: 0, rebases: 0, replanteos: 0 };
  }
  alta(o) { const v = { id: this.veh.length, k: 0, s: 0, v: 0, lat: 0, ruta: null, estado: 'aparcado', x: 0, z: 0, rot: 0, dl: 99, permisos: [], rebasa: null, quieto: 0, dentro: [], tinte: 0, ...o }; this.veh.push(v); return v; }

  // Semáforo: verde alterno por ejes, todo rojo entre medias y prioridad para el tranvía
  semaforos() {
    const t = this.sim.t;
    for (const n of this.C.cruces) if (n.semaforo) {
      const q = n.sem, e = t - q.ini, otro = q.eje === 'x' ? 'z' : 'x', pasa = k => t - q.pide[k] < 0.25;
      if (q.rojo) { if (e > 1) { q.eje = otro; q.ini = t; q.rojo = false; } }
      else if (e > (pasa(otro) && !pasa(q.eje) ? 3 : pasa(q.eje) && !pasa(otro) ? VERDE * 1.7 : VERDE)) { q.rojo = true; q.ini = t; }
    }
  }
  verde(n, eje) { return !n.sem.rojo && n.sem.eje === eje; }
  restaVerde(n, eje) { return this.verde(n, eje) ? VERDE - (this.sim.t - n.sem.ini) : -1; }
  activo(n) { return n.semaforo && this.sim.luz; }

  // ¿Puede un peatón empezar a cruzar?
  cruza(id, tarda, lleva = 0) {
    const p = this.C.pasos[id], n = p.cruce, t = this.sim.t;
    for (const v of n.dentro) for (const q of v.permisos) if (q.cruce === n && (q.brazoE === p.brazo || q.brazoS === p.brazo)) { p.espera = t; return false; }
    if (this.activo(n)) { if (this.restaVerde(n, p.eje === 'x' ? 'z' : 'x') < tarda) return false; return true; }
    if (t - p.urge < 0.25 && lleva < 6) return false;
    return true;
  }

  // Ruta más corta entre carriles (sin cambios de sentido)
  busca(c0, s0, c1, s1, evita) {
    if (c0 === c1 && s1 > s0 + 0.5) return [c0];
    const N = this.C.carriles.length, d = new Float64Array(N).fill(1e9), pr = new Array(N).fill(null), hecho = new Uint8Array(N);
    let ini = true; d[c0.id] = 0;
    for (;;) {
      let u = -1, m = 1e9; for (let i = 0; i < N; i++) if (!hecho[i] && d[i] < m) { m = d[i]; u = i; }
      if (u < 0) return null; const c = this.C.carriles[u]; if (c === c1 && !ini) break; hecho[u] = ini && c === c1 ? 0 : 1; if (ini && c === c1) d[u] = 1e9;
      for (const e of c.sale) { const a = e.a; if (hecho[a.id]) continue; const blo = a.veh.some(v => v.tipo === 'tranvia' && this.parado(v)); const w = m + a.L + e.L + (blo ? 60 : 0) + a.veh.length * 2 + (e === evita ? 500 : 0) + (this.activo(e.cruce) ? 4 : 2); if (w < d[a.id]) { d[a.id] = w; pr[a.id] = e; } }
      ini = false;
    }
    const r = [c1]; let c = c1, g = 0; do { const e = pr[c.id]; r.unshift(e.de, e); c = e.de; } while (c !== c0 && ++g < 200);
    return g >= 200 ? null : r;
  }
  parado(v) { return v.tipo === 'tranvia' && (v.averia != null || v.dormido || v.sinluz != null) && v.v < 0.02; }

  // Punto de la ruta a distancia d por detrás del morro
  punto(v, d, out) {
    let k = v.k, s = v.s - d; const R = v.ruta;
    while (s < 0) { const k2 = v.ciclo ? (k - 1 + R.length) % R.length : k - 1; if (k2 < 0) break; k = k2; s += R[k].L; }
    return this.enSeg(R[k], s, v.lat, out);
  }
  enSeg(g, s, lat, o) {
    if (!g.enlace) { o.x = g.x + g.dx * s + g.der[0] * lat; o.z = g.z + g.dz * s + g.der[1] * lat; o.a = Math.atan2(g.dx, g.dz); return o; }
    let i = 1; while (i < 10 && g.ac[i] < s) i++; const a = g.pts[i - 1], b = g.pts[i], q = (s - g.ac[i - 1]) / (g.ac[i] - g.ac[i - 1] || 1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    o.x = a[0] + dx * q - dz / l * lat; o.z = a[1] + dz * q + dx / l * lat; o.a = Math.atan2(dx, dz); return o;
  }

  arranca(v, ruta, s0, sFin, lat) {   // sale de una plaza o del bordillo
    v.ruta = ruta; v.k = 0; v.s = s0; v.sFin = sFin; v.v = 0; v.lat = v.lat0 = lat; v.latFin = lat; v.estado = 'saliendo'; v.dl = 99; v.quieto = 0; this.stats.viajes++;
  }
  hueco(c, s, largo) { for (const o of c.veh) if (o.s > s - 2.6 - o.v * 0.7 && o.s - o.largo < s + 0.7) return false; if (c.ult && c.ult.dl < c.ult.largo && s > c.L + c.ult.dl - c.ult.largo - 0.6) return false; return c.cerrojo < 0; }

  delante(v) {               // distancia libre hasta el siguiente vehículo de mi ruta
    const R = v.ruta; let g = R[v.k], m = 1e9, que = null;
    for (const o of g.veh) if (o !== v && o !== v.rebasa && o.s > v.s && o.s - o.largo - v.s < m) { m = o.s - o.largo - v.s; que = o; }
    if (que) return [m, que];
    const u = g.ult; if (u && u !== v && u !== v.rebasa && u.dl < u.largo) { m = g.L - v.s + u.dl - u.largo; que = u; }
    let d = g.L - v.s, k = v.k;
    for (let q = 0; q < 4 && d < 9; q++) {
      k = v.ciclo ? (k + 1) % R.length : k + 1; if (k >= R.length) break; g = R[k];
      let e = null, me = 1e9; for (const o of g.veh) if (o !== v && o.s - o.largo < me) { me = o.s - o.largo; e = o; }
      if (e && d + me < m) { m = d + me; que = e; } if (e) break; d += g.L;
    }
    return [m, que];
  }

  pide(v, e) {               // permiso para entrar en el cruce por el enlace e
    const n = e.cruce, t = this.sim.t, A = this.activo(n);
    if (A && !this.verde(n, e.de.e.eje)) return 'rojo';
    for (const o of e.de.veh) if (o !== v && o.s > v.s) return 'cola';
    for (const o of n.dentro) if (o !== v) for (const q of o.permisos) if (q.cruce === n && (q === e ? false : e.choca.has(q.id))) return 'cruce';
    const a = e.a; if (a.cerrojo >= 0 && a.cerrojo !== v.id) return 'cerrojo';
    let libre = a.L; for (const o of a.veh) libre = Math.min(libre, o.s - o.largo + (o.v > 0.8 ? 1.5 : 0));
    for (const o of n.dentro) if (o !== v && o.permisos.includes(e)) libre -= o.largo + 0.6;
    if (libre < Math.min(v.largo, a.L - 1) + 0.5) return 'lleno';
    const pe = n.pasos[e.brazoE], ps = n.pasos[e.brazoS], solo = [pe, ps].filter(Boolean);
    if (solo.some(p => p.gente > 0)) { if (v.quieto > 2.5) solo.forEach(p => p.urge = t); return 'gente'; }
    if (!A && v.quieto < 2.5 && solo.some(p => t - p.espera < 0.25)) return 'cede';
    return '';
  }

  paso(dt) {
    const t = this.sim.t; this.semaforos();
    for (const v of this.veh) {
      if (v.estado === 'aparcado') continue;
      const R = v.ruta; let g = R[v.k];
      if (v.estado === 'saliendo') {
        if (!v.metido) { if (this.hueco(g, v.s, v.largo)) { v.metido = true; g.veh.push(v); } else { v.quieto += dt; continue; } }
        v.lat -= v.lat0 / 1.1 * dt; v.v = 0.9; if (v.lat <= 0.02) { v.lat = 0; v.estado = 'marcha'; }
      }
      if (v.estado === 'entrando') {
        v.lat += v.latFin / 1.1 * dt; v.v = 1.1; v.s = Math.min(v.sFin, v.s + v.v * dt);
        if (v.lat >= v.latFin) { v.lat = v.latFin; v.v = 0; v.s = v.sFin; g.veh.splice(g.veh.indexOf(v), 1); v.metido = false; this.sueltaTodo(v); v.estado = 'aparcado'; this.coloca(v); v.alLlegar?.(); }
        else this.coloca(v); continue;
      }
      let vmax = v.vmax * (this.sim.nieve > 0.25 ? 0.62 : this.sim.lluvia > 0.3 ? 0.85 : 1), tope = 1e9, motivo = '';
      const [hueco, otro] = this.delante(v);
      if (otro) { tope = hueco - B_AIRE * (v.tipo === 'bici' || otro.tipo === 'bici' ? 0.7 : 1); motivo = 'cola'; }
      const ult = v.k === R.length - 1 && !v.ciclo;
      if (ult) { const d = v.sFin - 1.25 - v.s; if (d < 0.05 && !v.rebasa) { v.estado = 'entrando'; if (v.s > v.sFin) v.s = v.sFin; continue; } if (d + 0.12 < tope) { tope = Math.max(0.1, d + 0.12); motivo = 'fin'; } }
      if (v.tipo === 'tranvia') { const q = this.sim.controlTranvia(v, g, dt); if (q < tope) { tope = q; motivo = 'parada'; } }
      if (!g.enlace && !ult) {
        if (v.tipo === 'tranvia' && g.L - v.s < 9 && v.parada == null) g.a.sem.pide[g.e.eje] = t;
        const e = R[v.ciclo ? (v.k + 1) % R.length : v.k + 1], dl = g.L - v.s; const libreta = v.permisos.indexOf(e); let tiene = libreta >= 0;
        if (tiene && this.activo(e.cruce) && !this.verde(e.cruce, g.e.eje) && dl > v.v * v.v / (2 * FRENO) + 0.14) { v.permisos.splice(libreta, 1); if (!v.permisos.some(q => q.cruce === e.cruce)) e.cruce.dentro.splice(e.cruce.dentro.indexOf(v), 1); tiene = false; }
        if (!tiene && dl < v.v * v.v / (2 * FRENO) + 0.35 + v.v * dt * 2) {
          const no = this.pide(v, e);
          if (!no) { v.permisos.push(e); if (!e.cruce.dentro.includes(v)) e.cruce.dentro.push(v); }
          else { if (dl - 0.14 < tope) { tope = Math.max(0, dl - 0.14); motivo = no; }
            if (v.quieto > 14 && v.tipo !== 'tranvia' && (no === 'lleno' || no === 'cerrojo') && dl < 0.6) this.replantea(v, e); }
        } else if (!tiene && dl - 0.14 < tope) { tope = Math.max(0, dl - 0.14); }
      }
      // Adelantar a un tranvía detenido si el carril contrario está vacío
      if (!v.rebasa && otro && this.parado(otro) && v.tipo !== 'tranvia' && !g.enlace && otro.ruta[otro.k] === g && hueco < 1.6 && otro.s + v.largo + 0.9 < g.L && g.op && g.op.veh.length === 0 && g.op.cerrojo < 0 && !(g.op.ult && g.op.ult.dl < g.op.ult.largo) && !g.op.de.dentro.some(o => o.permisos.some(q => q.a === g.op)) && !this.veh.some(o => o.metido && o !== v && o.ruta[o.k] === g.op) && !g.veh.some(o => o !== v && o.s > otro.s)) { v.rebasa = otro; g.op.cerrojo = v.id; this.stats.rebases++; }
      if (v.rebasa) {
        const o = v.rebasa, sep = -(g.off + g.op.off), pasado = v.s - v.largo > o.s + 0.35 || !this.parado(o) && v.s < o.s - o.largo - 0.2;
        const meta = pasado ? 0 : sep; v.lat += Math.sign(meta - v.lat) * Math.min(Math.abs(meta - v.lat), 1.4 * dt); vmax = Math.min(vmax, 1.8);
        if (!pasado && Math.abs(v.lat - sep) > 0.45 && o.s - o.largo - v.s < 0.5) tope = Math.min(tope, 0.02 + Math.max(0, o.s - o.largo - v.s - 0.1));
        if (pasado && Math.abs(v.lat) < 0.05) { v.lat = 0; v.rebasa = null; if (g.op.cerrojo === v.id) g.op.cerrojo = -1; }
        else if (g.L - v.s < 0.3) tope = Math.min(tope, 0);
      }
      const obj = tope <= 0.01 ? 0 : Math.min(vmax, Math.sqrt(2 * FRENO * tope));
      v.v = v.v < obj ? Math.min(obj, v.v + v.ac * dt) : obj; if (v.v * dt > tope) v.v = Math.max(0, tope / dt);
      if (v.v < 0.03) { v.quieto += dt; v.motivo = motivo; } else if (v.v > 0.3) v.quieto = 0;
      let ds = v.v * dt; v.s += ds; v.dl += ds; v.reco = (v.reco || 0) + ds;
      while (v.s >= g.L && !(ult)) {
        const k2 = v.ciclo ? (v.k + 1) % R.length : v.k + 1, h = R[k2];
        if (!g.enlace) { if (this.activo(h.cruce) && !this.verde(h.cruce, g.e.eje) && !(h.cruce.sem.rojo && t - h.cruce.sem.ini < 0.4)) this.stats.rojos++; v.dl = v.s - g.L; g.ult = v; }
        g.veh.splice(g.veh.indexOf(v), 1); h.veh.push(v); v.s -= g.L; v.k = k2; g = h;
      }
      if (v.permisos.length) for (let i = v.permisos.length - 1; i >= 0; i--) { const e = v.permisos[i]; if (R[v.k] === e.a && v.s >= v.largo + 0.05 || (!R[v.k].enlace && R[v.k] !== e.de && R[v.k] !== e.a)) { v.permisos.splice(i, 1); if (!v.permisos.some(q => q.cruce === e.cruce)) e.cruce.dentro.splice(e.cruce.dentro.indexOf(v), 1); } }
      // un tranvía que se queda parado antes del cruce no debe seguir reservándolo
      if (v.tipo === 'tranvia' && !g.enlace && this.parado(v)) for (let i = v.permisos.length - 1; i >= 0; i--) { const e = v.permisos[i]; if (e.de !== g) continue; v.permisos.splice(i, 1); if (!v.permisos.some(q => q.cruce === e.cruce)) e.cruce.dentro.splice(e.cruce.dentro.indexOf(v), 1); }
      this.coloca(v);
    }
  }
  sueltaTodo(v) { for (const e of v.permisos) { const i = e.cruce.dentro.indexOf(v); if (i >= 0) e.cruce.dentro.splice(i, 1); } v.permisos = []; }
  replantea(v, e) {
    this.stats.replanteos++; const c = v.ruta[v.k], fin = v.ruta[v.ruta.length - 1];
    if (fin === e.a && v.tipo === 'bici') { v.ruta = v.ruta.slice(0, v.k + 1); v.sFin = Math.min(c.L - 0.3, v.s + 0.02); v.quieto = 0; v.antes = true; return; }
    const r = this.busca(c, c.L, fin, v.sFin, e); if (r && r[1] !== e) { v.ruta = r; v.k = 0; } v.quieto = 8;
  }
  coloca(v) { const a = this._a ??= {}, b = this._b ??= {}; this.punto(v, 0.1, a); this.punto(v, v.largo - 0.1, b); v.x = (a.x + b.x) / 2; v.z = (a.z + b.z) / 2; const r = Math.atan2(a.x - b.x, a.z - b.z); v.rot = v.estado === 'marcha' && v.tipo === 'tranvia' ? a.a : r; if (v.estado === 'saliendo') v.rot = a.a + 0.28 * Math.sin(Math.PI * v.lat / v.lat0); else if (v.estado === 'entrando') v.rot = a.a - 0.28 * Math.sin(Math.PI * v.lat / v.latFin); else if (v.rebasa) v.rot = a.a; }
}
