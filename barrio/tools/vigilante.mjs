// Vigila una simulación paso a paso y apunta cualquier incoherencia.
// No corrige nada: solo mira. Lo usan semana.mjs y las pruebas de otras semillas.
import { S } from '../sim/ciudad.js';

const NOMBRE_S = Object.fromEntries(Object.entries(S).map(([k, v]) => [v, k.toLowerCase()]));
export class Vigilante {
  constructor(B) {
    this.B = B; this.fallos = {}; this.ej = {}; this.max = { viaje: 0, parado: 0, salto: 0 };
    this.p = B.gente.map(p => ({ x: p.x, z: p.z, f: p.f, est: p.est, b: p.b, quieto: 0, t0: 0, viaje: null }));
    this.horas = {}; this.actividad = []; this.viajes = []; this.noches = {}; this.luces = { ok: 0, mal: 0 }; this.pasos = 0; this.pisadas = {};
  }
  falla(k, d) { this.fallos[k] = (this.fallos[k] || 0) + 1; (this.ej[k] ??= []).length < 6 && this.ej[k].push(`${this.hora()} ${d}`); }
  hora() { const B = this.B, h = B.hora; return `d${B.dia} ${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; }
  mira() {
    const B = this.B, C = B.C, L = C.limites, t = B.t; this.pasos++;
    for (const p of B.gente) {
      const q = this.p[p.id], quien = () => `${p.nombre} ${p.a1} (${p.id}) est=${p.est} act=${p.act?.tipo} ${p.x.toFixed(2)},${p.z.toFixed(2)}`;
      if (!(p.x > L.x0 && p.x < L.x1 && p.z > L.z0 && p.z < L.z1)) this.falla('fuera del mapa', quien());
      // teletransporte: nadie avanza más de lo que permite su paso (o su vehículo)
      const d = Math.hypot(p.x - q.x, p.z - q.z), veh = ['tranvia', 'conduce', 'bici'].includes(p.est) || ['tranvia', 'conduce', 'bici'].includes(q.est), tope = veh ? 3.2 : p.est === 'sigue' || q.est === 'sigue' ? 1.3 : 0.5;
      if (d > this.max.salto && !veh) this.max.salto = d; if (d > tope) this.falla('salto', quien() + ' antes ' + q.est + ' ' + d.toFixed(2));
      if (Math.abs(p.f - q.f) > 0.35 && p.est !== 'sigue') this.falla('salto de piso', quien());
      // superficies: a pie por la calle solo se pisa acera, paso, plaza, parque…
      if (p.b < 0 && ['anda', 'quieto', 'charla', 'parada', 'sigue'].includes(p.est)) {
        const s = C.superficie(p.x, p.z), nb = this.pisadas; nb[NOMBRE_S[s]] = (nb[NOMBRE_S[s]] || 0) + 1;
        const cuerpo = Math.min(...[[0, 0], [.13, 0], [-.13, 0], [0, .13], [0, -.13]].map(([a, b]) => C.superficie(p.x + a, p.z + b) === S.EDIFICIO ? 1 : 0));
        if (cuerpo && !this.umbral(p)) this.falla('atraviesa pared', quien()); if (s === S.AGUA) this.falla('pisa agua', quien());
        if (s === S.CALZADA && !(p.viaje?.modo === 'bici' || p.viaje?.modo === 'coche') && this.adentro(p, 0.2)) this.falla('camina por la calzada', quien());
      }
      if (p.b >= 0) { const b = C.edificios[p.b], m = p.est === 'sigue' ? 0.35 : 0.05; if (p.x < b.x0 - m || p.x > b.x1 + m || p.z < b.z0 - m || p.z > b.z1 + m) if (!(b.mango && p.x < b.mango.x1)) this.falla('dentro pero fuera', quien() + ' b' + p.b); }
      // atascos
      if (p.est === 'anda' || p.est === 'parada') { q.quieto = d < 1e-4 ? q.quieto + 0.1 : 0; if (q.quieto > this.max.parado) this.max.parado = q.quieto; if (Math.abs(q.quieto - 75) < 0.05) this.falla('atascado más de 75 min', quien() + JSON.stringify(p.viaje?.tramos[p.viaje.k]?.m)); } else q.quieto = 0;
      if (p.viaje && p.viaje !== q.viaje) { q.viaje = p.viaje; } else if (p.viaje) { const e = t - p.viaje.t0; if (e > this.max.viaje) { this.max.viaje = e; this.max.quien = this.hora() + ' ' + quien() + ' ' + p.viaje.modo; } if (Math.abs(e - 240) < 0.05) this.falla('viaje de más de 4 h', quien() + p.viaje.modo); }
      q.x = p.x; q.z = p.z; q.f = p.f; q.est = p.est;
    }
    const T = B.T;
    if (this.pasos % 5 === 0) {
      // vehículos: sin choques ni atropellos
      const V = T.veh.filter(v => v.metido && v.estado !== 'aparcado');
      const pts = V.map(v => { const l = [], n = Math.max(2, Math.ceil(v.largo / 0.7)); for (let i = 0; i <= n; i++) { const o = {}; T.punto(v, 0.15 + (v.largo - 0.3) * i / n, o); l.push([o.x, o.z]); } return l; });
      for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (Math.abs(V[i].x - V[j].x) < 6 && Math.abs(V[i].z - V[j].z) < 6) { let m = 9; for (const a of pts[i]) for (const b of pts[j]) m = Math.min(m, Math.hypot(a[0] - b[0], a[1] - b[1])); if (m < (V[i].tipo === 'bici' || V[j].tipo === 'bici' ? 0.3 : 0.52)) this.falla('vehículos solapados', `${V[i].tipo}${V[i].id}/${V[i].estado}/${V[i].rebasa ? 'R' : ''} ${V[j].tipo}${V[j].id}/${V[j].estado}/${V[j].rebasa ? 'R' : ''} ${m.toFixed(2)}`); }
      for (const p of B.gente) if (p.b < 0 && (p.cruzando >= 0)) for (let i = 0; i < V.length; i++) if (V[i].v > 0.1 && Math.abs(V[i].x - p.x) < 4 && Math.abs(V[i].z - p.z) < 4) for (const a of pts[i]) if (Math.hypot(a[0] - p.x, a[1] - p.z) < 0.42) { this.falla('atropello', `${p.nombre} ${V[i].tipo}${V[i].id} ${V[i].estado} paso${p.cruzando}`); break; }
      for (const v of V) if (v.quieto > 0 && v.tipo !== 'tranvia' && Math.abs(v.quieto - 90) < 0.3) this.falla('vehículo atascado 90 min', `${v.tipo}${v.id} ${v.motivo} ${v.estado}`);
    }
    if (this.pasos % 100 === 0) this.cada10();
    // 04:00: ¿quién duerme y dónde?
    if (Math.round(B.t * 10) % 14400 === 2400) { const l = B.gente.filter(p => !(p.act?.tipo === 'dormir' && p.est === 'quieto' && p.u === p.casa)); this.noches[B.dia] = { ensucasa: B.gente.length - l.length, otros: l.map(p => `${p.nombre} ${p.a1}: ${p.act?.tipo}/${p.est}`) }; }
  }
  umbral(p) { return this.B.C.edificios.some(b => Math.abs(b.portal.x - p.x) < 0.3 && Math.abs(b.portal.z - p.z) < 0.62 || Math.abs(b.escaparate.x - p.x) < 0.3 && Math.abs(b.escaparate.z - p.z) < 0.62); }
  adentro(p, m) { const C = this.B.C; return [[m, 0], [-m, 0], [0, m], [0, -m]].every(([a, b]) => [S.CALZADA].includes(C.superficie(p.x + a, p.z + b))); }
  cada10() {
    const B = this.B, o = { t: B.t, dormir: 0, casa: 0, trabajo: 0, cole: 0, calle: 0, ocio: 0, transporte: 0 };
    for (const p of B.gente) { const a = p.act?.tipo; if (['tranvia', 'conduce', 'bici'].includes(p.est)) o.transporte++; else if (p.b < 0 && ['anda', 'sigue', 'charla', 'parada'].includes(p.est)) o.calle++; else if (p.dormido) o.dormir++; else if (a === 'trabajo') o.trabajo++; else if (a === 'cole' || a === 'recreo') o.cole++; else if (p.u === p.casa) o.casa++; else o.ocio++; }
    this.actividad.push(o);
  }
}
