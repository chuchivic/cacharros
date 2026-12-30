// El pasillo del camarero: suelo con escalones, ventanales, la mesa del fondo y el camarero de una rueda. Los postres y la bandeja, en escena.js.
// La escena es la bandeja, siempre en el origen. Todo lo demás cuelga de «mundo», que corre y se inclina al revés.
import * as T from 'three';
import { Escena } from './escena.js';
import { LUZ, luces } from './piel.js';
import { PLATO } from './fisica.js';
import { ALTO, BANDEJA, PUERTA } from './camino.js';
import { Cliente, Michi } from './gente.js';
const { sin, cos, PI, min, max, abs, hypot, random } = Math, V = (...a) => new T.Vector3(...a), FONDO = -6;
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

export class Pasillo extends Escena {
  constructor(canvas) {
    Object.assign(PLATO, BANDEJA); super(canvas, { bandeja: true }); this.plato.material.shadowSide = T.DoubleSide; this.luz.uCorre.value.z = 1; const s = this.sol; s.target.position.set(1, -1, 0); s.position.copy(this.luz.uSol.value).multiplyScalar(9).add(s.target.position); Object.assign(s.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); s.shadow.camera.updateProjectionMatrix(); s.shadow.mapSize.set(1536, 1536);
    this.camX = this.camY = this.lejos = 0; this.mundo = new T.Group; this.s.add(this.mundo); this.r.setClearColor('#5a3a26');
    const N = 512, ruido = (g, k) => { const d = g.getImageData(0, 0, N, N), D = d.data; for (let i = 0; i < D.length; i += 4) { const n = 1 + (random() - .5) * k; D[i] *= n; D[i + 1] *= n; D[i + 2] *= n; } g.putImageData(d, 0, 0); };
    const losa = lienzo(N, N, g => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.fillStyle = i + j & 1 ? '#8f5f45' : '#ead9bd'; g.fillRect(i * 256, j * 256, 256, 256); g.strokeStyle = 'rgba(70,40,25,.55)'; g.lineWidth = 5; g.strokeRect(i * 256, j * 256, 256, 256); } ruido(g, .07); });
    const madera = lienzo(N, N, g => { for (let j = 0; j < 4; j++) { g.fillStyle = ['#a8683a', '#9a5c31', '#b0703f', '#a06236'][j]; g.fillRect(0, j * 128, N, 128); for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(60,28,10,${.05 + random() * .08})`; g.fillRect(0, j * 128 + random() * 128, N, 1 + random() * 3); } g.fillStyle = 'rgba(40,18,6,.6)'; g.fillRect(0, j * 128, N, 3); g.fillRect((j * 197) % N, j * 128, 4, 128); } ruido(g, .06); });
    this.mSuelo = [losa, madera].map((map, i) => this.alSol(new T.MeshStandardMaterial({ map, roughness: i ? .5 : .42, envMapIntensity: .55 })));
    this.mPared = this.pared(); this.bronce = this.alSol(new T.MeshStandardMaterial({ color: '#c79a4c', metalness: .85, roughness: .3, envMapIntensity: 1.6 }));
    this.camarero(); this.mancha = new T.InstancedMesh(new T.CircleGeometry(1, 20).rotateX(-PI / 2), this.alSol(new T.MeshPhysicalMaterial({ color: '#6d2a06', roughness: .12, clearcoat: 1 })), 60); this.mancha.frustumCulled = false; this.mancha.count = 0; this.mundo.add(this.mancha);
  }
  alSol(m) { m.onBeforeCompile = s => { Object.assign(s.uniforms, { tGel: this.luz.tGel, uGel: this.luz.uGel, uSol: this.luz.uSol, uCorre: this.luz.uCorre }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 pm=vec4(position,1.);\n#ifdef USE_INSTANCING\npm=instanceMatrix*pm;\n#endif\nvMundo=(modelMatrix*pm).xyz;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('void main() {', LUZ + '\nvoid main() {').replace('#include <lights_fragment_begin>', luces()); }; m.customProgramCacheKey = () => 'alsol'; return m; }
  // La pared del fondo: los mismos ventanales por los que entra el sol, algo desenfocados
  pared() {
    return new T.ShaderMaterial({ uniforms: { uSol: this.luz.uSol, uCorre: this.luz.uCorre, tGel: this.luz.tGel, uGel: this.luz.uGel }, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: LUZ + `varying vec2 u;float h(float n){return fract(sin(n*127.1)*43758.5);}
float cj(vec2 p,vec2 c,vec2 r,float s){vec2 d=abs(p-c)-r;return smoothstep(s,-s,d.x)*smoothstep(s,-s,d.y);}
void main(){float id=floor(u.x/7.+.5),y=u.y+${ALTO.toFixed(2)};vec2 p=vec2(u.x-id*7.,u.y);vec3 c=mix(vec3(.46,.27,.15),vec3(.66,.45,.28),smoothstep(0.,9.,y));
c=mix(c,vec3(.33,.19,.11),smoothstep(2.75,2.55,y));c*=1.-.35*smoothstep(.12,.0,abs(y-2.65))-.3*smoothstep(.1,.0,abs(abs(fract(u.x/1.75)-.5)*1.75-.62))*smoothstep(2.2,2.,y)*smoothstep(.5,.7,y);
c*=1.-.28*(smoothstep(2.9,2.35,abs(p.x)))*smoothstep(-.4,.4,u.y);
float w=vano(u);vec3 v=mix(vec3(1.,.74,.32),vec3(1.9,1.45,.85),smoothstep(0.,9.,u.y));for(int k=0;k<8;k++){float n=float(k)+id*13.;vec2 o=vec2(h(n)-.5,h(n+7.))*vec2(5.2,9.);float a=length(p-o);v=mix(v,mix(vec3(.52,.60,.18),vec3(2.5,1.9,.9),h(n+3.)),.4*smoothstep(.95,.7,a));}c=mix(c,v,w);
float q=abs(fract(u.x/7.)-.5)*7.;vec2 f=vec2(q,u.y-3.6);float m=1.-smoothstep(.0,.05,max(abs(f.x)-.78,abs(f.y)-1.));float in_=1.-smoothstep(.0,.05,max(abs(f.x)-.62,abs(f.y)-.84));float g=h(floor(u.x/7.)+4.);c=mix(c,vec3(.62,.42,.16),m*.9);c=mix(c,mix(vec3(.30,.16,.10),mix(vec3(.55,.62,.55),vec3(.72,.38,.20),g),smoothstep(.55,.3,length(f*vec2(1.2,.9)-vec2(0.,.1)))),in_);
gl_FragColor=vec4(c*.72,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  }
  camarero() { // un poste con pajarita y una rueda
    const g = this.robot = new T.Group, M = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; }, negro = this.alSol(new T.MeshPhysicalMaterial({ color: '#17120f', roughness: .45, clearcoat: .5 })), blanco = this.alSol(new T.MeshStandardMaterial({ color: '#efe8da', roughness: .75 })), goma = this.alSol(new T.MeshStandardMaterial({ color: '#241d19', roughness: .8 }));
    const plato = M(new T.CylinderGeometry(.62, .2, .16, 40), this.bronce); plato.position.y = -.07; const cuello = M(new T.LatheGeometry([[.001, 0], [.17, 0], [.2, -.1], [.32, -.22], [.36, -.5], [.3, -1.05], [.2, -1.35], [.12, -1.45], [.001, -1.45]].map(a => new T.Vector2(...a)).reverse(), 40), negro); cuello.position.y = -.14;
    const pechera = M(new T.SphereGeometry(.36, 30, 24, PI * .28, PI * .44, PI * .2, PI * .5), blanco); pechera.scale.set(.96, 1.15, 1.04); pechera.position.y = -.66; const laz = new T.Group; for (const s of [-1, 1]) { const a = M(new T.ConeGeometry(.13, .24, 20), new T.MeshStandardMaterial({ color: '#a51d1d', roughness: .55 })); a.rotation.z = s * PI / 2; a.scale.z = .55; a.position.x = s * .12; laz.add(a); } laz.add(M(new T.SphereGeometry(.055, 16, 12), laz.children[0].material)); laz.position.set(0, -.4, .36);
    this.palo = M(new T.CylinderGeometry(.065, .065, 1, 16), this.bronce); const r = this.rueda = new T.Group, R = this.rRueda = .5; r.add(M(new T.TorusGeometry(R - .09, .09, 16, 48), goma), M(new T.TorusGeometry(R - .2, .025, 10, 48), this.bronce)); for (let i = 0; i < 5; i++) { const a = M(new T.CylinderGeometry(.02, .02, (R - .2) * 2, 8), this.bronce); a.rotation.z = i * PI / 5; r.add(a); } r.add(M(new T.CylinderGeometry(.08, .08, .3, 20).rotateX(PI / 2), this.bronce));
    const horq = this.horquilla = new T.Group; for (const s of [-1, 1]) { const a = M(new T.BoxGeometry(.07, R + .22, .035), this.bronce); a.position.set(0, (R + .1) / 2, s * .14); horq.add(a); } const t = M(new T.BoxGeometry(.09, .07, .32), this.bronce); t.position.y = R + .18; horq.add(t); g.add(plato, cuello, pechera, laz, this.palo, r, horq); this.s.add(g);
  }
  // La puerta de la cocina: gira sobre un poste al fondo, con su ojo de buey y su chapa para el pie
  hazPuerta(y) {
    const g = new T.Group, h = new T.Group, L = PUERTA.largo, A = 5.4, M = (geo, m, a, b, c, en = h) => { const o = new T.Mesh(geo, m); o.position.set(a, b, c); o.castShadow = o.receiveShadow = true; en.add(o); return o; }; this.mPuerta ??= this.claro(new T.MeshPhysicalMaterial({ color: '#3f8a7c', roughness: .42, clearcoat: .4 }), 2);
    const f = new T.Shape([[.08, .06], [L, .06], [L, A], [.08, A]].map(p => new T.Vector2(...p))), r = new T.Path; r.absarc(L * .55, 3.75, .62, 0, PI * 2, true); f.holes.push(r); const p = new T.ExtrudeGeometry(f, { depth: .12, bevelEnabled: true, bevelSize: .025, bevelThickness: .02, bevelSegments: 2, curveSegments: 40 }); p.translate(0, 0, -.06); M(p, this.mPuerta, 0, 0, 0);
    M(new T.TorusGeometry(.63, .07, 12, 48), this.bronce, L * .55, 3.75, 0).scale.z = 1.5; const v = M(new T.CircleGeometry(.62, 40), new T.MeshPhysicalMaterial({ color: '#dff0ea', roughness: .05, transparent: true, opacity: .22, side: T.DoubleSide, envMapIntensity: 2 }), L * .55, 3.75, 0); v.castShadow = false; M(new T.BoxGeometry(L - .3, .8, .17), this.bronce, L / 2 + .04, .55, 0); M(new T.BoxGeometry(.4, 1.1, .17), this.bronce, L - .4, 2.55, 0);
    M(new T.CylinderGeometry(.11, .11, 14, 20), this.bronce, 0, 7, 0, g); g.position.set(0, y, PUERTA.z); g.add(h); g.hoja = h; return g;
  }
  // Un viaje: tramos de suelo a su altura, escalones con canto de latón, la mesa y su alfombra
  monta(V, n = 0) {
    this.tramos?.removeFromParent(); this.tramos?.traverse(o => o.geometry?.dispose()); const g = this.tramos = new T.Group; this.mundo.add(g); this.mancha.count = 0; let y = -ALTO, x0 = -16; const S = [...V.escalones, [V.fin + 22, 0]];
    S.forEach(([x, h], i) => { const L = x - x0, b = new T.BoxGeometry(L, 1.2, 22), uv = b.attributes.uv, p = b.attributes.position, n = b.attributes.normal; for (let k = 0; k < uv.count; k++) if (abs(n.getY(k)) > .5) uv.setXY(k, (p.getX(k) + x0 + L / 2) / 3.2, p.getZ(k) / 3.2); else uv.setXY(k, p.getZ(k) / 3.2, p.getY(k) / 3.2); const o = new T.Mesh(b, this.mSuelo[i % 2]); o.position.set(x0 + L / 2, y - .6, 5); o.receiveShadow = o.castShadow = true; g.add(o);
      if (h) { const c = new T.Mesh(new T.BoxGeometry(.16, .05, 22), this.bronce), alto = max(y, y + h); c.position.set(x + (h > 0 ? .06 : -.06), alto + .012, 5); c.receiveShadow = true; g.add(c); } y += h; x0 = x; });
    const w = new T.Mesh(new T.PlaneGeometry(V.fin + 60, 26), this.mPared); w.position.set(0, 0, FONDO); w.geometry.translate(V.fin / 2, 9, 0); g.add(w);
    const m = new T.Group; m.position.set(V.fin, y, 0); g.add(m); const M = (geo, mat, x, yy, z) => { const o = new T.Mesh(geo, mat); o.position.set(x, yy, z); o.castShadow = o.receiveShadow = true; m.add(o); return o; }, L = p => new T.LatheGeometry(p.map(a => new T.Vector2(...a)), 72);
    const alf = M(new T.CylinderGeometry(1.75, 1.75, .03, 64), this.alSol(new T.MeshStandardMaterial({ color: '#a3271f', roughness: .95 })), 0, .015, 0); alf.castShadow = false; M(new T.TorusGeometry(1.55, .035, 8, 72).rotateX(PI / 2), this.alSol(new T.MeshStandardMaterial({ color: '#e8c068', roughness: .8 })), 0, .03, 0).castShadow = false;
    const pa = L([[.001, 2.1], [1.38, 2.1], [1.45, 2.05], [1.49, 1.9], [1.57, .9], [1.64, .12]].reverse()), q = pa.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), k = 1 + .055 * sin(a * 11 + sin(a * 3)) * max(0, (2.05 - q.getY(i)) / 2); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } pa.computeVertexNormals();
    const MX = 2.75, MZ = -2.95, lino = this.alSol(new T.MeshStandardMaterial({ color: '#f3ead9', roughness: .92, side: T.DoubleSide })); lino.shadowSide = T.FrontSide; M(pa, lino, MX, 0, MZ); const loza = this.alSol(new T.MeshPhysicalMaterial({ color: '#f4f0e6', roughness: .25, clearcoat: .7 })); M(L([[.001, .02], [.5, .02], [.72, .1], [.74, .11], [.72, .08], [.5, 0], [.001, 0]].reverse()), loza, MX - .1, 2.12, MZ + .55);
    const vela = this.alSol(new T.MeshStandardMaterial({ color: '#f6e6c4', roughness: .6 })); M(new T.CylinderGeometry(.075, .085, .8, 20), vela, MX + 1.02, 2.55, MZ); M(new T.CylinderGeometry(.22, .28, .07, 28), this.bronce, MX + 1.02, 2.14, MZ); const ll = M(new T.SphereGeometry(.07, 14, 12), new T.MeshBasicMaterial({ color: new T.Color(5, 2.6, .8) }), MX + 1.02, 3.07, MZ); ll.scale.y = 1.9; ll.castShadow = false; this.llama = ll;
    M(L([[.001, 0], [.2, 0], [.2, .02], [.03, .05], [.025, .34], [.13, .44], [.2, .62], [.19, .86], [.18, .86], [.185, .62], [.12, .46], [.001, .4]]), new T.MeshPhysicalMaterial({ color: '#fff', roughness: .03, transparent: true, opacity: .28, side: T.DoubleSide, envMapIntensity: 2 }), MX - 1, 2.1, MZ + .3).castShadow = false; // copa
    const c = this.cliente = (this.gente ??= [])[n] ??= new Cliente(n, x => this.claro(x, 2.1)); /* se guardan: repetir viaje no los hace otra vez */ c.g.position.set(MX + .1, 3.62, MZ - 1.85); m.add(c.g); const alto = x => this.sube(V, x) - ALTO;
    this.puertas = (V.puertas || []).map(([x]) => { const p = this.hazPuerta(alto(x)); p.position.x = x; g.add(p); return p; }); this.gatos = (V.gatos || []).map((x, i) => { const p = (this.michis ??= [])[i] ??= new Michi(o => this.alSol(o)); p.z0 = null; p.g.position.set(x, alto(x), 0); p.suelo = alto(x); g.add(p.g); return p; }); this.sucio = true;
  }
  // Con la ventana detrás, lo que está de cara a nosotros queda negro: se le da más luz de la sala
  claro(m, k) { m.envMap = this.s.environment; m.envMapIntensity = k * (this.s.environmentIntensity ?? 1); return this.alSol(m); }
  sube(V, x) { let y = 0; for (const [a, h] of V.escalones) if (x > a) y += h; return y; }
  // Lo que se mueve en el pasillo, y la cara del cliente
  anima(dt, via, humor) {
    via.puertas.forEach((p, i) => { this.puertas[i].hoja.rotation.y = p.a - PI / 2; }); via.gatos.forEach((G, i) => { const p = this.gatos[i]; if (p.g.visible = G.z < 9) { p.paso(dt, G); p.g.position.set(G.x, p.suelo + p.g.position.y, G.z); p.g.rotation.y = 0; } });
    const c = this.cliente, d = via.V.fin - via.x; c.g.visible = d < 16; if (c.g.visible) { const w = this.mira ??= new T.Vector3; w.set(-d - c.g.position.x, .8 - (c.g.position.y - ALTO), -c.g.position.z); c.paso(dt, humor, humor == 'pena' ? w.setY(-2) : w); }
  }
  manchas(lista, x) { const m = this.mancha, M = new T.Matrix4; for (const [a, z, v, y] of lista) { const i = m.count < 60 ? m.count++ : random() * 60 | 0, r = min(.5, Math.sqrt(v / .03 / PI) + .03); M.makeScale(r * (1 + random() * .3), 1, r); M.setPosition(x + a, y + .008 + i * .0004, z); m.setMatrixAt(i, M); m.instanceMatrix.needsUpdate = true; } }
  sueloEn(via, x) { return via.suelo(via.x + x) - ALTO; }
  // via: por dónde va el viaje. mira: hacia dónde se asoma la cámara, en unidades
  sigue(W, H, libre, via, mira, dt = 1) {
    const q = min(2, devicePixelRatio || 1) * this.escala; if (W != this.W || H != this.H || q != this.q) { this.r.setPixelRatio(q); this.r.setSize(W, H, false); this.W = W; this.H = H; this.q = q; }
    const c = this.cam, h = libre.b - libre.t, tg = Math.tan(c.fov * PI / 360), /* con una puerta, un gato o el cliente por delante, la cámara se abre para que dé tiempo a verlos. La bandeja no cambia de sitio en la pantalla */ ojo = [...via.puertas, ...via.gatos.filter(g => g.hace != 'huye' && g.z < 1)].some(o => o.x > via.x - 1.5 && o.x < via.x + 12) || (abs(via.V.fin - via.x - 5.5) < 4.2 && !via.nota), lejos = this.lejos += ((ojo && !mira ? 1 : 0) - this.lejos) * min(1, dt * 2), px = this.px = max((6.6 + 2.6 * lejos) / W, 7.6 / h), D = px * H / 2 / tg, pitch = .17, ancho = W * px / 2, lado = max(0, min(ancho * .36, ancho - BANDEJA.r - .3)), k = min(1, dt * (mira ? 7 : 3.2));
    this.camX += (lado + mira - this.camX) * k; this.alturaV = (this.alturaV ?? via.y) + (via.y - (this.alturaV ?? via.y)) * min(1, dt * 5); this.camY = this.alturaV - via.y; const s = sin(via.th), o = cos(via.th), gira = (x, y) => [x * o + y * s, -x * s + y * o], cy = libre.t + h * (h * px > 9.5 ? .46 : .43);
    const [ax, ay] = gira(this.camX, this.camY + D * sin(pitch)), [bx, by] = gira(this.camX, this.camY); c.aspect = W / H; c.position.set(ax, ay, D * cos(pitch)); c.up.set(s, o, 0); c.lookAt(bx, by, 0); c.setViewOffset(W, H, 0, H / 2 - cy, W, H); c.near = max(1, D - 17); c.far = D + 20; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const [mx, my] = gira(-via.x, -via.y); this.mundo.position.set(mx, my, 0); this.mundo.rotation.z = -via.th; this.luz.uCorre.value.set(via.x, via.y, 1);
    const suelo = via.m.piso.en(0), R = this.rRueda; this.rueda.position.y = this.horquilla.position.y = suelo + R; this.rueda.rotation.z = -via.x / R; const a = -1.5, b = suelo + R * 2 + .18; this.palo.position.y = (a + b) / 2; this.palo.scale.y = max(.05, a - b); if (this.llama) this.llama.scale.x = .9 + .15 * random();
    this.anchoVisto = ancho;
  }
}
