// El salón de Schönbrunn a la luz de las velas: suelo de parqué, paredes blancas con molduras doradas, dos candelabros,
// seis velas sobre el armario (las que vio Poe) y la gente. Aquí se juntan el Turco, la gente, el tablero y las piezas.
import * as T from '../lib/three.min.js';
import { hazPiezas, PIE, APOYO } from './piezas.js';
import { hornea } from './materia.js';
import { pose, mano, golpea, saluda, paso, TOTAL_T, SUELO } from './partida.js';
import { crearTurco } from './turco.js';
import { crearGente, dondeMalzel } from './gente.js';
import { X0, X1, Z0, Z1 } from './armario.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t;
const sombraFina = (n) => { const c = 'shadowmap_pars_fragment', a = T.ShaderChunk[c], b = a.replace(/shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/, `shadow = 0.; for (int q = 0; q < ${n}; q ++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( q, ${n}, phi ) * radius, shadowCoord.z ) ); shadow /= ${n}.;`); T.ShaderChunk[c] = b; };
/** Cuánto ha girado la maquinaria: solo anda mientras se mueve el Turco. Función pura de t. */
const ACUM = [0]; for (let k = 0; k < TOTAL_T; k++) { const p = paso(k); ACUM.push(ACUM[k] + (p.quien === 'b' ? 1 : 0)); }
export const maquinaria = (t) => { t = lim(t, 0, TOTAL_T); const k = Math.min(TOTAL_T - 1, Math.floor(t)), u = t - k; return ACUM[k] + (paso(k).quien === 'b' ? u : 0); };

