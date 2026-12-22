// Rótulos pintados: una sola textura para todos los letreros del pueblo
import * as THREE from '../lib/three.module.min.js';
import { M, Geo } from './geo.js';
import { U } from './material.js';
export function rotulos(V, H, C, mat, semilla) {
  const m = H.marco, lista = V.rotulos.slice(); lista.push({ placa: 1, texto: 'San Lorenzo de El Escorial', sub: 'maqueta viva · semilla ' + semilla, ancho: 19, alto: 1.36, fondo: [.62, .48, .26], tinta: [.2, .13, .07] });
  const W = 2048, A = 2048, c = document.createElement('canvas'); c.width = W; c.height = A; const x = c.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, W, A); let px = 4, py = 4, fila = 0; const css = q => `rgb(${q.map(v => Math.round(v * 255)).join(',')})`;
  const vistos = new Map(), g = new Geo(), uv = [];
  for (const r of lista) {
    const k = r.texto + r.ancho + r.alto + r.fondo; let q = vistos.get(k);
    if (!q) { const h = r.placa ? 96 : 60, w = Math.min(1900, Math.round(h * r.ancho / r.alto)); if (px + w + 6 > W) { px = 4; py += fila + 6; fila = 0; } fila = Math.max(fila, h); x.fillStyle = css(r.fondo); x.fillRect(px - 2, py - 2, w + 4, h + 4); x.fillStyle = css(r.tinta); x.textAlign = 'center'; x.textBaseline = 'middle';
      if (r.placa) { const gr = x.createLinearGradient(px, py, px, py + h); gr.addColorStop(0, '#c9a35c'); gr.addColorStop(.5, '#a27f42'); gr.addColorStop(1, '#8a6a35'); x.fillStyle = gr; x.fillRect(px - 2, py - 2, w + 4, h + 4); x.strokeStyle = '#5d4522'; x.lineWidth = 2; x.strokeRect(px + 7, py + 7, w - 14, h - 14); x.fillStyle = '#33220f'; x.font = '700 40px "Alegreya SC", Alegreya, Georgia, serif'; x.fillText(r.texto, px + w / 2, py + 37); x.font = 'italic 500 23px Alegreya, Georgia, serif'; x.fillText(r.sub, px + w / 2, py + 71); }
      else { x.strokeStyle = css(r.tinta); x.globalAlpha = .35; x.lineWidth = 2; x.strokeRect(px + 4, py + 4, w - 8, h - 8); x.globalAlpha = 1; let t = 38; do { x.font = `700 ${t}px "Alegreya Sans SC", "Alegreya Sans", Verdana, sans-serif`; t -= 1; } while (x.measureText(r.texto).width > w - 24 && t > 12); x.fillText(r.texto, px + w / 2, py + h / 2 + 1); }
      q = [px / W, 1 - (py + h) / A, (px + w) / W, 1 - py / A]; vistos.set(k, q); px += w + 6; }
    g.bid = r.b ?? -1; g.pinta([1, 1, 1], M.LISO); const a = r.ancho / 2, b = r.alto / 2, cara = (P0, P1, P2, P3) => { g.quad(P0, P1, P2, P3); uv.push(q[0], q[1], q[2], q[1], q[2], q[3], q[0], q[3]); };
    if (r.placa) { const X = (m.x0 + m.x1) / 2, Y = (m.yt + m.yb) / 2 + .16, Z = m.z1 + .03; cara([X - a, Y - b, Z], [X + a, Y - b, Z], [X + a, Y + b, Z], [X - a, Y + b, Z]); const E = m.x1 + .03, Zc = (m.z0 + m.z1) / 2; cara([E, Y - b, Zc + a], [E, Y - b, Zc - a], [E, Y + b, Zc - a], [E, Y + b, Zc + a]); }
    else if (r.libre !== undefined) { for (const s of [1, -1]) if (r.libre) cara([r.x + s * .02, r.y - b, r.z + s * a], [r.x + s * .02, r.y - b, r.z - s * a], [r.x + s * .02, r.y + b, r.z - s * a], [r.x + s * .02, r.y + b, r.z + s * a]); else cara([r.x - s * a, r.y - b, r.z + s * .02], [r.x + s * a, r.y - b, r.z + s * .02], [r.x + s * a, r.y + b, r.z + s * .02], [r.x - s * a, r.y + b, r.z + s * .02]); }
    else { const s = r.s; cara([r.x - s * a, r.y - b, r.z], [r.x + s * a, r.y - b, r.z], [r.x + s * a, r.y + b, r.z], [r.x - s * a, r.y + b, r.z]); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (U.uAtlas.value) U.uAtlas.value.dispose(); U.uAtlas.value = t;
  const geo = g.geometria(); geo.setAttribute('tuv', new THREE.BufferAttribute(new Float32Array(uv), 2)); const M2 = new THREE.Mesh(geo, mat); M2.receiveShadow = true; M2.frustumCulled = false; return M2;
}
