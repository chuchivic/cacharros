// El reto: se llena la mano, se cierra el grifo y se cuenta lo que queda a los diez segundos.
const LLENA = 3.5, AGUANTA = 10;
export class Reto {
  constructor(di) { this.di = di; this.fase = null; try { this.mejor = +localStorage.getItem('cuenco-reto') || 0; } catch { this.mejor = 0; } }
  empieza() { this.fase = 'espera'; this.t = 0; this.sin = 0; }
  para() { this.fase = null; this.di(null); }
  get abierto() { return this.fase === 'llena'; }
  get activo() { return !!this.fase && this.fase !== 'fin'; }
  paso(dt, ml, hay) {
    if (!this.fase) return; this.t += dt; const n = Math.round(ml), num = `${n} ml`;
    if (this.fase === 'fin') { if (this.t > 7) this.para(); return; }
    this.sin = hay ? 0 : this.sin + dt;
    if (this.fase === 'espera') { if (hay) { this.fase = 'llena'; this.t = 0; } else this.di('Reto', 'Enséñame la palma', 0); return; }
    if (this.sin > 1.5) { this.fase = 'fin'; this.t = 2; return this.di('Vaya', 'He perdido tu mano. Prueba otra vez.', 0); }
    if (this.fase === 'llena') { this.di(num, 'Llénate la mano', this.t / LLENA); if (this.t > LLENA) { this.fase = 'aguanta'; this.t = 0; } return; }
    this.di(num, `Aguanta ${Math.max(1, Math.ceil(AGUANTA - this.t))}`, 1 - this.t / AGUANTA); if (this.t < AGUANTA) return;
    const antes = this.mejor, gana = n > antes; if (gana) { this.mejor = n; try { localStorage.setItem('cuenco-reto', n); } catch {} } this.fase = 'fin'; this.t = 0;
    this.di(num, n < 1 ? 'No ha quedado nada. Junta más los dedos.' : gana ? (antes ? `Tu mejor marca. Antes, ${antes} ml.` : 'Tu primera marca.') : `Tu mejor marca: ${antes} ml.`, 0);
  }
}
