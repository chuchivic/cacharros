// Las reglas: el minuto, la manguera, frotar, las gotas del cristal, la toalla y el final. No sabe nada de la pantalla:
// quien lo usa le dice dónde está el dedo y dónde cae cada gota del cristal.
import { Gotas, TIPO, apunta } from './gotas.js';
const { min, max, exp, hypot, random, PI } = Math;
export const MINUTO = 60;
export class Juego {
  constructor(perro) { this.p = perro; this.g = new Gotas; this.vidrio = []; this.toalla = 0; this.tira = 0; this.sucesos = []; this.calma = false; this.fase = 'espera'; this.reinicia(); }
  reinicia() { this.t = MINUTO; this.empapes = 0; this.libres = 0; this.usado = { agua: 0, frota: 0, cristal: 0 }; this.duro = 0; this.frotando = 0; this.golpe = 0; this.lento = 1; this.tFin = 0; this.caen = 0; this.alguna = false; this.chorro = 0; this.p.embarra(); this.p.pelo.largo = 1; this.p.contento = 0; this.p.ganas = 0; this.p.veces = 0; this.p.pasa('calma'); this.vl = 0; this.juzga = 0; this.fase = 'espera'; }
  dice(q, d) { this.sucesos.push({ q, d }); }
  get limpio() { return max(0, min(1, this.p.limpio * 1.012)); }
  get seco() { return max(0, min(1, 1 - max(0, this.p.mo - .03) * 1.6)); }
  get tapado() { let s = 0; for (const q of this.vidrio) s += PI * q.r * q.r * q.alto; return s; }
  // m: { agua: { de, a, aire }|null, frota: { p, v }|null, toalla: bool, plano, cae: p => [x, y]|null, asp }
  paso(dtReal, m) {
    const p = this.p, l = p.pelo; const quiere = !this.calma && p.fase == 'sacude' && !p.veces && p.tf > .3 && p.tf < .95 ? .2 : 1; this.lento += (quiere - this.lento) * (1 - exp(-dtReal * (quiere < 1 ? 22 : 9))); const dt = dtReal * this.lento;
    this.toalla += ((m.toalla ? 1 : 0) - this.toalla) * (1 - exp(-dtReal * (m.toalla ? 17 : 9))); this.tira = p.fase == 'aviso' && !m.toalla ? .5 + .5 * Math.sin(p.tf * 16) : 0;
    if (this.fase == 'espera' && (m.agua || m.frota)) { this.fase = 'juega'; this.dice('empieza'); } if (this.fase == 'juega') { this.t = max(0, this.t - dt); if (m.agua) this.usado.agua += dt; if (m.frota) this.usado.frota += dt; }
    // manguera
    if (m.agua && this.fase != 'fin') { this.chorro += dt * 300; const v = m.agua.v; while (this.chorro > 1) { this.chorro--; const e = random() * dt, j = () => (random() - .5) * (m.agua.aire ? .5 : .8); this.g.echa(m.agua.de[0] + v[0] * e, m.agua.de[1] + v[1] * e, m.agua.de[2] + v[2] * e, v[0] + j(), v[1] + j(), v[2] + j(), 1.9, 0, TIPO.chorro); } }
    // dedo sobre el perro
    this.frotando = 0; l.dedo = null; let vf = 0; if (m.frota) { const { p: a, v } = m.frota; vf = hypot(...v); l.dedo = { x: a[0], y: a[1], z: a[2], r: .27, vx: v[0], vy: v[1], vz: v[2] }; const s = l.frota(...a, .4, ...v, dt); this.frotando = min(1, vf / 6) * (s.n ? 1 : 0); this.mojFrota = s.n ? s.moj / s.n : 0; this.duro += ((s.duro > .4 ? 1 : 0) - this.duro) * min(1, dt * 2); if (s.barro > 0 && random() < s.barro * 9) this.g.echa(a[0], a[1], a[2], (random() - .5) * 2 + v[0] * .2, random() * 1.5, (random() - .5) * 2 + v[2] * .2 + .6, .8, 1, TIPO.goteo); if (this.fase == 'juega') l.frota(...a, .5, v[0] * .4, v[1] * .4, v[2] * .4, dt * .5); } else this.duro *= exp(-dt);
    // el agua que cae sobre el pelo
    const cara = p.en('cabeza', [1.5, 1.95, 0]); let mojaCara = false; this.golpe = 0; for (const q of this.g.golpes) { this.golpe++; const s = l.moja(q.x, q.y, q.z, .2, q.m, q.vx, q.vy, q.vz); if (hypot(q.x - cara[0], q.y - cara[1], q.z - cara[2]) < .38) mojaCara = true; if (random() < .2 + .06 * s) { const d = (q.vx * q.n[0] + q.vy * q.n[1] + q.vz * q.n[2]) * 1.25; const e = .28; this.g.echa(q.x + q.n[0] * .12, q.y + q.n[1] * .12, q.z + q.n[2] * .12, (q.vx - q.n[0] * d) * e + (random() - .5) * 2.4, (q.vy - q.n[1] * d) * e + random() * 2.4, (q.vz - q.n[2] * d) * e + (random() - .5) * 2.4, .25, 0, TIPO.salpica); } }
    p.paso(dt, { dedo: m.frota?.p || m.mira, frota: m.frota ? vf : 0, mojaCara, ocupado: !!(m.frota || m.agua && this.golpe), quieto: this.fase != 'juega' || this.t < 2.2 && p.fase == 'calma' });
    for (const e of p.sucesos) { this.dice(e); if (e == 'aviso') { this.caen = 0; this.enToalla = 0; } if (e == 'calma') this.juzga = .7; } p.sucesos.length = 0;
    if (this.juzga > 0 && p.veces && (this.juzga -= dt) <= 0) { if (this.caen > 9) { this.empapes++; this.dice('empapa', this.caen); } else if (this.enToalla > 4 || this.toalla > .6) { this.libres++; this.dice('libra'); } this.caen = this.enToalla = 0; } // se cuenta cuando ya ha caído la última gota
    const sac = p.fase == 'sacude' || p.tf < .5 && p.veces; for (const q of l.salen) this.g.echa(q.x, q.y, q.z, q.vx, q.vy, q.vz, q.m, min(1, q.barro * 1.2), sac && q.fuerza > 3 ? TIPO.sacude : TIPO.goteo);
    this.g.cristal = m.plano; this.g.paso(dt, p.b);
    for (const q of this.g.vidrio) { if (q.m < .2 && random() < .5) continue; const s = m.cae([q.x, q.y, q.z]); if (!s) continue; if (this.toalla > .55) { this.enToalla++; this.dice('toalla', s); continue; } this.caen++; const ch = min(1.2, m.asp), r = (.012 + .075 * random() ** 2.1) * (.55 + .45 * ch); this.pega(s[0], s[1], r, q.barro); for (let k = random() * 3 | 0; k > 0; k--) { const a = random() * 6.3, d = r * (1.3 + random() * 1.6); this.pega(s[0] + Math.cos(a) * d, s[1] + Math.sin(a) * d, r * (.16 + random() * .3), q.barro); } this.dice('cristal', r); }
    for (const q of this.vidrio) if (q.r > .03) { q.v += (q.r * 1.1 * (.5 + .5 * Math.sin(q.az * 40 + q.y * 30)) - q.v) * min(1, dt * 2); q.y += q.v * dt * .5; q.alto = 1.05 + q.v * 5; } this.vidrio = this.vidrio.filter(q => q.y - q.r < 1.05);
    // el final: el sol termina de secarlo y se esponja
    if (this.fase == 'juega') { if (this.limpio < .995 || p.mo > .1) this.alguna = true; const hecho = this.usado.agua > 1 && this.limpio >= .985 && this.seco >= .93; if ((this.t <= 0 || hecho) && p.fase == 'calma') { this.fase = 'fin'; this.tFin = 0; this.nota = { limpio: Math.round(this.limpio * 100), seco: Math.round(this.seco * 100), empapes: this.empapes, sobra: this.t }; this.dice('fin'); } }
    if (this.fase == 'fin') { this.tFin += dt; const k = min(1, this.tFin / 1.2), e = 1 - exp(-dt * 2.6); for (let i = 0; i < l.agua.length; i++) l.agua[i] -= l.agua[i] * e; for (let g = 0; g < l.n; g++) { l.gota[g] *= 1 - e; l.hueco[g] += (1 - l.hueco[g]) * (1 - exp(-dt * 5)) * k; } p.contento += (1 - p.contento) * (1 - exp(-dt * 3)); this.vl += ((1.3 - l.largo) * 130 * k - this.vl * 9) * dt; l.largo += this.vl * dt; }
  }
  pega(x, y, r, barro) { if (this.vidrio.length > 230) this.vidrio.shift(); this.vidrio.push({ x, y, r, barro, az: random(), alto: 1, v: 0 }); }
  // El dedo por el cristal. x, y y r en altos de pantalla
  limpia(x, y, r) { const n = this.vidrio.length; this.vidrio = this.vidrio.filter(q => hypot(q.x - x, q.y - y) > r + q.r * .65); return n - this.vidrio.length; }
  hayGota(x, y) { return this.vidrio.some(q => q.r > .012 && hypot(q.x - x, q.y - y) < q.r); }
}
// Hacia dónde sale el agua: al perro, recta; al aire, en arco, para que le caiga encima
export function chorro(de, a, aire) { if (!aire) return apunta(de, a, 17); const t = .78; return [(a[0] - de[0]) / t, (a[1] - de[1]) / t + 19.6 * t / 2, (a[2] - de[2]) / t]; }
