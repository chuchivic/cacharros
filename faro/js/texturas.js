// Texturas procedurales pintadas una sola vez en la tarjeta gráfica al arrancar. No hay imágenes que descargar.
// Los materiales van en dos texturas en matriz (una capa por material), para dibujar la sala entera en una sola llamada:
//   tA: color en gamma 2 + brillo        tB: normal xy, metal, y dónde no se aplica el tinte (óxido, madera al aire)
import * as THREE from 'three';
import { RUIDO } from './glsl.js';
import { TESELA } from './geometria.js';

export const ROCA = 9, SILLAR = 10; // capas de exterior
const METROS = [...TESELA, 5, 2];

const VETA = `
float veta(vec2 uv, vec2 n, float s){ // uv.y a lo largo de la fibra
  float o = fbmT(vec2(uv.x * n.x, uv.y * n.y) + s, n); float an = fbmT(vec2(uv.x * n.x * 0.5, uv.y * n.y) + s + 9.0, vec2(n.x * 0.5, n.y));
  float r = abs(fract(an * 7.0) - 0.5) * 2.0; float fino = vn(vec2(uv.x * n.x * 24.0, uv.y * n.y * 5.0) + s, vec2(n.x * 24.0, n.y * 5.0));
  return clamp(0.42 * o + 0.36 * smoothstep(0.0, 0.8, r) + 0.24 * fino, 0.0, 1.0); }
`;
// void material(vec2 uv, out vec3 c, out float h, out float g, out float m, out float st)   color lineal, altura en metros, brillo, metal, sin tinte
const MATERIAL = [
  /* TABLAS */ `
  float k = uv.x * 16.0, id = floor(k), f = fract(k); float s = hash1(vec2(id, 3.0)); float y = fract(uv.y + s), junta = min(y, 1.0 - y) * 2.0; id += 0.0;
  float v = veta(vec2(f / 16.0 * 1.0 + s, uv.y), vec2(32.0, 6.0), floor(s * 60.0)); float borde = min(f, 1.0 - f) * 0.125, ran = smoothstep(0.0016, 0.0042, min(borde, junta));
  float uso = fbmT(uv * 4.0, vec2(4.0)); float tono = hash1(vec2(id, 8.0));
  c = mix(vec3(0.075, 0.044, 0.026), vec3(0.27, 0.17, 0.1), v * 0.85 + tono * 0.22); c = mix(c, vec3(dot(c, vec3(0.4))) * vec3(1.05, 1.0, 0.92), 0.35 + 0.3 * uso); c *= 0.75 + 0.5 * uso;
  vec2 cl = vec2(abs(f - 0.5) - 0.3, junta * 16.0 - 0.32); float clavo = 1.0 - smoothstep(0.02, 0.035, length(vec2(cl.x, cl.y) * vec2(1.0, 0.5))); c = mix(c, vec3(0.03, 0.025, 0.022), clavo);
  c *= mix(0.12, 1.0, ran); h = -0.004 * (1.0 - ran) + 0.0007 * v + 0.0012 * (uso - 0.5) - 0.0006 * clavo + 0.0016 * (tono - 0.5) * ran; g = (0.3 + 0.3 * uso + 0.12 * v) * ran; m = 0.0; st = 0.0;`,
  /* MADERA */ `
  float v = veta(uv, vec2(10.0, 2.0), 3.0); float w = fbmT(uv * 3.0, vec2(3.0)); c = mix(vec3(0.42, 0.36, 0.3), vec3(1.05, 1.0, 0.94), v) * (0.8 + 0.4 * w);
  float poro = smoothstep(0.72, 0.98, vn(uv * vec2(420.0, 34.0), vec2(420.0, 34.0))); c *= 1.0 - 0.3 * poro; float ray = smoothstep(0.985, 1.0, vn(uv * vec2(7.0, 90.0) + uv.yx * vec2(4.0, 3.0), vec2(1e5))); c = mix(c, c * 1.3, ray);
  h = 0.00028 * v - 0.00022 * poro; g = 0.5 + 0.18 * w - 0.25 * poro - 0.1 * v; m = 0.0; st = 0.0;`,
  /* PINTURA */ `
  float k = uv.x * 10.0, id = floor(k), f = fract(k); float d = min(f, 1.0 - f) * 0.1; float ran = smoothstep(0.0, 0.006, d); float s = hash1(vec2(id, 1.0));
  float n = fbmT(uv * vec2(9.0, 5.0), vec2(9.0, 5.0)), n2 = fbmT(uv * vec2(34.0, 16.0), vec2(34.0, 16.0)); float v = veta(uv, vec2(20.0, 3.0), 5.0);
  float salta = smoothstep(0.7, 0.72, n * 0.62 + n2 * 0.4 + 0.1 * (1.0 - ran)); float borde = smoothstep(0.66, 0.7, n * 0.62 + n2 * 0.4 + 0.1 * (1.0 - ran)) - salta;
  c = vec3(0.86, 0.87, 0.85) * (0.82 + 0.2 * n + 0.12 * s) * mix(0.42, 1.0, ran); c *= 1.0 - 0.18 * smoothstep(0.55, 0.8, vn(uv * vec2(40.0, 4.0), vec2(40.0, 4.0))); c *= 1.0 + 0.12 * borde;
  c = mix(c, mix(vec3(0.1, 0.075, 0.055), vec3(0.26, 0.21, 0.16), v), salta); h = -0.005 * (1.0 - ran) - 0.0006 * salta + 0.0002 * n2 + 0.00025 * v; g = mix(0.42 + 0.15 * n, 0.12, salta) * (0.4 + 0.6 * ran); m = 0.0; st = salta;`,
  /* CAL */ `
  float a = fbmT(uv * 3.0, vec2(3.0)), b = fbmT(uv * 11.0 + 4.0, vec2(11.0)), e = fbmT(uv * 60.0, vec2(60.0)); vec2 q = uv * vec2(4.0, 6.0) + 0.05 * (vec2(b, a) - 0.5); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 fq = abs(fract(q) - 0.5);
  float pied = (1.0 - smoothstep(0.4, 0.5, max(fq.x, fq.y * 1.02))); vec2 ce = celdas(uv * 7.0 + 0.5 * vec2(a, b), vec2(7.0)); float gr = (1.0 - smoothstep(0.0, 0.012, ce.y)) * smoothstep(0.55, 0.7, a);
  float hum = smoothstep(0.48, 0.75, a * 0.7 + b * 0.35), cae = smoothstep(0.62, 0.64, b * 0.65 + e * 0.2 + a * 0.2);
  c = vec3(0.92, 0.91, 0.88) * (0.86 + 0.16 * b + 0.06 * (e - 0.5)); c = mix(c, c * vec3(0.72, 0.68, 0.58), hum * 0.7); c = mix(c, vec3(0.55, 0.52, 0.47), cae * 0.7); c *= 1.0 - 0.45 * gr;
  h = 0.0032 * pied + 0.0035 * b + 0.0006 * e - 0.0011 * cae - 0.0012 * gr; g = 0.1 + 0.12 * hum; m = 0.0; st = 0.0;`,
  /* HIERRO */ `
  float a = fbmT(uv * 5.0, vec2(5.0)), b = fbmT(uv * 26.0, vec2(26.0)), e = fbmT(uv * 90.0, vec2(90.0)); float x = a * 0.62 + b * 0.38; float ox = smoothstep(0.605, 0.655, x); float bor = smoothstep(0.565, 0.605, x) - ox;
  c = vec3(0.85) * (0.8 + 0.3 * b); c *= 1.0 - 0.35 * bor; vec3 r = mix(vec3(0.05, 0.022, 0.013), vec3(0.3, 0.115, 0.04), e * 0.75 + 0.35 * b); c = mix(c, r, ox);
  h = 0.00035 * b + ox * (0.0005 * e - 0.0002) + 0.0003 * bor; g = mix(0.55 + 0.15 * b, 0.12, ox); m = 0.0; st = ox;`,
  /* LATON */ `
  float a = fbmT(uv * 4.0, vec2(4.0)), b = fbmT(uv * 24.0, vec2(24.0)), e = vn(uv * vec2(160.0, 12.0), vec2(160.0, 12.0)); float pa = smoothstep(0.45, 0.72, a * 0.6 + b * 0.42);
  c = mix(vec3(0.78, 0.55, 0.26), vec3(0.2, 0.125, 0.06), pa); c = mix(c, vec3(0.13, 0.17, 0.12), smoothstep(0.68, 0.8, b) * 0.6); h = 0.00005 * e + 0.0001 * b; g = mix(0.78, 0.4, pa) - 0.08 * e; m = 1.0; st = 0.0;`,
  /* LANA */ `
  vec2 q = uv * 56.0; float fila = mod(floor(q.y), 4.0); float sarga = fract((q.x + q.y) * 0.25); float hilo = abs(sin(3.14159 * q.x)) * (0.55 + 0.45 * smoothstep(0.0, 0.5, sarga) * (1.0 - smoothstep(0.5, 1.0, sarga))); float pe = fbmT(uv * 100.0, vec2(100.0)), a = fbmT(uv * 4.0, vec2(4.0));
  c = vec3(0.8) * (0.5 + 0.45 * hilo + 0.35 * (pe - 0.4)) * (0.85 + 0.3 * a); h = 0.0011 * hilo + 0.0009 * pe; g = 0.02; m = 0.0; st = 0.0;`,
  /* PAPEL */ `
  float a = fbmT(uv * 5.0, vec2(5.0)), b = fbmT(uv * vec2(70.0, 60.0), vec2(70.0, 60.0)); c = vec3(0.93, 0.92, 0.89) * (0.88 + 0.16 * a + 0.1 * (b - 0.5)); c *= 1.0 - 0.18 * smoothstep(0.66, 0.8, a) * vec3(0.4, 0.8, 1.4); h = 0.00022 * b + 0.0015 * a; g = 0.08; m = 0.0; st = 0.0;`,
  /* LOZA */ `
  float a = fbmT(uv * 6.0, vec2(6.0)), b = fbmT(uv * 40.0, vec2(40.0)); float de = smoothstep(0.735, 0.75, a * 0.7 + b * 0.35); c = vec3(0.93) * (0.93 + 0.1 * a); c = mix(c, vec3(0.045, 0.03, 0.025), de); h = 0.00012 * a - 0.0004 * de; g = mix(0.9, 0.2, de); m = 0.0; st = de;`,
  /* ROCA */ `
  float a = fbmT(uv * 4.0, vec2(4.0)), b = fbmT(uv * vec2(14.0, 10.0) + 3.0, vec2(14.0, 10.0)), e = fbmT(uv * 70.0, vec2(70.0)); vec2 ce = celdas(uv * vec2(5.0, 4.0) + 0.7 * vec2(a, b), vec2(5.0, 4.0)), c2 = celdas(uv * 13.0 + 0.6 * vec2(b, a), vec2(13.0));
  float gr = smoothstep(0.0, 0.09, ce.y), g2 = smoothstep(0.0, 0.12, c2.y); c = mix(vec3(0.1, 0.098, 0.095), vec3(0.25, 0.235, 0.215), 0.55 * b + 0.45 * e) * (0.45 + 0.55 * gr) * (0.75 + 0.25 * g2); c = mix(c, vec3(0.05, 0.062, 0.04), smoothstep(0.55, 0.75, a) * 0.5);
  h = 0.1 * a + 0.12 * gr * (0.6 + 0.4 * hash1(floor(ce.xx * 3.0))) + 0.035 * g2 + 0.05 * b + 0.008 * e; g = 0.4 + 0.2 * b; m = 0.0; st = 0.0;`,
  /* SILLAR */ `
  vec2 q = uv * vec2(3.0, 5.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(vec2(mod(q.x, 3.0), q.y)), f = abs(fract(q) - 0.5); float a = fbmT(uv * 5.0, vec2(5.0)), b = fbmT(uv * 40.0, vec2(40.0)); float bl = (1.0 - smoothstep(0.465, 0.5, f.x)) * (1.0 - smoothstep(0.45, 0.5, f.y));
  float cal = smoothstep(0.38, 0.6, a * 0.75 + b * 0.25); c = mix(vec3(0.17, 0.165, 0.155) * (0.75 + 0.5 * hash1(id)), vec3(0.5, 0.5, 0.48), 0.5 + 0.34 * cal) * (0.75 + 0.4 * b) * mix(0.5, 1.0, bl); h = 0.014 * bl + 0.004 * b + 0.002 * cal; g = 0.3; m = 0.0; st = 0.0;`,
];

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const plano = new THREE.PlaneGeometry(2, 2), camara = new THREE.Camera(), lamina = (frag) => { const m = new THREE.Mesh(plano, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false })); m.frustumCulled = false; return m; };
const OPC = { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, depthBuffer: false, stencilBuffer: false };

