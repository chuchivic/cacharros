// ?prueba: un minuto de gestos guiados. Graba los puntos de la cara (ni imagen ni voz) y los deja en un archivo que solo sale del aparato si tú lo compartes.
const P = (id, texto, s, o = {}) => ({ id, texto, s, ...o }), punto = (x, y) => P(`punto ${x} ${y}`, 'Sigue el punto con los ojos, sin mover la cabeza.', 1.5, { x, y });
const GUION = [P('ojos', 'Mírame a los ojos, con la cara tranquila.', 3.5), punto(.5, .06), punto(.5, .94), punto(.06, .5), punto(.94, .5), punto(.5, .35),
  P('fuera izquierda', 'Mira fuera del móvil, a tu izquierda. Cuenta dos y vuelve.', 4), P('fuera derecha', 'Ahora, fuera por la derecha. Cuenta dos y vuelve.', 4), P('fuera arriba', 'Ahora, por encima del móvil. Cuenta dos y vuelve.', 4), P('fuera abajo', 'Y por debajo. Cuenta dos y vuelve.', 4),
  P('gira', 'Mírame a los ojos y gira la cabeza despacio, a un lado y a otro.', 6), P('asiente', 'Sin dejar de mirarme, sube y baja la cabeza despacio.', 5),
  P('sonrisa cerrada', 'Sonríe con la boca cerrada.', 3), P('sonrisa dientes', 'Ahora enseñando los dientes.', 3), P('sonrisa torcida', 'Ahora una sonrisa torcida, de un solo lado.', 3.2),
  P('cejas', 'Sube las cejas todo lo que puedas.', 2.8), P('una ceja', 'Sube una sola ceja, si te sale.', 3), P('ceño', 'Frunce el ceño, con enfado.', 3), P('morritos', 'Pon morritos.', 2.6), P('labios', 'Aprieta los labios.', 2.6),
  P('habla', 'Di en voz normal: «Papá, bebé, mamá. Uno, dos, tres, cuatro».', 6.5), P('parpadeos', 'Parpadea cinco veces, a tu ritmo.', 5), P('final', 'Mírame otra vez, con la cara tranquila.', 2.5)];
const Q = [16000, 16000, 6000], b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(s); };

export class Prueba {
  constructor(cap, etiqueta) {
    this.f = []; this.et = null; const d = this.div = document.createElement('div'); d.id = 'prueba'; d.innerHTML = '<p role="status"></p><i><b></b></i><s></s>'; document.body.append(d); [this.p, this.b, this.s] = [d.querySelector('p'), d.querySelector('b'), d.querySelector('s')];
    cap.addEventListener('cara', ({ detail: x }) => { const e = this.et || etiqueta(); if (e && !this.lista) this.f.push([x.t, e, x.L, x.bs, x.w, x.h]); }); this.cap = cap;
  }
  async empezar() {
    document.body.classList.add('probando'); const tot = GUION.reduce((a, g) => a + g.s, 0); let h = 0; this.f = this.f.filter(x => x[1].startsWith('cal ')); this.lista = false;
    for (const g of GUION) { this.et = g.id; this.p.textContent = g.texto; this.s.style.display = g.x == null ? 'none' : 'block'; if (g.x != null) Object.assign(this.s.style, { left: g.x*100 + '%', top: g.y*100 + '%' }); this.b.style.transition = `transform ${g.s}s linear`; h += g.s; this.b.style.transform = `scaleX(${h / tot})`; await new Promise(r => setTimeout(r, g.s * 1000)); if (!document.body.classList.contains('probando')) return; }
    this.et = null; this.lista = true; this.p.textContent = 'Preparando el archivo…'; await this.#archivo();
  }
  async #archivo() {
    const F = this.f, n = F.length, nom = Object.keys(F[0]?.[3] || {}), d = new Int16Array(n * 1434), c = new Uint8Array(n * nom.length); F.forEach(([, , L, bs], i) => { for (let j = 0; j < 1434; j++) d[i*1434+j] = Math.round(L[j] * Q[j % 3]); nom.forEach((k, j) => { c[i*nom.length+j] = Math.round((bs[k] || 0) * 255); }); });
    for (let i = n - 1; i > 0; i--) for (let j = 0; j < 1434; j++) d[i*1434+j] -= d[(i-1)*1434+j];
    const lo = new Uint8Array(d.length * 2 + c.length); for (let i = 0; i < d.length; i++) { lo[i] = d[i] & 255; lo[d.length+i] = (d[i] >> 8) & 255; } lo.set(c, d.length * 2);
    const gz = new Uint8Array(await new Response(new Blob([lo]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()), r = this.cap.resumen();
    const j = JSON.stringify({ nadie: 'prueba', v: 1, n, q: Q, coef: nom, dims: F[0]?.slice(4), t: F.map(x => Math.round(x[0] * 10) / 10), et: F.map(x => x[1]), motor: r.modo, porSegundo: +r.fps.toFixed(1), camara: +r.camara.toFixed(1), proceso: Math.round(r.proceso), retardo: Math.round(r.retardo), pantalla: [innerWidth, innerHeight], datos: b64(gz) });
    this.archivo = new File([j], 'nadie-prueba.txt', { type: 'text/plain' }); this.p.innerHTML = ''; this.p.append(`Listo. El archivo (${(j.length / 1e6).toFixed(1)} MB) lleva los puntos de tu cara, no tu imagen ni tu voz. No sale de aquí si no lo compartes.`); const fila = document.createElement('div'); fila.className = 'fila';
    const boton = (t, c, f) => { const b = document.createElement('button'); b.textContent = t; b.className = c; b.onclick = f; fila.append(b); }, bajar = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(this.archivo); a.download = this.archivo.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };
    if (navigator.canShare?.({ files: [this.archivo] })) boton('Compartir', 'liso', () => navigator.share({ files: [this.archivo] }).catch(e => { if (e.name !== 'AbortError') bajar(); })); boton('Descargar', 'fuerte', bajar); boton('Repetir', 'liso', () => { fila.remove(); this.empezar(); }); boton('Cerrar', 'liso', () => { fila.remove(); this.parar(); }); this.p.after(fila); this.s.style.display = 'none';
  }
  parar() { document.body.classList.remove('probando'); this.et = null; this.div.querySelector('.fila')?.remove(); }
}
