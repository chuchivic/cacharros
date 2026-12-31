// Qué hace cada vecino. Solo números: la figura la pone figuras.js.
// A la intemperie corre de un lado a otro; si hay techo, va debajo y lo sigue; si la mano baja y se queda quieta, uno se sube; al llegar a su puerta, se baja. Nadie se cae ni se pierde.
import { CASAS, PLAZA } from './pueblo.js';
import * as THREE from 'three';

export const ALTO = 0.044; const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), giroA = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const DE = [2, 0, 1, 3, 4, 5, 6, 7, 1, 3, 5, 6], PRONTO = 0.6, SITIO = [0.036, 0.04, 0.036, 0.03, 0.03]; // casa de cada uno; s de mano quieta para fiarse; m desde la yema a donde se sientan, por dedo
const PIEL = [0xf0bd95, 0xd99a6c, 0xf3c8a4, 0x9c6240, 0xeab18a, 0xc98a5e, 0xf4cdae, 0xe2a57c, 0x7f4c30, 0xf0c09a, 0xd59568, 0xecb48e], PELO = [0x8d8a86, 0x3a2418, 0xc98b3c, 0x1d1712, 0xe8e2d8, 0x7a3d1c, 0x2a1b14, 0x5a3420, 0x16110e, 0xb8b2aa, 0x8f4a20, 0x2f2019];

class Vecino {
  constructor(i) { this.i = i; this.casa = DE[i]; this.c = CASAS[this.casa]; this.piel = PIEL[i]; this.pelo = PELO[i]; this.peinado = i % 4; this.k = [1.04, 0.92, 1, 1.06, 0.96, 0.9, 1.02, 0.98, 0.74, 0.76, 0.94, 0.72][i]; this.genio = ((i * 37) % 11) / 11; }
  pon(x, z) { Object.assign(this, { x, y: 0, z, rumbo: 0, estado: 'pasea', t: 0, paso: 0, va: 0, meta: null, mano: null, dedo: 0, s: 0, sitio: null, aprieta: 0, espera: Math.random() * 2, gesto: null, gt: 0, mira: null, mojado: 0, nota: 0, agacha: 1, inclina: 0, sale: null, reaccion: 0.3 + 0.9 * this.genio, normal: new THREE.Vector3(0, 1, 0), agarrado: 0, flota: 0, quien: 0 }); }
  cambia(e) { if (this.estado !== e) { this.estado = e; this.t = 0; } return this; }
  hace(g, s = 1.5) { this.gesto = g; this.gt = s; }
  get fuera() { return this.estado !== 'casa'; } get suelo() { return !['casa', 'sube', 'montado', 'baja', 'entra', 'sale'].includes(this.estado); }
}

