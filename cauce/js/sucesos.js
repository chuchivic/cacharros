// Lo que pasa y merece contarse: lagos que nacen y mueren, derrumbes, saltos de agua, atajos del río.
import { N, NC } from './nucleo.js';
import { rumbo } from './nombres.js';
import { ruido as bulto } from './azar.js';

/**
 * Un derrumbe de verdad: de una ladera pasada de pendiente se desprende una cuña
 * y se para en el fondo del valle. Conserva el volumen al céntimo.
 */
export function derrumbe(v, forzado = -1) {
  const { b, L, T, P, esMar, coraza } = v, r = v.rnd;
  for (let intento = 0; intento < (forzado >= 0 ? 1 : 30); intento++) {
    const i = forzado >= 0 ? forzado : ((6 + r() * (N - 12)) | 0) * N + ((6 + r() * (N - 12)) | 0);
    if (P[i] > 0 || esMar[i]) continue;
    const x0 = i % N, y0 = (i / N) | 0, z0 = b[i];
    // ¿Cuánto sube la ladera en 7 celdas?
    let mejor = 0, dx = 0, dy = 0;
    for (let a = 0; a < 16; a++) {
      const cx = Math.cos(a * 0.3927), cy = Math.sin(a * 0.3927);
      const X = Math.round(x0 + cx * 7), Y = Math.round(y0 + cy * 7);
      if (X < 2 || Y < 2 || X > N - 3 || Y > N - 3) continue;
      const s = (b[Y * N + X] - z0) / 7;
      if (s > mejor) { mejor = s; dx = cx; dy = cy; }
    }
    const dureza = v.tablaDura[v.capa(i)];
    if (forzado < 0 && mejor < 1.12 + 0.5 * dureza + 0.3 * T[i]) continue;
    if (forzado < 0 && r() > 0.35) continue;
    // La cicatriz es una cuchara: se va todo lo que asoma por encima de una superficie curva y rugosa
    const tan = Math.min(0.8, mejor * 0.72), pila = [i], visto = new Set(pila), quita = []; let vol = 0;
    for (let n = 0; n < pila.length && quita.length < 420; n++) {      // en anchura: la cuña crece compacta
      const c = pila[n], x = c % N, y = (c / N) | 0, rx = x - x0, ry = y - y0;
      const al = rx * dx + ry * dy, lat = Math.abs(rx * dy - ry * dx);
      const ru = bulto(x * 0.17, y * 0.17, v.derrumbes + 5); if (rx * rx + ry * ry > 90 + 210 * ru) continue;
      const plano = z0 + Math.max(0, al) * tan + lat * lat * 0.05 + ru * 1.8 - 0.9 + bulto(x * 0.5, y * 0.5, 3) * 0.8;
      const e = b[c] - plano;
      if (c !== i && (e < 0.15 || P[c] > 0)) continue;
      if (e > 0) { const q = Math.min(e, 9); quita.push([c, q]); vol += q; }
      for (const d of [1, -1, N, -N]) { const j = c + d, X = j % N, Y = (j / N) | 0; if (!visto.has(j) && X > 1 && Y > 1 && X < N - 2 && Y < N - 2) { visto.add(j); pila.push(j); } }
    }
    if (vol < 45) continue;
    // Rueda hasta el fondo
    let f = i;
    for (let k = 0; k < 60; k++) {
      let m = b[f], g = -1;
      for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) { const j = f + yy * N + xx; if (j < 0 || j >= NC) continue; const X = j % N; if (Math.abs(X - f % N) > 2) continue; if (b[j] < m - 0.12 * Math.hypot(xx, yy)) { m = b[j]; g = j; } }
      if (g < 0) break; f = g;
    }
    const fx = f % N, fy = (f / N) | 0;
    if (fx < 6 || fy < 6 || fx > N - 7 || fy > N - 7) continue;
    for (const [c, q] of quita) v.quita(c, q);
    // Se amontona en cono tendido: se busca la altura que gasta justo ese volumen
    const R = 26, pega = (alto, hacer) => {
      let s = 0;
      for (let y = Math.max(1, fy - R); y <= Math.min(N - 2, fy + R); y++) for (let x = Math.max(1, fx - R); x <= Math.min(N - 2, fx + R); x++) {
        const j = y * N + x; if (P[j] > 0) continue;
        const d = alto - Math.hypot(x - fx, y - fy) * (0.42 + 0.16 * bulto(x * 0.21, y * 0.21, v.derrumbes)) - b[j];
        if (d > 0) { s += d; if (hacer) { v.pon(j, d * hacer); coraza[j] = 1; } }
      }
      return s;
    };
    let a = b[f], z = b[f] + 40;
    for (let k = 0; k < 40; k++) { const m = (a + z) / 2; if (pega(m) > vol) z = m; else a = m; }
    const s = pega(z);
    pega(z, vol / s);
    const tapa = v.Qm[f] > 2500 || v.Qm[f + 1] > 2500 || v.Qm[f - 1] > 2500 || v.Qm[f + N] > 2500 || v.Qm[f - N] > 2500;
    v.libro.bruto += vol; v.derrumbes++;
    v.sucio = 1;
    return { x: fx, y: fy, vol, tapa, ox: x0 + dx * 6, oy: y0 + dy * 6 };
  }
  return null;
}

