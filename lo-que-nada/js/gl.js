// Lo mínimo para hablar con WebGL2: programas, texturas, lienzos fuera de pantalla y matrices.
export const TRI = `#version 300 es
out vec2 uv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);uv=p*.5+.5;gl_Position=vec4(p,0,1);}`;
export const CAB = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2DShadow;
`;
export function programa(g, vs, fs) {
  const p = g.createProgram();
  for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
    const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x);
    if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(x) + '\n' + s.split('\n').slice(0, 6).join('\n'));
    g.attachShader(p, x);
  }
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p));
  const u = {}, tipos = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); let unidad = 0;
  g.useProgram(p);
  for (let i = 0; i < n; i++) {
    const a = g.getActiveUniform(p, i), nom = a.name.replace('[0]', ''); u[nom] = g.getUniformLocation(p, a.name); tipos[nom] = a.type;
    if ([g.SAMPLER_2D, g.SAMPLER_3D, g.SAMPLER_2D_SHADOW].includes(a.type)) { g.uniform1i(u[nom], unidad); tipos[nom] = { unidad: unidad++, es: a.type === g.SAMPLER_3D ? g.TEXTURE_3D : g.TEXTURE_2D }; }
  }
  // usa({nombre: número, vector, matriz o textura})
  const usa = v => { g.useProgram(p); for (const k in v) { if (!(k in u)) continue; const x = v[k], t = tipos[k];
    if (t.es) { g.activeTexture(g.TEXTURE0 + t.unidad); g.bindTexture(t.es, x); }
    else if (t === g.INT) g.uniform1i(u[k], x);
    else if (t === g.INT_VEC2) g.uniform2iv(u[k], x);
    else if (t === g.INT_VEC3) g.uniform3iv(u[k], x);
    else if (t === g.FLOAT_MAT4) g.uniformMatrix4fv(u[k], false, x);
    else if (t === g.FLOAT_VEC4) g.uniform4fv(u[k], x);   // también listas
    else if (t === g.FLOAT_VEC3) g.uniform3fv(u[k], x);
    else if (t === g.FLOAT_VEC2) g.uniform2fv(u[k], x);
    else g.uniform1f(u[k], x); } };
  return { p, usa };
}
export function textura(g, w, h, interno, formato, tipo, { datos = null, filtro = g.LINEAR, mip = false, repite = false } = {}) {
  const t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t);
  g.texImage2D(g.TEXTURE_2D, 0, interno, w, h, 0, formato, tipo, datos);
  const b = repite ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, b); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, b);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, filtro); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : filtro); if (mip) g.generateMipmap(g.TEXTURE_2D);
  return t;
}
export function marco(g, texs, hondo) {
  const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f);
  texs.forEach((t, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0));
  if (hondo) g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, hondo, 0);
  g.drawBuffers(texs.length ? texs.map((_, i) => g.COLOR_ATTACHMENT0 + i) : [g.NONE]);
  return f;
}
export const media = (g, w, h, o) => textura(g, w, h, g.RGBA16F, g.RGBA, g.HALF_FLOAT, o);
export function por(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + f] * b[c * 4 + k]; o[c * 4 + f] = s; } return o; }
export function perspectiva(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
export function orto(w, h, n, f) { const o = new Float32Array(16); o[0] = 1 / w; o[5] = 1 / h; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; }
// Desde un punto y hacia una dirección: devuelve la matriz y sus tres ejes
export function mira(p, d) {
  const r = [-d[2], 0, d[0]], m = Math.hypot(r[0], r[2]); r[0] /= m; r[2] /= m;
  const u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]], e = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return { m: new Float32Array([r[0], u[0], -d[0], 0, r[1], u[1], -d[1], 0, r[2], u[2], -d[2], 0, -e(r, p), -e(u, p), e(d, p), 1]), r, u, d };
}
