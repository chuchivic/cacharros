// Dibuja el vaso con WebGL 2: partículas → campo de densidad → superficie, refracción y luz.
import * as S from './sombras.js';
import { LIQUIDOS } from './liquidos.js';

export class Dibujo {
  constructor(lienzo) {
    const g = this.g = lienzo.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!g) throw Error('sin WebGL 2');
    this.c = lienzo; this.medio = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g.getExtension('EXT_float_blend'); g.getExtension('OES_texture_float_linear');
    lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdido = true; }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
    const V = S.PLENO; this.pr = { part: this.prog(S.P_VS, S.P_FS), borr: this.prog(V, S.BORRON), fondo: this.prog(V, S.FONDO_FS), vaso: this.prog(V, S.VASO_FS), hielo: this.prog(S.HIELO_VS, S.HIELO_FS), gota: this.prog(S.GOTA_VS, S.GOTA_FS), burb: this.prog(S.BURB_VS, S.BURB_FS), pase: this.prog(V, S.PASE_FS) };
    this.cuad = this.bufer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); this.vaoC = g.createVertexArray(); g.bindVertexArray(this.vaoC); g.bindBuffer(g.ARRAY_BUFFER, this.cuad); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    // partículas: posición + 3 atributos
    this.bp = g.createBuffer(); this.vaoP = g.createVertexArray(); g.bindVertexArray(this.vaoP); g.bindBuffer(g.ARRAY_BUFFER, this.bp); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 20, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 20, 8);
    this.bg = g.createBuffer(); this.vaoG = g.createVertexArray(); g.bindVertexArray(this.vaoG); g.bindBuffer(g.ARRAY_BUFFER, this.cuad); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, this.bg); for (const [i, o] of [[1, 0], [2, 16]]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, o); g.vertexAttribDivisor(i, 1); }
    g.bindVertexArray(null);
    this.tFondo = this.tex(); this.tTexto = this.tex(); this.tPeli = this.tex(); this.tVel = this.tex(); this.tVideo = this.tex(); this.tViejo = this.tex(); this.pegar(this.tVideo, g.RGBA8, 1, 1, g.RGBA, g.UNSIGNED_BYTE, null); this.pegar(this.tTexto, g.R8, 1, 1, g.RED, g.UNSIGNED_BYTE, new Uint8Array(1));
    this.dat = new Float32Array(1); this.lienzoT = document.createElement('canvas'); this.opTexto = 0; this.pase = null; this.T = null; this.w = this.h = 0;
  }
  prog(vs, fs) {
    const g = this.g, p = g.createProgram(), s = (t, c) => { const s = g.createShader(t); g.shaderSource(s, c); g.compileShader(s); g.attachShader(p, s); return s; }, a = s(g.VERTEX_SHADER, vs), b = s(g.FRAGMENT_SHADER, fs); g.bindAttribLocation(p, 0, 'aP'); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw Error('programa: ' + g.getShaderInfoLog(a) + g.getShaderInfoLog(b) + g.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k] = g.getUniformLocation(p, k); } return { p, u };
  }
  bufer(d) { const g = this.g, b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); return b; }
  tex(f = this.g.LINEAR) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; }
  pegar(t, fi, w, h, f, ty, d) { const g = this.g; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(g.TEXTURE_2D, 0, fi, w, h, 0, f, ty, d); }
  marco(w, h, mips) {
    const g = this.g, t = this.tex(), fi = this.medio ? g.RGBA16F : g.RGBA8; g.bindTexture(g.TEXTURE_2D, t); const niv = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; g.texStorage2D(g.TEXTURE_2D, niv, fi, w, h); if (mips) g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); if (this.medio && g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) { this.medio = false; return this.marco(w, h, mips); } return { t, f, w, h };
  }
  // w, h: píxeles del lienzo. V: colocación del vaso (ver main.js)
  medir(w, h, escCampo) {
    const g = this.g; this.w = w; this.h = h; this.c.width = w; this.c.height = h; const cw = Math.max(16, Math.round(w * escCampo)), ch = Math.max(16, Math.round(h * escCampo));
    if (this.A?.w !== cw || this.A?.h !== ch) { for (const m of [this.A, this.B, this.M]) if (m) { g.deleteTexture(m.t); g.deleteFramebuffer(m.f); } this.A = this.marco(cw, ch, true); this.B = this.marco(cw, ch); this.M = null; }
    this.fondoListo = null;
  }
  // El nombre del líquido, en letras enormes detrás del vaso: se ve deformado a través de él
  rotulo(lineas, V) {
    const g = this.g, c = this.lienzoT, W = Math.min(1024, Math.round(this.w)), x = c.getContext('2d', { willReadFrequently: true }), fam = '"League Gothic", Impact, "Arial Narrow", sans-serif'; const anchoG = V.anchoTexto || 1.0;
    let alto = 0; const med = []; for (const l of lineas) { x.font = `400 200px ${fam}`; const m = x.measureText(l).width, t = Math.min(200 * W * .96 / m, W * (lineas.length > 1 ? .62 : .92)); med.push(t); alto += t * .80; }
    c.width = W; c.height = Math.ceil(alto + W * .12); x.fillStyle = '#000'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let y = W * .02; lineas.forEach((l, i) => { x.font = `400 ${med[i]}px ${fam}`; y += med[i] * .80; x.fillText(l, W / 2, y - med[i] * .03); });
    g.bindTexture(g.TEXTURE_2D, this.tTexto); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, c); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    this.cajaT = { a: anchoG, prop: c.height / W };
  }
  comunes(P, V, L) {
    const g = this.g, u = P.u, z = L.luz, s = (k, f) => u[k] && f(u[k]); g.useProgram(P.p);
    s('uRes', l => g.uniform2f(l, this.w, this.h)); s('uC2G', l => g.uniform4fv(l, V.c2g)); s('uC2Go', l => g.uniform2fv(l, V.c2go)); s('uG2C', l => g.uniform4fv(l, V.g2c)); s('uG2Co', l => g.uniform2fv(l, V.g2co));
    s('uAsp', l => g.uniform1f(l, V.asp)); s('uT', l => g.uniform1f(l, V.t % 1000)); s('uFondoC', l => g.uniform3fv(l, z.fondo)); s('uBorde', l => g.uniform3fv(l, z.borde)); s('uSuelo', l => g.uniform3fv(l, z.suelo)); s('uTinta', l => g.uniform3fv(l, z.tinta)); s('uAbs', l => g.uniform3fv(l, z.absorbe)); s('uAbs2', l => g.uniform3fv(l, z.absorbe2 || z.absorbe)); s('uBrillo', l => g.uniform1f(l, z.brillo)); s('uTipo', l => g.uniform1i(l, L.tipo)); s('uParalaje', l => g.uniform2fv(l, V.paralaje));
    if (this.cajaT) { const w = this.cajaT.a * V.escX, h = w * this.cajaT.prop * this.w / this.h; s('uTexCaja', l => g.uniform4f(l, V.texX - w / 2, V.texY - h * .5, w, h)); } s('uOpTexto', l => g.uniform1f(l, this.opTexto));
  }
  une(P, n, t, i) { const g = this.g; if (!P.u[n]) return; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(P.u[n], i); }
  pleno() { const g = this.g; g.bindVertexArray(this.vaoC); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }

  // Guarda lo que se ve para hacerlo salir de lado cuando entra otro vaso
  cambiar(dir) { const g = this.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tViejo); g.bindFramebuffer(g.FRAMEBUFFER, null); g.copyTexImage2D(g.TEXTURE_2D, 0, g.RGB, 0, 0, this.w, this.h, 0); this.pase = { dir, x: 0 }; }

  cuadro(vaso, V) {
    const g = this.g, f = vaso.f, L = vaso.L, n = f.n; if (g.isContextLost()) return; g.disable(g.BLEND);
    if (this.fondoListo !== L.id) { const P = this.pr.fondo, w = Math.min(512, this.w), h = Math.min(1024, Math.round(w * this.h / this.w)); this.pegar(this.tFondo, g.RGBA8, w, h, g.RGBA, g.UNSIGNED_BYTE, null); const fb = this.fbF ||= g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tFondo, 0); g.viewport(0, 0, w, h); this.comunes(P, V, L); this.pleno(); this.fondoListo = L.id; }
    // 1 · partículas al campo de densidad
    const lib = vaso.libres.length, hl = vaso.nHilo || 0, hi = vaso.hilo, tot = f.np + lib + hl; if (this.dat.length < tot * 5) { this.dat = new Float32Array(Math.ceil(tot * 1.3) * 5); g.bindBuffer(g.ARRAY_BUFFER, this.bp); g.bufferData(g.ARRAY_BUFFER, this.dat.byteLength, g.DYNAMIC_DRAW); }
    const d = this.dat, { px, py, fase, at, bt } = f; let q = 0; for (let i = 0; i < f.np; i++) { d[q++] = px[i]; d[q++] = py[i]; d[q++] = fase[i]; d[q++] = bt[i]; d[q++] = at[i]; }
    for (const l of vaso.libres) { d[q++] = 1 + l.x * n; d[q++] = 1 + l.y * n; d[q++] = l.fase; d[q++] = .3; d[q++] = l.at; } for (let i = 0; i < hl * 5; i++) d[q++] = hi[i];
    g.bindBuffer(g.ARRAY_BUFFER, this.bp); g.bufferSubData(g.ARRAY_BUFFER, 0, d, 0, q);
    const celda = V.escX * this.A.w / n, R = Math.max(1.5, 1.45 * Math.min(1.25, Math.max(1, 3 / celda))), tam = 2 * R * celda, peso = 3 / (4 * Math.PI * R * R), suma = (m, prog, w) => { g.bindFramebuffer(g.FRAMEBUFFER, m.f); g.viewport(0, 0, m.w, m.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(prog.p); g.uniform4fv(prog.u.uG2C, V.g2c); g.uniform2fv(prog.u.uG2Co, V.g2co); g.uniform2f(prog.u.uEsc, 1 / n, 0); g.uniform1f(prog.u.uTam, w * m.w / this.A.w); g.uniform1f(prog.u.uPeso, peso); g.bindVertexArray(this.vaoP); g.drawArrays(g.POINTS, 0, tot); g.disable(g.BLEND); };
    suma(this.A, this.pr.part, tam);
    const B = this.pr.borr, pasa = (de, a, x, y) => { g.bindFramebuffer(g.FRAMEBUFFER, a.f); g.viewport(0, 0, a.w, a.h); g.useProgram(B.p); this.une(B, 'uT0', de.t, 0); g.uniform2f(B.u.uD, x / de.w, y / de.h); this.pleno(); }; const k = Math.max(.6, celda * .42);
    g.bindTexture(g.TEXTURE_2D, this.A.t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); for (let v = L.liso ? 3 : 1; v > 0; v--) { pasa(this.A, this.B, k, 0); pasa(this.B, this.A, 0, k); } g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.A.t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); if (L.tipo === 3 || L.tipo === 4) g.generateMipmap(g.TEXTURE_2D); else g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    // 2 · coordenadas del material (la costra y la espuma viajan con el líquido)
    if (L.tipo === 4 || L.tipo === 1) { this.M ||= this.marco(this.A.w, this.A.h); q = 0; const { mx, my } = f; for (let i = 0; i < f.np; i++) { d[q++] = px[i]; d[q++] = py[i]; d[q++] = mx[i]; d[q++] = my[i]; d[q++] = 1; } for (const l of vaso.libres) { d[q++] = 1 + l.x * n; d[q++] = 1 + l.y * n; d[q++] = l.x; d[q++] = l.y; d[q++] = 1; } for (let i = 0; i < hl; i++) { d[q++] = hi[i * 5]; d[q++] = hi[i * 5 + 1]; d[q++] = hi[i * 5] / n; d[q++] = hi[i * 5 + 1] / n + V.t * 3 % 50; d[q++] = 1; } g.bindBuffer(g.ARRAY_BUFFER, this.bp); g.bufferSubData(g.ARRAY_BUFFER, 0, d, 0, q); this.sumaMat ||= this.prog(S.P_VS, S.P_FS.replace('vec4(w,w*vA)', 'vec4(w*vA,w)')); suma(this.M, this.sumaMat, tam * 1.05); }
    // 3 · rejillas pequeñas: película y velocidad
    const W = f.S, H = f.ny + 1; this.pegar(this.tPeli, g.RGBA8, W, H, g.RGBA, g.UNSIGNED_BYTE, vaso.peli); this.pegar(this.tVel, g.RG16F, W, H, g.RG, g.FLOAT, vaso.vel);
    if (V.video && L.tipo === 3) { g.bindTexture(g.TEXTURE_2D, this.tVideo); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, V.video); }
    // 4 · el vaso
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.w, this.h); let P = this.pr.vaso; this.comunes(P, V, L); const u = P.u; this.une(P, 'uCampo', this.A.t, 0); this.une(P, 'uMat', (this.M || this.B).t, 1); this.une(P, 'uPeli', this.tPeli, 2); this.une(P, 'uVel', this.tVel, 3); this.une(P, 'uFondo', this.tFondo, 4); this.une(P, 'uTexto', this.tTexto, 5); this.une(P, 'uVideo', this.tVideo, 6);
    const [fx, fy] = vaso.fuerza, m = Math.hypot(fx, fy); if (m > 120) { const a = this.abajo ||= [0, -1]; a[0] = fx / m; a[1] = fy / m; } g.uniform2fv(u.uAbajo, this.abajo || [0, -1]); g.uniform1f(u.uIncl, vaso.inclZ); g.uniform1f(u.uN, n); g.uniform4f(u.uGrid, W, H, 0, 0); u.uHayVideo && g.uniform1f(u.uHayVideo, V.video ? 1 : 0); u.uEscVideo && g.uniform1f(u.uEscVideo, V.video ? V.video.videoWidth / V.video.videoHeight : 1); u.uMarco && g.uniform1f(u.uMarco, V.marco || 0); this.pleno();
    // 5 · hielo, burbujas y gotas, encima
    g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    if (L.hielo) { P = this.pr.hielo; this.comunes(P, V, L); this.une(P, 'uFondo', this.tFondo, 0); this.une(P, 'uCampo', this.A.t, 1); this.une(P, 'uTexto', this.tTexto, 2); for (const c of f.cuerpos) if (c.hielo) this.cubo(P, (c.x - 1) / n, (c.y - 1) / n, c.lado / n, c.r / c.lado, c); for (const c of vaso.hieloLibre || []) this.cubo(P, c.X, c.Y, c.L, .3, c); }
    if (vaso.burb.length) { P = this.pr.burb; this.comunes(P, V, L); g.uniform1f(P.u.uMin, 1.25 / (this.w * V.escX)); const b = this.datB ||= new Float32Array(8 * 700); let k = 0; for (const e of vaso.burb) if (k < 700 * 8) { b[k] = (e.x - 1) / n; b[k + 1] = (e.y - 1) / n; b[k + 2] = e.r; k += 8; } this.instancias(b, k / 8); }
    if (vaso.gotas.l.length) { P = this.pr.gota; this.comunes(P, V, L); this.une(P, 'uFondo', this.tFondo, 0); this.une(P, 'uCampo', this.A.t, 1); const b = this.datG ||= new Float32Array(8 * 300); let k = 0; const ab = this.abajo || [0, -1]; for (const e of vaso.gotas.l) { const v = Math.hypot(e.vx, e.vy), dx = v > .01 ? -e.vx / v : -ab[0], dy = v > .01 ? -e.vy / v : -ab[1]; b[k++] = e.x; b[k++] = e.y; b[k++] = e.r; b[k++] = e.e * e.a; b[k++] = dx; b[k++] = dy; b[k++] = 1; b[k++] = e.fuera ? 1 : 0; } this.instancias(b, k / 8); }
    g.disable(g.BLEND);
    if (this.pase) { P = this.pr.pase; g.useProgram(P.p); this.une(P, 'uT0', this.tViejo, 0); g.uniform1f(P.u.uX, this.pase.dir * this.pase.x); this.pleno(); }
  }
  instancias(b, k) { const g = this.g; g.bindVertexArray(this.vaoG); g.bindBuffer(g.ARRAY_BUFFER, this.bg); g.bufferData(g.ARRAY_BUFFER, b.subarray(0, k * 8), g.DYNAMIC_DRAW); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, k); }
  cubo(P, x, y, l, rc, c) { const g = this.g; g.uniform4f(P.u.uCubo, x, y, l, 0); g.uniform4f(P.u.uGiro, c.a, c.giro[0], c.giro[1], c.semilla); g.uniform1f(P.u.uRc, Math.min(.6, rc)); this.pleno(); }
}
