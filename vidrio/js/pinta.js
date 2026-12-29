// WebGL2: prepara texturas y dibuja cada cuadro. Los sombreadores, en sombras.js.
import * as Q from './sombras.js';
import { N, M, TUBO } from './fisica.js';
export class Pinta {
  constructor(lienzo, calidad) {
    const g = this.g = lienzo.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!g) throw Error('sin WebGL2');
    if (!g.getExtension('EXT_color_buffer_float') && !g.getExtension('EXT_color_buffer_half_float')) throw Error('sin texturas de luz'); g.getExtension('OES_texture_float_linear');
    this.lienzo = lienzo; this.q = calidad; this.nada = g.createVertexArray();
    const pr = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); g.attachShader(p, o); p['s' + t] = o; } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getShaderInfoLog(p['s' + g.VERTEX_SHADER]) + g.getShaderInfoLog(p['s' + g.FRAGMENT_SHADER]) + g.getProgramInfoLog(p)); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a] = g.getUniformLocation(p, a); } return { p, u }; };
    this.pr = { cara: pr(Q.CARA_V, Q.CARA_F), casco: pr(Q.CASCO_V, Q.CASCO_F), escena: pr(Q.PANTALLA, Q.ESCENA), baja: pr(Q.PANTALLA, Q.BAJA), sube: pr(Q.PANTALLA, Q.SUBE), revela: pr(Q.PANTALLA, Q.REVELA), fxaa: pr(Q.PANTALLA, Q.FXAA) };
    this.fb = g.createFramebuffer(); g.disable(g.DITHER);
    const an = calidad ? 2048 : 1024; this.sala = this.hornea(pr(Q.PANTALLA, Q.SALA), an, an / 2, g.RGBA16F); this.lad = this.hornea(pr(Q.PANTALLA, Q.LADRILLO), 512, 512, g.RGBA8);
    // la malla: dos caras (fuera y dentro) de N anillos por M puntos
    const w = M + 1, ix = []; for (let c = 0; c < 2; c++) for (let i = 0; i < N; i++) for (let a = 0; a < M; a++) { const o = c * (N + 1) * w + i * w + a; ix.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); }
    this.nv = 2 * (N + 1) * w; this.P = new Float32Array(this.nv * 5); this.Nn = new Float32Array(this.nv * 3); const an2 = new Float32Array(this.nv); for (let i = 0; i < this.nv; i++) an2[i] = (i % w) / M;
    this.va = g.createVertexArray(); g.bindVertexArray(this.va); const b = (d, uso) => { const x = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, x); g.bufferData(g.ARRAY_BUFFER, d, uso); return x; }, at = (l, n, s, o) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, n, g.FLOAT, false, s, o); };
    this.bP = b(this.P, g.DYNAMIC_DRAW); at(0, 3, 20, 0); at(1, 2, 20, 12); this.bN = b(this.Nn, g.DYNAMIC_DRAW); at(2, 3, 0, 0); b(an2, g.STATIC_DRAW); at(3, 1, 0, 0);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW); this.ni = ix.length / 2;
    this.vc = g.createVertexArray(); g.bindVertexArray(this.vc); this.bC = b(new Float32Array(260 * 8), g.DYNAMIC_DRAW); at(0, 4, 32, 0); at(1, 4, 32, 16); g.vertexAttribDivisor(0, 1); g.vertexAttribDivisor(1, 1); g.bindVertexArray(null);
    this.escala = 1; this.mide();
  }
  tex(w, h, f, m) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, m ? 1 + Math.log2(Math.max(w, h)) | 0 : 1, f, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, m ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); for (const e of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, e, m ? g.REPEAT : g.CLAMP_TO_EDGE); t.w = w; t.h = h; return t; }
  a(...ts) { const g = this.g; if (!ts.length) { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.lienzo.width, this.lienzo.height); return; } g.bindFramebuffer(g.FRAMEBUFFER, this.fb); ts.forEach((t, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0)); if (ts.length < 2) g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, null, 0); g.drawBuffers(ts.map((_, i) => g.COLOR_ATTACHMENT0 + i)); g.viewport(0, 0, ts[0].w, ts[0].h); }
  usa(p, u = {}) { const g = this.g; g.useProgram(p.p); let k = 0; for (const n in u) { const l = p.u[n], v = u[n]; if (!l) continue; if (v instanceof WebGLTexture) { g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, v); g.uniform1i(l, k++); } else if (typeof v == 'number') g.uniform1f(l, v); else if (v.length == 9) g.uniformMatrix3fv(l, false, v); else g['uniform' + v.length + 'fv'](l, v); } }
  llena(p, u) { const g = this.g; this.usa(p, u); g.bindVertexArray(this.nada); g.drawArrays(g.TRIANGLES, 0, 3); }
  hornea(p, w, h, f) { const g = this.g, t = this.tex(w, h, f, true); this.a(t); this.llena(p); g.bindTexture(g.TEXTURE_2D, t); g.generateMipmap(g.TEXTURE_2D); return t; }
  mide() {
    const g = this.g, l = this.lienzo, cw = l.clientWidth || 1, ch = l.clientHeight || 1, tope = this.q ? 2.1e6 : 1e6, dpr = Math.min(devicePixelRatio || 1, 2), k = Math.min(dpr, Math.sqrt(tope / (cw * ch))) * this.escala, w = Math.max(2, cw * k | 0), h = Math.max(2, ch * k | 0);
    if (l.width == w && l.height == h && this.hdr) return; l.width = w; l.height = h; for (const t of this.suyas || []) g.deleteTexture(t); if (this.prof) g.deleteRenderbuffer(this.prof); const S = this.suyas = [], T = (...a) => { const t = this.tex(...a); S.push(t); return t; };
    this.capas = [0, 1, 2, 3].map(() => [T(w, h, g.RGBA16F), T(w, h, g.RGBA8)]); this.hdr = T(w, h, g.RGBA16F); this.ldr = T(w, h, g.RGBA8); this.velo = []; for (let i = 1; i < 7; i++) this.velo.push(T(Math.max(2, w >> i), Math.max(2, h >> i), g.RGBA16F));
    this.prof = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, this.prof); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, w, h);
  }
  camara(p) { // mira en diagonal: la caña entra por la izquierda y el horno queda al fondo
    const W = this.lienzo.clientWidth, H = this.lienzo.clientHeight, m = [.44 + .42 * p, -.06, 0], o = [m[0] - 2.3, m[1] + .55, 3.35], z = o.map((v, i) => v - m[i]), n = Math.hypot(...z); z.forEach((v, i) => z[i] = v / n);
    const xl = Math.hypot(z[0], z[2]), x = [z[2] / xl, 0, -z[0] / xl], y = [z[1] * x[2], z[2] * x[0] - z[0] * x[2], -z[1] * x[0]], fx = Math.min(4.6, 4.1 * H / W), fy = fx * W / H;
    return this.cam = { V: new Float32Array([...x, ...y, ...z]), o, L: [fx, fy, 0, W > H ? .16 : .1], z: n };
  }
  enPantalla([x, y, z]) { const { V, o, L } = this.cam, a = [x - o[0], y - o[1], z - o[2]], v = i => a[0] * V[i] + a[1] * V[i + 1] + a[2] * V[i + 2], w = -v(6); return [(v(0) * L[0] / w + L[2]) * .5 + .5, (v(3) * L[1] / w + L[3]) * .5 + .5, w]; }
  cuadro({ vidrio, p, th, t, hay, cae, luz, color, tinte, hilos, fuego, cascos }) {
    const g = this.g, c = this.camara(p), cam = { uVista: c.V, uOjo: c.o, uLente: c.L, uZ: c.z }, pr = this.pr;
    if (hay) {
      vidrio.malla(this.P, this.Nn, th, p, cae); g.bindBuffer(g.ARRAY_BUFFER, this.bP); g.bufferSubData(g.ARRAY_BUFFER, 0, this.P); g.bindBuffer(g.ARRAY_BUFFER, this.bN); g.bufferSubData(g.ARRAY_BUFFER, 0, this.Nn);
      g.enable(g.DEPTH_TEST); g.enable(g.CULL_FACE); this.usa(pr.cara, { ...cam, uHilos: hilos });
      for (let i = 0; i < 4; i++) { // fuera cerca, dentro cerca, dentro lejos, fuera lejos
        const lejos = i > 1; this.a(...this.capas[i]); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, this.prof); g.clearDepth(lejos ? 0 : 1); g.depthFunc(lejos ? g.GREATER : g.LESS); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
        g.cullFace(lejos ? g.FRONT : g.BACK); g.bindVertexArray(this.va); g.drawElements(g.TRIANGLES, this.ni, g.UNSIGNED_SHORT, (i == 1 || i == 2) ? this.ni * 2 : 0);
      }
      g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, null); g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE);
    }
    const [A, B, C, D] = this.capas; this.a(this.hdr);
    this.llena(pr.escena, { ...cam, uSala: this.sala, uLad: this.lad, A0: A[0], B0: A[1], A1: B[0], B1: B[1], A2: C[0], B2: C[1], A3: D[0], B3: D[1], uP: p, uTh: th, uT: t, uTubo: TUBO, uFuego: fuego, uHay: hay ? 1 : 0, uLuzP: luz, uLuzC: color, uTinte: tinte, uHilos: hilos });
    if (cascos?.n) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.bindBuffer(g.ARRAY_BUFFER, this.bC); g.bufferSubData(g.ARRAY_BUFFER, 0, cascos.d); this.usa(pr.casco, cam); g.bindVertexArray(this.vc); g.drawArraysInstanced(g.TRIANGLES, 0, 3, cascos.n); g.disable(g.BLEND); }
    // el resplandor
    let s = this.hdr; for (const v of this.velo) { this.a(v); this.llena(pr.baja, { uA: s, uPx: [1 / s.w, 1 / s.h], uPrimero: s == this.hdr ? 1 : 0 }); s = v; }
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); for (let i = this.velo.length - 1; i > 0; i--) { const v = this.velo[i]; this.a(this.velo[i - 1]); this.llena(pr.sube, { uA: v, uPx: [1 / v.w, 1 / v.h] }); } g.disable(g.BLEND);
    const b = this.enPantalla([1.6, 0, 0]); this.a(this.ldr); this.llena(pr.revela, { uA: this.hdr, uB: this.velo[0], uBoca: [b[0], b[1]], uT: t % 100, uAsp: this.lienzo.width / this.lienzo.height });
    this.a(); this.llena(pr.fxaa, { uA: this.ldr, uPx: [1 / this.ldr.w, 1 / this.ldr.h] });
  }
}
