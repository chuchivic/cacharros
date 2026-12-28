// Lo que hay por las calles: balcones con gente, guirnaldas, farolas, la plaza llena, la avenida y la torre del reloj.
// Los sitios salen de js/plano.js. Todas las bombillas de la ciudad se juntan aquí en una sola llamada.
import * as THREE from 'three';
import { Obra, solido, serie, pose, bombillas, lienzo, pantalla } from './obra.js';
import { gente, multitud } from './gente.js';
import { BALCONES, GUIRNALDAS, ARCOS, PORTALES, TORRE, RASCA, CASA, CERDITO, dS0, dS1, dP1, dT, dF, calle } from './plano.js';
import { desvio, AZOTEA, TERRAZA, SALON, PLAZA } from './pista.js';
import { cerdito } from './cerdito.js';
import { azar } from './ritmo.js';

const ORO = 0xff9a2a, FIESTA = [0xffa02a, 0xff2a2a, 0x30e050, 0x2a80ff, 0xffa02a, 0xff40b0];
const MEDIOS = [0xb84a54, 0x4a78b0, 0x4f8f5d, 0x8a5aa8, 0xb86a3a, 0x3f8a8e]; // ropa de los que pasan rozando: ni blanca ni negra, para que no destelle
const giro = (lado) => (lado < 0 ? Math.PI / 2 : -Math.PI / 2); // lo que mira a +Z pasa a mirar a la calle

function balcon() {
  const o = new Obra(), H = 0x1b1d2a; o.caja(3.4, 0.16, 1.15, { en: [0, -0.08, 0.57], color: 0xcdbb9c }).caja(3.1, 0.12, 0.9, { en: [0, -0.22, 0.45], color: 0xa8977c }).caja(3.4, 0.055, 0.055, { en: [0, 1.0, 1.10], color: H }).caja(3.4, 0.04, 0.04, { en: [0, 0.12, 1.10], color: H });
  for (let i = 0; i < 10; i++) o.caja(0.025, 0.9, 0.025, { en: [-1.66 + i * 3.32 / 9, 0.55, 1.10], color: H }); for (const l of [-1, 1]) o.caja(0.05, 0.05, 1.1, { en: [l * 1.68, 1.0, 0.55], color: H }).caja(0.04, 0.04, 1.1, { en: [l * 1.68, 0.12, 0.55], color: H });
  o.caja(2.3, 2.7, 0.04, { en: [0, 1.35, 0.03], color: 0xffa24a, emite: 0.38 }).caja(0.07, 2.7, 0.06, { en: [0, 1.35, 0.05], color: 0x6a3a1c }); for (const l of [-1, 1]) o.caja(0.14, 2.9, 0.14, { en: [l * 1.2, 1.4, 0.06], color: 0xf0e6d2 }).caja(0.62, 2.7, 0.07, { en: [l * 1.62, 1.35, 0.07], color: 0x4a9478 }); o.caja(2.7, 0.2, 0.2, { en: [0, 2.82, 0.08], color: 0xf0e6d2 });
  o.caja(1.7, 0.72, 0.03, { en: [0.1, 0.56, 1.145] }).caja(1.7, 0.10, 0.035, { en: [0.1, 0.27, 1.146], color: 0xffc83a, emite: 0.15 }); // el mantón
  for (const x of [-1.35, 1.3]) o.tubo(0.15, 0.11, 0.24, { en: [x, 0.12, 0.92], color: 0xb4532e }, 8).bola(0.21, { en: [x, 0.40, 0.92], color: 0x2e6a35 }, 7); return o.geometria();
}
function coche() {
  const o = new Obra(); o.blanda(1.8, 0.62, 4.2, 0.18, { en: [0, 0.62, 0] }, 1).blanda(1.55, 0.55, 2.1, 0.2, { en: [0, 1.12, 0.15], color: 0x11151f }, 1).caja(0.5, 0.16, 0.2, { en: [0, 1.46, 0.1], color: 0x7cff9a, emite: 1.2 });
  for (const l of [-1, 1]) { o.caja(0.34, 0.14, 0.05, { en: [l * 0.62, 0.66, -2.10], color: 0xfff0cc, emite: 2 }).caja(0.34, 0.12, 0.05, { en: [l * 0.62, 0.70, 2.10], color: 0xff2a1a, emite: 1.6 }); for (const z of [-1.3, 1.3]) o.tubo(0.33, 0.33, 0.2, { en: [l * 0.82, 0.33, z], giro: [0, 0, Math.PI / 2], color: 0x0a0a0e }, 10); } return o.geometria();
}

