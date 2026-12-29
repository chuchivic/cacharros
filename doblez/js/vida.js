// Lo que se mueve por la ciudad. Coches, tranvías y paseantes avanzan solos en la tarjeta gráfica: el procesador no los toca.
// Cada copia lleva aA = (carril x, salida, velocidad con signo, color) y se dobla con el suelo que pisa.
import * as THREE from 'three';
import { FIN, W, U, C, dobla } from './pliegue.js';
import { Obra, material } from './ciudad.js';
const az = Math.random, PRE = /* glsl */`{ float s=mod(aA.y+aA.z*uTiempo,${FIN}.), d=sign(aA.z), k=smoothstep(0.,7.,s)*smoothstep(${FIN}.,${FIN - 7}.,s); pP=vec3(aA.x+pP.x*d*k, pP.y*k+aB.x*abs(sin(uTiempo*aB.y+aA.y*9.))+aB.z, -s+pP.z*d*k); nP=vec3(nP.x*d,nP.y,nP.z*d); }`;
const CAB = 'attribute vec4 aA; attribute vec3 aB;';
const PINTA = /* glsl */`int k=int(vF.z+.5); if(k==4) brillo=vec3(1.,.86,.55)*mix(.3,2.4,osc); else if(k==5) brillo=vec3(1.,.12,.06)*mix(.2,1.6,osc); else if(k==6){ diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.55,.3),osc*.4); brillo=vec3(1.,.62,.28)*osc*.38; }`;

function copias(geo, lista) {
  const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.instanceCount = lista.length;
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(lista.flatMap(l => [l.x, l.s, l.v, 0])), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(lista.flatMap(l => [l.bote || 0, l.ritmo || 0, l.y || 0])), 3));
  const m = new THREE.Mesh(g, material({ pre: PRE, cab: CAB, color: PINTA })); m.frustumCulled = false; m.receiveShadow = true; return m;
}
// El morro mira a -z, que es hacia donde se avanza
function coche(c, tipo) { const o = new Obra(), l = tipo == 'furgo' ? 2.7 : 2.1, h = tipo == 'furgo' ? 2.1 : 1.05; o.caja(-.95, .95, .35, h, -l, l, c); if (tipo != 'furgo') { o.caja(-.8, .8, h, 1.75, -1.4, .7, '#27323c', { t: 6, tapa: c }); } else o.caja(-.85, .85, 1.3, 1.95, l - .5, l + .05, '#27323c');
  for (const x of [-.98, .7]) for (const s of [-l + .5, l - 1.1]) o.caja(x, x + .28, 0, .7, s, s + .7, '#1c1c20'); for (const x of [-.75, .35]) { o.caja(x, x + .4, .6, .85, l, l + .06, '#fff', { t: 4 }); o.caja(x, x + .4, .6, .85, -l - .06, -l, '#c33', { t: 5 }); } return o.geo(); }
function tranvia() { const o = new Obra(); for (let v = 0; v < 3; v++) { const a = -13 + v * 9; for (let i = 0; i < 6; i++) { const s = a + i * 1.4, e = s + 1.4; o.caja(-1.35, 1.35, .3, 1.35, s, e, '#e3b32a'); o.caja(-1.3, 1.3, 1.35, 2.6, s, e, '#2b3740', { t: 6 }); o.caja(-1.35, 1.35, 2.6, 3.0, s, e, '#f6ead0'); o.caja(-1.37, 1.37, .75, .95, s, e, '#b8382c'); } o.caja(-.4, .4, 3, 3.3, a + 3, a + 5, '#8b8478'); if (v) o.caja(-1, 1, .5, 2.7, a - .6, a, '#3a3a40'); }
  o.caja(-.9, -.5, .6, .9, 13.4, 13.5, '#fff', { t: 4 }); o.caja(.5, .9, .6, .9, 13.4, 13.5, '#fff', { t: 4 }); return o.geo(); }
function persona(ropa, pelo) { const o = new Obra(); o.cil(0, 0, .75, 0, .2, .22, '#3a3f55', 5); o.cil(0, .65, 1.5, 0, .36, .24, ropa, 6); o.bola(0, 1.8, 0, .28, '#e9b58f', 0, 1); o.bola(0, 1.9, -.06, .29, pelo, 0, 1); return o.geo(); }

