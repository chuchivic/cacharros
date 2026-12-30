// Las reglas: plantar siguiendo el trazo, sacar ramas, empujar, saber dónde se ha parado la ola y levantarla. No sabe nada de la pantalla.
import { Mundo, Caja, PASO } from './fisica.js';
import { MESAS } from './mesas.js';
const { min, max, abs, hypot, sin, cos, atan2, PI, sqrt } = Math, vuelta = a => a - 2 * PI * Math.round(a / (2 * PI)), lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const FICHA = { ancho: 2.4, alto: 4.8, grueso: .6 }, SEP = 2.1, CRECE = 1.5, RAMA = 2.75, G = 400; // G: como si cada ficha midiera un palmo; así pesan más y da tiempo a verlas
// Todo se planta en una cuadrícula fina: así un dibujo cabe en un enlace y al abrirlo cae exactamente igual
const VUELTA = .0225, R = v => Math.round(v * 20) / 20, ALFA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', dos = v => ALFA[v >> 6] + ALFA[v & 63], lado = (f, k, d) => { const giro = f.giro + k * VUELTA; return { x: R(f.x + sin(giro) * d), z: R(f.z + cos(giro) * d), giro }; };
const TUERCE = .7, AIRE = .14, MIN = 1.25;

export class Juego {
  constructor() { this.sucesos = []; this.carga(0); }
  carga(n) {
    const M = this.M = MESAS[n]; this.n = n; this.fase = 'pon'; this.t = 0; this.fichas = []; this.trazos = []; this.pincel = null; this.puntas = []; this.quedan = M.fichas; this.resto = 0;
    this.cosas = M.cosas.map(c => ({ y: 0, giro: 0, ...c })); this.fijas = []; const f = M.fila; let a = null;
    for (let i = 0; i < f.n; i++) a = this.nueva({ x: f.x + sin(f.giro) * i * SEP, z: f.z + cos(f.giro) * i * SEP, giro: f.giro, ant: a, propia: false });
    let fin = null; if (M.crece) { const c = M.crece; let k = 1, d = 0; for (let i = 0; i < c.n; i++) { if (i) d += k * (FICHA.alto * .5 + FICHA.grueso * (1 + CRECE) / 2); k *= CRECE; fin = this.nueva({ x: c.x + sin(c.giro) * d, z: c.z + cos(c.giro) * d, giro: c.giro, k, ant: fin, propia: false }); } }
    this.grande = fin; this.campanas = M.campanas.map((c, i) => { const k = c.k || 1, z = c.tras ? fin.z - fin.k * FICHA.alto * c.tras - 1.5 * k : c.z; return { i, k, x: c.x, z, y: this.altura(c.x, z), sonada: false }; });
    this.monta();
  }
  // El mundo se monta de nuevo cada vez que se levantan las fichas: el mismo trazo cae siempre igual
  monta() {
    const M = this.M, m = this.m = new Mundo({ g: G }), [x0, x1, z0, z1] = M.mesa, fija = o => { const c = m.pon(new Caja({ densidad: 0, roce: .7, bota: .2, ...o })); return c; };
    m.alDespertar = (c, por) => { if (c.dato && !c.dato.por && por?.dato) c.dato.por = por.dato; }; fija({ ancho: x1 - x0, alto: 8, grueso: z1 - z0, x: (x0 + x1) / 2, y: -8, z: (z0 + z1) / 2 }); fija({ ancho: 4000, alto: 20, grueso: 4000, y: -95 });
    for (const c of this.cosas) if (c.q == 'libro') fija({ ancho: c.ancho, alto: c.alto, grueso: c.fondo, x: c.x, y: c.y, z: c.z, giro: c.giro }); else for (const g of [0, 1, 2, 3].map(i => i * PI / 4)) fija({ ancho: c.r * 1.848, alto: c.alto, grueso: c.r * .765, /* cuatro tablas en estrella hacen un octógono */ x: c.x, y: c.y, z: c.z, giro: g });
    for (const c of this.campanas) { c.sonada = false; c.caja = fija({ ancho: 3 * c.k, alto: 3.6 * c.k, grueso: 3 * c.k, x: c.x, y: c.y, z: c.z, dato: { campana: c } }); } for (const f of this.fichas) this.caja(f); this.tCae = 0; this.tFin = 0; this.desfase = 0; this.tSuena = 0; this.nCae = 0; this.frente = null; this.lista = []; }
  caja(f) { f.c = this.m.pon(new Caja({ ancho: FICHA.ancho * f.k * f.w, alto: FICHA.alto * f.k, grueso: FICHA.grueso * f.k, x: f.x, y: f.y, z: f.z, giro: f.giro, roce: .35, bota: .75, dato: f })); f.cae = 0; f.por = null; f.toco = false; f.pose = null; }
  nueva({ x, z, giro, k = 1, w = 1, ant = null, propia = true }) { const f = { x, y: this.altura(x, z), z, giro, k, w, ant, sig: [], propia, orden: ant ? ant.orden + 1 : 0, nace: this.t, cae: 0, por: null, toco: false, pose: null }; ant?.sig.push(f); this.fichas.push(f); if (this.m && this.fase == 'pon') this.caja(f); return f; }

