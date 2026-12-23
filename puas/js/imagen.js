// Motor de imagen: WebGL2 a pelo. Relieve → luz de estudio → enfoque → revelado.
import * as G from './glsl.js';
import { L, PLATO, COL, BOT } from './mundo.js';

const ESC = { plato: 0, duo: 1, columna: 2, botella: 3 };
export const NIVELES = [
  { esc: .62, M: 384, malla: 192, pasos: 6, ms: 0, bokeh: 14, brillo: 4 },
  { esc: .8, M: 512, malla: 256, pasos: 8, ms: 0, bokeh: 18, brillo: 4 },
  { esc: 1, M: 512, malla: 320, pasos: 10, ms: 2, bokeh: 24, brillo: 5 },
  { esc: 1, M: 768, malla: 384, pasos: 14, ms: 4, bokeh: 32, brillo: 5 },
  { esc: 1.5, M: 768, malla: 448, pasos: 16, ms: 4, bokeh: 40, brillo: 6 },
  { esc: 2, M: 1024, malla: 512, pasos: 18, ms: 4, bokeh: 48, brillo: 6 },
];
export const VARIANTES = {
  negro: { id: 0, f0: [.052, .050, .050], irid: 0, a: [.78, .050, .026], b: [.34, .010, .018], suelo: [.72, .042, .024], sat: 1.04, exp: 1.0 },
  oro: { id: 1, f0: [1.0, .66, .24], irid: 0, a: [.020, .150, .125], b: [.006, .045, .042], suelo: [.016, .125, .105], sat: 1.05, exp: .9 },
  cromo: { id: 2, f0: [.80, .82, .86], irid: 0, a: [.060, .085, .62], b: [.015, .02, .20], suelo: [.045, .065, .52], sat: 1.05, exp: .88 },
  aceite: { id: 3, f0: [.055, .052, .058], irid: 1, a: [.74, .60, .62], b: [.52, .40, .47], suelo: [.70, .57, .60], sat: 1.1, exp: .86 },
};

const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], n: a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); } };