/** Esfera del reloj de la torre: las 23:59 hasta la primera campanada. */
export class Esfera {
  constructor() { this.L = lienzo(512, 512); this.pon(-1); }
  pon(m) { // minutos respecto a las doce
    if (m === this.m) return; this.m = m; const { x, t } = this.L, C = 256; x.fillStyle = '#ffe9b8'; x.fillRect(0, 0, 512, 512); const g = x.createRadialGradient(C, C, 40, C, C, 256); g.addColorStop(0, '#fff6da'); g.addColorStop(1, '#f2bf66'); x.fillStyle = g; x.beginPath(); x.arc(C, C, 250, 0, 7); x.fill(); x.strokeStyle = '#3a2414'; x.lineWidth = 14; x.beginPath(); x.arc(C, C, 246, 0, 7); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(C, C, 222, 0, 7); x.stroke();
    x.fillStyle = '#2a1a10'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 52px "Barlow Condensed", sans-serif'; 'XII I II III IIII V VI VII VIII IX X XI'.split(' ').forEach((n, i) => { x.save(); x.translate(C, C); x.rotate(i * Math.PI / 6); x.fillText(n, 0, -186); x.restore(); }); for (let i = 0; i < 60; i++) { x.save(); x.translate(C, C); x.rotate(i * Math.PI / 30); x.fillRect(-2, -234, 4, i % 5 ? 10 : 20); x.restore(); }
    const aguja = (a, l, w) => { x.save(); x.translate(C, C); x.rotate(a); x.beginPath(); x.moveTo(-w, 34); x.lineTo(-w * 1.5, -l * 0.6); x.lineTo(0, -l); x.lineTo(w * 1.5, -l * 0.6); x.lineTo(w, 34); x.fill(); x.restore(); }; aguja(m * Math.PI / 360, 128, 9); aguja(m * Math.PI / 30, 206, 6); x.beginPath(); x.arc(C, C, 15, 0, 7); x.fill(); t.needsUpdate = true;
  }
}
/** Lo que echan por la tele, que es lo mismo que sale en la pantalla de la plaza: el reloj y la campanada que va. */
export class Tele {
  constructor() { this.L = lienzo(640, 360); this.pon('23:59', 'Preparen las uvas'); }
  pon(grande, pie, k = 0) {
    const { x, t } = this.L, g = x.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, k ? '#5a0f3c' : '#1a1458'); g.addColorStop(1, k ? '#c8323c' : '#6a2a78'); x.fillStyle = g; x.fillRect(0, 0, 640, 360); x.fillStyle = '#ffd98a'; for (let i = 0; i < 46; i++) { x.globalAlpha = 0.25 + 0.6 * azar(i + k * 50); x.beginPath(); x.arc(640 * azar(i * 3 + k), 250 * azar(i * 7 + 2 * k), 2 + 4 * azar(i), 0, 7); x.fill(); } x.globalAlpha = 1;
    for (let i = 0; i < 12; i++) { const a = (i - 5.5) * 0.098, px = 320 + Math.sin(a) * 560, py = 846 - Math.cos(a) * 560; x.fillStyle = i < k ? '#5a7a2a' : '#a8e04a'; x.globalAlpha = i < k ? 0.35 : 1; x.beginPath(); x.ellipse(px, py, 13, 16, a, 0, 7); x.fill(); } x.globalAlpha = 1;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `700 ${grande.length > 6 ? 118 : 190}px "Barlow Condensed", sans-serif`; x.fillText(grande, 320, 142); x.fillStyle = '#ffdf9a'; x.font = '500 44px "Barlow Condensed", sans-serif'; x.fillText(pie, 320, 246); t.needsUpdate = true;
  }
}