/** Lienzos pintados una vez: parqué y paneles de la pared. */
function lienzo(w, h, pinta) { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
const parque = () => lienzo(1024, 1024, (x, W) => { x.fillStyle = '#5a3420'; x.fillRect(0, 0, W, W); const n = 8, l = W / n;
  for (let i = -n; i < n * 2; i++) for (let j = -2; j < n * 2; j++) { const a = (i + j) % 2 === 0; x.save(); x.translate(i * l / 2 + j * l / 2, j * l / 2 - i * l / 2 + W / 2); x.rotate(a ? Math.PI / 4 : -Math.PI / 4); const g = x.createLinearGradient(0, 0, l, 0), b = 70 + ((i * 7 + j * 13) % 9) * 9; g.addColorStop(0, `rgb(${b + 50},${b},${b * 0.55})`); g.addColorStop(1, `rgb(${b + 28},${b - 12},${b * 0.45})`); x.fillStyle = g; x.fillRect(0, 0, l * 0.7, l * 0.24); x.strokeStyle = '#2a160c'; x.lineWidth = 2; x.strokeRect(0, 0, l * 0.7, l * 0.24); x.restore(); } });
const paneles = () => lienzo(1024, 1024, (x, W) => { x.fillStyle = '#e8e0cf'; x.fillRect(0, 0, W, W); const oro = (a, b, c, d, w) => { x.strokeStyle = '#b8903e'; x.lineWidth = w; x.strokeRect(a, b, c, d); x.strokeStyle = '#f2d58a'; x.lineWidth = w * 0.35; x.strokeRect(a + w * 0.3, b + w * 0.3, c - w * 0.6, d - w * 0.6); };
  oro(70, 120, W - 140, 520, 16); oro(110, 160, W - 220, 440, 6); oro(70, 720, W - 140, 230, 12); for (const cx of [W / 2]) { x.fillStyle = '#c9a24d'; x.beginPath(); x.ellipse(cx, 118, 70, 26, 0, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(cx, 120, 14, 0, Math.PI * 2); x.fillStyle = '#f0d690'; x.fill(); }
  const g = x.createLinearGradient(0, 0, 0, W); g.addColorStop(0, '#0000'); g.addColorStop(1, '#0002'); x.fillStyle = g; x.fillRect(0, 0, W, W); });

export function crearEscena(lienzoGL, calidad) {
  sombraFina([6, 10, 14][calidad]); const fino = calidad > 0;
  const r = new T.WebGLRenderer({ canvas: lienzoGL, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.setClearColor(0x0d0907, 1);
  const tex = hornea(r, fino), esc = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.3, 700);
  const pon = (g, m, p, padre = esc, sombra = true) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
  { // reflejos: penumbra cálida, el brillo de dos candelabros y paredes claras lejos
    const s = new T.Scene(), caja = (x, y, z, a, b, c, col, k) => { const m = new T.Mesh(new T.BoxGeometry(a, b, c), new T.MeshBasicMaterial({ color: new T.Color(...col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    caja(0, 6, 0, 40, 24, 40, [0.22, 0.16, 0.1], 1); caja(-12, 9, -8, 2, 2, 2, [1, 0.62, 0.3], 14); caja(12, 9, -8, 2, 2, 2, [1, 0.62, 0.3], 14); caja(0, -5, 0, 40, 0.3, 40, [0.3, 0.16, 0.08], 0.7);
    const p = new T.PMREMGenerator(r); esc.environment = p.fromScene(s, 0.03).texture; p.dispose(); esc.environmentIntensity = 0.32; }

  // ---------- el salón ----------
  const AN = 170, FO = 190, ALT = 95, ZC = 10;
  { const t = parque(); t.repeat.set(5, 5); pon(new T.PlaneGeometry(AN, FO), new T.MeshStandardMaterial({ map: t, roughness: 0.38, envMapIntensity: 0.5 }), [0, SUELO, ZC]).rotation.x = -Math.PI / 2;
    const w = paneles(), pared = (ancho, p, giro) => { const t = w.clone(); t.needsUpdate = true; t.repeat.set(ancho / 34, 1); const o = pon(new T.PlaneGeometry(ancho, ALT), new T.MeshStandardMaterial({ map: t, roughness: 0.7 }), p, esc, false); o.rotation.y = giro; };
    pared(AN, [0, SUELO + ALT / 2, ZC - FO / 2], 0); pared(FO, [-AN / 2, SUELO + ALT / 2, ZC], Math.PI / 2); pared(FO, [AN / 2, SUELO + ALT / 2, ZC], -Math.PI / 2); pared(AN, [0, SUELO + ALT / 2, ZC + FO / 2], Math.PI);
    pon(new T.PlaneGeometry(AN, FO), new T.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.9 }), [0, SUELO + ALT, ZC], esc, false).rotation.x = Math.PI / 2; }
  const oro = new T.MeshStandardMaterial({ color: 0xc99a48, metalness: 1, roughness: 0.3 }), cera = new T.MeshStandardMaterial({ color: 0xf2e8cf, roughness: 0.5 });
  const fuego = new T.MeshBasicMaterial({ color: 0xffc06a, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), halo = new T.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false });
  const llamas = []; const vela = (x, y, z, alto, padre = esc) => { pon(new T.CylinderGeometry(0.3, 0.32, alto, 12), cera, [x, y + alto / 2, z], padre); const f = pon(new T.SphereGeometry(0.2, 10, 8), fuego, [x, y + alto + 0.45, z], padre, false); f.scale.set(1, 2.5, 1); const h = pon(new T.SphereGeometry(0.55, 12, 8), halo, [x, y + alto + 0.5, z], padre, false); llamas.push({ f, h, fase: llamas.length * 1.7 }); };
  // Dos candelabros de pie a los lados del armario
  const CANDE = [V(X0 - 9, 0, Z0 - 1), V(X1 + 9, 0, Z0 - 1)], alturaCande = 30;
  for (const c of CANDE) { pon(new T.LatheGeometry([[0, 0], [3, 0], [3.2, 0.8], [1.2, 1.6], [0.7, 3], [0.55, alturaCande - 2], [1.1, alturaCande - 1], [0.5, alturaCande], [0, alturaCande]].map(([a, b]) => new T.Vector2(a, b)), 20), oro, [c.x, SUELO, c.z]);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, rr = k === 4 ? 0 : 3.2, x = c.x + Math.cos(a) * rr * (k < 4 ? 1 : 0), z = c.z + Math.sin(a) * rr * (k < 4 ? 1 : 0), y = SUELO + alturaCande + (k === 4 ? 1.4 : 0); if (k < 4) { const b = pon(new T.CylinderGeometry(0.2, 0.2, 3.3, 6), oro, [(c.x + x) / 2, y - 0.6, (c.z + z) / 2]); b.rotation.set(0, -a, Math.PI / 2 - 0.25); } pon(new T.CylinderGeometry(0.6, 0.35, 0.5, 12), oro, [x, y - 0.2, z]); vela(x, y, z, 3.4 + (k % 2) * 0.6); } }

  // ---------- el Turco, la gente, el tablero y las piezas ----------
  const turco = crearTurco(tex, calidad), gente = crearGente(tex); esc.add(turco.grupo, gente.grupo);
  // Seis velas sobre el armario, tres a cada lado y ninguna igual de alta (Poe, 1836)
  [[-8.7, -4.3, 2.2], [-7.7, -3.3, 3.4], [-6.7, -4.5, 2.8], [7.9, -4.5, 3.1], [8.6, -3.4, 2.5], [8.9, -1.7, 3.7]].forEach(([x, z, h]) => { pon(new T.CylinderGeometry(0.75, 0.9, 0.3, 14), oro, [x, 0.15, z], turco.grupo); vela(x, 0.3, z, h, turco.grupo); });
  // El tablero: el de La emboscada, con la marca de la última jugada
  const datos = new Uint8Array(8 * 16 * 4), marcas = new T.DataTexture(datos, 8, 16, T.RGBAFormat); marcas.magFilter = marcas.minFilter = T.NearestFilter; marcas.needsUpdate = true;
  const mTab = new T.MeshStandardMaterial({ map: tex.tablero, roughnessMap: tex.tableroR, metalnessMap: tex.tableroR, roughness: 1, metalness: 1, envMapIntensity: 0.45 });
  mTab.onBeforeCompile = (s) => { s.uniforms.uMarcas = { value: marcas }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position.xz+4.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform sampler2D uMarcas;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(vS.x>0.&&vS.y>0.&&vS.x<8.&&vS.y<8.){ ivec2 c=ivec2(vS); vec2 f=fract(vS)-.5; vec4 b=texelFetch(uMarcas,c+ivec2(0,8),0); float d=max(abs(f.x),abs(f.y)), cuadro=smoothstep(.485,.455,d), marco=smoothstep(.40,.47,d)*cuadro;
        totalEmissiveRadiance+=vec3(1.,.58,.2)*(b.r*(marco*.32+cuadro*.04)); }`); };
  { const g = new T.PlaneGeometry(9.1, 9.1); g.rotateX(-Math.PI / 2); pon(g, mTab, [0, 0.004, 0], turco.grupo).castShadow = false; }
  const G = hazPiezas(calidad), marfil = new T.MeshStandardMaterial({ map: tex.pieza, color: 0xf6ecd8, roughness: 0.36, vertexColors: true, envMapIntensity: 0.8 }), rojo = new T.MeshStandardMaterial({ map: tex.pieza, color: 0xa3281d, roughness: 0.34, vertexColors: true, envMapIntensity: 0.8 });
  const fichas = [], o = {}, q1 = new T.Quaternion(), q2 = new T.Quaternion(), eje = V(), arriba = V(0, 1, 0), inclina = Object.fromEntries(Object.keys(PIE).map((k) => [k, Math.PI / 2 + Math.asin((PIE[k] - APOYO[k][0]) / APOYO[k][1])]));
  for (let k = 0; k < 32; k++) { const m = pon(G.p, marfil, null, turco.grupo); m.userData.id = k; fichas.push(m); }

  // ---------- luces ----------
  const cielo = new T.HemisphereLight(0xffd6a0, 0x2a1408, 0.32); esc.add(cielo);
  const velasArmario = new T.SpotLight(0xffb066, 0, 60, 1.25, 0.65, 1.4); velasArmario.position.set(8.4, 4.8, -3.4); velasArmario.target.position.set(-2, -1, 2.5); velasArmario.castShadow = true; turco.grupo.add(velasArmario, velasArmario.target);
  velasArmario.shadow.mapSize.set(fino ? 2048 : 1024, fino ? 2048 : 1024); velasArmario.shadow.radius = 4; velasArmario.shadow.bias = -0.0006; velasArmario.shadow.normalBias = 0.03; velasArmario.shadow.camera.near = 1; velasArmario.shadow.camera.far = 60;
  const velasIzq = new T.PointLight(0xffa458, 0, 70, 1.5); velasIzq.position.set(-7.7, 5, -3.8); turco.grupo.add(velasIzq);
  const cande = CANDE.map((c) => { const l = new T.PointLight(0xff9c4a, 0, 160, 1.35); l.position.set(c.x, SUELO + alturaCande + 4, c.z); esc.add(l); return l; });
  const luzMal = new T.PointLight(0xffb060, 0, 60, 1.5); turco.grupo.add(luzMal); const velaMal = new T.Group(); turco.grupo.add(velaMal); pon(new T.CylinderGeometry(0.8, 0.9, 0.2, 14), oro, [0, 0, 0], velaMal); vela(0, 0.1, 0, 1.6, velaMal);

  // ---------- poner todo en un instante ----------
  let firma = '';
  /** e: { t, armario, rayos, sentado, levanta, llave, malzel, reloj, dentro 0..1, vela (la de dentro), publico } */
  function pon_(e) {
    const t = lim(e.t, 0, TOTAL_T), mb = mano(t, 'b'), mw = mano(t, 'w'), discos = new Float32Array(64);
    for (let k = 0; k < 32; k++) {
      const m = fichas[k]; pose(t, k, o); const negra = k < 16; const a = inclina[o.tipo] * o.cae, rb = PIE[o.tipo];
      m.geometry = G[o.tipo]; m.material = negra ? rojo : marfil; m.position.set(o.x, o.base + o.y + (o.cae ? rb * Math.sin(a) : 0), o.z);
      q1.setFromAxisAngle(arriba, (negra ? -Math.PI / 2 : Math.PI / 2) + (o.tipo === 'n' ? (negra ? -0.75 : 0.75) : o.tipo === 'k' || o.tipo === 'b' ? 0 : k * 2.4)); if (a) { eje.set(Math.sin(o.giro), 0, -Math.cos(o.giro)); q2.setFromAxisAngle(eje, a); q1.premultiply(q2); } m.quaternion.copy(q1);
      // El imán de la pieza atrae el disco de su casilla mientras está posada (o casi)
      if (o.base === 0 && !o.cae && Math.abs(o.x) < 4 && Math.abs(o.z) < 4) { const cx = Math.round(o.x + 3.5), cz = Math.round(o.z + 3.5), dd = Math.hypot(o.x + 3.5 - cx, o.z + 3.5 - cz); if (cx >= 0 && cx < 8 && cz >= 0 && cz < 8 && dd < 0.45) { const n = cz * 8 + cx; discos[n] = Math.max(discos[n], lim(1 - o.y / 0.5) * lim(1 - dd / 0.45)); } }
    }
    const k = Math.min(TOTAL_T - 1, Math.floor(t)), p = paso(k), u = t - k;
    const mira = p && u > 0 && p.quien !== 'm' ? (p.id >= 0 ? (pose(t, p.id, o), V(o.x, 1, o.z)) : V(-3, 0.5, 2)) : V(0.5, 7, 15);
    turco.pon({ armario: e.armario, rayos: e.rayos, manoB: mb, golpe: golpea(t), saluda: saluda(t), mira, giroRuedas: maquinaria(t) * 2.2 + e.llave * 3, llave: e.llave, discos, vela: e.vela, reloj: e.reloj });
    gente.pon({ sentado: e.sentado, levanta: e.levanta, manoW: mw, malzel: e.malzel, reloj: e.reloj, publico: 1 - e.dentro });
    // Las velas tiemblan; dentro, la de la persona manda
    const tiembla = (f) => 0.9 + 0.06 * Math.sin(e.reloj * 7.3 + f) + 0.04 * Math.sin(e.reloj * 19.1 + f * 2.3);
    for (const l of llamas) { const v = tiembla(l.fase); l.f.scale.set(1, 2.5 * v, 1); l.h.scale.setScalar(0.8 + 0.4 * v); }
    const fuera = 1 - 0.8 * e.dentro;
    velasArmario.intensity = 95 * tiembla(1) * fuera; velasIzq.intensity = 70 * tiembla(4) * fuera; cande.forEach((l, i) => { l.intensity = 650 * tiembla(i * 3 + 2) * fuera; }); cielo.intensity = 0.32 * fuera + 0.02;
    const va = e.armario.vela; velaMal.visible = !!va; luzMal.intensity = va ? 90 * va.luz * tiembla(7) : 0; if (va) { velaMal.position.set(va.x, va.y - 1.1, va.z); luzMal.position.set(va.x, va.y + 1.2, va.z); }
    const f = t.toFixed(4) + JSON.stringify(e.armario).length + Object.values(e.armario).map((v) => (typeof v === 'number' ? v.toFixed(3) : '')).join() + e.sentado.toFixed(3) + e.levanta.toFixed(3); const cambia = f !== firma; firma = f; return cambia;
  }
  // Marca de la última jugada en el tablero
  const metas = new Float32Array(512), ahora = new Float32Array(512);
  const marca = { borra(c) { for (let n = 0; n < 64; n++) metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = 0; }, pon(c, n, v) { metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = v; } };
  function pasaMarcas(dt) { const k = dt > 0.9 ? 1 : 1 - Math.exp(-dt * 11); let c = false; for (let n = 0; n < 512; n++) { const d = metas[n] - ahora[n]; if (d) { ahora[n] = Math.abs(d) < 0.004 ? metas[n] : ahora[n] + d * k; const b = Math.round(ahora[n] * 255); if (b !== datos[n]) { datos[n] = b; c = true; } } } if (c) marcas.needsUpdate = true; }

  let escala = 1, W = 1, H = 1, primera = 2; const TOPE = [1.25, 1.75, 2];
  return {
    r, esc, cam, fichas, turco, gente, pon: pon_, marca, pasaMarcas,
    mide() { W = lienzoGL.clientWidth || innerWidth; H = lienzoGL.clientHeight || innerHeight; r.setPixelRatio(Math.min(devicePixelRatio || 1, TOPE[calidad]) * escala); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); },
    get W() { return W; }, get H() { return H; }, get escala() { return escala; }, set escala(x) { escala = x; this.mide(); }, get carga() { return { ...r.info.render }; },
    pinta(sombras) { if (sombras || primera) { r.shadowMap.needsUpdate = true; if (primera) primera--; } r.render(esc, cam); },
  };
}
