// Vecinos: hogares, oficios, horarios, amistades y carácter
import { ELLAS, ELLOS, APELLIDOS } from './nombres.js';
import { azar } from './azar.js';

const LV = [0, 1, 2, 3, 4], LS = [0, 1, 2, 3, 4, 5], TODOS = [0, 1, 2, 3, 4, 5, 6];
const PIEL = [[.93, .76, .63], [.88, .69, .55], [.8, .6, .46], [.95, .8, .69], [.62, .44, .33], [.46, .32, .24]];
const PELO = [[.17, .12, .1], [.26, .17, .12], [.38, .25, .16], [.55, .39, .22], [.7, .55, .34], [.45, .2, .12]];
const CANAS = [[.8, .79, .76], [.66, .65, .63], [.9, .89, .86]];
const ROPA = [[.63, .27, .2], [.2, .3, .42], [.76, .58, .28], [.33, .42, .31], [.85, .8, .7], [.48, .32, .38], [.28, .42, .46], [.72, .43, .3], [.38, .33, .3], [.82, .68, .6], [.55, .6, .55], [.56, .18, .24], [.9, .74, .4], [.42, .5, .63]];
const BAJO = [[.2, .22, .28], [.29, .27, .25], [.36, .3, .24], [.24, .28, .36], [.45, .4, .33], [.15, .15, .17]];

