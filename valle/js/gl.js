// Lo mínimo para hablar con WebGL2: programas, mallas, texturas y lienzos.

// Cada textura vive siempre en la misma unidad; los programas se enteran al enlazar.
export const UNIDAD = { uRuido: 0, uRuido3: 1, uTrazos: 2, uCalendario: 3, uSombra: 4, uHorizonte: 5, uAltura: 6, uReflejo: 7, uNubes: 8, uToques: 9, uEscena: 10, uBrillo: 11, uTecho: 12, uA: 13, uB: 14 };

export function crearGL(lienzo) {
  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) throw new Error('sin webgl2'); gl.depthFunc(gl.LEQUAL);          // siempre la misma: si cambiase a mitad, el primer cuadro saldria distinto de los demas
  const flot = gl.getExtension('EXT_color_buffer_float'), medio = gl.getExtension('EXT_color_buffer_half_float');
  gl.flota = !!(flot || medio); gl.lineal32 = !!gl.getExtension('OES_texture_float_linear');
  gl.aniso = gl.getExtension('EXT_texture_filter_anisotropic'); gl.paralelo = gl.getExtension('KHR_parallel_shader_compile'); gl.crono = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  return gl;
}

// ---------- Programas ----------
export class Programas {
  constructor(gl, bloques) { this.gl = gl; this.bloques = bloques; this.lista = []; }
  /** Pide un programa; compila en segundo plano. defs: líneas #define. */
  crea(nombre, vs, fs, defs = {}) {
    const gl = this.gl, cab = '#version 300 es\n' + Object.entries(defs).map(([k, v]) => `#define ${k} ${v}\n`).join('');
    const pide = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, cab + src); gl.compileShader(s); return s; };
    const p = { nombre, id: gl.createProgram(), u: {}, vs: pide(gl.VERTEX_SHADER, vs), fs: pide(gl.FRAGMENT_SHADER, fs) };
    gl.attachShader(p.id, p.vs); gl.attachShader(p.id, p.fs); gl.linkProgram(p.id); this.lista.push(p); return p;
  }
  /** Espera a que estén todos sin bloquear la página. */
  async listos(avisa = () => {}) {
    const gl = this.gl, ext = gl.paralelo; let quedan = this.lista.filter((p) => !p.listo); const total = quedan.length;
    while (quedan.length) {
      quedan = quedan.filter((p) => { if (ext && !gl.getProgramParameter(p.id, ext.COMPLETION_STATUS_KHR)) return true; this.enlaza(p); return false; });
      avisa(1 - quedan.length / total); if (quedan.length) await new Promise((r) => setTimeout(r, 12));
    }
  }
  enlaza(p) {
    const gl = this.gl;
    if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) {
      const log = [gl.getShaderInfoLog(p.vs), gl.getShaderInfoLog(p.fs), gl.getProgramInfoLog(p.id)].filter(Boolean).join('\n');
      const src = gl.getShaderSource(gl.getShaderParameter(p.vs, gl.COMPILE_STATUS) ? p.fs : p.vs).split('\n'), m = /ERROR: \d+:(\d+)/.exec(log);
      throw new Error(`${p.nombre}: ${log}\n${m ? src.slice(Math.max(0, m[1] - 3), +m[1] + 2).map((l, i) => `${Math.max(0, m[1] - 3) + i + 1}: ${l}`).join('\n') : ''}`);
    }
    gl.useProgram(p.id);
    for (let i = 0, n = gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const u = gl.getActiveUniform(p.id, i), nom = u.name.replace('[0]', ''), loc = gl.getUniformLocation(p.id, u.name); if (!loc) continue;
      p.u[nom] = loc; if (nom in UNIDAD) gl.uniform1i(loc, UNIDAD[nom]);
    }
    for (const [b, n] of Object.entries(this.bloques)) { const i = gl.getUniformBlockIndex(p.id, b); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(p.id, i, n); }
    gl.deleteShader(p.vs); gl.deleteShader(p.fs); p.listo = true;
  }
}

// ---------- Bloques uniformes, todo en vec4 ----------
export class Bloque {
  constructor(gl, nombre, punto, campos) {
    Object.assign(this, { gl, nombre, campos, sitio: {}, buf: gl.createBuffer() }); let n = 0;
    for (const c of campos) { const [k, t] = c.split(':'); this.sitio[k] = n; n += t === 'mat4' ? 16 : 4; }
    this.d = new Float32Array(n); gl.bindBuffer(gl.UNIFORM_BUFFER, this.buf); gl.bufferData(gl.UNIFORM_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, punto, this.buf);
  }
  get glsl() { return `layout(std140) uniform ${this.nombre}{\n${this.campos.map((c) => { const [k, t] = c.split(':'); return `highp ${t || 'vec4'} ${k};`; }).join('\n')}\n};\n`; }
  pon(k, ...v) { this.d.set(v.length === 1 && v[0].length ? v[0] : v, this.sitio[k]); }
  sube() { const gl = this.gl; gl.bindBuffer(gl.UNIFORM_BUFFER, this.buf); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, this.d); }
}

