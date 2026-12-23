// Dibuja la maqueta con WebGL2, sin bibliotecas.
import * as G from './glsl.js';
import * as F from './formas.js';
import { mira, orto, por, norma, aplica } from './mat.js';
import { azar } from './azar.js';

const N = 256;
export const NIVELES = [
  { nombre: 'ligera', malla: 192, fino: 256, sombra: 1024, pcf: 4, dof: 0, msaa: 0, arboles: 2200, pixeles: 0.75e6 },
  { nombre: 'media', malla: 256, fino: 384, sombra: 1536, pcf: 6, dof: 8, msaa: 2, arboles: 4500, pixeles: 1.3e6 },
  { nombre: 'alta', malla: 384, fino: 512, sombra: 2048, pcf: 10, dof: 16, msaa: 4, arboles: 9000, pixeles: 2.4e6 },
  { nombre: 'muy alta', malla: 512, fino: 768, sombra: 3072, pcf: 16, dof: 28, msaa: 4, arboles: 14000, pixeles: 4.2e6 },
];
// Paletas de estratos: [blandas], [duras]
const PALETA = {
  montana: [[[196, 158, 112], [178, 128, 88], [205, 178, 138], [160, 120, 92]], [[104, 92, 84], [122, 104, 90], [88, 82, 80]]],
  volcan: [[[142, 74, 52], [120, 84, 66], [158, 104, 70], [96, 70, 62]], [[62, 58, 60], [78, 70, 68], [50, 48, 52]]],
  meseta: [[[204, 122, 74], [222, 160, 104], [186, 98, 62], [232, 188, 138]], [[134, 72, 50], [118, 66, 50], [150, 92, 66]]],
  isla: [[[214, 190, 146], [190, 160, 118], [224, 206, 170], [172, 140, 104]], [[112, 104, 96], [128, 116, 100], [96, 92, 90]]],
  azar: [[[200, 148, 98], [172, 118, 84], [216, 178, 130], [152, 112, 90]], [[108, 84, 74], [92, 80, 78], [126, 98, 80]]],
};
const lin = (c) => Math.pow(c / 255, 2.2) * 255;