export function crearGente(C, total = 300) {
  const r = azar('gente·' + C.semilla);
  const gente = [], hogares = [];
  const usados = new Set();
  const nombre = g => { for (let k = 0; ; k++) { const n = r.de(g === 'f' ? ELLAS : ELLOS); if (!usados.has(n) || k > 60) { usados.add(n); if (usados.size > 170) usados.clear(); return n; } } };
  const alta = (h, edad, g, a1, a2) => {
    const mayor = edad >= 66, nino = edad < 18;
    const p = {
      id: gente.length, nombre: nombre(g), ape: a1 + ' ' + a2, a1, a2, g, edad, hogar: h.id, casa: h.unidad, nino, mayor, oficio: '', turnos: [], puesto: -1,
      soc: r.en(0.15, 1), madruga: r.en(-1, 1), despiste: r() ** 2, prudente: r.si(0.35), aficiones: r.mezcla(['leer', 'correr', 'gatos', 'bares', 'naturaleza', 'teatro', 'historia', 'cocina', 'plantas', 'tele']).slice(0, 3),
      musico: null, perro: null, bici: false, amigos: new Map(),
      vel: (nino ? (edad < 7 ? 1.45 : 1.7) : mayor ? r.en(1.15, 1.45) : r.en(1.6, 1.95)),
      ta: nino ? 0.5 + edad / 17 * 0.42 : r.en(0.93, 1.07), piel: r.de(PIEL.slice(0, r.si(0.8) ? 4 : 6)), pelo: mayor || (edad > 55 && r.si(0.5)) ? r.de(CANAS) : r.de(PELO), alto: r.de(ROPA), bajo: r.de(BAJO), melena: g === 'f' ? r.si(0.75) : r.si(0.08), calvo: g === 'm' && edad > 40 && r.si(0.3), falda: g === 'f' && r.si(0.3), gorro: r.de(ROPA), parag: r.de(ROPA),
      dx: r.en(-1, 1), dz: r.en(-1, 1),
    };
    gente.push(p); h.gente.push(p.id); return p;
  };
  const hogar = (unidad, tipo) => { const h = { id: hogares.length, unidad, tipo, gente: [], despensa: r.en(0.35, 1), colada: 0, coladaT: 0, coche: -1 }; hogares.push(h); C.unidades[unidad].hogar = h.id; return h; };
  const ap = () => r.de(APELLIDOS);

  // ── Convento ──
  const conv = C.unidades.find(u => u.clase === 'convento');
  { const h = hogar(conv.id, 'convento'); for (let k = 0; k < 6; k++) { const p = alta(h, r.ent(38, 79), 'm', ap(), ap()); p.fraile = true; p.alto = [.13, .12, .13]; p.bajo = [.13, .12, .13]; p.falda = true; p.mayor = p.edad > 66; } conv.camas(6); }

  // ── Hogares ──
  const TIPOS = [['familia', 4, 4.2], ['familia', 3, 3], ['familia', 5, 1.6], ['pareja', 2, 3.2], ['mayores', 2, 2.2], ['solo', 1, 1.8], ['viudo', 1, 1.4], ['mono', 2, 0.8], ['mono', 3, 0.7], ['piso', 3, 1.3], ['abuelos', 5, 0.9]];
  const viv = r.mezcla(C.unidades.filter(u => u.clase === 'vivienda'));
  let ninos = 0;
  for (let k = 0; k < viv.length && gente.length < total; k++) {
    const falta = total - gente.length, media = falta / Math.max(1, (viv.length - k) * 0.96);
    let c = TIPOS.filter(t => t[1] <= falta && (ninos < 56 || !['familia', 'mono', 'abuelos'].includes(t[0])));
    let [tipo, n] = r.peso(c, t => t[2] * Math.exp(-((t[1] - media) ** 2) / 4));
    const u = viv[k], h = hogar(u.id, tipo), a = ap(), b = ap(), c2 = ap(), d = ap();
    const nn = q => { q = Math.min(q, 58 - ninos); ninos += Math.max(0, q); return q; };
    const g1 = r.si(0.5) ? 'f' : 'm', g2 = r.si(0.94) ? (g1 === 'f' ? 'm' : 'f') : g1;
    if (tipo === 'familia' || tipo === 'abuelos') {
      const e = r.ent(31, 51); const p1 = alta(h, e, g1, a, b), p2 = alta(h, e + r.ent(-3, 3), g2, c2, d); h.pareja = [p1.id, p2.id];
      const m = nn(n - (tipo === 'abuelos' ? 3 : 2)); for (let q = 0; q < m; q++) alta(h, Math.max(3, Math.min(17, e - r.ent(27, 34) - q * 2 + 1)), r.si(0.5) ? 'f' : 'm', a, c2);
      if (tipo === 'abuelos') alta(h, e + r.ent(26, 32), r.si(0.7) ? 'f' : 'm', r.si(0.5) ? a : c2, ap());
    } else if (tipo === 'mono') { const e = r.ent(32, 50); alta(h, e, r.si(0.75) ? 'f' : 'm', a, b); const m = nn(n - 1); for (let q = 0; q < m; q++) alta(h, Math.max(4, Math.min(17, e - r.ent(27, 33) - q * 2)), r.si(0.5) ? 'f' : 'm', c2, a); }
    else if (tipo === 'pareja') { const e = r.ent(25, 62); const p1 = alta(h, e, g1, a, b), p2 = alta(h, e + r.ent(-4, 4), g2, c2, d); h.pareja = [p1.id, p2.id]; }
    else if (tipo === 'mayores') { const e = r.ent(67, 84); const p1 = alta(h, e, 'f', a, b), p2 = alta(h, e + r.ent(-2, 4), 'm', c2, d); h.pareja = [p1.id, p2.id]; }
    else if (tipo === 'solo') alta(h, r.ent(24, 62), g1, a, b);
    else if (tipo === 'viudo') alta(h, r.ent(68, 88), r.si(0.7) ? 'f' : 'm', a, b);
    else for (let q = 0; q < 3; q++) alta(h, r.ent(21, 29), r.si(0.5) ? 'f' : 'm', ap(), ap());
    u.camas(h.gente.length, !!h.pareja);
  }
  // Camas
  for (const h of hogares) { const l = C.unidades[h.unidad].sitios.filter(s => C.sitios[s].tipo === 'cama'); h.gente.forEach((id, k) => { gente[id].cama = l[k]; C.sitios[l[k]].duenno = id; }); }

  // ── Oficios ──
  const ocupa = [], U = f => C.unidades.filter(f);
  const post = (oficio, u, tramos, dias = LV, flex = false, extra = {}) => ocupa.push({ oficio, u: u.id, turnos: tramos.map(([i, f]) => ({ i, f, dias })), flex, ...extra });
  for (const id of C.bares) { const u = C.unidades[id], ab = r.de([7, 7.5, 8]); const libra = r.mezcla(TODOS); const dias = k => TODOS.filter(d => d !== libra[k]); post('camarería', u, [[ab, 15]], dias(0)); post('cocina', u, [[12, 16.5], [20, 23]], dias(1)); post('camarería', u, [[15, 23.7]], dias(2)); if (u.terraza) post('camarería', u, [[17.5, 24]], dias(3), false, { opc: 1 }); }
  for (const u of U(q => q.clase === 'tienda')) { const o = u.oficio; if (o.partida) { for (let k = 0; k < (o.tipo === 'pan' ? 2 : 1); k++) { post(o.quien, u, [[o.abre, 14], [17, 20.3]], LV); ocupa[ocupa.length - 1].turnos.push({ i: o.abre + 0.5, f: 14, dias: [5] }); } } else { post(o.quien, u, [[o.abre, 14.7]], LS, true); post(o.quien, u, [[14.5, 20.6]], o.tipo === 'correos' ? LV : LS); if (o.quien === 'supermercado') { post(o.quien, u, [[o.abre, 15]], LS, true); post(o.quien, u, [[14.7, 21]], LS); } } }
  for (const b of C.oficinas) for (const id of b.unidades) { const u = C.unidades[id]; for (let k = 0; k < 6; k++) { const o = b.nombre.startsWith('Gestor') ? 'gestoría' : b.nombre.startsWith('Est') ? 'arquitectura' : 'seguros'; if (k < 2) post(o, u, [[9.3, 13.6]], LV, true); else if (k < 4) post(o, u, [[8.5, 14.75]]); else post(o, u, [[9, 14], [15.3, 18.2]]); } }
  for (const id of C.ayto.unidades) for (let k = 0; k < 4; k++) post(C.unidades[id].piso ? (k ? 'urbanismo' : 'alcaldía') : 'registro', C.unidades[id], [[8.5, 14.6]], LV, k === 1);
  for (let k = 0; k < 4; k++) post('policía', C.unidades[C.ayto.unidades[0]], [k < 2 ? [7.5, 15] : [15, 22.8]], k % 2 ? TODOS.filter(d => d !== 2) : TODOS.filter(d => d !== 5), false, { ronda: 'policia' });
  for (const id of C.cole.unidades) for (const a of [0, 1]) post('magisterio', C.unidades[id], [[8.8, 14.5]], LV, true, { aula: C.unidades[id].piso * 2 + a });
  post('conserjería', C.unidades[C.cole.unidades[0]], [[8.3, 15]]);
  const B0 = C.unidades[C.biblio.unidades[0]], B1 = C.unidades[C.biblio.unidades[1]]; post('biblioteca', B0, [[9.5, 14.5]], LS, true); post('biblioteca', B0, [[14.3, 20.6]]); post('biblioteca', B1, [[10, 14], [16, 19]]);
  const T0 = C.unidades[C.coliseo.unidades[0]]; for (let k = 0; k < 4; k++) post('teatro', T0, [[k ? 17.5 : 17, 22.2]], [2, 3, 4, 5, 6], false, { escena: k });
  for (const id of C.salud.unidades) { const u = C.unidades[id]; post('medicina', u, [[8.5, 14.7]], LV); post('enfermería', u, [[8.3, 14.5]], LV, true); post('medicina', u, [[14.3, 20.5]]); post('enfermería', u, [[14.3, 20.5]]); }
  const Ta = C.unidades[C.taller.unidades[0]]; post('mecánica', Ta, [[8, 15]], LS); post('mecánica', Ta, [[15, 22]], LS); post('electricidad', Ta, [[8, 15]], LS); post('electricidad', Ta, [[14, 21]], LS); for (let k = 0; k < 3; k++) post('limpieza', Ta, [[k < 2 ? 7 : 15, k < 2 ? 14 : 21.5]], k ? LS : TODOS, false, { ronda: 'limpieza' });
  const Vi = C.unidades[C.casita.unidades[0]]; for (let k = 0; k < 3; k++) post('jardinería', Vi, [[8 + k * 0.5, 14.5 + k * 0.5]], LS, k === 0, { ronda: 'jardineria' });
  const Mu = U(q => q.clase === 'museo')[0], Bi = U(q => q.clase === 'biblioteca_real')[0], Ba = U(q => q.clase === 'basilica')[0];
  post('guía', Mu, [[9.7, 14.2]], [1, 2, 3, 4, 5, 6], true); post('guía', Mu, [[14, 18.7]], [1, 2, 3, 4, 5, 6]); post('restauración', Mu, [[9, 14.5]]); post('archivo', Bi, [[9, 14.5]]); post('archivo', Bi, [[14, 19]]);
  for (let k = 0; k < 8; k++) post('tranvía', C.unidades[C.taller.unidades[0]], [k % 2 ? [15.3, 23.8] : [6.7, 15.3]], TODOS.filter(d => d !== 7), false, { tranvia: k >> 1 });
  const Sup = U(q => q.oficio?.quien === 'supermercado')[0] || Ta, Cor = U(q => q.oficio?.quien === 'correos')[0] || Ta;
  for (let k = 0; k < 4; k++) post('reparto', k % 2 ? Ta : Sup, [[7.4 + k * 0.6, 14.4 + k * 0.4]], LS, false, { ronda: 'reparto', furgo: true });
  for (let k = 0; k < 2; k++) post('cartería', Cor, [[8.5, 14.5]], LV, true, { ronda: 'carteria' });

  const cx = u => { const b = C.edificios[C.unidades[u].b]; return [b.cx, b.cz]; };
  const adultos = r.mezcla(gente.filter(p => p.edad >= 21 && p.edad <= 65 && !p.fraile));
  // quien cuida de niños pequeños elige primero un horario compatible
  const cuida = new Set(); for (const h of hogares) if (h.gente.some(q => gente[q].edad < 10)) { const a = h.gente.map(q => gente[q]).filter(q => q.edad >= 21 && q.edad <= 65), ab = h.gente.some(q => gente[q].edad > 65); if (a.length && !ab) cuida.add(r.de(a).id); }
  adultos.sort((a, b) => cuida.has(b.id) - cuida.has(a.id));
  const pend = ocupa.filter(o => !o.opc).concat(ocupa.filter(o => o.opc));
  // Primero los puestos que hacen falta para que el pueblo funcione
  const clave = o => o.tranvia !== undefined || ['mecánica', 'electricidad', 'magisterio', 'camarería'].includes(o.oficio);
  const vacantes = pend.filter(clave).concat(r.mezcla(pend.filter(o => !clave(o))));
  const dar = (p, o) => { p.oficio = o.oficio; p.puesto = o.u; p.turnos = o.turnos; p.post = o; C.unidades[o.u].plantilla.push(p.id); vacantes.splice(vacantes.indexOf(o), 1); };
  const dist = (p, o) => { const a = cx(p.casa), b = cx(o.u); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); };
  for (const p of adultos) if (cuida.has(p.id)) { const l = vacantes.filter(o => o.flex); if (l.length && r.si(0.72)) dar(p, r.peso(l, o => 1 / (12 + dist(p, o)))); else { p.oficio = r.si(0.6) ? 'teletrabajo' : 'casa'; p.cuida = true; } }
  const resto = adultos.filter(p => !p.oficio), nv = vacantes.length;
  for (const o of vacantes.slice()) { const l = resto.filter(p => !p.oficio); if (!l.length) break; dar(r.peso(l, p => 1 / (10 + dist(p, o)) ** 1.4), o); }
  for (const p of resto) if (!p.oficio) { const j = p.edad < 27; p.oficio = r.peso(['teletrabajo', 'paro', 'estudios'], q => ({ teletrabajo: 3, paro: 1, estudios: j ? 5 : 0.6 })[q]); }
  for (const p of gente) {
    if (p.fraile) { p.oficio = 'fraile'; p.puesto = conv.id; p.turnos = [{ i: 9.5, f: 13, dias: LS }]; }
    else if (p.mayor) p.oficio = 'jubilación'; else if (p.nino) { p.oficio = 'cole'; }
    if (p.oficio === 'teletrabajo') p.turnos = [{ i: r.en(8.7, 9.6), f: 14, dias: LV }, { i: 15.6, f: r.en(17, 18.5), dias: LV }];
    if (p.oficio === 'estudios') p.turnos = [{ i: 10, f: r.en(12.5, 13.8), dias: LV }];
  }
  // Pupitre fijo por edad
  const aulas = {}; for (const id of C.cole.unidades) for (const s of C.unidades[id].sitios) { const q = C.sitios[s]; if (q.tipo === 'pupitre') (aulas[q.aula] ??= []).push(s); }
  const cole = gente.filter(p => p.nino).sort((a, b) => a.edad - b.edad || a.id - b.id); cole.forEach((p, k) => { const a = Math.floor(k * 4 / cole.length); p.aula = a; p.pupitre = aulas[a].shift(); if (p.pupitre === undefined) p.pupitre = Object.values(aulas).flat().pop(); C.sitios[p.pupitre].duenno = p.id; });

  // ── Amistades de partida ──
  const lazo = (a, b, v, via) => { if (a === b || gente[a].amigos.has(b)) return; gente[a].amigos.set(b, { a: v, via, t: -1, ev: -1 }); gente[b].amigos.set(a, { a: v, via, t: -1, ev: -1 }); };
  for (const h of hogares) for (const a of h.gente) for (const b of h.gente) if (a < b) lazo(a, b, 1, h.tipo === 'piso' ? 'compañeros de piso' : h.tipo === 'convento' ? 'convento' : 'familia');
  for (const u of C.unidades) for (const a of u.plantilla) for (const b of u.plantilla) if (a < b) lazo(a, b, r.en(0.25, 0.6), 'trabajo');
  for (const b of C.edificios) { const v = b.unidades.map(u => C.unidades[u].hogar).filter(h => h >= 0).flatMap(h => hogares[h].gente); for (const a of v) for (const c of v) if (a < c && r.si(0.55)) lazo(a, c, r.en(0.1, 0.4), 'vecindad'); }
  const nf = gente.map(p => 1 + Math.round(p.soc * 3.5));
  for (const p of gente) for (let k = 0; k < nf[p.id]; k++) { const l = gente.filter(q => q.id !== p.id && q.hogar !== p.hogar && Math.abs(q.edad - p.edad) < (p.nino ? 3 : 14) && q.nino === p.nino && !p.amigos.has(q.id)); if (l.length) lazo(p.id, r.de(l).id, r.en(0.4, 0.85), p.nino ? 'colegio' : 'amistad de siempre'); }

  // ── Coches, bicis, perros, música ──
  const conCoche = r.mezcla(hogares.filter(h => h.tipo !== 'convento' && h.gente.some(q => gente[q].edad > 24 && gente[q].edad < 76))).slice(0, 40);
  conCoche.forEach(h => { h.quiereCoche = true; h.conductor = h.gente.find(q => gente[q].edad > 24 && gente[q].edad < 76); });
  for (const p of r.mezcla(gente.filter(q => q.edad > 11 && q.edad < 60 && !q.fraile && !q.post?.furgo)).slice(0, 34)) p.bici = true;
  const perros = 'Bruma Canela Roque Tizón Lola Pizarra Truco Nube Pipo Chispa Greco Tana Boli Kira Luna Duque'.split(' ');
  r.mezcla(hogares.filter(h => h.tipo !== 'convento' && h.gente.some(q => !gente[q].nino))).slice(0, 16).forEach((h, k) => { const p = gente[r.de(h.gente.filter(q => !gente[q].nino))]; p.perro = { nombre: perros[k], color: r.de([[.35, .22, .14], [.75, .6, .4], [.15, .14, .14], [.85, .8, .72], [.55, .4, .28]]), ta: r.en(0.7, 1.15) }; h.perro = p.id; });
  r.mezcla(gente.filter(q => q.edad > 16 && q.edad < 72 && !q.fraile && q.post?.tranvia === undefined)).slice(0, 9).forEach((p, k) => p.musico = ['guitarra', 'acordeón', 'clarinete', 'tambor', 'trompeta', 'guitarra', 'dulzaina', 'violín', 'tambor'][k]);
  return { gente, hogares, vacantes: vacantes.length };
}
