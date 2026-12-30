// La piedrecita en la que vas sentado, a tu escala: un metro y pico de roca porosa de cometa. Al entrar en el aire se pone al rojo por
// delante, suelta chispas hacia atrás y deja la estela; se va gastando hasta no quedar nada. Las chispas no guardan estado: cada una
// sabe dónde está por la hora y su número, así que cuestan lo que un dibujo.
import * as THREE from 'three';
import { material, brilla } from './mundo.js';
import { D } from './viaje.js';

const DIR = new THREE.Vector3(...D); // hacia donde se va
export const CENTRO = new THREE.Vector3(0, 0.1, 0.05); // arriba, a unos 40 cm del suelo, queda llana: ahí te sientas

function ruido(x, y, z) { // ruido de valor, suficiente para abollar la piedra
  const h = (i, j, k) => { let v = Math.imul(i + 11, 374761393) ^ Math.imul(j + 3, 668265263) ^ Math.imul(k + 57, 1274126177); v = Math.imul(v ^ (v >>> 13), 1103515245); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, e = z - k, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), c = e * e * (3 - 2 * e), l = (u, v, t) => u + (v - u) * t;
  return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c);
}

function piedra() {
  const g = new THREE.SphereGeometry(1, 56, 36), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const n = 0.55 * ruido(v.x * 2 + 5, v.y * 2, v.z * 2) + 0.3 * ruido(v.x * 5, v.y * 5 + 2, v.z * 5) + 0.15 * ruido(v.x * 11, v.y * 11, v.z * 11 + 4);
    v.multiplyScalar(0.74 + 0.5 * n); v.set(v.x * 1.0, v.y * 0.8, v.z * 1.1); if (v.y > 0.3) v.y = 0.3 + (v.y - 0.3) * 0.3; // arriba, casi plana: ahí se sienta uno
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

export class Mota {
  constructor() {
    this.grupo = new THREE.Group(); this.grupo.name = 'mota'; const uD = { value: DIR };
    // la roca: oscura, con motas claras; el fuego entra por delante y por las grietas
    this.roca = new THREE.Mesh(piedra(), material({ propios: { uD },
      vert: 'varying vec3 vN, vW, vL; void main(){ vL = position; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * (viewMatrix * q); }',
      frag: /* glsl */`uniform vec3 uD; varying vec3 vN, vW, vL;
      void main(){
        vec3 n = normalize(vN); float a = texture2D(tRuido, vL.xz * 0.9 + vL.y * 0.4).r, b = texture2D(tRuido, vL.zy * 0.9 + vL.x * 0.3).g, c2 = texture2D(tRuido, vL.xy * 1.3).b, grano = smoothstep(0.8, 0.86, texture2D(tRuido, vL.xz * 5.0 + vL.y * 3.0).a);
        vec3 base = mix(vec3(0.07, 0.062, 0.058), vec3(0.19, 0.16, 0.13), a) + vec3(0.35, 0.36, 0.38) * grano * 0.6;
        float frente = smoothstep(-0.45, 0.85, dot(n, uD)), grieta = (1.0 - smoothstep(0.0, 0.05, abs(b - 0.5))) * smoothstep(0.45, 0.6, c2), cal = uCalor * mix(frente, 1.0, 0.35 + 0.65 * (1.0 - uMasa));
        float costra = smoothstep(0.35, 0.65, a); // a manchas: donde queda costra, la roca sigue oscura y sólo asoma el fuego por las grietas
        vec3 c = base * luz(n, vW) * (1.0 - 0.5 * cal) + fuego(0.15 + uBlanco * 0.8 * frente) * cal * (0.55 * frente + grieta * (0.9 + frente) + (0.12 + 0.35 * (1.0 - uMasa)) * (1.0 - 0.75 * costra)) * 1.5;
        gl_FragColor = vec4(revela(c), 1.0);
      }` }));
    this.roca.position.copy(CENTRO); this.roca.name = 'roca';
    // el plasma de delante: un resplandor que siempre da la cara, con el núcleo blanco donde el aire choca
    this.plasma = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), brilla({ side: THREE.DoubleSide,
      vert: 'varying vec2 vU; void main(){ vU = uv - 0.5; vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float k = length((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vec3 f = normalize(cameraPosition - c), x = normalize(cross(vec3(0.0, 1.0, 0.0), f)), y = cross(f, x); gl_Position = projectionMatrix * (viewMatrix * vec4(c + (x * vU.x + y * vU.y) * k, 1.0)); }',
      frag: /* glsl */`varying vec2 vU; void main(){ float r = length(vU) * 2.0, f = texture2D(tRuido, vU * 1.3 + vec2(uT * 0.7, -uT * 1.1)).r;
        vec3 c = fuego(0.7 + 0.3 * uBlanco) * exp(-r * 9.0) * 1.4 + fuego(0.45 + 0.4 * uBlanco) * exp(-r * 3.5) * (0.25 + 0.3 * f);
        gl_FragColor = vec4(c * uCalor * (1.0 - smoothstep(0.7, 1.0, r)), 1.0); }` }));
    this.plasma.renderOrder = 5;
    // la estela: un cono hacia atrás de cientos de metros, que tiembla
    const largo = 900, cono = new THREE.CylinderGeometry(0.5, 14, largo, 28, 40, true); cono.translate(0, -largo / 2, 0); cono.rotateX(-Math.PI / 2); // a lo largo de +Z
    this.estela = new THREE.Mesh(cono, brilla({ side: THREE.DoubleSide,
      vert: 'varying vec3 vN, vW; varying float vZ; void main(){ vZ = position.z; vec4 q = modelMatrix * vec4(position, 1.0); vW = q.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * (viewMatrix * q); }',
      frag: /* glsl */`varying vec3 vN, vW; varying float vZ; void main(){ vec3 v = normalize(vW - cameraPosition); float centro = pow(abs(dot(normalize(vN), v)), 1.6), z = vZ / ${largo}.0;
        float f = texture2D(tRuido, vec2(z * 6.0 - uT * 2.3, atan(vN.x, vN.y) * 0.3)).r, cerca = exp(-z * 7.0), lejos = exp(-z * 1.6);
        vec3 c = fuego(0.45 + 0.5 * uBlanco) * cerca * 0.9 + vec3(0.25, 0.95, 0.5) * 0.22 * lejos * uBlanco; gl_FragColor = vec4(c * uCalor * pow(centro, 1.5) * (0.5 + 0.9 * f) * smoothstep(0.0, 0.01, z), 1.0); }` }));
    this.estela.renderOrder = 4; this.estela.frustumCulled = false;
    // chispas: 600 trocitos que saltan por delante y se van atrás
    const N = 600, s = new Float32Array(N * 4); for (let i = 0; i < N; i++) s.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); gc.setAttribute('aS', new THREE.Float32BufferAttribute(s, 4));
    this.chispas = new THREE.Points(gc, brilla({ propios: { uD, uC: { value: new THREE.Vector3() } },
      vert: /* glsl */`uniform vec3 uD, uC; attribute vec4 aS; varying vec3 vC;
      void main(){
        float per = 0.7 + 0.9 * aS.w, e = fract(uT / per + aS.x), vivo = step(aS.y, uCalor * (0.35 + 0.65 * uBlanco)) * (1.0 - e) * (1.0 - e);
        vec3 r = normalize(vec3(aS.z - 0.5, aS.w - 0.5, aS.x - 0.5) * 2.0 + uD * 1.2), sale = uC + r * (0.35 + 0.65 * uMasa) * vec3(1.0, 0.6, 1.1);
        vec3 p = sale + (-uD * (5.0 + 16.0 * aS.y) + (r - uD * dot(r, uD)) * 2.5) * e * per + vec3(0.0, 0.0, 0.0);
        vec4 m = viewMatrix * vec4(p, 1.0); vC = fuego(0.35 + 0.6 * uBlanco * (1.0 - e)) * vivo * 1.6; gl_PointSize = vivo > 0.0 ? clamp(26.0 * (0.4 + aS.z) / -m.z, 1.0, 22.0) : 0.0; gl_Position = projectionMatrix * m;
      }`,
      frag: 'varying vec3 vC; void main(){ vec2 p = gl_PointCoord - 0.5; gl_FragColor = vec4(vC * smoothstep(0.5, 0.0, length(p)), 1.0); }' }));
    this.chispas.frustumCulled = false; this.chispas.renderOrder = 6; this.chispas.material.uniforms.uC.value.copy(CENTRO);
    // el aire que se enciende al pasar: rayas finas que vienen de delante, más con calor
    const M = 90, ga = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); ga.index = q.index; ga.setAttribute('position', q.attributes.position); ga.setAttribute('uv', q.attributes.uv); const a = new Float32Array(M * 4); for (let i = 0; i < M; i++) a.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); ga.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); ga.instanceCount = M;
    this.uAire = { value: 0 }; this.uLejos = { value: 0 };
    this.aire = new THREE.Mesh(ga, brilla({ propios: { uD, uAire: this.uAire, uLejos: this.uLejos },
      vert: /* glsl */`uniform vec3 uD; uniform float uAire, uLejos; attribute vec4 aS; varying vec2 vU; varying float vA;
      void main(){
        vec3 x = normalize(cross(uD, vec3(0.0, 1.0, 0.0))), y = cross(x, uD); float ang = aS.x * 6.28318, rad = 1.6 + 9.0 * aS.y * aS.y, z = 46.0 - mod(uLejos * (0.8 + 0.4 * aS.z) + aS.w * 60.0, 60.0);
        vec3 c = (x * cos(ang) + y * sin(ang)) * rad + uD * z, cam = cameraPosition, w = normalize(cross(uD, c - cam)); float l = 1.5 + 3.0 * aS.z;
        vec3 p = c + uD * (position.y * l) + w * position.x * 0.03 * (1.0 + rad * 0.15); vU = uv; vA = uAire * smoothstep(46.0, 30.0, z) * smoothstep(-14.0, 0.0, z) * (0.4 + 0.6 * aS.z) / (1.0 + rad * 0.15);
        gl_Position = projectionMatrix * (viewMatrix * vec4(p, 1.0));
      }`,
      frag: 'varying vec2 vU; varying float vA; void main(){ float k = smoothstep(0.5, 0.0, abs(vU.x - 0.5)) * vU.y; gl_FragColor = vec4(fuego(0.4 + 0.5 * uBlanco) * vA * k * 0.8, 1.0); }' }));
    this.aire.frustumCulled = false; this.aire.renderOrder = 6;
    this.grupo.add(this.roca, this.plasma, this.estela, this.chispas, this.aire); this.lejos = 0;
  }
  /** v: el viaje; dt: s del reloj del viaje. */
  actualiza(dt, v, calma) {
    const m = v.masa, k = m > 0 ? 0.12 + 0.88 * Math.sqrt(m) : 0; this.roca.visible = k > 0.001; this.roca.scale.setScalar(Math.max(k, 0.001));
    const c = v.calor; this.plasma.visible = this.estela.visible = this.chispas.visible = c > 0.01; this.aire.visible = c > 0.01;
    this.plasma.position.copy(CENTRO).addScaledVector(DIR, 0.55 + 0.5 * k); this.plasma.scale.setScalar(1.2 + 2.4 * k);
    this.estela.position.copy(CENTRO); this.estela.lookAt(this.estela.position.clone().sub(DIR)); // +Z, hacia atrás
    this.chispas.material.uniforms.uC.value.copy(CENTRO).addScaledVector(DIR, 0.3 * k);
    this.lejos += dt * 70; this.uLejos.value = this.lejos; this.uAire.value = c * (calma ? 0.45 : 1);
  }
}
export { DIR };
