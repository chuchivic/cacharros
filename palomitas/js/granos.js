// Cómo se ven los granos: maíz sin abrir y cuatro formas de palomita, repetidas por instancias. Las bolas de fisica.js solo dicen dónde.
import * as T from 'three';
import { MAX } from './fisica.js';
const { sin, cos, PI, min, max, sqrt, exp, hypot } = Math, FORMAS = 4;
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Una esfera con los vértices compartidos, para que el relieve salga liso
function esfera(d) { const g = new T.IcosahedronGeometry(1, d), p = g.attributes.position, m = new Map, v = [], ix = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(a => Math.round(a * 1e4)).join(); if (!m.has(k)) { m.set(k, v.length / 3); v.push(p.getX(i), p.getY(i), p.getZ(i)); } ix.push(m.get(k)); } return { v, ix }; }

// Una palomita son varios bultos que salen de un centro. Cada punto se queda con el bulto que llega más lejos; donde dos empatan hay un pliegue
function palomita(semilla, d) {
  const R = azar(semilla), { v, ix } = esfera(d), n = v.length / 3, B = [], K = 6 + semilla % 3; let a = R() * 7;
  for (let k = 0; k < K; k++) { const y = 1 - 2 * (k + .5) / K, l = sqrt(1 - y * y), e = .50 + R() * .26, r = .46 + R() * .2; a += 2.4 + R() * .5; B.push([l * cos(a) * e, y * e, l * sin(a) * e, r]); for (let q = 0; q < 2; q++) { const u = R() * 7, w = R() * 2 - 1, s = sqrt(1 - w * w); B.push([l * cos(a) * e + s * cos(u) * r * .72, y * e + w * r * .72, l * sin(a) * e + s * sin(u) * r * .72, r * .52]); } }
  const pos = new Float32Array(n * 3), tin = new Float32Array(n * 2), piel = [R() - .5, -1, R() - .5], pl = hypot(...piel); let media = 0;
  for (let i = 0; i < n; i++) {
    const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2]; let t1 = .3, t2 = 0; for (const [cx, cy, cz, r] of B) { const b = x * cx + y * cy + z * cz, D = r * r - cx * cx - cy * cy - cz * cz + b * b; if (D < 0) continue; const t = b + sqrt(D); if (t > t1) { t2 = t1; t1 = t; } else if (t > t2) t2 = t; }
    const pliegue = exp(-(t1 - t2) * 11), hondo = max(0, min(1, (.92 - t1) * 2.2)), c = (x * piel[0] + y * piel[1] + z * piel[2]) / pl, h = max(0, min(1, (c - .80) * 9)), t = (t1 - pliegue * .05) * (1 - h * .34) * (1 + .018 * sin(x * 17 + y * 9) * sin(z * 15 - y * 11)); media += t; pos[i * 3] = x * t; pos[i * 3 + 1] = y * t; pos[i * 3 + 2] = z * t; tin[i * 2] = min(1, pliegue * .55 + hondo * .8); tin[i * 2 + 1] = h; }
  media /= n; for (let i = 0; i < pos.length; i++) pos[i] *= 1.09 / media; const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('tin', new T.BufferAttribute(tin, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function maiz() { const { v, ix } = esfera(3), n = v.length / 3, pos = new Float32Array(v), tin = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const y = v[i * 3 + 1], k = y < 0 ? 1 - .62 * y * y : 1; pos[i * 3] *= 1.12 * k; pos[i * 3 + 1] *= y < 0 ? 1.38 : .98; pos[i * 3 + 2] *= .86 * k; tin[i * 2] = max(0, min(1, (-y - .62) * 3.2)); } const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('tin', new T.BufferAttribute(tin, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }

// Los colores van del crudo al carbón según el tueste; la sombra entre vecinos la manda la física en «tapa»
const viste = (m, abierta) => { m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 tin;attribute vec4 tapa;attribute float tueste;varying vec3 vTin;varying float vAO;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 nw=normalize(mat3(instanceMatrix)*objectNormal);vAO=exp(-max(0.,.25*tapa.w+.52*dot(tapa.xyz,nw))*.95);vTin=vec3(tin,tueste);');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTin;varying float vAO;')
    .replace('#include <color_fragment>', (abierta ? `vec3 c=mix(vec3(1.,.965,.86),vec3(.97,.74,.33),vTin.x*.75);c=mix(c,vec3(.50,.19,.035),vTin.y*.9);` : `vec3 c=mix(vec3(.90,.40,.035),vec3(.92,.74,.42),vTin.x);`) + `
float q=vTin.z+vTin.x*.16;c*=mix(vec3(1.),vec3(.88,.56,.24),smoothstep(.18,.62,q));c*=mix(vec3(1.),vec3(.16,.10,.07),smoothstep(.56,.88,q));diffuseColor.rgb=c;`)
    .replace('#include <aomap_fragment>', `vec3 ao=pow(vec3(vAO),vec3(.86,1.08,1.42));reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;reflectedLight.directDiffuse*=mix(vec3(1.),ao,.55);reflectedLight.directSpecular*=vAO;`);
}; m.customProgramCacheKey = () => 'grano' + abierta; return m; };

export class Granos {
  constructor(escena, fina = true) {
    this.m = new T.Matrix4; this.todas = [];
    const hoja = (g, mat, tope) => { const o = new T.InstancedMesh(g, mat, tope); o.frustumCulled = false; o.count = 0; o.receiveShadow = true; const a = new T.InstancedBufferAttribute(new Float32Array(tope * 4), 4), b = new T.InstancedBufferAttribute(new Float32Array(tope), 1); for (const x of [o.instanceMatrix, a, b]) x.setUsage(T.DynamicDrawUsage); g.setAttribute('tapa', a); g.setAttribute('tueste', b); escena.add(o); this.todas.push(o); return o; };
    const p = viste(new T.MeshStandardMaterial({ roughness: .78, envMapIntensity: 1 }), true), k = viste(new T.MeshStandardMaterial({ roughness: .27, envMapIntensity: 1.5 }), false);
    this.pal = Array.from({ length: FORMAS }, (_, i) => hoja(palomita(11 + i * 7, fina ? 5 : 4), p, Math.ceil(MAX / FORMAS))); this.maiz = hoja(maiz(), k, MAX);
    // la sombra la echan bolas sencillas, que nadie nota y cuestan la décima parte
    const g = new T.IcosahedronGeometry(1.02, 1); this.sombra = new T.InstancedMesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), MAX); this.sombra.castShadow = true; this.sombra.frustumCulled = false; this.sombra.count = 0; this.sombra.instanceMatrix.setUsage(T.DynamicDrawUsage); escena.add(this.sombra);
  }
  pon(f, tueste) {
    for (const o of this.todas) o.count = 0; const S = this.sombra.instanceMatrix.array, { x, y, z, r, q, ox, oy, oz, oa } = f;
    for (let i = 0; i < f.n; i++) {
      let o = this.maiz; if (f.abierta[i]) { let k = f.id[i] % FORMAS; for (let t = 0; t < FORMAS && this.pal[k].count >= this.pal[k].instanceMatrix.count; t++) k = (k + 1) % FORMAS; o = this.pal[k]; }
      const n = o.count++, M = o.instanceMatrix.array, a = n * 16, X = q[i * 4], Y = q[i * 4 + 1], Z = q[i * 4 + 2], W = q[i * 4 + 3], R = r[i];
      M[a] = (1 - 2 * (Y * Y + Z * Z)) * R; M[a + 1] = 2 * (X * Y + Z * W) * R; M[a + 2] = 2 * (X * Z - Y * W) * R; M[a + 4] = 2 * (X * Y - Z * W) * R; M[a + 5] = (1 - 2 * (X * X + Z * Z)) * R; M[a + 6] = 2 * (Y * Z + X * W) * R; M[a + 8] = 2 * (X * Z + Y * W) * R; M[a + 9] = 2 * (Y * Z - X * W) * R; M[a + 10] = (1 - 2 * (X * X + Y * Y)) * R; M[a + 12] = x[i]; M[a + 13] = y[i]; M[a + 14] = z[i]; M[a + 15] = 1;
      const b = i * 16; S[b] = S[b + 5] = S[b + 10] = R; S[b + 12] = x[i]; S[b + 13] = y[i]; S[b + 14] = z[i]; S[b + 15] = 1;
      const A = o.geometry.attributes, t = n * 4; A.tapa.array[t] = ox[i]; A.tapa.array[t + 1] = oy[i]; A.tapa.array[t + 2] = oz[i]; A.tapa.array[t + 3] = oa[i]; A.tueste.array[n] = tueste[i];
    }
    this.sombra.count = f.n; for (const [o, m] of [...this.todas.map(o => [o, 1]), [this.sombra, 0]]) { const s = (a, k) => { a.clearUpdateRanges(); a.addUpdateRange(0, o.count * k); a.needsUpdate = true; }; if (!o.count) continue; s(o.instanceMatrix, 16); if (m) { s(o.geometry.attributes.tapa, 4); s(o.geometry.attributes.tueste, 1); } }
  }
}
