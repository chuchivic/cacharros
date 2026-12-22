// La vida del barrio. Paso fijo de 0,1 minutos; sin gráficos ni reloj del sistema.
import { azar } from './azar.js';
import { crearCiudad, S, PI, XO, RW } from './ciudad.js';
import { crearGente } from './gente.js';
import { Trafico } from './trafico.js';
import { crearGatos, pasoGatos } from './gatos.js';

export const DT = 0.1, DIA = 1440;
const HM = h => Math.round(h * 60);
const LIBRE = new Set(['tele', 'leer', 'limpiar', 'cocinar', 'plantas', 'deberes', 'siesta', 'paseo', 'juego', 'correr', 'gatos', 'biblio', 'visita', 'cafe', 'aperitivo', 'bar', 'comer', 'comida', 'compra', 'recado', 'amigo', 'perro', 'parque', 'colada', 'casa']);
export const FUERA = new Set(['terraza', 'banco', 'juego', 'pie', 'baile', 'silla', 'verja', 'parada', 'musico']);

export class Barrio {
  constructor(semilla = '1563', total = 300) {
    this.C = crearCiudad(semilla); this.semilla = String(semilla);
    Object.assign(this, crearGente(this.C, total));
    this.r = azar('vida·' + semilla);
    this.t = 3 * DIA + 4 * 60; this.n = 0;       // jueves, cuatro de la madrugada
    this.luz = true; this.lluvia = 0; this.nevando = 0; this.nieve = 0; this.mojado = 0; this.nubes = 0;
    this.sucesos = []; this.munecos = []; this.musica = 0;
    this.stats = { viajes: {}, porModo: { pie: 0, tranvia: 0, coche: 0, bici: 0 }, conocidos: 0, tardes: 0, obligaciones: 0, citas: 0, plantones: 0, sinRuta: 0, errores: [] };
    this.T = new Trafico(this);
    this.crearVehiculos();
    for (const p of this.gente) {
      const s = this.C.sitios[p.cama];
      Object.assign(p, { x: s.x, z: s.z, f: s.f, b: s.b, u: s.u, n: -1, rot: s.rot, pose: 'tumbado', est: 'quieto', sitio: s, act: null, viaje: null, agenda: [], diaMax: 1, diario: [], hambre: 0.4, ganas: 0.5, animo: 0.65, sueno: 0, comio: {}, lider: -1, sigue: [], rastro: [], cruzando: -1, soltar: [], paraguas: false, evL: -1, ultCharla: -999, ultPerro: this.t - 200, conHasta: 0, con: -1, trasnocho: -1, mojado: 0, v: 0, dormido: true, dur: [] });
      s.quien = p.id; p.n = this.puertaDe(this.C.unidades[p.casa]).nodo;
      if (p.cuida === undefined) p.cuida = false;
    }
    this.repartirCuidados();
    for (const p of this.gente) { this.asegura(p, 2); this.asegura(p, 3); this.aDormir(p, true); }
    crearGatos(this);
  }
  get dia() { return Math.floor(this.t / DIA); }
  get hora() { return (this.t % DIA) / 60; }
  get diaSemana() { return this.dia % 7; }

