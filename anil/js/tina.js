// La tina: el agua de Trago (partículas y rejilla) en un tarro más grande, con el paño dentro como obstáculo.
// Coordenadas «g»: anchos de tina, (0,0) = esquina interior de abajo a la izquierda, la y sube.
import { Fluido } from '../../trago/js/fluido.js';
import { R } from './pano.js';
const G = 981, CM = 44, corta = (x, a, b) => x < a ? a : x > b ? b : x, azar = (a, b) => a + Math.random() * (b - a);
export const ASPECTO = .84, LLENO = .64;
const LIQUIDO = { fases: [{ rho: 1, nu: .012 }], sigma: 60, moja: .75, pegado: 0, flip: .95, roce: 1.3, calma: .6, airea: 4, vidaAire: 1, itPres: 8 };

// El fluido de Trago conoce dedos redondos y cubos de hielo; aquí el cuerpo es el contorno del paquete
class Agua extends Fluido {
  distCuerpo(c, x, y) {
    if (!c.poli) return super.distCuerpo(c, x, y); const s = Math.sin(c.a), k = Math.cos(c.a), dx = x - c.x, dy = y - c.y, X = dx * k + dy * s, Y = -dx * s + dy * k, P = c.poli, n = P.length; let d = 1e9, f = -1e9;
    for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, ax = P[j] - P[i], ay = P[j + 1] - P[i + 1], L = ax * ax + ay * ay || 1e-6, wx = X - P[i], wy = Y - P[i + 1], t = corta((wx * ax + wy * ay) / L, 0, 1); d = Math.min(d, Math.hypot(wx - ax * t, wy - ay * t)); f = Math.max(f, (wx * ay - wy * ax) / Math.sqrt(L)); }
    return f > 0 ? d : -d;
  }
}
// Contorno convexo de unos puntos, en sentido antihorario
function contorno(p) {
  const l = []; for (let i = 0; i < p.length; i += 2) l.push([p[i], p[i + 1]]); l.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const z = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), m = q => { const r = []; for (const p of q) { while (r.length > 1 && z(r[r.length - 2], r[r.length - 1], p) <= 1e-6) r.pop(); r.push(p); } r.pop(); return r; };
  return [...m(l), ...m(l.reverse())].flat();
}

export class Tina {
  constructor(n) { this.f = new Agua(n, ASPECTO, CM); this.f.liquido(LIQUIDO); this.f.llenar(LLENO, 0, -G); this.np0 = this.f.np; this.libres = []; this.t = 0; this.nivelX = new Float32Array(n + 2).fill(LLENO * ASPECTO); this.cuerpo = { poli: [], r: 1, x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0 }; this.x = .5; this.y = 1.6; this.tx = .5; this.ty = 1.6; this.vx = this.vy = this.a = this.va = 0; this.carga = 0; this.dentro = 0; this.relleno = []; this.ev = this.nada(); }
  nada() { return { golpe: 0, rompe: 0, energia: 0, vmax: 0, hielo: [], burbujas: 0, derrame: 0, trago: 0, chorro: 0, grieta: 0, estela: 0, gotas: [] }; }
  remuestrear(n) { this.f.cuerpos.length = 0; this.f.remuestrear(n); this.np0 = Math.round(LLENO * this.f.llenoMax); while (this.f.np > this.np0) this.f.quitar(Math.random() * this.f.np | 0); this.nivelX = new Float32Array(n + 2).fill(LLENO * ASPECTO); this.poner(this.pano, this.esc); }
  // El paquete, a escala: esc = anchos de tina por unidad de paño
  poner(pano, esc) {
    this.pano = pano; this.esc = esc; const q = []; for (const z of pano.trozos) q.push(...z.p); const cx = this.cx = pano.ox + pano.lado / 2, cy = this.cy = pano.oy + pano.lado / 2, n = this.f.n, h = this.casco = contorno(q.map((v, i) => (v - (i & 1 ? cy : cx)) * esc)); this.cuerpo.poli = h.map(v => v * n * .97); let r = 0, ab = 0, ar = 0, an = 0; for (let i = 0; i < h.length; i += 2) { r = Math.max(r, Math.hypot(h[i], h[i + 1])); ab = Math.min(ab, h[i + 1]); ar = Math.max(ar, h[i + 1]); an = Math.max(an, Math.abs(h[i])); } this.cuerpo.r = r * n; this.abajo = ab; this.arriba = ar; this.ancho = an;
  }
  // Hasta dónde se puede llevar
  limites(techo) { return { y0: .035 - this.abajo, y1: techo - this.arriba, x: Math.max(0, .47 - this.ancho) }; }
  mover(x, y, techo) { const l = this.limites(techo); this.tx = corta(x, .5 - l.x, .5 + l.x); this.ty = corta(y, l.y0, Math.max(l.y0, l.y1)); }
  nivel(x) { const n = this.nivelX.length - 2, q = corta(x, 0, .999) * n + .5, i = Math.min(n, q | 0), a = this.nivelX[corta(i, 1, n)], b = this.nivelX[corta(i + 1, 1, n)]; return a + (b - a) * (q - i); }

