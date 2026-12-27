// La interfaz: dos cintas sin principio ni fin, una con el año y otra con el día, y tres botones. Se va cuando no se usa.
import { ANIO, MESES, mod, fecha, sol, luna, salidaPuesta, estaciones, estado, f } from './tiempo.js';
import { color } from './calendario.js';
import { css, paleta } from './paleta.js';

const $ = (s) => document.getElementById(s), dos = (n) => String(n).padStart(2, '0');
export const diceFecha = (dia) => { const [m, d] = fecha(dia); return `${d} de ${MESES[m]}`; };
export const diceHora = (h) => { const m = Math.floor(mod(h, 24) * 60 + 1e-6); return `${Math.floor(m / 60)}:${dos(m % 60)}`; };
const diceEstacion = (dia) => { const w = estaciones(dia), i = w.indexOf(Math.max(...w)); return ['invierno', 'primavera', 'verano', 'otoño'][i]; };

/** Una cinta que se arrastra. El marcador está quieto en el centro; lo que se mueve es el tiempo. */
class Cinta {
  constructor(el, periodo, mando, pinta) {
    Object.assign(this, { el, periodo, mando, pinta, lienzo: el.querySelector('canvas'), valor: 0, vel: 0 }); this.fondo = document.createElement('canvas'); let x0 = 0, t0 = 0, movido = 0, id = null;
    el.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; el.setPointerCapture(id); x0 = e.clientX; t0 = e.timeStamp; movido = 0; this.vel = 0; mando.coge(); el.classList.add('cogida'); e.stopPropagation(); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x0, dt = Math.max(1, e.timeStamp - t0) / 1000, d = (-dx / this.ancho) * this.periodo; x0 = e.clientX; t0 = e.timeStamp; movido += Math.abs(dx); this.vel += (d / dt - this.vel) * Math.min(1, dt * 18); mando.arrastra(d); });
    const suelta = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('cogida'); if (e.type === 'pointerup' && movido < 5) { const r = el.getBoundingClientRect(); mando.ir(((e.clientX - r.left) / r.width - .5) * this.periodo); } else mando.suelta(e.timeStamp - t0 > 90 ? 0 : this.vel); };
    el.addEventListener('pointerup', suelta); el.addEventListener('pointercancel', suelta);
    el.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); mando.empuja(((e.deltaY || e.deltaX) / this.ancho) * this.periodo * .12); }, { passive: false });
  }
  mide() { const r = this.el.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); this.ancho = r.width || 1; const w = Math.round(r.width * k), h = Math.round(r.height * k); if (this.lienzo.width !== w || this.lienzo.height !== h) { this.lienzo.width = w; this.lienzo.height = h; this.sucia = true; } this.k = k; }
  /** Dibuja la cinta centrada en un valor. */
  dibuja(valor) {
    const { lienzo: L } = this, x = L.getContext('2d'); if (this.sucia) { this.fondo.width = L.width; this.fondo.height = L.height; this.pinta(this.fondo.getContext('2d'), L.width, L.height, this.k); this.sucia = false; }
    const d = Math.round((mod(valor, this.periodo) / this.periodo - .5) * L.width); x.clearRect(0, 0, L.width, L.height); for (const s of [-1, 0, 1]) x.drawImage(this.fondo, s * L.width - d, 0);
  }
}