  // ── Vehículos ─────────────────────────────────────────────
  crearVehiculos() {
    const C = this.C, r = this.r, T = this.T; this.coches = []; this.bicis = []; this.tranvias = [];
    const pone = (v, x, z) => { let m = null, d = 1e9; for (const q of C.plazasCoche) if (q.coche < 0) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; m = q; } } if (!m) return false; this.aparca(v, m); return true; };
    const TINTES = [[.72, .2, .16], [.86, .83, .76], [.22, .32, .4], [.33, .42, .33], [.8, .62, .3], [.45, .47, .48], [.16, .17, .19], [.6, .68, .7], [.62, .34, .24]];
    for (const h of this.hogares) if (h.quiereCoche) { const b = C.edificios[C.unidades[h.unidad].b], v = T.alta({ tipo: 'coche', largo: r.de([1.45, 1.55, 1.7]), vmax: r.en(3.8, 4.4), ac: 3, tinte: r.de(TINTES), hogar: h.id }); if (pone(v, b.cx, b.cz)) { h.coche = v.id; this.coches.push(v); } else T.veh.pop(); }
    for (const p of this.gente) if (p.post?.furgo) { const b = C.edificios[C.unidades[p.puesto].b], v = T.alta({ tipo: 'furgo', largo: 1.85, vmax: 3.7, ac: 2.5, tinte: r.de([[.9, .87, .8], [.55, .3, .22], [.3, .42, .46], [.85, .7, .4]]), dueno: p.id }); pone(v, b.cx, b.cz); p.furgo = v.id; this.coches.push(v); }
    for (const p of this.gente) if (p.bici) { const b = C.edificios[C.unidades[p.casa].b]; if (!b.acera || b.acera.e.peatonal) { p.bici = -1; continue; } const v = T.alta({ tipo: 'bici', largo: 0.85, vmax: r.en(3, 3.5), ac: 3, tinte: p.gorro, dueno: p.id }); this.bicis.push(v); p.bici = v.id; this.dejaBici(v, b); } else p.bici = -1;
    // Tranvías: dos por sentido, cada uno duerme en su parada
    for (let k = 0; k < 4; k++) {
      const d = k & 1, bu = C.tranvia.bucles[d], ruta = []; bu.forEach((c, i) => { const s = bu[(i + 1) % bu.length]; ruta.push(c, c.sale.find(e => e.a === s)); });
      const casa = C.tranvia.paradas[(k < 2 ? 0 : 3) + (d ? 1 : 0)], l = casa.lados[d], v = T.alta({ tipo: 'tranvia', largo: 5.4, vmax: 4.4, ac: 2, d, ruta, ciclo: true, estado: 'marcha', metido: true, casa: casa.id, tinte: k, viajeros: [], conductor: -1, dormido: true, parada: casa.id, dwell: 0, servida: casa.id, num: k + 1 });
      v.k = ruta.indexOf(l.carril); v.s = l.s; l.carril.veh.push(v); T.coloca(v); this.tranvias.push(v);
      let ac = 0; v.acum = ruta.map(g => { const q = ac; ac += g.L; return q; }); v.vuelta = ac; v.pos = C.tranvia.paradas.map(p => v.acum[ruta.indexOf(p.lados[d].carril)] + p.lados[d].s);
    }
  }
  aparca(v, q) { if (v.plaza) v.plaza.coche = -1; v.plaza = q; q.coche = v.id; v.estado = 'aparcado'; v.x = q.x; v.z = q.z; const c = this.carrilAparca(q); v.rot = Math.atan2(c.dx, c.dz); }
  carrilAparca(q) { return q.carril ??= this.C.carriles.find(c => c.e === q.e && c.aparca); }
  sEn(c, x, z) { return c.dx ? (x - c.x) * c.dx : (z - c.z) * c.dz; }
  dejaBici(v, b) { const l = b.lado === 'S' ? 1 : -1; b.nb = (b.nb || 0) + 1; v.b = b.id; v.estado = 'aparcado'; v.x = b.portal.x + 0.75 + (b.nb % 4) * 0.28; v.z = b.portal.z + l * 0.16; v.rot = PI / 2; v.llevada = -1; }

  // ── Quién lleva y recoge a los pequeños ───────────────────
  repartirCuidados() {
    const G = this.gente;
    for (const h of this.hogares) {
      const peq = h.gente.filter(i => G[i].edad < 10); if (!peq.length) continue;
      const libre = (p, a, b) => !p.turnos.some(q => q.i < b && q.f > a && q.dias.includes(1)) || p.oficio === 'teletrabajo';
      const ad = h.gente.map(i => G[i]).filter(p => p.edad >= 18), pun = (p, a, b) => (libre(p, a, b) ? 10 : 0) + (p.cuida ? 3 : 0) + (p.mayor ? 1 : 0);
      const l = ad.slice().sort((a, b) => pun(b, 8.4, 9.1) - pun(a, 8.4, 9.1))[0], q = ad.slice().sort((a, b) => pun(b, 13.7, 14.7) - pun(a, 13.7, 14.7))[0];
      if (l && libre(l, 8.4, 9.1)) { l.lleva = peq; peq.forEach(i => G[i].loLleva = l.id); }
      if (q && libre(q, 13.7, 14.6)) { q.recoge = peq; peq.forEach(i => G[i].loRecoge = q.id); }
    }
  }

  // ── Agenda ────────────────────────────────────────────────
  asegura(p, d) {
    while (p.diaMax < d) {
      const q = ++p.diaMax;
      const ds = q % 7, b = q * DIA, A = p.agenda;
      for (const h of p.turnos) if (h.dias.includes(ds)) A.push({ tipo: 'trabajo', ini: b + HM(h.i), fin: b + HM(h.f), u: p.oficio === 'teletrabajo' || p.oficio === 'estudios' ? p.casa : p.puesto });
      if (p.nino && ds < 5) A.push({ tipo: 'cole', ini: b + HM(9), fin: b + HM(14) });
      if (p.lleva && ds < 5) A.push({ tipo: 'llevar', ini: b + HM(8.62), fin: b + HM(9.05), con: p.lleva });
      if (p.recoge && ds < 5) A.push({ tipo: 'recoger', ini: b + HM(13.95), fin: b + HM(14.6), con: p.recoge });
      if (ds === 6 && (p.fraile || (p.edad > 55 && p.id % 3 === 0) || p.id % 17 === 0)) A.push({ tipo: 'misa', ini: b + HM(12), fin: b + HM(12.8) });
      else if (p.fraile || (p.mayor && p.id % 7 === 0)) A.push({ tipo: 'misa', ini: b + HM(19), fin: b + HM(19.6) });
      A.sort((x, y) => x.ini - y.ini);
      // hora de irse a la cama del día q
      const ult = A.filter(x => x.fin > b).reduce((m, x) => Math.max(m, x.fin), 0);
      let cam = p.nino ? b + HM(21 + p.edad * 0.1) : b + HM((p.mayor ? 22.6 : 23.4) - p.madruga * 0.6 + (ds === 4 || ds === 5 ? 0.9 : 0)) + this.r.en(-12, 18); (p.camas ??= {})[q] = Math.max(cam, ult + 35); delete p.camas[q - 3];
    }
  }
  proximo(p) { for (const a of p.agenda) if (!a.hecho && a.fin > this.t + 6) return a; return null; }
  cama_h(p) { return p.camas[Math.floor((this.t - 300) / DIA)] ?? this.t + 600; }
  limpia(p) { p.agenda = p.agenda.filter(a => !a.hecho && a.fin > this.t + 6 || a.fin > this.t - 60 && !a.hecho && (a.hecho = true, false)); }
  centro(p) { return p.b >= 0 ? this.C.edificios[p.b].portal : p; }
  dist(p, o) { const a = this.centro(p); return Math.abs(a.x - o.x) + Math.abs(a.z - o.z); }
  estima(p, o) { const d = this.dist(p, o); return d < 1 && p.b >= 0 ? 1 : d * 1.12 / (p.vel * (this.nieve > 0.25 ? 0.72 : 1)) + 3 + d * 0.09; }
  estimaDe(p, a, b) { const d = Math.abs(a.x - b.x) + Math.abs(a.z - b.z); return d * 1.12 / (p.vel * (this.nieve > 0.25 ? 0.72 : 1)) + 3 + d * 0.09; }
  lugarDe(a, p) {
    const C = this.C;
    if (a.tipo === 'trabajo') { if (p.post?.tranvia !== undefined) { const l = this.miTranvia(p); return l; } return C.edificios[C.unidades[a.u].b].portal; }
    if (a.tipo === 'cole') return C.cole.portal; if (a.tipo === 'llevar' || a.tipo === 'recoger') return { x: C.cole.cx, z: C.cole.z1 + 6 };
    if (a.tipo === 'misa') return C.mona.portal; if (a.tipo === 'teatro') return C.coliseo.portal;
    if (a.tipo === 'cita') return a.u >= 0 ? C.edificios[C.unidades[a.u].b].portal : { x: (C.zonas[a.zona].x0 + C.zonas[a.zona].x1) / 2, z: (C.zonas[a.zona].z0 + C.zonas[a.zona].z1) / 2 };
    return p;
  }
  miTranvia(p) { const v = this.tranvias[p.post.tranvia], l = this.C.tranvia.paradas[v.casa].lados[v.d]; return l; }
  salida(p, a) { return a.ini - this.estima(p, this.lugarDe(a, p)) - (a.tipo === 'cole' ? 25 : 17) + p.despiste * 11; }   // a qué hora hay que salir

  // ── Diario y consecuencias ────────────────────────────────
  anota(p, k, d = {}, ev = -1) { p.diario.push({ t: this.t, k, d, ev }); if (p.diario.length > 160) p.diario.splice(0, 40); }
  consecuencia(ev, k, ids, d = {}) { const e = this.sucesos[ev]; if (!e) return; e.cuenta[k] = (e.cuenta[k] || 0) + 1; if (e.cons.length < 400) e.cons.push({ t: this.t, k, ids, d }); }

  // ── Sitios ────────────────────────────────────────────────
  libre(ids, tipos, cerca) {
    let l = ids.filter(i => { const s = this.C.sitios[i]; return s.quien < 0 && tipos.includes(s.tipo); }); if (!l.length) return null;
    if (cerca) { l.sort((a, b) => { const A = this.C.sitios[a], B = this.C.sitios[b]; return Math.hypot(A.x - cerca.x, A.z - cerca.z) + (A.f !== cerca.f && cerca.f !== undefined ? 9 : 0) - Math.hypot(B.x - cerca.x, B.z - cerca.z) - (B.f !== cerca.f && cerca.f !== undefined ? 9 : 0); }); return this.C.sitios[l[0]]; }
    return this.C.sitios[l[Math.floor(this.r() * l.length)]];
  }
  enUnidad(u, tipos, cerca) { return this.libre(this.C.unidades[u].sitios, tipos, cerca); }
  enCasa(p, tipos) { return this.enUnidad(p.casa, tipos) || this.enUnidad(p.casa, ['estar', 'mesa', 'sofa', 'cocina']); }
  abierto(u) { return this.C.unidades[u].plantilla.some(i => { const p = this.gente[i]; return p.u === u && p.act?.tipo === 'trabajo' && p.est === 'quieto'; }) || (this.C.unidades[u].plantilla.some(i => this.gente[i].act?.fuera === u)); }

  // ── Viajes ────────────────────────────────────────────────
  wp(n, paso = -1, p) { const G = this.C.grafo, h = G.hol[n]; return { x: G.x[n] + p.dx * h, z: G.z[n] + p.dz * h, f: 0, b: -1, u: -1, n, paso }; }
  puertaDe(u) { const b = this.C.edificios[u.b]; return u.porCalle ? b.escaparate : b.portal; }
  dentro(p, f0, u, entra, s) {    // tramo interior entre la puerta y un punto de la unidad
    const b = this.C.edificios[u.b], D = this.puertaDe(u), P = b.portal, w = [], B = b.id, U = u.id;
    w.push({ x: D.x, z: D.z, f: 0, b: -1, u: -1, n: -1, paso: -1, nd: D.nodo }, { x: D.dx, z: D.dz, f: 0, b: B, u: -1, n: -1, paso: -1 });
    if (u.paso) w.push({ ...u.paso, f: 0, b: B, u: -1, n: -1, paso: -1 });
    if (u.piso > 0) w.push({ x: P.dx, z: P.dz, f: u.piso, b: B, u: U, n: -1, paso: -1 });
    w.push({ x: u.entrada.x, z: u.entrada.z, f: u.piso, b: B, u: U, n: -1, paso: -1 });
    if (f0 !== u.piso) w.push({ x: P.dx, z: P.dz, f: u.piso, b: B, u: U, n: -1, paso: -1 }, { x: P.dx, z: P.dz, f: f0, b: B, u: U, n: -1, paso: -1 });
    if (entra) return w;
    w.reverse(); return w;
  }
  camino(p, s) {                  // lista de puntos andando hasta el sitio s, o null
    const C = this.C, w = [], fin = { x: s.x, z: s.z, f: s.f, b: s.b, u: s.u, n: -1, paso: -1 };
    if (p.b >= 0 && s.b === p.b && s.u === p.u && p.u >= 0) {
      if (s.f !== p.f) { const P = C.edificios[p.b].portal; w.push({ x: P.dx, z: P.dz, f: p.f, b: p.b, u: p.u, n: -1, paso: -1 }, { x: P.dx, z: P.dz, f: s.f, b: p.b, u: p.u, n: -1, paso: -1 }); }
      w.push(fin); return { w, n0: -1, n1: -1 };
    }
    let n0 = p.n;
    if (p.b >= 0) { const u = C.unidades[p.u >= 0 ? p.u : C.edificios[p.b].unidades[0]]; w.push(...this.dentro(p, p.f, u, false)); n0 = this.puertaDe(u).nodo; if (s.b === p.b && s.b >= 0 && !u.paso) { // misma casa, otro piso
        const v = C.unidades[s.u], P = C.edificios[p.b].portal; if (!u.porCalle && !v.porCalle) { w.length = 0; w.push({ x: P.dx, z: P.dz, f: p.f, b: p.b, u: -1, n: -1, paso: -1 }, { x: P.dx, z: P.dz, f: v.piso, b: p.b, u: s.u, n: -1, paso: -1 }, { x: v.entrada.x, z: v.entrada.z, f: v.piso, b: p.b, u: s.u, n: -1, paso: -1 }); if (s.f !== v.piso) w.push({ x: P.dx, z: P.dz, f: v.piso, b: p.b, u: s.u, n: -1, paso: -1 }, { x: P.dx, z: P.dz, f: s.f, b: p.b, u: s.u, n: -1, paso: -1 }); w.push(fin); return { w, n0: -1, n1: -1 }; } } }
    let n1, cola;
    if (s.b >= 0) { const u = C.unidades[s.u]; n1 = this.puertaDe(u).nodo; cola = this.dentro(p, s.f, u, true); cola.push(fin); } else { n1 = s.nodo; cola = [fin]; }
    return { w, n0, n1, cola };
  }
  ruta(p, a, b) { return this.C.ruta(a, b, p.edad > 75 ? 5 : 3); }

  // ¿Da tiempo a ir, estar un rato y llegar a lo siguiente? Fija la hora límite
  cabe(p, s, act) {
    const c = this.proximo(p), E = s.b >= 0 ? this.C.edificios[s.b].portal : s, casa = this.C.edificios[this.C.unidades[p.casa].b].portal;
    const tope = Math.min(c ? c.ini - this.estimaDe(p, E, this.lugarDe(c, p)) - 18 + p.despiste * 11 : 1e9, this.cama_h(p) - (s.u === p.casa ? 0 : this.estimaDe(p, E, casa)));
    if (this.t + this.estima(p, s.b >= 0 ? E : s) + (s.u === p.casa ? 3 : 8) > tope) return false; act.tope = Math.min(act.tope ?? 1e9, tope); return true;
  }
  irA(p, s, act, o = {}) {
    if (!o.fuerza && act.dur && !act.item && LIBRE.has(act.tipo) && !this.cabe(p, s, act)) return false;
    const t = this.t, c = this.camino(p, s); let tramos;
    const V = { s, act, tramos: null, k: 0, i: 0, t0: t, dem: o.dem || {}, item: act.item, modo: 'pie', n1: c.n1 };
    if (c.n0 < 0) tramos = [{ m: 'pie', w: c.w }];
    else {
      const r = this.ruta(p, c.n0, c.n1); if (!r) { this.stats.sinRuta++; return false; }
      const pie = (x, a) => a.map(q => this.wp(q.n, q.paso, p));
      const modo = o.modo || this.eligeModo(p, s, act, r, c);
      if (modo && modo.m === 'tranvia') { const r1 = this.ruta(p, c.n0, modo.de.nodo), r2 = this.ruta(p, modo.a.nodo, c.n1); const w1 = c.w.concat(pie(p, r1)), sp = this.libre(modo.de.sitios, ['parada']); if (sp) { sp.quien = p.id; V.espera = sp; w1.push({ x: sp.x, z: sp.z, f: 0, b: -1, u: -1, n: -1, paso: -1 }); } tramos = [{ m: 'pie', w: w1 }, { m: 'tranvia', d: modo.d, de: modo.i, a: modo.j }, { m: 'pie', w: pie(p, r2).concat(c.cola) }]; V.modo = 'tranvia'; }
      else if (modo && modo.m === 'coche') { const v = modo.v, r1 = this.ruta(p, c.n0, v.plaza.nodo), r2 = this.ruta(p, modo.q.nodo, c.n1); modo.q.coche = v.id; v.reservada = modo.q; v.ocupado = p.id; tramos = [{ m: 'pie', w: c.w.concat(pie(p, r1)) }, { m: 'coche', v: v.id, q: modo.q }, { m: 'pie', w: pie(p, r2).concat(c.cola) }]; V.modo = 'coche'; }
      else if (modo && modo.m === 'bici') { const w1 = c.w.concat([this.wp(c.n0, -1, p)]); const v = modo.v; v.ocupado = p.id; const bo = this.bordillo(modo.w0, modo.x0), bf = this.bordillo(modo.w1, modo.x1); w1.push({ ...bo, f: 0, b: -1, u: -1, n: -1, paso: -1, borde: 1 }); tramos = [{ m: 'pie', w: w1 }, { m: 'bici', v: v.id, w0: modo.w0, x0: bo.t, w1: modo.w1, x1: bf.t, ed: s.b }, { m: 'pie', w: [this.wp(c.n1, -1, p), ...c.cola] }]; V.modo = 'bici'; }
      else tramos = [{ m: 'pie', w: c.w.concat(pie(p, r), c.cola) }];
      // quien ya iba por la calle no vuelve atrás a pisar el primer nodo si el segundo queda en la misma acera
    }
    V.tramos = tramos; if (p.viaje) this.sueltaViaje(p);
    if (p.sitio && p.sitio.quien === p.id) p.sitio.quien = -1; if (s.id >= 0) s.quien = p.id; p.sitio = null;
    p.viaje = V; p.act = act; p.est = 'anda'; p.pose = 'pie'; p.con = -1; if (p.dormido) p.dormido = false;
    if (c.n0 >= 0) { this.stats.porModo[V.modo]++; if (p.b >= 0) this.alSalir(p, V); }
    return true;
  }
  bordillo(w, t) { const c = w.e, L = (c.eje === 'x' ? c.b.x : c.b.z) - 4.6, l0 = (c.eje === 'x' ? c.a.x : c.a.z) + 4.6; t = Math.max(l0, Math.min(L, t)); const o = (w.l ? 1 : -1) * (RW - 0.02), a = c.a; return c.eje === 'x' ? { x: t, z: a.z + o, t } : { x: a.x + o, z: t, t }; }
  sueltaViaje(p) {
    const V = p.viaje; if (!V) return; if (V.s && V.s.quien === p.id) V.s.quien = -1; if (V.espera && V.espera.quien === p.id) V.espera.quien = -1;
    for (const q of V.tramos) if ((q.m === 'coche' || q.m === 'bici') && !q.hecho) { const v = this.T.veh[q.v]; if (v.ocupado === p.id && v.estado === 'aparcado') { v.ocupado = -1; if (v.llevada === p.id) { v.llevada = -1; v.b = -1; } if (q.q && v.plaza !== q.q && q.q.coche === v.id) q.q.coche = -1; } }
    p.viaje = null;
  }
  eligeModo(p, s, act, r, c) {
    const G = this.C.grafo, T = this.T; let d = 0; for (let i = 1; i < r.length; i++) d += Math.hypot(G.x[r[i].n] - G.x[r[i - 1].n], G.z[r[i].n] - G.z[r[i - 1].n]);
    const aPie = d / p.vel, malo = this.nieve > 0.2 || this.nevando > 0.3, dest = s, solo = !p.sigue.length;
    if (act.tipo === 'correr' || act.tipo === 'perro' || act.tipo === 'refugio' || act.ronda && !p.post.furgo) return null;
    // furgoneta de reparto
    if (p.post?.furgo && act.ronda) { const v = T.veh[p.furgo]; if (v.estado === 'aparcado' && d > 14) return this.modoCoche(p, v, dest); return null; }
    if (d < 17 || p.edad < 11) return null;
    if (p.bici >= 0 && solo && !malo && this.lluvia < 0.15 && p.b >= 0) { const v = T.veh[p.bici]; if (v.b === p.b && v.estado === 'aparcado') { const b0 = this.C.edificios[p.b], b1 = s.b >= 0 ? this.C.edificios[s.b] : null; if (b1 && b1.acera && !b1.acera.e.peatonal && b0.acera && !b0.acera.e.peatonal) return { m: 'bici', v, w0: b0.acera, x0: b0.portal.x, w1: b1.acera, x1: b1.portal.x }; } }
    const h = this.hogares[p.hogar], v = h.coche >= 0 ? T.veh[h.coche] : null;
    if (v && !malo && p.edad >= 24 && p.edad < 78 && v.estado === 'aparcado' && !(v.ocupado >= 0) && d > 26) {
      const lejos = Math.abs(v.x - this.centro(p).x) + Math.abs(v.z - this.centro(p).z), aCasa = s.u === p.casa;
      if (lejos < 26 && (aCasa && v.plaza.lejos || (p.id * 7 + this.dia) % 10 < 6)) { const q = this.modoCoche(p, v, dest); if (q && (lejos + q.fin) / p.vel + d / 2.3 + 6 < (aPie + d * 0.09) * (aCasa && v.plaza.lejos ? 2 : 1)) { q.q.lejos = !aCasa; return q; } }
    }
    // tranvía: se mira el panel y se echan cuentas
    if (this.luz && this.hora > 6.8 && this.hora < 23) {
      let mej = null, mt = (aPie + d * 0.16) * (p.id % 3 === 0 ? 1.25 : p.mayor ? 1.12 : 0.97) - (p.id % 4);
      const cand = this.C.tranvia.paradas, a = { x: G.x[c.n0], z: G.z[c.n0] }, b = { x: G.x[c.n1], z: G.z[c.n1] };
      for (const dd of [0, 1]) for (const P of cand) { const l = P.lados[dd], w1 = (Math.abs(l.x - a.x) + Math.abs(l.z - a.z)) / p.vel; if (w1 > mt * 0.7) continue; const eta = this.llegaTranvia(dd, P.id, w1 * 1.15 + 1.2); if (eta - w1 > 24) continue;
        for (const Q of cand) if (Q !== P) { const m = Q.lados[dd], w2 = (Math.abs(m.x - b.x) + Math.abs(m.z - b.z)) / p.vel; const tv = this.entreParadas(dd, P.id, Q.id); const tot = Math.max(w1, eta) + tv + w2; if (tot < mt) { mt = tot; mej = { m: 'tranvia', d: dd, i: P.id, j: Q.id, de: l, a: m }; } } }
      return mej;
    }
    return null;
  }
  entreParadas(d, i, j) { const v = this.tranvias[d]; let q = v.pos[j] - v.pos[i]; if (q < 0) q += v.vuelta; return q / 2.5 + 2; }
  llegaTranvia(d, i, desde) { let m = 999; for (const v of this.tranvias) if (v.d === d && !v.dormido && !v.averia && !v.sinluz) { let q = v.pos[i] - (v.acum[v.k] + v.s); if (q < 0) q += v.vuelta; let e = q / 2.5 + 1; if (e * 0.8 < desde) e += v.vuelta / 2.4; if (e < m) m = e; } return m; }
  modoCoche(p, v, s) {
    if (!v.plaza) return null; const G = this.C.grafo, n1 = s.b >= 0 ? this.puertaDe(this.C.unidades[s.u]).nodo : s.nodo, x = G.x[n1], z = G.z[n1]; let m = null, d = 20;
    for (const q of this.C.plazasCoche) if (q.coche < 0) { const e = Math.abs(q.x - x) + Math.abs(q.z - z); if (e < d) { d = e; m = q; } }
    if (!m || Math.hypot(m.x - v.x, m.z - v.z) < 12) return null; return { m: 'coche', v, q: m, fin: d };
  }
  alSalir(p, V) {
    // paraguas: lo coge quien ve llover; los prudentes, con solo ver nubes
    p.paraguas = this.lluvia > 0.12 || this.nevando > 0.3 ? this.r.si(0.93) : this.nubes > 0.4 && p.prudente;
    if (p.paraguas && this.lluvia > 0.12) { const e = this.sucesoActivo('lluvia'); if (e) { if (p.evP !== e.id) { p.evP = e.id; this.consecuencia(e.id, 'paraguas', [p.id]); this.anota(p, 'paraguas', {}, e.id); } } }
    for (const i of p.sigue) this.gente[i].paraguas = p.paraguas;
  }

  // ── Avance de un peatón ───────────────────────────────────
  anda(p, dt) {
    const V = p.viaje, T = V.tramos[V.k];
    if (T.m === 'tranvia') return this.esperaTranvia(p, T, dt);
    if (T.m !== 'pie') return;
    const w = T.w; if (V.i >= w.length) return this.finTramo(p);
    let q = w[V.i];
    let f = 1; const fuera = p.b < 0;
    if (fuera) {
      if (this.nieve > 0.2) { f *= 1 - 0.32 * Math.min(1, this.nieve); const e = this.sucesoReciente('nevada'); this.demora(p, 'nieve', dt * (1 - f), e); }
      if (this.lluvia > 0.25 && !p.paraguas) { f *= 1.35; p.mojado = Math.min(1, p.mojado + 0.02 * dt * this.lluvia * 3); }
      if (p.act.tipo === 'correr') f *= 1.7; else if (p.act.tipo === 'juego' || p.act.tipo === 'recreo') f *= 1.35;
    } else f = 0.8;
    if (V.prisa) f *= 1.22; f = Math.min(f, 2);
    let v = p.vel * f; if (p.sigue.length) for (const i of p.sigue) v = Math.min(v, this.gente[i].vel * f * 1.05);
    if (q.paso >= 0 && p.cruzando < 0) { const tarda = (4.4 + p.sigue.length * 0.4) / v; V.tp = (V.tp || 0) + dt; if (!this.T.cruza(q.paso, tarda, V.tp)) { p.v = 0; V.enPaso = true; this.demora(p, 'semaforo', dt, -1); return; } this.C.pasos[q.paso].gente++; p.cruzando = q.paso; }
    V.enPaso = false; V.tp = 0; p.v = v;
    let d = v * dt; const x0 = p.x, z0 = p.z;
    while (d > 0) {
      const dx = q.x - p.x, dz = q.z - p.z, df = (q.f - p.f) * 1.3, l = Math.sqrt(dx * dx + dz * dz + df * df);
      if (l > d) { p.x += dx / l * d; p.z += dz / l * d; p.f += (q.f - p.f) * d / l; if (dx * dx + dz * dz > 1e-6) p.rot = Math.atan2(dx, dz); d = 0; break; }
      p.x = q.x; p.z = q.z; p.f = q.f; d -= l; if (q.n >= 0) p.n = q.n;
      if (p.b >= 0 && q.b < 0) { p.b = -1; p.u = -1; if (q.nd >= 0) p.n = q.nd; } else if (q.b >= 0) { p.b = q.b; p.u = q.u; }
      if (p.cruzando >= 0) { if (p.sigue.length) p.soltar.push({ paso: p.cruzando, t: this.t + 0.1 + p.sigue.length * 0.36 / v }); else this.C.pasos[p.cruzando].gente--; p.cruzando = -1; }
      V.i++; if (V.i >= w.length) { this.rastro(p); return this.finTramo(p); }
      q = w[V.i]; if (q.paso >= 0) { break; }
    }
    if (p.sigue.length) this.rastro(p);
  }
  sueltaPasos(p) { for (let i = p.soltar.length - 1; i >= 0; i--) if (this.t >= p.soltar[i].t) { this.C.pasos[p.soltar[i].paso].gente--; p.soltar.splice(i, 1); } }
  rastro(p) { // los pequeños pisan por donde ha pisado quien los lleva
    const R = p.rastro, u = R[R.length - 1]; if (!u || Math.hypot(u.x - p.x, u.z - p.z) + Math.abs(u.f - p.f) > 0.04) { R.push({ x: p.x, z: p.z, f: p.f, b: p.b, u: p.u, rot: p.rot, n: p.n }); if (R.length > 90) R.splice(0, 30); }
  }
  colocaSeguidores(p) {
    if (!p.sigue.length) return; const R = p.rastro, sep = p.sep = (p.sep ?? 0.36) + ((p.v > 0.1 ? 0.36 : 0.13) - (p.sep ?? 0.36)) * 0.12;
    p.sigue.forEach((id, k) => {
      const q = this.gente[id]; let d = sep * (k + 1), i = R.length - 1, a = p; while (i >= 0) { const b = R[i], l = Math.hypot(a.x - b.x, a.z - b.z); if (l >= d) { const m = d / l; q.x = a.x + (b.x - a.x) * m; q.z = a.z + (b.z - a.z) * m; const c = m < 0.5 ? a : b; q.f = c.f; q.b = c.b; q.u = c.u; q.rot = b.rot; q.n = p.n; q.v = p.v; q.est = 'sigue'; return; } d -= l; a = b; i--; }
      q.est = 'sigue'; q.v = p.v; const b = R[0]; if (b) { if (Math.hypot(q.x - b.x, q.z - b.z) < 1.2) { q.x += (b.x - q.x) * 0.2; q.z += (b.z - q.z) * 0.2; q.b = b.b; q.u = b.u; q.f = b.f; q.n = p.n; } }
    });
  }
  demora(p, k, d, ev = -1) { const D = p.viaje?.dem; if (!D) return; const e = D[k] ??= { m: 0, ev }; e.m += d; if (ev >= 0) e.ev = ev; }

  finTramo(p) {
    const V = p.viaje, T = V.tramos[V.k]; T.hecho = true; V.k++; V.i = 0;
    if (V.k >= V.tramos.length) return this.llega(p);
    const N = V.tramos[V.k];
    if (N.m === 'tranvia') { p.est = 'parada'; p.v = 0; p.pose = 'pie'; N.t0 = this.t; if (V.espera) p.rot = V.espera.rot; p.desde = N.de; }
    else if (N.m === 'coche') this.subeCoche(p, N);
    else if (N.m === 'bici') this.subeBici(p, N);
  }
  subeCoche(p, N) {
    const v = this.T.veh[N.v], q0 = v.plaza, q1 = N.q, c0 = this.carrilAparca(q0), c1 = this.carrilAparca(q1), h = v.largo / 2;
    const s0 = this.sEn(c0, q0.x, q0.z) + h, s1 = this.sEn(c1, q1.x, q1.z) + h, R = this.T.busca(c0, s0, c1, s1);
    if (!R) { this.stats.errores.push('coche sin ruta'); q1.coche = -1; v.ocupado = -1; return this.aPieDesde(p); }
    v.conductor = p.id; p.est = 'conduce'; p.veh = v.id; q0.coche = -1; v.plaza = null; this.T.arranca(v, R, s0, s1, 1.08); v.t0 = this.t;
    v.alLlegar = () => { v.plaza = null; this.aparca(v, q1); v.ocupado = -1; v.conductor = -1; const G = this.C.grafo; p.x = G.x[q1.nodo]; p.z = G.z[q1.nodo]; p.n = q1.nodo; p.est = 'anda'; p.veh = -1; N.hecho = true; p.rastro = [{ x: p.x, z: p.z, f: 0, b: -1, u: -1, rot: p.rot, n: p.n }]; p.viaje.k++; p.viaje.i = 0; };
  }
  subeBici(p, N) {
    const v = this.T.veh[N.v], car = w => this.C.carriles.find(c => c.e === w.e && (w.eje === 'x' ? c.der[1] : c.der[0]) === (w.l ? 1 : -1)), c0 = car(N.w0), c1 = car(N.w1);
    const pt = (w, t) => w.eje === 'x' ? [t, 0] : [0, t], s0 = this.sEn(c0, ...pt(N.w0, N.x0)), s1 = this.sEn(c1, ...pt(N.w1, N.x1)), R = this.T.busca(c0, s0, c1, s1);
    v.llevada = -1; if (!R) { this.stats.errores.push('bici sin ruta'); v.ocupado = -1; return this.aPieDesde(p); }
    v.b = -1; v.conductor = p.id; p.est = 'bici'; p.veh = v.id; p.pose = 'bici'; this.T.arranca(v, R, s0, s1, RW - c0.off - 0.2);
    v.latFin = RW - c1.off - 0.2; v.alLlegar = () => {
      p.est = 'anda'; p.pose = 'pie'; p.x = v.x; p.z = v.z; p.veh = -1; N.hecho = true; p.viaje.k++; p.viaje.i = 0; p.n = p.viaje.tramos[p.viaje.k].w[0].n; v.conductor = -1; v.llevada = p.id;
      if (v.antes) { v.antes = false; const c = v.ruta[v.k], w = c.e.aceras[(c.e.eje === 'x' ? c.der[1] : c.der[0]) > 0 ? 1 : 0]; let m = w.na, d = 1e9; for (const n of [w.na, w.nb, ...w.g.map(q => q.n)]) { const e = Math.hypot(this.C.grafo.x[n] - p.x, this.C.grafo.z[n] - p.z); if (e < d) { d = e; m = n; } } p.n = m; const c2 = this.camino(p, p.viaje.s), r = this.ruta(p, m, c2.n1); p.viaje.tramos[p.viaje.k] = { m: 'pie', w: r.map(q => this.wp(q.n, q.paso, p)).concat(c2.cola) }; }
      v.dest = N.ed;
    };
  }
  aPieDesde(p) { const V = p.viaje, s = V.s, act = p.act, dem = V.dem; if (!this.irA(p, s, act, { modo: { m: 'pie' }, dem, fuerza: 1 })) { this.sueltaViaje(p); p.est = 'quieto'; p.act = null; this.decide(p); } }

  // ── Tranvía ───────────────────────────────────────────────
  esperaTranvia(p, T, dt) {
    if (p.est === 'tranvia') return; const t = this.t, e = t - T.t0; p.est = 'parada'; p.v = 0;
    const av = this.tranvias.find(v => v.d === T.d && (v.averia !== undefined && v.averia !== null || v.sinluz)); const ev = av ? (av.averia ?? av.sinluz) : -1;
    this.demora(p, av ? 'averia' : 'tranvia', dt, typeof ev === 'number' ? ev : -1);
    const eta = this.n % 20 === p.id % 20 ? this.llegaTranvia(T.d, T.de, 0) : 0;
    if (e > 5 && eta > 30 || e > 50) { if (av) { this.consecuencia(ev, 'desiste', [p.id]); this.anota(p, 'desiste', { parada: this.C.tranvia.paradas[T.de].nombre }, ev); } else this.anota(p, 'desiste', { parada: this.C.tranvia.paradas[T.de].nombre }); p.n = this.C.tranvia.paradas[T.de].lados[T.d].nodo; this.aPieDesde(p); }
  }
  controlTranvia(v, g, dt) {     // distancia hasta donde debe parar
    const t = this.t, P = this.C.tranvia.paradas, idx = v.d;
    v.sinluz = !this.luz ? (this.sucesoActivo('apagon')?.id ?? 0) : null;
    const quieto = v.averia != null || v.sinluz != null;
    if (quieto && !g.enlace && v.s > v.largo + 0.3 && v.s < g.L - 2.2 || quieto && v.v < 0.01 && v.parada == null) { v.tQuieto = (v.tQuieto || 0) + dt; v.v = Math.max(0, v.v - 3 * dt); if (v.v < 0.05) this.evacua(v); return 0; }
    if (!quieto) v.tQuieto = 0;
    if (g.enlace) return 1e9; const pr = P.find(q => q.lados[idx].carril === g); if (!pr) return 1e9; const l = pr.lados[idx];
    if (v.servida === pr.id && v.s > l.s + 0.3) return 1e9;
    if (v.s < l.s - 0.12) { v.servida = -1; return l.s - v.s; }
    if (v.servida === pr.id && !v.dormido && v.parada === null) return 1e9;
    // en la parada
    if (v.parada !== pr.id) { v.parada = pr.id; v.dwell = 0; v.prox = 0.25; }
    v.dwell += dt; v.servida = pr.id;
    const h = this.hora, G = this.gente, otra = this.tranvias.find(q => q !== v && q.d === v.d);
    // al acabar el servicio duermen en las dos cocheras de su sentido, sin taponarse:
    // si el compañero viene por detrás y se toparía con este, se sigue hasta la siguiente
    if ((h > 23.55 || h < 6) && v.conductor >= 0 && (pr.id === v.casa || pr.id === otra.casa)) {
      const Y = pr.id === v.casa ? otra.casa : v.casa, falta = k => { let q = v.pos[k] - (otra.acum[otra.k] + otra.s); return q < 0 ? q + otra.vuelta : q; };
      if (!otra.dormido && falta(pr.id) < falta(Y)) { v.casa = Y; otra.casa = pr.id; } else { v.casa = pr.id; otra.casa = Y; }
    }
    const casa = pr.id === v.casa;
    if (casa) {
      const act = v.conductor >= 0 ? G[v.conductor] : null, fin = h > 23.55 || h < 6;
      if (act && (fin || t >= (act.turnoFin || 0) - 25)) {
        const rel = G.find(q => q.post?.tranvia === v.num - 1 && q.est === 'quieto' && q.act?.tipo === 'relevo');
        if (rel || fin) { this.bajaConductor(v, act, l, pr); if (rel && !fin) this.subeConductor(v, rel); else { v.dormido = true; } }
        else if (!act.sinRelevo && t > act.turnoFin + 10) { act.sinRelevo = true; this.anota(act, 'sinrelevo', {}); }
      } else if (!act && !fin) { const rel = G.find(q => q.post?.tranvia === v.num - 1 && q.est === 'quieto' && q.act?.tipo === 'relevo'); if (rel) { this.subeConductor(v, rel); v.dormido = false; v.dwell = 0; } }
    }
    if (v.conductor < 0) { v.dormido = true; }
    // bajan y suben de uno en uno
    v.prox -= dt; if (v.prox <= 0) {
      const b = v.viajeros.find(i => G[i].lider < 0 && (G[i].viaje.tramos[G[i].viaje.k].a === pr.id || v.dormido));
      if (b !== undefined) { this.baja(v, G[b], l, pr); v.prox = 0.3; return 0; }
      if (!v.dormido && !quieto) { const s = G.find(q => q.est === 'parada' && q.lider < 0 && q.desde === pr.id && q.viaje.tramos[q.viaje.k].d === idx); if (s && v.viajeros.length < 26) { this.sube(v, s, pr); v.prox = 0.3; return 0; } }
    }
    if (v.dormido || quieto || v.dwell < 1.6 || v.prox > 0) return 0;
    v.parada = null; return 1e9;
  }
  sube(v, p, pr) { for (const i of [p.id, ...p.sigue]) { const q = this.gente[i], oc = new Set(v.viajeros.map(j => this.gente[j].asiento)); q.asiento = 0; while (oc.has(q.asiento)) q.asiento++; v.viajeros.push(i); q.est = 'tranvia'; q.tranvia = v.id; q.v = 0; q.sube = { x: q.x, z: q.z, t: this.t }; } const V = p.viaje; if (V.espera) { if (V.espera.quien === p.id) V.espera.quien = -1; V.espera = null; } p.subeT = this.t; this.anota(p, 'tranvia', { de: pr.nombre, a: this.C.tranvia.paradas[V.tramos[V.k].a].nombre }); }
  monta(p) { const s = p.sube; if (!s) return; const k = (this.t - s.t) / 1; if (k >= 1) { p.sube = null; return; } p.x = s.x + (p.x - s.x) * k; p.z = s.z + (p.z - s.z) * k; }
  apea(v, q, nodo) { const g = v.ruta[v.k], c = g.enlace ? g.a : g, G = this.C.grafo; q.sube = null; if (g.enlace) { q.x = G.x[nodo]; q.z = G.z[nodo]; } else { const d = 1.78 - g.off; const s = (q.x - g.x) * g.dx + (q.z - g.z) * g.dz; q.x = g.x + g.dx * s + g.der[0] * d; q.z = g.z + g.dz * s + g.der[1] * d; } q.n = nodo; q.b = -1; q.u = -1; q.f = 0; }
  baja(v, p, l, pr) {
    for (const i of [p.id, ...p.sigue]) { const k = v.viajeros.indexOf(i); if (k >= 0) v.viajeros.splice(k, 1); const q = this.gente[i]; q.est = i === p.id ? 'anda' : 'sigue'; this.apea(v, q, l.nodo); q.tranvia = -1; }
    p.rastro = [{ x: p.x, z: p.z, f: 0, b: -1, u: -1, rot: p.rot, n: p.n }];
    const V = p.viaje, T = V.tramos[V.k]; if (pr && T.a === pr.id) { T.hecho = true; V.k++; V.i = 0; } else this.aPieDesde(p);
  }
  subeConductor(v, p) { if (p.sitio?.quien === p.id) p.sitio.quien = -1; p.sitio = null; v.conductor = p.id; p.est = 'tranvia'; p.tranvia = v.id; p.sube = { x: p.x, z: p.z, t: this.t }; p.pose = 'pie'; p.sinRelevo = false; p.act = { tipo: 'trabajo', sub: 'conducir', fin: 1e9, t0: this.t }; this.anota(p, 'conduce', { num: v.num }); }
  bajaConductor(v, p, l, pr) { v.conductor = -1; this.apea(v, p, l.nodo); p.est = 'quieto'; p.tranvia = -1; p.sitio = null; p.act = null; this.anota(p, 'finturno', { num: v.num }); p.turnoFin = 0; this.decide(p); }
  evacua(v) {
    const ev = v.averia ?? v.sinluz, G = this.C.grafo; if (v.tQuieto < 7 || !v.viajeros.length) return; v.prox = (v.prox || 0) - 0.1; if (v.prox > 0) return; v.prox = 0.35;
    const p = this.gente[v.viajeros.find(i => this.gente[i].lider < 0)]; if (!p) return; const g = v.ruta[v.k], e = g.e, w = e.aceras[(e.eje === 'x' ? g.der[1] : g.der[0]) > 0 ? 1 : 0]; let m = w.na, d = 1e9;
    for (const n of [w.na, w.nb, ...w.g.map(q => q.n)]) { const q = Math.hypot(G.x[n] - v.x, G.z[n] - v.z); if (q < d) { d = q; m = n; } }
    this.demora(p, v.averia != null ? 'averia' : 'apagon', v.tQuieto, ev); this.consecuencia(ev, 'apeado', [p.id]); this.anota(p, 'apeado', {}, ev);
    this.baja(v, p, { x: G.x[m], z: G.z[m], nodo: m }, null);
  }

  // ── Llegadas ──────────────────────────────────────────────
  llega(p) {
    const V = p.viaje, s = V.s, act = V.act, t = this.t; p.viaje = null; p.est = 'quieto'; p.v = 0; p.sitio = s; p.x = s.x; p.z = s.z; p.f = s.f; p.b = s.b; p.u = s.u; p.rot = s.rot; p.pose = s.pose; if (s.nodo !== undefined) p.n = s.nodo;
    p.dur.push(t - V.t0); if (p.dur.length > 40) p.dur.shift(); if (p.sigue.length) this.rastro(p);
    if (p.bici >= 0) { const v = this.T.veh[p.bici]; if (v.llevada === p.id) { v.ocupado = -1; this.dejaBici(v, this.C.edificios[p.b >= 0 ? p.b : v.dest]); } }
    act.t0 = t; if (act.dur) act.fin = Math.min(t + act.dur, act.tope || 1e9); if (act.fin === undefined) act.fin = t + 20;
    if (p.mojado > 0.5 && p.b >= 0) { const e = this.sucesoReciente('lluvia'); if (e >= 0 && p.evM !== e) { p.evM = e; this.anota(p, 'empapado', {}, e); this.consecuencia(e, 'empapado', [p.id]); } }
    this.alLlegar(p, act, V);
  }
  causaTarde(p, V, tarde) {
    let m = 0, k = null, ev = -1; for (const [q, e] of Object.entries(V?.dem || {})) if (e.m > m) { m = e.m; k = q; ev = e.ev; }
    if (p.durmioDemas && p.durmioDemas.dia === this.dia) { const e = p.durmioDemas; if (e.min >= m) return { k: 'dormido', ev: e.ev }; }
    return m > tarde * 0.35 && m > 2 ? { k, ev } : { k: 'despiste', ev: -1 };
  }
  alLlegar(p, act, V) {
    const it = act.item, t = this.t;
    if (it && !it.llegado) {
      it.llegado = true; const tarde = t - it.ini; if (['trabajo', 'cole', 'cita', 'teatro'].includes(it.tipo)) { this.stats.obligaciones++;
        if (tarde > 5) { const c = this.causaTarde(p, V, tarde); this.stats.tardes++; (this.stats.causas ??= {})[c.k] = (this.stats.causas[c.k] || 0) + 1; this.anota(p, 'tarde', { que: it.tipo, min: Math.round(tarde), causa: c.k, u: it.u }, c.ev); if (c.ev >= 0) this.consecuencia(c.ev, 'tarde', [p.id], { min: Math.round(tarde), que: it.tipo, causa: c.k }); p.animo -= 0.08; }
        else if (it.tipo !== 'cita') this.anota(p, it.tipo === 'trabajo' ? 'entra' : 'llega_' + it.tipo, { u: it.u }); }
    }
    switch (act.tipo) {
      case 'acude': { const q = this.gente[act.con]; if (q.act?.tipo === 'reunir' && q.act.faltan.includes(p.id)) { q.act.faltan = q.act.faltan.filter(i => i !== p.id); this.coge(q, p); } else act.fin = t; break; }
      case 'dormir': p.dormido = true; if (p.ultSueno?.fin === undefined && p.ultSueno && t - p.ultSueno.ini < 120) break; p.ultSueno = { ini: t, casa: p.u === p.casa }; if (!act.siesta) this.anota(p, 'dormir', {}, p.trasnocho); break;
      case 'llevar': for (const i of p.sigue.slice()) { const k = this.gente[i]; this.sueltaNino(p, k); this.anota(k, 'cole_con', { con: p.id }); const c = k.agenda.find(a => a.tipo === 'cole' && !a.hecho); if (c) this.cumple(k, c); else this.decide(k); } this.anota(p, 'deja_cole', { n: act.item.con }); break;
      case 'compra': case 'recado': if (!this.abierto(p.u)) { this.anota(p, 'cerrado', { u: p.u }); act.fin = t + 1; act.falla = true; } break;
      case 'bar': case 'aperitivo': case 'comer': case 'cafe': if (act.u !== undefined && !this.abierto(act.u)) { this.anota(p, 'cerrado', { u: act.u }); act.fin = t + 1; act.falla = true; } break;
      case 'reparar': this.anota(p, 'repara', { que: act.que }, act.ev); break;
      case 'refugio': { this.anota(p, 'refugio', { donde: act.donde }, act.ev); this.consecuencia(act.ev, 'refugio', [p.id], { donde: act.donde }); break; }
      case 'cita': { const o = this.gente[act.con]; if (o.act?.tipo === 'cita' && o.act.con === p.id && o.est === 'quieto') { const esp = t - Math.max(o.act.t0, act.item.ini - 5); this.stats.citas++; for (const [a, b] of [[p, o], [o, p]]) this.anota(a, 'juntos', { con: b.id, donde: act.donde, espera: a === o && esp > 12 ? Math.round(esp) : 0 }, act.item.ev ?? -1); act.fin = o.act.fin = Math.max(o.act.fin, t + 30); act.hay = o.act.hay = true; this.lazo(p, o, 0.08); } else act.fin = Math.max(act.fin, t + 30); break; }
      case 'fiesta': if (act.muda) break; this.anota(p, 'fiesta', {}, act.ev); this.consecuencia(act.ev, 'fiesta', [p.id]); break;
      case 'tocar': this.anota(p, 'toca', { que: p.musico }, act.ev); break;
      case 'nieve': if (act.muda) break; this.anota(p, 'juega_nieve', { zona: p.sitio.zona }, act.ev); this.consecuencia(act.ev, 'nieve', [p.id]); break;
      case 'corrillo': this.anota(p, 'corrillo', {}, act.ev); this.consecuencia(act.ev, 'corrillo', [p.id]); break;
      case 'gatos': this.convocaGatos(p); break;
      case 'recoger': case 'colada': case 'juego': case 'recreo': break;
    }
  }
  sueltaNino(p, k) { p.sigue = p.sigue.filter(i => i !== k.id); k.lider = -1; k.est = 'quieto'; k.act = null; k.v = 0; if (k.n < 0) k.n = p.n; }
  // Antes de salir con los pequeños hay que juntarlos: acuden andando hasta el adulto
  reune(p, ids, luego) {
    const l = ids.map(i => this.gente[i]).filter(k => k.lider < 0 && !['tranvia', 'conduce', 'bici', 'sigue'].includes(k.est)); if (!l.length) return luego();
    if (p.est !== 'quieto') { this.sueltaViaje(p); p.est = 'quieto'; }
    p.act = { tipo: 'reunir', t0: this.t, fin: this.t + 40, luego, faltan: l.map(k => k.id) };
    l.forEach((k, i) => { const a = i * 2.1 + 0.6, d = 0.24; this.irA(k, { id: -1, tipo: 'junto', x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d * 0.5, f: p.f, b: p.b, u: p.u, rot: a, pose: 'pie', nodo: p.b < 0 ? p.n : undefined }, { tipo: 'acude', con: p.id, dur: 60 }, { modo: { m: 'pie' } }); });
  }
  coge(p, k) { if (k.lider >= 0 || p.sigue.includes(k.id)) return; this.sueltaViaje(k); if (k.cruzando >= 0) { this.C.pasos[k.cruzando].gente--; k.cruzando = -1; } if (k.sitio?.quien === k.id) k.sitio.quien = -1; k.sitio = null; k.lider = p.id; k.est = 'sigue'; k.act = { tipo: 'conadulto', t0: this.t, fin: 1e9 }; k.pose = 'pie'; k.dormido = false; p.sigue.push(k.id); if (!p.rastro.length) this.rastro(p); }

  // ── Al terminar una actividad ─────────────────────────────
  acaba(p) {
    const a = p.act, t = this.t, h = this.hogares[p.hogar], r = this.r; if (!a) return;
    if (a.item) a.item.hecho = a.item.hecho || t >= a.item.fin - 8 || ['cita', 'llevar', 'recoger', 'teatro', 'misa'].includes(a.item.tipo);
    switch (a.tipo) {
      case 'dormir': { p.dormido = false; const H = (t - (p.ultSueno?.ini ?? t)) / 60; if (p.ultSueno) { p.ultSueno.fin = t; (p.suenos ??= []).push({ ini: p.ultSueno.ini, h: H, casa: p.u === p.casa }); } p.sueno = 0; p.horas = H; if (a.demas) { p.durmioDemas = { dia: this.dia, min: a.demas, ev: p.trasnocho }; this.anota(p, 'durmiodemas', { min: a.demas }, p.trasnocho); if (p.trasnocho >= 0) this.consecuencia(p.trasnocho, 'durmio', [p.id], { min: a.demas }); } else if (!a.siesta) this.anota(p, 'despierta', { h: Math.round(H * 10) / 10 }); p.trasnocho = -1; p.comio = { d: this.dia }; p.animo = Math.min(1, 0.5 + H * 0.03 + p.soc * 0.1); break; }
      case 'desayuno': p.comio.des = 1; break;
      case 'comida': case 'comer': p.comio.com = 1; p.hambre = 0; if (a.tipo === 'comida') h.despensa -= 0.045; if (!a.falla) this.anota(p, 'come', { casa: a.tipo === 'comida', u: a.u }); break;
      case 'cena': p.comio.cen = 1; p.hambre = 0; h.despensa -= 0.04; this.anota(p, 'cena', {}); break;
      case 'compra': if (!a.falla) { h.despensa = Math.min(1, h.despensa + 0.55); p.bolsa = t + 90; this.anota(p, 'compra', { u: a.u }); } break;
      case 'recado': if (!a.falla) { p.bolsa = t + 60; this.anota(p, 'recado', { u: a.u }); } break;
      case 'bar': case 'cafe': case 'aperitivo': if (!a.falla) this.anota(p, 'bar', { u: a.u, terraza: p.sitio?.tipo === 'terraza', tipo: a.tipo }); if (a.tipo === 'cafe' && this.hora < 11) p.comio.des = 1; break;
      case 'cita': { if (!a.hay) { this.stats.plantones++; this.anota(p, 'planton', { con: a.con }); const l = p.amigos.get(a.con); if (l) l.a = Math.max(0.05, l.a - 0.08); p.animo -= 0.1; const o = this.gente[a.con].agenda.find(x => x.tipo === 'cita' && x.con === p.id && !x.hecho); if (o) o.hecho = true; const q = this.gente[a.con]; if (q.act?.tipo === 'cita' && q.act.con === p.id && q.est === 'anda' && q.b < 0 && q.cruzando < 0 && q.viaje.tramos[q.viaje.k].m === 'pie') { this.anota(q, 'avisa', { con: p.id }); this.sueltaViaje(q); q.act = null; q.est = 'quieto'; q.sitio = null; this.decide(q); } } else { p.ganas = 0; if (this.hora > 20.5) p.comio.cen = 1; } break; }
      case 'colada': if (a.que === 'tender') { h.colada = 1; h.coladaT = t; this.anota(p, 'tiende'); } else { const e = a.ev; this.anota(p, 'recoge_ropa', { lluvia: a.ev >= 0 }, a.ev); if (e >= 0) this.consecuencia(e, 'colada', [p.id]); h.colada = 0; } break;
      case 'leer': case 'biblio': if (t - a.t0 > 12) this.anota(p, a.tipo, {}); break;
      case 'visita': this.anota(p, 'visita', {}); break;
      case 'paseo': this.anota(p, 'paseo', { zona: p.sitio?.zona, silla: p.sitio?.tipo === 'silla' }); break;
      case 'correr': if (a.k <= 0) this.anota(p, 'corre'); break;
      case 'perro': p.ultPerro = t; this.anota(p, 'perro'); break;
      case 'gatos': this.anota(p, 'gatos', { n: a.ngatos || 0 }); break;
      case 'juego': this.anota(p, 'juega', { zona: p.sitio?.zona }); break;
      case 'misa': this.anota(p, 'misa'); break; case 'teatro': this.anota(p, 'teatro'); p.animo += 0.08; break;
      case 'amigo': this.anota(p, 'encasa_de', { con: a.con }); p.ganas = 0; break;
      case 'trabajo': if (t >= a.fin - 2 && !p.viaje) this.anota(p, 'sale', { u: p.puesto }); break;
      case 'cole': if (this.hora > 13.8) this.anota(p, 'salecole'); break;
      case 'fiesta': case 'tocar': { const tarde = this.hora < 6 ? this.hora + 24 : this.hora; if (tarde > 24.2) { p.trasnocho = a.ev; } p.ganas = 0; p.animo += 0.12; this.anota(p, 'finfiesta', {}, a.ev); break; }
      case 'nieve': break;
      case 'reparar': this.repara(p, a); break;
    }
  }

  // ── Decidir qué hacer ahora ───────────────────────────────
  decide(p) {
    if (p.lider >= 0 || p.est === 'tranvia' || p.est === 'conduce' || p.est === 'bici') return;
    const t = this.t, h = this.hora; this.acaba(p); p.act = null; this.limpia(p); this.asegura(p, Math.floor((t + 5 * 60) / DIA));
    // los pequeños que han salido con alguien vuelven con esa persona
    if (p.cargo?.length) { const l = []; for (const i of p.cargo) { const k = this.gente[i]; if (k.lider < 0 && k.b < 0 && k.est !== 'conduce' && Math.hypot(k.x - p.x, k.z - p.z) < 40) l.push(i); } p.cargo = []; if (l.length) return this.reune(p, l, () => this.aCasa(p)); }
    if (p.sigue.length && p.u !== p.casa) return this.aCasa(p);
    if (p.sigue.length) for (const i of p.sigue.slice()) { const k = this.gente[i]; this.sueltaNino(p, k); this.decide(k); }
    const c = this.proximo(p); let sale = c ? this.salida(p, c) : 1e9;
    if (c && c.tipo === 'cole' && p.loLleva !== undefined) { const l = this.gente[p.loLleva]; if (t < c.ini - 10 && (l.lleva && l.agenda.some(a => a.tipo === 'llevar' && !a.hecho && a.ini < c.ini + 5))) sale = c.ini - 10; }
    if (c && t >= sale - 1.5) return this.cumple(p, c);
    const cama = this.cama_h(p), noche = h < 5 || h >= 20;
    if (t >= cama - 2 && noche || h >= 0.3 && h < 5.5) return this.aDormir(p);
    const hueco = Math.min(sale, cama) - t;
    if (!p.fraile || true) {
      if (p.comio.d !== this.dia) p.comio = { d: this.dia };
      if (h >= 5 && h < 11.5 && !p.comio.des) { if (!p.nino && hueco > 45 && this.r.si(0.22) && this.aBar(p, 'cafe', 20, hueco)) return; if (this.enCasaHaz(p, 'desayuno', ['mesa', 'cocina'], Math.min(22, Math.max(6, hueco - 6)), hueco)) return; }
      if (h >= 13.4 && h < 16.4 && !p.comio.com) { const casa = this.estima(p, this.C.edificios[this.C.unidades[p.casa].b].portal); if (p.u === p.casa || casa * 2 + 25 < hueco || p.nino) { if (this.enCasaHaz(p, 'comida', ['mesa'], Math.min(38, Math.max(14, hueco - casa)), hueco)) return; } else if (this.aBar(p, 'comer', 38, hueco)) return; }
      if (h >= (p.nino ? 20 : 20.6) && h < 23.6 && !p.comio.cen && (h > 21.2 || this.r.si(0.5))) if (this.enCasaHaz(p, 'cena', ['mesa', 'cocina'], 30, hueco)) return;
    }
    if (this.ocio(p, hueco, h)) return;
    // sin plan mejor: en casa
    if (this.enCasaHaz(p, 'casa', ['estar', 'sofa', 'mesa'], this.r.en(25, 60), hueco)) return;
    if (c && c.ini - t < 150) return this.cumple(p, c);   // mejor llegar pronto que ir a casa para nada
    p.act = { tipo: 'espera', t0: t, fin: t + 5 }; p.est = 'quieto';
  }
  aCasa(p) { const s = this.enCasa(p, ['estar', 'mesa']); if (!s || !this.irA(p, s, { tipo: 'casa', dur: 4 }, { fuerza: 1 })) p.act = { tipo: 'espera', t0: this.t, fin: this.t + 3 }; }
  enCasaHaz(p, tipo, sitios, dur, hueco, extra) { const s = this.enCasa(p, sitios); if (!s) return false; const v = p.u === p.casa ? 0 : this.estima(p, this.C.edificios[s.b].portal); return this.irA(p, s, { tipo, dur: Math.max(3, Math.min(dur, hueco - v)), ...extra }); }
  aDormir(p, ya) {
    const t = this.t, s = this.C.sitios[p.cama], c = this.proximo(p), r = this.r; this.asegura(p, Math.floor((t + 5 * 60) / DIA)); const c2 = this.proximo(p);
    let nat = t + (p.nino ? 9.6 : p.mayor ? 7.2 : 7.7) * 60 + r.en(-20, 35), fin = nat, demas = 0; if (ya) nat = fin = (this.dia) * DIA + HM(p.nino ? 8 : p.mayor ? 7.3 : 7.8) + r.en(-30, 50);
    if (c2) { const casa = this.C.edificios[s.b].portal, L = this.lugarDe(c2, p), sal = c2.ini - (Math.abs(L.x - casa.x) + Math.abs(L.z - casa.z)) * 1.12 / p.vel - 9 + p.despiste * 6, al = sal - (p.nino ? 38 : 34 + (1 - p.despiste) * 22);
      if (al < nat) { fin = al; const horas = (al - t) / 60; if (!ya && horas < 6.7 && r.si(Math.min(0.8, (6.7 - horas) * 0.35 + p.despiste * 0.15))) { demas = Math.round(r.en(25, 85)); fin += demas; } } }
    fin = Math.max(fin, t + 60); this.irA(p, s, { tipo: 'dormir', fin, demas }); if (ya) { p.viaje.i = p.viaje.tramos[0].w.length; p.viaje.tramos[0].w.length = 0; p.viaje.i = 0; p.ultSueno = null; this.finTramo(p); p.ultSueno.ini = this.dia * DIA - (p.nino ? 130 : 30) + r.en(-30, 50); p.diario.length = 0; }
  }
  cumple(p, c) {
    const C = this.C, t = this.t, A = o => ({ item: c, ...o }); let s, act; c.ido = true;
    if (c.tipo === 'trabajo') {
      if (p.post?.tranvia !== undefined) { const l = this.miTranvia(p); s = this.libre(l.sitios, ['parada']); if (!s) return this.aCasa(p); p.turnoFin = c.fin; c.hecho = true; return this.irA(p, s, { tipo: 'relevo', fin: c.fin, item: c }); }
      if (p.post?.escena !== undefined && this.hora > 19.6 && this.hora < 22) s = this.enUnidad(c.u, ['escena']);
      s ??= this.enUnidad(c.u, ['puesto', 'mesa']) || this.enUnidad(c.u, ['cliente', 'pie', 'estar', 'sofa', 'lectura', 'visita', 'barra']);
      if (p.oficio === 'magisterio') s = this.C.sitios[C.unidades[c.u].sitios.find(q => C.sitios[q].tipo === 'profe' && C.sitios[q].aula === p.post.aula)];
      act = A({ tipo: 'trabajo', fin: c.fin });
    } else if (c.tipo === 'cole') { s = C.sitios[p.pupitre]; act = A({ tipo: 'cole', fin: c.fin }); }
    else if (c.tipo === 'llevar') { if (!c.junta) { c.junta = true; if (p.u !== p.casa) { c.ido = false; return this.aCasa(p); } return this.reune(p, c.con.filter(i => this.gente[i].u === p.u && !this.gente[i].viaje), () => this.cumple(p, c)); } s = this.libre(C.zonas.verja.sitios, ['verja']); if (!p.sigue.length) { c.hecho = true; return this.decide(p); } act = A({ tipo: 'llevar', dur: 2 }); }
    else if (c.tipo === 'recoger') { s = this.libre(C.zonas.verja.sitios, ['verja']); act = A({ tipo: 'recoger', fin: Math.max(c.fin, t + 20) }); }
    else if (c.tipo === 'misa') { const u = C.unidades.find(q => q.clase === 'basilica').id; s = p.fraile && this.enUnidad(u, ['puesto']) || this.enUnidad(u, ['banco_misa']); act = A({ tipo: 'misa', fin: c.fin }); }
    else if (c.tipo === 'teatro') { s = this.enUnidad(C.coliseo.unidades[0], ['butaca']); act = A({ tipo: 'teatro', fin: c.fin }); }
    else if (c.tipo === 'cita') { const o = this.gente[c.con], junto = o.act?.tipo === 'cita' && o.act.con === p.id && o.est === 'quieto' ? o : null; s = this.sitioCita(c, junto); act = A({ tipo: 'cita', con: c.con, donde: c.donde, u: c.u >= 0 ? c.u : undefined, fin: Math.max(c.ini + 45, t + 25) }); }
    if (!s) { c.hecho = true; p.act = null; return this.enCasaHaz(p, 'casa', ['estar', 'sofa', 'mesa'], 15, 200); }
    const ok = this.irA(p, s, act); if (!ok) { c.hecho = true; p.act = { tipo: 'espera', t0: t, fin: t + 5 }; return; }
    const V = p.viaje; if (V && c.ini - t < this.estima(p, s.b >= 0 ? C.edificios[s.b].portal : s) - 2) V.prisa = true;
    if (p.b >= 0 && p.u === p.casa && c.tipo !== 'cole') this.anota(p, 'va', { a: c.tipo, u: c.u, donde: c.donde, con: c.con });
  }
  sitioCita(c, junto) {
    if (c.u >= 0) { const u = this.C.unidades[c.u], ter = u.terraza && this.lluvia < 0.15 && this.nevando < 0.2 && this.nieve < 0.3; if (junto) return this.libre(junto.sitio?.tipo === 'terraza' ? u.terraza : u.sitios, ['terraza', 'mesa', 'barra', 'pie', 'lectura'], junto); return ter && this.libre(u.terraza, ['terraza']) || this.enUnidad(c.u, ['mesa', 'barra', 'pie', 'lectura']); }
    const Z = this.C.zonas[c.zona]; return this.libre(Z.sitios, ['banco', 'pie', 'silla', 'juego'], junto || undefined);
  }
  buenTiempo() { return this.lluvia < 0.15 && this.nevando < 0.2; }
  aBar(p, tipo, dur, hueco) {
    const C = this.C, l = C.bares.filter(u => this.abierto(u)).map(u => { const b = C.edificios[C.unidades[u].b]; return { u, v: this.estima(p, b.portal) }; }).filter(q => q.v * 1.4 + 12 < hueco); if (!l.length) return false;
    const o = this.r.peso(l, q => 1 / (6 + q.v) ** 1.3), u = C.unidades[o.u], h = this.hora, ter = u.terraza && this.buenTiempo() && this.nieve < 0.3 && h > 9.5 && this.r.si(0.72);
    const s = ter && this.libre(u.terraza, ['terraza']) || this.enUnidad(o.u, tipo === 'comer' ? ['mesa', 'barra'] : ['barra', 'mesa', 'pie']); if (!s) return false;
    return this.irA(p, s, { tipo, u: o.u, dur: Math.min(dur, hueco - o.v * 1.3) });
  }
  ocio(p, hueco, h) {
    const r = this.r, C = this.C, t = this.t, bueno = this.buenTiempo(), nieve = this.nieve > 0.3, L = [], casa = this.hogares[p.hogar], aqui = p.u === p.casa, dia = h > 8 && h < 21.5, tarde = h >= 17 && h < 20.8;
    const mas = (w, f) => { if (w > 0) L.push([w, f]); }, peque = p.edad < 9;
    const sumas = casa.gente.filter(i => this.gente[i].edad < 9 && this.gente[i].u === p.casa && this.gente[i].est === 'quieto' && !this.gente[i].dormido);
    const solo = sumas.length && !p.nino && !casa.gente.some(i => i !== p.id && this.gente[i].edad >= 14 && this.gente[i].u === p.casa);     // no se deja solo a un pequeño
    const F = this.sucesoActivo('fiesta');
    if (F && hueco > 50 && !p.fraile) { if (p.musico && !F.tocan?.includes(p.id)) mas(60, () => { const s = this.libre(C.musicos, ['musico']); if (!s) return false; (F.tocan ??= []).push(p.id); return this.irA(p, s, { tipo: 'tocar', ev: F.id, fin: F.fin }); });
      if (!peque) mas((p.mayor ? 3 : 9) * (0.4 + p.soc), () => this.aFiesta(p, F, sumas)); }
    // en casa
    const E = (w, tipo, s, d, x) => mas(w, () => this.enCasaHaz(p, tipo, s, d, hueco, x));
    if (this.luz) E((h > 20 ? 2.4 : 0.5) + p.aficiones.includes('tele') * 1.2 + (peque ? 1 : 0), 'tele', ['sofa'], r.en(35, 80)); E(0.6 + p.aficiones.includes('leer') * 1.6, 'leer', ['sofa', 'mesa'], r.en(25, 70)); if (!p.nino) { E(0.7, 'limpiar', ['estar', 'cocina'], r.en(12, 30)); E(p.aficiones.includes('cocina') * 1.2, 'cocinar', ['cocina'], r.en(25, 50)); E(p.aficiones.includes('plantas') * 1, 'plantas', ['estar'], r.en(10, 25)); } else if (this.diaSemana < 5 && h > 15.5 && h < 20) E(1.6, 'deberes', ['mesa'], r.en(30, 60));
    if (!p.nino && !p.fraile && aqui && bueno && !nieve) { if (casa.colada === 0 && h > 8.5 && h < 16 && casa.coladaT < t - 2200) E(2.2, 'colada', ['estar'], 9, { que: 'tender', ev: -1 }); if (casa.colada >= 1 && t - casa.coladaT > 230) E(6, 'colada', ['estar'], 6, { que: 'recoger', ev: -1 }); }
    if (p.mayor && h > 15.2 && h < 17) E(2.5, 'siesta', ['sofa'], r.en(30, 60));
    if (solo) { if (dia && bueno && hueco > 90 && h > 16.5 && h < 20) mas(6, () => this.aJugar(p, sumas, hueco)); return this.prueba(L); }
    // a la calle
    if (hueco > 45 && dia) {
      const paseo = (zonas, w, tipos = ['banco', 'pie', 'silla'], tipo = 'paseo', dur = [18, 50]) => mas(w, () => { const Z = C.zonas[r.de(zonas)], s = this.libre(Z.sitios, tipos); if (!s) return false; const v = this.estima(p, s); if (v * 2 + 8 > hueco) return false; return this.irA(p, s, { tipo, dur: Math.min(r.en(...dur), hueco - v * 2), ida: aqui }); });
      const cw = bueno ? (nieve ? 0.45 : 1) : 0.12;
      if (!p.nino) paseo(['lonja', 'plaza', 'parque', 'parque', 'jardin'], cw * (1.2 + p.aficiones.includes('naturaleza') * 1.4 + p.mayor * 2.2 + (tarde ? 1.2 : 0)));
      if (p.nino) { if (p.edad >= 9) paseo(['plaza', 'jardin', 'parque'], cw * (tarde || this.diaSemana > 4 ? 7 : 1), ['juego'], 'juego', [35, 90]); }
      if (p.aficiones.includes('correr') && p.edad < 66 && !p.fraile) mas(cw * 1.1, () => { const s = this.libre(C.zonas.parque.sitios, ['juego', 'pie']); return s && hueco > 80 && this.irA(p, s, { tipo: 'correr', dur: 0.2, k: 5 }); });
      if (p.aficiones.includes('gatos') && h > 9 && !this.gente.some(q => q.act?.tipo === 'gatos')) mas(cw * 1.3 * (t - (p.ultGato || 0) > 700), () => { const s = this.libre(C.zonas.jardin.sitios, ['pie', 'banco']); p.ultGato = t; return s && this.irA(p, s, { tipo: 'gatos', dur: 26 }); });
      if (!p.nino && casa.despensa < 0.45) mas(7 * (1 - casa.despensa), () => this.aTienda(p, 'compra', ['comida'], hueco));
      if (!p.nino && !casa.gente.some(i => this.gente[i].act?.tipo === 'recado')) mas(0.9, () => this.aTienda(p, 'recado', null, hueco));
      if (h > 9.6 && h < 20) { mas(0.35 + p.aficiones.includes('leer') * 0.9, () => { const u = r.de(C.biblio.unidades); if (!this.abierto(u)) return false; const s = this.enUnidad(u, ['lectura']); return s && this.irA(p, s, { tipo: 'biblio', dur: Math.min(r.en(35, 80), hueco - 25) }); });
        if (!p.nino) mas(0.25 + p.aficiones.includes('historia') * 1.3, () => { const l = C.unidades.filter(q => (q.clase === 'museo' || q.clase === 'biblioteca_real') && this.abierto(q.id)); if (!l.length) return false; const s = this.enUnidad(r.de(l).id, ['visita']); return s && this.irA(p, s, { tipo: 'visita', dur: Math.min(r.en(30, 60), hueco - 35) }); }); }
      if (!p.nino && !p.fraile) mas((h < 12 ? 0.8 : h > 12.8 && h < 14.4 ? 1.6 : h > 19 ? 2.4 : 1.1) * (0.4 + p.soc) + p.aficiones.includes('bares'), () => this.aBar(p, h < 12 || h > 15.5 && h < 18.6 ? 'cafe' : h < 15 ? 'aperitivo' : 'bar', r.en(25, 55), hueco));
      if (hueco > 110 && h < 20.5) mas((0.3 + p.soc) * p.ganas * 1.5, () => this.queda(p, hueco));
      if (!p.nino) mas(0.5 * p.soc, () => { const l = [...p.amigos].filter(([i, a]) => a.a > 0.45 && this.gente[i].u === this.gente[i].casa && i !== p.id && this.gente[i].hogar !== p.hogar && !this.gente[i].dormido); if (!l.length) return false; const [i] = r.de(l), s = this.enUnidad(this.gente[i].casa, ['sofa', 'mesa', 'estar']); return s && this.irA(p, s, { tipo: 'amigo', con: i, dur: Math.min(r.en(35, 80), hueco - 30) }); });
      if (!p.nino && h > 18 && h < 20 && [3, 4, 5, 6].includes(this.diaSemana)) mas(0.35 + p.aficiones.includes('teatro') * 2.5, () => { if (hueco < 230) return false; p.agenda.push({ tipo: 'teatro', ini: this.dia * DIA + HM(20.2), fin: this.dia * DIA + HM(21.8) }); p.agenda.sort((a, b) => a.ini - b.ini); this.anota(p, 'entrada'); return false; });
      if (!p.nino && sumas.length && tarde && hueco > 80) mas(4 * cw, () => this.aJugar(p, sumas, hueco));
    }
    if (p.perro && t - p.ultPerro > 330 && h > 6.8 && h < 23.3 && hueco > 35) mas(9, () => { const s = this.libre(C.zonas[r.de(['jardin', 'plaza', 'lonja'])].sitios, ['pie', 'juego']); return s && this.irA(p, s, { tipo: 'perro', dur: 7, k: 2 }); });
    const N = this.sucesoReciente('nevada'); if (nieve && p.nino && p.edad > 7 && h > 8.5 && h < 19 && hueco > 60) mas(14, () => { const s = this.libre(C.zonas[r.de(['plaza', 'jardin', 'jardin'])].sitios, ['juego']); return s && this.irA(p, s, { tipo: 'nieve', dur: r.en(50, 100), ev: N }); });
    return this.prueba(L);
  }
  prueba(L) { for (let k = 0; k < 5 && L.length; k++) { const e = this.r.peso(L, q => q[0]); if (e[1]()) return true; L.splice(L.indexOf(e), 1); } return false; }
  aTienda(p, tipo, clases, hueco) { const l = this.C.unidades.filter(u => u.clase === 'tienda' && (!clases || clases.includes(u.oficio.tipo)) && this.abierto(u.id)); if (!l.length) return false; const u = this.r.peso(l, q => 1 / (8 + this.estima(p, this.C.edificios[q.b].portal))), v = this.estima(p, this.C.edificios[u.b].portal); if (v * 2.2 + 12 > hueco) return false; const s = this.enUnidad(u.id, ['cliente']); return s && this.irA(p, s, { tipo, u: u.id, dur: this.r.en(8, 18) }); }
  aJugar(p, ninos, hueco) {
    const Z = this.C.zonas[this.r.de(['jardin', 'plaza', 'jardin', 'parque'])], s = this.libre(Z.sitios, ['banco', 'pie']); if (!s) return false; const v = this.estima(p, s) * 1.3; if (v * 2 + 25 > hueco) return false;
    this.reune(p, ninos, () => { const s2 = s.quien < 0 ? s : this.libre(Z.sitios, ['banco', 'pie']) || s; this.anota(p, 'parque', { n: ninos, zona: Z.clave }); this.irA(p, s2, { tipo: 'parque', zona: Z.clave, dur: Math.min(this.r.en(45, 90), hueco - v * 2), llevo: ninos.slice() }); }); return true;
  }
  aFiesta(p, F, ninos) { const s = this.libre(this.C.zonas.plaza.sitios, ['baile', 'baile', 'pie', 'banco', 'juego']); if (!s) return false; const c = this.proximo(p), tope = Math.min(F.fin, c ? c.ini - (c.ini - this.t < 300 ? 60 : 300) : 1e9); if (tope < this.t + 40) return false; const ir = () => this.irA(p, s.quien < 0 ? s : this.libre(this.C.zonas.plaza.sitios, ['baile', 'pie', 'juego']) || s, { tipo: 'fiesta', ev: F.id, dur: this.r.en(70, 210) * (0.6 + p.soc * 0.7), tope, llevo: p.nino ? null : ninos.slice() }); if (p.nino || !ninos.length) return ir(); this.reune(p, ninos, ir); return true; }
  queda(p, hueco) {
    const t = this.t, r = this.r, C = this.C, l = [...p.amigos].filter(([i, a]) => { const q = this.gente[i]; if (a.a < 0.3 || q.hogar === p.hogar || q.dormido || q.lider >= 0 || q.fraile || q.nino !== p.nino || q.act?.tipo === 'trabajo' && q.act.fin > t + 100) return false; const c = q.agenda.find(x => !x.hecho && x.ini < t + 230 && x.fin > t); return !c && this.cama_h(q) > t + 150 && !(q.act?.llevo?.length); });
    if (!l.length) return false; const [i, a] = r.peso(l, q => q[1].a), q = this.gente[i], ini = Math.ceil((t + r.en(38, 75)) / 10) * 10, h = (ini % DIA) / 60; if (h > 21.7) return false;
    let c; if (!p.nino && (r.si(0.6) || !this.buenTiempo())) { const b = C.bares.filter(u => this.abierto(u)); if (!b.length) return false; const u = r.peso(b, u => 1 / (10 + this.dist(p, C.edificios[C.unidades[u].b].portal) + this.dist(q, C.edificios[C.unidades[u].b].portal))); c = { u, donde: C.unidades[u].nombre }; } else { if (!this.buenTiempo()) return false; const z = r.de(p.nino ? ['plaza', 'jardin', 'parque'] : ['lonja', 'plaza', 'parque']); c = { u: -1, zona: z, donde: C.zonas[z].nombre }; }
    const ev = a.ev; for (const [x, y] of [[p, q], [q, p]]) { x.agenda.push({ tipo: 'cita', ini, fin: ini + 75, con: y.id, ev, ...c }); x.agenda.sort((m, n) => m.ini - n.ini); this.anota(x, 'queda', { con: y.id, donde: c.donde, h: ini, propone: x === p }, ev); const w = x.act; if (w && !w.item && w.tipo !== 'dormir') { const l = Math.max(t + 1, ini - 45); w.tope = Math.min(w.tope ?? 1e9, l); if (w.fin > l) w.fin = l; } }
    if (ev >= 0) this.consecuencia(ev, 'quedan', [p.id, q.id], { donde: c.donde });
    return false; // y ahora, a otra cosa mientras llega la hora
  }

  // ── Revisión periódica de quien está parado en un sitio ───
  revisa(p) {
    const a = p.act, t = this.t, r = this.r, h = this.hora; if (!a) return this.decide(p);
    if (a.tipo === 'reunir') { if (!a.faltan.length || t >= a.fin) { p.act = null; const f = a.luego; f(); if (p.est === 'quieto' && !p.act) this.decide(p); } return; }
    if (a.tipo === 'relevo') { if (t > a.fin) { p.act = null; this.decide(p); } return; }
    const fuera = p.b < 0, L = this.lluvia > 0.25 || this.nevando > 0.6;
    if (fuera && L && !['refugio', 'parada', 'reparar', 'llevar', 'recoger', 'relevo', 'nieve', 'esperan', 'acude'].includes(a.tipo) && !a.ronda && !(this.nevando > 0.6 && this.lluvia < 0.1 && ['juego', 'recreo', 'fiesta', 'tocar'].includes(a.tipo))) return this.seMoja(p, a);
    if (!this.luz) this.aOscuras(p, a);
    if (p.act !== a || p.est !== 'quieto') return;
    if (a.tipo === 'recoger') { const van = []; for (const i of a.item.con) { const k = this.gente[i]; if (k.est === 'quieto' && k.act?.tipo === 'esperan') { if (t - k.act.t0 > 6) this.anota(k, 'espera_adulto', { con: p.id, min: Math.round(t - k.act.t0) }); k.act.tipo = 'acudira'; van.push(i); } } if (van.length) { const v = p.act; return this.reune(p, van, () => { p.act = v; p.est = 'quieto'; }); } const faltan = a.item.con.some(i => this.gente[i].act?.tipo === 'cole' || this.gente[i].act?.tipo === 'recreo' || this.gente[i].viaje?.act.tipo === 'esperan'); if (p.sigue.length && !faltan || t >= a.fin) { a.item.hecho = true; if (p.sigue.length) this.anota(p, 'recoge', { n: p.sigue.slice() }); return this.decide(p); } return; }
    if (a.tipo === 'parque' || a.tipo === 'fiesta') { if (p.sigue.length) { const Z = this.C.zonas[a.zona || 'plaza']; p.cargo = p.sigue.slice(); for (const i of p.cargo) { const k = this.gente[i]; this.sueltaNino(p, k); const s = this.libre(Z.sitios, ['juego', 'pie']); if (s) this.irA(k, s, { tipo: 'juego', fin: 1e9, con: p.id }); else k.act = { tipo: 'juego', t0: t, fin: 1e9, con: p.id }; } } }
    if (a.tipo === 'cole') { if (h > 11.25 && h < 11.65 && !L && p.b >= 0) { const s = this.libre(this.C.zonas.patio.sitios, ['juego', 'banco']); if (s) return this.irA(p, s, { tipo: 'recreo', item: a.item, fin: this.dia * DIA + HM(11.75) }); }
      if (t >= a.fin) { a.item.hecho = true; if (p.loRecoge !== undefined && p.edad < 10) { this.acaba(p); p.act = null; const s = this.libre(this.C.zonas.verja.sitios, ['verja']); if (s) return this.irA(p, s, { tipo: 'esperan', fin: t + 45 }); } return this.decide(p); } return; }
    if (a.tipo === 'recreo') { if (t >= a.fin || L) { return this.irA(p, this.C.sitios[p.pupitre], { tipo: 'cole', item: a.item, fin: a.item.fin }); } }
    if (a.tipo === 'juego' && a.con !== undefined) { const q = this.gente[a.con]; if (q.act?.tipo !== 'parque' && q.act?.tipo !== 'fiesta' && !q.cargo?.includes(p.id)) return this.decide(p); }
    if (['juego', 'recreo', 'nieve', 'fiesta'].includes(a.tipo) && r.si(a.tipo === 'fiesta' ? 0.012 : 0.3)) { const Z = this.C.zonas[p.sitio?.zona]; if (Z) { const l = Z.sitios.filter(i => { const s = this.C.sitios[i]; return s.quien < 0 && (a.tipo === 'fiesta' ? ['baile', 'pie'] : ['juego']).includes(s.tipo) && Math.hypot(s.x - p.x, s.z - p.z) < 6; }); if (l.length) return this.irA(p, this.C.sitios[r.de(l)], { ...a, dur: undefined, fin: a.fin, muda: 1 }); } }
    if (a.tipo === 'nieve' && !p.sitioMuneco && t - a.t0 > 1) this.haceMuneco(p, a);
    if (a.tipo === 'trabajo') { if (a.ronda) { if (t >= a.fin || t >= a.item.fin) return t >= a.item.fin - 6 ? this.finRonda(p, a) : this.sigueRonda(p, a); return; }
      if (p.post?.ronda && t < a.item.fin - 25 && (t > (a.sal ??= t + r.en(4, 12)))) return this.sigueRonda(p, a);
      if (p.post?.escena !== undefined && h > 20 && h < 21.8 && p.sitio.tipo !== 'escena') { const s = this.enUnidad(p.puesto, ['escena']); if (s) return this.irA(p, s, { ...a }); }
      if (t > (a.prox ??= t + r.en(6, 30)) && t < a.fin - 5) this.faena(p, a); }
    if (a.tipo === 'cita' && !a.hay && t > a.item.ini + 38) { const o = this.gente[a.con], viene = o.act?.tipo === 'cita' && o.act.con === p.id && o.viaje; if (viene && t < a.item.ini + 62) a.fin = t + 5; else a.fin = t; }
    if (t >= a.fin) {
      if (a.tipo === 'correr' && a.k > 0 && t < (a.tope ?? 1e9)) { const s = this.libre(this.C.zonas.parque.sitios, ['juego', 'pie']); if (s && !L) return this.irA(p, s, { ...a, dur: 0.2, k: a.k - 1 }); }
      if (a.tipo === 'perro' && a.k > 0 && t < (a.tope ?? 1e9)) { const s = this.libre(this.C.zonas[p.sitio.zona || 'plaza'].sitios, ['pie', 'juego']); if (s && !L) return this.irA(p, s, { ...a, dur: 6, k: a.k - 1 }); }
      if (a.tipo === 'refugio') return this.dejaRefugio(p, a);
      return this.decide(p);
    }
    const c = this.proximo(p); if (c && !['trabajo', 'cole', 'llevar', 'recoger', 'reparar', 'dormir', 'tocar', 'refugio'].includes(a.tipo) && c !== a.item && t >= this.salida(p, c) && !(p.nino && p.loLleva !== undefined && c.tipo === 'cole')) return this.decide(p);
  }
  faena(p, a) { // quien trabaja se mueve por su local: del mostrador al estante, de la barra a la terraza
    a.prox = undefined; if (p.puesto < 0) return; const r = this.r, u = this.C.unidades[p.puesto];
    if (['oficina', 'aulas', 'teatro'].includes(u.clase) ) { if (u.clase === 'oficina' && r.si(0.35)) { const s = this.enUnidad(u.id, ['cliente']); if (s) { this.irA(p, s, { ...a, prox: undefined }); } } else if (u.clase === 'oficina') { const s = p.sitio.tipo !== 'puesto' && this.enUnidad(u.id, ['puesto']); if (s) this.irA(p, s, { ...a, prox: undefined }); } return; }
    if (u.terraza && p.oficio === 'camarería') { const m = u.terraza.map(i => this.C.sitios[i]).filter(s => s.quien >= 0); if (m.length && p.b >= 0) { const s = r.de(m), G = this.C.grafo; return this.irA(p, { id: -1, tipo: 'servir', x: (s.x + G.x[s.nodo]) / 2, z: (s.z + G.z[s.nodo]) / 2, f: 0, b: -1, u: -1, rot: Math.atan2(s.x - G.x[s.nodo], s.z - G.z[s.nodo]), pose: 'pie', nodo: s.nodo }, { ...a, fuera: u.id, prox: this.t + 7, sirve: 1 }); } }
    const s = this.enUnidad(u.id, p.b < 0 ? ['puesto'] : r.si(0.3) ? ['cliente', 'pie'] : ['puesto']) || this.enUnidad(u.id, ['puesto', 'pie', 'cliente']); if (s) this.irA(p, s, { ...a, fuera: p.b < 0 ? u.id : undefined, prox: undefined });
  }

  // ── Rondas: correo, reparto, limpieza, jardines, policía ──
  sigueRonda(p, a) {
    const r = this.r, C = this.C, G = C.grafo, k = p.post.ronda, n0 = p.b >= 0 ? this.puertaDe(C.unidades[p.u]).nodo : p.n; let s, dur;
    if (p.sitio && p.sitio.id < 0 && a.hecho_) (p.ronda ??= []).push(a.hecho_);
    if (k === 'carteria') { if (p.rondaDia !== this.dia) { p.rondaDia = this.dia; p.visto = new Set(); } const l = C.edificios.filter(b => b.id % 2 === p.id % 2 && !p.visto.has(b.id) && b.tipo !== 'casita'); if (!l.length) return this.finRonda(p, a); const b = l.reduce((m, q) => Math.hypot(q.portal.x - G.x[n0], q.portal.z - G.z[n0]) < Math.hypot(m.portal.x - G.x[n0], m.portal.z - G.z[n0]) ? q : m); p.visto.add(b.id); p.portes = (p.portes || 0) + 1; s = this.enPuerta(b); dur = r.en(2, 4); }
    else if (k === 'limpieza') { let n, g = 0; do { n = Math.floor(r() * G.x.length); } while (++g < 60 && (Math.hypot(G.x[n] - G.x[n0], G.z[n] - G.z[n0]) > 16 || G.hol[n] < 0.19 || !C.alcanzable.has(n))); s = this.enNodo(n, p); dur = r.en(7, 14); }
    else if (k === 'policia') { let n, g = 0; do { n = Math.floor(r() * G.x.length); } while (++g < 60 && (Math.hypot(G.x[n] - G.x[n0], G.z[n] - G.z[n0]) > 45 || G.hol[n] < 0.15 || !C.alcanzable.has(n))); s = this.enNodo(n, p); dur = r.en(4, 10); }
    else if (k === 'jardineria') { const Z = C.zonas[r.si(0.75) ? 'parque' : 'jardin']; s = this.libre(Z.sitios, ['pie', 'juego']); dur = r.en(14, 26); }
    else { const l = C.unidades.filter(u => (u.clase === 'tienda' || u.clase === 'bar') && u.id !== p.ultR && this.abierto(u.id)); if (!l.length) return this.finRonda(p, a); const u = r.de(l); p.ultR = u.id; s = this.enUnidad(u.id, ['cliente', 'pie']); dur = r.en(7, 13); if (s) { p.repartos = (p.repartos || 0) + 1; } }
    if (!s) return this.finRonda(p, a);
    this.irA(p, s, { tipo: 'trabajo', ronda: k, item: a.item, dur, tope: a.item.fin });
  }
  finRonda(p, a) { if (p.portes) { this.anota(p, 'cartas', { n: p.portes }); p.portes = 0; } if (p.repartos) { this.anota(p, 'repartos', { n: p.repartos }); p.repartos = 0; } if (this.t >= a.item.fin - 6) { p.act = { tipo: 'trabajo', item: a.item, fin: this.t }; return this.decide(p); } const s = this.enUnidad(p.puesto, ['puesto', 'cliente', 'pie']); if (s) this.irA(p, s, { tipo: 'trabajo', item: a.item, fin: a.item.fin, sal: 1e9 }, p.post.furgo ? {} : {}); else p.act = { tipo: 'trabajo', item: a.item, fin: a.item.fin, sal: 1e9, t0: this.t }; }
  enNodo(n, p) { const w = this.wp(n, -1, p); return { id: -1, tipo: 'calle', x: w.x, z: w.z, f: 0, b: -1, u: -1, rot: this.r.en(-PI, PI), pose: 'pie', nodo: n }; }
  enPuerta(b) { const G = this.C.grafo, n = b.portal.nodo; return { id: -1, tipo: 'portal', x: b.portal.x + 0.05, z: G.z[n] + (b.portal.z - G.z[n]) * 0.45, f: 0, b: -1, u: -1, rot: b.portal.z < G.z[n] ? PI : 0, pose: 'pie', nodo: n }; }

  // ── Encuentros ────────────────────────────────────────────
  lazo(a, b, d) { const x = a.amigos.get(b.id), y = b.amigos.get(a.id); if (!x || !y) return; const antes = x.a; x.a = Math.min(1, x.a + d); y.a = Math.min(1, y.a + d); if (antes < 0.35 && x.a >= 0.35 && x.via !== 'familia') { this.anota(a, 'amigos', { con: b.id }, x.ev); this.anota(b, 'amigos', { con: a.id }, x.ev); if (x.ev >= 0) this.consecuencia(x.ev, 'amigos', [a.id, b.id]); } }
  conoce(a, b, donde, ev) { const l = { a: 0.14, via: donde, t: this.t, ev }; a.amigos.set(b.id, { ...l }); b.amigos.set(a.id, { ...l }); this.stats.conocidos++; this.anota(a, 'conoce', { con: b.id, donde }, ev); this.anota(b, 'conoce', { con: a.id, donde }, ev); if (ev >= 0) this.consecuencia(ev, 'conoce', [a.id, b.id], { donde }); a.animo += 0.04; b.animo += 0.04; }
  habla(a, b, donde, ev, p) { if (a.hogar !== b.hogar || !this.r.si(0.4)) { const l = a.amigos.get(b.id); if (l) this.lazo(a, b, 0.025); else if (Math.abs(a.edad - b.edad) < (a.nino || b.nino ? 5 : 40) && a.nino === b.nino && this.r.si(p * (0.5 + (a.soc + b.soc) / 2))) this.conoce(a, b, donde, ev); else return; } a.con = b.id; b.con = a.id; a.conHasta = b.conHasta = this.t + this.r.en(4, 9); a.ganas = Math.max(0, a.ganas - 0.08); b.ganas = Math.max(0, b.ganas - 0.08); if (a.act && b.act) this.lazoAmigoHablado = 1; }
  convive() {     // cada pocos minutos, quienes comparten lugar pueden hablar
    const M = new Map(), C = this.C;
    for (const p of this.gente) { if (p.dormido || p.conHasta > this.t) continue; let k; if (p.est === 'quieto' && p.act && !['dormir', 'cole'].includes(p.act.tipo)) k = p.b >= 0 ? 'u' + p.u : p.act.tipo === 'refugio' ? 'r' + p.act.ref : p.act.tipo === 'corrillo' ? 'c' + p.act.ref : p.sitio?.terraza !== undefined ? 't' + p.sitio.terraza : p.sitio?.zona ? 'z' + p.sitio.zona : null; else if (p.est === 'tranvia' && p.lider < 0) k = 'v' + p.tranvia; else if (p.est === 'parada') k = 'p' + p.desde; if (k) { const l = M.get(k); l ? l.push(p) : M.set(k, [p]); } }
    for (const [k, l] of M) {
      if (l.length < 2) continue; const n = Math.ceil(l.length / 4);
      for (let q = 0; q < n; q++) {
        const a = this.r.de(l); let c = l.filter(x => x !== a && x.conHasta <= this.t && x.f === a.f); if (k[0] === 'z') c = c.filter(x => Math.hypot(x.x - a.x, x.z - a.z) < 1.7); if (!c.length || a.conHasta > this.t) continue; const b = this.r.de(c);
        const ev = [a, b].map(x => x.act?.ev).find(e => e >= 0) ?? -1, T = k[0]; let donde, prob;
        if (T === 'r') { donde = a.act.donde; prob = 0.4; } else if (T === 'c') { donde = 'el portal, a oscuras'; prob = 0.4; } else if (T === 'v') { donde = 'el tranvía'; prob = 0.05; } else if (T === 'p') { donde = 'la parada de ' + C.tranvia.paradas[a.desde].nombre; prob = 0.06; } else if (T === 't') { donde = 'la terraza de ' + C.unidades[a.sitio.terraza].nombre; prob = 0.06; } else if (T === 'z') { donde = C.zonas[a.sitio.zona].nombre; prob = ev >= 0 ? 0.12 : 0.05; } else { const u = C.unidades[a.u]; donde = u ? (u.clase === 'vivienda' ? 'casa' : u.nombre) : 'la escalera'; prob = !u || u.clase === 'vivienda' ? 0.3 : u.clase === 'bar' ? 0.045 : 0.012; }
        this.habla(a, b, donde, ev, prob);
      }
    }
  }
  cruces() {      // dos conocidos que se cruzan por la calle y van con tiempo se paran
    const g = this._g ??= new Map(); g.clear();
    for (const p of this.gente) if (p.est === 'anda' && p.b < 0 && p.cruzando < 0 && !p.viaje.enPaso && p.lider < 0 && !p.viaje.prisa && !['juego', 'recreo', 'correr', 'refugio', 'nieve', 'fiesta'].includes(p.act.tipo) && !p.act.ronda && this.lluvia < 0.2 && this.t - p.ultCharla > 160) { const k = Math.round(p.x / 1.6) * 1000 + Math.round(p.z / 1.6), o = g.get(k); if (!o) { g.set(k, p); continue; }
      const l = p.amigos.get(o.id); if (!l || o.hogar === p.hogar || l.a < 0.18 || !this.r.si(0.55)) continue; const holg = q => { const c = q.act.item; return !c || c.ini - this.t > this.estima(q, this.lugarDe(c, q)) + 6; }; if (!holg(p) || !holg(o)) continue; if (this.C.superficie(p.x, p.z) === S.PASO || this.C.superficie(o.x, o.z) === S.PASO) continue;
      const m = this.r.en(4, 9); for (const [a, b] of [[p, o], [o, p]]) { a.est = 'charla'; a.con = b.id; a.conHasta = this.t + m; a.ultCharla = this.t; a.v = 0; a.rot = Math.atan2(b.x - a.x, b.z - a.z); this.anota(a, 'charla', { con: b.id, calle: this.C.calleDeNodo[a.n] || 'la calle' }); } this.lazo(p, o, 0.05); }
  }

  // ── Sucesos ───────────────────────────────────────────────
  sucesoActivo(t) { for (let i = this.sucesos.length - 1; i >= 0; i--) { const e = this.sucesos[i]; if (e.tipo === t && e.activo) return e; } return null; }
  sucesoReciente(t) { for (let i = this.sucesos.length - 1; i >= 0; i--) if (this.sucesos[i].tipo === t) return this.sucesos[i].id; return -1; }
  provoca(tipo, dur) {
    const y = this.sucesoActivo(tipo); if (y) { if (tipo === 'lluvia' || tipo === 'nevada' || tipo === 'fiesta') y.fin = this.t; return y; }
    const e = { id: this.sucesos.length, tipo, ini: this.t, fin: this.t + (dur || { lluvia: 150, nevada: 260, fiesta: 330, apagon: 1e9, averia: 1e9 }[tipo]), activo: true, cons: [], cuenta: {} };
    if (tipo === 'averia') { const v = this.tranvias.filter(q => !q.dormido && q.averia == null).sort((a, b) => b.viajeros.length - a.viajeros.length)[0]; if (!v) return null; v.averia = e.id; e.tranvia = v.id; }
    this.sucesos.push(e);
    if (tipo === 'apagon') { this.luz = false; }
    if (tipo === 'apagon' || tipo === 'averia') e.avisa = this.t + 6;
    if (tipo === 'fiesta') { e.pide = 0; }
    return e;
  }
  llamaTecnico(e) {
    const of = e.tipo === 'apagon' ? 'electricidad' : 'mecánica', l = this.gente.filter(p => p.oficio === of && !['conduce', 'bici', 'tranvia'].includes(p.est) && p.lider < 0 && p.act?.tipo !== 'reparar'); if (!l.length) { e.avisa = this.t + 5; return; }
    const p = l.sort((a, b) => (b.act?.tipo === 'trabajo') - (a.act?.tipo === 'trabajo') || (a.dormido - b.dormido))[0]; let s;
    if (e.tipo === 'apagon') { const T = this.C.transformador; s = { id: -1, tipo: 'calle', x: T.x, z: this.C.grafo.z[T.nodo] - 0.3, f: 0, b: -1, u: -1, rot: PI, pose: 'pie', nodo: T.nodo }; }
    else { const v = this.T.veh[e.tranvia]; if (v.v > 0.05) { e.avisa = this.t + 2; return; } const n = this.nodoJunto(v); s = { id: -1, tipo: 'calle', x: this.C.grafo.x[n], z: this.C.grafo.z[n], f: 0, b: -1, u: -1, rot: Math.atan2(v.x - this.C.grafo.x[n], v.z - this.C.grafo.z[n]), pose: 'pie', nodo: n }; }
    const it = p.act?.item; if (p.est === 'anda' && p.b >= 0) { e.avisa = this.t + 1; return; } if (p.dormido) this.anota(p, 'levantan', {}, e.id); if (p.sigue.length) { e.avisa = this.t + 5; return; }
    if (p.act?.tipo === 'dormir') { p.dormido = false; if (p.ultSueno) { p.ultSueno.fin = this.t; (p.suenos ??= []).push({ ini: p.ultSueno.ini, h: (this.t - p.ultSueno.ini) / 60, casa: p.u === p.casa, roto: true }); } }
    p.est = 'quieto'; if (this.irA(p, s, { tipo: 'reparar', que: e.tipo, ev: e.id, dur: this.r.en(24, 40), item: it && it.tipo === 'trabajo' ? it : undefined }, { modo: { m: 'pie' } })) { p.viaje.prisa = true; e.tecnico = p.id; this.anota(p, 'avisan', { que: e.tipo }, e.id); } else e.avisa = this.t + 5;
  }
  nodoJunto(v) { const g = v.ruta[v.k], G = this.C.grafo; const e = (g.enlace ? g.a : g).e, c = g.enlace ? g.a : g, w = e.aceras[(e.eje === 'x' ? c.der[1] : c.der[0]) > 0 ? 1 : 0]; let m = w.na, d = 1e9; for (const n of [w.na, w.nb, ...w.g.map(q => q.n)]) { const q = Math.hypot(G.x[n] - v.x, G.z[n] - v.z); if (q < d) { d = q; m = n; } } return m; }
  repara(p, a) { const e = this.sucesos[a.ev]; if (!e.activo) return; e.activo = false; e.fin = this.t; if (e.tipo === 'apagon') this.luz = true; else this.T.veh[e.tranvia].averia = null; this.anota(p, 'arregla', { que: e.tipo, min: Math.round(this.t - e.ini) }, e.id); this.consecuencia(e.id, 'arregla', [p.id], { min: Math.round(this.t - e.ini) }); p.animo += 0.1; }
  tiempo(dt) {
    const t = this.t; let ll = 0, nv = 0;
    for (let i = Math.max(0, this.sucesos.length - 30); i < this.sucesos.length; i++) { const e = this.sucesos[i]; if (!e.activo) continue; if (e.tipo === 'lluvia') { if (t < e.fin) ll = 1; else if (this.lluvia < 0.05) e.activo = false; } else if (e.tipo === 'nevada') { if (t < e.fin) nv = 1; else if (this.nevando < 0.05) e.activo = false; } else if (e.tipo === 'fiesta') { if (t >= e.fin) e.activo = false; } if (e.avisa && t > e.avisa) { e.avisa = 0; this.llamaTecnico(e); } }
    const va = (a, b, k) => a + Math.max(-k * dt, Math.min(k * dt, b - a));
    this.nubes = va(this.nubes, ll || nv ? 1 : 0, ll || nv ? 0.12 : 0.02); this.lluvia = va(this.lluvia, ll && this.nubes > 0.55 ? 1 : 0, 0.07); this.nevando = va(this.nevando, nv && this.nubes > 0.55 ? 1 : 0, 0.05);
    this.mojado = Math.max(0, Math.min(1, this.mojado + (this.lluvia > 0.1 ? 0.03 : -0.005) * dt)); this.nieve = Math.max(0, Math.min(1, this.nieve + this.nevando * 0.0075 * dt - (this.nevando < 0.1 ? 0.0011 + this.lluvia * 0.01 : 0) * dt));
    const F = this.sucesoActivo('fiesta'); let toc = 0; if (F) { toc = this.C.musicos.filter(s => this.C.sitios[s].quien >= 0 && this.gente[this.C.sitios[s].quien].est === 'quieto').length; if (this.n % 50 === 0) this.llamaMusicos(F, toc); } this.musica = toc;
    if (this.nieve < 0.1 && this.munecos.length && this.n % 100 === 0) this.munecos.length = 0;
    if (this.lluvia > 0.4 && this.n % 40 === 0) this.coladas();
  }
  llamaMusicos(F, toc) { if (this.t > F.fin - 60) return; const van = this.gente.filter(p => p.act?.tipo === 'tocar').length; if (van >= 4) return; const p = this.gente.find(q => q.musico && !F.tocan?.includes(q.id) && (q.est === 'quieto') && !q.sigue.length && !['trabajo', 'cole', 'dormir', 'recoger', 'llevar', 'reparar'].includes(q.act?.tipo)); if (!p) return; const c = this.proximo(p); if (c && c.ini < this.t + 90) return; const s = this.libre(this.C.musicos, ['musico']); if (!s) return; (F.tocan ??= []).push(p.id); this.acaba(p); this.irA(p, s, { tipo: 'tocar', ev: F.id, fin: F.fin }); }
  coladas() {      // la ropa tendida: quien está en casa corre a recogerla; si no hay nadie, se empapa
    const e = this.sucesoActivo('lluvia'); if (!e) return;
    for (const h of this.hogares) if (h.colada === 1) {
      const p = h.gente.map(i => this.gente[i]).find(q => q.u === q.casa && q.est === 'quieto' && !q.nino && q.act && !['dormir', 'colada'].includes(q.act.tipo) && !q.sigue.length), s = p && this.enCasa(p, ['estar']);
      if (s) { h.colada = 3; this.irA(p, s, { tipo: 'colada', que: 'recoger', ev: e.id, fin: this.t + 5, item: p.act.item }); }
      else if (this.mojado > 0.75) { h.colada = 2; h.coladaT = this.t; const l = h.gente.filter(i => !this.gente[i].nino); for (const i of l) this.anota(this.gente[i], 'ropamojada', {}, e.id); this.consecuencia(e.id, 'ropamojada', l); }
    }
  }

  // Lluvia: quien está fuera reacciona según lo que tenga entre manos
  seMoja(p, a) {
    const ev = this.sucesoActivo('lluvia') || this.sucesoActivo('nevada'), id = ev ? ev.id : -1, r = this.r;
    if (a.tipo === 'recreo') return this.irA(p, this.C.sitios[p.pupitre], { tipo: 'cole', item: a.item, fin: a.item.fin });
    if (p.sitio?.tipo === 'terraza') { const u = this.C.unidades[p.sitio.terraza], s = this.enUnidad(u.id, ['mesa', 'barra', 'pie']); this.consecuencia(id, 'terraza', [p.id], { u: u.id }); this.anota(p, 'deja_terraza', { u: u.id, dentro: !!s }, id); if (s && r.si(0.8)) return this.irA(p, s, { ...a, dur: undefined, fin: Math.max(a.fin, this.t + 15), ev: id, dentro: 1 }); }
    if (a.sirve || a.fuera) { const s = this.enUnidad(p.puesto, ['puesto', 'pie']); if (s) return this.irA(p, s, { ...a, fuera: undefined, prox: undefined }); }
    if (a.tipo === 'tocar' || a.tipo === 'fiesta') { if (a.tipo === 'fiesta' && !p.aguanta) { p.aguanta = r.si(0.3) ? id : -2; } if (a.tipo === 'tocar' || p.aguanta === id) return; }
    if (p.cargo?.length) return this.decide(p);
    if (a.tipo === 'juego' && a.con !== undefined) return;
    if (a.tipo === 'cita') { const c = a.item; if (this.refugia(p, id, a)) return; }
    if (this.refugia(p, id, a.tipo === 'espera' ? null : null)) return;
    this.decide(p);
  }
  refugia(p, ev, luego, dem) {
    let m = null, d = 15; for (let i = 0; i < this.C.refugios.length; i++) { const q = this.C.refugios[i], e = Math.abs(q.x - p.x) + Math.abs(q.z - p.z); if (e < d && (q.n || 0) < q.cap) { d = e; m = i; } } if (m === null) return false;
    const q = this.C.refugios[m], k = q.n || 0; q.n = k + 1; const o = [0, .42, -.42, .84, -.84, 1.2, -1.2][k % 7], G = this.C.grafo;
    const s = { id: -1, tipo: 'refugio', x: q.x + (q.eje === 'z' ? 0 : o), z: q.z + (q.eje === 'z' ? o : 0), f: 0, b: -1, u: -1, rot: q.pared ? (q.pared === 'S' ? 0 : PI) : this.r.en(-PI, PI), pose: 'pie', nodo: q.nodo };
    if (this.irA(p, s, { tipo: 'refugio', ref: m, donde: q.nombre, ev, dur: this.r.en(22, 60), luego })) { p.viaje.demRef = dem; p.act.dem = dem; return true; } q.n--; return false;
  }
  dejaRefugio(p, a) {
    if (!a.libre) { a.libre = 1; this.C.refugios[a.ref].n--; } const L = a.luego, e = this.t - a.t0; const dem = a.dem || {}; dem.lluvia = { m: (dem.lluvia?.m || 0) + e, ev: a.ev };
    if (L && L.s && (L.s.quien < 0 || L.s.quien === p.id) && (!L.act.item || L.act.item.fin > this.t + 8)) { p.act = null; if (this.irA(p, L.s, L.act, { dem, fuerza: 1 })) return; }
    if (L && L.act?.item && !L.act.item.hecho) { p.act = null; this.cumple(p, L.act.item); if (p.viaje) Object.assign(p.viaje.dem, dem); return; }
    this.decide(p);
  }
  caminaMojado(p) {  // iba andando y empieza a llover
    const e = this.sucesoActivo('lluvia'); if (!e || p.evL === e.id || this.lluvia < 0.3) return; p.evL = e.id; if (p.paraguas) { this.consecuencia(e.id, 'paraguas', [p.id]); return; }
    if (p.act.ronda || p.act.tipo === 'reparar') { p.paraguas = true; return; } const V = p.viaje, T = V.tramos[V.k]; if (T.m !== 'pie' || p.cruzando >= 0 || p.sigue.length > 2) return;
    const it = V.act.item, holg = it ? it.ini - this.t - this.estima(p, this.lugarDe(it, p)) : 60, cerca = V.tramos.length === 1 && T.w.length - V.i < 5;
    if (!cerca && this.r.si(holg > 15 ? 0.85 : 0.45) && V.act.tipo !== 'refugio') { const L = { s: V.s, act: V.act }, d = V.dem; if (this.refugia(p, e.id, L, d)) return; }
    this.anota(p, 'corre_lluvia', {}, e.id); this.consecuencia(e.id, 'corre', [p.id]); V.prisa = true;
  }
  // Apagón: cada cual según lo que dependía del enchufe
  aOscuras(p, a) {
    const e = this.sucesoActivo('apagon'); if (!e || p.evA === e.id) return; if (this.t - e.ini < 1 + (p.id % 7)) return; p.evA = e.id; const r = this.r, C = this.C, noche = this.hora > 20 || this.hora < 7.5;
    if (a.tipo === 'dormir') return; const u = p.u >= 0 ? C.unidades[p.u] : null;
    if (a.tipo === 'trabajo' && (u?.clase === 'oficina' || p.oficio === 'teletrabajo')) { this.anota(p, 'sinordenador', {}, e.id); this.consecuencia(e.id, 'ordenador', [p.id]); if (r.si(0.7)) { const s = p.oficio !== 'teletrabajo' && this.corrillo(p, e); if (s) { p.act.item = undefined; p.vuelve = a.item; return; } } return; }
    if (['tele', 'cena', 'casa', 'cocinar', 'leer', 'limpiar'].includes(a.tipo) && p.u === p.casa && !p.nino) { this.anota(p, a.tipo === 'tele' ? 'sintele' : 'velas', {}, e.id); this.consecuencia(e.id, a.tipo === 'tele' ? 'tele' : 'velas', [p.id]); if (r.si(noche ? 0.45 : 0.3) && this.hora > 8 && this.buenTiempo()) this.corrillo(p, e); }
    if (a.tipo === 'teatro') { this.anota(p, 'funcion', {}, e.id); this.consecuencia(e.id, 'teatro', [p.id]); a.fin = this.t + 5; }
  }
  corrillo(p, e) { const b = p.b >= 0 ? this.C.edificios[p.b] : null; if (!b || b.tipo === 'monasterio') return false; const G = this.C.grafo, n = b.portal.nodo; b.cor = ((b.cor || 0) + 1) % 7; const o = [0.4, 0.75, -0.35, 1.1, 1.45, 0.05, -0.7][b.cor], g = b.portal.z - G.z[n]; const s = { id: -1, tipo: 'portal', x: G.x[n] + o, z: G.z[n] + (b.cor % 2 ? -0.12 : 0.2) * Math.sign(g || 1), f: 0, b: -1, u: -1, rot: this.r.en(-PI, PI), pose: 'pie', nodo: n }; return this.irA(p, s, { tipo: 'corrillo', ev: e.id, ref: b.id, dur: this.r.en(18, 45), item: p.act.item && p.act.item.tipo === 'trabajo' ? p.act.item : undefined }); }
  haceMuneco(p, a) { const Z = p.sitio?.zona, l = this.gente.filter(q => q.act?.tipo === 'nieve' && q.sitio?.zona === Z && q.est === 'quieto'); if (l.length < 2 || !this.r.si(0.05) || this.munecos.filter(m => m.zona === Z).length > 3) return; const s = this.libre(this.C.zonas[Z].sitios, ['pie'], p); if (!s) return; const G = l.slice(0, 3).map(q => q.id); this.munecos.push({ x: s.x, z: s.z, zona: Z, rot: s.rot, t: this.t, por: G }); s.quien = 9999; for (const i of G) this.anota(this.gente[i], 'muneco', { con: G.filter(j => j !== i), zona: Z }, a.ev); this.consecuencia(a.ev, 'muneco', G, { zona: Z }); for (const i of G) for (const j of G) if (i < j && !this.gente[i].amigos.has(j)) this.conoce(this.gente[i], this.gente[j], this.C.zonas[Z].nombre, a.ev); }
  resbala(p) { const e = this.sucesoReciente('nevada'); if (e < 0) return; p.ultRes = this.t; p.caido = this.t + 3; p.est = 'charla'; p.con = -1; p.conHasta = this.t + 3; p.v = 0; const q = this.gente.find(o => o !== p && o.b < 0 && (o.est === 'anda' || o.est === 'quieto') && o.cruzando < 0 && !o.nino && Math.hypot(o.x - p.x, o.z - p.z) < 2.6); this.anota(p, 'resbala', { ayuda: q?.id ?? -1 }, e); this.consecuencia(e, 'resbala', q ? [p.id, q.id] : [p.id]); if (q) { this.anota(q, 'ayuda', { con: p.id }, e); if (!p.amigos.has(q.id)) this.conoce(p, q, 'un resbalón en ' + (this.C.calleDeNodo[p.n] || 'la calle'), e); else this.lazo(p, q, 0.08); } }
  convocaGatos(p) { let n = 0; for (const g of this.gatos) if (Math.hypot(g.x - p.x, g.z - p.z) < 34) { g.llama = { x: p.x + this.r.en(-0.8, 0.8), z: p.z + this.r.en(0.3, 0.9), hasta: this.t + 24 }; n++; } p.act.ngatos = n; }

  // ── Un paso de simulación ─────────────────────────────────
  paso() {
    const dt = DT; this.n++; this.t = Math.round((this.t + dt) * 10) / 10; const n = this.n, t = this.t;
    this.tiempo(dt); this.T.paso(dt);
    const G = this.gente;
    for (const p of G) {
      if (p.soltar.length) this.sueltaPasos(p);
      if (p.lider >= 0) continue;
      switch (p.est) {
        case 'anda': if (this.lluvia > 0.3 && p.b < 0) this.caminaMojado(p); if (p.est === 'anda') this.anda(p, dt); if (this.nieve > 0.3 && p.b < 0 && p.cruzando < 0 && p.est === 'anda' && !p.sigue.length && this.r.si(0.00008) && t - (p.ultRes || -999) > 200) this.resbala(p); break;
        case 'parada': this.anda(p, dt); break;
        case 'charla': this.demora(p, 'charla', dt); if (t >= p.conHasta) { p.est = 'anda'; p.con = -1; } break;
        case 'quieto': if ((n + p.id) % 10 === 0) this.revisa(p); if (p.con >= 0 && t > p.conHasta) p.con = -1; break;
        case 'tranvia': { const v = this.tranvias[this.tranvias.findIndex(q => q.id === p.tranvia)]; const o = {}; const k = v.conductor === p.id ? 0.35 : 0.9 + (p.asiento % 11) * 0.4; this.T.punto(v, k, o); const lado = v.conductor === p.id ? 0 : p.asiento % 2 ? 0.2 : -0.2; p.x = o.x + Math.cos(o.a) * lado; p.z = o.z - Math.sin(o.a) * lado; p.rot = o.a; this.monta(p); for (const i of p.sigue) { const q = G[i], k2 = 0.9 + (v.viajeros.indexOf(i) % 11) * 0.4; this.T.punto(v, k2, o); q.x = o.x; q.z = o.z; q.rot = o.a; q.est = 'tranvia'; this.monta(q); } if (v.averia != null || v.sinluz != null) this.demora(p, v.averia != null ? 'averia' : 'apagon', dt, v.averia ?? v.sinluz); break; }
        case 'conduce': case 'bici': { const v = this.T.veh[p.veh]; p.x = v.x; p.z = v.z; p.rot = v.rot; p.b = -1; p.u = -1; if (v.v < 0.05) this.demora(p, 'trafico', dt); for (const i of p.sigue) { G[i].x = v.x; G[i].z = v.z; G[i].rot = v.rot; G[i].b = -1; G[i].u = -1; G[i].est = 'conduce'; G[i].veh = v.id; } break; }
      }
      if (p.sigue.length && p.est !== 'tranvia' && p.est !== 'conduce') this.colocaSeguidores(p);
      if (p.bici >= 0) { const v = this.T.veh[p.bici]; if (v.ocupado === p.id && v.estado === 'aparcado' && p.b < 0 && p.est === 'anda' && p.viaje?.modo === 'bici') { v.llevada = p.id; v.b = -1; v.x = p.x + Math.cos(p.rot) * 0.2; v.z = p.z - Math.sin(p.rot) * 0.2; v.rot = p.rot; } }
    }
    if (n % 3 === 0) this.cruces();
    if (n % 40 === 0) this.convive();
    if (n % 10 === 0) { for (const p of G) { p.ganas = Math.min(1, p.ganas + 0.0012); p.mojado = Math.max(0, p.mojado - (p.b >= 0 ? 0.03 : 0.004)); p.hambre = Math.min(1, p.hambre + 0.0028); } }
    pasoGatos(this, dt);
  }
}
