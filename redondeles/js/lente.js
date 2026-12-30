// La mirilla: el Sol visto desde el agujero, con la Luna delante o con la forma que se dibuje. Un radio de Sol es this.k píxeles.
import { LUNA } from './sol.js';
export class Lente {
  constructor(nodo) { this.n = nodo; this.c = nodo.getContext('2d'); this.m = document.createElement('canvas'); }
  get k() { return this.n.clientWidth / 2 / 1.95; }
  pinta(luna, silueta, t) { const { n, c } = this, dpr = Math.min(devicePixelRatio || 1, 3), W = Math.round(n.clientWidth * dpr); if (!W) return; if (n.width != W) { n.width = n.height = W; this.m.width = this.m.height = W; }
    const R = W / 2, k = R / 1.95; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W); c.save(); c.beginPath(); c.arc(R, R, R, 0, 7); c.clip(); c.fillStyle = '#120d0b'; c.fillRect(0, 0, W, W); c.translate(R, R);
    const g = c.createRadialGradient(0, 0, k * .7, 0, 0, k * 1.9); g.addColorStop(0, 'rgba(255,150,50,.5)'); g.addColorStop(1, 'rgba(255,110,30,0)'); c.fillStyle = g; c.fillRect(-R, -R, W, W);
    const s = c.createRadialGradient(0, 0, 0, 0, 0, k * (silueta ? 1.35 : 1)); s.addColorStop(0, '#fff6cf'); s.addColorStop(.6, '#ffdf7e'); s.addColorStop(1, '#f59a2c'); c.fillStyle = s; c.beginPath();
    if (silueta) { silueta.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * k, -y * k)); c.closePath(); } else c.arc(0, 0, k, 0, 7);
    c.shadowColor = '#ff9a3c'; c.shadowBlur = k * (.25 + .04 * Math.sin(t * 1.3)); c.fill(); c.shadowBlur = 0;
    if (!silueta) { const x = luna.x * k, y = -luna.y * k, r = k * LUNA, f = c.createRadialGradient(x, y, r * .5, x, y, r); f.addColorStop(0, '#15110f'); f.addColorStop(1, '#2b221d'); c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,220,180,.05)'; for (const [a, b, q] of [[-.3, .3, .24], [.2, .4, .15], [.35, -.1, .2], [-.15, -.35, .13], [-.5, -.1, .1]]) { c.beginPath(); c.arc(x + a * r, y - b * r, q * r, 0, 7); c.fill(); } }
    c.restore(); }
}