// ---------- Lo que lleva pintado cada cinta ----------
const mez = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function pintaAnio(x, W, H, k) {                                // el año en miniatura: cielo, copa y suelo de cada fecha
  for (let i = 0; i < W; i++) {
    const d = (i / W) * ANIO, e = estado(d, 13), p = e.pal, hoja = color('cerezo', d), nieve = Math.max(0, Math.min(1, (6 - e.nieve.cota) / 26)), dentro = (a, b, c, g) => { const s = (u, v, w) => { const t = Math.max(0, Math.min(1, (w - u) / (v - u))); return t * t * (3 - 2 * t); }; return s(a, b, d) * (1 - s(c, g, d)); };
    const flor = dentro(f(4, 5), f(4, 18), f(4, 26), f(5, 12)), copa = dentro(f(4, 14), f(5, 12), f(10, 18), f(11, 22)), g = x.createLinearGradient(0, 0, 0, H * .46); g.addColorStop(0, css(mez(p.cenit, p.medio, .35))); g.addColorStop(1, css(p.horizonte)); x.fillStyle = g; x.fillRect(i, 0, 1, H);
    const suelo = mez(color('prado', d), [.72, .78, .88], nieve), y0 = H * (.70 + .035 * Math.sin(d * .11) + .02 * Math.sin(d * .37 + 1)), y1 = H * (.42 - .05 * Math.sin((d / ANIO) * 6.283 * 9) - .05 * Math.sin((d / ANIO) * 6.283 * 23 + 2));
    let c = mez([.13, .10, .10], hoja, copa); c = mez(c, [.86, .46, .56], flor * .9); c = mez(c, [.66, .72, .84], nieve * .45 * (1 - copa)); x.globalAlpha = .25 + .75 * Math.max(copa, flor, .35); x.fillStyle = css(c); x.fillRect(i, y1, 1, H - y1); x.globalAlpha = 1; x.fillStyle = css(suelo); x.fillRect(i, y0, 1, H - y0);
  }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.shadowColor = '#0007'; x.shadowBlur = 4 * k; const corto = W / k < 460; x.font = `${(corto ? 10 : 11.5) * k}px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif`;
  MESES.forEach((m, i) => { const c = ((f(i + 1, 1) + 15) / ANIO) * W; x.fillText(corto ? m[0].toUpperCase() : m.length > 6 ? m.slice(0, 3) : m, c, H * .5); }); x.shadowBlur = 0; x.fillStyle = '#ffffff70'; for (let i = 1; i <= 12; i++) x.fillRect(Math.round((f(i, 1) / ANIO) * W), H * .78, Math.max(1, k), H * .22);
}
function pintaDia(dia) {                                        // el día de esa fecha: el color del cielo a cada hora y el camino del sol
  return (x, W, H, k) => {
    const est = estaciones(dia), n = 480; for (let i = 0; i < n; i++) { const h = (i / n) * 24, p = paleta(est, sol(dia, h).alt, h < 12 ? -1 : 1), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(mez(p.cenit, p.medio, .4))); g.addColorStop(.62, css(p.horizonte)); g.addColorStop(1, css(mez(p.aire, p.sombra, .5))); x.fillStyle = g; x.fillRect(Math.floor((i / n) * W), 0, Math.ceil(W / n) + 1, H); }
    const y = (a) => H * (.62 - .46 * Math.sin((a * Math.PI) / 180) / .93), curva = (q) => { x.beginPath(); for (let i = -4; i <= n + 4; i += 4) { const h = (i / n) * 24, v = y(q(h)); i > -4 ? x.lineTo((i / n) * W, v) : x.moveTo((i / n) * W, v); } };
    x.lineWidth = 1.4 * k; x.strokeStyle = '#ffffff8c'; curva((h) => sol(dia, h).alt); x.stroke(); x.strokeStyle = '#ffffff38'; x.lineWidth = k; x.beginPath(); x.moveTo(0, H * .62); x.lineTo(W, H * .62); x.stroke();
    x.fillStyle = '#fff3c4'; x.shadowColor = '#ffd37a'; x.shadowBlur = 7 * k; x.beginPath(); x.arc(W / 2, y(sol(dia, 12).alt), 4.4 * k, 0, 7); x.fill();
    const l = luna(dia, 0); let hl = 0, m = -90; for (let h = 0; h < 24; h += .25) { const a = luna(dia, h).alt - (sol(dia, h).alt > -6 ? 60 : 0); if (a > m) { m = a; hl = h; } }
    if (m > 5) { x.fillStyle = '#e9eefc'; x.shadowColor = '#bcd0ff'; x.globalAlpha = .35 + .65 * l.luz; for (const s of [0, W, -W]) { x.beginPath(); x.arc((hl / 24) * W + s, H * .27, 3.2 * k, 0, 7); x.fill(); } x.globalAlpha = 1; }
    x.shadowColor = '#0008'; x.shadowBlur = 4 * k; x.fillStyle = '#ffffffd8'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `${10 * k}px "Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif`; const [a, b] = salidaPuesta(dia); for (const h of [a, b]) x.fillText(diceHora(h), (h / 24) * W, H * .93); x.shadowBlur = 0;
  };
}

