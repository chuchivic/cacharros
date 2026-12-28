// La ciudad: unas dos mil cajas en una sola llamada, con ventanas, azoteas y piscinas pintadas en el sombreador; y el suelo, con calles y playa.
import * as THREE from 'three';
import { material } from './mundo.js';
import { PISTA, TORRES, punto, eje, azar } from './pista.js';

export const COSTA = PISTA.d.at(-1) - 455; // d (= -z) donde empieza el mar

/** Pared con ventanas. uv en metros; semilla decide el tipo de edificio. */
export const PARED = /* glsl */`
vec3 pared(vec2 m, vec3 base, vec3 n, vec3 v, float semilla){
  float tipo = fract(semilla * 7.31), an = mix(2.4, 5.0, fract(semilla * 13.7)); vec2 u = vec2(m.x / an, m.y / 3.6), c = floor(u), f = fract(u), w = fwidth(u) + 0.0001;
  vec2 hu = tipo < 0.4 ? vec2(0.5, 0.30) : tipo < 0.72 ? vec2(0.36, 0.30) : vec2(0.47, 0.44); // corridas, sueltas o muro cortina
  vec2 q = clamp((hu - abs(f - 0.5)) / w + 0.5, 0.0, 1.0); float medio = 4.0 * hu.x * hu.y * (tipo < 0.4 ? 1.0 : 0.98), k = mix(q.x * q.y, min(medio, 1.0), clamp(max(w.x, w.y) * 1.6 - 0.35, 0.0, 1.0));
  float az = h21(c + semilla * 91.0), lejos = clamp(max(w.x, w.y) * 1.4, 0.0, 1.0); vec3 r = reflect(v, n); r.y = abs(r.y);
  float fr = 0.10 + 0.90 * pow(1.0 - abs(dot(v, n)), 4.0); vec3 vidrio = mix(vec3(0.035, 0.06, 0.08), vec3(0.42, 0.38, 0.32), step(0.72, az) * 0.8 * (1.0 - lejos)) + cielo(r) * fr * 0.9 + SOLC * 1.6 * pow(max(dot(r, uSol), 0.0), 90.0);
  float ab = 1.0 - 0.45 * smoothstep(0.35, 0.5, abs(f.y - 0.5)) * (1.0 - lejos) * step(tipo, 0.4); // antepecho en sombra bajo las ventanas corridas
  return mix(base * luz(n, 1.0) * ab, vidrio, k);
}`;