  // ---------- dónde cabe una ficha ----------
  altura(x, z) { let h = 0; for (const c of this.cosas) if (c.q == 'libro' && dentro(c, x, z, 0)) h = max(h, c.y + c.alto); return h; }
  cabe(x, z, giro, { w = 1, salvo = null, zona = true } = {}) {
    const [x0, x1, z0, z1] = this.M.zona, m = zona ? 0 : 3; if (x < x0 - m || x > x1 + m || z < z0 - m || z > z1 + m) return 'fuera'; const f = { x, z, giro, hx: FICHA.ancho * w / 2, hz: FICHA.grueso / 2 }, y = this.altura(x, z);
    for (const i of [-1, 0, 1]) for (const j of [-1, 1]) if (this.altura(...punto(f, i * (f.hx + .05), j * (f.hz + .05))) != y) return 'borde';
    const alto = r => { for (let e = .6; e < 4; e += .4) if (this.altura(x + sin(r) * e, z + cos(r) * e) > y + 2) return true; return false; }; for (let r = 0; r < PI; r += PI / 6) if (alto(r) && alto(r + PI)) return 'borde'; // en la rendija entre dos libros no se planta: se salta
    for (const c of this.cosas) if (c.q == 'libro' ? c.y + c.alto > y + .01 && pisa(f, { x: c.x, z: c.z, giro: c.giro, hx: c.ancho / 2, hz: c.fondo / 2 }, AIRE) : hypot(x - c.x, z - c.z) < c.r + 1.3) return 'cosa';
    for (const c of this.campanas) if (pisa(f, { x: c.x, z: c.z, giro: 0, hx: 1.5 * c.k, hz: 1.5 * c.k }, .3)) return 'campana';
    for (const o of this.fichas) if (o != salvo && abs(o.x - x) + abs(o.z - z) < 4 + 4 * o.k + 3 * w && pisa(f, { x: o.x, z: o.z, giro: o.giro, hx: FICHA.ancho * o.k * o.w / 2, hz: FICHA.grueso * o.k / 2 }, AIRE)) return 'ficha'; return '';
  }