export class Interfaz {
  /** mando: { anio: {coge, arrastra, suelta, empuja, ir}, dia: {…}, auto(), sonido(), calma(), hoy() } */
  constructor(mando, V) {
    this.V = V; this.mando = mando; this.raiz = document.body; this.cintas = { anio: new Cinta($('cinta-anio'), ANIO, mando.anio, pintaAnio), dia: new Cinta($('cinta-dia'), 24, mando.dia, pintaDia(V.dia)) }; this.diaPintado = V.dia;
    $('b-auto').onclick = () => mando.auto(); $('b-sonido').onclick = () => mando.sonido(); $('b-calma').onclick = () => mando.calma();
    for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin']) addEventListener(t, () => this.despierta(), { passive: true, capture: true });
    addEventListener('keydown', (e) => this.tecla(e)); this.mide(); addEventListener('resize', () => this.mide());
  }
  mide() { for (const c of Object.values(this.cintas)) c.mide(); this.ultimo = ''; }
  despierta() { this.desde = performance.now(); if (this.dormida) { this.dormida = false; this.raiz.classList.remove('quieta'); } }
  tecla(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const M = this.mando, g = e.shiftKey, enDia = document.activeElement?.id === 'cinta-dia', K = {
      ArrowRight: () => (enDia ? M.dia.empuja(g ? 1 : 1 / 6) : M.anio.empuja(g ? 7 : 1)), ArrowLeft: () => (enDia ? M.dia.empuja(g ? -1 : -1 / 6) : M.anio.empuja(g ? -7 : -1)), ArrowUp: () => M.dia.empuja(g ? 1 : 1 / 6), ArrowDown: () => M.dia.empuja(g ? -1 : -1 / 6),
      PageUp: () => (enDia ? M.dia.ir(3) : M.anio.ir(30.4)), PageDown: () => (enDia ? M.dia.ir(-3) : M.anio.ir(-30.4)), Home: () => M.hoy(), ' ': () => { if (document.activeElement?.tagName === 'BUTTON') return false; M.auto(); }, a: () => M.auto(), s: () => M.sonido(), m: () => M.calma(), t: () => M.sacude(),
    }, q = K[e.key] ?? K[e.key.toLowerCase()]; if (q && q() !== false) e.preventDefault();
  }
  /** Una vez por cuadro. */
  actualiza() {
    const V = this.V; if (!this.viva) { this.viva = true; this.desde = performance.now(); } /* se cuenta desde el primer cuadro, no desde la carga */ if (!this.dormida && performance.now() - this.desde > (this.primera ? 3400 : 9000) && !document.querySelector('.cogida')) { this.dormida = true; this.primera = true; this.raiz.classList.add('quieta'); $('pista').classList.add('fuera'); }
    if (this.dormida) return; const lejos = Math.abs(mod(V.dia - this.diaPintado + 182.5, ANIO) - 182.5); if (lejos > 1.5) { this.diaPintado = V.dia; this.cintas.dia.pinta = pintaDia(V.dia); this.cintas.dia.sucia = true; }
    this.cintas.anio.dibuja(V.dia); this.cintas.dia.dibuja(V.hora); const t = diceFecha(V.dia) + diceHora(V.hora); if (t === this.ultimo) return; this.ultimo = t;
    $('fecha').textContent = diceFecha(V.dia); $('hora').textContent = diceHora(V.hora); const a = $('cinta-anio'), h = $('cinta-dia'); a.setAttribute('aria-valuenow', Math.floor(mod(V.dia, ANIO)) + 1); a.setAttribute('aria-valuetext', `${diceFecha(V.dia)}, ${diceEstacion(V.dia)}`); h.setAttribute('aria-valuenow', mod(V.hora, 24).toFixed(2)); h.setAttribute('aria-valuetext', diceHora(V.hora));
  }
  pon(id, si, titulo) { const b = $(id); b.setAttribute('aria-pressed', si); if (titulo) { b.title = titulo; b.setAttribute('aria-label', titulo); } }
}
