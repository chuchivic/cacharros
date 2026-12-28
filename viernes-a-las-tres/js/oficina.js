// La oficina de la última planta, con su reloj, su ordenador y lo que empieza a resbalar cuando el edificio se inclina.
import * as THREE from 'three';
import { SOL, U, material } from './mundo.js';
import { Obra, solido } from './obra.js';
import { OFICINA, punto } from './pista.js';
import { marco, persona, mete } from './torre.js';
import { silla, pantalla } from './silla.js';

const W = OFICINA.ancho / 2, H = OFICINA.alto + 0.3, D = OFICINA.hasta, A = -OFICINA.desde, CORAL = 0xf2502e, RAD = Math.PI / 180, HUECO = 2.7; // la ventana central mide 2·HUECO de ancho

function lienzo(w, h, fn) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; fn(c.getContext('2d')); return { c, t, x: c.getContext('2d') }; }
const F = (p, t) => `${p} ${t}px "Barlow Condensed", "Arial Narrow", sans-serif`;

function pintaReloj(x, seg) { // reloj de estación. seg: segundos desde las 15:00:00
  const t = ((15 * 3600 + seg) % 43200 + 43200) % 43200, R = 126; x.setTransform(1, 0, 0, 1, 128, 128); x.fillStyle = '#20262a'; x.beginPath(); x.arc(0, 0, 128, 0, 7); x.fill(); x.fillStyle = '#fbfaf5'; x.beginPath(); x.arc(0, 0, 114, 0, 7); x.fill(); x.fillStyle = '#1a1f22';
  for (let i = 0; i < 60; i++) { x.save(); x.rotate(i * Math.PI / 30); const g = i % 5 === 0; x.fillRect(g ? -5 : -1.5, -R + 18, g ? 10 : 3, g ? 28 : 10); x.restore(); }
  const aguja = (a, l, w, c, b = 18) => { x.save(); x.rotate(a); x.fillStyle = c; x.fillRect(-w / 2, -l, w, l + b); x.restore(); }; aguja(t / 43200 * 2 * Math.PI, 62, 13, '#1a1f22'); aguja(Math.floor(t / 60) / 60 * 2 * Math.PI, 92, 9, '#1a1f22'); aguja((t % 60) / 60 * 2 * Math.PI, 82, 4, '#e8401c', 24); x.save(); x.rotate((t % 60) / 60 * 2 * Math.PI); x.fillStyle = '#e8401c'; x.beginPath(); x.arc(0, -74, 11, 0, 7); x.fill(); x.restore();
}
function pintaCorreo(x, nuevo) {
  x.fillStyle = '#f7f5f0'; x.fillRect(0, 0, 768, 448); x.fillStyle = '#1f6f7c'; x.fillRect(0, 0, 768, 56); x.fillStyle = '#fff'; x.font = F(700, 34); x.fillText('Correo', 24, 40); x.textAlign = 'right'; x.fillText(nuevo ? '15:00' : '14:59', 744, 40); x.textAlign = 'left';
  const f = [['Marta (Finanzas)', 'Re: Re: Re: el Excel bueno, el definitivo'], ['Sistemas', 'Tu contraseña caduca en 1 día'], ['Edificio', 'Mantenimiento: puede notar una ligera inclinación'], ['Paco', '¿Alguien ha visto mi silla?']]; let y = 56;
  if (nuevo) { x.fillStyle = '#ffe1d6'; x.fillRect(0, y, 768, 108); x.fillStyle = '#e8401c'; x.fillRect(0, y, 10, 108); x.font = F(700, 40); x.fillText('Reunión urgente · hoy, 15:05', 30, y + 46); x.fillStyle = '#30383c'; x.font = F(500, 32); x.fillText('El jefe: «Es sólo un minuto»', 30, y + 88); y += 108; }
  for (const [a, b] of f) { x.fillStyle = '#30383c'; x.font = F(700, 32); x.fillText(a, 30, y + 38); x.fillStyle = '#6a7478'; x.font = F(500, 30); x.fillText(b, 30, y + 74); x.fillStyle = '#dcd8ce'; x.fillRect(24, y + 90, 720, 2); y += 92; }
}
function pintaCartel(x) { x.fillStyle = '#f2502e'; x.fillRect(0, 0, 384, 512); x.fillStyle = '#fff6e6'; x.font = F(700, 120); x.textAlign = 'center'; x.fillText('VIERNES', 192, 130); x.font = F(500, 50); x.fillText('jornada intensiva', 192, 196); x.beginPath(); x.arc(192, 330, 84, 0, 7); x.fill(); x.fillStyle = '#f2502e'; x.font = F(700, 74); x.fillText('15:00', 192, 356); x.fillStyle = '#fff6e6'; x.font = F(500, 38); x.fillText('Salga con cuidado', 192, 474); }

