// Quién viene a la ventanilla y qué pasa con lo que se le da. Una persona cada vez: llega, pide, mira lo que recibe y dice que sí o que no.
// Sin puntos ni reloj. Si pasa un rato sin acertar, mira hacia el estante; si pasa más, lo señala.
import * as THREE from 'three';
import { Persona, QUIEN } from './gente.js';
import { U, clima } from './mundo.js';
import { MOSTRADOR as M } from './medidas.js';
const V = THREE.Vector3, Q = THREE.Quaternion, lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (t, a, b) => { const x = lim((t - a) / (b - a)); return x * x * (3 - 2 * x); }, S = Math.sin, UP = new V(0, 1, 0);
const a = new V(), b = new V(), n1 = new V(), q1 = new Q(), q2 = new Q(), e1 = new THREE.Euler(), m1 = new THREE.Matrix4(), PIE = -1.10, CICLO = 7.4, PISTA = [25, 50];

export class Guion {
  constructor({ escena, E, vision, alFin }) {
    Object.assign(this, { E, vision, alFin }); this.todos = Object.fromEntries(Object.keys(QUIEN).map((n) => { const p = new Persona(n, QUIEN[n]); p.malla.visible = false; p.dice = (que) => E.suena('voz', p.voz, que, p.boca(new V())); escena.add(p.malla); return [n, p]; })); this.reinicia();
  }
  /** La primera, la abuela; la última, siempre la misma. Entre medias, cuatro al azar: buzo o mago, no los dos, que sus maletas son iguales. */
  reinicia(orden) {
    const r = [...'calcetin nina miope musico friolero pijama'.split(' '), Math.random() < 0.5 ? 'buzo' : 'mago']; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } this.fijo = orden ?? this.fijo; this.orden = this.fijo ?? ['abuela', ...r.slice(0, 4), 'ultima']; this.i = -1; this.p = null; this.estado = 'espera'; this.t = 0; this.pausa = 1.4; this.hechos = []; this.pasan = []; this.pasaron = 0; this.pasaT = 0; this.abrio = false; this.acabado = false; this.tren = { x: -60, falta: 16 }; this.sol = 0; clima(0); U.uTren.value = -60; this.sinAcertar = 0; this.vision.de(null);
    for (const p of Object.values(this.todos)) { p.malla.visible = false; p.lleva = null; p.conGafas = false; p.hecho = false; p.baila = 0; p.anda = 0; p.fija = null; p.u.uDientes.value = p.nombre === 'abuela' ? 0 : 1; p.u.uMoja.value = p.nombre === 'ultima' ? 1 : 0; }
    for (const c of this.E.cosas) { c.rechazada = false; c.reinicia(); }
  }
  pasa(e) { this.estado = e; this.t = 0; }
  #entra() {
    this.i++; const n = this.orden[this.i]; if (!n) { this.acabado = true; this.pasa('fin'); this.alFin?.(); return; } const p = this.p = this.todos[n]; this.lado = this.i % 2 ? 1 : -1; p.malla.visible = true; p.p.set(this.lado * 2.3, 0, -2.7); p.giro = 0; p.mirando.copy(this.E.cabeza); p.C = p.reposo(); this.sinAcertar = 0; this.vista = 0; this.pasosT = 0; this.vision.de(p); this.pasa('llega');
  }
  get busca() { return this.p && this.E.m[this.p.dato.pierde]; }
  /** Lo que tiene quien juega en las manos, si tiene algo: lo más cercano a la ventanilla. */
  #sostiene() { let m = null; for (const L of this.E.lados) if (L.tiene && !L.tiene.parte && L.tiene.manda && (!m || L.tiene.c.cuerpo.p.z < m.cuerpo.p.z)) m = L.tiene.c; return m; }
  /** El punto de la cosa por el que se la van a coger. */
  #asa(c, s) { if (c.id !== 'paraguas') return s.copy(c.cuerpo.p); let z = 9; for (const y of [-0.30, 0, 0.30]) { b.set(0, y, 0); c.mundo(b, n1); if (n1.z < z) { z = n1.z; s.copy(n1); } } return s; }
  /** Alarga la mano derecha hacia un punto del mundo, con la palma hacia arriba. */
  #alarga(p, v, alto = 0) { p.aqui(a.copy(v)); const T = p.T; T.inclina = 0.30; p.p.z += (PIE + 0.07 - p.p.z) * 0.08; p.mano(-1, [a.x, a.y - 0.028 + alto, a.z - 0.055], [0, 0.05, 1], [0, 1, -0.05], 0.12); T.tuerce = lim(a.x * 0.7 + 0.12, -0.3, 0.35); }
  #toma(p, c) {
    const E = this.E; for (const L of E.lados) if (L.tiene?.c === c) E.agarre.suelta(L, true); if (c.colgado) c.colgado = false; p.lleva = { c, t: 0, p: c.cuerpo.p.clone(), q: c.cuerpo.q.clone(), modo: c.id.length && /buceo|mago/.test(c.id) ? 'manos' : c.id === 'paraguas' ? 'puño' : 'mano' }; c.quita(true); c.cara = false; c.atada = p; E.suena('coge', c.de, c.cuerpo.p); p.hecho = false; this.pasa('mira');
  }
  /** ¿Se le está dando algo? Cuenta si le roza la mano, si se deja en el tapete o si se le lanza. */
  #ofrecen(dt, p) {
    const E = this.E, palma = p.palma(-1, new V()); let quiere = null, listo = false;
    for (const c of E.cosas) {
      const B = c.cuerpo; if (B.estado === 'fuera' || c.veda || c.colgado || c.cara) continue; const v = this.#asa(c, new V());
      if (c.dueño) { if (c.rechazada && v.z > -0.46) c.rechazada = false; if (!c.dueño.tiene?.manda && !c.dueño.tiene) continue; if (v.z < -0.50 && Math.abs(v.x) < 0.42 && v.y > 0.72 && v.y < 1.6 && !c.rechazada) { quiere = { c, v }; const d = B.dista(palma); c.roce = d < 0.050 || v.z < -0.76 ? (c.roce ?? 0) + dt : 0; if (c.roce > 0.14) listo = true; break; } c.roce = 0; }
      else if (B.estado === 'libre' && v.z < -0.62 && v.z > -1.35 && Math.abs(v.x) < 0.5 && v.y > 0.86 && v.y < 1.65 && B.v.z < -0.35) { p.dice('uy'); quiere = { c, v }; listo = true; break; }
      else if (!c.rechazada && Math.abs(v.x) < 0.24 && v.z < -0.40 && v.z > -1.0 && v.y > M.y - 0.02 && v.y < 1.05 && B.v.length() < 0.25) { c.puesta = (c.puesta ?? 0) + dt; if (c.puesta > 0.45) { quiere ??= { c, v }; if (quiere.c === c && (B.dista(palma) < 0.055 || c.puesta > 1.5)) { listo = true; break; } } } else c.puesta = 0;
    }
    if (quiere) { a.copy(quiere.v); a.z = Math.min(a.z, -0.62); a.y = lim(a.y - quiere.c.bajo * 0.6, 0.80, 1.35); a.x = lim(a.x, -0.3, 0.3); this.#alarga(p, b.copy(a)); if (listo) { quiere.c.puesta = quiere.c.roce = 0; this.#toma(p, quiere.c); } } return quiere;
  }

  actualiza(dt) {
    const E = this.E; this.t += dt; const h = new Date(); U.uHora.value.set(((h.getHours() % 12) + h.getMinutes() / 60) / 6 * Math.PI, (h.getMinutes() + h.getSeconds() / 60) / 30 * Math.PI);
    { const T = this.tren; T.falta -= dt; if (T.falta < 0) { if (!T.va) { T.va = true; T.x = this.i % 2 ? -46 : 46; T.s = -Math.sign(T.x); E.suena('aviso'); T.espera = 2.5; } if ((T.espera -= dt) < 0) T.x += T.s * dt * 13; if (Math.abs(T.x) > 47) { T.va = false; T.falta = 45 + Math.random() * 30; T.x = 60; } } U.uTren.value = T.x; }
    for (let i = this.pasan.length - 1; i >= 0; i--) if (!this.#pasea(this.pasan[i], dt)) this.pasan.splice(i, 1);
    if (this.estado === 'espera') { if (this.t > this.pausa) this.#entra(); this.vision.actualiza(dt, false); return; } if (this.estado === 'fin') { this.vision.actualiza(dt, false); return; }
    const p = this.p, t = this.t; p.empieza(); p.fija = null; p.dato.base?.(p); let mira = a.copy(E.cabeza), rapido = 9; p.anda = Math.max(0, p.anda - dt * 4); p.p.z += (PIE - p.p.z) * (this.estado === 'llega' || this.estado === 'va' ? 0 : Math.min(1, dt * 3));
    const f = this['e_' + this.estado](p, t, dt); if (f) mira = f; if (p.fija) mira = b.set(...p.fija).applyMatrix4(p.M0); p.mirando.lerp(mira, 1 - Math.exp(-dt * 8)); p.actualiza(dt, rapido); this.#lleva(p, dt); this.vision.actualiza(dt, ['pide', 'devuelve', 'no'].includes(this.estado));
  }
  #anda(p, x, z, k, dt, x0, z0) { const X = p.p.x, Z = p.p.z; p.p.x = x0 + (x - x0) * k; p.p.z = z0 + (z - z0) * k; const v = Math.hypot(p.p.x - X, p.p.z - Z) / Math.max(dt, 1e-3); p.anda = lim(v / 0.8); this.pasosT = (this.pasosT ?? 0) + dt * p.anda; if (this.pasosT > 0.383) { this.pasosT = 0; this.pn = (this.pn ?? 0) + 1; this.E.suena('paso', p.p, this.pn); } return Math.atan2(p.p.x - X, p.p.z - Z); }
  e_llega(p, t, dt) { const T = 2.5, k = lim(t / T), u = k < 1 ? k * (2 - k) * 0.6 + k * 0.4 : 1, d = this.#anda(p, 0, PIE, u, dt, this.lado * 2.3, -2.7); p.giro = d * (1 - suave(t, T * 0.55, T)); if (t > T + 0.15 && !p.saluda) { p.saluda = true; p.dice('hola'); } if (t > T) { p.T.cabX = 0.18 * S(lim((t - T) / 0.7) * Math.PI); p.T.ceja = 0.7; p.T.sonrisa += 0.3; } if (t > T + 0.9) { p.saluda = false; p.giro = 0; this.pasa('pide'); } }
  e_pide(p, t, dt) {
    const E = this.E, bien = this.busca, s = this.#sostiene(); this.sinAcertar += dt; p.giro = 0; p.baila = 0; const of = this.#ofrecen(dt, p); if (this.estado !== 'pide') return null;
    if (s !== this.antes) { this.antes = s; this.con = 0; if (s === bien && s) { p.dice('mira'); this.sinAcertar = Math.min(this.sinAcertar, 20); } } this.con = (this.con ?? 0) + dt; const T = p.T;
    if (of) { T.ceja = of.c === bien ? 1.1 : 0.3; T.sonrisa = of.c === bien ? 1 : 0.1; T.abre = of.c === bien ? 0.3 : 0; return b.copy(of.v); }
    if (s === bien && s) { T.ceja = 1.1; T.sonrisa = 1; T.abre = 0.25 + 0.1 * S(t * 9); T.ancho = 0.035; T.inclina = 0.22; T.encoge = 0.04 * Math.abs(S(t * 8)); for (const l of [-1, 1]) p.mano(l, [l * 0.12, 1.06, 0.30], [0, 0.1, 1], [-l * 0.2, 1, 0], 0.10 + 0.25 * (0.5 + 0.5 * S(t * 11 + l))); if (this.con < 1.6 || E.t % 3 < 2) return b.copy(s.cuerpo.p); return null; }
    const g = t % CICLO; if (g < dt * 1.5 || (g > CICLO - 1.6 && g - dt <= CICLO - 1.6)) p.dice(p.nombre === 'friolero' && g < 1 ? 'frio' : p.nombre === 'pijama' && g < 1 ? 'sueño' : g < 1 ? 'eh' : 'pide'); p.dato.pide(p, g); p.giro = p.baila || 0;
    // la pista: primero mira hacia donde está lo suyo; más tarde, lo señala
    const pista = PISTA.map((x) => x * (p.nombre === 'ultima' ? 0.12 : 1)), c = this.sinAcertar % 8; if (this.sinAcertar > pista[0] && c < 2.6 && bien) { p.baila = 0; p.giro = 0; p.empieza(); p.dato.base?.(p); p.fija = null; T.ceja = 0; p.T.ceja = 0.7; b.copy(bien.cuerpo.p); if (this.sinAcertar > pista[1]) { p.aqui(n1.copy(b)); const h = new V(-0.12, 1.25, 0.1), d = n1.sub(h).normalize(), l = d.x < 0 ? -1 : 1; p.apunta(l, [l * 0.10 + d.x * 0.42, 1.20 + d.y * 0.30, 0.08 + d.z * 0.42], [d.x, d.y, Math.max(d.z, 0.1)]); p.T.tuerce = d.x * 0.35; } return b; }
    if (s && this.con < 2.2) { T.cabZ += 0.10; return b.copy(s.cuerpo.p); } return null;
  }
  e_mira(p, t, dt) {
    const c = p.lleva.c, T = p.T, id = c.id, bien = c === this.busca, lata = id === 'arroz' || id === 'canica', mal = /buceo|mago/.test(id), dura = lata ? 1.9 : mal ? 2.6 : id === 'paraguas' ? 1.5 : 1.35; p.giro = 0; T.cabX = 0.05;
    if (mal) { p.mano(-1, [-0.155, 1.06, 0.24], [0.35, 0.1, 0.75], [0.9, 0, -0.2], 0.3); p.mano(1, [0.155, 1.06, 0.24], [-0.35, 0.1, 0.75], [-0.9, 0, -0.2], 0.3); if (!bien) c.ponTapa(t > 0.6 && t < 2.2 ? 1.6 : 0); else if (t > 0.6) { this.#si(p); return null; } }
    else if (lata && t > 0.5) { p.mano(-1, [-0.215, 1.33 + 0.035 * S(t * 24), 0.19], [0.15, 0.95, 0.1], [0.75, 0, 0.65], 0.42); T.cabZ = 0.25; T.parp = 0.5; const g = Math.floor(t * 24 / Math.PI); if (g !== p.golpe && t < 1.6) { p.golpe = g; for (let i = 0; i < (id === 'arroz' ? 3 : 1); i++) this.E.suena(id === 'arroz' ? 'grano' : 'canica', c.cuerpo.p, 1.2); } }
    else if (id === 'paraguas') p.mano(-1, [-0.20, 1.06, 0.27], [0.75, 0, 0.6], [0.6, 0, -0.75], 0.68); else p.mano(-1, [-0.055, 1.12, 0.21], [0.25, 0.1, 0.9], [0, 1, 0], 0.16);
    T.ceja = bien ? 0.7 : 0.1; T.cejaA = bien ? 0 : 0.3 * S(t * 4); if (t > dura) { if (bien) this.#si(p); else { p.dice('no'); this.pasa('no'); } } return b.copy(c.cuerpo.p);
  }
  #si(p) { p.dice('si'); p.hecho = p.clac = false; this.vista = 0; p.lleva.modo = p.dato.en; Object.assign(p.lleva, { t: 0, p: p.lleva.c.cuerpo.p.clone(), q: p.lleva.c.cuerpo.q.clone() }); this.pasa(p.nombre === 'ultima' ? 'final' : 'usa'); }
  e_no(p, t) { const T = p.T; T.cabY = 0.38 * S(t * 9.5) * (1 - suave(t, 0.9, 1.3)); T.ceja = -0.8; T.cejaA = p.nombre === 'ultima' ? 0.6 : -0.45; T.sonrisa = -1; T.ancho = 0.022; if (p.lleva.modo === 'manos') { for (const l of [-1, 1]) p.mano(l, [l * 0.155, 1.06, 0.24], [-l * 0.35, 0.1, 0.75], [-l * 0.9, 0, -0.2], 0.3); } else p.mano(-1, [-0.08, 1.08, 0.24], [0.2, 0.05, 0.9], [0, 1, 0], 0.14); if (t > 1.3) { const c = p.lleva.c; c.atada = p; this.pasa('devuelve'); } }
  e_devuelve(p, t) {
    const c = p.lleva?.c, T = p.T, E = this.E; if (!c) { this.pasa('pide'); return null; } if (t > 0.45 && c.veda) { c.veda = false; c.cuerpo.estado = 'quieto'; }
    if (c.dueño) { c.atada = null; c.rechazada = true; p.lleva = null; p.dice('eh'); this.pasa(p.nombre === 'ultima' && c.id === 'paraguas' ? 'adios' : 'pide'); return null; }
    if (p.lleva.modo === 'manos') { T.inclina = 0.28; for (const l of [-1, 1]) p.mano(l, [l * 0.155, 0.99, 0.33], [-l * 0.35, 0.1, 0.75], [-l * 0.9, 0, -0.2], 0.3); } else if (c.id === 'paraguas') { T.inclina = 0.28; p.mano(-1, [-0.14, 1.06, 0.36], [0.75, 0, 0.6], [0.6, 0, -0.75], 0.68); } else this.#alarga(p, b.set(0.0, 0.965, -0.70)); T.ceja = 0.5; T.cejaA = 0.45; T.sonrisa = c.id === 'paraguas' ? 1 : -0.2;
    if (t > 7) { c.atada = null; p.lleva = null; c.rechazada = true; c.veda = false; if (c.id === 'paraguas') { c.vuelve(); this.pasa('adios'); } else { c.cuerpo.estado = 'libre'; c.cuerpo.v.set(0, 0, 0.35); c.cuerpo.mueve = 1; c.cuerpo.sueño = 0; this.pasa('pide'); } } return t % 2.4 < 1.2 ? b.copy(c.cuerpo.p) : null;
  }
  e_usa(p, t) { const c = p.lleva.c, T = p.T; if (!p.dato.usa(p, t, c, this.E)) { p.fija = null; this.pasa('adios'); } if (t > 2.4 && !p.rie) { p.rie = true; p.dice('risa'); } return p.nombre === 'pijama' || p.nombre === 'miope' ? null : t < 1.8 ? b.copy(c.cuerpo.p) : null; }
  #despide(p, t) { const T = p.T; T.sonrisa = 1; T.ancho = 0.036; T.abre = 0.2; T.ceja = 0.7; p.T.parp = Math.min(p.T.parp, 0.2); const l = 1; p.mano(l, [0.20 + 0.03 * S(t * 9), 1.42, 0.20], [0.12 * S(t * 9), 1, 0.05], [0, 0, 1], 0.03); if (p.lleva?.modo === 'mano') p.mano(-1, [-0.055, 1.10, 0.20], [0.35, 0.1, 0.9], [0, 1, 0], 0.22); else if (p.lleva?.modo === 'pecho') p.mano(-1, [0.05, 1.10, 0.20], [0.85, 0.2, -0.15], [-0.1, 0, -1], 0.22); else if (p.lleva && /manos|asa/.test(p.lleva.modo)) { const l = p.lleva, B = l.c.cuerpo; l.c.ponTapa(0); if (l.modo === 'manos') Object.assign(l, { modo: 'asa', t: 0, p: B.p.clone(), q: B.q.clone() }); p.mano(-1, [-0.17, 1.10, 0.17], [0.1, -0.75, 0.65], [0, -0.65, -0.75], 0.72); } }
  e_adios(p, t) { p.rie = false; if (t < 0.03) p.dice('adios'); this.#despide(p, t); if (t > 1.9) this.pasa('va'); return null; }
  e_va(p, t, dt) { const T = 3.0, k = lim(t / T), l = -this.lado, d = this.#anda(p, l * 2.6, -2.9, k * k * (3 - 2 * k) * 0.5 + k * k * 0.5, dt, 0, PIE); p.giro = d * suave(t, 0.1, 1.0); this.#despide(p, t); if (t > 1.2) p.mano(1, [0.24, 0.92, 0.05], [0.1, -1, 0.1], [-1, 0, 0], 0.3); if (t > T) { p.malla.visible = false; const c = p.lleva?.c; if (c) c.quita(false); this.hechos.push(p); this.p = null; this.vision.de(null); this.pausa = this.i === this.orden.length - 2 ? 3.2 : 1.6; this.pasa('espera'); } return t < 1.1 ? null : b.set(l * 4, 1.3, -4); }

  // ---- el final: el paraguas abierto sobre las dos ----
  e_final(p, t, dt) {
    const c = p.lleva.c, T = p.T, E = this.E, n = this.hechos.length, abre = 1.9, pasean = 6.5, cierra = pasean + Math.max(1, n) * 2.9 + 2.2; p.lleva.modo = 'cielo'; const alto = suave(t, 0.6, 1.7) * (1 - suave(t, cierra + 0.5, cierra + 1.5)); p.p.z = PIE + 0.10 * alto;
    p.p.z = PIE + 0.13 * alto; T.inclina = 0.10 + 0.10 * alto; p.aqui(a.set(0.05, 1.0 + 0.122 * alto, -0.80 + 0.17 * alto)); p.mano(-1, [a.x - 0.05, a.y, a.z - 0.02], [0.75, 0, 0.6], [0.6, 0, -0.75], 0.68); T.sonrisa = t < 1.5 ? 0.2 : 0.9; T.ceja = t < 1.5 ? 0.2 : 0.8; this.mirada = t > abre - 0.4 && t < cierra; T.abre = t > abre && t < abre + 2 ? 0.35 : 0.1; if (t > abre + 1.5) p.mano(1, [0.17, 1.30, 0.22], [0.1, 0.85, 0.5], [-0.2, 0.7, 0.6], 0.06);
    if (t > abre && t < cierra && !this.abrio) { this.abrio = true; c.despliega(true); p.dice('oh'); setTimeout(() => E.suena('acorde', [50, 57, 62, 66, 69, 74, 78], 0.16, 0.06), 350); } if (t > cierra && this.abrio) { this.abrio = false; c.despliega(false); }
    const sol = suave(t, abre + 0.3, abre + 4.5), v = suave(t, abre, abre + 1.4) * (1 - suave(t, cierra - 0.6, cierra + 0.2)); this.sol = Math.max(this.sol, sol); clima(this.sol, v * 0.7); c.uCielo.value = v; c.mundo(b.set(0, 0.22, 0), U.uCopa.value); p.u.uMoja.value = 1 - suave(t, abre + 1, abre + 5);
    if (t > pasean && (this.pasaron ?? 0) < n && (this.pasaT = (this.pasaT ?? 0) - dt) < 0) { const q = this.hechos[this.pasaron ?? 0]; this.pasaron = (this.pasaron ?? 0) + 1; this.pasaT = 2.9; this.pasan.length = Math.min(this.pasan.length, 1); this.pasan.push({ q, t: 0, l: this.pasaron % 2 ? -1 : 1 }); q.malla.visible = true; q.C = q.reposo(); }
    if (t > cierra + 1.7) { this.pasaron = 0; this.pasaT = 0; c.uCielo.value = 0; Object.assign(p.lleva, { modo: 'puño', t: 0, p: c.cuerpo.p.clone(), q: c.cuerpo.q.clone() }); this.pasa('devuelve'); return null; }
    if (t < 1.4) return b.copy(c.cuerpo.p); if (t < abre + 2.6) return b.set(0.02, 1.66, -0.66); if (this.pasan.length && t % 5 < 2) return b.copy(this.pasan.at(-1).q.p).setY(1.4); return null;
  }
  #pasea(P, dt) { const q = P.q; P.t += dt; const k = P.t / 5.2; if (k > 1) { q.malla.visible = false; q.lleva?.c.quita(false); return false; } q.empieza(); q.dato.base?.(q); q.fija = null; q.p.set(P.l * (-2.7 + 5.4 * k), 0, -2.35); q.anda = 1; q.giro = P.l * (1.57 - 1.2 * suave(k, 0.15, 0.4) * (1 - suave(k, 0.75, 0.95))); if (q.lleva && !P.ya) { P.ya = true; q.lleva.c.grupo.visible = q.lleva.modo !== 'boca'; q.lleva.t = 9; } this.#despide(q, P.t); q.T.abre = 0.3; if (k > 0.35 && !P.dice) { P.dice = true; q.dice(P.l > 0 ? 'adios' : 'risa'); } q.mirando.copy(this.E.cabeza); q.actualiza(dt); this.#lleva(q, dt); return true; }

  /** Lo que lleva alguien del otro lado va con su mano, su cara o su pie. */
  #lleva(p, dt) {
    const l = p.lleva; if (!l) return; const c = l.c, B = c.cuerpo, P = n1, G = q1; l.t += dt; G.setFromAxisAngle(UP, p.giro); let tam = 1; const H = p.H;
    if (l.modo === 'mano') { const n = new V(); p.palma(-1, P, n); if (n.y > 0.55) P.y += c.bajo + 0.004; else P.addScaledVector(n, 0.032); }
    else if (l.modo === 'manos') { p.palma(-1, P); P.add(p.palma(1, b)).multiplyScalar(0.5); P.y += 0.015; P.z += 0.01; }
    else if (l.modo === 'asa') { p.palma(-1, P); P.y -= 0.125; P.z += 0.028; }
    else if (l.modo === 'puño' || l.modo === 'cielo') { const n = new V(); p.palma(-1, P, n); P.addScaledVector(n, 0.006); const k = l.modo === 'cielo' ? suave(this.t, 0.5, 1.7) : 0; G.setFromEuler(e1.set(-0.05 * k, 0, l.modo === 'cielo' ? 0 : 0.12)); P.add(b.set(0, 0.13 + 0.14 * k, 0).applyQuaternion(G)); }
    else if (l.modo === 'boca') { p.boca(P); tam = 1 - 0.35 * lim(l.t / 0.8); if (l.t > 0.55) P.z -= (l.t - 0.55) * 0.05; }
    else if (l.modo === 'cara') { P.set(0, 0.1425, 0.123).applyMatrix4(H[2]); G.setFromRotationMatrix(m1.extractRotation(H[2])).multiply(q2.setFromAxisAngle(UP, Math.PI)); tam = 1.24; }
    else if (l.modo === 'pie') { P.set(0, -0.352, 0.052).applyMatrix4(H[10]); G.setFromRotationMatrix(m1.extractRotation(H[10])); tam = 1.30; }
    else if (l.modo === 'pecho') { P.set(0, 0.185, 0.178).applyMatrix4(H[1]); G.setFromRotationMatrix(m1.extractRotation(H[1])); }
    const k = suave(l.t, 0, l.modo === 'boca' ? 0.75 : 0.35); a.copy(B.p); B.p.lerpVectors(l.p, P, k); B.q.slerpQuaternions(l.q, G, k); c.tam = 1 + (tam - 1) * k; if (l.modo === 'boca' && !p.u.uDientes.value) c.grupo.visible = true; if (k >= 1) { l.p.copy(P); l.q.copy(G); } B.v.subVectors(B.p, a).divideScalar(Math.max(dt, 0.005)).clampLength(0, 3);
  }
}
