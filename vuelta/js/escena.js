// La cocina en 3D: encimera con su fuego, campana, techo, el perro, las manos, la sartén y el plato de cada mesa, el humo y la cámara. En metros.
// La física va en el plano z = 0 (el corte por el diámetro); aquí se le da el fondo.
import * as T from 'three';
import { FUEGO, ENCIMERA, CANTO, CAMPANA, TECHO, PERRO, TM, TP, alaPlato } from './fisica.js';
import { TortillaMalla } from './tortilla.js';
const { sin, cos, PI, min, max, tan, exp, hypot, atan2, random } = Math, V = (...a) => new T.Vector3(...a);
export const suave = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
export const GIRO = .2, FONDO = -.34, FRENTE = .3; const PITCH = .42;
const lienzo = (w, h, f, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const torno = (p, n = 48) => new T.LatheGeometry(p.map(a => new T.Vector2(max(1e-5, a[0]), a[1])), n);
let semilla = 5; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

export class Escena {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .92;
    this.s = new T.Scene(); this.s.background = new T.Color('#3b4a52'); this.cam = new T.PerspectiveCamera(26, 1, .1, 40); this.escala = 1; this.mira = V(-.1, 1.05, 0); this.alto = .8;
    const s = this.sol = new T.DirectionalLight('#ffe6c4', 2.1); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0004; s.shadow.normalBias = .002; s.shadow.radius = 3; this.s.add(s, s.target);
    this.foco = new T.PointLight('#ffd9a0', .5, 1.6, 1.6); this.foco.position.set(0, CAMPANA.y - .03, -.05); this.s.add(this.foco);
    this.brasa = new T.PointLight('#ff7a2a', 0, 1.6, 2); this.brasa.position.set(0, FUEGO + .02, .05); this.s.add(this.brasa);
    this.ambiente(); this.cocina(); this.fuego(); this.perro(); this.humo(); this.gotas(); this.trozos = [];
  }
  malla(g, m, P = this.s, x = 0, y = 0, z = 0) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; P.add(o); return o; }
  ambiente() {
    const s = new T.Scene(), M = (g, c, k, p, q) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(...p); if (q) m.lookAt(...q); s.add(m); };
    M(new T.BoxGeometry(24, 14, 24), '#8a8f86', .55, [0, 5, 0]); M(new T.PlaneGeometry(24, 24), '#b5a58c', .5, [0, -1, 0], [0, 9, 0]); M(new T.PlaneGeometry(24, 24), '#fff3df', .95, [0, 11.5, 0], [0, 0, 0]); for (const x of [-7.6, -4.4]) M(new T.PlaneGeometry(2.7, 6), '#ffe9c6', 8, [x, 6, 8], [0, 1, 0]); M(new T.PlaneGeometry(5, 7), '#cfe3ff', 1.4, [10, 5, 5], [0, 1, 0]);
    const p = new T.PMREMGenerator(this.r); this.s.environment = p.fromScene(s, .02, .1, 40, { position: V(0, 1.5, 0) }).texture; this.s.environmentIntensity = .5; p.dispose();
  }
  cocina() {
    const blanco = new T.MeshStandardMaterial({ color: '#efe9dc', roughness: .55 }), acero = this.acero = new T.MeshStandardMaterial({ color: '#c9ccce', metalness: .85, roughness: .32 });
    // suelo de baldosa de barro y pared de azulejo blanco hasta la campana; encima, pintura
    const barro = lienzo(512, 512, (g, w) => { const L = w / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const t = az(); g.fillStyle = `hsl(${14 + t * 8} ${42 + t * 10}% ${44 + t * 8}%)`; g.fillRect(i * L, j * L, L, L); for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${az() < .5 ? '40,16,8' : '255,220,190'},.05)`; g.beginPath(); g.arc(i * L + az() * L, j * L + az() * L, 1 + az() * 10, 0, 7); g.fill(); } } g.strokeStyle = 'rgba(230,220,200,.75)'; g.lineWidth = 5; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * L, 0); g.lineTo(k * L, w); g.moveTo(0, k * L); g.lineTo(w, k * L); g.stroke(); } }); barro.wrapS = barro.wrapT = T.RepeatWrapping; barro.repeat.set(9, 5);
    const suelo = this.malla(new T.PlaneGeometry(9, 5), new T.MeshStandardMaterial({ map: barro, roughness: .6 })); suelo.rotation.x = -PI / 2; suelo.position.set(.2, 0, FONDO + 2.5); suelo.castShadow = false;
    const azulejo = lienzo(256, 256, (g, w) => { g.fillStyle = '#d9d4ca'; g.fillRect(0, 0, w, w); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const x = i * 128 + (j % 2) * 64, y = j * 64, d = g.createLinearGradient(0, y, 0, y + 64); d.addColorStop(0, '#fbfaf6'); d.addColorStop(1, '#ece8de'); g.fillStyle = d; g.fillRect(x + 3, y + 3, 122, 58); } }); azulejo.wrapS = azulejo.wrapT = T.RepeatWrapping; azulejo.repeat.set(6 / .3, (CAMPANA.y - ENCIMERA) / .15 / 4 * 4 / 4);
    const pared = new T.MeshStandardMaterial({ color: '#c9b79a', roughness: .9 });
    this.malla(new T.PlaneGeometry(6, CAMPANA.y - ENCIMERA), new T.MeshPhysicalMaterial({ map: azulejo, roughness: .25, clearcoat: .5 }), this.s, -3 + CANTO + 3 - 3, (CAMPANA.y + ENCIMERA) / 2, FONDO).castShadow = false;
    this.malla(new T.PlaneGeometry(9, TECHO - CAMPANA.y), pared, this.s, .2, (TECHO + CAMPANA.y) / 2, FONDO).castShadow = false;
    this.malla(new T.PlaneGeometry(4, CAMPANA.y), pared, this.s, CANTO + 2, CAMPANA.y / 2, FONDO).castShadow = false;
    this.malla(new T.BoxGeometry(4, .1, .016), blanco, this.s, CANTO + 2, .05, FONDO + .008);
    const techo = this.malla(new T.PlaneGeometry(9, 5), new T.MeshStandardMaterial({ color: '#f2ede2', roughness: .95 })); techo.rotation.x = PI / 2; techo.position.set(.2, TECHO, FONDO + 2.5); techo.castShadow = false;
    // la encimera de piedra clara, los muebles de abajo y su canto en CANTO
    const piedra = lienzo(512, 512, (g, w) => { g.fillStyle = '#e4ddd0'; g.fillRect(0, 0, w, w); for (let k = 0; k < 3000; k++) { const c = az(); g.fillStyle = c < .3 ? 'rgba(90,80,70,.25)' : c < .6 ? 'rgba(160,140,120,.2)' : 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(az() * w, az() * w, .5 + az() * 2.5, 0, 7); g.fill(); } }); piedra.wrapS = piedra.wrapT = T.RepeatWrapping; piedra.repeat.set(4, 1);
    const largo = CANTO + 3, cx = CANTO - largo / 2; this.malla(new T.BoxGeometry(largo + .02, .03, FRENTE - FONDO + .02), new T.MeshPhysicalMaterial({ map: piedra, roughness: .3, clearcoat: .4 }), this.s, cx + .01, ENCIMERA - .015, (FRENTE + FONDO) / 2 + .01);
    const puerta = new T.MeshStandardMaterial({ color: '#5f7f74', roughness: .6 }); this.malla(new T.BoxGeometry(largo, ENCIMERA - .03 - .1, FRENTE - FONDO - .03), puerta, this.s, cx, .1 + (ENCIMERA - .13) / 2, (FRENTE + FONDO) / 2 - .015); this.malla(new T.BoxGeometry(largo, .1, FRENTE - FONDO - .09), new T.MeshStandardMaterial({ color: '#2c2a28', roughness: .8 }), this.s, cx, .05, (FRENTE + FONDO) / 2 - .05);
    for (let x = CANTO - .3; x > -3; x -= .6) { this.malla(new T.BoxGeometry(.594, .02, .006), new T.MeshStandardMaterial({ color: '#4d6a60', roughness: .6 }), this.s, x, ENCIMERA - .05, FRENTE - .027); this.malla(new T.BoxGeometry(.012, .62, .006), new T.MeshStandardMaterial({ color: '#4d6a60' }), this.s, x + .297, .5, FRENTE - .027); this.malla(new T.CapsuleGeometry(.006, .1, 4, 8), acero, this.s, x + .23, ENCIMERA - .1, FRENTE - .01).rotation.z = PI / 2; }
    // la placa de gas: el cristal negro, el quemador y la parrilla, que es donde se apoya la sartén
    const negro = new T.MeshPhysicalMaterial({ color: '#141516', roughness: .15, clearcoat: 1 }), hierro = new T.MeshStandardMaterial({ color: '#1d1c1b', roughness: .7, metalness: .3 });
    this.malla(new T.BoxGeometry(.58, .006, .5), negro, this.s, 0, ENCIMERA + .003, -.02); this.malla(new T.CylinderGeometry(.05, .055, .014, 32), hierro, this.s, 0, ENCIMERA + .012, 0); this.malla(new T.CylinderGeometry(.038, .042, .006, 32), new T.MeshStandardMaterial({ color: '#3a3836', metalness: .6, roughness: .4 }), this.s, 0, ENCIMERA + .021, 0);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, o = this.malla(new T.BoxGeometry(.2, .01, .012), hierro, this.s, cos(a) * .1, FUEGO - .005, sin(a) * .1); o.rotation.y = -a; const p = this.malla(new T.BoxGeometry(.01, FUEGO - ENCIMERA - .006, .012), hierro, this.s, cos(a) * .19, (FUEGO + ENCIMERA) / 2, sin(a) * .19); p.rotation.y = -a; }
    this.malla(new T.TorusGeometry(.19, .006, 6, 48), hierro, this.s, 0, FUEGO - .005, 0).rotation.x = PI / 2;
    for (const x of [-.2, .2]) this.malla(new T.CylinderGeometry(.018, .02, .02, 20), negro, this.s, x, ENCIMERA + .016, .19);
    // la campana: lo que hay que no tocar
    const { x0, x1, y } = CAMPANA, cw = x1 - x0; this.malla(new T.BoxGeometry(cw, .2, .46), acero, this.s, (x0 + x1) / 2, y + .1, FONDO + .23); this.malla(new T.BoxGeometry(.26, TECHO - y - .2, .24), acero, this.s, (x0 + x1) / 2, (TECHO + y + .2) / 2, FONDO + .12);
    const luz = this.malla(new T.PlaneGeometry(cw - .1, .06), new T.MeshBasicMaterial({ color: '#fff4dc' }), this.s, (x0 + x1) / 2, y - .001, -.05); luz.rotation.x = PI / 2; luz.castShadow = false;
    const rejilla = this.malla(new T.PlaneGeometry(cw - .04, .3), new T.MeshStandardMaterial({ color: '#8d9093', metalness: .7, roughness: .5 }), this.s, (x0 + x1) / 2, y - .0005, FONDO + .2); rejilla.rotation.x = PI / 2; rejilla.castShadow = false;
    // la lámpara del techo
    this.malla(new T.CylinderGeometry(.004, .004, .3, 6), new T.MeshStandardMaterial({ color: '#222' }), this.s, .7, TECHO - .15, .1); this.malla(torno([[0, 0], [.02, 0], [.14, -.12], [.15, -.13], [0, -.11]]), new T.MeshStandardMaterial({ color: '#d9573b', roughness: .4, side: T.DoubleSide }), this.s, .7, TECHO - .3, .1);
    // lo que hay en la encimera: aceite, sal, la cáscara de los huevos y unas patatas
    const vidrio = new T.MeshPhysicalMaterial({ color: '#4f7a2a', roughness: .1, transmission: .4, thickness: .01, clearcoat: 1 }); this.malla(torno([[0, 0], [.035, 0], [.036, .2], [.02, .24], [.012, .27], [.012, .3], [0, .3]]), vidrio, this.s, -.78, ENCIMERA, -.22); this.malla(new T.CylinderGeometry(.013, .013, .02, 16), new T.MeshStandardMaterial({ color: '#b82c22' }), this.s, -.78, ENCIMERA + .31, -.22);
    this.malla(torno([[0, 0], [.03, 0], [.034, .05], [.03, .08], [.012, .1], [0, .1]]), new T.MeshPhysicalMaterial({ color: '#f4f1ea', roughness: .2, clearcoat: 1 }), this.s, -.66, ENCIMERA, -.25);
    const cascara = new T.MeshStandardMaterial({ color: '#e8cfaa', roughness: .7, side: T.DoubleSide }); for (const [x, z, a] of [[-.92, -.05, .4], [-.97, .02, 2.1], [-.88, .06, 4]]) { const o = this.malla(new T.SphereGeometry(.024, 16, 8, 0, 2 * PI, 0, PI * .55), cascara, this.s, x, ENCIMERA + .004, z); o.scale.set(1, 1.25, 1); o.rotation.set(PI + .3, a, .2); }
    const papa = new T.MeshStandardMaterial({ color: '#b98a52', roughness: .9 }); for (const [x, z, s] of [[-1.08, -.16, 1], [-1.15, -.08, .85], [-1.02, -.1, .75]]) { const o = this.malla(new T.SphereGeometry(.04 * s, 16, 12), papa, this.s, x, ENCIMERA + .03 * s, z); o.scale.set(1.3, .8, 1); o.rotation.y = x * 7; }
    const nev = new T.MeshStandardMaterial({ color: '#e9e6df', roughness: .35 }); this.malla(new T.BoxGeometry(.7, 1.85, .64), nev, this.s, 2.05, .925, FONDO + .33); this.malla(new T.BoxGeometry(.012, .5, .03), this.acero, this.s, 1.74, 1.25, FONDO + .66); this.malla(new T.BoxGeometry(.012, .3, .03), this.acero, this.s, 1.74, .75, FONDO + .66); this.malla(new T.BoxGeometry(.7, .006, .02), new T.MeshStandardMaterial({ color: '#bdb8ae' }), this.s, 2.05, 1.12, FONDO + .655);
    const cuadro = lienzo(256, 200, (g, w, h) => { g.fillStyle = '#f4ead2'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9b84a'; g.beginPath(); g.ellipse(w / 2, h * .58, w * .36, h * .2, 0, 0, 7); g.fill(); g.fillStyle = '#c98a2e'; g.beginPath(); g.ellipse(w / 2, h * .62, w * .36, h * .16, 0, 0, PI); g.fill(); g.fillStyle = '#7a3b22'; g.font = 'italic 600 28px Georgia,serif'; g.textAlign = 'center'; g.fillText('con cebolla', w / 2, h * .25); }); this.malla(new T.BoxGeometry(.34, .27, .02), new T.MeshStandardMaterial({ color: '#6b4a2e' }), this.s, 1.1, 1.35, FONDO + .01); this.malla(new T.PlaneGeometry(.3, .23), new T.MeshStandardMaterial({ map: cuadro, roughness: .7 }), this.s, 1.1, 1.35, FONDO + .021).castShadow = false;
    // el cuenco del perro
    this.malla(torno([[0, 0], [.09, 0], [.1, .05], [.085, .05], [.075, .012], [0, .012]]), new T.MeshStandardMaterial({ color: '#c2412f', roughness: .4, side: T.DoubleSide }), this.s, 1.45, 0, -.12);
  }
  fuego() {
    // las llamas del gas, azules; y las de la mesa que arde, grandes y naranjas
    const llama = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false });
    const g = new T.ConeGeometry(.007, .03, 8, 1, true).translate(0, .015, 0); this.gas = []; const mg = llama('#3f7bff', .7);
    for (let k = 0; k < 18; k++) { const a = k / 18 * 2 * PI, o = this.malla(g, mg, this.s, cos(a) * .043, ENCIMERA + .022, sin(a) * .043); o.castShadow = false; o.rotation.set(sin(a) * .9, 0, -cos(a) * .9); o.userData.a = a; this.gas.push(o); }
    const degr = lienzo(4, 128, (g, w, h) => { const d = g.createLinearGradient(0, h, 0, 0); d.addColorStop(0, '#ffe7a0'); d.addColorStop(.25, '#ff9a2a'); d.addColorStop(.7, '#7a1c00'); d.addColorStop(1, '#000'); g.fillStyle = d; g.fillRect(0, 0, w, h); }), gg = new T.ConeGeometry(.04, .13, 12, 1, true).translate(0, .065, 0); this.llamas = []; const ml = [0, 1].map(k => new T.MeshBasicMaterial({ map: degr, transparent: true, opacity: k ? .5 : .7, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * PI + .2, o = this.malla(gg, ml[k % 2], this.s, cos(a) * .15, FUEGO - .012, sin(a) * .15); o.castShadow = false; o.userData.a = a; o.visible = false; this.llamas.push(o); }
  }
  perro() {
    // un perro sentado al final de la encimera, mirando la sartén. Hacia -x
    const G = this.chucho = new T.Group, pelo = new T.MeshStandardMaterial({ color: '#b5733b', roughness: .95 }), claro = new T.MeshStandardMaterial({ color: '#f0e2cc', roughness: .95 }), oscuro = new T.MeshStandardMaterial({ color: '#6b4024', roughness: .9 }), trufa = new T.MeshPhysicalMaterial({ color: '#141010', roughness: .25, clearcoat: 1 }), rosa = new T.MeshStandardMaterial({ color: '#d9666b', roughness: .5 });
    G.position.set(PERRO.x, 0, -.06); this.s.add(G); const E = (r, m, P, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = this.malla(new T.SphereGeometry(r, 24, 16), m, P, x, y, z); o.scale.set(sx, sy, sz); return o; };
    const C = this.cuerpo = new T.Group; G.add(C); E(.13, pelo, C, .07, .17, 0, 1.15, 1, .95); E(.1, pelo, C, -.01, .31, 0, .9, 1.2, .85).rotation.z = -.4; E(.075, claro, C, -.06, .3, 0, .6, 1.15, .75);
    for (const z of [-.055, .055]) { const p = this.malla(new T.CylinderGeometry(.022, .02, .28, 12), pelo, C, -.045, .14, z); E(.03, claro, C, -.06, .015, z, 1.4, .6, 1); E(.07, pelo, C, .13, .09, z * 1.55, 1.3, .9, .6); E(.032, claro, C, .05, .018, z * 1.5, 1.6, .6, 1); p.rotation.z = .05; }
    const cola = this.cola = new T.Group; cola.position.set(.21, .07, 0); C.add(cola); const c1 = this.malla(new T.CapsuleGeometry(.016, .12, 4, 10), pelo, cola, .05, .04, 0); c1.rotation.z = -1; const c2 = this.malla(new T.CapsuleGeometry(.012, .07, 4, 10), claro, cola, .12, .1, 0); c2.rotation.z = -.4;
    const H = this.cabeza = new T.Group; H.position.set(-.06, .45, 0); C.add(H); E(.075, pelo, H, .01, .02, 0, 1.05, 1, .95); E(.05, claro, H, -.065, -.015, 0, 1.3, .8, .85); E(.016, trufa, H, -.13, 0, 0, 1, .8, 1.1);
    for (const z of [-.032, .032]) { E(.011, trufa, H, -.045, .04, z); const o = E(.05, oscuro, H, .03, -.01, z * 2.2, .55, 1.1, .25); o.rotation.set(z > 0 ? -.25 : .25, 0, -.25); }
    const J = this.mandibula = new T.Group; J.position.set(-.03, -.035, 0); H.add(J); E(.04, claro, J, -.04, -.005, 0, 1.25, .5, .8); this.lengua = E(.022, rosa, J, -.07, -.008, 0, 1.4, .3, .8);
    this.bocado = this.malla(new T.CylinderGeometry(.04, .04, .02, 16, 1, false, 0, PI), new T.MeshStandardMaterial({ color: '#d79b3b', roughness: .6 }), H, -.12, -.03, 0); this.bocado.rotation.set(PI / 2, 0, .3); this.bocado.visible = false;
    this.ladra = 0; this.come = 0; this.mira0 = 0;
  }
  humo() {
    const t = lienzo(64, 64, (g, w) => { const d = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); d.addColorStop(0, 'rgba(255,255,255,.9)'); d.addColorStop(.5, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); });
    this.nubes = Array.from({ length: 48 }, () => { const m = new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }), s = new T.Sprite(m); s.visible = false; this.s.add(s); return { s, t: 9, vida: 1 }; }); this.cual = 0;
  }
  echa(x, y, z, { n = 1, gris = 1, v = .25, r = .05, vida = 2, o = .35 } = {}) { for (let k = 0; k < n; k++) { const q = this.nubes[this.cual = (this.cual + 1) % this.nubes.length]; Object.assign(q, { t: 0, vida: vida * (.7 + random() * .6), x: x + (random() - .5) * .1, y, z: z + (random() - .5) * .1, vx: (random() - .5) * .05, vy: v * (.7 + random() * .6), r: r * (.7 + random() * .6), o }); q.s.material.color.setScalar(gris); q.s.visible = true; } }
  gotas() { const m = this.iGota = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: '#f2c84b', roughness: .2, clearcoat: 1 }), 170); m.castShadow = true; m.frustumCulled = false; m.count = 0; this.s.add(m); }

  // ---------- una tortilla nueva: la sartén y el plato de su mesa ----------
  nueva(v) {
    const S = v.S, P = v.P; for (const o of [this.sarten, this.plato, this.tor?.o]) if (o) { this.s.remove(o); o.traverse(c => c.geometry?.dispose()); }
    for (const t of this.trozos) this.s.remove(t.o); this.trozos = [];
    // la sartén: hierro negro por dentro, con su mango hacia quien mira
    const G = this.sarten = new T.Group, { Rb, Rr, H } = S, ox = TM * .7, perfil = [[0, 0], [Rb - .004, 0], [Rb + .006, .006], [Rr - ox, H], [Rr - .001, H + .003], [Rr + .003, H + .004], [Rr + ox, H - .001], [Rb + .004, -TM + .003], [Rb - .006, -TM], [0, -TM]];
    this.malla(torno(perfil, 64), new T.MeshStandardMaterial({ color: '#2b2a2b', metalness: .55, roughness: .42, side: T.DoubleSide }), G);
    this.aceite = new T.MeshPhysicalMaterial({ color: '#c99a2a', transparent: true, opacity: .55, roughness: .05, clearcoat: 1, depthWrite: false }); const ac = this.malla(new T.CircleGeometry(Rb + .004, 48), this.aceite, G, 0, .0007, 0); ac.rotation.x = -PI / 2; ac.castShadow = false;
    const hy = H * .7, cuello = this.malla(new T.CylinderGeometry(.009, .011, .05, 12), this.acero, G, 0, hy, Rr + .02); cuello.rotation.x = PI / 2 - .12; const mango = this.malla(new T.CapsuleGeometry(.013, .17, 6, 14), new T.MeshStandardMaterial({ color: '#1b1918', roughness: .5 }), G, 0, hy + .012, Rr + .13); mango.rotation.x = PI / 2 - .12; mango.scale.set(1.1, 1, .8);
    this.s.add(G);
    // el plato de loza blanca, con su raya azul en el ala
    const R = P.R, pp = []; for (let k = 0; k <= 14; k++) { const r = R * k / 14; pp.push([r, alaPlato(P, r)]); } pp.push([R + .002, alaPlato(P, R) - .002], [R - .002, alaPlato(P, R) - TP]); for (let k = 13; k >= 9; k--) { const r = R * k / 14; pp.push([r, alaPlato(P, r) - TP]); } pp.push([R * .45, -TP], [R * .44, -TP - .004], [R * .38, -TP - .004], [R * .37, -TP], [0, -TP]);
    const raya = lienzo(4, 256, (g, w, h) => { g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5aa8'; g.fillRect(0, h * (11 / (pp.length - 1)), w, h * (2.2 / (pp.length - 1))); g.fillRect(0, h * (7.2 / (pp.length - 1)), w, h * (.35 / (pp.length - 1))); });
    this.plato = new T.Group; this.platoM = this.malla(torno(pp, 64), new T.MeshPhysicalMaterial({ map: raya, roughness: .2, clearcoat: 1, clearcoatRoughness: .1, side: T.DoubleSide }), this.plato); this.s.add(this.plato); this.plato.visible = true;
    this.tor = new TortillaMalla(v.M); this.s.add(this.tor.o); this.v = v; this.tPerro = 0; this.chucho.position.x = PERRO.x;
    for (const q of this.nubes) { q.t = 9; q.s.visible = false; }
  }
  // el plato hecho trozos
  rompe(x, y, f) { this.plato.visible = false; const m = this.platoM.material; for (let k = 0; k < 9; k++) { const s = new T.Shape(), a = .02 + random() * .04; s.moveTo(0, 0); s.lineTo(a, random() * .01); s.lineTo(a * random(), a * (.5 + random() * .6)); const o = this.malla(new T.ExtrudeGeometry(s, { depth: TP, bevelEnabled: false }), m, this.s, x + (random() - .5) * .2, y + .01, (random() - .5) * .2); const an = random() * 2 * PI, vv = .6 + random() * f * .3; this.trozos.push({ o, vx: cos(an) * vv, vy: .8 + random() * 1.2, vz: sin(an) * vv * .6, w: (random() - .5) * 30 }); } }

  // ---------- cada cuadro: todo donde dice la física ----------
  pon(v, t, dt) {
    const S = v.sarten, P = v.plato; this.sarten.position.set(S.x, S.y, 0); this.sarten.rotation.set(0, 0, S.a);
    this.plato.position.set(P.x, P.y, 0); this.plato.rotation.set(0, 0, P.a);
    this.tor.o.position.set(0, 0, 0); this.tor.o.rotation.set(0, 0, 0); this.tor.pon(v.tor, v.tostado);
    if (v.ensena) { // lo pegado: la sartén, con lo que lleva dentro, se gira hacia quien mira
      const q = this._qx ??= new T.Quaternion(), c = V(S.x, S.y, 0); q.setFromAxisAngle(V(1, 0, 0), -2 * suave(v.ensena));
      for (const o of [this.sarten, this.tor.o]) { o.position.sub(c).applyQuaternion(q).add(c); o.quaternion.premultiply(q); }
    } this.aceite.opacity = .4 + .2 * sin(t * 2.3);
    // el gas, siempre; el fuego grande, en la mesa que arde
    for (const o of this.gas) o.scale.set(1, .8 + .4 * sin(t * 37 + o.userData.a * 7) * sin(t * 13 + o.userData.a * 3), 1);
    const arde = v.quema ? .6 + .9 * v.tostado : 0; this.brasa.intensity = arde * (1.6 + .6 * sin(t * 23) * sin(t * 9));
    for (const o of this.llamas) { o.visible = arde > 0 && S.y < FUEGO + .05; const a = o.userData.a, k = arde * (.55 + .45 * sin(t * 19 + a * 5) * sin(t * 7.3 + a * 2)); o.scale.set(.7 + .3 * k, .25 + .85 * k, .7 + .3 * k); o.rotation.set(sin(a) * .25, 0, -cos(a) * .25); }
    // el humo: algo siempre que hay sartén al fuego; más cuanto más se quema
    const caliente = S.y < FUEGO + .1; this._h = (this._h || 0) + dt * (caliente ? 2.2 + 18 * v.tostado ** 2 + (v.resultado == 'quemada' ? 14 : 0) : .5); while (this._h > 1) { this._h--; const [x, y] = S.mundo(0, .01); this.echa(x, y + .03, 0, { gris: 1 - .85 * v.tostado, o: .16 + .55 * v.tostado, r: .04 + .08 * v.tostado, v: .2 + .15 * v.tostado, vida: 2 + v.tostado }); }
    for (const q of this.nubes) { if (q.t > q.vida) { q.s.visible = false; continue; } q.t += dt; const u = q.t / q.vida; q.x += q.vx * dt; q.y += q.vy * dt; q.vx += (random() - .5) * dt * .2; if (q.y > CAMPANA.y - .05 && Math.abs(q.x) < .34) { q.vy *= .9; q.vx += (q.x > 0 ? 1 : -1) * dt * .3; } q.s.position.set(q.x, q.y, q.z); q.s.scale.setScalar(q.r * (1 + u * 2.5)); q.s.material.opacity = q.o * suave(u * 6) * (1 - u); }
    // las gotas de huevo: volando, o aplastadas donde han caído
    const M = this._m ??= new T.Matrix4(), Q = this._q ??= new T.Quaternion(), E = this._e ??= new T.Vector3(), up = V(0, 1, 0), n = this._n ??= new T.Vector3(); let c = 0;
    for (const g of v.gotas) { if (c >= 170) break; g.z ??= (random() - .5) * .1; if (!g.en) { M.makeScale(g.r * .9, g.r * 1.15, g.r * .9); M.setPosition(g.x, g.y, g.z); } else { const B = g.en, [x, y] = B.mundo(g.lx, g.ly), nx = g.nx * B.c - g.ny * B.s, ny = g.nx * B.s + g.ny * B.c; g.t = (g.t || 0) + dt; let k = 1; if (B.nombre == 'sarten') k = max(0, 1 - g.t / 1.5); if (k <= 0) continue; n.set(nx, ny, 0); Q.setFromUnitVectors(up, n); E.set(g.r * 1.8 * k, g.r * .35 * k, g.r * 1.8 * k); M.compose(V(x, y, g.z), Q, E); } this.iGota.setMatrixAt(c++, M); }
    this.iGota.count = c; this.iGota.instanceMatrix.needsUpdate = true;
    // los trozos del plato
    for (const s of this.trozos) { const o = s.o; if (s.quieto) continue; s.vy -= 9.8 * dt; o.position.x += s.vx * dt; o.position.y += s.vy * dt; o.position.z += s.vz * dt; o.rotation.x += s.w * dt; o.rotation.z += s.w * .7 * dt; const piso = o.position.x < CANTO && o.position.z < FRENTE ? ENCIMERA : 0; if (o.position.y < piso + .004) { o.position.y = piso + .004; if (s.vy < -.4) { s.vy *= -.3; s.vx *= .5; s.vz *= .5; s.w *= .5; } else { s.quieto = true; o.rotation.x = PI / 2 * Math.round(o.rotation.x / (PI / 2)); } } }
    this.mueveperro(v, t, dt);
  }
  mueveperro(v, t, dt) {
    // mira la tortilla, jadea, mueve la cola; si le cae algo cerca, se lanza y mastica
    const T0 = v.tor, [cx, cy] = T0.centro(T0.lista.reduce((a, b) => b.length > a.length ? b : a)), H = this.cabeza, vuela = v.fase == 'vuela' || v.fase == 'vuelta';
    const ax = cx - (PERRO.x - .06), ay = cy - .45, objetivo = max(-.5, min(.9, atan2(ay, -ax) * .8)); this.mira0 += (objetivo - this.mira0) * min(1, dt * (vuela ? 9 : 3)); H.rotation.z = -this.mira0 * .9;
    this.come = max(0, this.come - dt); const salta = this.come > 0 ? suave((this.come - 1.2) / .3) : 0; this.cuerpo.position.set(-.06 * salta, .03 * salta, 0); this.cuerpo.rotation.z = -.15 * salta;
    this.mandibula.rotation.z = this.come > 0 ? .25 * max(0, sin(t * 16)) : .12 + .05 * sin(t * 9); this.bocado.visible = this.come > .3; this.lengua.visible = this.come <= 0;
    this.cola.rotation.y = sin(t * (this.come > 0 || vuela ? 22 : 7)) * (this.come > 0 ? .7 : .35); this.cuerpo.scale.y = 1 + .015 * sin(t * 4);
  }

  // La cámara: `mira` es el punto, `alto` los metros que caben en lo que dejan libre la cabecera y los botones
  encuadra(W, H, libre, mira, alto, dt, prisa = 3.4) {
    const q = min(2, devicePixelRatio || 1) * this.escala; if (W != this.W || H != this.H || q != this.q) { this.r.setPixelRatio(q); this.r.setSize(W, H, false); this.W = W; this.H = H; this.q = q; }
    const e = dt > .5 ? 1 : 1 - exp(-dt * prisa); this.mira.lerp(mira, e); this.alto *= (alto / this.alto) ** e; const h = max(120, libre.b - libre.t), c = this.cam, D = this.alto * H / h / 2 / tan(c.fov * PI / 360), m = this.mira;
    c.aspect = W / H; c.position.set(m.x + D * cos(PITCH) * sin(GIRO), m.y + D * sin(PITCH), m.z + D * cos(PITCH) * cos(GIRO)); c.lookAt(m); c.setViewOffset(W, H, 0, H / 2 - (libre.t + libre.b) / 2, W, H); c.near = max(.05, D - 3); c.far = D + 8; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.pxm = H / 2 / tan(c.fov * PI / 360) / D;
    const s = this.sol, R = max(.6, min(3.2, max(this.alto, W / this.pxm) * .8)), d = V(-.55, .8, .75).normalize(); s.target.position.copy(m); s.position.copy(m).addScaledVector(d, 8); const k = s.shadow.camera; if (Math.abs(k.right - R) > R * .04) { k.left = k.bottom = -R; k.right = k.top = R; k.near = .5; k.far = 16; k.updateProjectionMatrix(); } s.target.updateMatrixWorld();
  }
  // del dedo al plano de la física (z = 0)
  enPlano(x, y) { const o = this.cam.position, d = V(x / this.W * 2 - 1, 1 - y / this.H * 2, .5).unproject(this.cam).sub(o).normalize(); const k = -o.z / d.z; return [o.x + d.x * k, o.y + d.y * k]; }
  enPantalla(x, y, z = 0) { const v = V(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.W, (1 - v.y) / 2 * this.H]; }
  pinta() { this.r.render(this.s, this.cam); }
}
