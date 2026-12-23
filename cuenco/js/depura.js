// ?debug: volumen, puntos, partículas, tiempos y retardo.
const $ = id => document.getElementById(id), HU = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
export class Depura {
  constructor() { this.g = $('dlienzo').getContext('2d'); this.t = 0; }
  une(dib) { const f = () => { dib.verVol = $('dvol').checked ? .62 : 0; dib.verAgua = $('dagua').checked; }; $('dvol').onchange = $('dagua').onchange = f; f(); }
  pinta({ M, fl, mundo, dib, manos, vol, cinta, ras, sensor, falsa }) {
    const c = $('dlienzo'), g = this.g, w = innerWidth, h = innerHeight; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.clearRect(0, 0, w, h);
    if ($('dpuntos').checked) manos.forEach((m, i) => { g.strokeStyle = g.fillStyle = i ? '#7fe3ff' : '#ffe27f'; g.lineWidth = 1.2; g.beginPath(); for (const [a, b] of HU) { g.moveTo(...dib.aPantalla(m.J[a])); g.lineTo(...dib.aPantalla(m.J[b])); } g.stroke(); for (const p of m.J) { const [x, y] = dib.aPantalla(p); g.fillRect(x - 2, y - 2, 4, 4); } });
    const V = M.fase !== 'portada' && vol[0] ? vol[0] : null; const t = performance.now(); if (t - this.t < 200) return; this.t = t; const f = (x, n = 1) => Number(x || 0).toFixed(n), e = fl.est, G = fl.g, r = ras?.est || {};
    $('dtexto').textContent = `imagen      ${f(M.fps, 0)} fps · ${dib.W}×${dib.H} (nitidez ${f(dib.dpr, 2)}) · ${M.gpu || ''}
fluido      nivel ${M.nivel}/4 · celda ${f(fl.h * 10)} mm · ${G.join('×')} · ${M.pasos} pasos/fotograma${mundo.saltos ? ` · ${mundo.saltos} saltos` : ''}
partículas  ${e.vivas || 0} vivas de ${fl.n} · ${e.surf || 0} dibujadas · en la mano ${f(e.mlMano, 0)} ml
tiempos     agua ${f(M.msSim, 2)} ms/paso · dibujo ${f(M.msDib, 2)} ms · CPU ${f(M.cpu, 2)} ms · calibrado ${f(M.calibra, 2)} ms/paso
seguimiento ${falsa ? 'mano de mentira' : `${r.modo} en ${r.donde} · modelo ${f(r.ms, 0)} ms · cada ${f(cinta.inter, 0)} ms`}
retardo     ${falsa ? '—' : `${f(cinta.lat, 0)} ms análisis · ${f(cinta.ret, 0)} ms captura→pantalla · cámara cada ${f(M.captura, 0)} ms`}
mano        ${V ? `a ${f(-V.c[2], 0)} cm · ${f(mundo.vmano, 0)} cm/s · dedos juntos ${f(r.junta, 2)} · ahuecada ${f(r.ahueca, 2)} · nivelada ${f(r.nivela, 0)}° · inclinada ${f(r.inclina, 0)}°` : 'no la veo'}
gravedad    ${sensor.vivo ? 'sensor' : (sensor.mano ? 'puesta con el dedo' : 'supuesta') + ' (sensor: ' + sensor.permiso + ')'} · arriba ${mundo.R[1].map(v => f(v, 2)).join(' ')}${M.errores.length ? '\n' + M.errores.slice(-3).join('\n') : ''}`;
  }
}
