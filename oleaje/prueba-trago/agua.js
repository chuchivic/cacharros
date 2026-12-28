// Prueba: el agua de Trago (../../trago/js/fluido.js, FLIP en 2D, sin tocarla) dentro de la piscina de Oleaje.
// Se engancha a ../oleaje.js por el mismo sitio que la versión Realista (window.AGUA3D): dibuja Oleaje, mueve el agua Trago.
// Trago es un corte plano, así que aquí hay varios vasos en paralelo: unos a lo largo (eje x) y otros a lo ancho (eje z). La altura del agua en
// cada punto es la suma de los dos, y entre un corte y el siguiente se interpola. Los anillos finos del dedo y de la lluvia son una onda aparte.
window.AGUA3D = (() => {
  // celdas a lo largo y cortes en cada eje, por calidad (Ligera, Normal, Alta)
  const FINO = [[56, 4, 3], [76, 5, 3], [96, 6, 4]], GOTAS = 7, TOPE = 9000, VUELO = 700;
  const corta = (x, a, b) => x < a ? a : x > b ? b : x, suave = (a, b, x) => { x = corta((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  let M, Piscina = null, ejes = [], onda = null, pasa, gotas = null, sueltas = [], n = 0, media = 0;

  // El vaso de Trago con las esquinas rectas: una piscina no tiene el fondo redondo
  const hacer = F => class extends F { get rc() { return 1; } set rc(v) { } };
  const AGUA = { fases: [{ rho: 1, nu: .01 }], sigma: 72.8, moja: .5, pegado: 0, flip: .97, roce: 0, airea: 0, vidaAire: 1.6, itPres: 9 };

  function eje(largo, celdas, cortes, ancho) {
    const { SIM, POOL } = M, alto = SIM.H + POOL.free, h = largo / celdas, S = [];
    for (let k = 0; k < cortes; k++) { const f = new Piscina(celdas, alto / largo, largo * 100); f.liquido({ ...AGUA }); f.llenar(SIM.H / alto, 0, -1); S.push({ f, z: ((k + .5) / cortes - .5) * ancho, falta: 0, sup: new Float32Array(celdas).fill(SIM.H / h) }); }
    const T3 = M.THREE, d = new Float32Array(celdas * cortes * 4), tex = new T3.DataTexture(d, celdas, cortes, T3.RGBAFormat, T3.FloatType);
    return { largo, celdas, cortes, ancho, h, S, d, tex };
  }

  // Altura de cada columna: hasta dónde llega el agua seguida desde el fondo. Lo que vuela por encima se dibuja aparte, gota a gota
  function superficie(E, dt) {
    const { celdas: n, cortes, h, S, d } = E, H = M.SIM.H;
    S.forEach((s, k) => {
      const { f, sup } = s, { den, u, S: fila, bt, px, py, np } = f, esp = s.esp ||= new Float32Array(n); let med = 0; esp.fill(0);
      for (let i = 0; i < np; i++) if (bt[i] > .02) { const a = px[i] - 1 | 0; if (a >= 0 && a < n && py[i] > sup[a] - 1.5) esp[a] += bt[i] * .12; }
      const nuevo = s.nuevo ||= new Float32Array(n);
      for (let i = 0; i < n; i++) { let j = 1; while (j < f.ny - 1 && den[j * fila + i + 1] > .5) j++; const a = Math.min(1, den[(j - 1) * fila + i + 1]), b = den[j * fila + i + 1]; nuevo[i] = j - 1 - .5 + (j > 1 ? corta((a - .5) / Math.max(.05, a - b), 0, 1) : .5); }
      for (let i = 0; i < n; i++) { const v = .25 * nuevo[Math.max(0, i - 1)] + .5 * nuevo[i] + .25 * nuevo[Math.min(n - 1, i + 1)]; sup[i] += (v - sup[i]) * (1 - Math.exp(-dt * 38)); med += sup[i]; }
      med /= n; for (let i = 0; i < n; i++) { const q = (k * n + i) * 4, J = Math.max(1, sup[i] | 0) * fila + i + 1; d[q] = (sup[i] - med) * h; d[q + 1] = .5 * (u[J] + u[J + 1]) * h; d[q + 2] = Math.min(1, esp[i]); }
    });
    E.tex.needsUpdate = true;
  }

  function avanzar(E, dt, g) {
    const { h, S, celdas } = E, gx = corta(g, -9, 9) / h, gy = Math.min(-2, M.T.gEff.y) / h;
    for (const s of S) {
      const f = s.f; f.L.flip = .9 + .085 * suave(4, 60, f.energia);           // en calma, un poco más de freno: las partículas no tiritan
      f.paso(dt, gx, gy); const { bt, py, px } = f, ap = Math.exp(-dt / 1.4), roce = Math.exp(-dt * .2);
      for (let i = 0; i < f.np; i++) { f.vx[i] *= roce; const a = corta(px[i] - 1 | 0, 0, celdas - 1), alto = py[i] - s.sup[a]; bt[i] = alto > 2 && f.den[(py[i] | 0) * f.S + (px[i] | 0)] < .4 ? 1 : bt[i] * ap; }   // el aire que mete una salpicadura al caer
      // lo que salta por encima del borde cae por fuera; el nivel se repone poco a poco para que la piscina no se vacíe
      const e = f.escapadas; for (let i = 0; i < e.length; i += 6) { s.falta++; if (sueltas.length < VUELO) { const x = (e[i] - 1) * h - E.largo / 2, v = e[i + 2] * h, z = s.z + (Math.random() - .5) * E.ancho / E.cortes, vz = (Math.random() - .5) * .8, vy = e[i + 3] * h, fuera = Math.sign(x) * (Math.abs(x) > E.largo * .42 ? .5 + Math.random() : 0) + v; sueltas.push(E === ejes[0] ? { x, y: (e[i + 1] - 1) * h - M.SIM.H, z, vx: fuera, vy, vz, id: Math.random() * 256 | 0, h } : { x: z, y: (e[i + 1] - 1) * h - M.SIM.H, z: x, vx: vz, vy, vz: fuera, id: Math.random() * 256 | 0, h }); } } e.length = 0;
      for (let q = Math.min(4, s.falta); q > 0; q--) { const a = Math.random() * celdas | 0; if (f.meter(a + 1.5, s.sup[a] + .4, 0, 0) >= 0) s.falta--; }
    }
  }

  // Un golpe con el dedo: un hueco en el agua de los cortes cercanos, que se cierra y salta como en el vaso
  function golpe(E, a, b, m) {
    for (const s of E.S) { const w = Math.exp(-(((b - s.z) / (E.ancho / E.cortes * .55)) ** 2)); if (w < .1) continue; const f = s.f, X = 1 + (a + E.largo / 2) / E.h, R = .42 / E.h, i0 = corta(X - 1 | 0, 0, E.celdas - 1), Y = s.sup[i0], v = -Math.sqrt(Math.abs(m)) * 11 / E.h * w;
      for (let i = 0; i < f.np; i++) { const dx = (f.px[i] - X) / R, dy = (f.py[i] - Y) / R, r = dx * dx + dy * dy; if (r < 1) { const k = (1 - r) ** 2; f.vy[i] += v * k; f.vx[i] += -v * .7 * dx * k; } else if (dy > -.45 && Math.abs(dx) < 1.7) { const k = Math.random() ** 2; f.vy[i] -= v * 1.5 * k; f.vx[i] -= v * .5 * Math.sign(dx) * k; } } }   // y la corona de alrededor, hacia arriba
  }

  // ---- la onda fina ----
  function hacerOnda() { const W = 160, H = 88, T3 = M.THREE, d = new Float32Array(W * H * 4); return { W, H, a: new Float32Array(W * H), b: new Float32Array(W * H), d, tex: new T3.DataTexture(d, W, H, T3.RGBAFormat, T3.FloatType) }; }
  function pasoOnda(dt, toques) {
    const { W, H, a, b, d } = onda, c = 1.3 * dt / (M.SIM.Lx / W), k = Math.min(.45, c * c), fr = Math.exp(-dt * 1.1);
    for (const [u, v, r, m] of toques) { const X = u * W, Y = (1 - v) * H, R = Math.max(1.6, r * W * .8), q = Math.ceil(R * 2.5), p = Math.sign(m) * Math.min(.05, Math.abs(m) * .45); for (let j = Math.max(1, Y - q | 0); j < Math.min(H - 1, Y + q); j++) for (let i = Math.max(1, X - q | 0); i < Math.min(W - 1, X + q); i++) { const e = ((i + .5 - X) ** 2 + (j + .5 - Y) ** 2) / (R * R), z = p * (1 - e) * Math.exp(-e); a[j * W + i] += z; b[j * W + i] += z; } }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * W + i, z = a[q], l = (i ? a[q - 1] : z) + (i < W - 1 ? a[q + 1] : z) + (j ? a[q - W] : z) + (j < H - 1 ? a[q + W] : z) - 4 * z; b[q] = z + (z - b[q]) * fr + k * l; }
    onda.a = b; onda.b = a; for (let q = 0; q < W * H; q++) d[q * 4] = b[q]; onda.tex.needsUpdate = true;
  }

  // ---- de los cortes a la textura de altura, velocidad y espuma que ya sabe dibujar Oleaje ----
  const FS = `
varying vec2 vUv; uniform sampler2D tX, tZ, tO; uniform vec2 nX, nZ, nO;
vec4 bs(float f){ float g = 1.0 - f; return vec4(g*g*g, 3.0*f*f*f - 6.0*f*f + 4.0, 3.0*g*g*g - 6.0*g*g + 4.0, f*f*f) / 6.0; }
vec4 cub(sampler2D t, vec2 n, vec2 uv){ vec2 q = uv * n - 0.5, i0 = floor(q), f = q - i0; vec4 wx = bs(f.x), wy = bs(f.y), s = vec4(0.0);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) s += wx[i] * wy[j] * texture2D(t, (clamp(i0 + vec2(float(i), float(j)) - 1.0, vec2(0.0), n - 1.0) + 0.5) / n);
  return s; }
void main(){
  vec2 p = vec2(vUv.x, 1.0 - vUv.y);                                   // en la piscina, la v de la textura va hacia −z
  vec4 a = cub(tX, nX, p), b = cub(tZ, nZ, p.yx); float o = cub(tO, nO, p).x;
  gl_FragColor = vec4(a.x + b.x + o, a.y, -b.y, clamp(a.z + b.z, 0.0, 1.0));
}`;

  // ---- gotas: cada partícula suelta de Trago son varias, repartidas por el ancho de su corte ----
  const GOTA_V = `
attribute vec4 aP, aV; attribute vec2 aQ; uniform float uHalfH; varying vec2 vQ; varying float vH, vA, vK, vN; varying vec3 vView;
void main(){
  vec4 pv = modelViewMatrix * vec4(aP.xyz, 1.0); vView = pv.xyz; vK = step(aV.w, 0.0); vN = abs(aV.w); vH = 0.0; vQ = aQ; vA = 1.0;
  if (pv.z > -0.3) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float tam = aP.w, px = tam * projectionMatrix[1][1] / -pv.z * uHalfH; vA = min(1.0, px * px); tam *= max(1.0, 1.0 / px);
  vec3 ve = (modelViewMatrix * vec4(aV.xyz, 0.0)).xyz * 0.011; vec2 dir = length(ve.xy) > 1e-5 ? normalize(ve.xy) : vec2(1.0, 0.0);
  vH = vK > 0.5 ? 0.0 : min(length(ve.xy), tam * 2.4) / tam; vQ = vec2(aQ.x * (1.0 + vH), aQ.y);
  pv.xy += dir * vQ.x * tam + vec2(-dir.y, dir.x) * aQ.y * tam; gl_Position = projectionMatrix * pv;
}`;
  const GOTA_F = () => M.COMMON + `
varying vec2 vQ; varying float vH, vA, vK, vN; varying vec3 vView;
void main(){
  vec2 o = vec2(sign(vQ.x) * max(abs(vQ.x) - vH, 0.0), vQ.y); float d2 = dot(o, o); if (d2 > 1.0) discard;
  vec3 nv = normalize(vec3(o, sqrt(1.0 - d2))), V = normalize(-vView), nw = nv * mat3(viewMatrix), R = reflect(-V, nv) * mat3(viewMatrix); R.y = abs(R.y);
  vec3 L = normalize(uSun), sk = skyHor(R), ft = foamTone(max(dot(nw, L)*0.6 + 0.4, 0.0), sk), c; float a;
  if (vK > 0.5) { vec2 s = vec2(vN*0.37, vN*0.11); float g = noise(vQ*3.2 + s)*0.6 + noise(vQ*8.0 + s.yx)*0.4; c = ft; a = smoothstep(0.32, 0.75, g + 0.25*(1.0 - d2)) * (1.0 - d2) * 0.2; }
  else { float F = 0.03 + 0.97*pow(1.0 - clamp(dot(nv, V), 0.0, 1.0), 4.0), sp = pow(max(dot(R, L), 0.0), 90.0);
    c = mix(sk*(0.3 + 0.9*F), ft, 0.5) + uSunCol*sp*1.2*(1.0 - uCloudy*0.7); a = clamp(0.5 + 0.5*min(sp, 1.0), 0.0, 0.95) * (1.0 - smoothstep(0.35, 1.0, d2)); }
  gl_FragColor = vec4(toScreen(c * (1.0 + uFlash*0.7)), a*vA);
}`;
  function hacerGotas() {
    const T3 = M.THREE, g = new T3.InstancedBufferGeometry(), q = [-1, -1, 1, -1, 1, 1, -1, 1]; g.setAttribute('aQ', new T3.BufferAttribute(new Float32Array(q), 2)); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(12), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const buf = new T3.InstancedInterleavedBuffer(new Float32Array(TOPE * 8), 8, 1); buf.setUsage(T3.DynamicDrawUsage); g.setAttribute('aP', new T3.InterleavedBufferAttribute(buf, 4, 0)); g.setAttribute('aV', new T3.InterleavedBufferAttribute(buf, 4, 4)); g.instanceCount = 0;
    gotas = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: Object.assign({}, M.U, { uHalfH: { value: 400 } }), vertexShader: GOTA_V, fragmentShader: GOTA_F(), transparent: true, depthWrite: false })); gotas.buf = buf; gotas.frustumCulled = false; gotas.renderOrder = 19; gotas.matrixAutoUpdate = false; M.scene.add(gotas);
  }
  const azar = new Float32Array(4096).map(() => Math.random());
  function juntarGotas(dt) {
    const D = gotas.buf.array, { hx, hz, ground } = M.POOL, H = M.SIM.H; n = 0;
    const pon = (x, y, z, vx, vy, vz, id, h, reparte, enX) => { for (let k = 0; k < GOTAS && n < TOPE; k++) { const q = id * 16 + k * 3, r = azar[q & 4095], s = azar[q + 1 & 4095], t = azar[q + 2 & 4095], niebla = !k, ab = niebla ? .6 : 1.6, z1 = (azar[id * 7 + k * 131 & 4095] - .5) * reparte, o = n++ * 8, e = (s - .5) * .035;
      D[o] = x + (r - .5) * h * ab * (enX ? 1 : 0) + (enX ? 0 : z1) + vx * e; D[o + 1] = y + (t - .5) * h * ab + vy * e; D[o + 2] = z + (enX ? z1 : (r - .5) * h * ab) + vz * e; D[o + 3] = niebla ? h * .75 : h * (.04 + .1 * s * s * s); D[o + 4] = vx; D[o + 5] = vy; D[o + 6] = vz; D[o + 7] = niebla ? -id - 1 : id + 1; } };
    for (const E of ejes) { const enX = E === ejes[0], { h, largo } = E, rep = E.ancho / E.cortes * 1.05; for (const s of E.S) { const { f, sup } = s; for (let i = 0; i < f.np; i++) { const X = f.px[i], Y = f.py[i], a = corta(X - 1 | 0, 0, E.celdas - 1); if (Y - 1 < sup[a] + 1 || f.den[(Y | 0) * f.S + (X | 0)] > .45) continue; const p = (X - 1) * h - largo / 2, y = (Y - 1) * h - H, v = f.vx[i] * h, vy = f.vy[i] * h; if (enX) pon(p, y, s.z, v, vy, 0, f.id[i], h, rep, true); else pon(s.z, y, p, 0, vy, v, f.id[i], h, rep, false); } } }
    const g = M.T.gEff; sueltas = sueltas.filter(l => { l.vx += g.x * dt; l.vy += g.y * dt; l.vz += g.z * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; const dentro = Math.abs(l.x) < hx && Math.abs(l.z) < hz; if (l.y < (dentro ? 0 : ground)) return false; pon(l.x, l.y, l.z, l.vx, l.vy, l.vz, l.id, l.h, .3, true); return true; });
    gotas.buf.updateRange.count = n * 8; gotas.buf.needsUpdate = true; gotas.geometry.instanceCount = n;
  }

  const A = {
    get ejes() { return ejes; }, get gotas() { return n; }, get ms() { return media; },
    Fluido: { NOLA: 1 }, ladoMar: () => 30, dirRocas: d => d, altura: () => 0, olaGigante() { },
    monta(m) { M = m; const T3 = M.THREE, v = x => ({ value: x }); pasa = new T3.ShaderMaterial({ uniforms: { tX: v(null), tZ: v(null), tO: v(null), nX: v(new T3.Vector2()), nZ: v(new T3.Vector2()), nO: v(new T3.Vector2()) }, vertexShader: M.SIMV, fragmentShader: FS }); hacerGotas(); },
    escena() {
      ejes.forEach(E => E.tex.dispose()); onda?.tex.dispose(); sueltas = []; __oleaje.SPL.max = 0;          // solo salpica el agua de Trago
      const { SIM } = M, [c, a, b] = FINO[M.S.quality]; ejes = [eje(SIM.Lx, c, a, SIM.Lz), eje(SIM.Lz, Math.round(c * SIM.Lz / SIM.Lx), b, SIM.Lx)]; onda = hacerOnda();
      const u = pasa.uniforms; [['X', ejes[0]], ['Z', ejes[1]]].forEach(([k, E]) => { u['t' + k].value = E.tex; u['n' + k].value.set(E.celdas, E.cortes); }); u.tO.value = onda.tex; u.nO.value.set(onda.W, onda.H);
    },
    paso(dt, toques) {
      if (!(dt > .001)) return;                                                // el primer fotograma llega con dt = 0
      const t0 = performance.now(), { SIM, T } = M;
      for (const [u, v, , m] of toques) if (Math.abs(m) > .03) { const x = (u - .5) * SIM.Lx, z = (.5 - v) * SIM.Lz; golpe(ejes[0], x, z, m * .6); golpe(ejes[1], z, x, m * .6); }
      avanzar(ejes[0], dt, T.gEff.x); avanzar(ejes[1], dt, T.gEff.z); ejes.forEach(E => superficie(E, dt)); pasoOnda(dt, toques); juntarGotas(dt);
      media += (performance.now() - t0 - media) * .05;
      M.quad.material = pasa; M.renderer.setRenderTarget(M.destino); M.renderer.render(M.simScene, M.simCam); M.renderer.setRenderTarget(null);
    },
    dibuja() { gotas.material.uniforms.uHalfH.value = M.renderer.domElement.height / 2; gotas.visible = n > 0; gotas.matrix.copy(M.poolGroup.matrixWorld); gotas.matrixWorldNeedsUpdate = true; },
    texto: () => ejes.reduce((s, E) => s + E.S.reduce((q, c) => q + c.f.np, 0), 0).toLocaleString('es-ES') + ' partículas de Trago',
    apaga() { if (gotas) M.scene.remove(gotas); },
  };
  A.listo = import('../../trago/js/fluido.js').then(m => { Piscina = hacer(m.Fluido); return true; }, e => { console.warn(e); return false; });
  return A;
})();
