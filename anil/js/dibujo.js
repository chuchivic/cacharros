// Dibuja con WebGL 2: el tinte sobre la tela, la tela doblada, los atados y la tina.
import * as S from './sombras.js';
import { N, caja } from './pano.js';
const ALTO = 1.9, PAQ = 1024;

export class Dibujo {
  constructor(lienzo) {
    const g = this.g = lienzo.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!g) throw Error('sin WebGL 2');
    this.c = lienzo; this.medio = !!(g.getExtension('EXT_color_buffer_float') || g.getExtension('EXT_color_buffer_half_float')); g.getExtension('EXT_float_blend'); g.getExtension('OES_texture_float_linear');
    lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); this.perdido = true; }); lienzo.addEventListener('webglcontextrestored', () => location.reload());
    this.pr = { paq: this.prog(S.PAQ_VS, S.PAQ_FS), sitio: this.prog(S.SITIO_VS, S.SITIO_FS), part: this.prog(S.P_VS, S.P_FS), borr: this.prog(S.PLENO, S.BORRON), esc: this.prog(S.PLENO, S.ESCENA_FS) };
    const cuad = g.createBuffer(); this.vaoC = g.createVertexArray(); g.bindVertexArray(this.vaoC); g.bindBuffer(g.ARRAY_BUFFER, cuad); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.bT = g.createBuffer(); this.vaoT = g.createVertexArray(); g.bindVertexArray(this.vaoT); g.bindBuffer(g.ARRAY_BUFFER, this.bT); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 28, 0); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 28, 16);
    this.bP = g.createBuffer(); this.vaoP = g.createVertexArray(); g.bindVertexArray(this.vaoP); g.bindBuffer(g.ARRAY_BUFFER, this.bP); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 12, 0); g.bindVertexArray(null);
    this.tTinte = this.tex(); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, N, N); this.paq = this.marco(PAQ, PAQ, false); this.reg = [-.6, -.6, 1.2]; this.dat = new Float32Array(1); this.w = this.h = 0; this.vert = 0;
  }
  prog(vs, fs) {
    const g = this.g, p = g.createProgram(), s = (t, c) => { const s = g.createShader(t); g.shaderSource(s, c); g.compileShader(s); g.attachShader(p, s); return s; }, a = s(g.VERTEX_SHADER, vs), b = s(g.FRAGMENT_SHADER, fs); g.bindAttribLocation(p, 0, 'aP'); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw Error('programa: ' + g.getShaderInfoLog(a) + g.getShaderInfoLog(b) + g.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const k = g.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = g.getUniformLocation(p, k); } return { p, u };
  }
  tex() { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; }
  marco(w, h, flota) { const g = this.g, t = this.tex(); g.texStorage2D(g.TEXTURE_2D, 1, flota && this.medio ? g.RGBA16F : g.RGBA8, w, h); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  suelta(m) { if (m) { this.g.deleteTexture(m.t); this.g.deleteFramebuffer(m.f); } }
  // w, h en píxeles del aparato; dpr, cuántos por píxel de la página
  medir(w, h, dpr) { if (w === this.w && h === this.h) return; this.w = this.c.width = w; this.h = this.c.height = h; this.dpr = dpr; this.suelta(this.E); this.E = this.marco(w, h, false); }
  campo(cel) { const w = Math.round(cel * 4.2), h = Math.round(w * ALTO); if (this.A?.w === w) return; this.suelta(this.A); this.suelta(this.B); this.A = this.marco(w, h, true); this.B = this.marco(w, h, true); }
  une(P, n, t, i) { const g = this.g; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(P.u[n], i); }
  pleno() { const g = this.g; g.bindVertexArray(this.vaoC); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }

  tinte(pano) { const g = this.g; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tTinte); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, N, N, g.RGBA, g.UNSIGNED_BYTE, pano.bytes); }

  // Los trozos, de abajo arriba. Cada uno lleva detrás su sombra y encima el canto. luz: brillo de cada trozo (al abrirse)
  tela(trozos, luz, reg) {
    let q = 0, d = this.dat; const pide = n => { if (q + n * 7 > d.length) { const m = new Float32Array((q + n * 7) * 2); m.set(d); d = this.dat = m; } }, v = (x, y, a, b, t, k, z) => { d[q++] = x; d[q++] = y; d[q++] = a; d[q++] = b; d[q++] = t; d[q++] = k; d[q++] = z; };
    trozos.forEach((z, idx) => {
      const p = z.p, t = z.t, n = p.length, L = luz ? luz[idx] : 1; let s = 0; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } const sg = s > 0 ? 1 : -1, no = [], so = .62 / Math.sqrt(Math.max(1, trozos.length / 2)); pide(n * 24);
      for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, ax = p[j] - p[i], ay = p[j + 1] - p[i + 1], l = Math.hypot(ax, ay) || 1; no.push(ay / l * sg, -ax / l * sg); }
      for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, k = (i + n - 2) % n, w = .020, X = p[i], Y = p[i + 1], U = p[j], V = p[j + 1], a = no[i] * w + .004, b = no[i + 1] * w - .005; v(X, Y, 0, 0, 1, -1, so); v(U, V, 0, 0, 1, -1, so); v(U + a, V + b, 0, 0, 1, -1, 0); v(X, Y, 0, 0, 1, -1, so); v(U + a, V + b, 0, 0, 1, -1, 0); v(X + a, Y + b, 0, 0, 1, -1, 0); v(X, Y, 0, 0, 1, -1, so); v(X + a, Y + b, 0, 0, 1, -1, 0); v(X + no[k] * w + .004, Y + no[k + 1] * w - .005, 0, 0, 1, -1, 0); }
      const br = L * (z.cara > 0 ? 1 : .975); for (let i = 2; i < n - 2; i += 2) { v(p[0], p[1], t[0], t[1], 0, br, 1); v(p[i], p[i + 1], t[i], t[i + 1], 0, br, 1); v(p[i + 2], p[i + 3], t[i + 2], t[i + 3], 0, br, 1); }
      if (trozos.length > 1) for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, w = .013, l = no[i] * -.6 + no[i + 1] * .75, k = l > 0 ? 1 : 0, f = .16 + .34 * Math.abs(l), X = p[i], Y = p[i + 1], U = p[j], V = p[j + 1], a = -no[i] * w, b = -no[i + 1] * w; v(X, Y, 0, 0, 1, k, f); v(U, V, 0, 0, 1, k, f); v(U + a, V + b, 0, 0, 1, k, 0); v(X, Y, 0, 0, 1, k, f); v(U + a, V + b, 0, 0, 1, k, 0); v(X + a, Y + b, 0, 0, 1, k, 0); }
    });
    if (reg) this.reg = reg; else { const b = caja(trozos), l = Math.max(b.w, b.h) + .09; this.reg = [b.x - l / 2, b.y - l / 2, l]; }
    const g = this.g; g.bindBuffer(g.ARRAY_BUFFER, this.bT); g.bufferData(g.ARRAY_BUFFER, d.subarray(0, q), g.DYNAMIC_DRAW); this.vert = q / 7;
  }
  pintarTela(m, o) { const g = this.g, P = this.pr.paq; g.bindFramebuffer(g.FRAMEBUFFER, m.f); g.viewport(0, 0, m.w, m.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(P.p); this.une(P, 'uTinte', this.tTinte, 0); g.uniform4f(P.u.uReg, ...this.reg, 0); g.uniform1f(P.u.uMojado, o.mojado || 0); g.uniform1f(P.u.uSombra, o.sombra ?? 1); g.uniform1f(P.u.uSeco, o.seco ? 0 : 1); g.bindVertexArray(this.vaoT); g.drawArrays(g.TRIANGLES, 0, this.vert); g.disable(g.BLEND); }

  // e: {vista: {x, y, esc, ang, cx, cy}, atados, tina, caja: {x, y, w, asp}, cuerda, mojado, sombra, t}   Píxeles de la página, la y hacia arriba
  cuadro(e) {
    const g = this.g, k = this.dpr, V = e.vista; if (g.isContextLost()) return; this.pintarTela(this.paq, e);
    if (e.tina) this.agua(e.tina);
    let P = this.pr.sitio; g.bindFramebuffer(g.FRAMEBUFFER, this.E.f); g.viewport(0, 0, this.w, this.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(P.p); this.une(P, 'uPaq', this.paq.t, 0);
    g.uniform4f(P.u.uReg, ...this.reg, 0); g.uniform4f(P.u.uVista, V.x * k, V.y * k, V.esc * k, 0); g.uniform2f(P.u.uRes, this.w, this.h); g.uniform2f(P.u.uCentro, V.cx, V.cy); g.uniform1f(P.u.uAng, V.ang || 0); g.uniform1f(P.u.uMargen, .13); g.uniform1f(P.u.uPx, .8 / (V.esc * k));
    const A = this.uA ||= new Float32Array(48), B = this.uB ||= new Float32Array(48), l = e.atados || []; l.forEach((a, i) => { A.set([a.x, a.y, a.dx || 0, a.dy || 0], i * 4); B.set([a.tipo === 'goma' ? 0 : a.tipo === 'pinza' ? 1 : 2, a.tipo === 'canica' ? a.r : a.l || 0, a.s || 0, a.vive ?? 1], i * 4); }); if (l.length) { g.uniform4fv(P.u.uAt, A); g.uniform4fv(P.u.uAtB, B); } g.uniform1i(P.u.uNum, l.length); this.pleno();
    P = this.pr.esc; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.w, this.h); g.useProgram(P.p); this.une(P, 'uEsc', this.E.t, 0); this.une(P, 'uCampo', this.A.t, 1); g.uniform2f(P.u.uRes, this.w / k, this.h / k); g.uniform4f(P.u.uTina, e.caja.x, e.caja.y, e.caja.w, e.caja.asp); g.uniform3f(P.u.uCuerda, ...(e.cuerda || [0, 0, 0])); g.uniform1f(P.u.uT, e.t % 1000); g.uniform1f(P.u.uAlto, ALTO); g.uniform1f(P.u.uPx, 1 / k); this.pleno();
  }
  agua(tina) {
    const g = this.g, f = tina.f, n = f.n, r = tina.relleno, l = tina.libres; this.campo(n); const tot = f.np + r.length / 2 + l.length; if (!(this.datP?.length >= tot * 3)) this.datP = new Float32Array(tot * 4); const d = this.datP; let q = 0;
    for (let i = 0; i < f.np; i++) { d[q++] = (f.px[i] - 1) / n; d[q++] = (f.py[i] - 1) / n; d[q++] = 1; } for (let i = 0; i < r.length; i += 2) { d[q++] = r[i]; d[q++] = r[i + 1]; d[q++] = 1; } for (const o of l) { d[q++] = o.x; d[q++] = o.y; d[q++] = 1 + o.s * .5; }
    g.bindBuffer(g.ARRAY_BUFFER, this.bP); g.bufferData(g.ARRAY_BUFFER, d.subarray(0, q), g.DYNAMIC_DRAW); const cel = this.A.w / n, R = 1.45, P = this.pr.part;
    g.bindFramebuffer(g.FRAMEBUFFER, this.A.f); g.viewport(0, 0, this.A.w, this.A.h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(P.p); g.uniform1f(P.u.uAlto, ALTO); g.uniform1f(P.u.uTam, 2 * R * cel); g.uniform1f(P.u.uPeso, 3 / (4 * Math.PI * R * R)); g.bindVertexArray(this.vaoP); g.drawArrays(g.POINTS, 0, tot); g.disable(g.BLEND);
    const Q = this.pr.borr, pasa = (de, a, x, y) => { g.bindFramebuffer(g.FRAMEBUFFER, a.f); g.useProgram(Q.p); this.une(Q, 'uT0', de.t, 0); g.uniform2f(Q.u.uD, x / de.w, y / de.h); this.pleno(); }; pasa(this.A, this.B, cel * .45, 0); pasa(this.B, this.A, 0, cel * .45);
  }
  // El paño abierto, seco y de frente, para guardarlo
  foto(pano, lado = 1400) {
    const g = this.g, m = this.marco(lado, lado, false), antes = this.reg; this.tinte(pano); this.tela(pano.trozos, null, [-.5, -.5, 1]); this.pintarTela(m, { seco: true }); const b = new Uint8Array(lado * lado * 4); g.readPixels(0, 0, lado, lado, g.RGBA, g.UNSIGNED_BYTE, b); this.suelta(m); this.reg = antes;
    const c = document.createElement('canvas'); c.width = c.height = lado; const x = c.getContext('2d'), im = x.createImageData(lado, lado), fila = lado * 4; for (let j = 0; j < lado; j++) im.data.set(b.subarray((lado - 1 - j) * fila, (lado - j) * fila), j * fila); x.putImageData(im, 0, 0); return c;
  }
}