export function ciudad() {
  const L = [], paleta = [0xf2ece0, 0xe9dcc4, 0xf6f3ec, 0xd9c2a3, 0xd98a68, 0xc9d3d6, 0xeee3d0, 0x8fb0bd, 0xe7b99a, 0xfaf7f0]; let k = 0;
  const pon = (x, d, w, l, h, tinte, giro = 0, w_ = azar(k * 3 + 1)) => L.push({ x, z: -d, w, l, h, tinte: new THREE.Color(tinte), giro, s: w_ });
  // lo más alto que puede ser algo a esa distancia sin tocar la pista
  const techo = new Map(); { for (let s = -10; s < PISTA.largo; s += 4) { const p = punto(s), i = Math.round(-p.z / 16); techo.set(i, Math.min(techo.get(i) ?? 1e9, p.y)); } }
  const alto = (d, l) => { let m = 1e9; for (let i = Math.round((d - l) / 16); i <= Math.round((d + l) / 16); i++) m = Math.min(m, techo.get(i) ?? 1e9); return m; };
  const enD = (d) => { let a = 0, b = PISTA.N - 1; while (b - a > 1) { const m = (a + b) >> 1; if (PISTA.d[m] < d) a = m; else b = m; } return a * 0.5; };
  const C = 66; for (let i = -24; i <= 24; i++) for (let j = -16; j * C < COSTA - 110; j++) {
    k++; const a = azar(k), b = azar(k + 9001), c = azar(k + 18001), e = azar(k + 27001); if (a < 0.1) continue; const x = i * C + (b - 0.5) * 16, d = j * C + (c - 0.5) * 16, w = 24 + 22 * b, l = 24 + 22 * c, s = enD(d), ex = Math.abs(x - eje(s)), lado = ex - w / 2, y = alto(d, l);
    const centro = Math.exp(-((x / 700) ** 2) - ((d - 700) / 900) ** 2); let h = 18 + 60 * e * e + 330 * centro * Math.pow(azar(k + 36001), 2.2);
    const cerca = ex < 150 && d > -120 && y < 1e8; if (cerca) h = Math.max(h, y * (0.45 + 0.35 * e)); // bajo la pista, un bosque de torres
    if (cerca && lado > 26 && e > 0.34) h = y + (e - 0.42) * 260; // y a los lados, algunas la superan: son las que dan el vértigo al pasar
    if (lado < 24) h = Math.min(h, y - 62); if (lado < 60 && d > COSTA - 420) h = Math.min(h, Math.max(12, y - 70)); if (h < 8) continue;
    const t = h > 260 ? 0.72 : 1; pon(x, d, w * t, l * t, h, paleta[Math.floor(azar(k + 45001) * paleta.length)]);
  }
  // pilares: la pista descansa en torres de verdad
  for (const T of [TORRES.A, TORRES.B]) for (let s = T.s0 + 24; s < T.s1 - 10; s += 118) { const p = punto(s), h = p.y - 15 / Math.cos(p.a); if (h > 20) pon(p.x, -p.z, 15, 13, h, 0xfaf7f0, 0, 0.93); }

  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); { const q = [...g.index.array].filter((_, i) => Math.floor(i / 6) !== 3); g.setIndex(q); } // sin la cara de abajo
  const M = new THREE.InstancedMesh(g, null, L.length), t = new Float32Array(L.length * 4), D = new Float32Array(L.length * 3), m = new THREE.Matrix4();
  L.forEach((b, i) => { m.makeScale(b.w, b.h, b.l).setPosition(b.x, 0, b.z); M.setMatrixAt(i, m); t.set([b.tinte.r, b.tinte.g, b.tinte.b, b.s], i * 4); D.set([b.w, b.h, b.l], i * 3); });
  g.setAttribute('aTinte', new THREE.InstancedBufferAttribute(t, 4)); g.setAttribute('aMed', new THREE.InstancedBufferAttribute(D, 3));
  M.material = material({
    vert: /* glsl */`attribute vec4 aTinte; attribute vec3 aMed; varying vec3 vW, vL; flat varying vec3 vN, vMed; flat varying vec4 vC;
      void main(){ vec4 q = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = q.xyz; vL = position * aMed; vMed = aMed; vN = normal; vC = aTinte; gl_Position = projectionMatrix * (viewMatrix * q); }`,
    frag: PARED + /* glsl */`varying vec3 vW, vL; flat varying vec3 vN, vMed; flat varying vec4 vC;
      void main(){ vec3 n = vN, v = normalize(vW - cameraPosition), c;
        if (n.y > 0.5) { vec2 q = vL.xz, m = vMed.xz * 0.5 - abs(q); float borde = min(m.x, m.y), a = fwidth(q.x) + fwidth(q.y); vec3 suelo = mix(vC.rgb, vec3(0.62, 0.55, 0.48), 0.55);
          vec2 k = floor(q / 5.0), f = fract(q / 5.0) - 0.5; float h = h21(k + vC.w * 57.0), caja = step(0.72, h) * step(max(abs(f.x), abs(f.y)), 0.28) * step(3.0, borde); suelo = mix(suelo * (0.92 + 0.16 * h21(floor(q / 1.2))), vec3(0.72, 0.74, 0.75), caja);
          vec2 pc = (vec2(fract(vC.w * 5.3), fract(vC.w * 9.1)) - 0.5) * vMed.xz * 0.35; vec2 pq = abs(q - pc); float pis = step(0.5, fract(vC.w * 3.7)) * step(max(pq.x / 6.5, pq.y / 3.4), 1.0), ribete = step(0.5, fract(vC.w * 3.7)) * step(max(pq.x / 7.6, pq.y / 4.5), 1.0);
          suelo = mix(suelo, vec3(0.86, 0.82, 0.74), ribete); suelo = mix(suelo, vec3(0.05, 0.50, 0.58) + 0.12 * texture2D(tRuido, q * 0.12 + uT * 0.03).r, pis);
          float sombra = 1.0 - 0.6 * step(borde, 1.6) * step(0.5, borde); c = mix(suelo, vC.rgb, step(borde, 0.6)) * luz(vec3(0.0, 1.0, 0.0), sombra); }
        else { vec2 u = abs(n.x) > 0.5 ? vec2(vL.z + vMed.z * 0.5, vL.y) : vec2(vL.x + vMed.x * 0.5, vL.y); c = pared(u, vC.rgb, n, v, vC.w); c *= 0.62 + 0.38 * smoothstep(0.0, 60.0, vL.y); c = mix(c, vC.rgb * luz(n, 1.0), step(vMed.y - 1.8, vL.y)); }
        gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` });
  M.computeBoundingSphere(); M.name = 'ciudad'; M.renderOrder = 20; return M;
}

