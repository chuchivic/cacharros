// Prueba de estilo: ojo, pelo (por capas) y farolillo. Si gusta, pasa al juego.
import * as THREE from '../../vendor/three-0.180.0/three.module.min.js';

const lienzo = document.querySelector('#escena'), frase = document.querySelector('#frase');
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
const CAPAS = 36;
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
  const malla = new THREE.Mesh(g, m); malla.frustumCulled = false; return malla;
}

const bola = new THREE.SphereGeometry(1, 72, 54);
const bulto = (rx, ry, rz, x, y, z, largo) => { const g = bola.clone().scale(rx, ry, rz); const p = peludo(g, largo, 0x2a1250, 0xc98ae8); p.position.set(x, y, z); escena.add(p); return p; };
const cuerpo = bulto(6.2, 4.6, 3, .6, 1.2, -3.4, .5);
const morro = bulto(2.3, 1.45, 1.6, -2.7, -1.7, -.9, .3);
const ceja = bulto(2.1, .75, 1.1, .55, 2.05, -.35, .42);
const zarpa = bulto(1.3, .75, 1, 2.9, -2.45, .3, .25);

// ── El ojo ──
const OX = .45, OY = .45, OZ = .05, R = 1.25;
const ojo = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), new THREE.ShaderMaterial({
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
}));
ojo.position.set(OX, OY, OZ); escena.add(ojo);

// Párpados: dos medios cascarones de pelo que giran
const parpado = arriba => {
  const g = new THREE.SphereGeometry(R * 1.045, 56, 28, 0, Math.PI * 2, arriba ? 0 : Math.PI / 2, Math.PI / 2);
  const p = peludo(g, .17, 0x2a1250, 0xb477dc); p.position.copy(ojo.position); escena.add(p); return p;
};
const sup = parpado(true), inf = parpado(false);

// La raya del ojo cerrado y los agujeros de la nariz: sin esto es una bola de pelo, no una cara
const negro = new THREE.MeshBasicMaterial({ color: 0x06020c, transparent: true });
const curva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.2, .1, 1.05), new THREE.Vector3(0, -.45, 2.05), new THREE.Vector3(1.2, .1, 1.05));
const raja = new THREE.Mesh(new THREE.TubeGeometry(curva, 32, .06, 8), negro); raja.position.copy(ojo.position); escena.add(raja);
for (const [x, giro] of [[-2.7, .5], [-1.85, -.5]]) { const n = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x06020c })); n.scale.set(.3, .17, .12); n.position.set(x, -1.3, 1.0); n.rotation.z = giro; escena.add(n); }

// ── Tesoro: montaña de monedas ──
const N = 1100, monedas = new THREE.InstancedMesh(new THREE.CylinderGeometry(.19, .19, .045, 18),
  new THREE.MeshStandardMaterial({ color: 0xffc247, metalness: .85, roughness: .28, emissive: 0x120900 }), N);
const o = new THREE.Object3D(); let semilla = 7; const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647;
for (let i = 0; i < N; i++) {
  const x = (azar() - .5) * 9, z = azar() * 3.2 - .4, monte = Math.max(0, 1 - Math.abs(x + .3) / 4.5);
  o.position.set(x, -3.9 + azar() * (.35 + monte * 1.15) - z * .18, z);
  o.rotation.set((azar() - .5) * 1.3, azar() * 6, (azar() - .5) * 1.3); o.updateMatrix(); monedas.setMatrixAt(i, o.matrix);
}
escena.add(monedas);
const punto = new THREE.PointLight(0xffa348, 30, 0, 1.8); escena.add(punto, new THREE.AmbientLight(0x202050, .35));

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

