// La cueva en 3D: monstruo de pelo por capas, ojos, monedas y farolillo. Solo dibuja; el juego (juego.js) le dice cómo está.
// Si no hay WebGL, window.Cueva3D no existe y juego.js pinta su versión plana.
import * as THREE from '../../vendor/three-0.180.0/three.module.min.js';

const lienzo = document.querySelector('#cueva'), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pintor = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
pintor.setClearColor(0x030208);
const escena = new THREE.Scene(), camara = new THREE.PerspectiveCamera(46, 1, .1, 60);
camara.position.set(0, .3, 9);

const comun = { uLuz: { value: new THREE.Vector3(0, -1, 3) }, uFuerza: { value: 1 }, uT: { value: 0 } };

// La luz del farolillo, la misma para pelo y ojo
const LUZ = `
uniform vec3 uLuz; uniform float uFuerza, uT;
vec3 farol(vec3 p, vec3 n){
  vec3 d = uLuz - p; float l = length(d);
  float cae = uFuerza / (1.0 + .09 * l * l + .006 * l * l * l * l);
  return vec3(1.0, .62, .28) * max(dot(n, d / l) * .8 + .2, 0.0) * cae * 2.4;
}
float borde(vec3 p, vec3 n){ return pow(1.0 - max(dot(n, normalize(cameraPosition - p)), 0.0), 2.5); }
`;