export class Vecinos {
  /** aviso(que, vecino): para el sonido y la vibración. */
  constructor(techo, pueblo, aviso) { this.techo = techo; this.pueblo = pueblo; this.aviso = aviso; this.lista = DE.map((_, i) => new Vecino(i)); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.reinicia(); }
  reinicia() {
    const P = [[0.0, 0.1], [-0.2, 0.03], [-0.13, -0.07], [-0.05, 0.0], [0.06, -0.09], [0.13, 0.02], [0.19, -0.06], [0.23, 0.06], [-0.23, 0.0], [-0.09, 0.075], [0.09, 0.09], [0.02, -0.03]]; this.lista.forEach((v, i) => { v.pon(...P[i]); v.meta = this.#donde(v); }); this.lista[0].cambia('lee'); this.llueve = 0; this.ensena = 0; this.supo = false; this.supoSubir = false; this.fase = 'dia'; this.ultimoAupa = 0; this.gracias = 0; this.secando = 0; this.secado = false; this.subio = 9; this.tFase = 0;
  }
  get enCasa() { return this.lista.filter((v) => v.estado === 'casa').length; }
  get encima() { return this.lista.filter((v) => v.estado === 'montado' || v.estado === 'sube').length; }
  #donde(v, lejos = 0.16) { for (let n = 0; n < 9; n++) { const a = Math.random() * 6.283, r = lejos * (0.3 + Math.random()), x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; if (this.dentro(x, z, 0.9)) return { x, z }; } return { x: v.x * 0.6, z: PLAZA.z0 + (v.z - PLAZA.z0) * 0.6 }; }
  dentro(x, z, k = 1) { return Math.hypot(x / PLAZA.x, (z - PLAZA.z0) / PLAZA.z) < k; }
  #anda(v, x, z, vel, dt, cerca = 0.004) { const dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz); if (d < cerca) { v.va += (0 - v.va) * Math.min(1, dt * 10); return true; } const s = Math.min(vel, d * 9), q = Math.min(d, s * dt); v.x += dx / d * q; v.z += dz / d * q; v.va += (s - v.va) * Math.min(1, dt * 10); v.rumbo = giroA(v.rumbo, Math.atan2(dx, dz), Math.min(1, dt * 11)); return false; }
  #encara(v, x, z, dt) { v.rumbo = giroA(v.rumbo, Math.atan2(x - v.x, z - v.z), Math.min(1, dt * 7)); v.va += (0 - v.va) * Math.min(1, dt * 10); }

  /** Los sitios que hay bajo una mano. */
  #sitios(m) { const P = m.P, l = [], pon = (a, b, k) => l.push([P[a].x + (P[b].x - P[a].x) * k, P[a].z + (P[b].z - P[a].z) * k]); for (const f of [1, 2, 0, 3]) { const b = 5 + f * 5; pon(0, b + 1, 0.62); pon(b + 1, b + 2, 0.25); pon(b + 2, b + 3, 0.4); } pon(0, 11, 0.2); pon(0, 16, 0.2); return l; }

  /** Un paso. e: { lluvia, fase, manos, ojo } con todo en coordenadas del pueblo. */
  actualiza(dt, e) {
    const { manos, ojo } = e, L = this.lista; this.llueve = e.lluvia; if (e.fase !== this.fase) { this.fase = e.fase; this.tFase = 0; if (e.fase === 'gracias') this.#salen(); } this.tFase += dt; this.subio += dt; this.ultimoAupa += dt; const lloviendo = e.lluvia > 0.12;
    const techos = manos.filter((m) => m.esta && m.palma.y < 0.34 && this.dentro(m.palma.x, m.palma.z, 1.35)); for (const m of techos) { m.sitios = this.#sitios(m); m.libres = m.sitios.map(() => true); m.sirve = m.bajo > 0.018 || m.palma.y > 0.05; } for (const v of L) if (v.sitio) { if (techos.includes(v.sitio.m)) v.sitio.m.libres[v.sitio.n] = false; else v.sitio = null; }
    for (const m of manos) m.pasajeros = L.filter((v) => (v.estado === 'montado' || v.estado === 'sube') && v.mano === m); this.pueblo.quiere.fill(0); this.pueblo.guiña.fill(0);
    for (const v of L) {
      v.t += dt; v.gt -= dt; if (v.gt <= 0) v.gesto = null; v.cubierto = v.suelo ? this.techo.cubre(v.x, v.z, 0.02) : 0; const cerca = techos.reduce((a, m) => { const d = Math.hypot(m.palma.x - v.x, m.palma.z - v.z); return d < a.d ? { m, d } : a; }, { m: null, d: 9 }); if (v.suelo) { v.mojado = lim(v.mojado + (lloviendo && v.cubierto < 0.5 ? dt * 0.4 : -dt * 0.25)); v.mira = ojo; }
      const bajo = v.suelo && v.cubierto > 0.3 ? this.techo.debajo(v.x, v.z) : 9; v.agacha += (lim((bajo - 0.002) / (ALTO * v.k), 0.5, 1) - v.agacha) * Math.min(1, dt * 14);
      if (v.suelo && v.estado !== 'huye') { // un manotazo cerca: a correr
        if (cerca.m && cerca.m.v > 0.62 && cerca.d < 0.15 && cerca.m.palma.y < 0.26) { v.cambia('huye'); const a = Math.atan2(v.x - cerca.m.palma.x, v.z - cerca.m.palma.z) + (Math.random() - 0.5), r = 0.17; v.meta = { x: v.x + Math.sin(a) * r, z: v.z + Math.cos(a) * r }; if (!this.dentro(v.meta.x, v.meta.z)) v.meta = this.#donde(v, 0.2); v.sitio = null; this.aviso('susto', v); }
        else for (const m of manos) if (m.cae.hay && v.estado !== 'ducha' && Math.hypot(m.cae.x - v.x, m.cae.z - v.z) < 0.019) { v.cambia('ducha'); v.mojado = 1; v.sitio = null; this.aviso('ducha', v); }
      }
      this[`_${v.estado}`](v, dt, { ...e, techos, cerca, bajo, lloviendo });
    }
    // no se pisan
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (!a.suelo || !b.suelo) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-4, f = 0.0165 - d; if (f > 0) { const k = f / d * 0.5 * Math.min(1, dt * 14); a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } }
    for (const v of L) if (v.suelo && !this.dentro(v.x, v.z, 1.02)) { const k = Math.min(1, dt * 5); v.x += (v.x * 0.9 - v.x) * k; v.z += (PLAZA.z0 + (v.z - PLAZA.z0) * 0.9 - v.z) * k; }
    // «¡aúpa!»: el que está a gusto debajo y no sabe cómo subirse lo pide
    if (lloviendo && !this.encima && this.ultimoAupa > (this.supoSubir ? 12 : 5)) { const c = L.filter((v) => v.estado === 'techo' && v.t > 2.5 && v.cubierto > 0.5 && !v.gesto).sort((a, b) => a.t < b.t ? 1 : -1)[0]; if (c) { c.hace('aupa', 2.2); this.ultimoAupa = 0; this.aviso('aupa', c); } }
  }

  // ---- los estados ----
  #cobijo(v, x) { // el sitio libre más cercano bajo una mano
    if (v.sitio && x.techos.includes(v.sitio.m) && v.sitio.m.sirve) return v.sitio; let mejor = null, q = 0.42; for (const m of x.techos) if (m.sirve && m.a > 0.4) m.sitios.forEach(([a, b], n) => { if (!m.libres[n] || !this.dentro(a, b)) return; const y = this.techo.debajo(a, b); if (y > 1 || y < 0.024) return; const d = Math.hypot(a - v.x, b - v.z); if (d < q) { q = d; mejor = { m, n }; } }); if (mejor) mejor.m.libres[mejor.n] = false; return v.sitio = mejor;
  }
  #trepa(v, x) { // ¿hay una mano abajo y quieta con un dedo libre?
    if (this.subio < 1.3 || this.fase === 'gracias') return false; for (const m of x.techos) { if (m.a < 0.8 || m.quieta < PRONTO || m.pasajeros.length >= 3 || m.bajo > 0.02) continue; let mejor = null, q = 0.13; for (const d of [1, 0, 2, 3, 4]) { const p = m.P[[9, 14, 19, 24, 4][d]]; if (p.y > 0.036 || m.pasajeros.some((o) => o.dedo === d) || this.lista.some((o) => o.estado === 'trepa' && o.dedo === d && o.mano === m)) continue; if (!this.dentro(p.x, p.z, 1.06)) continue; const l = Math.hypot(p.x - v.x, p.z - v.z); if (l < q) { q = l; mejor = d; } } if (mejor !== null && !this.lista.some((o) => o.estado === 'trepa' && o.mano === m)) { v.mano = m; v.dedo = mejor; v.sitio = null; v.cambia('trepa'); this.subio = 0; return true; } } return false;
  }
  #enPuerta(v) { return Math.hypot(v.c.fuera.x - v.x, v.c.fuera.z - v.z); }

  _pasea(v, dt, x) { if (this.fase === 'gracias' && v.puesto) { v.cambia('gracias'); return; } if (x.lloviendo && this.fase !== 'gracias') { v.espera = 0; v.reaccion = 0.2 + 1.2 * v.genio; v.cambia('corre'); return; } v.mira = v.gesto ? x.ojo : null; if (v.espera > 0) { v.espera -= dt; this.#encara(v, v.x + Math.sin(v.rumbo), v.z + Math.cos(v.rumbo), dt); return; } if (this.#anda(v, v.meta.x, v.meta.z, 0.034, dt)) { v.espera = 0.6 + Math.random() * 3; v.meta = this.#donde(v); } }
  /** El primero: lee el periódico, le cae una gota, mira al cielo, se tapa y te mira. */
  _lee(v, dt, x) {
    if (Math.hypot(v.x, v.z - 0.1) < 0.008 || v.nota) this.#encara(v, x.ojo.x, x.ojo.z, dt); const t = v.t; if (x.lluvia < 0.02 && !v.nota) { v.t = Math.min(t, 1); v.fig = 'lee'; v.mira = null; this.#anda(v, 0, 0.1, 0.05, dt, 0.006); return; } if (!v.nota) { v.nota = 1; v.t = 0; this.aviso('gota', v); return; }
    v.fig = t < 0.5 ? 'lee' : t < 2.6 ? 'cielo' : 'tapa'; if (t > 2.6 && v.nota < 2) { v.nota = 2; this.aviso('uf', v); } v.mira = t < 2.6 || t % 6 > 4.6 ? { x: v.x, y: 1, z: v.z + 0.35 } : x.ojo; if (t > 5 && !v.gesto && t % 6 < 2.4) v.hace('pide', 2.2);
    if (v.cubierto > 0.5) { v.hace('alivio', 1.8); this.aviso('ah', v); this.supo = true; v.cambia('techo'); } else if (t > 3.4 && this.#cobijo(v, x)) v.cambia('techo');
  }
  _corre(v, dt, x) {
    if (!x.lloviendo) { v.espera = 1; v.meta = this.#donde(v); v.cambia('pasea'); return; } v.reaccion -= dt; if (v.reaccion <= 0) { if (this.#trepa(v, x)) return; if (this.#cobijo(v, x)) { v.cambia('techo'); return; } }
    if (v.espera > 0) { v.espera -= dt; v.va *= 0.8; return; } if (!v.meta || this.#anda(v, v.meta.x, v.meta.z, 0.12 + 0.03 * v.genio, dt)) { v.meta = this.#donde(v, 0.12); v.espera = 0.5 + Math.random() * 1.6; }
  }
  _techo(v, dt, x) {
    if (!x.lloviendo && this.fase !== 'gracias' && v.t > 1) { v.sitio = null; v.espera = 1; v.meta = this.#donde(v); v.cambia('pasea'); return; } if (v.t > 0.8 && this.#trepa(v, x)) return;
    if (v.cubierto > 0.5) { if (!v.ahi) { v.ahi = true; this.supo = true; if (v.mojado > 0.3) v.hace('sacude', 0.8); this.aviso('ah', v); } if (this.#enPuerta(v) < 0.062) { v.sitio = null; this.#entra(v); return; } } else v.ahi = false;
    if (x.bajo < 0.026 || (v.sitio && !v.sitio.m.sirve)) { const m = x.cerca.m; v.sitio = null; if (m) { const p = m.P[14], a = Math.atan2(v.x - m.palma.x, v.z - m.palma.z); this.#anda(v, v.x + Math.sin(a) * 0.05 + (p.x - v.x) * 0.4, v.z + Math.cos(a) * 0.05 + (p.z - v.z) * 0.4, 0.1, dt); if (v.cubierto < 0.2) { v.reaccion = 0.9 + Math.random(); v.espera = 0; v.cambia('corre'); v.meta = { x: p.x + m.dedos.x * 0.03 + (Math.random() - 0.5) * 0.05, z: p.z + m.dedos.z * 0.03 + (Math.random() - 0.5) * 0.04 }; if (!this.dentro(v.meta.x, v.meta.z)) v.meta = this.#donde(v, 0.06); } return; } }
    const s = this.#cobijo(v, x); if (!s) { v.reaccion = 0.25 + 0.4 * v.genio; v.espera = 0; v.meta = this.#donde(v, 0.1); v.cambia('corre'); return; } const [a, b] = s.m.sitios[s.n]; if (this.#anda(v, a, b, 0.17, dt, 0.007)) { if (!v.gesto) this.#encara(v, x.ojo.x, x.ojo.z, dt * 0.5); v.mira = v.t % 5 < 2.2 ? { x: v.x, y: 0.3, z: v.z + 0.02 } : x.ojo; }
  }
  _huye(v, dt) { if (this.#anda(v, v.meta.x, v.meta.z, 0.27, dt) || v.t > 1) { v.reaccion = 0.7 + v.genio; v.espera = 0.4; v.cambia(this.llueve > 0.12 ? 'corre' : 'pasea'); } }
  _ducha(v, dt) { v.va *= 0.9; if (v.t > 1.3) { v.reaccion = 0.5; v.espera = 0; v.meta = this.#donde(v, 0.12); v.cambia(this.llueve > 0.12 ? 'corre' : 'pasea'); } }
  _trepa(v, dt, x) { // va hacia la yema; si la mano se levanta antes, lo pide
    const m = v.mano, p = m.P[[9, 14, 19, 24, 4][v.dedo]]; if (!m.esta || p.y > 0.05 || m.v > 0.3 || v.t > 5) { v.hace('aupa', 1.4); v.reaccion = 1; v.cambia('corre'); return; }
    if (this.#anda(v, p.x + m.dedos.x * 0.013, p.z + m.dedos.z * 0.013, 0.13, dt, 0.007) || Math.hypot(p.x - v.x, p.z - v.z) < 0.014) { v.sale = { x: v.x, y: 0, z: v.z }; v.s = 0; this.supoSubir = true; this.subio = 0; v.cambia('sube'); this.aviso('hop', v); }
  }
  _sube(v, dt) { const k = lim(v.t / 0.42), p = this.v; v.mano.sobre(v.dedo, 0.002, p, v.normal); v.x = v.sale.x + (p.x - v.sale.x) * k; v.z = v.sale.z + (p.z - v.sale.z) * k; v.y = v.sale.y + (p.y - v.sale.y) * k + 0.02 * Math.sin(k * Math.PI); v.va = 0; if (k >= 1) { v.s = 0.002; v.agarrado = 0; v.cambia('montado'); this.aviso('monta', v); } }
  _montado(v, dt, x) {
    const m = v.mano, fin = SITIO[v.dedo] * m.talla, u = m.sobre(v.dedo, v.s, this.v, this.w); v.normal.lerp(this.w, Math.min(1, dt * 10)); v.x = this.v.x; v.y = this.v.y; v.z = this.v.z; const anda = v.s < fin && v.agarrado < 0.2; if (anda) { const a = v.s; v.s = Math.min(fin, v.s + dt * 0.034); v.va = 0.034; if (Math.floor(a / 0.006) !== Math.floor(v.s / 0.006)) this.aviso('pasito', v); } else v.va = 0;
    v.agarrado += ((m.v > 0.42 ? 1 : 0) - v.agarrado) * Math.min(1, dt * (m.v > 0.42 ? 16 : 1.6)); if (m.v > 0.42 && !v.grita) { v.grita = true; this.aviso('agarra', v); } else if (v.agarrado < 0.1) v.grita = false;
    v.rumbo = giroA(v.rumbo, Math.atan2(u.x, u.z), Math.min(1, dt * 8)); const c = v.c; this.pueblo.guiña[v.casa] = 1; this.pueblo.quiere[v.casa] = 1; const senala = v.t % 4.2; v.mira = senala > 1.6 && senala < 3 && !anda ? { x: c.umbral.x, y: 0.03, z: c.umbral.z } : x.ojo;
    v.senala = v.mira !== x.ojo; const d = Math.hypot(c.umbral.x - v.x, c.umbral.z - v.z); if (!anda && d < 0.085 && v.y < 0.19 && m.v < 0.3 && m.calma > 0.5 && v.agarrado < 0.4) { v.sale = { x: v.x, y: v.y, z: v.z }; v.flota = v.y > 0.05 ? 1 : 0; v.cambia('baja'); this.aviso(v.flota ? 'flota' : 'hop', v); }
  }
  _baja(v, dt) { const c = v.c, T = v.flota ? 0.55 + v.sale.y * 9 : 0.5, k = lim(v.t / T), h = v.flota ? 1 - (1 - k) * (1 - k) : k, y0 = v.sale.y; this.pueblo.quiere[v.casa] = 1; this.pueblo.guiña[v.casa] = 1; v.x = v.sale.x + (c.fuera.x - v.sale.x) * h + (v.flota ? 0.004 * Math.sin(v.t * 5) * (1 - k) : 0); v.z = v.sale.z + (c.fuera.z - v.sale.z) * h; v.y = v.flota ? y0 * (1 - k) + 0.018 * Math.sin(Math.min(1, k * 3) * Math.PI) * (k < 0.34 ? 1 : 0) : y0 * (1 - k * k) + 0.018 * Math.sin(k * Math.PI); v.normal.lerp(this.w.set(0, 1, 0), Math.min(1, dt * 8)); v.rumbo = giroA(v.rumbo, Math.atan2(-v.x, 0.6), Math.min(1, dt * 4)); if (k >= 1) { v.y = 0; v.flota = 0; v.normal.set(0, 1, 0); v.mano = null; this.aviso('pisa', v); this.#entra(v, true); } }
  #entra(v, saluda = false) { v.saluda = saluda; v.cambia('entra'); v.sitio = null; v.hecho = false; }
  _entra(v, dt, x) { // te da las gracias desde el umbral, y para dentro
    const c = v.c, s = v.saluda ? 1.7 : 1.1; this.pueblo.quiere[v.casa] = 1; v.agacha = 1; if (v.t < s) { if (Math.hypot(c.fuera.x - v.x, c.fuera.z - v.z) > 0.004 && !v.hecho) { v.t = 0; this.#anda(v, c.fuera.x, c.fuera.z, 0.12, dt); return; } if (!v.hecho) { v.hecho = true; v.hace('saluda', s); this.aviso('gracias', v); } v.mira = x.ojo; this.#encara(v, x.ojo.x, x.ojo.z, dt * 1.4); return; }
    v.mira = null; if (this.#anda(v, c.dentro.x, c.dentro.z, 0.075, dt, 0.006)) { v.cambia('casa'); this.pueblo.dentro[v.casa]++; this.aviso('casa', v); }
  }
  _casa() {}
  #salen() { let n = 0; for (const v of this.lista) { v.puesto = this.#puesto(v.i); v.tarda = v.estado === 'casa' ? 0.4 + (n++) * 0.45 : 0; } }
  #puesto(i) { if (i === 0) return { x: 0, z: 0.128 }; const k = i - 1, f = k < 6 ? 0 : 1, m = f ? 5 : 6, j = f ? k - 6 : k, a = (j - (m - 1) / 2); return { x: a * (f ? 0.05 : 0.044) + (a > 0 ? 0.022 : -0.022) * (1 - f), z: 0.108 - f * 0.032 - Math.abs(a) * 0.007 }; }
  _sale(v, dt) { this.pueblo.quiere[v.casa] = 1; v.agacha = 1; if (this.#anda(v, v.c.fuera.x, v.c.fuera.z, 0.08, dt, 0.006)) v.cambia('gracias'); }
  /** Al escampar: delante de ti, en dos filas. El primero sale con una toalla y te seca un dedo, que te has mojado por ellos. */
  _gracias(v, dt, x) {
    v.mira = x.ojo; if (v.i > 0) { if (this.#anda(v, v.puesto.x, v.puesto.z, 0.085, dt, 0.006)) { this.#encara(v, x.ojo.x, x.ojo.z, dt); if (this.secando > 0.4 && this.secando < 4.4 && v.gt < 0) v.mira = this.lista[0]; if (this.secado && !v.gesto && Math.random() < dt * 1.2) v.hace(v.i % 3 ? 'saluda' : 'salta', 1.6 + Math.random()); } return; }
    if (this.secado) { if (v.t > 1.9 && !v.despide) { v.despide = true; this.aviso('fin', v); } if (v.abraza && v.t < 3.4) { this.#sigueDedo(v, dt); v.fig = 'abraza'; return; } v.fig = null; if (this.#anda(v, 0, 0.128, 0.06, dt, 0.006)) { this.#encara(v, x.ojo.x, x.ojo.z, dt); if (!v.gesto) v.hace('saluda', 2.4); } return; }
    v.fig = 'toalla'; const m = x.techos.filter((o) => o.hay && o.bajo < 0.075 && this.dentro(o.punta.x, o.punta.z, 1.35)).sort((a, b) => a.bajo - b.bajo)[0];
    if (m) { v.mano = m; const junto = this.#sigueDedo(v, dt); if (junto && m.bajo < 0.05) { if (!this.secando) this.aviso('toalla', v); this.secando += dt; v.fig = 'seca'; m.moja = Math.max(0, m.moja - dt * 0.3); m.agua = Math.max(0, m.agua - dt * 0.4); if (this.secando > 4.2) this.#yaSeca(v, true); } return; }
    if (this.#anda(v, 0, 0.128, 0.09, dt, 0.006)) { this.#encara(v, x.ojo.x, x.ojo.z, dt); v.fig = v.t > 3 ? 'ondea' : 'toalla'; } if (this.tFase > 26) this.#yaSeca(v, false); // si no la acercas, te la ondea desde allí
  }
  #yaSeca(v, abraza) { this.secado = true; v.t = 0; v.abraza = abraza; this.aviso(abraza ? 'abrazo' : 'adios', v); for (const o of this.lista) if (o.i) o.hace(o.i % 2 ? 'saluda' : 'salta', 2 + Math.random()); }
  #sigueDedo(v, dt) { const m = v.mano, p = m.punta, dx = m.dedos.x, dz = m.dedos.z, l = Math.hypot(dx, dz) || 1, x = p.x + dx / l * 0.0155, z = p.z + dz / l * 0.0155, ya = Math.hypot(x - v.x, z - v.z) < 0.012; if (!ya) this.#anda(v, x, z, 0.12, dt, 0.003); else { v.x += (x - v.x) * Math.min(1, dt * 5); v.z += (z - v.z) * Math.min(1, dt * 5); this.#encara(v, p.x, p.z, dt); } v.mira = v.fig === 'abraza' ? null : p; return ya; }
  /** Escampa: los que están fuera dejan lo que hacían. Quien va montado sigue montado hasta su casa. */
  alSol() { for (const v of this.lista) { if (v.suelo && v.estado !== 'gracias') { v.sitio = null; v.fig = null; v.cambia('gracias'); } } }
  pasaASalir() { for (const v of this.lista) if (v.estado === 'casa' && v.t > 0.5 && (v.tarda -= 1 / 60) <= 0) { v.x = v.c.dentro.x; v.z = v.c.dentro.z; v.y = 0; this.pueblo.dentro[v.casa]--; v.cambia('sale'); this.aviso('puerta', v); } }
  /** Después del final: a pasear, hasta que se vuelva a nublar. */
  sueltos() { for (const v of this.lista) { if (v.suelo) { v.fig = null; v.despide = v.abraza = false; v.meta = this.#donde(v); v.espera = Math.random() * 2; v.cambia('pasea'); } } }
  /** Otra tarde: el primero vuelve a su periódico. */
  otra() { this.secado = false; this.secando = 0; this.supo = false; for (const v of this.lista) { v.puesto = null; v.fig = null; } const p = this.lista[0]; p.nota = 0; if (p.suelo) p.cambia('lee'); }
  /** Al salir o recolocar: quien estaba montado, a su puerta. */
  bajaTodos() { for (const v of this.lista) if (['montado', 'sube', 'baja'].includes(v.estado)) { v.x = v.c.fuera.x; v.z = v.c.fuera.z; v.y = 0; v.normal.set(0, 1, 0); v.mano = null; v.cambia('corre'); } }
}
