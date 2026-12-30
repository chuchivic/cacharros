// El suelo del parque, lo que alguien se ha dejado encima (un sombrero y un libro), el cartón y la cámara.
import * as T from 'three';
import { ALTURA } from './sol.js';
import { copas, uniformes, materialLuz, alSol, hoja, AGUJERO } from './luz.js';
const { PI, sin, cos, tan, max, min, random, hypot, exp, log, abs } = Math;
const lienzo = (w, h = w) => { const l = document.createElement('canvas'); l.width = w; l.height = h; return [l, l.getContext('2d', { willReadFrequently: true })]; };
const textura = (l, color = true) => { const t = new T.CanvasTexture(l); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
export const PRADO = { x: 0, z: 0 }, CLARO = { x: 4.4, z: .1 };   // debajo del árbol y al sol, donde se prueba el cartón
export class Escena {
  constructor(nodo, sol, { calidad = 1, semilla } = {}) {
    this.sol = sol; const r = this.r = new T.WebGLRenderer({ canvas: nodo, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; this.calidad = calidad;
    this.e = new T.Scene; this.e.background = new T.Color(0x2b2a22); this.c = new T.PerspectiveCamera(30, 1, .02, 60);
    this.u = uniformes(sol.n); this.u.uHojas.value = copas(undefined, semilla);
    this.luz = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    this.uLuz = { uLuz: { value: this.luz.texture }, uPx: { value: new T.Vector2 } };
    this.mSol = materialLuz(sol.n, this.u, false); this.mSolCarton = materialLuz(sol.n, this.u, true);
    this.mallas = []; this.cielo = new T.HemisphereLight(0xcfdcf0, 0x8a7a52, .8); this.e.add(this.cielo);
    const d = this.dia = new T.DirectionalLight(0xfff0d2, 3.9); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 1, far: 9 }); d.shadow.bias = -.0006; d.shadow.normalBias = .004; d.shadow.radius = 2; this.e.add(d, d.target);
    this.camara = { x: 0, z: 0, y: 0, ancho: 1.3, cabeceo: 62 }; this.meta = { ...this.camara };
    this.suelo(); this.hojarasca(); this.sombrero(); this.libro(); this.haceCarton(); }
  mete(m, padre = this.e, { sombra = true, solar = this.mSol } = {}) { m.receiveShadow = true; m.castShadow = sombra; m.userData.solar = solar; this.mallas.push(m); padre.add(m); return m; }
  mat(o, extra) { return alSol(new T.MeshStandardMaterial({ roughness: .9, ...o }), this.uLuz, extra); }
  suelo() {   // tierra clara de parque: grano, manchas grandes y piedrecitas
    const N = 1024, [l, c] = lienzo(N), [lb, cb] = lienzo(N), im = c.createImageData(N, N), ib = cb.createImageData(N, N), red = n => Float32Array.from({ length: n * n }, random), capas = [[4, .3], [9, .25], [31, .2], [127, .2], [400, .35]].map(([n, p]) => [n, p, red(n)]);
    for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) { let v = 0;
      for (const [n, p, g] of capas) { const fx = x / N * n, fy = y / N * n, a = fx | 0, b = fy | 0, u = fx - a, w = fy - b, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w), a1 = (a + 1) % n, b1 = (b + 1) % n;
        v += p * ((g[b * n + a] * (1 - su) + g[b * n + a1] * su) * (1 - sw) + (g[b1 * n + a] * (1 - su) + g[b1 * n + a1] * su) * sw - .5); }
      const f = random() - .5, k = 1 + v * .34 + f * .14; im.data.set([206 * k, 180 * k, 140 * k, 255], i); const h = 128 + v * 90 + f * 40; ib.data.set([h, h, h, 255], i); }
    c.putImageData(im, 0, 0); cb.putImageData(ib, 0, 0);
    for (let i = 0; i < 1500; i++) { const x = random() * N, y = random() * N, r = .8 + random() ** 5 * 6, t = 125 + random() * 95, a = random() * PI, e = .6 + random() * .4;
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -9 || x + dx > N + 9 || y + dy < -9 || y + dy > N + 9) continue;
        c.fillStyle = 'rgba(70,52,30,.35)'; c.beginPath(); c.ellipse(x + dx, y + dy + r * .5, r * 1.1, r * e, a, 0, 7); c.fill(); c.fillStyle = `rgb(${t + 12},${t},${t - 18})`; c.beginPath(); c.ellipse(x + dx, y + dy, r, r * e, a, 0, 7); c.fill();
        const g = cb.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(190,190,190,0)'); cb.fillStyle = g; cb.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } }
    const m = textura(l), b = textura(lb, false); for (const t of [m, b]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(12, 12); }
    const p = new T.Mesh(new T.PlaneGeometry(18, 18, 60, 60), this.mat({ map: m, bumpMap: b, bumpScale: 1.6, roughness: 1 })); p.rotation.x = -PI / 2; this.mete(p, this.e, { sombra: false }); }
  hojarasca() {
    const pinta = (t1, t2, nervio) => { const [l, c] = lienzo(256); c.translate(128, 150); const g = c.createRadialGradient(0, 0, 8, 0, 0, 125); g.addColorStop(0, t1); g.addColorStop(1, t2); c.fillStyle = g; hoja(c, 118); c.fill(); c.save(); c.clip();
      for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${random() < .5 ? '60,30,10' : '255,230,160'},.07)`; c.beginPath(); c.arc(random() * 256 - 128, random() * 256 - 150, 2 + random() * 9, 0, 7); c.fill(); } c.restore();
      c.strokeStyle = nervio; c.lineCap = 'round'; for (const [a, d] of [[-108, .55], [-54, .85], [0, 1], [54, .85], [108, .55]]) { const s = sin(a * PI / 180) * 118 * d, k = -cos(a * PI / 180) * 118 * d; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(s, k); c.stroke(); c.lineWidth = 1; for (const f of [.35, .55, .75]) for (const w of [-.5, .5]) { c.beginPath(); c.moveTo(s * f, k * f); c.lineTo(s * f + (s * cos(w * 1.4) - k * sin(w * 1.4)) * .2, k * f + (k * cos(w * 1.4) + s * sin(w * 1.4)) * .2); c.stroke(); } }
      c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, 50, -4, 98); c.stroke(); return textura(l); };
    const tonos = [pinta('#c98a35', '#9c5a22', '#e6bd74'), pinta('#8f8f3a', '#b98a35', '#dfd08a'), pinta('#8a5226', '#6d3d1c', '#bd8850')].map(map => this.mat({ map, alphaTest: .5, side: T.DoubleSide, roughness: .8 })), solares = tonos.map(m => materialLuz(this.sol.n, this.u, false, m.map));
    const donde = [[-.43, .3, .4], [.5, -.42, 2.2], [.13, .47, 4.4], [-.12, -.62, 1], [.62, .2, 5.4], [-.72, -.1, 3], [-.3, .74, .3], [.42, .8, 1.9], [.05, -1, 3.6], [.85, -.75, .8], [-.9, .6, 5], [-.95, -.8, 2], [1.1, .5, 4], [1.2, -.2, 1], [-1.3, .1, 2], [3.95, .52, 1.2], [4.85, -.5, 3.8], [4.86, .62, .3], [3.8, -.66, 5]];
    donde.forEach(([x, z, a], i) => { const g = new T.PlaneGeometry(1, 1, 10, 10), p = g.attributes.position, q = .5 + random() * .6; for (let k = 0; k < p.count; k++) { const u = p.getX(k), v = p.getY(k); p.setZ(k, .16 * q * (u * u * 1.6 + abs(sin(v * 3 + i)) * .35 * abs(u) + v * v * .7)); } g.computeVertexNormals();
      const m = new T.Mesh(g, tonos[i % 3]), t = .15 + .05 * sin(i * 7); m.scale.setScalar(t); m.rotation.set(-PI / 2, 0, a); m.position.set(x, .002, z); this.mete(m, this.e, { solar: solares[i % 3] }); }); }
  sombrero() { const [l, c] = lienzo(1024, 512); c.fillStyle = '#d9b56e'; c.fillRect(0, 0, 1024, 512);
    for (let y = 0; y < 512; y += 8) for (let x = 0; x < 1024; x += 16) { const k = (x / 16 + y / 8) % 2, t = random() * 30 - 15; c.fillStyle = `rgb(${(k ? 226 : 196) + t},${(k ? 192 : 158) + t},${(k ? 124 : 90) + t})`; c.fillRect(x, y + 1, 15, 6); c.fillStyle = 'rgba(80,48,12,.38)'; c.fillRect(x, y + 7, 16, 1.5); }
    const map = textura(l); map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(3, 2); const h = new T.Group, perfil = [[.001, .112], [.03, .114], [.06, .111], [.078, .1], [.086, .08], [.09, .05], [.094, .02], [.1, .012], [.12, .009], [.15, .009], [.175, .014], [.19, .02], [.192, .018], [.175, .01], [.15, .004], [.1, .003]].map(p => new T.Vector2(...p));
    const g = new T.LatheGeometry(new T.SplineCurve(perfil).getPoints(70), 90), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = hypot(x, z), a = Math.atan2(z, x); if (r > .1) p.setY(i, y + (r - .1) * .09 * (1 + sin(a * 2 + 1)) ); else if (y > .06) p.setY(i, y - .022 * exp(-((x / .02) ** 2)) * (y - .06) / .05); } g.computeVertexNormals();
    this.mete(new T.Mesh(g, this.mat({ map, bumpMap: map, bumpScale: 1.2, side: T.DoubleSide, roughness: .75 })), h);
    const cinta = new T.LatheGeometry([[.0935, .046], [.0955, .043], [.0975, .018], [.0965, .014]].map(q => new T.Vector2(...q)), 70); this.mete(new T.Mesh(cinta, this.mat({ color: 0x3d1f24, roughness: .6, side: T.DoubleSide })), h);
    h.position.set(-.36, .002, -.34); h.rotation.set(.02, .6, .03); this.e.add(h); }
  libro() { const g = new T.Group, An = .135, La = .2, hoja = lado => { const [l, c] = lienzo(512, 760); c.fillStyle = '#f4ecd9'; c.fillRect(0, 0, 512, 760); c.fillStyle = '#4a4238'; let y = 74; for (let k = 0; y < 690; k++, y += 21) { const fin = k % 9 === 8; let x = 60 + (k % 9 ? 0 : 24); const tope = fin ? 240 : 452; while (x < tope) { const w = min(10 + random() * 46, tope - x); c.globalAlpha = .62; c.fillRect(x, y, w, 7); x += w + 8; } } c.globalAlpha = 1; const s = c.createLinearGradient(lado > 0 ? 0 : 512, 0, lado > 0 ? 90 : 422, 0); s.addColorStop(0, 'rgba(70,45,20,.45)'); s.addColorStop(1, 'rgba(70,45,20,0)'); c.fillStyle = s; c.fillRect(0, 0, 512, 760); return textura(l); };
    for (const lado of [-1, 1]) { const p = new T.PlaneGeometry(An, La, 24, 1), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const u = (a.getX(i) / An + .5), v = lado > 0 ? u : 1 - u; a.setXYZ(i, lado * v * An, .006 + .02 * Math.pow(sin(PI * min(1, v * .62 + .04)), .8) * (1 - v * .45), -a.getY(i)); } p.computeVertexNormals();
      this.mete(new T.Mesh(p, this.mat({ map: hoja(lado), side: T.DoubleSide, roughness: .85 })), g);
      const canto = new T.Shape; canto.moveTo(0, .004); for (let i = 0; i <= 20; i++) { const v = i / 20; canto.lineTo(lado * v * An * .997, .0055 + .02 * Math.pow(sin(PI * min(1, v * .62 + .04)), .8) * (1 - v * .45)); } canto.lineTo(lado * An * .997, .004); const b = new T.ExtrudeGeometry(canto, { depth: La * .996, bevelEnabled: false }); b.translate(0, 0, -La * .498); this.mete(new T.Mesh(b, this.mat({ color: 0xe3d6b8, side: T.DoubleSide })), g); }
    const tapa = new T.Mesh(new T.BoxGeometry(An * 2 + .012, .004, La + .012), this.mat({ color: 0x7c2a22, roughness: .6 })); tapa.position.y = .002; this.mete(tapa, g);
    g.position.set(.33, .001, .2); g.rotation.y = .32; this.e.add(g); }
  haceCarton() { const N = 1024, [l, c] = lienzo(N); c.fillStyle = '#b98d5b'; c.fillRect(0, 0, N, N);
    for (let i = 0; i < 9000; i++) { const x = random() * N, y = random() * N, a = (random() - .5) * 1.1, w = 4 + random() * 22; c.strokeStyle = random() < .5 ? 'rgba(95,60,28,.16)' : 'rgba(235,200,150,.17)'; c.lineWidth = .6 + random(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * w, y + sin(a) * w); c.stroke(); }
    const cerca = textura(l); cerca.wrapS = cerca.wrapT = T.RepeatWrapping; cerca.repeat.set(5, 5);
    const [m, k] = lienzo(512); this.molde = [m, k]; const t = this.tAgujero = new T.CanvasTexture(m); t.flipY = false; t.minFilter = T.LinearMipmapLinearFilter; this.u.uAgujero.value = t; k.fillStyle = '#000'; k.fillRect(0, 0, 512, 512);
    // En el cartón solo se quita lo que cae dentro del agujero; el resto es un material como los demás
    const recorta = s => { s.uniforms.uAgujero = this.u.uAgujero; s.vertexShader = 'varying vec2 vA;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vA=(modelMatrix*vec4(position,1.)-modelMatrix*vec4(0.,0.,0.,1.)).xz;');
      s.fragmentShader = 'varying vec2 vA; uniform sampler2D uAgujero;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n vec2 kA=vA/${AGUJERO}+.5; float gA=textureLod(uAgujero,clamp(kA,0.,1.),0.).r; if(gA>.5) discard; diffuseColor.rgb*=1.-.45*smoothstep(.02,.5,textureLod(uAgujero,clamp(kA,0.,1.),2.).r);`); };
    const p = this.carton = new T.Mesh(new T.PlaneGeometry(.5, .5), this.mat({ map: cerca, side: T.DoubleSide, roughness: .95 }, recorta)); p.rotation.x = -PI / 2; this.mete(p, this.e, { sombra: false, solar: this.mSolCarton }); p.visible = false;
    this.cuerdas = new T.Group; for (const x of [-.235, .235]) for (const z of [-.235, .235]) { const s = new T.Mesh(new T.CylinderGeometry(.0011, .0011, 16, 5), new T.MeshBasicMaterial({ color: 0xcdb98f })); s.position.set(x, 8, z); this.cuerdas.add(s); } this.e.add(this.cuerdas); this.cuerdas.visible = false;
    this.pieza = new T.Mesh(new T.BufferGeometry, this.mat({ map: cerca, side: T.DoubleSide, roughness: .95 })); this.pieza.visible = false; this.mete(this.pieza); }
  // El agujero: puntos en metros desde el centro del cartón, con la y hacia el fondo de la escena
  recorta(s) { const [l, k] = this.molde, e = 512 / AGUJERO; k.fillStyle = '#000'; k.fillRect(0, 0, 512, 512);
    if (s) { k.fillStyle = k.strokeStyle = '#fff'; k.lineWidth = 7; k.lineJoin = 'round'; k.beginPath(); s.forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](256 + x * e, 256 - y * e)); k.closePath(); k.fill(); k.stroke();
      const f = new T.Shape(s.map(p => new T.Vector2(...p))); this.pieza.geometry.dispose(); this.pieza.geometry = new T.ShapeGeometry(f); const uv = this.pieza.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 + .5, uv.getY(i) * 2 + .5);
      const d = k.getImageData(0, 0, 512, 512).data; let a = 0; for (let i = 0; i < d.length; i += 4) a += d[i]; this.hueco = a / 255 / e / e; }
    this.tAgujero.needsUpdate = true; }
  // El cartón sube por el rayo del Sol que pasa por su agujero: así la mancha no se mueve del sitio
  ponCarton(h) { this.alto = h; const v = h > 0; this.carton.visible = this.cuerdas.visible = v; if (!v) { this.u.uCarton.value.z = -1; return; }
    const x = CLARO.x, z = CLARO.z - h / tan(ALTURA), lado = .5 + 1.5 * min(1, max(0, (h - .8) / 3)); this.carton.position.set(x, h, z); this.cuerdas.position.set(x, h, z); this.u.uCarton.value.set(x, z, h, lado / 2); }
  tam(w, h, dpr) { this.w = w; this.h = h; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.uLuz.uPx.value.set(this.r.domElement.width, this.r.domElement.height); this.mide(); this.c.aspect = w / h; this.c.updateProjectionMatrix(); }
  mide() { const e = this.calidad * min(1, 900 / max(this.w, this.h)); this.luz.setSize(max(8, this.w * e | 0), max(8, this.h * e | 0)); }
  mira(k) { const c = this.camara, m = this.meta; for (const i of ['x', 'y', 'z', 'cabeceo']) c[i] += (m[i] - c[i]) * k; c.ancho *= exp(log(m.ancho / c.ancho) * k);
    const t = tan(this.c.fov * PI / 360), d = max(c.ancho / 2 / (t * this.c.aspect), c.ancho * .84 / 2 / t), a = c.cabeceo * PI / 180, v = this.c;
    v.up.set(0, sin(.001) + cos(a), -sin(a)); v.position.set(c.x, c.y + d * sin(a), c.z + d * cos(a)); v.lookAt(c.x, c.y, c.z); v.updateMatrixWorld(); }
  pinta(t) { const { u, sol, r } = this; if (sol.inquieto > 0) { sol.paso(); if (sol.inquieto > 12) sol.paso(); }
    u.uRayo.value.set(sol.rayos()); u.uMedio.value.set(0, -1 / tan(ALTURA)); u.uSepara.value = sol.separa; u.uT.value = t;
    // Las sombras se encuadran por zonas, no con la cámara: siguiéndola llegan un cuadro tarde y resbalan
    const g = this.dia, x = this.camara.x > (PRADO.x + CLARO.x) / 2 ? CLARO.x : PRADO.x; g.target.position.set(x, 0, 0); g.position.set(x, 5 * sin(ALTURA), -5 * cos(ALTURA));
    // Primero, cuánto sol llega a cada punto; luego, la escena con esa luz
    for (const m of this.mallas) { m.userData.vista = m.material; m.material = m.userData.solar; }
    const s = r.shadowMap.enabled, tono = r.toneMapping; r.shadowMap.autoUpdate = false; r.toneMapping = T.NoToneMapping; const fondo = this.e.background; this.e.background = null; const cv = this.cuerdas.visible; this.cuerdas.visible = false;
    r.setRenderTarget(this.luz); r.clear(); r.render(this.e, this.c); r.setRenderTarget(null);
    for (const m of this.mallas) m.material = m.userData.vista; this.cuerdas.visible = cv; this.e.background = fondo; r.toneMapping = tono; r.shadowMap.enabled = s; r.shadowMap.autoUpdate = true; r.render(this.e, this.c); }
  enPantalla(x, y, z) { const v = new T.Vector3(x, y, z).project(this.c); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
}