export class Oficina {
  constructor() {
    this.grupo = new THREE.Group(); this.grupo.matrixAutoUpdate = false; this.uSolL = { value: new THREE.Vector3() };
    const o = new Obra(), pared = 0xf1e9db; // ---- caja ----
    const pl = (w, h, op) => o.pon(new THREE.PlaneGeometry(w, h), op), L = D + A, zc = (A - D) / 2; pl(2 * W, L, { giro: [-Math.PI / 2, 0, 0], en: [0, 0, zc], color: 0x44706f }); pl(2 * W, L, { giro: [Math.PI / 2, 0, 0], en: [0, H, zc], color: 0xf4f1ea }); pl(L, H, { giro: [0, Math.PI / 2, 0], en: [-W, H / 2, zc], color: pared }); pl(L, H, { giro: [0, -Math.PI / 2, 0], en: [W, H / 2, zc], color: 0xe2a07e }); pl(2 * W, H, { giro: [0, Math.PI, 0], en: [0, H / 2, A], color: pared });
    for (const x of [-2.4, 0, 2.4]) for (const z of [-3.6, -1.2, 1.2, 3.6]) pl(1.1, 0.34, { giro: [Math.PI / 2, 0, 0], en: [x, H - 0.01, z], color: 0xfff2dc, emite: 1.1 });
    // ---- frente: dintel, montantes y zócalo ----
    o.caja(2 * W, H - 2.75, 0.22, { en: [0, (H + 2.75) / 2, -D], color: 0xf6f2ea }); for (const x of [-W + 0.08, -HUECO - 0.07, HUECO + 0.07, W - 0.08]) o.caja(0.14, H, 0.22, { en: [x, H / 2, -D], color: 0xf6f2ea }); for (const l of [-1, 1]) o.caja(W - HUECO, 0.4, 0.2, { en: [l * (W + HUECO) / 2, 0.2, -D], color: 0xf6f2ea }); o.caja(2 * HUECO, 0.03, 0.3, { en: [0, 0.005, -D], color: CORAL });
    // ---- mesas y compañeros ----
    const mesa = (x, z, l, quien) => { o.blanda(0.8, 0.045, 1.7, 0.015, { en: [x, 0.735, z], color: 0xe2c79c }, 1); for (const e of [-0.78, 0.78]) o.caja(0.7, 0.7, 0.04, { en: [x, 0.36, z + e], color: 0xe9e4da }); if (!quien) return; o.blanda(0.045, 0.36, 0.58, 0.015, { en: [x + l * 0.14, 1.03, z], color: 0x20262a }, 1).pon(new THREE.PlaneGeometry(0.52, 0.31), { giro: [0, -l * Math.PI / 2, 0], en: [x + l * 0.115, 1.03, z], color: 0x9adcf0, emite: 0.35 }).tubo(0.05, 0.09, 0.2, { en: [x + l * 0.16, 0.8, z], color: 0x59636a }); persona(o, new THREE.Matrix4().makeRotationY(-l * Math.PI / 2 + quien.g).setPosition(x - l * 0.72, 0, z), { ...quien, sentada: true }); };
    mesa(3.6, -2.9, 1, { ropa: 0x3a5a9a, piel: 0x7a4a30, pelo: 0x1c1410, g: 0.2 }); mesa(3.6, 3.1, 1, { ropa: 0xffc23d, piel: 0xe8b898, pelo: 0x5a3a20, g: 0.5 }); mesa(-3.6, -2.6, -1, { ropa: 0xe58fa0, piel: 0xd9a07a, pelo: 0x8a8078, g: -0.3 }); mesa(-3.6, 0.6, -1, { ropa: 0x1f7f8c, piel: 0xb97a54, pelo: 0x1c1410, g: -0.4 });
    mesa(1.12, 0.05, 1); o.blanda(0.05, 0.42, 0.72, 0.018, { en: [1.22, 1.06, -0.42], giro: [0, 0.95, 0], color: 0x20262a }, 1).tubo(0.09, 0.11, 0.02, { en: [1.24, 0.765, -0.42], color: 0x59636a }).tubo(0.02, 0.02, 0.2, { en: [1.24, 0.85, -0.42], color: 0x59636a }).blanda(0.16, 0.02, 0.42, 0.008, { en: [0.86, 0.77, 0.0], giro: [0, 0.25, 0], color: 0xe9e4da }, 1);
    // ---- planta y archivador ----
    o.tubo(0.2, 0.15, 0.4, { en: [-1.75, 0.2, -4.7], color: CORAL }, 16); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.25 + 0.03 * i; o.pon(new THREE.SphereGeometry(0.5, 8, 6), { en: [-1.75 + Math.cos(a) * r * 0.8, 0.75 + 0.09 * i, -4.7 + Math.sin(a) * r * 0.8], giro: [Math.sin(a) * 0.7, -a, -0.6], escala: [0.75, 0.04, 0.2], color: i % 2 ? 0x2f7a45 : 0x3c9455 }); }
    o.blanda(0.5, 1.25, 0.6, 0.02, { en: [-4.1, 0.63, 3.4], color: 0x8fa3a8 }, 1); for (let i = 0; i < 3; i++) o.caja(0.02, 0.03, 0.2, { en: [-3.84, 0.35 + i * 0.4, 3.4], color: 0x40494e });
    o.barra([0, H, -2.9], [0, 2.92, -2.9], 0.018, { color: 0x20262a }).pon(new THREE.CylinderGeometry(0.27, 0.27, 0.09, 40), { giro: [Math.PI / 2, 0, 0], en: [0, 2.66, -2.9], color: 0x20262a });
    const luzDe = /* glsl */`vec3 L = uSolL; float k = (-${D.toFixed(2)} - vL.z) / min(L.z, -0.05); vec3 e = vL + L * k; float vent = step(abs(e.x), ${W.toFixed(2)}) * step(0.03, e.y) * step(e.y, 2.72) * step(0.07, abs(abs(e.x) - ${(HUECO + 0.07).toFixed(2)})) * step(0.03, abs(e.x)); sol = k > 0.0 ? vent : 0.0;
      vec3 m = vec3(${W.toFixed(2)} - abs(vL.x), min(vL.y, ${H.toFixed(2)} - vL.y), min(${A.toFixed(2)} - vL.z, vL.z + ${D.toFixed(2)})); float ao = (1.0 - 0.34 * exp(-m.x * 3.2)) * (1.0 - 0.34 * exp(-m.y * 3.0)) * (1.0 - 0.25 * exp(-m.z * 3.0)); float cerca = exp(-(vL.z + ${D.toFixed(2)}) * 0.30); amb = ao * (0.30 + 0.85 * cerca); suma = vec3(0.40, 0.34, 0.26) * ao * (0.75 + 0.25 * n.y) + vec3(0.24, 0.17, 0.10) * ao * exp(-(vL.z + 4.4) * 0.5) * (1.0 - vL.y * 0.2);`;
    const mat = solido({ luzDe, cabezaF: 'uniform vec3 uSolL;', propios: { uSolL: this.uSolL } }); this.sala = new THREE.Mesh(o.geometria(), mat); this.sala.name = 'oficina'; this.grupo.add(this.sala);
    // ---- pantallas ----
    this.reloj = lienzo(256, 256, (x) => pintaReloj(x, -9)); this.correo = lienzo(768, 448, (x) => pintaCorreo(x, false)); const cartel = lienzo(384, 512, pintaCartel), pon = (t, w, h, p, g, f, redonda) => { const m = new THREE.Mesh(redonda ? new THREE.CircleGeometry(w, 40) : new THREE.PlaneGeometry(w, h), pantalla(t, f)); m.position.set(...p); m.rotation.set(...g); this.grupo.add(m); return m; };
    pon(this.reloj.t, 0.262, 0, [0, 2.66, -2.853], [0, 0, 0], 0.95, true); pon(this.correo.t, 0.68, 0.39, [1.22 - 0.028 * Math.cos(0.95), 1.06, -0.42 + 0.028 * Math.sin(0.95)], [0, -Math.PI / 2 + 0.95, 0], 0.96); pon(cartel.t, 0.72, 0.96, [-W + 0.01, 1.75, -1.0], [0, Math.PI / 2, 0], 0.72);
    // ---- la hoja que se abre: gira por arriba, hacia fuera ----
    this.hoja = new THREE.Group(); this.hoja.position.set(0, 2.75, -D); const v = new Obra(), a = HUECO, b = 2.7; for (const x of [-a + 0.03, 0, a - 0.03]) v.caja(0.06, b, 0.06, { en: [x, -b / 2, 0], color: 0xdfe3e2 }); for (const y of [-0.03, -b + 0.03]) v.caja(2 * a, 0.06, 0.06, { en: [0, y, 0], color: 0xdfe3e2 }); this.hoja.add(new THREE.Mesh(v.geometria(), solido()));
    const vid = material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vert: 'varying vec3 vW, vN; void main(){ vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * (viewMatrix * q); }', frag: 'varying vec3 vW, vN; void main(){ vec3 v = normalize(vW - cameraPosition), n = normalize(vN), r = reflect(v, n); float f = 0.05 + 0.95 * pow(1.0 - abs(dot(v, n)), 4.0), k = texture2D(tRuido, vec2(dot(vW.xy, vec2(0.10, 0.16)), 0.2)).r; gl_FragColor = vec4(revela(cielo(vec3(r.x, abs(r.y), r.z)) + 0.2), clamp(f * 0.7 + 0.05 * smoothstep(0.5, 0.7, k), 0.0, 1.0)); }' });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(2 * a, b), vid); g.position.y = -b / 2; g.renderOrder = 120; this.hoja.add(g); for (const l of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(W - HUECO - 0.2, 2.35), vid); f.position.set(l * (W + HUECO) / 2, 1.57, -D); f.renderOrder = 120; this.grupo.add(f); } this.grupo.add(this.hoja);
    // ---- lo que resbala ----
    const suelto = (geo, x, y, z, umbral, op = {}) => { const m = new THREE.Mesh(geo.geometria(), mat2); m.position.set(x, y, z); this.grupo.add(m); return { m, x, y, z, umbral, ...op }; }, mat2 = solido({ luzDe: 'sol = 0.35; amb = 0.7; suma = vec3(0.35, 0.30, 0.23);', brillo: 0.3 });
    const taza = new Obra().pon(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 24), { en: [0, 0.0475, 0], color: CORAL }).pon(new THREE.TorusGeometry(0.026, 0.007, 8, 18), { en: [0.05, 0.048, 0], color: CORAL }).pon(new THREE.CircleGeometry(0.036, 20), { giro: [-Math.PI / 2, 0, 0], en: [0, 0.0962, 0], color: 0x2a1408 }), pelota = new Obra().bola(0.045, { en: [0, 0.045, 0], tono: (v) => (v.y > 0 ? 0xffc23d : 0x1f7f8c) }, 18), grapa = new Obra().blanda(0.04, 0.05, 0.15, 0.012, { en: [0, 0.025, 0], color: 0x1f7f8c }, 2), folios = new Obra().caja(0.21, 0.022, 0.297, { en: [0, 0.011, 0], color: 0xfbfaf5 }), bote = new Obra().tubo(0.04, 0.036, 0.1, { en: [0, 0.05, 0], color: 0x30383c }, 18); for (const [a_, c] of [[0.2, 0xffc23d], [1.7, CORAL], [3.4, 0x1f7f8c], [5, 0xf6f2ea]]) bote.barra([0, 0.03, 0], [Math.cos(a_) * 0.045, 0.19, Math.sin(a_) * 0.045], 0.004, { color: c }, 6);
    this.cosas = [suelto(pelota, 0.88, 0.758, 0.55, 0.12, { rueda: 1 }), suelto(taza, 0.82, 0.758, 0.32, 0.42), suelto(grapa, 0.98, 0.758, 0.42, 0.5), suelto(folios, 1.0, 0.758, 0.68, 0.36), suelto(bote, 1.3, 0.758, 0.15, 0.6)];
    // la silla de Paco: rueda sola y sale la primera
    this.paco = silla({ tela: 0x1f7f8c }); this.paco.grupo.matrixAutoUpdate = false; this.pone();
  }
  pone() { for (const c of this.cosas) { c.v = c.vy = 0; c.m.position.set(c.x, c.y, c.z); c.m.rotation.set(0, 0, 0); c.m.visible = true; } this.p = { s: -2.6, x: -1.35, v: 0, g: 0.5 }; this.correo_ = false; pintaCorreo(this.correo.x, false); this.correo.t.needsUpdate = true; this.coloca(0, 0); }
  segundo(n) { pintaReloj(this.reloj.x, n); this.reloj.t.needsUpdate = true; }
  tres() { pintaCorreo(this.correo.x, true); this.correo.t.needsUpdate = true; }
  coloca(inclina, abre) {
    const g = OFICINA.inclina * RAD * (1 - inclina); marco(0, 0, 0, 0, [1, 1, 1], this.grupo.matrix).multiply(new THREE.Matrix4().makeRotationX(g)); this.grupo.matrixWorldNeedsUpdate = true; this.hoja.rotation.x = 1.75 * abre;
    const a = (OFICINA.inclina * inclina) * RAD; this.uSolL.value.set(SOL.x, SOL.y * Math.cos(a) - SOL.z * Math.sin(a), SOL.y * Math.sin(a) + SOL.z * Math.cos(a)); // el sol visto desde la sala inclinada
  }
  actualiza(dt, v) {
    this.grupo.visible = v.s < 60 || v.fase === 'oficina'; if (this.grupo.visible) this.coloca(v.inclina, v.abre); const a = Math.sin(OFICINA.inclina * RAD * v.inclina) * 9.8;
    if (v.inclina > 0) for (const c of this.cosas) { if (!c.m.visible) continue; const p = c.m.position; if (v.inclina > c.umbral) c.v += (a - (c.rueda ? 0 : 0.35)) * dt; p.z -= c.v * dt; if (c.rueda) c.m.rotation.x -= c.v * dt / 0.045; if (p.z < -0.8 && p.y > 0) { c.vy -= 9.8 * dt; p.y = Math.max(0, p.y + c.vy * dt); if (p.y === 0) c.v *= 0.8; if (!c.rueda && p.y > 0) c.m.rotation.x -= 5 * dt; } if (p.z < -D - 1) c.m.visible = false; }
    const P = this.p; if (v.inclina > 0.15 && P.s < 900) { const q = punto(P.s); P.v += (P.s < OFICINA.hasta ? a * 0.95 : 9.8 * Math.sin(q.a) - 0.0021 * P.v * P.v) * dt; if (P.s < OFICINA.hasta - 0.6 && v.abre < 0.75) P.v = Math.min(P.v, Math.max(0, (OFICINA.hasta - 0.6 - P.s) * 1.2)); P.s += P.v * dt; P.g += dt * (P.s > 6 ? 2.2 : 0.5) * Math.min(1, P.v); P.x += ((P.s > 6 ? 3.2 * Math.sin(P.s * 0.02) : -1.35) - P.x) * Math.min(1, dt * 0.8); }
    this.paco.grupo.visible = P.s < 899 && Math.abs(P.s - v.s) < 400;
    if (P.s < OFICINA.hasta) this.paco.grupo.matrix.copy(this.grupo.matrix).multiply(new THREE.Matrix4().makeRotationY(P.g).setPosition(P.x, 0, -P.s)); else marco(P.s, P.x, 0, P.g, [1, 1, 1], this.paco.grupo.matrix); this.paco.grupo.matrixWorldNeedsUpdate = true;
  }
}