  paso(dt) {
    const f = this.f, n = f.n, c = this.cuerpo, ev = this.ev = this.nada(); this.t += dt; const pasos = Math.max(1, Math.ceil(dt / .0125 - .1)), q = dt / pasos;
    for (let k = 0; k < pasos; k++) {
      const vx0 = this.vx, tope = this.y + this.abajo < ASPECTO + .05 ? 1.7 : 2.8; this.vx += (110 * (this.tx - this.x) - 21 * this.vx) * q; this.vy += (110 * (this.ty - this.y) - 21 * this.vy) * q; this.vx = corta(this.vx, -tope, tope); this.vy = corta(this.vy, -tope, tope); this.x += this.vx * q; this.y += this.vy * q;
      this.va += (-(this.vx - vx0) / q * .55 - 34 * this.a - (3.2 + 5 * this.dentro) * this.va) * q; this.a = corta(this.a + this.va * q, -.5, .5);
      const toca = this.y + this.abajo < ASPECTO + .1; c.x = 1 + this.x * n; c.y = 1 + this.y * n; c.vx = this.vx * n; c.vy = this.vy * n; c.a = this.a; c.w = this.va; f.cuerpos.length = 0; if (toca && c.poli.length > 4) f.cuerpos.push(c);
      f.paso(q, 0, -G / f.h); ev.golpe = Math.max(ev.golpe, f.golpe); ev.vmax = Math.max(ev.vmax, f.vmax); ev.energia = Math.max(ev.energia, f.energia);
    }
    // lo que salta por encima del borde vuelve a caer dentro
    const e = f.escapadas; for (let i = 0; i < e.length; i += 6) if (this.libres.length < 260) this.libres.push({ x: corta((e[i] - 1) / n, .03, .97), y: (e[i + 1] - 1) / n, vx: e[i + 2] / n * .3, vy: Math.min(2, e[i + 3] / n), s: 1 }); e.length = 0;
    this.medirNivel(); this.mojar(dt); this.gotear(dt, ev);
    while (f.np < this.np0 - this.libres.length - 8 && f.np < f.max) f.meter(1 + azar(.05, .95) * n, 1 + azar(.02, .1) * n, 0, 0);
  }
  // Altura del líquido en cada columna, saltando por encima del hueco que deja el paño
  medirNivel() {
    const f = this.f, S = f.S, n = f.n, L = this.nivelX, c = this.cuerpo, hay = f.cuerpos.length > 0;
    for (let i = 1; i <= n; i++) {
      let y = -1; for (let j = f.ny - 2; j > 1; j--) { const k = j * S + i; if (f.tipoC[k] > 2) break; if (f.den[k] > .5 && (f.den[k - S] > .5 || f.tipoC[k - S] > 2)) { y = j - 1 + Math.min(1, f.den[k]); break; } }
      L[i] = y < 0 ? hay ? -1 : 0 : L[i] < 0 ? y / n : L[i] + (y / n - L[i]) * .35;
    }
    let a = 1; while (a <= n) { if (L[a] >= 0) { a++; continue; } let b = a; while (b <= n && L[b] < 0) b++; const p = a > 1 ? L[a - 1] : b <= n ? L[b] : LLENO * ASPECTO, q = b <= n ? L[b] : p; for (let i = a; i < b; i++) L[i] = p + (q - p) * (i - a + 1) / (b - a + 1); a = b; }
  }
  // Qué parte del paquete está bajo el líquido. Por capilaridad sube un poco y sin línea recta.
  mojar(dt) {
    const p = this.pano, sub = p.sub, l = p.lado, s = Math.sin(this.a), k = Math.cos(this.a), e = this.esc; let m = 0, tot = 0;
    if (this.y + this.abajo > ASPECTO) { if (this.dentro) sub.fill(0); this.relleno.length = 0; this.dentro = 0; this.carga = Math.max(0, this.carga - dt * .16); this.vuelta = true; return; }
    for (let j = 0; j < R; j++) { const Y = ((j + .5) / R - .5) * l * e; for (let i = 0; i < R; i++) { const X = ((i + .5) / R - .5) * l * e, x = this.x + X * k - Y * s, y = this.y + X * s + Y * k, on = .010 * Math.sin(i * .19 + 1) + .007 * Math.sin(i * .47), d = (this.nivel(x) + .006 + on - y) / .022, q = d > 1 ? 1 : d < 0 ? 0 : d; sub[j * R + i] = q; m += q; tot++; } }
    // dentro: de 0 a 1, contando solo el paquete y no el cuadrado que lo envuelve
    const alto = this.arriba - this.abajo; this.dentro = corta((this.nivel(this.x) - this.y - this.abajo) / alto, 0, 1); if (this.dentro > .12) { this.carga = Math.min(1, this.carga + dt * 1.5); } if (this.dentro === 0) this.carga = Math.max(0, this.carga - dt * .16);
    // relleno: donde está el paño no hay partículas, pero al dibujar el líquido tiene que seguir
    const r = this.relleno; r.length = 0; if (this.dentro > 0) { const n = this.f.n, c = this.cuerpo, q = c.r / n + .02; for (let y = Math.max(.01, this.y - q); y < this.y + q; y += .5 / n) for (let x = Math.max(.01, this.x - q); x < Math.min(.99, this.x + q); x += .5 / n) if (y < this.nivel(x) - .2 / n && this.f.distCuerpo(c, 1 + x * n, 1 + y * n) < .5) r.push(x, y); }
  }
  gotear(dt, ev) {
    const f = this.f, n = f.n, H = this.casco, asoma = this.y + this.abajo - this.nivel(this.x); if (this.carga > .02 && asoma > .01) {
      this.deuda = (this.deuda || 0) + dt * 46 * this.carga ** 1.6; let m = 0; for (let i = 0; i < H.length; i += 2) { const y = H[i] * Math.sin(this.a) + H[i + 1] * Math.cos(this.a); if (y < H[m] * Math.sin(this.a) + H[m + 1] * Math.cos(this.a)) m = i; }
      while (this.deuda > 1) { this.deuda--; const o = (m + (Math.random() < .5 ? 2 : H.length - 2)) % H.length, t = Math.random() ** 2.5 * .9, X = H[m] + (H[o] - H[m]) * t, Y = H[m + 1] + (H[o + 1] - H[m + 1]) * t, s = Math.sin(this.a), k = Math.cos(this.a); this.libres.push({ x: this.x + X * k - Y * s, y: this.y + X * s + Y * k, vx: this.vx * .5, vy: Math.min(0, this.vy * .5), s: azar(.8, 1.5) }); }
    }
    for (let i = this.libres.length - 1; i >= 0; i--) { const l = this.libres[i]; l.vy -= G / CM * dt; l.x += l.vx * dt; l.y += l.vy * dt; if (l.y < this.nivel(l.x) + .01 || l.y < .02) { this.libres[i] = this.libres[this.libres.length - 1]; this.libres.pop(); if (l.x > .01 && l.x < .99) { for (let k = 0; k < 2; k++) f.meter(1 + corta(l.x, .02, .98) * n + azar(-.4, .4), 1 + Math.max(.02, this.nivel(l.x)) * n, l.vx * n, l.vy * n * .7); while (f.np > this.np0) f.quitar(Math.random() * f.np | 0); ev.gotas.push(l); } } }
  }
}