export function trafico() {
  const g = new THREE.Group(), carril = [[-38.2, -1], [-33.8, 1], [33.8, -1], [38.2, 1], [-5.3, -1], [5.3, 1]];
  // en España se va por la derecha: hacia el fondo, por x positiva de cada calle
  const col = ['#d23c2e', '#f3ede0', '#2c6ea8', '#e8b83a', '#3b444c', '#6fa7a0', '#f3ede0', '#8d3b57'], por = col.map(() => []), furgo = [], bus = [];
  for (const [x, d] of carril) { const n = 15, v = d * (Math.abs(x) < 10 ? 13 : 9.5); for (let i = 0; i < n; i++) { const l = { x, v, s: (i + az() * .55) * FIN / n }; i % 7 == 3 ? furgo.push(l) : por[az() * col.length | 0].push(l); } }
  por.forEach((l, i) => l.length && g.add(copias(coche(col[i]), l))); g.add(copias(coche('#f1e7d2', 'furgo'), furgo));
  g.add(g.tranvias = copias(tranvia(), [0, 1, 2].flatMap(i => [{ x: 1.7, v: 8, s: i * 167 + 40, y: .05 }, { x: -1.7, v: -8, s: i * 167 + 90, y: .05 }])));
  const aceras = [-65.2, -41.8, -30.2, -9, 9, 30.2, 41.8, 65.2, -71.5, 71.5], ropas = ['#d9402e', '#2b5c9e', '#f0e6d2', '#e6a424', '#3f7a5c', '#8b4a78'], pelos = ['#3b2a22', '#6d4427', '#221c1c', '#c89a4c', '#8d8a88', '#4a2a1c'];
  ropas.forEach((r, i) => { const l = []; for (let j = 0; j < 85; j++) l.push({ x: aceras[az() * aceras.length | 0] + (az() - .5) * 1.1, s: az() * FIN, v: (az() < .5 ? -1 : 1) * (1.3 + az() * .9), bote: .13, ritmo: 7 + az() * 2, y: .3 }); g.add(copias(persona(r, pelos[i]), l)); }); return g;
}

// Palomas: dan vueltas sobre los tejados y, si la ciudad se mueve, salen todas a la vez
export class Pajaros {
  constructor(n = 90) { this.n = n; this.l = []; const g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 12 * 1.5); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#fff8ec', side: THREE.DoubleSide })); this.m.frustumCulled = false;
    for (let i = 0; i < n; i++) { const b = i % 3; this.l.push({ s: [70, 235, 380][b] + (az() - .5) * 30, x: [-30, 25, -10][b] + (az() - .5) * 20, r: 10 + az() * 14, f: az() * 7, v: .5 + az() * .4, h: 26 + az() * 14, e: 0, a: az() * 9, p: new THREE.Vector3(), ya: false }); } }
  asusta(k) { for (const b of this.l) b.e = Math.min(1, b.e + k * (.5 + az())); }
  mueve(dt, t, ojo) { const A = this._a ||= new THREE.Vector3(), B = this._b ||= new THREE.Vector3(), D = this._d ||= new THREE.Vector3(); this.l.forEach((b, i) => { b.e = Math.max(0, b.e - dt * .22); b.f += dt * b.v * (1 + b.e * 1.6); const r = b.r * (1 + b.e * 1.7), s = b.s + Math.sin(b.f) * r, q = dobla(s, b.h + b.e * 12 + Math.sin(t * .8 + b.a) * 3); A.set(b.x + Math.cos(b.f) * r, q.v, -q.u);
    if (!b.ya) { b.p.copy(A); b.ya = true; } D.copy(A).sub(b.p); b.p.addScaledVector(D, 1 - Math.exp(-dt * 3)); const l = D.length() || 1; D.divideScalar(l); B.crossVectors(D, { x: 0, y: 1, z: 0 }).normalize(); const z = Math.min(1, Math.max(0, (b.p.distanceTo(ojo) - 40) / 50)) * .72, w = Math.sin(t * (9 + b.e * 8) + b.a) * .8 * z, k = i * 18, P = this.p, c = b.p; D.multiplyScalar(z); B.multiplyScalar(z);
    for (const [j, e] of [[0, -1], [9, 1]]) { P[k + j] = c.x + D.x * .9; P[k + j + 1] = c.y + D.y * .9; P[k + j + 2] = c.z + D.z * .9; P[k + j + 3] = c.x - D.x * .5; P[k + j + 4] = c.y - D.y * .5; P[k + j + 5] = c.z - D.z * .5; P[k + j + 6] = c.x + B.x * e * 1.7 - D.x * .3; P[k + j + 7] = c.y + w * 1.2; P[k + j + 8] = c.z + B.z * e * 1.7 - D.z * .3; } }); this.m.geometry.attributes.position.needsUpdate = true; this.m.material.color.setRGB(1, .96, .9).multiplyScalar(1 - U.uNoche.value * .7); }
}