/** Revisa el valle y cuenta lo que ha cambiado. Se llama cada pocos años. */
export function observa(v) {
  lagos(v);
  rio(v);
  if (v.mar > 0) {
    let tierra = 0; for (let i = 0; i < NC; i++) if (v.b[i] > v.mar) tierra++;
    if (!v.obs.tierra) v.obs.tierra = tierra;
    if (tierra - v.obs.tierra > 900) { v.avisa('delta', `La isla ha ganado ${Math.round((tierra - v.obs.tierra))} hectáreas al mar. Se las debe a sus propias montañas.`, 128, 128); v.obs.tierra = tierra; }
  }
}

function lagos(v) {
  const { b, F, h, esMar, Qm } = v, id = v.idLago; id.fill(0);
  const nuevos = [], pila = [];
  for (let i = 0; i < NC; i++) {
    if (id[i] || esMar[i] || F[i] - b[i] < 0.6) continue;
    const g = { n: 0, vol: 0, cabe: 0, sx: 0, sy: 0, q: 0, nivel: F[i], hondo: 0 };
    pila.push(i); id[i] = nuevos.length + 1;
    while (pila.length) {
      const c = pila.pop(), x = c % N, y = (c / N) | 0;
      g.n++; g.vol += h[c]; g.cabe += F[c] - b[c]; g.sx += x; g.sy += y; if (Qm[c] > g.q) g.q = Qm[c];
      if (F[c] - b[c] > g.hondo) g.hondo = F[c] - b[c];
      for (const d of [1, -1, N, -N]) {
        const j = c + d; if (j < 0 || j >= NC || (d === 1 && x === N - 1) || (d === -1 && x === 0)) continue;
        if (!id[j] && !esMar[j] && F[j] - b[j] >= 0.6) { id[j] = nuevos.length + 1; pila.push(j); }
      }
    }
    g.x = g.sx / g.n; g.y = g.sy / g.n; g.id = nuevos.length + 1;
    nuevos.push(g);
  }
  const buenos = nuevos.filter((g) => g.n > 45 && g.hondo > 1.2);
  for (const a of v.lagos) a.visto = 0;
  for (const g of buenos) {
    let m = null, dm = 14 + Math.sqrt(g.n) * 0.6;
    for (const a of v.lagos) { const d = Math.hypot(a.x - g.x, a.y - g.y); if (d < dm && !a.visto) { dm = d; m = a; } }
    if (m) {
      m.visto = 1;
      const lleno = g.vol / g.cabe;
      if (!m.rebosa && lleno > 0.93 && g.q > 300) {
        m.rebosa = 1;
        if (m.max > 60) v.avisa('lago', `El lago ${rumbo(g.x, g.y)} acaba de desbordarse. Ha encontrado salida.`, g.x, g.y);
      }
      if (lleno < 0.7) m.rebosa = 0;
      if (m.cabe > 160 && g.cabe < m.cabe * 0.5 && v.anio - m.nace > 3) {
        const roto = m.nivel - g.nivel > 1.5;
        if (roto) v.avisa('lago', `Ha reventado el lago ${rumbo(g.x, g.y)}: ${litros(m.cabe - g.cabe)} valle abajo.`, g.x, g.y, 2);
        m.cabe = g.cabe;
      }
      Object.assign(m, { x: g.x, y: g.y, n: g.n, vol: g.vol, nivel: g.nivel, hondo: g.hondo, cabe: Math.max(g.cabe, m.cabe * 0.97), max: Math.max(m.max, g.n) });
    } else v.lagos.push({ x: g.x, y: g.y, n: g.n, vol: g.vol, cabe: g.cabe, nivel: g.nivel, hondo: g.hondo, nace: v.anio, max: g.n, rebosa: 0, visto: 1, faltas: 0 });
  }
  v.lagos = v.lagos.filter((a) => {
    if (a.visto) { a.faltas = 0; return true; }
    if (++a.faltas < 3) return true;
    if (a.max > 150 && v.anio - a.nace > 15) {
      const i = Math.round(a.y) * N + Math.round(a.x);
      if (b[i] > a.nivel - 0.8) v.avisa('lago', `El lago ${rumbo(a.x, a.y)} se ha llenado de tierra hasta desaparecer. Ahora es una vega estupenda.`, a.x, a.y);
      else v.avisa('lago', `El lago ${rumbo(a.x, a.y)} se ha vaciado del todo. ${litros(a.cabe)} buscando sitio.`, a.x, a.y, 2);
    }
    return false;
  });
}

