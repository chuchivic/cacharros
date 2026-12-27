// Pasar de una experiencia virtual a otra sin quitarse las gafas. Lo usan todas las que están en DEMOS.
//   const sig = new Siguiente({ yo, padre, renderer, ... }); en cada fotograma, sig.actualiza(dt, manos, cabeza, frente)
//   sig.saca() al acabar; a mitad, lo saca quien va dentro. await viene() al final de la carga: cómo se ha llegado, o null
// Cada página carga antes ../virtual/llega.js y resuelve «three» con su propio importmap.
import * as THREE from 'three';

const IDA = 'cacharros.virtual.ida', RITMO = 'cacharros.virtual.ritmo', ABIERTOS = 'cacharros.abiertos';
const lee = (k, d = null, donde = 'localStorage') => { try { return JSON.parse(window[donde].getItem(k)) ?? d; } catch { return d; } }, guarda = (k, v, donde = 'localStorage') => { try { window[donde].setItem(k, JSON.stringify(v)); } catch { /* sin memoria también va */ } };
const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), base = new URL('../', import.meta.url);

// ---- los objetos: caben en la mano y tienen el origen en su centro ----
const pieza = (g, color, en = [0, 0, 0], giro = [0, 0, 0], luce = 0) => ({ g, color, en, giro, luce }), tubo = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), caja = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const FORMAS = {
  silla: () => { const l = [pieza(caja(0.095, 0.018, 0.09), 0x2f5f8f, [0, 0, 0]), pieza(caja(0.088, 0.095, 0.014), 0x2f5f8f, [0, 0.068, 0.046], [0.14, 0, 0]), pieza(tubo(0.006, 0.006, 0.05, 10), 0xc4ccd0, [0, -0.034, 0])]; for (const x of [-1, 1]) l.push(pieza(caja(0.013, 0.007, 0.055), 0x23282d, [x * 0.056, 0.042, 0.003]), pieza(caja(0.007, 0.04, 0.009), 0xc4ccd0, [x * 0.056, 0.02, 0.012])); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, x = Math.sin(a), z = Math.cos(a); l.push(pieza(caja(0.008, 0.007, 0.052), 0xc4ccd0, [x * 0.026, -0.06, z * 0.026], [0, a, 0]), pieza(new THREE.SphereGeometry(0.009, 10, 8), 0xf2502e, [x * 0.052, -0.069, z * 0.052])); } return l; },
  quinque: () => [pieza(tubo(0.04, 0.047, 0.012), 0xc9973f, [0, -0.079, 0]), pieza(tubo(0.012, 0.03, 0.02), 0xc9973f, [0, -0.063, 0]), pieza(new THREE.SphereGeometry(0.039, 24, 14).scale(1, 0.72, 1), 0xb5462f, [0, -0.029, 0]), pieza(tubo(0.021, 0.025, 0.018), 0xc9973f, [0, 0.005, 0]), pieza(tubo(0.004, 0.004, 0.03, 8), 0xc9973f, [0.034, 0.005, 0], [0, 0, Math.PI / 2]), pieza(tubo(0.008, 0.008, 0.005, 12), 0xe8c06a, [0.05, 0.005, 0], [0, 0, Math.PI / 2]),
    pieza(new THREE.SphereGeometry(0.011, 14, 12).scale(1, 2.1, 1), 0xffd68a, [0, 0.038, 0], [0, 0, 0], 1), ...[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + 0.78; return pieza(tubo(0.0022, 0.0022, 0.074, 6), 0xe8c06a, [Math.sin(a) * 0.026, 0.05, Math.cos(a) * 0.026]); }), pieza(new THREE.TorusGeometry(0.026, 0.003, 8, 28), 0xe8c06a, [0, 0.087, 0], [Math.PI / 2, 0, 0])],
};
export const DEMOS = {
  'viernes-a-las-tres': { nombre: 'Viernes, 15:00', dice: 'Rápida: puede marear', forma: 'silla' },
  faro: { nombre: 'Faro', dice: 'Tranquila', forma: 'quinque', tambien: ['datos/luz.bin'] },
};