  // ---------- el trazo ----------
  /** Empieza a dibujar en (x, z). desde: la ficha de la que sale, o nada */
  empieza(x, z, desde = null) { if (this.fase != 'pon') return false; this.pincel = { desde, x: desde?.x ?? x, z: desde?.z ?? z, giro: desde ? desde.giro : null, px: x, pz: z, bolsa: 3, trazo: { fichas: [], rama: null } }; return true; }
  /** Lleva el dedo a (x, z) y planta lo que quepa por el camino. Devuelve cuántas ha puesto */
  sigue(x, z) {
    const p = this.pincel; if (!p) return 0; p.bolsa = min(60, p.bolsa + hypot(x - p.px, z - p.pz) * 1.35); p.px = x; p.pz = z; let n = 0;
    for (let vez = 0; vez < 80; vez++) {
      const dx = x - p.x, dz = z - p.z, D = hypot(dx, dz); if (!this.quedan) { if (D > SEP && !p.seco) { p.seco = true; this.sucesos.push({ q: 'seco' }); } break; } let rumbo = Math.round(atan2(dx, dz) / VUELTA) * VUELTA;
      if (p.giro == null) { if (D < 1.3) break; p.x = R(p.x); p.z = R(p.z); const q = this.cabe(p.x, p.z, rumbo); p.giro = rumbo; if (q) { p.x = x; p.z = z; p.giro = null; break; } this.planta(p, p.x, p.z, rumbo); n++; continue; } // la primera de una fila suelta
      if (D < SEP * .98 || p.bolsa < SEP) break; const giro = vuelta(rumbo - p.giro);
      if (p.desde?.sig.length && !p.trazo.fichas.length) { if (D < 3.4 || abs(giro) < .3 || abs(giro) > 2.4) break; if (!this.rama(p, giro > 0 ? 1 : -1)) { this.sucesos.push({ q: 'nocabe' }); this.pincel = null; break; } n++; continue; }
      if (abs(giro) > TUERCE + .5 && D < SEP * 2 / TUERCE + .3) break; /* tan cerca y tan de lado daría vueltas alrededor del dedo: espera a que se aleje */ let a = p.giro + lim(giro, -TUERCE, TUERCE); const k = () => Math.round((a - p.giro) / VUELTA), prueba = d => { const q = lado(p, k(), d); return this.cabe(q.x, q.z, q.giro); }; let d = SEP, q = prueba(d);
      if (q) { for (d = SEP - .1; d > MIN && prueba(d); d -= .1); if (d <= MIN) { d = 0; const alto = this.altura(x, z), salta = () => { for (let e = SEP; e <= D; e += .1) for (const g of [.25, .5, TUERCE]) { a = p.giro + lim(giro, -g, g); const r = prueba(e); if (r == 'campana') return 0; if (!r && this.altura(p.x + sin(a) * e, p.z + cos(a) * e) == alto) return e; } return 0; };
        if (q != 'campana' && (d = salta())) { this.arrima(p); d = salta() || d; } } } // al llegar a un borde, una ficha justo en él; y si el dedo sigue, otra al otro lado
      if (!d) break; d = Math.round(d * 100) / 100; p.bolsa -= d; const v = k(), l = lado(p, v, d), f = this.planta(p, l.x, l.z, l.giro); f.paso = [v, d]; n++;
    } return n;
  }
  // Antes de saltar un borde, la última se acerca a él todo lo que puede
  arrima(p) { const f = p.trazo.fichas.at(-1), a = f?.ant; if (!f || !a || f.sig.length || p.arrimada == f) return; p.arrimada = f; if (!f.paso) return; const [k, d0] = f.paso; let d = d0; const va = e => lado(a, k, e); while (d < 3 && d < d0 + 1.1) { const e = Math.round((d + .1) * 100) / 100, q = va(e); if (this.cabe(q.x, q.z, q.giro, { salvo: f })) break; d = e; } if (d == d0) return; f.paso = [k, d]; Object.assign(f, va(d)); this.m.quita(f.c); this.caja(f); p.x = f.x; p.z = f.z; }
  planta(p, x, z, giro) { const ant = p.trazo.fichas.at(-1) || p.desde, f = this.nueva({ x, z, giro, ant }); p.trazo.fichas.push(f); p.x = x; p.z = z; p.giro = giro; this.quedan--; this.sucesos.push({ q: 'pon', f }); return f; }
  // La ficha de la que sale la rama se cambia por una ancha, que empuja a la vez a la que seguía y a la nueva
  rama(p, mano) {
    const o = p.desde; if (o.k != 1 || !o.propia && !o.sig.length) return false; const antes = o.w; if (antes == 1 && this.cabe(o.x, o.z, o.giro, { w: RAMA, salvo: o, zona: false })) return false;
    for (const ab of [2.75, 3]) for (let d = SEP; d < SEP + 1; d += .15) for (const g of [.2, 0, .4]) { const a = Math.round((o.giro + mano * g) / VUELTA) * VUELTA, x = R(o.x + sin(o.giro) * d + sin(o.giro + mano * PI / 2) * ab), z = R(o.z + cos(o.giro) * d + cos(o.giro + mano * PI / 2) * ab); if (this.cabe(x, z, a) || this.altura(x, z) != o.y) continue;
      if (antes == 1) { this.ancha(o, RAMA); p.trazo.rama = o; } this.planta(p, x, z, a); return true; } return false; }
  ancha(f, w) { f.w = w; this.m.quita(f.c); this.caja(f); }
  acaba() { const p = this.pincel; this.pincel = null; if (p?.trazo.fichas.length) this.trazos.push(p.trazo); return p?.trazo.fichas.length || 0; }
  /** Quita el último trazo */
  deshace() { if (this.fase != 'pon') return 0; this.acaba(); const t = this.trazos.pop(); if (!t) return 0; for (const f of t.fichas) { this.m.quita(f.c); this.fichas.splice(this.fichas.indexOf(f), 1); if (f.ant) f.ant.sig = f.ant.sig.filter(s => s != f); } if (t.rama) this.ancha(t.rama, 1); this.quedan += t.fichas.length; this.puntas = this.puntas.filter(f => this.fichas.includes(f)); return t.fichas.length; }
  // ---------- el dibujo, en texto ----------
  // Mesa y trazos. «~» o «*» (con ficha ancha): de cuál sale y la primera entera; después, una letra por ficha, lo que gira, y con «.» delante si además no guarda la distancia normal
  texto() { let s = this.M.id; for (const t of this.trazos) { s += (t.rama ? '*' : '~') + dos(t.fichas[0].ant ? this.fichas.indexOf(t.fichas[0].ant) + 1 : 0); for (const f of t.fichas) { const p = f.paso; if (p) s += (p[1] == SEP ? '' : '.' + dos(Math.round(p[1] * 100))) + ALFA[p[0] + 32]; else s += '!' + dos(Math.round(f.x * 20) + 2048) + dos(Math.round(f.z * 20) + 2048) + dos(Math.round(f.giro / VUELTA) + 2048); } } return s; }
  /** Monta un dibujo escrito por texto(). Si algo no cuadra, no toca nada y devuelve false */
  lee(s) {
    const n = MESAS.findIndex(m => m.id == s[0]); if (n < 0 || s.length > 9000) return false; const antes = this.n; let i = 1; const una = () => { const v = i < s.length ? ALFA.indexOf(s[i++]) : -1; if (v < 0) throw 0; return v; }, par = () => una() * 64 + una();
    try { this.carga(n); let t = null, ant = null; while (i < s.length) { const c = s[i]; if (c == '~' || c == '*') { i++; const q = par(); ant = q ? this.fichas[q - 1] : null; if (q && !ant || c == '*' && (!ant || ant.k != 1 || ant.w != 1)) throw 0; this.trazos.push(t = { fichas: [], rama: c == '*' ? ant : null }); if (t.rama) this.ancha(ant, RAMA); continue; }
        if (!t || !this.quedan) throw 0; let q, paso = null; if (c == '!') { i++; q = { x: (par() - 2048) / 20, z: (par() - 2048) / 20, giro: (par() - 2048) * VUELTA }; } else { let d = SEP; if (c == '.') { i++; d = par() / 100; } if (!ant) throw 0; paso = [una() - 32, d]; q = lado(ant, ...paso); }
        if (this.cabe(q.x, q.z, q.giro)) throw 0; ant = this.nueva({ ...q, ant }); if (paso) ant.paso = paso; t.fichas.push(ant); this.quedan--; } if (!t || this.trazos.some(t => !t.fichas.length)) throw 0; return true; } catch { this.carga(antes); return false; } }
  get usadas() { return this.M.fichas - this.quedan; }
  vacia() { while (this.deshace()); this.puntas = []; }