// ── Pelo: la misma superficie repetida en capas; en cada una solo quedan los pelos que llegan hasta ahí ──
const CAPAS = 28, peludos = [];
function peludo(geo, largo, base, punta) {
  const g = new THREE.InstancedBufferGeometry().copy(geo);
  g.instanceCount = CAPAS;
  g.setAttribute('capa', new THREE.InstancedBufferAttribute(Float32Array.from({ length: CAPAS }, (_, i) => i / (CAPAS - 1)), 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...comun, uLargo: { value: largo }, uBase: { value: new THREE.Color(base) }, uPunta: { value: new THREE.Color(punta) } },
    vertexShader: `
      attribute float capa; uniform float uLargo, uT; varying float vCapa; varying vec3 vP, vN, vO;
      void main(){
        vCapa = capa; vO = position;
        vec3 n = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.0);
        w.xyz += n * capa * uLargo;
        w.y -= capa * capa * uLargo * .75;                                   // el pelo cae
        w.x += sin(uT * 1.3 + w.y * 2.0 + w.x) * capa * capa * uLargo * .18; // y se mece
        vP = w.xyz; vN = n; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: LUZ + `
      uniform vec3 uBase, uPunta; varying float vCapa; varying vec3 vP, vN, vO;
      float azar(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
      void main(){
        vec3 q = vO * 24.0; vec3 celda = floor(q);
        float alto = azar(celda);
        float radio = length(fract(q) - .5);
        if (vCapa > 0.0 && (alto < vCapa || radio > .75 * (1.0 - vCapa / max(alto, .001)) + .12)) discard;
        float mancha = sin(vO.x * 3.1 + sin(vO.y * 2.3) * 2.0) * sin(vO.z * 2.7 + vO.y * 1.9);
        vec3 color = mix(uBase, uPunta, clamp(vCapa * vCapa + mancha * .25, 0.0, 1.0));
        vec3 luz = farol(vP, vN) + vec3(.012, .012, .03);
        float hondo = .25 + .75 * vCapa;
        vec3 sal = color * luz * hondo + vec3(.10, .16, .45) * borde(vP, vN) * vCapa * .5;
        gl_FragColor = vec4(sqrt(sal), 1.0);
      }`,
  });
  const malla = new THREE.Mesh(g, m); malla.frustumCulled = false; peludos.push(g); return malla;
}

const bola = new THREE.SphereGeometry(1, 64, 48);
const bulto = (rx, ry, rz, x, y, z, largo) => { const g = bola.clone().scale(rx, ry, rz); const p = peludo(g, largo, 0x2a1250, 0xc98ae8); p.position.set(x, y, z); escena.add(p); return p; };
const cabeza = bulto(3.5, 3.2, 2.2, 0, 1.1, -2.1, .45);
const morro = bulto(1.55, 1, .9, 0, -.4, -.05, .22);
const orejas = [-1, 1].map(s => { const o = bulto(.75, 1.15, .5, s * 2.15, 3.55, -1.6, .3); o.rotation.z = -s * .6; return o; });
const zarpas = [-1, 1].map(s => bulto(.95, .65, .9, s * 2, -2.2, .2, .22));
const liso = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness });
const marfil = liso(0xf0e2c0, .35), oscuro = liso(0x0a0512, .18);
const pieza = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); escena.add(m); return m; };
const colmillos = [];
for (const s of [-1, 1]) {
  pieza(new THREE.ConeGeometry(.36, 1.7, 20), marfil, s * 1.25, 4.1, -.7).rotation.z = -s * .35;   // cuernos
  const d = pieza(new THREE.ConeGeometry(.14, .55, 16), marfil, s * .62, -1.12, 1.08); d.rotation.x = Math.PI; colmillos.push(d);
}
const nariz = pieza(new THREE.SphereGeometry(1, 32, 24), oscuro, 0, .12, 1.0); nariz.scale.set(.55, .34, .34);
const tubo = (a, b, c, g, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b), new THREE.Vector3(...c)), 28, g, 8), mat);
const boca = tubo([-.95, -.7, 1.02], [0, -1.15, 1.45], [.95, -.7, 1.02], .06, oscuro); escena.add(boca);
const fauces = pieza(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ color: 0x1c0310 }), 0, -.95, .75); fauces.visible = false;

// ── Los ojos ──
const R = .78;
const matOjo = new THREE.ShaderMaterial({
  uniforms: { ...comun, uMira: { value: new THREE.Vector3(0, 0, 1) }, uDilata: { value: .12 } },
  vertexShader: `varying vec3 vP, vN, vD; void main(){ vD = normalize(position); vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: LUZ + `
    uniform vec3 uMira; uniform float uDilata; varying vec3 vP, vN, vD;
    void main(){
      vec3 m = normalize(uMira), lado = normalize(cross(vec3(0,1,0), m)), alto = cross(m, lado);
      vec2 p = vec2(dot(vD, lado), dot(vD, alto)); float delante = step(0.0, dot(vD, m));
      float r = length(p), a = atan(p.y, p.x);
      float fibra = .5 + .5 * sin(a * 47.0 + sin(a * 13.0) * 3.0 + r * 18.0);
      vec3 iris = mix(vec3(1.0, .86, .12), vec3(.85, .26, .01), smoothstep(.12, .7, r)) * (.72 + .38 * fibra);
      iris = mix(iris, vec3(.12, .03, 0), smoothstep(.62, .74, r));
      vec3 color = mix(iris, vec3(.34, .24, .10), smoothstep(.74, .8, r) + (1.0 - delante));
      float raja = length(vec2(p.x / uDilata, p.y / .58));
      color = mix(vec3(0), color, smoothstep(.86, 1.06, raja) + (1.0 - delante));
      vec3 luz = farol(vP, vN);
      vec3 sal = color * (luz * .8 + .04) + iris * delante * (1.0 - smoothstep(.55, .76, r)) * smoothstep(.86, 1.06, raja) * .32;  // brilla solo
      vec3 h = normalize(normalize(uLuz - vP) + normalize(cameraPosition - vP));
      sal += vec3(1.0, .9, .75) * pow(max(dot(vN, h), 0.0), 120.0) * 1.4;
      sal += vec3(.8, .9, 1.0) * pow(max(dot(vN, normalize(vec3(-.35, .5, 1))), 0.0), 500.0);
      gl_FragColor = vec4(sqrt(sal), 1.0);
    }`,
});
const negro = new THREE.MeshBasicMaterial({ color: 0x0c0418 });
const ojos = [-1, 1].map(s => {
  const ojo = pieza(new THREE.SphereGeometry(R, 48, 36), matOjo, s * 1.18, 1.45, -.12);
  const parpado = arriba => { const g = new THREE.SphereGeometry(R * 1.045, 48, 24, 0, Math.PI * 2, arriba ? 0 : Math.PI / 2, Math.PI / 2);
    const p = peludo(g, .13, 0x2a1250, 0xb477dc); p.position.copy(ojo.position); escena.add(p); return p; };
  const raja = tubo([-.72, .08, .72], [0, -.3, 1.3], [.72, .08, .72], .05, negro); raja.position.copy(ojo.position); escena.add(raja);
  return { ojo, sup: parpado(true), inf: parpado(false), raja, abre: 0 };
});

// ── Monedas: la montaña del fondo de la cueva ──
const N = 800, monedas = new THREE.InstancedMesh(new THREE.CylinderGeometry(.19, .19, .045, 14),
  new THREE.MeshStandardMaterial({ color: 0xffc247, metalness: .85, roughness: .28, emissive: 0x120900 }), N);
const o = new THREE.Object3D(); let semilla = 7; const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
for (let i = 0; i < N; i++) {
  const x = (azar() - .5) * 7, z = azar() * 3 - .4, monte = Math.max(0, 1 - Math.abs(x) / 3.5);
  o.position.set(x, -4.9 + azar() * (.45 + monte * 1.2) - z * .18, z);
  o.rotation.set((azar() - .5) * 1.3, azar() * 6, (azar() - .5) * 1.3); o.updateMatrix(); monedas.setMatrixAt(i, o.matrix);
}
escena.add(monedas);
const punto = new THREE.PointLight(0xffa348, 30, 0, 1.8), relleno = new THREE.DirectionalLight(0x8090ff, .5); relleno.position.set(-2, 3, 4);
escena.add(punto, relleno, new THREE.AmbientLight(0x202050, .5));

// ── El farolillo: llama y halo ──
const brillo = (color) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };
const sprite = (tex, s, op) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, opacity: op, transparent: true })); m.scale.set(s, s, 1); escena.add(m); return m; };
const halo = sprite(brillo('rgba(255,150,50,.55)'), 2.2, .7), llama = sprite(brillo('rgba(255,245,210,1)'), .42, 1);