// ---------- Mallas ----------
/** atr: [[lugar, componentes, datos, por instancia (0|1), normalizado]]; datos: Float32Array, Int16Array, Uint8Array, Int8Array… */
export function malla(gl, { atr, idx, n, modo }) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); let vert = 0, inst = 0;
  const TIPO = new Map([[Float32Array, gl.FLOAT], [Int16Array, gl.SHORT], [Uint16Array, gl.UNSIGNED_SHORT], [Int8Array, gl.BYTE], [Uint8Array, gl.UNSIGNED_BYTE]]);
  for (const [loc, comp, datos, div = 0, norm = false] of atr) {
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, comp, TIPO.get(datos.constructor), norm, 0, 0); if (div) { gl.vertexAttribDivisor(loc, 1); inst = datos.length / comp; } else vert = datos.length / comp;
  }
  let tipo = 0; if (idx) { const b = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); tipo = idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; }
  gl.bindVertexArray(null);
  return { vao, n: n ?? (idx ? idx.length : vert), inst, tipo, modo: modo ?? gl.TRIANGLES };
}
/** Dibuja una malla; parte: fracción de las instancias (van barajadas, así que cualquier principio es una muestra pareja). */
export function dibuja(gl, m, parte = 1) {
  if (!m || (m.inst && parte <= 0)) return; gl.bindVertexArray(m.vao); const k = Math.max(1, Math.round(m.inst * parte));
  if (m.tipo) m.inst ? gl.drawElementsInstanced(m.modo, m.n, m.tipo, 0, k) : gl.drawElements(m.modo, m.n, m.tipo, 0);
  else m.inst ? gl.drawArraysInstanced(m.modo, 0, m.n, k) : gl.drawArrays(m.modo, 0, m.n);
}

// ---------- Texturas y lienzos ----------
export function textura(gl, { tipo = gl.TEXTURE_2D, w, h, capas = 0, fmt = gl.RGBA8, datos = null, niveles = 1, filtro = gl.LINEAR, repite = false, aniso = 0, compara = false }) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(tipo, t);
  const F = { [gl.RGBA8]: [gl.RGBA, gl.UNSIGNED_BYTE], [gl.RGBA16F]: [gl.RGBA, gl.FLOAT], [gl.R16F]: [gl.RED, gl.FLOAT], [gl.RG16F]: [gl.RG, gl.FLOAT], [gl.R8]: [gl.RED, gl.UNSIGNED_BYTE], [gl.RGBA32F]: [gl.RGBA, gl.FLOAT] }[fmt];
  if (capas) gl.texStorage3D(tipo, niveles, fmt, w, h, capas); else gl.texStorage2D(tipo, niveles, fmt, w, h);
  if (datos) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); capas ? gl.texSubImage3D(tipo, 0, 0, 0, 0, w, h, capas, F[0], F[1], datos) : gl.texSubImage2D(tipo, 0, 0, 0, w, h, F[0], F[1], datos); }
  gl.texParameteri(tipo, gl.TEXTURE_MAG_FILTER, filtro); gl.texParameteri(tipo, gl.TEXTURE_MIN_FILTER, niveles > 1 ? (filtro === gl.LINEAR ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST_MIPMAP_NEAREST) : filtro);
  const [ws, wt] = Array.isArray(repite) ? repite : [repite, repite]; gl.texParameteri(tipo, gl.TEXTURE_WRAP_S, ws ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(tipo, gl.TEXTURE_WRAP_T, wt ? gl.REPEAT : gl.CLAMP_TO_EDGE); if (tipo === gl.TEXTURE_3D) gl.texParameteri(tipo, gl.TEXTURE_WRAP_R, ws ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  if (aniso && gl.aniso) gl.texParameterf(tipo, gl.aniso.TEXTURE_MAX_ANISOTROPY_EXT, aniso);
  if (compara) { gl.texParameteri(tipo, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(tipo, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
  if (datos && niveles > 1) gl.generateMipmap(tipo);
  return { id: t, tipo, w, h, niveles };
}
export const pon = (gl, nombre, t) => { gl.activeTexture(gl.TEXTURE0 + UNIDAD[nombre]); gl.bindTexture(t.tipo, t.id); };

/** Un lienzo donde pintar. msaa > 0: varias muestras, y resuelve() las junta en tex. */
export class Lienzo {
  constructor(gl, w, h, { fmt = gl.RGBA16F, msaa = 0, fondo = false, colores = 1, filtro = gl.LINEAR } = {}) {
    Object.assign(this, { gl, w, h, msaa, fondo }); this.tex = [];
    for (let i = 0; i < colores; i++) this.tex.push(textura(gl, { w, h, fmt, filtro }));
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    this.tex.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t.id, 0)); if (colores > 1) gl.drawBuffers(this.tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (msaa) {
      this.fbm = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbm);
      this.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, msaa, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.rc);
    }
    if (fondo) { this.rd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, this.rd); msaa ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, msaa, gl.DEPTH_COMPONENT24, w, h) : gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rd); }
    this.bien = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  }
  usa() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.msaa ? this.fbm : this.fb); gl.viewport(0, 0, this.w, this.h); }
  resuelve() { if (!this.msaa) return; const gl = this.gl; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fb); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (this.rd) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.DEPTH_ATTACHMENT, gl.COLOR_ATTACHMENT0]); }
  borra() { const gl = this.gl; for (const t of this.tex) gl.deleteTexture(t.id); gl.deleteFramebuffer(this.fb); if (this.fbm) { gl.deleteFramebuffer(this.fbm); gl.deleteRenderbuffer(this.rc); } if (this.rd) gl.deleteRenderbuffer(this.rd); }
}
