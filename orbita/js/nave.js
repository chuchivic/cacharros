// Dentro del módulo orbital: la pared acolchada con su ventanilla, el tablero de ranuras y las piezas. Y la nave vista desde fuera.
import * as T from '../lib/three.min.js';
import { hazPiezas, PIE } from './piezas.js';
import { crearTierra } from './tierra.js';
import { pose, suave } from './partida.js';

export const VENTANA = { z: -7.4, y: 4.2, r: 5.3 };
const V3 = (a) => new T.Vector3(...a), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, t) => a + (b - a) * t, azar = (n) => { const s = Math.sin(n * 91.7 + 13.3) * 43758.5; return s - Math.floor(s); };

function lienzoTablero(tam) {
  const c = document.createElement('canvas'); c.width = c.height = tam; const x = c.getContext('2d'), L = 9.3, u = tam / L, o = (L - 8) / 2;
  const r = document.createElement('canvas'); r.width = r.height = tam; const y = r.getContext('2d');
  x.fillStyle = '#c9cbc6'; x.fillRect(0, 0, tam, tam); y.fillStyle = 'rgb(0,95,200)'; y.fillRect(0, 0, tam, tam);
  for (let i = 0; i < tam * 1.5; i++) { x.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,46,46'},.05)`; x.fillRect(0, Math.random() * tam, tam, 1); }   // aluminio cepillado
  for (let f = 0; f < 8; f++) for (let k = 0; k < 8; k++) { const q = (f + k) % 2; x.fillStyle = q ? '#1f5d5c' : '#e9e2cd'; x.fillRect((o + k) * u + 1, (o + f) * u + 1, u - 2, u - 2); y.fillStyle = q ? 'rgb(0,78,0)' : 'rgb(0,95,0)'; y.fillRect((o + k) * u + 1, (o + f) * u + 1, u - 2, u - 2); }
  // Ranuras: una por fila y por columna, con el ojal por donde entra la pieza
  const ran = (a, b, w, col) => { x.fillStyle = col; for (let k = 0; k < 8; k++) { x.fillRect((o + a) * u, (o + k + 0.5 - w / 2) * u, (8 - 2 * a) * u, w * u); x.fillRect((o + k + 0.5 - w / 2) * u, (o + a) * u, w * u, (8 - 2 * a) * u); for (let f = 0; f < 8; f++) { x.beginPath(); x.arc((o + k + 0.5) * u, (o + f + 0.5) * u, b * u, 0, 7); x.fill(); } } };
  ran(0.36, 0.19, 0.105, 'rgba(255,255,255,.30)'); ran(0.38, 0.172, 0.082, '#0c1719');
  x.fillStyle = '#26302f'; x.font = `600 ${0.27 * u}px "Golos Text",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let k = 0; k < 8; k++) { x.fillText('abcdefgh'[k], (o + k + 0.5) * u, (L - o / 2) * u); x.fillText(8 - k, o / 2 * u, (o + k + 0.5) * u); }
  return [c, r].map((e, k) => { const t = new T.CanvasTexture(e); t.colorSpace = k ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 8; return t; });
}
const caja = (w, h, d, r, s = 3) => { const f = new T.Shape(), a = w / 2 - r, b = d / 2 - r; f.moveTo(-a, -b - r); f.lineTo(a, -b - r); f.absarc(a, -b, r, -Math.PI / 2, 0); f.lineTo(a + r, b); f.absarc(a, b, r, 0, Math.PI / 2); f.lineTo(-a, b + r); f.absarc(-a, b, r, Math.PI / 2, Math.PI); f.lineTo(-a - r, -b); f.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); const g = new T.ExtrudeGeometry(f, { depth: h - 0.08, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: s, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, -h + 0.04, 0); return g; };


// La sombra de three toma 5 muestras y deja una trama visible; aquí se sube según la calidad
const sombraFina = (n) => { const c = 'shadowmap_pars_fragment', a = T.ShaderChunk[c], b = a.replace(/shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/, `shadow = 0.; for (int q = 0; q < ${n}; q ++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( q, ${n}, phi ) * radius, shadowCoord.z ) ); shadow /= ${n}.;`); if (a === b) console.warn('sombra sin afinar'); T.ShaderChunk[c] = b; };

export function crearNave(lienzo, calidad, listo) {
  sombraFina([6, 8, 12][calidad]);
  const fino = calidad > 0, r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
  const esc = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 0.2, 200), tierra = crearTierra(esc, calidad, listo), dentro = new T.Group(), fuera = new T.Group(); esc.add(dentro, fuera); fuera.visible = false;
  const pon = (g, m, p, padre = dentro, s = true) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = s; o.receiveShadow = true; padre.add(o); return o; };
  { // Reflejos: la ventanilla azul enfrente y una lámpara tenue arriba
    const s = new T.Scene(), c = (p, t, col, k) => { const m = new T.Mesh(new T.BoxGeometry(...t), new T.MeshBasicMaterial({ color: new T.Color(...col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); s.add(m); };
    c([0, 0, 0], [26, 20, 26], [0.05, 0.07, 0.065], 1); c([0, 4, -12], [12, 9, 0.2], [0.35, 0.6, 1], 2.6); c([-6, 9, 5], [5, 0.3, 1], [1, 0.86, 0.66], 12); c([9, 3, 4], [0.2, 3, 3], [0.9, 0.95, 1], 1.4);
    const p = new T.PMREMGenerator(r); esc.environment = p.fromScene(s, 0.03).texture; p.dispose();
  }
  // ---------- luces ----------
  const sol = new T.DirectionalLight(0xffffff, 0); sol.castShadow = true; sol.shadow.mapSize.set(fino ? 2048 : 1024, fino ? 2048 : 1024); Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 2, far: 46 }); sol.shadow.bias = -0.0008; sol.shadow.normalBias = 0.03; sol.shadow.radius = 2.4;
  const brillo = new T.DirectionalLight(0x7fb0ff, 0), lampara = new T.SpotLight(0xffd9a6, 0, 0, 0.7, 0.9, 1.2), cielo = new T.HemisphereLight(0x9dc4ff, 0x141a18, 0); brillo.position.set(0, 2.2, -10); lampara.position.set(-5.5, 9.5, 5); lampara.castShadow = fino; lampara.shadow.mapSize.set(1024, 1024); lampara.shadow.radius = 4; lampara.shadow.normalBias = 0.04; lampara.shadow.camera.near = 3; esc.add(sol, sol.target, brillo, lampara, lampara.target, cielo);
  // ---------- pared ----------
  const tela = new T.MeshStandardMaterial({ color: 0x9fb2a2, roughness: 1, envMapIntensity: 0.55 }), metal = new T.MeshStandardMaterial({ color: 0xaeb4b2, metalness: 1, roughness: 0.36 }), oscuro = new T.MeshStandardMaterial({ color: 0x1b2322, roughness: 0.6, metalness: 0.3 });
  tela.onBeforeCompile = (s) => {   // acolchado: rombos con costura
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <normal_fragment_maps>', `vec2 g=vec2(vQ.x+vQ.y,vQ.x-vQ.y)*.62; vec2 w=fract(g)-.5; vec2 e=w*pow(abs(w)*2.,vec2(2.)); normal=normalize(normal+vec3((e.x+e.y),(e.x-e.y),0.)*.55);`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec2 g0=vec2(vQ.x+vQ.y,vQ.x-vQ.y)*.62; vec2 w0=abs(fract(g0)-.5); float co=smoothstep(.5,.43,max(w0.x,w0.y)); diffuseColor.rgb*=mix(.55,1.,co)*(.92+.08*fract(sin(dot(floor(vQ.xy*46.),vec2(12.9,78.2)))*43758.5));`);
  };
  const V = VENTANA, pared = new T.Group(); dentro.add(pared);
  { const f = new T.Shape(); f.moveTo(-34, -30); f.lineTo(34, -30); f.lineTo(34, 34); f.lineTo(-34, 34); const h = new T.Path(); h.absarc(0, V.y, V.r + 0.7, 0, Math.PI * 2, true); f.holes.push(h); pon(new T.ExtrudeGeometry(f, { depth: 0.5, bevelEnabled: false, curveSegments: 72 }), tela, [0, 0, V.z], pared, true);
    const suelo = tela.clone(); suelo.onBeforeCompile = tela.onBeforeCompile; suelo.color.set(0x39443d); pon(new T.PlaneGeometry(68, 60), suelo, [0, -9, V.z + 30], pared, true).rotation.x = -Math.PI / 2;
    const aro = pon(new T.LatheGeometry([[V.r, -1.5], [V.r, 0.1], [V.r + 0.08, 0.3], [V.r + 0.3, 0.42], [V.r + 0.8, 0.42], [V.r + 0.98, 0.3], [V.r + 1.02, 0], [V.r + 1.02, -0.2]].map((q) => new T.Vector2(...q)), 96), metal, [0, V.y, V.z + 0.5], pared); aro.rotation.x = Math.PI / 2; metal.side = T.DoubleSide;
    const g = new T.CylinderGeometry(0.15, 0.15, 0.14, 6), n = 16, t = new T.InstancedMesh(g, metal, n), M = new T.Matrix4(); for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * Math.PI * 2; M.makeRotationX(Math.PI / 2); M.setPosition(Math.cos(a) * (V.r + 0.55), V.y + Math.sin(a) * (V.r + 0.55), V.z + 0.96); t.setMatrixAt(k, M); } t.castShadow = true; pared.add(t);
    const goma = pon(new T.TorusGeometry(V.r - 0.02, 0.13, 10, 96), oscuro, [0, V.y, V.z + 0.05], pared); goma.castShadow = false; }
  // ---------- tablero ----------
  const tab = new T.Group(); dentro.add(tab); const [mt, mr] = lienzoTablero(fino ? 2048 : 1024), reloj = { value: 0 };
  const datos = new Uint8Array(8 * 16 * 4), marcas = new T.DataTexture(datos, 8, 16, T.RGBAFormat); marcas.magFilter = marcas.minFilter = T.NearestFilter; marcas.needsUpdate = true;
  const uAmbas = { value: 0 }, mTab = new T.MeshStandardMaterial({ map: mt, roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: 1 });
  mTab.onBeforeCompile = (s) => {
    s.uniforms.uMarcas = { value: marcas }; s.uniforms.uAmbas = uAmbas; s.uniforms.uReloj = reloj;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position.xz+4.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform sampler2D uMarcas; uniform float uAmbas,uReloj;')
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
      if(vS.x>0.&&vS.y>0.&&vS.x<8.&&vS.y<8.){
        ivec2 c=ivec2(vS); vec2 f=fract(vS)-.5; vec4 a=texelFetch(uMarcas,c,0), b=texelFetch(uMarcas,c+ivec2(0,8),0);
        float d=max(abs(f.x),abs(f.y)), cuadro=smoothstep(.485,.455,d), marco=smoothstep(.40,.47,d)*cuadro, aw=fwidth(vS.x)+.004;
        // Mapa de calor: azul el espacio, rojo la Tierra; con los dos, cada casilla se parte en diagonal
        float dg=smoothstep(-aw,aw,f.y-f.x), rw=a.r*mix(1.,dg,uAmbas), rb=a.g*mix(1.,1.-dg,uAmbas); rw*=cuadro; rb*=cuadro;
        vec3 cw=vec3(.10,.36,1.), cb=vec3(1.,.13,.05);
        diffuseColor.rgb=mix(diffuseColor.rgb,cw,rw*.8); diffuseColor.rgb=mix(diffuseColor.rgb,cb,rb*.85);
        totalEmissiveRadiance+=cw*rw*rw*.34+cb*rb*rb*.5;
        // Última jugada: hilo de latón; mate: la casilla entera arde despacio
        totalEmissiveRadiance+=vec3(1.,.42,.22)*(b.r*(marco*.42+cuadro*.05));
        float hon=.86+.14*sin(uReloj*1.3+float(c.x)*1.7+float(c.y));
        totalEmissiveRadiance+=vec3(1.,.47,.09)*a.b*cuadro*(.34+marco*1.1)*hon+vec3(.05,.42,.35)*a.a*cuadro*(.36+marco*.75)*hon;
        diffuseColor.rgb*=1.-.72*max(a.b,a.a)*cuadro;
        float rr=length(f); totalEmissiveRadiance+=vec3(1.,.95,.8)*b.g*smoothstep(.135+aw,.135-aw,rr)*.7;
        totalEmissiveRadiance+=vec3(1.,.86,.62)*b.b*smoothstep(.40-aw,.40,d)*smoothstep(.465+aw,.465,d)*1.1;
      }`);
  };
  { const g = new T.PlaneGeometry(9.3, 9.3); g.rotateX(-Math.PI / 2); pon(g, mTab, [0, 0, 0], tab, false); pon(caja(9.62, 0.42, 9.62, 0.32), metal, [0, -0.012, 0], tab); }
  // ---------- piezas ----------
  const G = hazPiezas(calidad), claro = new T.MeshStandardMaterial({ color: 0xfff8ea, roughness: 0.34, envMapIntensity: 1.5 }), rojo = new T.MeshStandardMaterial({ color: 0xc9190e, roughness: 0.3, envMapIntensity: 1.1 }), fichas = [], o = {};
  for (let k = 0; k < 32; k++) { const m = new T.Mesh(G.p, claro); m.castShadow = m.receiveShadow = true; m.userData.id = k; tab.add(m); fichas.push(m); }
  let firma = ''; const flota = new T.Vector3();
  /** Coloca las 32 piezas en el instante t. `mano` sustituye la posición de la que lleva el visitante. Dice si algo del tablero ha cambiado. */
  function coloca(L, t, mano, seg) {
    const f = t.toFixed(4) + L.sans.length + (L.sans.at(-1) || '') + (mano ? mano.id + mano.x.toFixed(3) + mano.y.toFixed(3) + mano.z.toFixed(3) : ''), nuevo = f !== firma; firma = f;
    for (let k = 0; k < 32; k++) {
      const m = fichas[k], p = L.piezas[k]; pose(L, t, k, o); if (mano && mano.id === k) { o.x = mano.x; o.y = mano.y; o.z = mano.z; o.cae = 0; } if (!nuevo && !o.cae) continue;
      if (m.geometry !== G[o.tipo]) m.geometry = G[o.tipo]; m.material = p.color === 'w' ? claro : rojo;
      m.rotation.set(0, (p.color === 'w' ? Math.PI / 2 : -Math.PI / 2) + (o.tipo === 'n' ? 0.25 * (k % 3 - 1) : o.tipo === 'k' ? Math.PI / 2 : 0), 0); m.position.set(o.x, o.y, o.z);
      if (o.cae) {   // capturada: se queda flotando y gira muy despacio
        const a = azar(k), b = azar(k + 50), c = azar(k + 90), e = o.cae, n = -1 - L.sitio[Math.min(L.total, Math.ceil(t))][k], lado = (n + (p.color === 'w' ? 0 : 1)) % 2 ? 1 : -1, R = seg * 0.12;
        flota.set(lado * (3.3 + 2.9 * b), 1.7 + (n * 0.618 % 1) * 5 + 0.16 * Math.sin(R * 2 + k), -1.4 - 3.6 * ((n * 0.382 + a) % 1)); m.position.lerp(flota, e); m.rotation.set(e * (a * 6 + R * (0.6 + b)), m.rotation.y + e * R * (c - 0.5) * 2, e * (b * 6 + R * 0.7));
      }
    }
    return nuevo;
  }
  // ---------- la Soyuz por fuera ----------
  { const manta = new T.MeshStandardMaterial({ color: 0x5d6b58, roughness: 0.75, metalness: 0.15 }), azul = new T.MeshStandardMaterial({ color: 0x10205a, roughness: 0.25, metalness: 0.6 }), blanco = new T.MeshStandardMaterial({ color: 0xd9dcd6, roughness: 0.6 }), S = fino ? 48 : 28, lat = (ps, m, y) => { const g = new T.LatheGeometry(ps.slice().reverse().map((q) => new T.Vector2(...q)), S); return pon(g, m, [0, y, 0], fuera); };
    const esf = pon(new T.SphereGeometry(1.12, S, S * 0.7 | 0), manta, [0, 2.35, 0], fuera); esf.scale.y = 1.08;
    lat([[0.5, 0], [0.52, 0.16], [0.44, 0.24], [0, 0.27]], metal, 3.42); lat([[0.6, 0], [0.75, -0.18]], metal, 1.32);
    lat([[0.7, 1.15], [0.86, 0.95], [1.08, 0.15], [1.1, -0.35], [1.06, -0.45]], manta, 0); lat([[1.12, -0.45], [1.16, -0.5], [1.16, -1.0], [1.1, -1.05], [1.1, -2.6], [1.36, -3.1], [1.36, -3.35], [0.9, -3.36], [0.4, -3.2], [0.55, -3.75]], blanco, 0);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = s * (1.9 + k * 1.32); pon(new T.BoxGeometry(1.22, 1.75, 0.05), azul, [x, -1.8, 0], fuera); for (let i = 1; i < 6; i++) pon(new T.BoxGeometry(1.22, 0.02, 0.07), metal, [x, -1.8 - 0.875 + i * 0.29, 0], fuera, false); pon(new T.BoxGeometry(0.02, 1.75, 0.07), metal, [x, -1.8, 0], fuera, false); }
    for (const s of [-1, 1]) pon(new T.BoxGeometry(5.6, 0.06, 0.08), metal, [s * 3.5, -1.8, 0], fuera);
    const luz = pon(new T.CylinderGeometry(0.2, 0.2, 0.06, 72), new T.MeshBasicMaterial({ color: 0xffd9a0 }), [0, 2.45, 1.12], fuera, false); pon(new T.TorusGeometry(0.215, 0.028, 12, 72), metal, [0, 2.45, 1.15], fuera); luz.rotation.x = Math.PI / 2;
    for (const [x, a] of [[0.7, -0.5], [-0.7, 0.5]]) { const v = pon(new T.CylinderGeometry(0.02, 0.02, 1.5, 6), metal, [x * 1.5, 3.4, 0], fuera); v.rotation.z = a; } }

  // ---------- marcas del suelo ----------
  const metas = new Float32Array(512), ahora = new Float32Array(512);
  /** canal: 0 calor blanco, 1 calor negro, 2 mate (blancas), 3 mate (propias), 4 última jugada, 5 destino legal, 6 cursor. */
  const marca = { borra(c) { for (let n = 0; n < 64; n++) metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = 0; }, pon(c, n, v) { metas[(c > 3 ? 256 : 0) + n * 4 + (c & 3)] = v; } };
  function pasaMarcas(dt) { const k = dt > 0.9 ? 1 : 1 - Math.exp(-dt * 11); let c = false; for (let n = 0; n < 512; n++) { const d = metas[n] - ahora[n]; if (d) { ahora[n] = Math.abs(d) < 0.004 ? metas[n] : ahora[n] + d * k; const b = Math.round(ahora[n] * 255); if (b !== datos[n]) { datos[n] = b; c = true; } } } if (c) marcas.needsUpdate = true; }


  const luzV = V3([0, 2.45, 1.2]), normalV = new T.Vector3(), puntoV = new T.Vector3(); fuera.rotation.set(0.5, 0.5, 0.9); fuera.updateMatrixWorld();
  const dir = new T.Vector3(), antes = new T.Vector3(), blanco = new T.Color(1, 0.95, 0.86), ocaso = new T.Color(1, 0.36, 0.1);
  let escala = 1, W = 1, H = 1, siempre = calidad > 1, toca = true; const TOPE = [1.25, 1.6, 2];
  return {
    r, esc, cam, tierra, fuera, fichas, coloca, marca, pasaMarcas, uAmbas,
    /** Qué se ve: 'dentro', 'fuera' o 'libre' (el tablero solo, flotando sobre la Tierra). */
    set modo(m) { if (m === this._m) return; this._m = m; dentro.visible = m !== 'fuera'; fuera.visible = m === 'fuera'; pared.visible = m === 'dentro'; toca = true; }, get modo() { return this._m; },
    /** Cámara exterior: k = 0 lejos, 1 pegada a la ventanilla encendida. */
    asoma(k, f) { fuera.updateMatrixWorld(); puntoV.copy(luzV).applyMatrix4(fuera.matrixWorld); normalV.set(0, 0, 1).transformDirection(fuera.matrixWorld); const e = k * k * (3 - 2 * k), v = W / H < 0.8; cam.fov = mez(36, 26, e); cam.position.set(...f.cam).lerp(normalV.clone().multiplyScalar(0.35).add(puntoV), 1 - (1 - e) ** 1.6); cam.lookAt(V3(f.mira).lerp(puntoV, Math.min(1, e * 2.2))); cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); },
    /** Pone Tierra, Sol y luces para el estado orbital `e` y la orientación `o`. `lamp` 0..1 es la luz del módulo. */
    ambiente(e, o, alto, lamp, seg) {
      reloj.value = seg; tierra.pon(e, o, alto); const d = (v) => v[0] * e.sol[0] + v[1] * e.sol[1] + v[2] * e.sol[2]; dir.set(d(o.x), d(o.y), d(o.z)); const abierto = !pared.visible;
      const baja = Math.acos(1 / (1 + alto)) * 180 / Math.PI, h = e.alturaSol + baja, v = suave(-1, 5, h), dia = suave(-8, 22, e.alturaSol), entra = abierto ? 1 : suave(0.12, -0.1, dir.z);
      if (!fuera.visible) { dir.y = Math.max(dir.y, 0.2); if (!abierto) dir.z = Math.min(dir.z, -0.35); dir.normalize(); }
      sol.position.copy(dir).multiplyScalar(24); sol.color.copy(ocaso).lerp(blanco, suave(1, 16, h)); sol.intensity = 4.6 * v * entra;
      brillo.intensity = 0.12 + 1.5 * dia; brillo.color.setRGB(mez(0.35, 0.62, dia), mez(0.5, 0.78, dia), 1); cielo.intensity = (abierto ? 0.32 : 0.06) + 0.6 * dia; lampara.intensity = 46 * lamp; esc.environmentIntensity = 0.13 + 0.42 * dia + 0.14 * lamp;
      if (dir.distanceToSquared(antes) > 4e-4) { antes.copy(dir); toca = true; }
    },
    mide() { W = lienzo.clientWidth || innerWidth; H = lienzo.clientHeight || innerHeight; r.setPixelRatio(Math.min(devicePixelRatio || 1, TOPE[calidad]) * escala); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); },
    get W() { return W; }, get H() { return H; }, get escala() { return escala; }, set escala(x) { escala = x; this.mide(); }, get carga() { return { ...r.info.render }; },
    menosTierra() { tierra.u.uFino.value = 0; siempre = false; }, sinSegundaSombra() { lampara.castShadow = false; },
    pinta(sombras) { tierra.mira(cam, r.domElement.height); if (sombras || toca || siempre) r.shadowMap.needsUpdate = true; toca = false; r.render(esc, cam); },
  };
}
