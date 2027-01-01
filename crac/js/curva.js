// La curva de fuerza, que se dibuja sola y en grande detrás de la varilla mientras se dobla: a la derecha, cuánto se ha doblado; arriba, cuánto se resiste.
const { min, max, abs, round } = Math;
export class Curva {
  constructor(lienzo) { this.l = lienzo; this.c = lienzo.getContext('2d'); this.p = []; this.tinta = '#fff'; this.mide(); }
  mide() { const q = min(2, devicePixelRatio || 1), W = this.W = innerWidth, H = this.H = innerHeight; this.l.width = W * q; this.l.height = H * q; this.c.setTransform(q, 0, 0, q, 0, 0); this.pinta(); }
  limpia(tinta, mat) { this.tinta = tinta; this.mat = mat; this.p = []; this.y = 0; this.eje = mat.eje; this.pinta(); }
  // dónde cae un punto: lo que se dobla tiene el cero en medio; lo que se estira, a la izquierda
  pos(x, y) { const { W, H, mat } = this, a = min(W * .46, H * .5), u = mat.tau; return [u ? W / 2 - a * .9 + x / this.eje * a * 1.8 : W / 2 + x / this.eje * a, H * (u ? .52 : .45) - max(-1.3, min(1.3, y)) * H * .2]; }
  pinta() { const { c, W, H, p } = this; c.clearRect(0, 0, W, H); if (!this.mat || !p.length) return; const u = this.mat.tau, a = min(W * .46, H * .5), [x0, y0] = this.pos(0, 0); c.strokeStyle = c.fillStyle = this.tinta; c.lineWidth = 1; c.beginPath(); c.moveTo(W / 2 - a, y0); c.lineTo(W / 2 + a, y0); c.moveTo(x0, y0 - H * .24); c.lineTo(x0, y0 + (u ? 0 : H * .24)); c.stroke();
    c.font = '600 15px system-ui,sans-serif'; c.textAlign = 'right'; c.fillText(u ? 'estirado' : 'doblado', W / 2 + a - 4, y0 + 19); c.save(); c.translate(x0 - 7, y0 - H * .24); c.rotate(-Math.PI / 2); c.fillText('fuerza', 0, 0); c.restore(); for (let i = 1; i < p.length; i++) this.trazo(i); }
  trazo(i) { const { c, p } = this; c.strokeStyle = this.tinta; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...this.pos(...p[i - 1])); c.lineTo(...this.pos(...p[i])); c.stroke(); }
  apunta(v) { if (v.rota && !this.p.length || this.fin == v) return; let [x, y] = v.medida(); const p = this.p; if (v.rota) { if (p.length) { p.push([p.at(-1)[0], 0]); this.trazo(p.length - 1); } this.fin = v; return; }
    // suelta ya no hace fuerza: no se pinta el temblor. Y si se sale, se encoge todo
    this.y = v.dedo ? this.y + (y - this.y) * .4 : 0; if (abs(x) > this.eje * .97) { this.eje = abs(x) * 1.3; this.pinta(); } if (!p.length) { if (!v.dedo || abs(x) < .03) return; p.push([0, 0]); this.pinta(); } const u = p.at(-1); if (abs(x - u[0]) < (v.dedo ? .008 : .05) && abs(this.y - u[1]) < .012) return; p.push([x, this.y]); if (p.length > 1500) { p.splice(0, 500); this.pinta(); } this.trazo(p.length - 1); }
  // para guardarla: pocos puntos y siempre hacia la derecha
  resumen() { const p = this.p, n = p.length; if (n < 4) return null; const s = (p.find(q => abs(q[0]) > .1) || p.at(-1))[0] < 0 ? -1 : 1, k = max(1, n / 150), r = []; for (let i = 0; i < n; i += k) { const q = p[i | 0]; r.push(round(q[0] * s * 100) / 100, round(q[1] * s * 100) / 100); } const u = p.at(-1); r.push(round(u[0] * s * 100) / 100, round(u[1] * s * 100) / 100); return r; }
}