// Vaho de la nariz y motas de polvo
const humo = brillo('rgba(170,180,220,.5)');
const vahos = Array.from({ length: 10 }, () => sprite(humo, .5, 0));
const polvo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 240 }, () => [(azar() - .5) * 9, (azar() - .5) * 9, azar() * 4]).flat(), 3)),
  new THREE.PointsMaterial({ color: 0xffb866, size: .03, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
escena.add(polvo);

// ── Lo que manda el juego ──
const rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.2), v2 = new THREE.Vector2();
const meta = new THREE.Vector3(0, -2, 2.2), luz = comun.uLuz.value.copy(meta), mira = matOjo.uniforms.uMira.value, hacia = new THREE.Vector3();
let calidad = 1.25, lentos = 0, cuadros = 0;
const mide = () => { const w = lienzo.clientWidth, h = lienzo.clientHeight; pintor.setPixelRatio(Math.min(calidad, devicePixelRatio || 1)); pintor.setSize(w, h, false);
  camara.aspect = w / h; camara.position.set(0, -.9, Math.max(9, 5.6 / camara.aspect)); camara.updateProjectionMatrix(); };
addEventListener('resize', mide); mide();

// Si el móvil no puede, menos resolución y menos capas de pelo
function ajusta(dt) {
  if (dt > .028) lentos++;
  if (++cuadros < 90) return;
  if (lentos > 45 && calidad > .8) { calidad = .8; const n = 16; peludos.forEach(g => { g.instanceCount = n; g.getAttribute('capa').array.forEach((_, i, a) => a[i] = i / (n - 1)); g.getAttribute('capa').needsUpdate = true; }); mide(); }
  cuadros = lentos = 0;
}

let antes = 0, susto = 0;
window.Cueva3D = {
  // dedo: dónde va el farolillo, en píxeles. aviso: 0 duerme, 1 ronca, 2 se rasca, 3 un ojo. despierto: susto.
  pinta(ms, { dedo, aviso, despierto }) {
    const t = ms / 1000, dt = Math.min(.05, t - antes || 0); antes = t; comun.uT.value = t; ajusta(dt);
    v2.set(dedo.x / lienzo.clientWidth * 2 - 1, -dedo.y / lienzo.clientHeight * 2 + 1); rayo.setFromCamera(v2, camara); rayo.ray.intersectPlane(plano, meta);
    luz.lerp(meta, Math.min(1, dt * 9));
    susto = despierto ? Math.min(1, susto + dt * 4) : 0;
    const titila = 1 + Math.sin(t * 17) * .04 + Math.sin(t * 29.3) * .03;
    comun.uFuerza.value = titila * (1.15 + susto * .8); punto.position.copy(luz); punto.intensity = 30 * titila; halo.position.copy(luz); llama.position.copy(luz); llama.scale.set(.36 * titila, .52 * titila, 1);
    ojos.forEach((e, i) => {
      const quiere = despierto ? 1 : aviso >= 3 && i === 1 ? .5 : 0;
      e.abre += (quiere - e.abre) * Math.min(1, dt * (despierto ? 16 : 3));
      e.sup.rotation.x = -e.abre * 1.05; e.inf.rotation.x = e.abre * .8; e.raja.visible = e.abre < .15;
    });
    hacia.copy(luz).sub(ojos[1].ojo.position).normalize(); hacia.z = Math.max(hacia.z, .8); mira.lerp(hacia.normalize(), Math.min(1, dt * 5)).normalize();
    matOjo.uniforms.uDilata.value = despierto ? .06 : .14;
    const r = calma ? 0 : Math.sin(t * (aviso ? 3 : 1.25));
    cabeza.scale.set(1 + r * .012, 1 + r * .022, 1); morro.scale.setScalar(1 + r * .03); nariz.position.y = .12 + r * .04 + (aviso === 1 ? Math.sin(t * 30) * .03 : 0);
    orejas.forEach((o, i) => o.rotation.z = (i ? -1 : 1) * .6 + (aviso ? Math.sin(t * 9 + i) * .1 : 0));
    zarpas[1].position.set(aviso === 2 ? 2.5 : 2, aviso === 2 ? .2 + Math.sin(t * 22) * .25 : -2.2, aviso === 2 ? .8 : .2);
    fauces.visible = despierto; colmillos.forEach(d => d.position.z = despierto ? 1.5 : 1.08); boca.visible = !despierto; fauces.scale.set(1.1 * susto, .8 * susto, .65 * susto);
    camara.position.x = despierto && !calma ? (Math.random() - .5) * .14 : 0;
    vahos.forEach((s, i) => { const f = (t * (despierto ? .9 : .2) + i * .012) % 1, sale = f < .4 ? f / .4 : 0;
      s.position.set((i % 2 ? .25 : -.25) * (1 + sale * 4), .05 - sale * .35, 1.35 + sale); s.scale.setScalar(.2 + sale * .9); s.material.opacity = sale ? Math.sin(sale * Math.PI) * .2 : 0; });
    polvo.rotation.y = Math.sin(t * .1) * .15; polvo.position.y = Math.sin(t * .2) * .2;
    pintor.render(escena, camara);
  },
};
document.body.classList.add('en3d');