function junta(piezas) { // todo en una malla: una sola llamada de dibujo por objeto
  const P = [], N = [], C = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (const { g, color, en, giro, luce } of piezas) { const h = g.toNonIndexed().applyMatrix4(m.compose(new THREE.Vector3(...en), q.setFromEuler(new THREE.Euler(...giro)), new THREE.Vector3(1, 1, 1))); c.setHex(color, THREE.LinearSRGBColorSpace); P.push(...h.attributes.position.array); N.push(...h.attributes.normal.array); for (let i = 0; i < h.attributes.position.count; i++) C.push(c.r, c.g, c.b, luce); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(C, 4)); return g;
}
const uLuz = { value: 1 }; // con luz propia: se ven igual en la oficina que en la sala del faro
const materia = () => new THREE.ShaderMaterial({ uniforms: { uLuz }, vertexShader: 'attribute vec4 aColor; varying vec4 vC; varying vec3 vN, vV; void main(){ vC = aColor; vN = normalize(mat3(modelMatrix) * normal); vec4 v = modelViewMatrix * vec4(position, 1.0); vV = normalize(normalMatrix * normal); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform float uLuz; varying vec4 vC; varying vec3 vN, vV; void main(){ float l = 0.62 + 0.30 * normalize(vN).y + 0.22 * max(0.0, normalize(vV).z); gl_FragColor = vec4(mix(vC.rgb * l * uLuz, vC.rgb, vC.a), 1.0); }' });
function letrero(ancho, lineas) { // [texto, px, peso]
  const c = document.createElement('canvas'), W = 1024, alto = lineas.reduce((a, l) => a + l[1] * 1.3, 0) + 44; c.width = W; c.height = Math.ceil(alto); const x = c.getContext('2d'); x.fillStyle = '#fff6e6'; x.beginPath(); x.roundRect(0, 0, W, c.height, 36); x.fill(); x.fillStyle = '#14242f'; x.textAlign = 'center'; x.textBaseline = 'middle'; let y = 22; for (const [t, px, peso] of lineas) { x.font = `${peso} ${px}px system-ui, sans-serif`; x.fillText(t, W / 2, y + px * 0.65, W - 60); y += px * 1.3; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho * c.height / W), new THREE.ShaderMaterial({ transparent: true, uniforms: { uLuz, t: { value: t } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uLuz; uniform sampler2D t; varying vec2 vU; void main(){ vec4 c = texture2D(t, vU); if (c.a < 0.02) discard; gl_FragColor = vec4(c.rgb * uLuz, c.a); }' }));
}

const CERCA = 0.15, LLENA = 1.3, PIDE = 1, SOLO = 14; // m a los que se llega; s con el objeto en la mano; s de botón o de muñeca; s sin hacer caso, y se van
export class Siguiente {
  /** yo: la carpeta. padre: de dónde cuelgan. alIr(): funde la vista; al acabar se cambia de página. lleva(): el ritmo elegido. vibra(id, f, ms). cabe(p): mete el sitio dentro de la sala. */
  constructor({ yo, padre, alIr, lleva = () => null, vibra = () => {}, cabe = null, luz = 1 }) {
    Object.assign(this, { yo, padre, alIr, lleva, vibra, cabe }); uLuz.value = luz; this.abierto = false; this.a = 0; this.yendo = false; this.manos = new Map(); this.solo = 0; this.t = 0; this.v = new THREE.Vector3(); this.w = new THREE.Vector3();
    this.grupo = new THREE.Group(); this.grupo.name = 'siguiente'; this.grupo.visible = false; padre.add(this.grupo); const mat = materia(), vistas = new Set(lee(ABIERTOS, []));
    const van = Object.entries(DEMOS).filter(([id]) => id !== yo).sort((a, b) => vistas.has(a[0]) - vistas.has(b[0])).slice(0, 3); // primero, las que no se han abierto
    this.cosas = van.map(([id, d], i) => { const G = new THREE.Group(), m = new THREE.Mesh(junta(FORMAS[d.forma]()), mat), n = letrero(0.21, [[d.nombre, 150, 700], [d.dice, 92, 500]]), aro = new THREE.Mesh(new THREE.RingGeometry(0.108, 0.119, 60, 1), new THREE.MeshBasicMaterial({ color: 0xffb02e, toneMapped: false, side: THREE.DoubleSide })); n.position.set(0, -0.14, 0.02); aro.visible = false; G.position.x = (i - (van.length - 1) / 2) * 0.27; G.add(m, n, aro); this.grupo.add(G); m.name = id; return { id, d, G, m, aro, hacia: 1, llena: 0, mano: null }; });
    this.pies = { medio: letrero(0.34, [['Cógelo y no lo sueltes para ir', 74, 700], ['Un toque a B o Y para seguir aquí', 66, 500]]), manos: letrero(0.34, [['Cógelo y no lo sueltes para ir', 74, 700], ['Si no lo tocas, sigues aquí', 66, 500]]), fin: letrero(0.34, [['Cógelo y no lo sueltes para ir', 74, 700], ['Gatillo: otra vez', 66, 500]]) }; for (const p of Object.values(this.pies)) { p.position.set(0, 0.19, -0.02); p.visible = false; this.grupo.add(p); } this.grupo.traverse((o) => { o.renderOrder = 2; }); // el mar y el cielo de algunas se pintan sin mirar la profundidad
  }
  /** Los enseña delante de quien mira. fin: el viaje ha acabado y no se van solos. */
  saca({ cabeza, frente, fin = false, sinMandos = false }) {
    if (this.abierto || this.yendo || !this.cosas.length) return; this.abierto = true; this.fin = fin; this.solo = 0; const f = this.v.set(frente.x, 0, frente.z); if (f.lengthSq() < 1e-4) f.set(0, 0, -1); f.normalize();
    this.grupo.position.copy(cabeza).addScaledVector(f, 0.48); this.grupo.position.y -= 0.17; this.cabe?.(this.grupo.position); this.grupo.rotation.set(0, Math.atan2(cabeza.x - this.grupo.position.x, cabeza.z - this.grupo.position.z), 0);
    for (const [k, p] of Object.entries(this.pies)) p.visible = k === (fin ? 'fin' : sinMandos ? 'manos' : 'medio'); for (const c of this.cosas) { c.mano = null; c.llena = 0; } for (const c of this.cosas) this.#descarga(c.id);
  }
  guarda(ya = false) { this.abierto = false; for (const c of this.cosas) { c.mano = null; c.llena = 0; } if (ya) { this.a = 0; this.grupo.visible = false; this.manos.clear(); this.yendo = false; } }
  /** ¿Está esta mano a lo suyo con los objetos? Mientras, su gatillo no hace nada más. margen: para no repetir por fallar por poco. */
  ocupa(id, margen = 0) { return this.yendo || (this.abierto && this.a > 0.3 && (this.cosas.some((c) => c.mano === id) || (this.manos.get(id)?.d ?? 9) < CERCA + margen)); }
  /** manos: [{ id, agarre (Object3D), punto [x, y, z] en su espacio, aprieta, boton (B o Y), muneca (el dedo en la otra muñeca), sinMandos }] */
  actualiza(dt, manos, cabeza, frente) {
    this.t += dt; if (this.yendo) return; let pide = null, toque = false;
    for (const M of manos) { // mantener el botón, o el dedo en la muñeca, los saca; un toque los guarda
      const e = this.manos.get(M.id) ?? { b: 0, d: 9, ap: true }; this.manos.set(M.id, e); const b = M.boton || M.muneca;
      if (b) { const antes = e.b; e.b += dt; if (!this.abierto && !e.hecho) { if (Math.floor(e.b / 0.2) > Math.floor(antes / 0.2)) this.vibra(M.id, 0.15 + 0.5 * acota(e.b / PIDE), 25); if (e.b >= PIDE) { e.hecho = true; pide = M; } } else if (this.abierto && !e.hecho && !this.fin && M.boton) { e.hecho = true; toque = true; } } else { e.b = 0; e.hecho = false; }
    }
    if (pide) { this.vibra(pide.id, 0.8, 60); this.saca({ cabeza, frente, sinMandos: pide.sinMandos }); } else if (toque) this.guarda();
    this.a = acota(this.a + (this.abierto ? dt : -dt) / 0.35); this.grupo.visible = this.a > 0; if (!this.grupo.visible) return; const k = this.a * this.a * (3 - 2 * this.a); this.grupo.updateWorldMatrix(true, false); let alguna = false;
    for (const M of manos) {
      const e = this.manos.get(M.id); M.agarre.updateWorldMatrix(true, false); M.p = this.grupo.worldToLocal(M.agarre.localToWorld(new THREE.Vector3(...M.punto))); let mejor = null, q = 9;
      for (const c of this.cosas) { const d = M.p.distanceTo(c.G.position); if (d < q) { q = d; mejor = c; } } e.d = q;
      const cogida = this.cosas.find((c) => c.mano === M.id); if (cogida && !M.aprieta) { cogida.mano = null; this.vibra(M.id, 0.2, 30); } if (this.abierto && M.aprieta && !e.ap && !cogida && q < CERCA && mejor.mano === null) { mejor.mano = M.id; this.vibra(M.id, 0.7, 50); } if (cogida || (q < CERCA && !e.roza)) alguna = true; /* una mano parada al lado no cuenta */ if (q < CERCA && !e.roza && this.abierto && !cogida) this.vibra(M.id, 0.25, 25); e.roza = q < CERCA; e.ap = M.aprieta;
    }
    for (const c of this.cosas) {
      const M = c.mano !== null && manos.find((m) => m.id === c.mano); if (c.mano !== null && !M) c.mano = null; if (M) { this.w.copy(M.p).sub(c.G.position); c.llena += dt / LLENA; } else { this.w.set(0, 0.006 * Math.sin(this.t * 1.7), 0); c.llena = Math.max(0, c.llena - dt * 3); }
      c.m.position.lerp(this.w, 1 - Math.exp(-dt * (M ? 30 : 9))); const toca = manos.some((m) => this.manos.get(m.id).roza && m.p.distanceTo(c.G.position) < CERCA); c.hacia += ((toca ? 1.18 : 1) - c.hacia) * Math.min(1, dt * 12); c.m.scale.setScalar(c.hacia); c.m.rotation.y = 0.45 + 0.25 * Math.sin(this.t * 0.6); c.G.scale.setScalar(Math.max(0.001, k));
      c.aro.visible = c.llena > 0.02; c.aro.position.copy(c.m.position); c.aro.geometry.setDrawRange(0, Math.ceil(acota(c.llena) * 60) * 6); if (c.llena >= 1) { this.#va(c); return; }
    }
    for (const p of Object.values(this.pies)) p.scale.setScalar(Math.max(0.001, k)); this.solo = alguna ? 0 : this.solo + dt; if (this.abierto && !this.fin && this.solo > SOLO) this.guarda();
  }
  async #va(c) {
    this.yendo = true; if (c.mano !== null) this.vibra(c.mano, 1, 90); const l = lee(ABIERTOS, []); if (Array.isArray(l) && !l.includes(c.id)) guarda(ABIERTOS, [...l, c.id]); const r = this.lleva(); if (r) guarda(RITMO, r);
    guarda(IDA, { de: this.yo, a: c.id, t: Date.now() }, 'sessionStorage'); await this.alIr(); location.href = new URL(`${c.id}/`, base).href;
  }
  /** Va trayendo la siguiente mientras se elige: su página, sus módulos y sus datos. Si falla, ya se traerá al llegar. */
  async #descarga(id) {
    const d = DEMOS[id]; if (d.traida) return; d.traida = true; const casa = new URL(`${id}/`, base), hechos = new Set(), trae = async (u) => { if (hechos.has(u)) return; hechos.add(u); try { const r = await fetch(u, { priority: 'low' }); if (!r.ok) return; if (!u.endsWith('.js')) { await r.arrayBuffer(); return; } const t = await r.text(); if (u.includes('/vendor/three/three.module')) { await trae(new URL('three.core.js', u).href); return; } const de = []; for (const m of t.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) if (m[1] === 'three') de.push(new URL('vendor/three/three.module.js', casa).href); else if (m[1].startsWith('.')) de.push(new URL(m[1], u).href); await Promise.all(de.map(trae)); } catch { /* sin red: al llegar se verá */ } };
    await Promise.all([casa.href, new URL('js/main.js', casa).href, new URL('estilo.css', casa).href, ...(d.tambien ?? []).map((x) => new URL(x, casa).href)].map(trae));
  }
}

/** Se llega de otra experiencia: { ritmo }, o null si se ha entrado por la puerta. Espera a que el navegador diga si deja seguir dentro. */
export async function viene(yo) {
  const i = lee(IDA, null, 'sessionStorage'); if (!i) return null; try { sessionStorage.removeItem(IDA); } catch { /* da igual */ } if (i.a !== yo || Date.now() - i.t > 90000) return null;
  await Promise.race([window.concedida, new Promise((r) => setTimeout(r, 3000))]); return { ritmo: lee(RITMO) };
}
/** Si el navegador ha cerrado la sesión, un solo botón grande para volver a entrar. */
export function botonSeguir(entra) {
  if (document.querySelector('#seguir')) return; const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; b.id = 'seguir'; n.textContent = 'Seguir'; s.textContent = 'Las gafas se han salido al cambiar. Toca para volver dentro.'; b.append(n, s); document.querySelector('.modos').prepend(b); b.addEventListener('click', () => { b.remove(); entra(); }); b.focus();
}
