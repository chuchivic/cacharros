// Todo lo dibujado en 2D: los textos de los mensajes, los gatos, los rótulos y las pantallas. Va en una sola lámina que comparten todas las escenas.
import * as THREE from 'three';
import { material } from './mundo.js';
import { azar } from './ruta.js';

export const LETRA = '"Varela Round", sans-serif', ROTULO = '"Tilt Neon", "Varela Round", sans-serif';
export const css = (h) => '#' + h.toString(16).padStart(6, '0');

export const TEXTOS = {
  voy: 'voy', quien: '¿quién eres?', jaja: 'jajaja', jajano: 'jajajaja no', pan: 'compra pan', visto: 'ah, vale', prisa: '¿estás?\n¿estás?\n¿estás?',
  bateria1: 'me queda un 2 %', bateria2: 'si no contesto\nes que he mu', foto1: 'sal tú, que\nyo salgo mal', foto2: 'bórrala',
  oyes: '¿me oyes?', fatal: 'te oigo fatal', tunel: 'es que voy\npor el aire', ahora: '¿y ahora?', vuelo: 'no mires abajo',
  yallego: 'ya llego', equivoco: 'perdona, no\nera para ti', borra: '¿esto cómo\nse borra?', perdona: 'perdona, acabo\nde verlo', escribiendo: 'escribiendo...', manana: '¿era para hoy?',
  hablar: 'tenemos que hablar', cadena: 'reenvía esto a diez\no te saldrá un grano',
  cobertura: '¿aquí hay\ncobertura?', playa: 'estoy en la playa', glub: 'glub', cante: '¿quién canta?', tesoro: '¿esto es tuyo?',
  segun: 'según lo hablado', adjunto: 'te adjunto\nel adjunto', clasificado: 'aprobado por\nuna máquina', contesta: 'contesta', contestaa: 'CONTESTA', interroga: '?????', pizza: 'urgente:\n¿pizza o pizza?',
  feliz: 'feliz 2019', cenas: '¿cenas hoy?\n(14 de marzo)', vivo: '¿sigues vivo?', enhorabuena: '¡enhorabuena!\n¿ya anda?',
  vistas: 'qué vistas', japon: 'aquí ya es\nmañana', yase: 'ya sé que es tarde', casi: 'cinco minutos\ny estoy',
  bien: '¿estás bien?', si: 'sí', seguro: '¿seguro?', ok: 'ok', comido: '¿has comido?', nada: '', audio7: null, emoji: null, gato1: null, gato2: null, gato3: null, gato4: null,
};