/** 1 celda = 10 m, así que 1 unidad de volumen son 1.000 m³. */
function litros(vol) { const h = vol / 1000; return h >= 1 ? `${h.toFixed(1).replace('.', ',')} hectómetros cúbicos` : `${Math.max(10, Math.round(vol / 10) * 10)} mil metros cúbicos`; }

function rio(v) {
  const { b, Q, h, padre } = v, o = v.obs;
  const f = v.fuentes.find((s) => s.tipo === 'rio');
  let i = -1;
  if (f) i = f.celdas[(f.celdas.length / 2) | 0];
  else { let m = 0; for (let k = 0; k < NC; k++) if (Q[k] > m) { m = Q[k]; i = k; } return; }
  const camino = [], pisado = new Set(); let salto = { d: 0 };
  while (i >= 0 && camino.length < 1500 && !pisado.has(i)) { camino.push(i); pisado.add(i); i = padre[i]; }
  for (let k = 4; k < camino.length - 3; k++) {
    const d = b[camino[k]] + h[camino[k]] - (b[camino[k + 3]] + h[camino[k + 3]]);
    if (d > salto.d) salto = { d, x: camino[k] % N, y: (camino[k] / N) | 0 };
  }
  v.camino = camino;
  const fin = camino.at(-1), fx = fin % N, fy = (fin / N) | 0;
  if (o.fx !== undefined && Math.hypot(fx - o.fx, fy - o.fy) > 45 && camino.length > 40) {
    if (++o.duda >= 2) { const l = lado(fx, fy); if (l !== o.lado) v.avisa('rio', `El ${v.nombres.rio} ha cambiado de idea: ahora sale por el ${l}.`, fx, fy, 2); o.lado = l; o.fx = fx; o.fy = fy; o.duda = 0; o.largo = camino.length; }
  } else { o.fx = fx; o.fy = fy; o.duda = 0; o.lado ??= lado(fx, fy); }
  if (o.largo && o.largo - camino.length > 26 && v.anio - (o.atajo ?? -99) > 60 && !o.duda) {
    v.avisa('rio', `El ${v.nombres.rio} se ha cansado de una curva y ha tomado un atajo.`, camino[camino.length >> 1] % N, (camino[camino.length >> 1] / N) | 0); o.atajo = v.anio;
  }
  o.largo = o.largo ? o.largo * 0.7 + camino.length * 0.3 : camino.length;
  if (salto.d > 5 && (!o.salto || Math.hypot(o.salto.x - salto.x, o.salto.y - salto.y) > 40 || salto.d > o.salto.d * 1.6)) {
    if (!o.salto || v.anio - o.salto.anio > 80) v.avisa('salto', `Cascada nueva ${rumbo(salto.x, salto.y)}: ${Math.round(salto.d) * 10} metros de caída libre.`, salto.x, salto.y);
    o.salto = { ...salto, anio: v.anio, x0: salto.x, y0: salto.y };
  } else if (o.salto && salto.d > 4) {
    const r = Math.hypot(salto.x - o.salto.x0, salto.y - o.salto.y0);
    if (r > 22 && r < 40 && v.anio - o.salto.anio > 60) { v.avisa('salto', `La cascada ${rumbo(salto.x, salto.y)} ha retrocedido ${Math.round(r) * 10} metros mordiendo la roca.`, salto.x, salto.y); o.salto.anio = v.anio; o.salto.x0 = salto.x; o.salto.y0 = salto.y; }
    o.salto.x = salto.x; o.salto.y = salto.y; o.salto.d = Math.max(o.salto.d * 0.99, salto.d);
  }
  // Cañón: cuánto se hunde el río respecto a lo que tiene a 14 celdas
  let hondo = 0, hx = 0, hy = 0;
  for (let k = 10; k < camino.length - 10; k += 4) {
    const c = camino[k], x = c % N, y = (c / N) | 0; if (x < 16 || y < 16 || x > N - 17 || y > N - 17) continue;
    const lados = [b[c + 12] , b[c - 12], b[c + 12 * N], b[c - 12 * N]].sort((p, q) => q - p);
    const d = lados[1] - b[c]; if (d > hondo) { hondo = d; hx = x; hy = y; }
  }
  if (o.hondo === undefined) o.hondo = Math.ceil(hondo / 10) * 10;
  else if (hondo > o.hondo + 10) { o.hondo += 10; v.avisa('canon', `El ${v.nombres.rio} ya va ${Math.round(hondo) * 10} metros por debajo de sus vecinos. Se le puede llamar cañón.`, hx, hy); }
}
function lado(x, y) { const d = [[y, 'norte'], [N - y, 'sur'], [x, 'oeste'], [N - x, 'este']]; return d.sort((a, b) => a[0] - b[0])[0][1]; }