  // ---------- la ola ----------
  get primera() { return this.fichas[0]; }
  empuja(f = this.primera) {
    if (this.fase != 'pon' && !(this.M.libre && this.fase == 'corre' && !f.cae)) return false; this.acaba(); const s = !f.sig.length && f.ant ? -1 : 1; if (this.fase == 'pon') { this.monta(); this.resto = 0; this.fase = 'corre'; this.t0 = this.t; this.tCae = this.t; this.puntas = []; }
    f.por = null; this.m.empuja(f.c, Math.fround(sin(f.giro)) * s, Math.fround(cos(f.giro)) * s, 16 * sqrt(f.k)); this.sucesos.push({ q: 'empuja', f }); return true; }
  /** Adelanta dt segundos de mundo */
  paso(dt) {
    this.t += dt; if (this.fase == 'levanta') return this.sube(dt); if (this.fase == 'pon') return; this.resto += dt; const m = this.m;
    while (this.resto >= PASO) { this.resto -= PASO; m.paso(); for (const c of m.despiertas) { const f = c.dato; if (!f.cae && (c.derecha < .82 || c.y < f.y)) { f.cae = ++this.nCae; this.tCae = this.t; this.lista.push(f); this.sucesos.push({ q: 'cae', f }); if (!this.frente || f.k >= this.frente.k) this.frente = f; } }
      for (const g of m.golpes) { const A = g.a.dato, B = g.b.dato, C = A?.campana || B?.campana, f = A?.campana ? B : A || B; if (C) { f.toco = true; if (!C.sonada && g.v > 2) { C.sonada = true; if (this.tSuena) this.desfase = m.t - this.tSuena; else this.antes = C; this.tSuena = m.t; this.sucesos.push({ q: 'campana', c: C, f }); if (this.campanas.every(c => c.sonada)) this.tFin = this.t; } } else if (f) this.sucesos.push({ q: 'golpe', k: A?.k && B?.k ? min(A.k, B.k) : f.k, v: g.v, suelo: !(A && B), x: g.x, y: g.y, z: g.z, f }); } m.golpes.length = 0; }
    if (this.fase != 'corre') return; if (this.tFin) { if (this.t - this.tFin > 1.3 * sqrt(sqrt(this.frente.k))) { if (this.M.juntas && this.desfase > this.M.juntas) { this.puntas = []; this.fase = 'parada'; this.sucesos.push({ q: 'parada', desfase: this.desfase }); } else { this.fase = 'fin'; this.sucesos.push({ q: 'fin', sobran: this.quedan, caidas: this.nCae }); } } return; }
    // parada: nada nuevo ha caído y nada de pie se tambalea
    const espera = .55 * sqrt(this.frente?.k || 1); if (this.t - this.tCae < espera || m.despiertas.some(c => !c.dato.cae && c.derecha < .9995)) return;
    this.puntas = this.lista.filter(f => !f.toco && !this.lista.some(o => o.por == f) && !f.sig.some(o => o.cae)).slice(-3); if (!this.puntas.length && this.lista.length) this.puntas = [this.lista.at(-1)];
    if (this.M.libre) { this.puntas = []; this.fase = 'fin'; this.sucesos.push({ q: 'fin', caidas: this.nCae }); } else { this.fase = 'parada'; this.sucesos.push({ q: 'parada', caidas: this.nCae }); }
  }
  /** Las caídas se levantan solas, de la última a la primera */
  levanta() { if (this.fase != 'parada' && this.fase != 'fin' && this.fase != 'corre') return; if (this.fase == 'fin' || this.fase == 'corre') this.puntas = []; this.fase = 'levanta'; this.uL = 0; const n = max(1, this.nCae); this.dura = .55 + min(.8, n * .02); for (const f of this.fichas) { const c = f.c; f.pose = { x: c.x, y: c.y, z: c.z, qx: c.qx, qy: c.qy, qz: c.qz, qw: c.qw, x0: c.x, y0: c.y, z0: c.z, a: c.qx, b: c.qy, c: c.qz, d: c.qw, espera: f.cae ? (n - f.cae) / n * (this.dura - .5) : 0 }; } this.sucesos.push({ q: 'levanta' }); }
  sube(dt) {
    this.uL += dt; if (this.uL >= this.dura) { this.fase = 'pon'; this.monta(); this.sucesos.push({ q: 'depie' }); return; }
    for (const f of this.fichas) { const p = f.pose, t = lim((this.uL - p.espera) / .5, 0, 1), u = t * t * (3 - 2 * t), y = sin(f.giro / 2), w = cos(f.giro / 2), s = p.b * y + p.d * w < 0 ? -1 : 1, X = p.a * (1 - u), Y = p.b * (1 - u) + y * s * u, Z = p.c * (1 - u), W = p.d * (1 - u) + w * s * u, l = 1 / hypot(X, Y, Z, W); p.x = p.x0 + (f.x - p.x0) * u; p.z = p.z0 + (f.z - p.z0) * u; p.y = p.y0 + (f.y + FICHA.alto * f.k / 2 - p.y0) * u; p.qx = X * l; p.qy = Y * l; p.qz = Z * l; p.qw = W * l; }
  }
}
// ---------- rectángulos en planta ----------
const dentro = (c, x, z, m) => { const s = sin(c.giro), k = cos(c.giro), X = x - c.x, Z = z - c.z; return abs(X * k - Z * s) <= c.ancho / 2 + m && abs(X * s + Z * k) <= c.fondo / 2 + m; };
const punto = (f, u, v) => { const s = sin(f.giro), k = cos(f.giro); return [f.x + u * k + v * s, f.z - u * s + v * k]; };
function pisa(a, b, aire) { const X = b.x - a.x, Z = b.z - a.z; for (const [o, g] of [[a, a.giro], [a, a.giro + PI / 2], [b, b.giro], [b, b.giro + PI / 2]]) { const x = cos(g), z = -sin(g), r = c => abs(cos(c.giro) * x - sin(c.giro) * z) * c.hx + abs(sin(c.giro) * x + cos(c.giro) * z) * c.hz; if (abs(X * x + Z * z) > r(a) + r(b) + aire) return false; } return true; }