function cara(x, w, h, tipo) { // las caras del mensaje de caritas: inventadas
  [0, 1, 2].forEach((i) => { const cx = w * (0.2 + 0.3 * i), cy = h / 2, r = h * 0.3; x.fillStyle = '#ffd23a'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = x.fillStyle = '#2a1030'; x.lineWidth = r * 0.14; x.lineCap = 'round'; for (const l of [-1, 1]) { x.beginPath(); x.arc(cx + l * r * 0.4, cy - r * 0.12, r * 0.2, Math.PI, 0); x.stroke(); } x.beginPath(); x.arc(cx, cy + r * 0.12, r * 0.5, 0, Math.PI); x.fill(); x.fillStyle = '#18d8ff'; x.beginPath(); x.ellipse(cx + r * 0.85, cy + r * 0.1, r * 0.16, r * 0.26, 0.5, 0, 7); x.fill(); });
}
function gato(x, w, h, n) { // cuatro fotos de gatos, ninguna buena
  const g = x.createLinearGradient(0, 0, w, h), F = [['#3a1a78', '#ff4a8c'], ['#04040c', '#10103a'], ['#0d5f6a', '#a8ff2e'], ['#7a1c4a', '#ffa21f']][n]; g.addColorStop(0, F[0]); g.addColorStop(1, F[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const pelo = ['#ff9a3a', '#0a0812', '#e8e4f4', '#b8b0c8'][n], osc = ['#c8601a', '#000', '#8a86a8', '#6a6284'][n], cabeza = (cx, cy, r, a = 1, abre = 1) => {
    x.save(); x.globalAlpha = a; x.translate(cx, cy); x.fillStyle = pelo; for (const l of [-1, 1]) { x.beginPath(); x.moveTo(l * r * 0.95, -r * 0.15); x.lineTo(l * r * 0.86, -r * 1.25); x.lineTo(l * r * 0.2, -r * 0.8); x.fill(); x.fillStyle = '#ff8ab0'; x.beginPath(); x.moveTo(l * r * 0.8, -r * 0.5); x.lineTo(l * r * 0.78, -r * 1.02); x.lineTo(l * r * 0.42, -r * 0.8); x.fill(); x.fillStyle = pelo; } x.beginPath(); x.ellipse(0, 0, r, r * 0.86, 0, 0, 7); x.fill();
    x.strokeStyle = osc; x.lineWidth = r * 0.08; x.lineCap = 'round'; for (const k of [-0.22, 0, 0.22]) { x.beginPath(); x.moveTo(k * r, -r * 0.82); x.lineTo(k * r * 0.7, -r * 0.5); x.stroke(); }
    for (const l of [-1, 1]) if (abre > 0) { x.fillStyle = ['#a8ff2e', '#e8ff5a', '#18d8ff', '#ffd23a'][n]; x.beginPath(); x.ellipse(l * r * 0.42, -r * 0.05, r * 0.25, r * 0.25 * abre, 0, 0, 7); x.fill(); x.fillStyle = '#08040c'; x.beginPath(); x.ellipse(l * r * 0.42, -r * 0.05, r * (n === 1 ? 0.19 : 0.07), r * 0.21 * abre, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(l * r * 0.42 - r * 0.07, -r * 0.13, r * 0.05, 0, 7); x.fill(); } else { x.beginPath(); x.arc(l * r * 0.42, -r * 0.1, r * 0.2, 0.3, Math.PI - 0.3); x.stroke(); }
    x.fillStyle = '#ff6a9a'; x.beginPath(); x.moveTo(-r * 0.1, r * 0.2); x.lineTo(r * 0.1, r * 0.2); x.lineTo(0, r * 0.32); x.fill(); x.strokeStyle = n === 1 ? '#5a5478' : '#3a2030'; x.lineWidth = r * 0.045; for (const l of [-1, 1]) { x.beginPath(); x.arc(l * r * 0.13, r * 0.36, r * 0.13, 0.1, Math.PI - 0.1); x.stroke(); for (const k of [-0.1, 0.08, 0.26]) { x.beginPath(); x.moveTo(l * r * 0.45, r * (0.25 + k * 0.4)); x.lineTo(l * r * 1.15, r * (0.2 + k)); x.stroke(); } } x.restore(); };
  const panza = (cx, cy, a, b) => { x.fillStyle = pelo; x.beginPath(); x.ellipse(cx, cy, a, b, 0, 0, 7); x.fill(); };
  if (n === 0) { panza(w * 0.56, h * 0.8, w * 0.36, h * 0.26); x.strokeStyle = osc; x.lineWidth = w * 0.03; for (const k of [0.52, 0.64, 0.76]) { x.beginPath(); x.arc(w * k, h * 0.6, h * 0.16, 0.2, 1.4); x.stroke(); } cabeza(w * 0.34, h * 0.55, h * 0.27, 1, 0); }
  if (n === 1) { cabeza(w * 0.5, h * 0.55, h * 0.32); }
  if (n === 2) { for (let i = 5; i >= 0; i--) { x.globalAlpha = i ? 0.22 : 1; panza(w * (0.55 + 0.05 * i), h * 0.66, w * 0.24, h * 0.17); x.globalAlpha = 1; } for (let i = 4; i >= 0; i--) cabeza(w * (0.34 + 0.06 * i), h * 0.45, h * 0.22, i ? 0.25 : 1); }
  if (n === 3) cabeza(w * 0.56, h * 0.42, h * 0.72);
}

/** Lámina común: cada dibujo ocupa un hueco, y uv(clave) dice cuál. */
export class Lamina {
  constructor(w = 4096, h = 3072) {
    this.c = Object.assign(document.createElement('canvas'), { width: w, height: h }); this.x = this.c.getContext('2d'); this.w = w; this.h = h; this.px = this.py = 4; this.fila = 0; this.d = new Map();
    const L = (t) => (t === null ? 9 : t.split('\\n').length); for (const [k, t] of Object.entries(TEXTOS).sort((a, b) => L(b[1]) - L(a[1]))) if (t !== null && t !== '') this.texto(k, t); else if (k.startsWith('gato')) this.hueco(k, 330, 330, (x, a, b) => gato(x, a, b, +k[4] - 1), true); else if (k === 'emoji') this.hueco(k, 400, 150, cara); else if (k === 'audio7') this.hueco(k, 430, 230, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(50, 50); x.lineTo(50, 180); x.lineTo(150, 115); x.fill(); x.font = `100px ${LETRA}`; x.textBaseline = 'middle'; x.fillText('7:00', 180, 122); });
  }
  hueco(k, w, h, pinta, foto = false) { if (this.px + w + 4 > this.w) { this.px = 4; this.py += this.fila + 8; this.fila = 0; } if (this.py + h > this.h) throw new Error('No cabe en la lámina: ' + k); const e = { x: this.px, y: this.py, w, h, foto }; this.x.save(); this.x.translate(e.x, e.y); this.x.beginPath(); this.x.rect(0, 0, w, h); this.x.clip(); pinta(this.x, w, h); this.x.restore(); this.px += w + 8; this.fila = Math.max(this.fila, h); this.d.set(k, e); return e; }
  texto(k, t) { const L = t.split('\n'), x = this.x; x.font = `84px ${LETRA}`; const w = Math.ceil(Math.max(...L.map((l) => x.measureText(l).width)) + 88), h = L.length * 92 + 58; this.hueco(k, Math.max(w, 170), h, (x, W) => { x.font = `84px ${LETRA}`; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; L.forEach((l, i) => x.fillText(l, W / 2, 29 + 46 + i * 92 + 4)); }); }
  /** Rótulo de neón: las letras, con su halo, sobre negro. */
  rotulo(t, color, { marco = true, px = 68 } = {}) {
    const k = `#${t}${color}${marco}${px}`; if (this.d.has(k)) return k; const x = this.x, f = `${px}px ${ROTULO}`; x.font = f; const L = t.split('\n'), w = Math.ceil(Math.max(...L.map((l) => x.measureText(l).width)) + px * 1.1), h = Math.ceil((L.length * 1.12 + 0.75) * px);
    this.hueco(k, w, h, (x) => { x.fillStyle = '#06030e'; x.fillRect(0, 0, w, h); x.strokeStyle = x.fillStyle = x.shadowColor = css(color); x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle'; const pinta = () => { L.forEach((l, i) => x.fillText(l, w / 2, px * (0.98 + i * 1.12))); if (marco) { x.lineWidth = px * 0.06; x.beginPath(); x.roundRect(px * 0.16, px * 0.16, w - px * 0.32, h - px * 0.32, px * 0.3); x.stroke(); } }; for (const b of [0.35, 0.16]) { x.shadowBlur = px * b; pinta(); } x.shadowBlur = 0; x.globalAlpha = 0.62; x.fillStyle = x.strokeStyle = '#fff'; pinta(); }); return k;
  }
  uv(k) { const e = this.d.get(k); return [e.x / this.w, 1 - (e.y + e.h) / this.h, e.w / this.w, e.h / this.h]; }
  /** Metros de ancho y alto para que las letras midan siempre lo mismo. */
  mide(k, alto = 1) { const e = this.d.get(k), f = e.foto ? alto / e.h : alto / 150; return [e.w * f, e.h * f]; }
  get textura() { if (!this.tex) { this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.NoColorSpace; this.tex.anisotropy = 4; } return this.tex; }
}

/** Rótulos de una escena, en una sola malla. */
export class Rotulos {
  constructor(lamina) { this.l = lamina; this.p = []; this.u = []; this.i = []; }
  pon(k, en, alto, giroY = 0, giroX = 0) { const e = this.l.d.get(k), w = alto * e.w / e.h, [a, b, c, d] = this.l.uv(k), m = new THREE.Matrix4().compose(new THREE.Vector3(...en), new THREE.Quaternion().setFromEuler(new THREE.Euler(giroX, giroY, 0, 'YXZ')), new THREE.Vector3(w / 2, alto / 2, 1)), n = this.p.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(...new THREE.Vector3(x, y, 0).applyMatrix4(m).toArray()); this.u.push(a + c * (x + 1) / 2, b + d * (y + 1) / 2); } this.i.push(n, n + 1, n + 2, n, n + 2, n + 3); return this; }
  malla(nombre, fuerza = 1.5) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); const M = new THREE.Mesh(g, material({ side: THREE.DoubleSide, propios: { tImg: { value: this.l.textura } }, vert: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }', frag: `uniform sampler2D tImg; varying vec2 vU; varying vec3 vW; void main(){ vec3 c = pow(texture2D(tImg, vU).rgb, vec3(2.2)) * ${fuerza.toFixed(2)}; gl_FragColor = vec4(revela(bruma(c, vW)), 1.0); }` })); M.name = nombre; return M; }
}

/** Un lienzo para una pantalla. */
export function lienzo(w, h) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return { c, x: c.getContext('2d'), t }; }
export const siembra = (n, f) => Array.from({ length: n }, (_, i) => f(i, (k) => azar(i * 17 + k * 7919)));