/** Suelo y mar: un solo plano. La orilla es una línea ondulada en COSTA. */
export function suelo() {
  const g = new THREE.PlaneGeometry(26000, 26000, 32, 32).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, material({ // en trozos: con dos triángulos enormes, a ras de agua se pierde precisión y el mar puede tapar lo que tienes delante
    propios: { uCosta: { value: COSTA } },
    vert: `varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * (viewMatrix * vec4(vW, 1.0)); }`,
    frag: GLSL_MAR + /* glsl */`varying vec3 vW; uniform float uCosta;
      void main(){ vec3 v = vW - cameraPosition; float l = length(v); v /= l; vec2 p = vW.xz; float d = -p.y, o = uCosta + 26.0 * (texture2D(tRuido, vec2(p.x * 0.0006, 0.31)).r - 0.5) * 4.0, e = d - o; vec3 c;
        if (e > 0.0) c = mar(vW, v, l, e);
        else if (e > -95.0) { float n = texture2D(tRuido, p * 0.05).g; c = vec3(0.86, 0.74, 0.54) * (0.92 + 0.14 * n) * mix(0.62, 1.0, smoothstep(-2.0, -9.0, e)) * luz(vec3(0.0, 1.0, 0.0), 1.0);
          vec2 q = p / vec2(5.5, 6.5), k = floor(q), f = (fract(q) - 0.5) * vec2(5.5, 6.5), a = h23(k).xy; float r = length(f + (a - 0.5) * 2.0); vec3 h = h23(k + 40.0); // sombrillas vistas desde arriba
          vec3 t = h.x < 0.4 ? vec3(0.95, 0.26, 0.16) : h.x < 0.7 ? vec3(0.97, 0.95, 0.90) : vec3(0.10, 0.55, 0.66); float w = fwidth(q.x) * 5.5; float si = step(0.45, h.y) * smoothstep(-72.0, -66.0, e) * smoothstep(-14.0, -20.0, e);
          float sm = length(f + (a - 0.5) * 2.0 + vec2(0.9, -1.2)); c *= 1.0 - 0.55 * si * smoothstep(1.35 + w, 1.35 - w, sm); c = mix(c, t * luz(vec3(0.0, 1.0, 0.0), 1.0) * (0.8 + 0.2 * step(0.5, fract(atan(f.y, f.x) * 1.2732))), si * smoothstep(1.35 + w, 1.35 - w, r)); }
        else { vec2 q = p / 66.0 + 0.5, f = abs(fract(q) - 0.5) * 66.0, k = floor(q); float r = max(f.x, f.y), w = fwidth(p.x) + fwidth(p.y), calle = smoothstep(27.5 - w, 27.5 + w, r); float verde = step(h21(k), 0.22), n = texture2D(tRuido, p * 0.012).r;
          c = mix(mix(vec3(0.60, 0.55, 0.48), vec3(0.20, 0.34, 0.13) * (0.6 + 0.9 * n), verde), vec3(0.20, 0.205, 0.215), calle);
          float m = min(abs(f.x - 33.0), abs(f.y - 33.0)); c = mix(c, vec3(0.8), calle * smoothstep(0.25 + w, 0.25, m) * 0.6); if (e > -112.0) c = mix(vec3(0.75, 0.66, 0.56), vec3(0.20, 0.36, 0.14), step(0.62, texture2D(tRuido, p * 0.06).b)); c *= luz(vec3(0.0, 1.0, 0.0), 0.85); }
        gl_FragColor = vec4(revela(bruma(c, cameraPosition, vW)), 1.0); }` }));
  m.position.y = 0; m.frustumCulled = false; m.renderOrder = 30; m.name = 'suelo'; return m;
}

