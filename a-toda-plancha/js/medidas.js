// Cuánto aguantan las gafas: imágenes por segundo en cada posición. Se ven en el cuadro mientras se va y en la portada al salir.
import { MARCHAS } from './viaje.js';
const MEMORIA = 'cacharros.plancha.medidas';
export class Medidas {
  constructor() { this.ult = []; this.hay = []; this.empieza('tope'); try { this.previa = JSON.parse(localStorage.getItem(MEMORIA)); } catch { /* sin memoria también va */ } }
  empieza(modo) { this.modo = modo; this.gafas = false; this.hz = 0; this.d = [...MARCHAS.map((m) => m.n), 'En el aire'].map((n) => ({ n, ms: [] })); }
  get fps() { const u = this.ult; return u.length ? Math.round(1000 * u.length / u.reduce((a, b) => a + b, 0)) : 0; }
  cuadro(ms, V, enVR) { if (ms > 500) return; this.ult.push(ms); if (this.ult.length > 90) this.ult.shift(); if (!enVR) return; this.gafas = true; const i = V.fase === 'vuelo' ? 5 : V.fase === 'rueda' ? V.marcha : -1; if (i >= 0 && this.d[i].ms.length < 20000) this.d[i].ms.push(ms); }
  guarda() {
    if (!this.gafas) return; const f = this.d.filter((x) => x.ms.length > 30).map(({ n, ms }) => { const o = [...ms].sort((a, b) => a - b), med = o[o.length >> 1]; return { n, fps: +(1000 * ms.length / ms.reduce((a, b) => a + b, 0)).toFixed(1), tarde: +(100 * ms.filter((x) => x > med * 1.5).length / ms.length).toFixed(1), peor: +o[Math.floor(o.length * 0.99)].toFixed(1) }; });
    if (!f.length) return; this.previa = { modo: this.modo, hay: this.hay, f }; try { localStorage.setItem(MEMORIA, JSON.stringify(this.previa)); } catch { /* sin memoria también va */ }
  }
  enseña(donde) {
    const p = this.previa; donde.hidden = !p; if (!p) return; const fila = (c, t) => { const r = document.createElement('tr'); for (const x of c) r.append(Object.assign(document.createElement(t), { textContent: x })); return r; }, T = document.createElement('table'), es = (x) => String(x).replace('.', ','); T.append(fila(['', 'fps', 'tarde', '1 % peor'], 'th'), ...p.f.map((x) => fila([x.n, es(x.fps), `${es(x.tarde)} %`, `${es(x.peor)} ms`], 'td')));
    donde.replaceChildren(Object.assign(document.createElement('h2'), { textContent: 'Tu último viaje en las gafas' }), T, Object.assign(document.createElement('p'), { textContent: `${p.modo === 'calma' ? 'Con calma' : 'A tope'}. ${p.hay.length ? `Tus gafas ofrecen ${p.hay.join(', ')} Hz.` : 'Tus gafas no dicen qué frecuencias ofrecen.'}` }));
  }
}