/** paso(fracción) se llama entre capas para que la página respire. */
export async function pintaTexturas(renderer, tam = 1024, paso = async () => {}) {
  const obra = [], pinta = (destino, capa, frag) => obra.push({ destino, capa, o: lamina(frag) }); // primero se encarga todo, luego se compila a la vez y al final se pinta
  const n = MATERIAL.length, A = new THREE.WebGLArrayRenderTarget(tam, tam, n, { ...OPC, anisotropy: 4 }), B = new THREE.WebGLArrayRenderTarget(tam, tam, n, { ...OPC, anisotropy: 2 });
  for (let k = 0; k < n; k++) {
    const cab = `precision highp float; varying vec2 vUv; ${RUIDO} ${VETA} void material(vec2 uv, out vec3 c, out float h, out float g, out float m, out float st){ ${MATERIAL[k]} }`;
    pinta(A, k, `${cab} void main(){ vec3 c; float h, g, m, st; material(vUv, c, h, g, m, st); gl_FragColor = vec4(sqrt(clamp(c, 0.0, 1.0)), clamp(g, 0.0, 1.0)); }`);
    pinta(B, k, `${cab} void main(){ vec3 c; float h, hx, hy, g, m, st, a, b, d; const float e = ${(1 / tam).toFixed(8)}; material(vUv + vec2(e, 0.0), c, hx, a, b, d); material(vUv + vec2(0.0, e), c, hy, a, b, d); material(vUv, c, h, g, m, st);
      vec3 n = normalize(vec3(-(vec2(hx, hy) - h) / (e * ${METROS[k].toFixed(3)}), 1.0)); gl_FragColor = vec4(n.xy * 0.5 + 0.5, m, st); }`);
  }
  // agua: pendiente xy de la rizadura del viento, encaje de la espuma y altura. Vectores de onda enteros para que encaje en los bordes
  const agua = new THREE.WebGLRenderTarget(512, 512, { ...OPC, anisotropy: 4 }); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, ondas = [], vistos = new Set();
  while (ondas.length < 40) { const l = 1.4 * Math.pow(16, rnd()), an = Math.PI / 2 + (rnd() + rnd() + rnd() - 1.5) * 1.1, x = Math.round(Math.cos(an) * l), y = Math.round(Math.sin(an) * l); if ((!x && !y) || vistos.has(x + ',' + y)) continue; vistos.add(x + ',' + y); const k = Math.hypot(x, y); ondas.push(`o(vec3(${x.toFixed(1)}, ${y.toFixed(1)}, ${(rnd() * 6.28).toFixed(3)}), ${(0.1 * Math.pow(k, -0.15) * (0.6 + 0.8 * rnd())).toFixed(4)});`); }
  pinta(agua, 0, `precision highp float; varying vec2 vUv; ${RUIDO}
    vec2 p = vec2(0.0); float al = 0.0; void o(vec3 k, float a){ float f = 6.2831853 * dot(k.xy, vUv) + k.z; float c = cos(f), s = sin(f); p += a * normalize(k.xy) * c * (1.0 + 0.6 * s); al += a * s / length(k.xy); }
    void main(){ ${ondas.join(' ')} vec2 d = vec2(fbmT(vUv * 6.0, vec2(6.0)), fbmT(vUv * 6.0 + 3.0, vec2(6.0))) - 0.5; vec2 c1 = celdas(vUv * 7.0 + d * 1.6, vec2(7.0)), c2 = celdas(vUv * 17.0 + d * 2.6, vec2(17.0)), c3 = celdas(vUv * 41.0 + d * 4.0, vec2(41.0));
      float red = max(1.0 - smoothstep(0.0, 0.3, c1.y), max(0.8 * (1.0 - smoothstep(0.0, 0.34, c2.y)), 0.6 * (1.0 - smoothstep(0.0, 0.45, c3.y)))); float man = fbmT(vUv * 4.0 + 8.0, vec2(4.0));
      gl_FragColor = vec4(p * 0.7 + 0.5, clamp(red * 0.62 + man * 0.75 - 0.18, 0.0, 1.0), al * 0.9 + 0.5); }`);
  // ruido suave de cuatro canales para nubes, bruma del haz y manchas de espuma
  const ruido = new THREE.WebGLRenderTarget(256, 256, OPC);
  pinta(ruido, 0, `precision highp float; varying vec2 vUv; ${RUIDO} void main(){ vec2 w = vec2(fbmT(vUv * 3.0, vec2(3.0)), fbmT(vUv * 3.0 + 5.0, vec2(3.0))) - 0.5; gl_FragColor = vec4(fbmT(vUv * 4.0 + w * 1.2, vec2(4.0)), fbmT(vUv * 9.0 + 2.0, vec2(9.0)), fbmT(vUv * 5.0 + 7.0 + w, vec2(5.0)), fbmT(vUv * vec2(3.0, 16.0), vec2(3.0, 16.0))); }`);
  // rocío del vidrio: pendiente xy de cada gotita, su forma, y un número al azar por gota con el que se decide cuáles hay
  const gotas = new THREE.WebGLRenderTarget(512, 512, OPC);
  pinta(gotas, 0, `precision highp float; varying vec2 vUv; ${RUIDO}
    void capa(float n, float rm, float s, inout vec4 o){ vec2 p = vUv * n, i = floor(p), f = fract(p); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(float(x), float(y)), id = mod(i + c, vec2(n)) + s, z = hash2(id); float az = hash1(id + 31.0), r = rm * (0.35 + 0.65 * hash1(id + 77.0)); vec2 d = f - c - 0.2 - 0.6 * z; float an = atan(d.y, d.x), q = length(d) / (r * (1.0 + 0.13 * sin(an * 2.0 + az * 40.0) + 0.08 * sin(an * 3.0 + az * 17.0)));
      if (q < 1.0) { float a = 1.0 - smoothstep(0.78, 1.0, q); if (a > o.z) o = vec4(d / r * (0.35 + 0.65 * q * q) * 0.5 + 0.5, a, az); } } }
    void main(){ vec4 o = vec4(0.5, 0.5, 0.0, 1.0); capa(31.0, 0.34, 3.0, o); vec4 q = vec4(0.5, 0.5, 0.0, 1.0); capa(90.0, 0.34, 9.0, q); if (o.z < 0.02) o = q; gl_FragColor = o; }`);
  const escena = new THREE.Scene(); escena.add(...obra.map((x) => x.o)); renderer.setRenderTarget(A, 0); const listos = renderer.compileAsync(escena, camara); renderer.setRenderTarget(null); await listos; // con un destino puesto: así compila la variante que luego usa
  for (const [i, { destino, capa, o }] of obra.entries()) { renderer.setRenderTarget(destino, capa); renderer.render(o, camara); renderer.setRenderTarget(null); o.material.dispose(); if (i % 4 === 3) await paso(i / obra.length); }
  plano.dispose(); await paso(1);
  return { tA: A.texture, tB: B.texture, tAgua: agua.texture, tRuido: ruido.texture, tGotas: gotas.texture };
}
