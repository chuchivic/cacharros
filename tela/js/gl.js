// Lo justo de WebGL 2 y matrices
export const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + f] * b[c * 4 + k]; r[c * 4 + f] = s; } return r; };
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const pto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const uni = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
export const mira = (o, c, up = [0, 1, 0]) => { const z = uni([o[0] - c[0], o[1] - c[1], o[2] - c[2]]), x = uni(cruz(up, z)), y = cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -pto(x, o), -pto(y, o), -pto(z, o), 1]); };
export const orto = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

export function programa(gl, vs, fs) {
  const p = gl.createProgram(), cab = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';
  const sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const q = gl.createShader(t); gl.shaderSource(q, cab + s); gl.compileShader(q); gl.attachShader(p, q); return q; });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(sh.map(q => gl.getShaderInfoLog(q)).join('\n') + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const a = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, a.name), T = a.type;
    u[a.name.replace('[0]', '')] = T == gl.FLOAT ? v => gl.uniform1f(l, v) : T == gl.FLOAT_VEC2 ? v => gl.uniform2fv(l, v) : T == gl.FLOAT_VEC3 ? v => gl.uniform3fv(l, v) : T == gl.FLOAT_VEC4 ? v => gl.uniform4fv(l, v) : T == gl.FLOAT_MAT4 ? v => gl.uniformMatrix4fv(l, false, v) : v => gl.uniform1i(l, v);
  }
  return { p, u, usa(o) { gl.useProgram(p); for (const k in o) if (u[k]) u[k](o[k]); }, pon(o) { for (const k in o) if (u[k]) u[k](o[k]); } };
}
export function textura(gl, uni, { w, h, datos, img, fmt = 'RGBA8', repite = true, mip = true }) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + uni); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  const F = { RGBA8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], RGBA32F: [gl.RGBA32F, gl.RGBA, gl.FLOAT] }[fmt];
  if (img) gl.texImage2D(gl.TEXTURE_2D, 0, F[0], F[1], F[2], img); else gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, F[1], F[2], datos || null);
  const fl = fmt == 'RGBA32F', env = repite ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, env); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, env);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip && !fl) { gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  return t;
}
// piezas sencillas: posición + normal
export function pieza(tipo, a = 24, b = 14) {
  const v = [], ix = [];
  if (tipo == 'caja') { for (const [n, u, w] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) { const o = v.length / 6; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(...n.map((q, i) => (q + u[i] * s + w[i] * t) / 2), ...n); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
  else {
    const fila = (i, j) => { const u = i / a * 6.2832, w = j / b; if (tipo == 'bola') { const f = w * Math.PI, n = [Math.sin(f) * Math.cos(u), Math.cos(f), Math.sin(f) * Math.sin(u)]; return [...n, ...n]; } if (tipo == 'tubo') return [Math.cos(u), w - .5, Math.sin(u), Math.cos(u), 0, Math.sin(u)]; const f = w * 6.2832, r = .16; return [(1 + r * Math.cos(f)) * Math.cos(u), (1 + r * Math.cos(f)) * Math.sin(u), r * Math.sin(f), Math.cos(f) * Math.cos(u), Math.cos(f) * Math.sin(u), Math.sin(f)]; };
    if (tipo == 'tubo') b = 1;
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) v.push(...fila(i, j));
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const k = j * (a + 1) + i; ix.push(k, k + 1, k + a + 1, k + 1, k + a + 2, k + a + 1); }
  }
  return { v: new Float32Array(v), ix: new Uint16Array(ix) };
}