export function calles(tele, esfera) {
  const G = new THREE.Group(), B = [], bom = (x, y, d, c = ORO, r = 0.07, fija = false) => B.push({ p: [x, y, -d], c, r, fija });
  // ---- balcones ----
  const mb = [], pb = []; BALCONES.forEach((b, i) => { const r = giro(b.lado); mb.push({ m: pose(b.x - b.lado * 0.02, b.y, -b.d, r), tinte: [0xc8323c, 0x2f6fb5, 0x3f8f5d, 0x7a4a9c][i % 4] }); for (let k = 0; k < b.gente; k++) { const a = (k - (b.gente - 1) / 2) * 0.82; pb.push({ m: pose(b.x - b.lado * (0.55 + 0.25 * azar(i * 9 + k)), b.y, -b.d + a, r + 0.5 * (azar(i * 5 + k) - 0.5) - b.lado * 0.45, 0.92 + 0.14 * azar(i + k * 40)) }); } for (let k = 0; k < 9; k++) bom(b.x - b.lado * 1.16, b.y + 1.02 - 0.16 * Math.sin(k / 8 * Math.PI), b.d - 1.6 + k * 0.4, FIESTA[(i + k) % 6], 0.035); });
  const luzBalcon = 'L += vec3(0.75, 0.40, 0.16) * enc * (0.35 + 0.65 * max(dot(n, vec3(0.0, 0.3, 0.0)), 0.0));'; const balc = serie('balcones', balcon(), solido({ tinte: true, calle: true, luzDe: luzBalcon }), mb), vecinos = gente('vecinos', pb);
  // ---- guirnaldas, farolas y arcos ----
  for (const g of GUIRNALDAS) for (let i = 0; i <= 17; i++) { const t = i / 17; bom(g.x0 + (g.x1 - g.x0) * t, g.y + 1.7 * (2 * t - 1) ** 2, g.d + 0.5 * Math.sin(i * 1.3), FIESTA[(g.k + (i % 3)) % 6], 0.085); }
  for (let d = 16; d < dT; d += 19) if (d < dS0 - 6 || d > dS1 + 8) for (const l of [-1, 1]) bom(desvio(d) + l * (calle(d) - 1.1), 5.6, d + (l > 0 ? 9 : 0), 0xffa040, 0.24);
  for (const a of ARCOS) { for (let i = 0; i <= 26; i++) { const t = Math.PI * i / 26; bom(a.x - 10.2 * Math.cos(t), 6.2 + 9.6 * Math.sin(t), a.d, i % 2 ? 0xffb850 : [0x2a80ff, 0xff3030, 0x30e050][a.k % 3], 0.10); } for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.75 : 1.7, t = Math.PI * i / 5; bom(a.x + r * Math.sin(t), 13.2 + r * Math.cos(t), a.d + 0.1, 0xffe9b0, 0.11); } }
  // ---- plaza: multitud, árbol, pantalla ----
  const c0 = dS1 + 5, c1 = dP1 - 3, xA = desvio((c0 + c1) / 2) - 17, dA = c0 + (c1 - c0) * 0.52, mu = [], ce = []; for (let i = 0; i < 1500; i++) { const d = c0 + (c1 - c0) * azar(i * 3 + 5), x0 = desvio(d), a = azar(i * 3 + 6) * 2 - 1, x = x0 + Math.sign(a) * (1.8 + 25 * Math.abs(a) ** 1.7), l = Math.abs(x - x0); if (l < 1.7 || Math.hypot(x - xA, d - dA) < 6.6 || mu.length > 800) continue; const r = Math.PI + (azar(i + 900) - 0.5) * 1.1, m = pose(x, 0, -d, l < 5 ? Math.atan2(x0 - x, 5) : r, 0.93 + 0.14 * azar(i + 70)); (l < 3.6 && ce.length < 26 ? ce : mu).push(l < 8 ? { m, tinte: MEDIOS[i % 6] } : { m }); }
  const masa = multitud(mu), cerca = gente('corro', ce, 'L += vec3(0.40, 0.25, 0.14) * enc;');
  { const n = 460; for (let i = 0; i < n; i++) { const t = i / n, r = 5.6 * (1 - t) + 0.15, a = t * 74; bom(xA + r * Math.cos(a), 1.6 + 20 * t, dA + r * Math.sin(a), FIESTA[Math.floor(azar(i) * 6)], 0.10); } bom(xA, 22.4, dA, 0xfff0c0, 0.75); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + 0.2, X = xA + 34 * Math.cos(a), D = dA + 46 * Math.sin(a); if (D < c0 || D > c1 + 8) continue; for (let i = 2; i < 18; i++) { const t = i / 18; bom(xA + (X - xA) * t, 21.5 - 5 * t - 4 * Math.sin(Math.PI * t), dA + (D - dA) * t, ORO, 0.085); } } }
  const o = new Obra(), xP = desvio(dP1) + 21.5, zP = -(dP1 - 0.9); o.caja(16.4, 9.8, 0.7, { en: [xP, 10.4, zP - 0.5], color: 0x15161f }).caja(18, 1.5, 5, { en: [xP, 0.75, zP + 2.2], color: 0x23202c }).tubo(0.35, 0.5, 20, { en: [xA, 10, -dA], color: 0x18301e }, 8); for (const l of [-1, 1]) o.caja(0.5, 14, 0.5, { en: [xP + l * 8.8, 7, zP - 0.3], color: 0x2a2c38 });
  const marco = o.malla('plaza', solido({ calle: true })), gigante = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 8.8), pantalla(tele.L.t, { fuerza: 1.1 })); gigante.position.set(xP, 10.4, zP); gigante.name = 'pantalla';
  // ---- coches ----
  const co = []; for (let d = dP1 + 6, k = 0; d < dT - 4; d += 10.5, k++) for (const l of [-1, 1]) if (azar(k * 2 + l + 400) > 0.28) co.push({ m: pose(desvio(d) + l * (3.4 + 3.2 * (k % 2)), 0, -d - 5 * azar(k + 20), l > 0 ? 0 : Math.PI), tinte: [0xf4f4f0, 0xf4f4f0, 0x20242e, 0xb02a34, 0x3a5a8a][Math.floor(azar(k * 3 + l + 9) * 5)] }); const coches = serie('coches', coche(), solido({ tinte: true, brillo: 0.6 }), co);
  // ---- torre del reloj ----
  const T = new Obra(), P = 0xe8d3a6, w = TORRE.ancho; T.desde(new THREE.Matrix4().makeTranslation(TORRE.x, 0, -TORRE.d)); T.caja(w + 1, 0.7, w + 1, { en: [0, 30.2, 0], color: P }).caja(w, 11, w, { en: [0, 36, 0], color: P, emite: 0.10 }).caja(w + 1.2, 0.8, w + 1.2, { en: [0, 41.8, 0], color: P, emite: 0.1 }); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.tubo(0.34, 0.34, 3.6, { en: [x * 2.4, 44, z * 2.4], color: P, emite: 0.15 }, 10).tubo(0, 0.5, 2.2, { en: [x * 4.4, 43.3, z * 4.4], color: 0x4a5f78 }, 6);
  T.caja(6.2, 0.5, 6.2, { en: [0, 46, 0], color: P }).tubo(0.3, 4.2, 4.2, { en: [0, 48.3, 0], giro: [0, Math.PI / 4, 0], color: 0x4a5f78 }, 4).tubo(0.06, 0.09, 5, { en: [0, 52.6, 0], color: 0xd0b070 }).tubo(0.35, 0.95, 1.5, { en: [0, 43.6, 0], color: 0xc08a3a, emite: 0.25 }, 14).bola(0.7, { en: [0, 53, 0], color: 0xffc84a, emite: 0.9 }, 14);
  T.pon(new THREE.TorusGeometry(TORRE.radio + 0.12, 0.24, 8, 40), { en: [0, TORRE.esfera, w / 2], color: 0xc08a3a, emite: 0.2 }).pon(new THREE.TorusGeometry(TORRE.radio + 0.12, 0.24, 8, 40), { en: [-w / 2, TORRE.esfera, 0], giro: [0, Math.PI / 2, 0], color: 0xc08a3a, emite: 0.2 }); const torre = T.malla('torre', solido({ luzDe: 'L += vec3(0.42, 0.24, 0.10) * smoothstep(26.0, 34.0, vW.y);' }));
  const a = new THREE.CircleGeometry(TORRE.radio, 40).translate(0, 0, w / 2 + 0.06), b = new THREE.CircleGeometry(TORRE.radio, 40).rotateY(-Math.PI / 2).translate(-w / 2 - 0.06, 0, 0), e = new THREE.BufferGeometry(); for (const k of ['position', 'uv']) e.setAttribute(k, new THREE.Float32BufferAttribute([...a.attributes[k].array, ...b.attributes[k].array], k === 'uv' ? 2 : 3)); e.setIndex([...a.index.array, ...[...b.index.array].map((i) => i + a.attributes.position.count)]);
  const cara = new THREE.Mesh(e, pantalla(esfera.L.t)); cara.position.set(TORRE.x, TORRE.esfera, -TORRE.d); cara.name = 'esfera';
  // ---- luces sueltas: la salida, la terraza de la familia, antenas y calles de los lados ----
  for (let i = 0; i <= 14; i++) { const t = i / 14; bom(-6 + 12 * t, AZOTEA + 3.1 - 0.8 * Math.sin(Math.PI * t), 3.4, FIESTA[i % 6], 0.05, true); bom(-6.3, AZOTEA + 3.1 - 0.7 * Math.sin(Math.PI * t), -7 + 10 * t, FIESTA[(i + 2) % 6], 0.05, true); }
  for (const l of [-1, 1]) for (let i = 0; i <= 20; i++) { const t = i / 20; bom(CASA.x + l * (2.9 - 0.1 * t), TERRAZA + 3.0 - 0.75 * Math.sin(Math.PI * t), dF - 3.4 + 10.6 * t, i % 2 ? ORO : 0xffe2a8, 0.05); } for (let i = 0; i <= 12; i++) { const t = i / 12; bom(CASA.x - 2.8 + 5.6 * t, TERRAZA + 3.0 - 0.5 * Math.sin(Math.PI * t), dF + 7.2, FIESTA[i % 6], 0.055); }
  for (const x of [RASCA.x0 + 1, RASCA.x0 + RASCA.ancho - 1]) for (const d of [RASCA.d0 + 1, RASCA.d1 - 1]) bom(x, RASCA.alto + 0.8, d, 0xff3020, 0.35, true);
  for (let i = -20; i <= 20; i++) for (let j = -4; j < 48; j++) { const x = (i + 0.5) * 37, d = (j + 0.5) * 37; if (d > -20 && d < dF + 50 && Math.abs(x - desvio(Math.min(Math.max(d, 0), dF))) < 40 || Math.abs(x) < 50 && d > CERDITO.d0 && d < CERDITO.d1) continue; bom(x + 5 * azar(i * 61 + j), 7, d + 5 * azar(i * 67 + j + 5), azar(i * 71 + j) > 0.25 ? 0xffa040 : 0xbfd8ff, 0.30); }
  // ---- la plaza del cerdito: un corro de farolas con guirnaldas ----
  { const n = 14, pie = (k) => { const a = (k + 0.5) / n * 2 * Math.PI; return [CERDITO.x + 37 * Math.sin(a), CERDITO.d - 29 * Math.cos(a)]; }; for (let k = 0; k < n; k++) { const [x, d] = pie(k), [X, D] = pie(k + 1); bom(x, 7.6, d, 0xffa040, 0.34); for (let i = 1; i < 9; i++) { const t = i / 9; bom(x + (X - x) * t, 7.2 - 5 * t * (1 - t), d + (D - d) * t, FIESTA[(i + k) % 6], 0.16); } } }
  const puerco = cerdito(), luces = bombillas(B); G.add(balc, vecinos, masa, cerca, marco, gigante, coches, torre, cara, puerco, luces);
  /** Sólo se dibuja lo que se puede ver desde donde se va. */
  const mira = (d, y) => { const alto = y > 45; balc.visible = vecinos.visible = d < dS0; masa.visible = marco.visible = d > dS0 - 25 && d < dP1 + 4 || alto; cerca.visible = d > dS1 - 3 && d < dP1; gigante.visible = d > dS0 - 25 && d < dP1; coches.visible = d > dP1 - 45; torre.visible = cara.visible = d < TORRE.d + 6; puerco.visible = d > dP1; puerco.userData.mira(d, y); };
  return { grupo: G, mira, luces };
}