// ── El dedo ──
const meta = new THREE.Vector3(-1.6, -1.8, 2.4), rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.4), v2 = new THREE.Vector2();
let movido = 0, susto = 0, antesX = 0, antesY = 0, antesT = 0;
function apunta(e) {
  v2.set(e.clientX / lienzo.clientWidth * 2 - 1, -(e.clientY - 60) / lienzo.clientHeight * 2 + 1);   // algo por encima del dedo, para verlo
  rayo.setFromCamera(v2, camara); rayo.ray.intersectPlane(plano, meta);
  const v = Math.hypot(e.clientX - antesX, e.clientY - antesY) / Math.max(8, e.timeStamp - antesT);
  if (e.type === 'pointermove') { movido += Math.min(.05, v * .02); if (v > 1.8 && e.timeStamp - antesT < 100) susto = 1; }
  antesX = e.clientX; antesY = e.clientY; antesT = e.timeStamp;
}
lienzo.addEventListener('pointerdown', apunta);
lienzo.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'mouse') apunta(e); });

const mide = () => { const w = lienzo.clientWidth, h = lienzo.clientHeight; pintor.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); pintor.setSize(w, h, false);
  camara.aspect = w / h; camara.position.z = Math.max(9, 5.6 / camara.aspect); camara.updateProjectionMatrix(); };
addEventListener('resize', mide); mide();

let abre = 0, antes = 0;
const luz = comun.uLuz.value.copy(meta), mira = ojo.material.uniforms.uMira.value, hacia = new THREE.Vector3();
pintor.setAnimationLoop(ms => {
  const t = ms / 1000, dt = Math.min(.05, t - antes); antes = t; comun.uT.value = t;
  luz.lerp(meta, Math.min(1, dt * 9));
  const titila = 1 + Math.sin(t * 17) * .04 + Math.sin(t * 29.3) * .03;
  comun.uFuerza.value = titila; punto.position.copy(luz); punto.intensity = 30 * titila; halo.position.copy(luz); llama.position.copy(luz); llama.scale.set(.36 * titila, .52 * titila, 1);
  // Duerme; cuando se anda con el farolillo, abre; si el farol se aleja y se está quieto, vuelve a cerrar
  susto = Math.max(0, susto - dt * .6); movido = Math.max(0, movido - dt * .03);
  const quiere = susto > 0 ? 1 : movido > .7 ? .82 : movido > .35 ? .28 : 0;
  abre += (quiere - abre) * Math.min(1, dt * (quiere > abre ? (susto > 0 ? 12 : 2) : 1));
  raja.material.opacity = Math.max(0, 1 - abre * 6); raja.visible = abre < .17;
  sup.rotation.x = -abre * 1.05; inf.rotation.x = abre * .8;
  hacia.copy(luz).sub(ojo.position).normalize(); hacia.z = Math.max(hacia.z, .75); mira.lerp(hacia.normalize(), Math.min(1, dt * 5)).normalize();
  const cerca = Math.max(0, 1 - luz.distanceTo(ojo.position) / 4);
  ojo.material.uniforms.uDilata.value = susto > 0 ? .05 : .2 - cerca * .14;   // con luz cerca, la pupila se afila
  const r = Math.sin(t * 1.25);
  cuerpo.scale.set(1 + r * .012, 1 + r * .025, 1); morro.scale.setScalar(1 + r * .025); ceja.position.y = 2.05 + abre * .28 + r * .03; zarpa.position.y = -2.45 + susto * Math.sin(t * 30) * .06;
  vahos.forEach((s, i) => { const f = (t * .2 + i * .012) % 1, sale = f < .4 ? f / .4 : 0;
    s.position.set(-2.3 + sale * (i % 3 - 1) * .5, -1.5 + sale * .6 + Math.sin(i * 7) * .12, .9 + sale * 1.2); s.scale.setScalar(.25 + sale * 1.1); s.material.opacity = sale ? Math.sin(sale * Math.PI) * .2 : 0; });
  polvo.rotation.y = Math.sin(t * .1) * .15; polvo.position.y = Math.sin(t * .2) * .2;
  frase.textContent = susto > 0 ? '¡Te ha visto!' : abre > .6 ? 'Te está mirando.' : abre > .15 ? 'Se está despertando…' : 'Mueve el farolillo con el dedo. Despacio…';
  pintor.render(escena, camara);
});