// El cielo: una bola con degradado, sol y un mar de nubes debajo, que la ciudad es una hoja en el aire
export function cielo(sol) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 24), new THREE.ShaderMaterial({ uniforms: { ...U, uSol: { value: sol } }, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }',
    fragmentShader: `uniform float uTiempo,uNoche; uniform vec3 uSol; varying vec3 vD; float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(3.1,1.7);a*=.5;}return s;}
void main(){ vec3 d=normalize(vD); float y=d.y, sl=max(dot(d,uSol),0.); vec3 c=mix(vec3(1.,.62,.32),vec3(.98,.46,.36),smoothstep(0.,.12,y)); c=mix(c,vec3(.45,.46,.68),smoothstep(.08,.34,y)); c=mix(c,vec3(.10,.26,.52),smoothstep(.28,.8,y));
 vec3 noche=mix(vec3(.16,.14,.30),vec3(.03,.05,.14),smoothstep(0.,.5,y)); float est=step(.9975,h(floor(d.xz/(abs(y)+.25)*170.)))*smoothstep(.05,.3,y);
 c+=vec3(1.,.62,.3)*(pow(sl,6.)*.35+pow(sl,60.)*.5)+vec3(1.,.9,.7)*smoothstep(.9988,.9993,sl)*3.;
 if(y>0.){ float k=fb(d.xz/(y+.12)*1.1+vec2(uTiempo*.006,0)), g=smoothstep(.50,.78,k)*smoothstep(.0,.12,y); c=mix(c,mix(vec3(.80,.50,.50),vec3(1.,.86,.72),smoothstep(.55,.8,k)),g*.75); noche=mix(noche,vec3(.12,.12,.22),g*.7); }
 else { vec2 p=d.xz/(-y+.05); float a=fb(p*1.6+uTiempo*.01), b=fb(p*1.6+uSol.xz*.22+uTiempo*.01), l=clamp((a-b)*3.+.55,0.,1.); vec3 nb=mix(vec3(.36,.28,.46),vec3(1.,.66,.46),l*smoothstep(.25,.7,a)); c=mix(c,nb,smoothstep(0.,-.16,y)); noche=mix(noche,mix(vec3(.05,.06,.14),vec3(.17,.18,.32),l),smoothstep(0.,-.1,y)); }
 c=mix(c,noche+est,uNoche); gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }` })); m.frustumCulled = false; m.renderOrder = -1; return m;
}

// La lluvia del final
export function lluvia() { const n = 1400, p = new Float32Array(n * 6), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const x = (az() - .5) * 90, y = az() * 60, z = (az() - .5) * 90; p.set([x, y, z, x, y, z + 1000], i * 6); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'uniform float uTiempo; void main(){ vec3 p=position; float f=step(500.,p.z); p.z-=f*1000.; p.y=mod(p.y-uTiempo*42.+p.x*3.,60.)-30.+f*1.5; p.xz=mod(p.xz-cameraPosition.xz+45.,90.)-45.; gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.); }', fragmentShader: 'uniform float uLluvia; void main(){ gl_FragColor=vec4(.8,.88,1.,.32*uLluvia); }' })); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; return m; }

