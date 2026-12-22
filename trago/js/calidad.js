// Calidad automática. Hay dos gastos distintos: calcular el fluido (procesador) y dibujarlo (gráfica). Se ajusta el que aprieta.
export const FINURA = [28, 34, 40, 46, 52, 60, 68], NITIDEZ = [.5, .6, .72, .85, 1];
const med = (l, q = .5) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
export class Calidad {
  constructor(dprMax) { this.dprMax = dprMax; this.f = 3; this.z = 4; this.t = []; this.js = []; this.espera = 1500; this.techoF = FINURA.length - 1; this.techoZ = 4; this.fps = 0; this.p95 = 0; this.ms = 0; this.fijo = false; }
  get n() { return FINURA[this.f]; } get dpr() { return Math.max(.6, this.dprMax * NITIDEZ[this.z]); }
  // ms: lo que ha tardado un paso doble con n0 celdas. Se elige la finura que gastaría unos 7 ms.
  estrenar(ms, n0) { let f = 0; for (let i = 0; i < FINURA.length; i++) if (ms * (FINURA[i] / n0) ** 2.1 < 7) f = i; this.f = f; this.techoF = Math.min(FINURA.length - 1, f + 1); }
  anotar(dt, js) {
    if (dt > 250) return null; this.t.push(dt); this.js.push(js); if (this.t.length > 80) { this.t.shift(); this.js.shift(); } this.espera -= dt; if (this.t.length < 50) return null;
    const m = med(this.t); this.fps = 1000 / m; this.p95 = med(this.t, .95); this.ms = med(this.js); this.ms95 = med(this.js, .95); if (this.fijo || this.espera > 0) return null; const f = this.f, z = this.z;
    const lento = m > 19.5, ahorro = m > 31.5 && m < 35 && this.ms < 7 && this.probado;                    // iPhone en ahorro de energía: 30 fijos, no es culpa nuestra
    if (lento && !ahorro) { if (this.ms > 8.5 && f > 0) { this.f -= this.ms > 15 && f > 1 ? 2 : 1; this.techoF = this.f; } else if (z > 0) { this.z -= m > 28 && z > 1 ? 2 : 1; this.techoZ = this.z; this.probado = z <= 2; } else if (f > 0) this.f--; this.espera = 1300; }
    else if (this.ms95 > 13 && f > 0 && m < 19.5) { this.f--; this.techoF = this.f; this.espera = 2500; }
    else if (m < 17.6 && this.p95 < 20 && this.ms95 < 5 && f < this.techoF) { this.f++; this.espera = 5000; } else this.espera = 700;
    if (f !== this.f || z !== this.z) { this.t.length = this.js.length = 0; return { finura: f !== this.f, nitidez: z !== this.z }; } return null;
  }
}