/** Agua: e, metros desde la orilla. Sirve de lejos y a un palmo de la silla. */
export const GLSL_MAR = /* glsl */`
vec3 ondas(vec2 p, float t){ // altura y pendientes de cuatro ondas cortas
  vec3 s = vec3(0.0); vec2 d; float f, a;
  d = vec2(0.80, 0.60); f = dot(d, p) * 0.55 + t * 1.10; a = 0.050; s += vec3(a * sin(f), d * a * 0.55 * cos(f));
  d = vec2(-0.45, 0.89); f = dot(d, p) * 1.05 + t * 1.60; a = 0.028; s += vec3(a * sin(f), d * a * 1.05 * cos(f));
  d = vec2(0.96, -0.28); f = dot(d, p) * 1.90 + t * 2.30; a = 0.014; s += vec3(a * sin(f), d * a * 1.90 * cos(f));
  d = vec2(0.20, 0.98); f = dot(d, p) * 3.10 + t * 2.90; a = 0.007; s += vec3(a * sin(f), d * a * 3.10 * cos(f)); return s; }
vec3 mar(vec3 w, vec3 v, float l, float e){
  vec2 p = w.xz; float cerca = exp(-l * 0.02), medio = exp(-l * 0.0025); vec3 o = ondas(p, uT) * exp(-l * 0.012);
  vec2 g = (texture2D(tRuido, p * 0.11 + uT * vec2(0.020, 0.012)).rg + texture2D(tRuido, p * 0.27 - uT * vec2(0.021, 0.03)).gb - 1.0) * 0.55 * cerca + (texture2D(tRuido, p * 0.83 + uT * vec2(0.05, -0.04)).rg - 0.5) * 0.30 * exp(-l * 0.07) + (texture2D(tRuido, p * 0.011 + uT * 0.0035).rg - 0.5) * 0.42 * medio + (texture2D(tRuido, p * 0.0023 - uT * 0.0008).gb - 0.5) * 0.10;
  vec3 n = normalize(vec3(-o.y - g.x, 1.0, -o.z - g.y)), r = reflect(v, n); r.y = abs(r.y); float fr = 0.02 + 0.98 * pow(1.0 - max(dot(-v, n), 0.0), 5.0); fr = mix(fr, fr * 0.72, 1.0 - medio);
  float hondo = 1.0 - exp(-e * 0.0075); vec3 agua = mix(vec3(0.16, 0.66, 0.62), vec3(0.008, 0.115, 0.215), hondo) * (0.85 + 0.35 * texture2D(tRuido, p * 0.004).r);
  vec3 c = agua * 1.25 + vec3(0.02, 0.10, 0.09) * max(o.x * 14.0 + 0.3, 0.0) * cerca; c = mix(c, cielo(r), fr);
  float b = pow(max(dot(r, uSol), 0.0), mix(70.0, 700.0, cerca)); c += SOLC * b * mix(0.40, 4.0, cerca);
  float es = texture2D(tRuido, p * 0.035 + vec2(uT * 0.004, 0.0)).b, f1 = smoothstep(7.0, 0.0, abs(e - 5.0 - 4.0 * sin(uT * 0.45 + p.x * 0.012) - 9.0 * es)), f2 = smoothstep(3.5, 0.0, abs(e - 34.0 - 5.0 * sin(uT * 0.3 + 2.0 + p.x * 0.009) - 16.0 * es));
  return mix(c, vec3(1.6, 1.7, 1.72), clamp(max(f1, f2 * 0.7), 0.0, 1.0) * 0.85); }
`;