// Fuegos artificiales: cada uno es un puñado de puntos que se mueven solos
export class Fuegos {
  constructor(k = 6, n = 130) { this.l = []; this.g = new THREE.Group(); this.i = 0; for (let j = 0; j < k; j++) { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.set(az() - .5, az() - .5, az() - .5).normalize().multiplyScalar(.75 + az() * .35).toArray(p, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Vector3() }, uK: { value: new THREE.Color() }, uT: { value: 9 }, uAlto: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform vec3 uC; uniform float uT,uAlto; varying float vA; void main(){ vec3 p=uC+position*34.*(1.-exp(-uT*2.4)); p.y-=uT*uT*4.5; vec4 q=viewMatrix*vec4(p,1.); vA=max(0.,1.-uT/2.1)*(.7+.3*sin(uT*40.+position.x*50.)); gl_Position=projectionMatrix*q; gl_PointSize=min(uAlto*2.1/-q.z,60.); }', fragmentShader: 'uniform vec3 uK; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4((uK*pow(max(1.-d,0.),1.5)+vec3(1.)*pow(max(1.-d,0.),6.))*vA*1.6,1.); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; this.g.add(m); this.l.push(m); } }
  tira(p) { const m = this.l[this.i++ % this.l.length], u = m.material.uniforms; u.uC.value.copy(p); u.uK.value.set(['#ff4b3a', '#ffc23a', '#4fd0ff', '#ff6fb0', '#8dff7a'][az() * 5 | 0]); u.uT.value = 0; m.visible = true; }
  mueve(dt) { for (const m of this.l) if (m.visible && (m.material.uniforms.uT.value += dt) > 2.1) m.visible = false; }
}

// La pelota: rueda por la avenida cuando la ciudad se inclina
export function pelota(R) { const g = new THREE.SphereGeometry(R, 28, 18).toNonIndexed(), c = [], P = g.attributes.position, col = ['#e0342a', '#fff6e2', '#2f6fb5', '#fff6e2', '#f0b429', '#fff6e2'].map(c => new THREE.Color(c)); for (let i = 0; i < P.count; i += 3) { const x = P.getX(i) + P.getX(i + 1) + P.getX(i + 2), y = P.getY(i) + P.getY(i + 1) + P.getY(i + 2), z = P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2), k = Math.abs(y) > R * 2.9 ? col[1] : col[Math.floor((Math.atan2(z, x) / Math.PI + 1) * 3) % 6]; for (let j = 0; j < 3; j++) c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); }

// Polvo del golpe
export class Polvo {
  constructor() { const n = this.n = 70; this.p = new Float32Array(n * 3); this.v = Array.from({ length: n }, () => new THREE.Vector3()); this.t = 9; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uR: { value: 1 }, uAlto: { value: 800 } }, transparent: true, depthWrite: false, vertexShader: 'uniform float uR,uAlto; void main(){ vec4 p=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=uAlto*uR/-p.z; }', fragmentShader: 'uniform float uA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.97,.86,.70,uA*smoothstep(1.,.2,d)); }' })); this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.visible = false; }
  salta(c, k = 1) { this.t = 0; this.m.visible = true; for (let i = 0; i < this.n; i++) { this.p.set([c.x + (az() - .5) * 5, c.y + (az() - .5) * 2, c.z + (az() - .5) * 5], i * 3); this.v[i].set(az() - .5, (az() - .5) * .6, az() - .5).normalize().multiplyScalar((5 + az() * 11) * k); } }
  mueve(dt) { if (this.t > 1.6) { this.m.visible = false; return; } this.t += dt; const u = this.m.material.uniforms, f = Math.exp(-dt * 3); u.uA.value = .5 * Math.max(0, 1 - this.t / 1.6); u.uR.value = 1.6 + this.t * 2.4; this.v.forEach((v, i) => { v.multiplyScalar(f); this.p[i * 3] += v.x * dt; this.p[i * 3 + 1] += v.y * dt; this.p[i * 3 + 2] += v.z * dt; }); this.m.geometry.attributes.position.needsUpdate = true; }
}
