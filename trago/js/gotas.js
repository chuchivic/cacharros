// Gotas pegadas al cristal: se agarran hasta que pesan demasiado, resbalan dejando rastro y se juntan al tocarse.
// Las de fuera son condensación (bebidas frías); las de dentro, salpicaduras. Medidas en anchos de vaso.
const azar = (a, b) => a + Math.random() * (b - a), MAX = 260;
export class Gotas {
  constructor() { this.l = []; this.L = null; }
  reiniciar(L, asp) {
    this.L = L; this.asp = asp; this.l.length = 0;
    if (L.frio) for (let i = 0; i < 135; i++) this.nueva(azar(.01, .99), azar(0, asp * .97), Math.random() < .12 ? azar(.011, .017) : azar(.003, .0085), true);
  }
  nueva(x, y, r, fuera) { if (this.l.length < MAX) this.l.push({ x, y, r, vx: 0, vy: 0, fuera, a: azar(.82, 1.15), e: 1, resto: 0, viva: 0 }); }
  paso(dt, fx, fy, vaso) {
    const l = this.l, f = vaso.f, L = this.L, n = f.n, m = Math.hypot(fx, fy) / 981, S = f.S, nu = L.fases[0].nu, lento = nu > 50 ? .02 : 1;
    // salpicaduras: donde hubo líquido y ya no, a veces queda una gota
    if (L.pelicula && L.tipo !== 4) { const k = Math.min(8, 1 + vaso.ev.energia / 120); for (let q = 0; q < k; q++) { const i = 1 + Math.random() * n | 0, j = 1 + Math.random() * (f.borde - 1) | 0, c = j * S + i; if (f.den[c] < .1 && vaso.film[c] > .25 && vaso.film[c] < .92 && Math.random() < .5 * lento + .1) { this.nueva((i - 1 + Math.random()) / n, (j - 1 + Math.random()) / n, azar(.0035, .0105) * (Math.random() < .15 ? 1.5 : 1), false); vaso.film[c] *= .6; } } }
    if (L.frio && Math.random() < dt * 4) this.nueva(azar(.01, .99), azar(0, this.asp * Math.min(1, vaso.nivel + .05)), .0028, true);
    for (let i = l.length - 1; i >= 0; i--) {
      const g = l[i]; g.viva += dt; const I = 1 + g.x * n | 0, J = 1 + g.y * n | 0, c = J * S + I;
      if (!g.fuera) { if (f.den[c] > .5) { l[i] = l[l.length - 1]; l.pop(); continue; } g.r -= dt * .00012; } else if (g.r < .009) g.r += dt * .00006;
      // el agarre crece con el perímetro y el peso con el área: solo resbalan las grandes
      const tira = g.r * g.r * m, agarra = .000155 * (g.viva < .15 && !g.fuera ? .4 : 1) * (g.vx || g.vy ? .55 : 1);
      if (tira > agarra) { const v = Math.min(1.6, (tira - agarra) * 5200) * lento, k = 1 - Math.exp(-dt * 9), d = Math.hypot(fx, fy) || 1, zig = Math.sin(g.y * 90 + g.a * 40) * .22; const tx = (fx / d - fy / d * zig) * v, ty = (fy / d + fx / d * zig) * v; g.vx += (tx - g.vx) * k; g.vy += (ty - g.vy) * k; }
      else { g.vx *= Math.exp(-dt * 14); g.vy *= Math.exp(-dt * 14); if (Math.abs(g.vx) + Math.abs(g.vy) < .002) g.vx = g.vy = 0; }
      const px = g.x, py = g.y; g.x += g.vx * dt; g.y += g.vy * dt; const v = Math.hypot(g.vx, g.vy), s = Math.hypot(g.x - px, g.y - py); g.e += ((1 + Math.min(.9, v * 1.6)) - g.e) * Math.min(1, dt * 8);
      if (s > 0) { g.resto += s; if (g.resto > g.r * azar(2.2, 4.5) && g.r > .006) { g.resto = 0; const q = g.r * azar(.16, .34); this.nueva(px, py, q, g.fuera); g.r = Math.sqrt(Math.max(.00001, g.r * g.r - q * q * 1.1)); } if (g.fuera) { const w = Math.max(1, g.r * n); for (let a = -Math.ceil(w); a <= w; a++) { const kk = c + a; if (kk > 0 && kk < f.N) vaso.vaho[kk] *= .35; } } }
      if (g.r < .0016 || g.x < .004 || g.x > .996 || g.y < .004 || g.y > this.asp + .1) { if (g.x < .004 || g.x > .996) { g.x = g.x < .5 ? .005 : .995; g.vx = 0; if (g.r >= .0016 && g.y > .004) continue; } l[i] = l[l.length - 1]; l.pop(); }
    }
    // se juntan al tocarse
    const R = 24, tab = this.tab ||= new Map(); tab.clear(); for (let i = 0; i < l.length; i++) { const k = (l[i].x * R | 0) + 64 * (l[i].y * R | 0); const t = tab.get(k); if (t) t.push(i); else tab.set(k, [i]); }
    for (let i = 0; i < l.length; i++) { const a = l[i]; if (a.muerta) continue; const X = a.x * R | 0, Y = a.y * R | 0; for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) { const t = tab.get(X + q + 64 * (Y + w)); if (t) for (const j of t) { const b = l[j]; if (j === i || b.muerta || b.fuera !== a.fuera || b.r > a.r) continue; const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < (a.r + b.r) * .86) { const s = a.r * a.r + b.r * b.r, k = b.r * b.r / s; a.x += (b.x - a.x) * k; a.y += (b.y - a.y) * k; a.r = Math.min(.03, Math.sqrt(s)); b.muerta = true; } } } }
    for (let i = l.length - 1; i >= 0; i--) if (l[i].muerta) { l[i] = l[l.length - 1]; l.pop(); }
  }
}
