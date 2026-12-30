// La mesa, la habitación, los libros, las campanas, la marca de dónde se paró la ola y la cámara.
import * as T from 'three';
import { Fichas } from './fichas.js';
import { FICHA } from './juego.js';
const { sin, cos, PI, min, max, abs, hypot, random, tan, exp, log, atan2 } = Math, V = (...a) => new T.Vector3(...a), RAD = PI / 180, vuelta = a => a - 2 * PI * Math.round(a / (2 * PI));
const lienzo = (w, h, f, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
const torno = (p, n = 56) => new T.LatheGeometry(p.map(a => new T.Vector2(max(1e-4, a[0]), a[1])), n);

export class Escena {
  constructor(canvas, fina) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.12;
    this.s = new T.Scene; this.s.background = new T.Color('#1c120d'); this.s.fog = new T.Fog('#1c120d', 700, 3200); this.cam = new T.PerspectiveCamera(30, 1, 1, 3000); this.escala = 1; this.v = null;
    const s = this.sol = new T.DirectionalLight('#ffe2bd', 4.1); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.radius = 3; s.shadow.bias = -.0004; this.s.add(s, s.target);
    this.ambiente(); this.maderas(); this.fichas = new Fichas(this.s, fina); this.G = new T.Group; this.s.add(this.G);
    this.anillos = Array.from({ length: 4 }, () => { const m = new T.Mesh(new T.RingGeometry(.86, 1, 56), new T.MeshBasicMaterial({ color: '#ffc04a', transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; m.renderOrder = 2; m.visible = false; this.s.add(m); return m; });
  }
  ambiente() {
    const s = new T.Scene, M = (g, c, k, p, q) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); if (q) m.lookAt(...q); s.add(m); };
    M(new T.BoxGeometry(24, 14, 24), '#5a3d2a', .5, [0, 5, 0]); M(new T.PlaneGeometry(24, 24), '#7a4a2a', .6, [0, -1, 0], [0, 9, 0]); M(new T.PlaneGeometry(24, 24), '#ffe0b8', .7, [0, 11.5, 0], [0, 0, 0]); M(new T.PlaneGeometry(4, 4), '#ffd59a', 10, [-6, 10, 4], [0, 0, 0]); M(new T.PlaneGeometry(3.5, 6), '#9dbcf0', 2.4, [10, 5, -4], [0, 1, 0]);
    const p = new T.PMREMGenerator(this.r); this.s.environment = p.fromScene(s, .03, .1, 40, { position: V(0, 1.5, 0) }).texture; this.s.environmentIntensity = .85; p.dispose();
  }
  maderas() {
    // tablones a lo largo, con su veta; se repite cada 48 × 96 cm
    this.madera = lienzo(1024, 2048, (g, w, h) => { const n = 5, a = w / n; for (let k = 0; k < n; k++) { const t = random(), corte = random() * h; for (const [y0, y1, u] of [[corte - h, corte, t], [corte, corte + h, (t + .45) % 1]]) { g.save(); g.beginPath(); g.rect(k * a, y0, a, y1 - y0); g.clip(); g.fillStyle = `hsl(${24 + u * 6} ${33 + u * 7}% ${33 + u * 7}%)`; g.fillRect(k * a, y0, a, y1 - y0);
        for (let v = 0; v < 60; v++) { const x = k * a + random() * a, f = 1 + (random() * 2 | 0), A = 3 + random() * 9, q = random() * 6.3; g.strokeStyle = `hsla(${16 + random() * 12} 42% ${16 + random() * 30}% / ${.07 + random() * .2})`; g.lineWidth = .7 + random() * 2.6; g.beginPath(); for (let y = -40; y <= h + 40; y += 40) { const X = x + A * sin(y / h * 2 * PI * f + q); y < 0 ? g.moveTo(X, y) : g.lineTo(X, y); } g.stroke(); }
        g.fillStyle = 'rgba(15,6,2,.6)'; g.fillRect(k * a, y0, 2, y1 - y0); g.fillRect(k * a, y1 - 1.5, a, 3); g.fillStyle = 'rgba(255,200,140,.10)'; g.fillRect(k * a + 2, y0, 1.5, y1 - y0); g.restore(); } } });
    this.uM = { c: { value: V() }, r: { value: V(60, 60, 0) } }; // el charco de luz de la lámpara
    this.mesaM = new T.MeshStandardMaterial({ map: this.madera, roughness: .66, envMapIntensity: .5 }); this.mesaM.onBeforeCompile = h => { h.uniforms.foco = this.uM.c; h.uniforms.radio = this.uM.r; h.vertexShader = 'varying vec3 vP;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;'); h.fragmentShader = 'varying vec3 vP;uniform vec3 foco,radio;\n' + h.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=mix(.22,1.,smoothstep(1.7,.45,length((vP.xz-foco.xz)/radio.xy)));\n#include <opaque_fragment>'); };
    this.suelo = new T.Mesh(new T.PlaneGeometry(4000, 4000), new T.MeshStandardMaterial({ color: '#2b1a11', roughness: .8 })); this.suelo.rotation.x = -PI / 2; this.suelo.position.y = -75; this.s.add(this.suelo);
  }
  // ---------- montar una mesa ----------
  monta(j) {
    this.j = j; this.G.traverse(o => { o.geometry?.dispose(); if (o.userData.suyo) { o.material.map?.dispose(); o.material.dispose(); } }); this.G.clear(); const { mesa: [x0, x1, z0, z1], zona: Z } = j.M, W = x1 - x0, L = z1 - z0, pon = (g, m, x = 0, y = 0, z = 0, P = this.G) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; P.add(o); return o; };
    const t = new T.BoxGeometry(W, 5, L), uv = t.attributes.uv, po = t.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (po.getX(i) + x0 + W / 2 + (i > 7 && i < 16 ? 0 : po.getY(i))) / 48, (po.getZ(i) + z0 + L / 2) / 96); const tabla = pon(t, this.mesaM, x0 + W / 2, -2.5, z0 + L / 2); tabla.castShadow = false;
    for (const x of [x0 + 6, x1 - 6]) for (const z of [z0 + 6, z1 - 6]) pon(new T.BoxGeometry(7, 70, 7), this.pata ??= new T.MeshStandardMaterial({ color: '#4a2c1b', roughness: .6 }), x, -40, z).castShadow = false;
    const largo = L > 200; this.uM.c.value.set(largo ? 6 : (Z[0] + Z[1]) / 2, 0, largo ? -200 : (Z[2] + Z[3]) / 2); this.uM.r.value.set(largo ? 170 : 46, largo ? 360 : 58, 0); this.habitacion(x0, x1, z0, z1);
    for (const c of j.cosas) if (c.q == 'libro') this.libro(c, pon); else if (c.q == 'taza') this.taza(c, pon); else this.lapices(c, pon);
    this.badajos = j.campanas.map(c => this.campana(c, pon)); this.vA = {};
  }
  habitacion(x0, x1, z0, z1) {
    const pon = (g, c, x, y, z, q = .8) => { const o = new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: q, emissive: c, emissiveIntensity: .1 })); o.position.set(x, y, z); o.userData.suyo = true; this.G.add(o); return o; }, zf = z0 - 95, xi = x0 - 150; pon(new T.PlaneGeometry(1600, 420), '#7d6a55', 0, 135, zf); pon(new T.PlaneGeometry(1600, 420), '#6f5e4c', xi, 135, -200).rotation.y = PI / 2; pon(new T.BoxGeometry(1600, 14, 3), '#3a2216', 0, -68, zf + 2);
    // el armario del fondo, de los de verdad: 190 de alto. Es lo que da la medida de la última ficha
    const a = new T.Group; a.position.set(x0 + 20, -75, zf + 32); this.G.add(a); const m = (w, h, d, c, x, y, z) => { const o = pon(new T.BoxGeometry(w, h, d), c, x, y, z, .55); a.add(o); return o; }; m(120, 180, 56, '#8a5532', 0, 100, 0); m(128, 8, 62, '#9c6239', 0, 192, 0); m(124, 10, 58, '#4a2b19', 0, 6, 0); for (const s of [-1, 1]) { m(55, 160, 2, '#a26a40', s * 29, 102, 28.5); m(41, 62, 1.6, '#8a5532', s * 29, 140, 30); m(41, 62, 1.6, '#8a5532', s * 29, 64, 30); m(2, 9, 3, '#d9a441', s * 5, 102, 31); }
    for (const [x, w, h, c] of [[x0 + 150, 50, 62, '#2f5f63'], [x0 + 225, 70, 46, '#a4532f']]) { const o = pon(new T.BoxGeometry(w + 8, h + 8, 3), '#2f1b10', x, 60, zf + 2); o.position.y = 62; pon(new T.PlaneGeometry(w, h), '#d8c7a4', x, 62, zf + 3.7); pon(new T.CircleGeometry(h * .28, 40), c, x + 4, 60, zf + 3.9); }
  }
  libro(c, pon) {
    const g = new T.Group; g.position.set(c.x, c.y, c.z); g.rotation.y = c.giro; this.G.add(g); const { ancho: w, fondo: d, alto: h } = c, e = min(.22, h * .16), col = new T.Color(c.color), tela = new T.MeshStandardMaterial({ color: col, roughness: .72 });
    const tapa = lienzo(1024, 1024 * d / w | 0, (q, W, H) => { q.fillStyle = c.color; q.fillRect(0, 0, W, H); for (let i = 0; i < 5000; i++) { q.fillStyle = `rgba(${random() < .5 ? '255,255,255' : '0,0,0'},.05)`; q.fillRect(random() * W, random() * H, 3, 1.5); } q.strokeStyle = 'rgba(240,200,120,.75)'; q.lineWidth = 5; q.strokeRect(34, 34, W - 68, H - 68); q.lineWidth = 2; q.strokeRect(46, 46, W - 92, H - 92); q.beginPath(); q.arc(W / 2, H / 2, H * .15, 0, 7); q.stroke(); q.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4; q.moveTo(W / 2 + cos(a) * H * .05, H / 2 + sin(a) * H * .05); q.lineTo(W / 2 + cos(a) * H * .13, H / 2 + sin(a) * H * .13); } q.stroke(); });
    const canto = this.cantoT ??= lienzo(64, 128, q => { q.fillStyle = '#eaddc0'; q.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 3) { q.fillStyle = `rgba(120,90,50,${.12 + random() * .22})`; q.fillRect(0, y, 64, 1); } }), M = this.cantoM ??= new T.MeshStandardMaterial({ map: canto, roughness: .9 }), cara = new T.MeshStandardMaterial({ map: tapa, roughness: .7 }); tela.userData = cara.userData = {};
    pon(new T.BoxGeometry(w - .5, h - 2 * e, d - .7), M, -.1, h / 2, 0, g); const mk = [tela, tela, cara, tela, tela, tela]; pon(new T.BoxGeometry(w, e, d), mk, 0, h - e / 2, 0, g); pon(new T.BoxGeometry(w, e, d), tela, 0, e / 2, 0, g); pon(new T.BoxGeometry(e, h, d), tela, w / 2 - e / 2, h / 2, 0, g);
  }
  taza(c, pon) {
    const { r, alto: h } = c, loza = new T.MeshPhysicalMaterial({ color: '#e9dfc9', roughness: .28, clearcoat: .8 }), g = new T.Group; g.position.set(c.x, 0, c.z); g.rotation.y = c.giro + .5; this.G.add(g); const b = r * .8;
    pon(torno([[0, .1], [b * .8, .1], [b * .85, 0], [b * .98, .3], [b, 1], [b, h - .2], [b - .12, h], [b - .3, h - .12], [b - .36, h - .6], [b - .36, 1], [0, .8]]), loza, 0, 0, 0, g); pon(torno([[b + .012, h * .62], [b + .02, h * .6], [b + .02, h * .5], [b + .012, h * .48]]), new T.MeshStandardMaterial({ color: '#c14a2c', roughness: .4 }), 0, 0, 0, g);
    pon(new T.CircleGeometry(b - .3, 48), new T.MeshPhysicalMaterial({ color: '#2a1208', roughness: .12, clearcoat: 1 }), 0, h - 1.1, 0, g).rotation.x = -PI / 2; const k = new T.CatmullRomCurve3([V(b - .1, h * .8, 0), V(b + 1.1, h * .8, 0), V(b + 1.5, h * .5, 0), V(b + .9, h * .24, 0), V(b - .1, h * .22, 0)]); pon(new T.TubeGeometry(k, 40, .36, 12), loza, 0, 0, 0, g);
  }
  lapices(c, pon) {
    const { r, alto: h } = c, g = new T.Group; g.position.set(c.x, 0, c.z); this.G.add(g); pon(torno([[0, .3], [r - .5, .3], [r - .4, 0], [r - .1, .2], [r, h - .3], [r - .1, h], [r - .35, h - .1], [r - .45, .8], [0, .7]]), new T.MeshPhysicalMaterial({ color: '#2f6d70', roughness: .35, clearcoat: .6 }), 0, 0, 0, g);
    ['#e2452f', '#f0b52a', '#2f66c8', '#e9dfc9', '#3f9a5a'].forEach((q, i) => { const a = i * 1.257 + .4, p = new T.Group; p.position.set(cos(a) * r * .42, .8, sin(a) * r * .42); p.rotation.set(sin(a) * .2, 0, -cos(a) * .2); g.add(p); const l = 13 + i % 3 * 1.3; pon(new T.CylinderGeometry(.42, .42, l, 6), new T.MeshStandardMaterial({ color: q, roughness: .4 }), 0, l / 2, 0, p); pon(new T.CylinderGeometry(.13, .42, 1.2, 6), new T.MeshStandardMaterial({ color: '#e0b27c', roughness: .8 }), 0, l + .6, 0, p); pon(new T.ConeGeometry(.13, .4, 6), new T.MeshStandardMaterial({ color: q }), 0, l + 1.4, 0, p); });
  }
  campana(c, pon) {
    const g = new T.Group; g.position.set(c.x, c.y, c.z); g.scale.setScalar(c.k); this.G.add(g); const laton = this.laton ??= new T.MeshStandardMaterial({ color: '#e9b04a', roughness: .2, metalness: .95, envMapIntensity: 1.5 }), palo = this.palo ??= new T.MeshStandardMaterial({ color: '#3b2114', roughness: .5 });
    pon(torno([[0, .34], [1.36, .34], [1.46, .26], [1.5, 0]]), palo, 0, 0, 0, g); pon(new T.CylinderGeometry(.13, .13, .5, 16), palo, 0, .5, 0, g); const b = new T.Group; b.position.y = .55; g.add(b);
    pon(torno([[1.2, .05], [1.42, 0], [1.46, .1], [1.3, .34], [1.08, .8], [.98, 1.4], [.9, 1.85], [.66, 2.2], [.25, 2.36], [0, 2.38]]), laton, 0, 0, 0, b); pon(torno([[1.13, .52], [1.19, .56], [1.17, .62], [1.1, .66]]), laton, 0, 0, 0, b); pon(new T.TorusGeometry(.3, .1, 12, 28), laton, 0, 2.62, 0, b); return { b, t: 9, f: 0 };
  }
  suena(i, giro) { const b = this.badajos[i]; b.t = 0; b.giro = giro; }

  // ---------- cada cuadro ----------
  pon(j, dt, amago, t) {
    this.fichas.pon(j, dt, amago); this.badajos.forEach((b, i) => { b.t += dt; const a = .3 * exp(-b.t * 1.8) * sin(b.t * (j.campanas[i].k > 5 ? 5 : 17)); b.b.rotation.set(a * cos(b.giro || 0), 0, -a * sin(b.giro || 0)); });
    let n = 0; const aro = (x, y, z, r, a, c) => { const m = this.anillos[n++]; if (!m) return; m.visible = true; m.position.set(x, y + .06, z); m.scale.setScalar(r); m.material.opacity = a; m.material.color.set(c); };
    if (j.fase == 'pon' || j.fase == 'levanta' || j.fase == 'parada') { for (const f of j.puntas) aro(f.x, f.y, f.z, 2.7 + .35 * sin(t * 4.5), .95, '#ffc04a'); if (!j.puntas.length && amago != null) { const f = j.primera; aro(f.x, f.y, f.z, 2.6 + .5 * sin(t * 4), .8, '#ffe2a8'); } }
    if (j.fase == 'pon') for (const c of j.campanas) if (c.k < 5) aro(c.x, c.y, c.z, 2.5, .38, '#ffd98a'); for (; n < this.anillos.length; n++) this.anillos[n].visible = false;
  }
  // La cámara: a dónde mira (x, y, z), a qué distancia, desde qué lado y con cuánta altura. general: que quepa la zona en lo que dejan libre el título y los botones
  tamano(W, H) { const q = min(2, devicePixelRatio || 1) * this.escala; if (W == this.W && H == this.H && q == this.q) return false; this.r.setPixelRatio(q); this.r.setSize(W, H, false); this.W = W; this.H = H; this.q = q; return true; }
  mirada(v) { const c = this.cam; c.position.set(v.x + sin(v.az) * cos(v.al) * v.d, v.y + sin(v.al) * v.d, v.z + cos(v.az) * cos(v.al) * v.d); c.lookAt(v.x, v.y, v.z); c.aspect = this.W / this.H; c.near = max(.5, v.d * .04); c.far = 4000; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  encaja(P, az, al, L) { const v = { x: 0, y: 0, z: 0, az, al, d: 100 }; for (const p of P) { v.x += p[0] / P.length; v.y += p[1] / P.length; v.z += p[2] / P.length; }
    for (let i = 0; i < 24; i++) { this.mirada(v); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of P) { const [x, y] = this.enPantalla(p); a = min(a, x); b = max(b, x); c = min(c, y); d = max(d, y); } const w = L.r - L.l, h = L.b - L.t, k = max((b - a) / w, (d - c) / h), u = 2 * v.d * tan(this.cam.fov * RAD / 2) / this.H; const X = ((a + b) / 2 - (L.l + L.r) / 2) * u * .9, Y = ((c + d) / 2 - (L.t + L.b) / 2) * u / max(.35, sin(al)) * .9; v.x += cos(az) * X + sin(az) * Y; v.z += -sin(az) * X + cos(az) * Y; v.d *= 1 + (k - 1) * .8; } return v; }
  // va hacia v con su propio compás para cada cosa: el giro, despacio, para no marear
  lleva(v, dt, prisa = 1) { const a = this.v; if (!a) { this.v = { ...v }; return this.mirada(this.v); } const e = q => 1 - exp(-dt * q * prisa), m = e(5.5), g = e(2.1), z = e(2.8); a.x += (v.x - a.x) * m; a.y += (v.y - a.y) * m; a.z += (v.z - a.z) * m; a.az += vuelta(v.az - a.az) * g; a.al += (v.al - a.al) * z; a.d *= exp(log(v.d / a.d) * z); this.mirada(a); }
  sombra(r) { // la caja de sombras sigue a la cámara, de píxel en píxel para que no tiemble
    const a = this.v, s = this.sol, c = s.shadow.camera, R = max(24, min(r ?? a.d * .62, 420)), paso = 2 ** (Math.ceil(log(R) / Math.LN2 * 3) / 3), k = paso * 2 / s.shadow.mapSize.x, D = V(-.52, 1, .42).normalize(), U = V(0, 1, 0).cross(D).normalize(), W = D.clone().cross(U), p = V(a.x, 0, a.z), u = Math.round(p.dot(U) / k) * k, w = Math.round(p.dot(W) / k) * k; p.copy(U).multiplyScalar(u).addScaledVector(W, w); s.target.position.copy(p); s.position.copy(p).addScaledVector(D, paso * 3); s.target.updateMatrixWorld();
    if (this.rS != paso) { this.rS = paso; c.left = c.bottom = -paso; c.right = c.top = paso; c.near = .1; c.far = paso * 7; c.updateProjectionMatrix(); s.shadow.normalBias = k * 1.4; } }
  rayo(x, y) { const o = this.cam.position; return { o, d: V(x / this.W * 2 - 1, 1 - y / this.H * 2, .5).unproject(this.cam).sub(o).normalize() }; }
  // dónde toca el dedo: la tapa de un libro o la mesa
  toca(x, y) { const { o, d } = this.rayo(x, y); if (d.y > -.01) return null; const alturas = [...new Set(this.j.cosas.filter(c => c.q == 'libro').map(c => c.y + c.alto))].sort((a, b) => b - a); for (const h of [...alturas, 0]) { const k = (h - o.y) / d.y, X = o.x + d.x * k, Z = o.z + d.z * k; if (!h || this.j.altura(X, Z) == h) return [X, Z]; } }
  // la ficha que hay bajo el dedo, con margen para que no haga falta puntería. La punta de una fila atrae un poco más
  cual(x, y, margen = 24) { let m = null, mejor = 1; for (const f of this.j.fichas) { const [ax, ay, w] = this.enPantalla([f.x, f.y, f.z]), [bx, by] = this.enPantalla([f.x, f.y + FICHA.alto * f.k, f.z]); if (w > 1) continue; const dx = bx - ax, dy = by - ay, u = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), d = hypot(x - ax - dx * u, y - ay - dy * u) / max(margen, abs(dy) * .3); const e = d * (f.sig.length ? 1 : .6); if (d < 1 && e < mejor) { mejor = e; m = f; } } return m; }
  enPantalla(p) { const v = V(...p).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H, v.z]; }
  pinta() { this.sombra(); this.r.render(this.s, this.cam); }
}