export class Pintor {
  constructor(lienzo, nivel) {
    this.lienzo = lienzo;
    const gl = this.gl = lienzo.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('sin webgl2');
    this.half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    if (!this.half) throw new Error('sin texturas de media precisión');
    gl.getExtension('OES_texture_float_linear');
    this.vaciaVAO = gl.createVertexArray();
    const crudo = () => this.tex(N, N, gl.RGBA32F, gl.NEAREST);
    this.tA = crudo(); this.tA0 = crudo(); this.tB = crudo(); this.tC = crudo();
    this.tCapas = this.tex(2048, 1, gl.RGBA8, gl.LINEAR); this.tR = this.ruido();
    this.tPlaca = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tPlaca); gl.texStorage2D(gl.TEXTURE_2D, 8, gl.RGBA8, 1024, 72);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    this.w1 = this.fbo(N, N, 1); this.t1 = this.fbo(N, N, 2);
    this.mueble = this.malla(F.mueble());
    this.formas = {};
    for (const n of ['redondo', 'conifera', 'casa', 'iglesia', 'puente', 'piedra']) this.formas[n] = this.instancias(F[n]());
    this.formas.presa = null; this.sello = '';
    this.sucia = 1; this.primera = 1;
    this.nivel = -1; this.ponNivel(nivel);
    this.sol = norma([-0.72, 0.5, 0.42]);
    this.mundoDatos = { mar: -1, tipo: 'montana', cotaNieve: 1e9 };
    this.error = null;
  }

  // ---------- Utilidades ----------
  tex(w, h, fmt, filtro, envuelve) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
    const e = envuelve ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, e); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, e);
    return t;
  }
  fbo(w, h, n) {
    const gl = this.gl, f = gl.createFramebuffer(), t = []; for (let i = 0; i < n; i++) t.push(this.tex(w, h, gl.RGBA16F, gl.LINEAR));
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0));
    gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) this.error = 'fbo';
    return { f, t, w, h, borra: () => { gl.deleteFramebuffer(f); t.forEach((x) => gl.deleteTexture(x)); } };
  }
  programa(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h) + '\n' + s.split('\n').map((l, i) => `${i + 1}: ${l}`).slice(0, 80).join('\n'));
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); let ud = 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name), sam = a.type === gl.SAMPLER_2D || a.type === gl.SAMPLER_2D_SHADOW; u[a.name] = { l, t: a.type, ud: sam ? ud++ : -1 }; }
    return { p, u };
  }
  usa(pr, vals) {
    const gl = this.gl; gl.useProgram(pr.p);
    for (const k in pr.u) {
      const u = pr.u[k], v = vals[k] ?? this.com[k]; if (v === undefined) continue;
      switch (u.t) {
        case gl.FLOAT: gl.uniform1f(u.l, v); break;
        case gl.INT: gl.uniform1i(u.l, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break;
        default: gl.activeTexture(gl.TEXTURE0 + u.ud); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.l, u.ud);
      }
    }
  }
  malla(d) {
    const gl = this.gl, va = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    return { va, b, n: d.length / 7 };
  }
  instancias(d) {
    const gl = this.gl, m = this.malla(d); m.ib = gl.createBuffer(); m.k = 0; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib);
    for (const [i, o] of [[2, 0], [3, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1); }
    return m;
  }
  ponInstancias(nombre, datos) { const gl = this.gl, m = this.formas[nombre]; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, datos, gl.DYNAMIC_DRAW); m.k = datos.length / 8; }
  ponPresas(lista, suelo) {
    const sello = JSON.stringify(lista.map((p) => [p.id, p.entera])); if (sello === this.sello) return; this.sello = sello;
    const d = F.presas(lista, suelo), gl = this.gl;
    if (this.formas.presa) { gl.deleteVertexArray(this.formas.presa.va); gl.deleteBuffer(this.formas.presa.b); }
    this.formas.presa = d.length ? this.instancias(d) : null;
    if (d.length) this.ponInstancias('presa', new Float32Array([0, 0, 0, 0, 1, 1, 1, 0]));
  }
  ruido() {
    const gl = this.gl, M = 256, d = new Uint8Array(M * M * 4), r = azar(4242);
    for (let c = 0; c < 4; c++) {
      const a = new Float32Array(M * M); let amp = 1;
      for (let g = 8; g <= 128; g *= 2) {
        const v = new Float32Array(g * g).map(() => r());
        for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
          const fx = x / M * g, fy = y / M * g, i = fx | 0, j = fy | 0, u = fx - i, w = fy - j, su = u * u * (3 - 2 * u), sw = w * w * (3 - 2 * w), i1 = (i + 1) % g, j1 = (j + 1) % g;
          a[y * M + x] += amp * ((v[j * g + i] * (1 - su) + v[j * g + i1] * su) * (1 - sw) + (v[j1 * g + i] * (1 - su) + v[j1 * g + i1] * su) * sw);
        }
        amp *= 0.55;
      }
      let mi = 1e9, ma = -1e9; for (const x of a) { if (x < mi) mi = x; if (x > ma) ma = x; }
      for (let i = 0; i < a.length; i++) { const t = (a[i] - mi) / (ma - mi); d[i * 4 + c] = Math.max(0, Math.min(255, (0.5 + (t - 0.5) * 1.25) * 255)); }
    }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, M, M, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }

  // ---------- Calidad ----------
  ponNivel(n) {
    if (n === this.nivel) return;
    const gl = this.gl, q = this.q = NIVELES[n]; this.nivel = n;
    this.n2?.borra(); this.w2?.borra(); this.n2 = this.fbo(q.fino, q.fino, 1); this.w2 = this.fbo(q.fino, q.fino, 2);
    if (this.tS) { gl.deleteTexture(this.tS); gl.deleteFramebuffer(this.fS); }
    this.tS = this.tex(q.sombra, q.sombra, gl.DEPTH_COMPONENT24, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.fS = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tS, 0); gl.drawBuffers([gl.NONE]);
    if (!this.pr) this.pr = { agua1: this.programa(G.quad, G.agua1), tierra1: this.programa(G.quad, G.tierra1), relieve2: this.programa(G.quad, G.relieve2), agua2: this.programa(G.quad, G.agua2), sT: this.programa(G.terrenoV, G.sombraTF), sP: this.programa(G.paredV, G.sombraTF), sC: this.programa(G.cosaV, G.sombraF), sM: this.programa(G.mesaV, G.sombraF), lluvia: this.programa(G.lluviaV, G.lluviaF) };
    Object.assign(this.pr, { terreno: this.programa(G.terrenoV, G.terrenoF(q)), pared: this.programa(G.paredV, G.paredF(q)), agua: this.programa(G.aguaV, G.aguaF(q)), cosa: this.programa(G.cosaV, G.cosaF(q)), mesa: this.programa(G.mesaV, G.mesaF(q)), final: this.programa(G.quad, G.final(q)) });
    // Rejilla y tiras
    const m = q.malla, v = new Float32Array((m + 1) * (m + 1) * 2), ix = new Uint32Array(m * m * 6); let k = 0;
    for (let y = 0; y <= m; y++) for (let x = 0; x <= m; x++) { v[k++] = x / m; v[k++] = y / m; }
    k = 0; for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const a = y * (m + 1) + x; ix[k++] = a; ix[k++] = a + m + 1; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = a + m + 1; ix[k++] = a + m + 2; }
    const crea = (d, i) => { const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); if (i) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW); } gl.bindVertexArray(null); return va; };
    this.rej = { va: crea(v, ix), n: ix.length };
    const t = new Float32Array((m + 1) * 4); for (let i = 0; i <= m; i++) { t[i * 4] = i / m; t[i * 4 + 1] = 0; t[i * 4 + 2] = i / m; t[i * 4 + 3] = 1; }
    this.tira = { va: crea(t), n: (m + 1) * 2 };
    this.gota ||= { va: crea(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])) };
    this.ancho = 0; this.sucia = 1;
  }
  tamano(w, h) {
    const gl = this.gl; w = Math.max(2, w | 0); h = Math.max(2, h | 0); if (w === this.ancho && h === this.alto) return;
    this.ancho = w; this.alto = h; this.lienzo.width = w; this.lienzo.height = h;
    if (this.fE) { gl.deleteFramebuffer(this.fE); gl.deleteFramebuffer(this.fR); gl.deleteRenderbuffer(this.rC); gl.deleteRenderbuffer(this.rD); gl.deleteTexture(this.tE); }
    const s = Math.min(this.q.msaa, gl.getParameter(gl.MAX_SAMPLES));
    this.tE = this.tex(w, h, gl.RGBA8, gl.LINEAR); this.fR = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tE, 0);
    this.fE = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fE);
    this.rC = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rC); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rC);
    this.rD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rD); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rD);
  }

  // ---------- Datos ----------
  mundo(m) {
    this.mundoDatos = m; const gl = this.gl, d = new Uint8Array(2048 * 4), [bl, du] = PALETA[m.tipo], cs = m.estratos;
    let i = 0, techo = cs[0].grosor, base = 0;
    for (let k = 0; k < 2048; k++) {
      const u = k / 2048 * 400; while (u > techo) { base = techo; i = (i + 1) % cs.length; techo += cs[i].grosor; }
      const c = cs[i], pal = c.dureza > 0.5 ? du : bl, a = pal[(c.tono * pal.length) | 0], b = pal[((c.tono * 7.3) % 1 * pal.length) | 0], t = 0.25 * Math.sin((u - base) * 1.3 + c.tono * 9) + 0.25;
      const bor = Math.min(1, 0.72 + Math.min(u - base, techo - u) * 0.9);
      for (let q = 0; q < 3; q++) d[k * 4 + q] = lin(a[q] * (1 - t) + b[q] * t) * bor;
      d[k * 4 + 3] = c.dureza * 255;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tCapas); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2048, 1, gl.RGBA, gl.UNSIGNED_BYTE, d);
    this.primera = 1; this.sello = '';
  }
  placa(lienzo) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tPlaca); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 72, gl.RGBA, gl.UNSIGNED_BYTE, lienzo); gl.generateMipmap(gl.TEXTURE_2D); }
  recibe(A, B, C, salto) {
    const gl = this.gl, sube = (t, d) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, d); };
    [this.tA0, this.tA] = [this.tA, this.tA0]; sube(this.tA, A);
    if (this.primera || salto) sube(this.tA0, A);
    if (B) { sube(this.tB, B); sube(this.tC, C); this.sucia = 1; }
    this.primera = 0;
  }

  // ---------- Pintar ----------
  tri() { const gl = this.gl; gl.bindVertexArray(this.vaciaVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  prepara(mez) {
    const gl = this.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const a = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); };
    this.com = { tA: this.tA, tA0: this.tA0, uMez: mez, tB: this.tB, tC: this.tC, tR: this.tR };
    if (this.sucia) { a(this.t1); this.usa(this.pr.tierra1, {}); this.tri(); }
    if (this.sucia || mez < 1) { a(this.n2); this.usa(this.pr.relieve2, {}); this.tri(); }
    a(this.w1); this.usa(this.pr.agua1, {}); this.tri();
    a(this.w2); this.usa(this.pr.agua2, { tW: this.w1.t[0] }); this.tri();
    this.sucia = 0;
  }
  bloque(prT, prP, prC, extra) {
    const gl = this.gl, abierta = this.com.uSepara > 0.0005, partes = abierta ? [1, 2] : [0];
    for (const uParte of partes) {
      if (prT) { this.usa(prT, { ...extra, uParte }); gl.bindVertexArray(this.rej.va); gl.drawElements(gl.TRIANGLES, this.rej.n, gl.UNSIGNED_INT, 0); }
      this.paredes(prP, { ...extra, uAgua: 0 }, uParte);
    }
    if (prC) { this.usa(prC, extra); for (const k in this.formas) { const m = this.formas[k]; if (m && m.k) { gl.bindVertexArray(m.va); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.k); } } }
  }
  paredes(pr, extra, uParte) {
    const gl = this.gl; gl.bindVertexArray(this.tira.va);
    const tira = (t, c) => { this.usa(pr, { ...extra, uTramo: t, uCara: c, uFondo: F.FONDO, uParte }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.tira.n); };
    tira([0, N, N, N], [0, 0, 1]); tira([N, 0, 0, 0], [0, 0, -1]); tira([N, N, N, 0], [1, 0, 0]); tira([0, 0, 0, N], [-1, 0, 0]);
    if (uParte) for (const s of [-1, 1]) {
      const [cx, cz, a, m] = this.com.uTarta, g = a + s * m, dx = Math.cos(g), dz = Math.sin(g);
      let l = 1e9; if (dx > 1e-6) l = Math.min(l, (N - cx) / dx); if (dx < -1e-6) l = Math.min(l, -cx / dx); if (dz > 1e-6) l = Math.min(l, (N - cz) / dz); if (dz < -1e-6) l = Math.min(l, -cz / dz);
      // la cara de la porción mira hacia fuera de ella; la del resto, al revés
      const f = (uParte === 1 ? 1 : -1) * s; tira([cx, cz, cx + dx * l, cz + dz * l], [-dz * f, 0, dx * f]);
    }
  }

  /** @param cam {ojo, vp}  @param e estado visual */
  pinta(cam, e) {
    const gl = this.gl, q = this.q;
    this.prepara(e.mez);
    const R = 200 + 150 * Math.min(1, e.separa * 4), c = [128 + e.mov[0] * 0.4, 26, 128 + e.mov[1] * 0.4], sol = this.sol;
    const L = mira([c[0] + sol[0] * 400, c[1] + sol[1] * 400, c[2] + sol[2] * 400], c), SM = por(orto(R, 60, 760), L);
    const md = this.mundoDatos;
    Object.assign(this.com, {
      uVP: SM, uSol: sol, uOjo: cam.ojo, uSombraM: SM, tSombra: this.tS, uTexelS: 1 / q.sombra, uTormenta: e.tormenta, uFlash: e.flash, uMapa: e.mapa, uFoco: [cam.foco, e.mapa > 0.5 ? 0 : 0.95],
      uTarta: e.tarta, uSepara: e.separa, uMov: e.mov, uParte: 0, tCapas: this.tCapas, tN: this.n2.t[0], tW2: this.w2.t[0], tV2: this.w2.t[1], tT: this.t1.t[0], tO: this.t1.t[1],
      uTiempo: e.tiempo, uCotaNieve: md.cotaNieve, uMar: md.mar, uPincel: e.pincel || [0, 0, 0, 0], uTrazo: e.trazo || [-1, 0, 0, 0], uLluvia: e.lluvia, uPlaca: [128, -18, 76, 5.2], tPlaca: this.tPlaca,
    });
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    // Sombras
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fS); gl.viewport(0, 0, q.sombra, q.sombra); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    this.bloque(this.pr.sT, this.pr.sP, this.pr.sC, {});
    this.usa(this.pr.sM, {}); gl.bindVertexArray(this.mueble.va); gl.drawArrays(gl.TRIANGLES, 0, this.mueble.n - 6);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
    // Escena
    this.com.uVP = cam.vp;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fE); gl.viewport(0, 0, this.ancho, this.alto); gl.clearColor(0.06, 0.045, 0.038, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.bloque(this.pr.terreno, this.pr.pared, this.pr.cosa, {});
    this.usa(this.pr.mesa, {}); gl.bindVertexArray(this.mueble.va); gl.drawArrays(gl.TRIANGLES, 0, this.mueble.n);
    for (const p of this.com.uSepara > 0.0005 ? [1, 2] : [0]) this.paredes(this.pr.pared, { uAgua: 1 }, p);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
    for (const uParte of this.com.uSepara > 0.0005 ? [1, 2] : [0]) { this.usa(this.pr.agua, { uParte }); gl.bindVertexArray(this.rej.va); gl.drawElements(gl.TRIANGLES, this.rej.n, gl.UNSIGNED_INT, 0); }
    if (e.lluvia > 0.02 && e.mapa < 0.9) { this.usa(this.pr.lluvia, { uCuanta: e.lluvia * (1 - e.mapa), uDer: norma([cam.ojo[2] - 128, 0, 128 - cam.ojo[0]]) }); gl.bindVertexArray(this.gota.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (900 + 3200 * e.lluvia) | 0); }
    gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fE); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fR); gl.blitFramebuffer(0, 0, this.ancho, this.alto, 0, 0, this.ancho, this.alto, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.ancho, this.alto);
    this.usa(this.pr.final, { tS: this.tE, uPx: [1 / this.ancho, 1 / this.alto], uFuerza: Math.min(this.ancho, this.alto) * 0.009 }); this.tri();
  }
}
export { aplica };