export class Imagen {
  constructor(lienzo, n) {
    this.lz = lienzo; this.n = n;
    const gl = this.gl = lienzo.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('sin-webgl2');
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('sin-float');
    this.maxMS = Math.min(4, ...[gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)?.[0] ?? 0]);
    this.p = {};
    const P = (k, v, f) => { this.p[k] = this._prog(v, f, k); };
    P('toma', G.QUAD, G.TOMA); P('coef', G.QUAD, G.COEF); P('relieve', G.QUAD, G.RELIEVE); P('fondo', G.QUAD, G.FONDO_F);
    P('liq', G.LIQ_V, G.LIQ_F); P('sol', G.LIQ_V, G.SOL_F); P('mesa', G.MESA_V, G.SOL_F); P('gota', G.GOTA_V, G.GOTA_F); P('vidrio', G.VIDRIO_V, G.VIDRIO_F);
    P('baja', G.QUAD, G.BAJA); P('sube', G.QUAD, G.SUBE); P('bokeh', G.QUAD, G.BOKEH); P('final', G.QUAD, G.FINAL); P('suma', G.QUAD, G.SUMA);
    this.vacio = gl.createVertexArray();
    this.tH = this._tex(n, n, gl.R32F, gl.NEAREST); this.tT = this._tex(64, 64, gl.RG32F, gl.NEAREST); this.tC = this._fb(n, n, gl.RGBA16F, gl.NEAREST);
    this.mallas = {}; this.mesa = this._rejilla(160, 200); this._esferas(); this._cubo();
    this.escena = 'plato'; this.variante = 'negro'; this.mezV = null; this.nivel = 3; this.cam = { az: 0, el: .5, zoom: 1, tx: 0, ty: 0 }; this.foco = [0, 0, 6]; this.gotas = new Float32Array(0); this.t = 0;
    this.var = structuredClone(VARIANTES.negro);
    this.nivelar(3);
  }
  _sh(t, s, k) { const gl = this.gl, h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; }
  _prog(v, f, k) {
    const gl = this.gl, p = gl.createProgram(), a = this._sh(gl.VERTEX_SHADER, v), b = this._sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('sombreador ' + k + ': ' + gl.getShaderInfoLog(a) + gl.getShaderInfoLog(b) + gl.getProgramInfoLog(p));
    const u = {}, c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < c; i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  _tex(w, h, f, fil, wrap, lev = 1) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lev, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fil); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lev > 1 ? gl.LINEAR_MIPMAP_LINEAR : fil); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap || gl.CLAMP_TO_EDGE); return t; }
  _fb(w, h, f, fil) { const gl = this.gl, t = this._tex(w, h, f, fil ?? gl.LINEAR), b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b, w, h }; }
  _rejilla(nx, ny) {
    const gl = this.gl, v = new Float32Array((nx + 1) * (ny + 1) * 2), I = new Uint32Array(nx * ny * 6); let k = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { v[k++] = i / nx; v[k++] = j / ny; } k = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if ((i + j) & 1) I.set([a, a + 1, b, a + 1, b + 1, b], k); else I.set([a, a + 1, b + 1, a, b + 1, b], k); k += 6; }
    const o = gl.createVertexArray(); gl.bindVertexArray(o); const B = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const E = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, E); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null); return { o, n: I.length };
  }
  _esferas() {
    const gl = this.gl, v = [], I = [], nx = 28, ny = 18; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = j / ny * Math.PI, b = i / nx * 2 * Math.PI; v.push(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const o = gl.createVertexArray(); gl.bindVertexArray(o); let B = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    this.bG = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bG); gl.bufferData(gl.ARRAY_BUFFER, 64 * 28, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 28, 16); gl.vertexAttribDivisor(2, 1);
    const E = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, E); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW); gl.bindVertexArray(null); this.esf = { o, n: I.length };
  }
  _cubo() { const gl = this.gl, c = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], q = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]], v = []; for (const [a, b, d, e] of q) for (const i of [a, b, d, a, d, e]) v.push(...c[i]); const o = gl.createVertexArray(); gl.bindVertexArray(o); const B = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); this.cubo = o; }

  nivelar(k) { this.nivel = Math.max(0, Math.min(NIVELES.length - 1, k)); this.q = NIVELES[this.nivel]; this._relieveFB(); this.talla(); }
  _relieveFB() {
    const gl = this.gl, M = this.q.M; if (this.R && this.R.M === M) return; if (this.R) { gl.deleteTexture(this.R.a); gl.deleteTexture(this.R.b); gl.deleteFramebuffer(this.R.f); }
    const lev = Math.log2(M) | 0, wrap = gl.REPEAT, a = this._tex(M, M, gl.RGBA16F, gl.LINEAR, wrap, lev), b = this._tex(M, M, gl.RGBA16F, gl.LINEAR, wrap), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); this.R = { a, b, f, M }; this.sucio = true;
  }
  talla(forzada) {
    const lz = this.lz, r = lz.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, this.q.esc), tope = this.nivel > 3 ? 2560 : 1920;
    let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); const k = Math.min(1, tope / Math.max(w, h)); w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
    if (forzada) [w, h] = forzada;
    const ms = Math.min(this.maxMS, forzada ? 4 : this.q.ms), bn = this.q.brillo, clave = [w, h, ms, bn].join();
    if (clave === this.clave) return; this.clave = clave; lz.width = w; lz.height = h; this._buf(w, h, ms, bn);
  }
  _buf(w, h, ms, bn) {
    const gl = this.gl; if (this.B) { for (const f of [this.B.res, this.B.vid, this.B.mit, this.B.bok, ...this.B.br]) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.b); } gl.deleteFramebuffer(this.B.ms); gl.deleteRenderbuffer(this.B.c); gl.deleteRenderbuffer(this.B.d); }
    const msf = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, msf);
    gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.RGBA16F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
    gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), br = []; for (let i = 0, a = w2, b = h2; i < bn; i++) { a = Math.max(1, a >> 1); b = Math.max(1, b >> 1); br.push(this._fb(a, b, gl.RGBA16F)); }
    this.B = { w, h, ms: msf, c, d, res: this._fb(w, h, gl.RGBA16F), vid: this._fb(w, h, gl.RGBA16F), mit: this._fb(w2, h2, gl.RGBA16F), bok: this._fb(w2, h2, gl.RGBA16F), br };
  }

  subir(h, T) {
    const gl = this.gl; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.bindTexture(gl.TEXTURE_2D, this.tH); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.n, this.n, gl.RED, gl.FLOAT, h);
    gl.bindTexture(gl.TEXTURE_2D, this.tT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 64, 64, gl.RG, gl.FLOAT, T); this.sucio = true;
  }
  _uni(pr, d) {
    const gl = this.gl, u = pr.u; gl.useProgram(pr.p); let k = 0;
    for (const n in d) { const l = u[n]; if (l === undefined) continue; const v = d[n];
      if (v && v.tex) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(l, k++); }
      else if (v && v.i !== undefined) gl.uniform1i(l, v.i);
      else if (typeof v === 'number') gl.uniform1f(l, v);
      else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v.length === 18) gl.uniform3fv(l, v); else if (v.length === 24) gl.uniform4fv(l, v); }
  }
  _quad(pr, d, f) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.b : null); gl.viewport(0, 0, f ? f.w : this.lz.width, f ? f.h : this.lz.height); this._uni(pr, d); gl.bindVertexArray(this.vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  _relieve() {
    if (!this.sucio) return; this.sucio = false; const gl = this.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    this._quad(this.p.coef, { uH: { tex: this.tH }, uAfila: .16, uN: { i: this.n }, uPer: { i: this.escena === 'columna' ? 1 : 0 } }, this.tC);
    this._quad(this.p.relieve, { uC: { tex: this.tC.t }, uT: { tex: this.tT }, uL: L, uMin: .34, uPunta: [3.9, 2.9, .14, .55] }, { b: this.R.f, w: this.R.M, h: this.R.M });
    gl.bindTexture(gl.TEXTURE_2D, this.R.a); gl.generateMipmap(gl.TEXTURE_2D);
  }

  // Encuadre de cada escena. `lente`: desplazamiento de la cámara en su plano (para el enfoque real de la foto)
  camara(lente = [0, 0], dt = 0) {
    const asp = this.lz.width / this.lz.height, c = this.cam, e = this.escena, alto = asp < .85;
    let mira, el, az, dist, fov, apert;
    if (e === 'columna') { mira = [0, 0, 33]; el = .30 + (c.el - .5) * .9; az = c.az; fov = .44; dist = (alto ? 205 : 190) * Math.max(1, .62 / asp * 1.0); apert = 1; }
    else if (e === 'botella') { mira = [0, -8, alto ? 47 : 43]; el = .05 + (c.el - .5) * .5; az = Math.max(-.7, Math.min(.7, c.az)); fov = .40; dist = 385 * Math.max(1, .50 / asp); apert = .8; }
    else { mira = [0, 0, 1]; el = (alto ? .70 : .40) + (c.el - .5); az = c.az; fov = .40; dist = (alto ? 200 : 178) * Math.max(1, Math.min(1.5, .74 / asp)); apert = 1; }
    el = Math.max(e === 'botella' ? -.05 : .12, Math.min(1.5, el)); const z = c.zoom;
    dist /= z; const cerca = Math.min(1, Math.max(0, (z - 1) / 1.2)); const f = this.foco;
    if (e !== 'botella' && e !== 'columna') { mira = [f[0] * cerca * .85, f[1] * cerca * .85, 1 + cerca * f[2] * .35]; el = Math.max(.12, el - cerca * .16); } else mira = mira.map((v, i) => v + (f[i] - v) * cerca * .7);
    const d = [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)];
    let ojo = [mira[0] + d[0] * dist, mira[1] + d[1] * dist, mira[2] + d[2] * dist];
    const zc = v3.n(d), xc = v3.n(v3.cr([0, 0, 1], zc)), yc = v3.cr(zc, xc);
    const df = Math.max(10, v3.dot(v3.sub(ojo, f), zc)); // distancia al plano enfocado
    // `lente` desplaza el ojo y corrige la proyección para que el plano enfocado no se mueva
    ojo = ojo.map((v, i) => v + xc[i] * lente[0] + yc[i] * lente[1]);
    const n = 8, F = 2600, t = Math.tan(fov / 2), sx = 1 / (t * asp), sy = 1 / t, ox = lente[0] / df * sx, oy = lente[1] / df * sy;
    const V = [xc[0], yc[0], zc[0], 0, xc[1], yc[1], zc[1], 0, xc[2], yc[2], zc[2], 0, -v3.dot(xc, ojo), -v3.dot(yc, ojo), -v3.dot(zc, ojo), 1];
    const subir = e === 'plato' || e === 'duo' ? (alto ? .0 : -.02) : 0;
    const Pm = [sx, 0, 0, 0, 0, sy, 0, 0, -ox, -oy + subir, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0], M = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += Pm[k * 4 + j] * V[i * 4 + k]; M[i * 4 + j] = s; }
    this.C = { M, ojo, df, xc, yc, zc, sx, sy, subir, dist, cerca, apert, fov };
    return this.C;
  }
  _luces() {
    // [centro, semieje u, semieje v, intensidad, tinte, suavidad]. La normal es u×v; brillan por las dos caras
    const e = this.escena, m = this.var.id === 1 || this.var.id === 2 ? .5 : 1.3;
    const l = e === 'botella' ? [
      [[-105, -150, 90], [10, -7, 0], [0, 0, 95], 15, [1, .97, .93], .12], [[120, -120, 70], [14, 14, 0], [0, 0, 80], 9, [.93, .97, 1], .2],
      [[0, -30, 230], [95, 0, 0], [0, 45, 0], 7, [1, 1, 1], .3], [[20, -190, 160], [40, 0, 0], [0, 14, 18], 5, [1, .98, .95], .3], null, null,
    ] : e === 'columna' ? [
      [[-150, -95, 70], [13, -20, 0], [0, 0, 110], 17, [1, .97, .93], .12], [[150, -30, 80], [5, 26, 0], [0, 0, 100], 12, [.93, .97, 1], .15],
      [[0, 60, 210], [120, 0, 0], [0, 50, 26], 7, [1, 1, 1], .25], [[-40, 170, 90], [70, 14, 0], [0, 0, 70], 5, [1, .95, .9], .3], [[40, -210, 130], [9, 2, 0], [0, 0, 70], 8, [1, .98, .96], .25], null,
    ] : [
      [[0, 175, 112], [128, 0, 0], [0, 9, 17], 17, [1, .985, .96], .16],            // gran ventana trasera: el filo de luz de cada púa
      [[-150, 40, 78], [12, 95, 0], [-6, 0, 24], 17, [1, .95, .88], .14],             // tira larga izquierda
      [[155, 20, 74], [-6, 100, 0], [6, 0, 20], 12, [.90, .96, 1], .16],              // tira larga derecha, fría
      [[-20, 10, 235], [50, 12, 0], [-5, 20, 0], 6, [1, 1, 1], .3],               // cenital suave
      [[-118, -150, 62], [9, -7, 0], [0, 0, 62], 13, [1, .97, .93], .2],                 // dos tiras altas delante: la línea larga que baja por cada púa
      [[132, -120, 58], [8, 9, 0], [0, 0, 52], 8, [.92, .96, 1], .22],
    ];
    const C = new Float32Array(18), U = new Float32Array(18), V = new Float32Array(18), I = new Float32Array(24), ca = Math.cos(this.cam.az * .55), sa = Math.sin(this.cam.az * .55), g = (v, giro) => giro ? [v[0] * ca - v[1] * sa, v[0] * sa + v[1] * ca, v[2]] : v;
    l.forEach((q, i) => { if (!q) { C.set([0, 0, -9999], i * 3); U.set([1, 0, 0], i * 3); V.set([0, 1, 0], i * 3); return; } C.set(g(q[0], 1), i * 3); U.set(g(q[1], 1), i * 3); V.set(g(q[2], 1), i * 3); I.set([q[4][0] * q[3] * m, q[4][1] * q[3] * m, q[4][2] * q[3] * m, q[5]], i * 4); });
    return { uLC: C, uLU: U, uLV: V, uLI: I };
  }
  _comunes(C) {
    const e = this.escena, v = this.var, q0 = 7 * Math.PI / 4, R0 = L / (2 * Math.PI);
    const pl = e === 'columna' ? [R0 * .8 + 7 + COL.v0 - 2.4 - q0, 3, -1.6, 0] : e === 'botella' ? [-20, 0, -9.2, 0] : [PLATO.r, PLATO.borde, PLATO.fuera, 0];
    return { uR0: { tex: this.R.a }, uR1: { tex: this.R.b }, uEsc: { i: ESC[e] }, uL: L, uOjo: C.ojo, uPV: C.M, uCoc: [this.fDof * C.apert * (1.3 + 1.6 * C.cerca), C.df], ...this._luces(), uFA: v.a, uFB: v.b, uSuelo: v.suelo,
      uCol: e === 'botella' ? [BOT.y0, 0, 0, 0] : [COL.v0, COL.alto, COL.estrecha, COL.paso], uTiempo: this.t, uPlato: pl, uPasos: { i: this.fPasos || this.q.pasos }, uVar: { i: v.id }, uDesde: { i: 0 }, uPix: 2 * Math.tan(C.fov / 2) / this.B.h, uF0: v.f0, uIrid: v.irid, uAmb: v.id === 0 ? .30 : v.id === 3 ? .34 : .62,
      uLente: [1 / this.B.w, 1 / this.B.h, this.B.w / this.B.h, 0], uBot: [(BOT.x1 - BOT.x0) / 2, 0, BOT.y1 - BOT.y0, 0], uRad: e === 'columna' ? [pl[0] - .3, 1500] : [0, 1500] };
  }
  _malla() { const k = this.fMalla || this.q.malla; return this.mallas[k] ||= this._rejilla(k, k); }
  _escena(C) {
    const gl = this.gl, B = this.B, U = this._comunes(C), e = this.escena; this._relieve();
    gl.bindFramebuffer(gl.FRAMEBUFFER, B.ms); gl.viewport(0, 0, B.w, B.h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    this._uni(this.p.fondo, U); gl.bindVertexArray(this.vacio); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const M = this._malla(), pinta = (p, m, x) => { this._uni(p, { ...U, ...x }); gl.bindVertexArray(m.o); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); };
    pinta(this.p.liq, M, { uSolido: { i: 0 } });
    if (e === 'columna') pinta(this.p.sol, M, { uSolido: { i: 1 } });
    pinta(this.p.mesa, this.mesa, { uDesde: { i: 1 } });
    const ng = Math.min(64, this.gotas.length / 7);
    if (ng) { const d = new Float32Array(ng * 7); for (let i = 0; i < ng; i++) { const g = this.gotas, o = i * 7; d.set([g[o], g[o + 1], g[o + 2], Math.cbrt(g[o + 6] * .2387), g[o + 3], g[o + 4], g[o + 5]], o); }
      this._uni(this.p.gota, U); gl.bindVertexArray(this.esf.o); gl.bindBuffer(gl.ARRAY_BUFFER, this.bG); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); gl.drawElementsInstanced(gl.TRIANGLES, this.esf.n, gl.UNSIGNED_SHORT, 0, ng); }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, B.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, B.res.b); gl.blitFramebuffer(0, 0, B.w, B.h, 0, 0, B.w, B.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); let sal = B.res;
    if (e === 'botella') { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, B.res.b); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, B.vid.b); gl.blitFramebuffer(0, 0, B.w, B.h, 0, 0, B.w, B.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.vid.b); gl.viewport(0, 0, B.w, B.h); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); this._uni(this.p.vidrio, { uEscena: { tex: B.res.t }, ...U }); gl.bindVertexArray(this.cubo); gl.drawArrays(gl.TRIANGLES, 0, 36); gl.disable(gl.CULL_FACE); sal = B.vid; }
    return sal;
  }
  _revela(src, dof, destino) {
    const gl = this.gl, B = this.B, v = this.var; gl.disable(gl.DEPTH_TEST);
    this._quad(this.p.baja, { uS: { tex: src.t }, uPx: [1 / B.w, 1 / B.h], uU: 0 }, B.mit);
    if (dof) this._quad(this.p.bokeh, { uS: { tex: B.mit.t }, uPx: [1 / B.mit.w, 1 / B.mit.h], uRad: B.mit.h * .020, uM: { i: this.q.bokeh } }, B.bok);
    let a = dof ? B.bok : B.mit; B.br.forEach((f, i) => { this._quad(this.p.baja, { uS: { tex: a.t }, uPx: [1 / a.w, 1 / a.h], uU: i ? 0 : 1.15 }, f); a = f; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = B.br.length - 1; i > 0; i--) this._quad(this.p.sube, { uS: { tex: B.br[i].t }, uPx: [1 / B.br[i].w, 1 / B.br[i].h], uK: .85 }, B.br[i - 1]); gl.disable(gl.BLEND);
    this._quad(this.p.final, { uS: { tex: src.t }, uB: { tex: B.bok.t }, uG: { tex: B.br[0].t }, uAj: [v.exp, .055, .42, v.sat], uTam: [B.w, B.h], uSem: (this.t * 7.13) % 1, uDof: dof ? 1 : 0 }, destino || null);
  }
  pinta(dt) {
    const o = VARIANTES[this.variante], v = this.var, k = 1 - Math.exp(-dt * 5); v.id = o.id; for (const c of ['f0', 'a', 'b', 'suelo']) v[c] = v[c].map((x, i) => x + (o[c][i] - x) * k); for (const c of ['irid', 'sat', 'exp']) v[c] += (o[c] - v[c]) * k;
    this.t += dt; this.talla(); this.fDof = 1; const C = this.camara(); this._revela(this._escena(C), true);
  }

  // Foto: muchas tomas moviendo el ojo por la apertura de la lente. El desenfoque es el de verdad.
  // Las tomas van en orden repartido: si la gráfica es lenta, se corta a los 20 s con las que haya
  async foto(tomas, lado, avance) {
    const gl = this.gl, a = this.lz.width / this.lz.height, max = Math.min(lado, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)); const w = a > 1 ? max : Math.round(max * a), h = a > 1 ? Math.round(max / a) : max;
    const prev = this.q; this.q = { ...prev, M: 1024 }; this.fPasos = 26; this.fMalla = 640; this._relieveFB(); this.talla([w, h]); this.fDof = 0;
    const ac = this._fb(w, h, gl.RGBA16F); gl.bindFramebuffer(gl.FRAMEBUFFER, ac.b); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const t0 = performance.now(); let hechas = 0, seran = tomas; const un = new Float32Array(4), C0 = this.camara(), ap = C0.df * (this.escena === 'botella' ? .012 : .020) * (.8 + .5 * C0.cerca);
    for (let i = 0; i < tomas; i++) {
      const r = Math.sqrt((i * .6180339887 + .5) % 1) * ap, t = i * 2.39996; const C = this.camara([Math.cos(t) * r, Math.sin(t) * r]);
      C.M[8] += 0; const jx = ((i * .7548776662) % 1 - .5) * 2 / w, jy = ((i * .5698402910) % 1 - .5) * 2 / h; for (let k = 0; k < 4; k++) { C.M[k * 4] += jx * C.M[k * 4 + 3]; C.M[k * 4 + 1] += jy * C.M[k * 4 + 3]; }
      if (i === 4) seran = Math.max(8, Math.min(tomas, 20000 / ((performance.now() - t0) / 4)));   // cuántas dará tiempo a hacer
      this.fDof = 1.6 * ap / C0.df / .020 * C0.sy / 2 / Math.sqrt(seran) / (C0.apert * (1.3 + 1.6 * C0.cerca)); const s = this._escena(C);
      const B = this.B; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); this._quad(this.p.baja, { uS: { tex: s.t }, uPx: [1 / w, 1 / h], uU: 0 }, B.mit); this._quad(this.p.bokeh, { uS: { tex: B.mit.t }, uPx: [1 / B.mit.w, 1 / B.mit.h], uRad: B.mit.h * .020, uM: { i: 20 } }, B.bok);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); this._quad(this.p.toma, { uS: { tex: s.t }, uB: { tex: B.bok.t }, uTam: [w, h] }, ac); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, ac.b);
      hechas++; if (i % 2) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, un);   // espera de verdad a la gráfica
      if (hechas >= 8 && performance.now() - t0 > 20000) break;
      if (i % 3 === 2) { avance?.(Math.max(i / tomas, (performance.now() - t0) / 20000)); gl.flush(); await new Promise(f => setTimeout(f, 0)); }
    }
    const md = this._fb(w, h, gl.RGBA16F); this._quad(this.p.suma, { uS: { tex: ac.t }, uK: 1 / hechas }, md); this._revela(md, false); gl.deleteTexture(md.t); gl.deleteFramebuffer(md.b); const blob = await new Promise(f => this.lz.toBlob(f, 'image/png'));
    gl.deleteTexture(ac.t); gl.deleteFramebuffer(ac.b); this.q = prev; this.fPasos = this.fMalla = 0; this._relieveFB(); this.clave = ''; this.talla(); this.pinta(0);
    return { blob, w, h };
  }

  // Del dedo (coordenadas 0–1 de pantalla) a la carta donde vive el líquido
  toca(x, y) {
    const C = this.C || this.camara(), e = this.escena, nx = (x * 2 - 1) / C.sx, ny = (1 - y * 2 + C.subir) / C.sy;
    const d = v3.n([0, 1, 2].map(i => C.xc[i] * nx + C.yc[i] * ny - C.zc[i])), o = C.ojo, R0 = L / (2 * Math.PI);
    if (e === 'botella') { const t = -o[1] / d[1]; const p = [o[0] + d[0] * t, o[2] + d[2] * t]; return t > 0 ? { x: p[0] + L / 2, y: p[1] + BOT.y0, dentro: Math.abs(p[0]) < 40 && p[1] > -8 && p[1] < 100 } : null; }
    if (e === 'columna') {
      const Rb = R0 * .8, A = d[0] ** 2 + d[1] ** 2; let r = Rb * .85; for (let k = 0; k < 4; k++) { const b = o[0] * d[0] + o[1] * d[1], c = o[0] ** 2 + o[1] ** 2 - r * r, D = b * b - A * c; if (D < 0) break; const t = (-b - Math.sqrt(D)) / A, z = o[2] + d[2] * t; if (z < 6 || z > 82) break; const s = z - 7 + 5.5; const rn = Rb * (1 - COL.estrecha * Math.pow(Math.max(0, (s - 5.5) / (COL.alto - 5.5)), 1.15)); if (k === 3) { let a = Math.atan2(o[1] + d[1] * t, o[0] + d[0] * t); if (a < 0) a += 2 * Math.PI; return { x: a * R0, y: COL.v0 + s, dentro: true }; } r = rn + 1; }
    }
    if (d[2] >= -.01) return null; const t = (2 - o[2]) / d[2], p = [o[0] + d[0] * t, o[1] + d[1] * t], r = Math.hypot(...p);
    if (e === 'columna') { let a = Math.atan2(p[1], p[0]); if (a < 0) a += 2 * Math.PI; return { x: a * R0, y: Math.max(4, COL.v0 - 5.5 - (r - R0 * .8 - 7)), dentro: r < 56 }; }
    return { x: Math.min(L - 3, Math.max(3, p[0] + L / 2)), y: Math.min(L - 3, Math.max(3, p[1] + L / 2)), dentro: r < PLATO.r + 14 };
  }
  // Y al revés: de la carta al mundo (para el enfoque) y a la pantalla
  mundo(x, y, h) {
    const e = this.escena, R0 = L / (2 * Math.PI); if (e === 'botella') return [x - L / 2, -h, y - BOT.y0];
    if (e === 'columna') { const s = y - COL.v0, a = x / R0, r = s < -5.5 ? R0 * .8 + 7 - 5.5 - s : R0 * .8 * (1 - COL.estrecha * Math.max(0, s / COL.alto)) + h * .7; return [Math.cos(a) * r, Math.sin(a) * r, s < -5.5 ? h * .6 : Math.max(2, s + 1.5)]; }
    return [x - L / 2, y - L / 2, h];
  }
  pantalla(p) { const m = this.C.M, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5, .5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5]; }
}
