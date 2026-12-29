// ---- Pantalla: junta el sitio pintado, el humo y la llama en la tarjeta gráfica ----
// La simulación da dos números por celda: temperatura y humo. De la temperatura sale la llama y, aparte,
// cuánta luz llega a cada rincón: el sitio está pintado sin luz y se ve solo por donde lo alumbra el fuego.
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = vec2(p.x, 1. - p.y) ; gl_Position = vec4(p*2.-1., 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 sale;
uniform sampler2D F, B, A, L, M; uniform vec2 g, lz, r; uniform float t, detalle, halo; uniform vec3 amb, humo;
float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
// lectura bicúbica: con la rejilla tan gruesa, la lineal deja ver los cuadros
vec4 cub(sampler2D s, vec2 q, vec2 n){ vec2 c = q*n - .5, f = fract(c); c -= f; vec2 f2 = f*f, f3 = f2*f, w0 = 1.-3.*f+3.*f2-f3, w1 = 4.-6.*f2+3.*f3, w2 = 1.+3.*f+3.*f2-3.*f3, w3 = f3, a = w0+w1, b = w2+w3;
 vec2 u = (c - .5 + w1/a)/n, v = (c + 1.5 + w3/b)/n; a /= 6.; b /= 6.;
 return a.y*(a.x*texture(s, u) + b.x*texture(s, vec2(v.x, u.y))) + b.y*(a.x*texture(s, vec2(u.x, v.y)) + b.x*texture(s, v)); }
vec3 llama(float x){ return vec3(.95,.13,.015)*smoothstep(.16,.62,x)*.8 + vec3(.9,.3,.02)*smoothstep(.42,1.,x)*.9 + vec3(.6,.55,.22)*smoothstep(.85,1.6,x)*1.3; }
void main(){
 vec2 px = uv*g/g.y; vec4 f = cub(F, uv, g);
 // lenguas: dos ruidos que suben con el aire caliente y muerden el borde de la llama
 float n = ruido(vec2(px.x*26., px.y*13. + t*5.2))*.62 + ruido(vec2(px.x*58. + 7., px.y*26. + t*9.))*.38, T = f.r*(1. + (n - .52)*1.25*detalle*smoothstep(.02,.35,f.r)*(1. - .55*smoothstep(.9,1.5,f.r)));
 float gx = texture(F, uv + vec2(1.5/g.x, 0)).r - texture(F, uv - vec2(1.5/g.x, 0)).r; vec2 q = uv + vec2(gx*.006, (n - .5)*.004*min(1., f.r*2.)); // el aire caliente tiembla
 float luz = max(0., cub(L, uv, lz).r); vec3 calida = vec3(1., .5, .18)*luz + vec3(.6, .06, 0.)*sqrt(luz)*.12;
 float tapa = 1. - smoothstep(.1, .9, T)*.75; vec3 b = pow(texture(B, q).rgb, vec3(2.2)); float al = texture(A, q).r; vec3 c = b*mix(vec3(1.), amb + calida*2.1, al);
 float m = smoothstep(.42, .58, cub(M, uv, g).r + (ruido(px*70.) - .5)*.16); // paredes dibujadas: piedra
 if (m > 0.) { float j = ruido(px*34.)*.5 + ruido(px*90.)*.5, bi = cub(M, uv - vec2(0., 1.2/g.y), g).r; c = mix(c, vec3(.34,.27,.22)*(.55 + .7*j)*(amb*1.6 + calida*2.4 + .02 + .25*(1. - smoothstep(.3,.8,bi))*calida), m); }
 float a = 1. - exp(-f.g*1.15); vec3 hc = humo*(amb*2.4 + calida*.75 + vec3(.9,.2,.05)*smoothstep(.05,.5,f.r)*.5); c = mix(c, hc, a*.94*(1. - m));
 c = c*mix(1., tapa, 1. - m) + llama(T)*(1. - m) + vec3(1., .36, .1)*luz*halo;
 c = mix(c, 1. - .28*exp(-(c - .72)/.28), step(.72, c)); c = pow(c, vec3(1./2.2)); sale = vec4(c + (h(uv*r + t) - .5)/160., 1.); }`;
const VCH = `#version 300 es
in vec4 e; uniform vec2 g; uniform float k; out float v; void main(){ gl_Position = vec4(e.x/g.x*2.-1., 1.-e.y/g.y*2., 0., 1.); gl_PointSize = e.w*k; v = e.z; }`;
const FCH = `#version 300 es
precision highp float; in float v; out vec4 sale; void main(){ vec2 d = gl_PointCoord - .5; float a = exp(-dot(d,d)*22.); sale = vec4(vec3(1., .42 + .4*v, .1 + .35*v*v)*a*min(1., v*2.), 1.); }`;
class Pantalla {
  constructor(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return; this.cv = cv;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); return p; };
    this.p = prog(VERT, FRAG); this.ch = prog(VCH, FCH); this.u = new Proxy({}, { get: (o, k) => o[k] ??= gl.getUniformLocation(this.p, k) });
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); let l = gl.getAttribLocation(this.p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    this.vch = gl.createVertexArray(); gl.bindVertexArray(this.vch); gl.bindBuffer(gl.ARRAY_BUFFER, this.bch = gl.createBuffer()); l = gl.getAttribLocation(this.ch, 'e'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0);
    this.tx = ['F', 'B', 'A', 'L', 'M'].map(() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); this.chispas = [];
  }
  rejilla(nx, ny) { // LX × LY: la rejilla, mucho más gruesa, en la que se calcula la luz
    this.nx = nx; this.ny = ny; this.fg = new Float32Array(nx * ny * 2); this.LX = nx > ny ? 40 : 22; this.LY = Math.max(8, Math.round(this.LX * ny / nx)); this.luz = new Float32Array(this.LX * this.LY); this.muro = new Uint8Array(nx * ny); this.chispas.length = 0;
  }
  sitio(color, alcance) { const gl = this.gl; [color, alcance].forEach((c, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, this.tx[1 + i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }); }
  paredes(base, escena) { const gl = this.gl; for (let i = 0; i < base.length; i++) this.muro[i] = base[i] && !escena[i] ? 255 : 0; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.tx[4]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, this.nx, this.ny, 0, gl.RED, gl.UNSIGNED_BYTE, this.muro); }
  // cada bloque caliente alumbra según la distancia, como una lámpara colgada un poco por delante del sitio
  alumbra(T, fuerza) {
    const { nx, ny, LX, LY, luz } = this, s = Math.max(4, Math.round(nx / 22)), foco = [];
    for (let j = 0; j < ny; j += s) for (let i = 0; i < nx; i += s) { let e = 0; for (let b = j; b < Math.min(ny, j + s); b += 2) for (let a = i; a < Math.min(nx, i + s); a += 2) { const v = T[a + b * nx]; if (v > 0.25) e += v * v; } if (e > 0.05) foco.push((i + s / 2) / ny, (j + s / 2) / ny, e * 4 / (ny * ny)); }
    let tot = 0; for (let k = 2; k < foco.length; k += 3) tot += foco[k]; this.calor = tot; const tope = tot > 0.03 ? 0.03 / tot * (1 + Math.log(tot / 0.03) * 0.5) : 1; // una llama enorme no lo quema todo
    for (let j = 0; j < LY; j++) for (let i = 0; i < LX; i++) { const x = (i + 0.5) / LX * nx / ny, y = (j + 0.5) / LY; let l = 0; for (let k = 0; k < foco.length; k += 3) { const dx = foco[k] - x, dy = foco[k + 1] - y; l += foco[k + 2] / (dx * dx + dy * dy + 0.02); } luz[i + j * LX] = l * fuerza * tope; }
  }
  salta(f, dt, cuantas) { // chispas: nacen donde quema y se las lleva el aire
    const { chispas: c, nx, ny } = this;
    for (let k = 0; k < cuantas; k++) { const i = 1 + Math.random() * (nx - 2) | 0, j = 1 + Math.random() * (ny - 2) | 0; if (f.T[i + j * nx] > 0.85 && c.length < 160 && Math.random() < 0.55) c.push({ x: i, y: j, v: 1, d: 0.3 + Math.random() * 0.75, s: 0.5 + Math.random(), a: Math.random() * 6 }); }
    for (let k = c.length - 1; k >= 0; k--) { const e = c[k], q = Math.max(0, Math.min(nx - 1, e.x | 0)) + Math.max(0, Math.min(ny - 1, e.y | 0)) * nx; e.a += dt * 7; e.x += dt * (f.u[q] * 0.8 + Math.sin(e.a) * 7); e.y += dt * (f.v[q] * 0.8 - 7); e.v -= dt * e.d; if (e.v <= 0 || e.y < 0 || f.solid[q]) c.splice(k, 1); }
  }
  pinta(f, o) {
    const { gl, u, nx, ny, fg } = this; for (let i = 0, k = 0; i < f.T.length; i++) { fg[k++] = f.T[i]; fg[k++] = f.D[i]; }
    this.alumbra(f.T, o.fuerza); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.useProgram(this.p); gl.disable(gl.BLEND); gl.bindVertexArray(this.quad);
    const sube = (i, w, h, dentro, fmt, d) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tx[i]); gl.texImage2D(gl.TEXTURE_2D, 0, dentro, w, h, 0, fmt, gl.FLOAT, d); };
    sube(0, nx, ny, gl.RG16F, gl.RG, fg); sube(3, this.LX, this.LY, gl.R16F, gl.RED, this.luz);
    ['F', 'B', 'A', 'L', 'M'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tx[i]); gl.uniform1i(u[n], i); });
    gl.uniform2f(u.g, nx, ny); gl.uniform2f(u.lz, this.LX, this.LY); gl.uniform2f(u.r, this.cv.width, this.cv.height); gl.uniform1f(u.t, o.t % 1000); gl.uniform1f(u.detalle, o.detalle); gl.uniform1f(u.halo, o.halo); gl.uniform3fv(u.amb, o.amb); gl.uniform3fv(u.humo, o.humo); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (this.chispas.length) { const d = new Float32Array(this.chispas.length * 4); this.chispas.forEach((e, i) => d.set([e.x, e.y, e.v, e.s], i * 4)); gl.useProgram(this.ch); gl.bindVertexArray(this.vch); gl.bindBuffer(gl.ARRAY_BUFFER, this.bch); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); gl.uniform2f(gl.getUniformLocation(this.ch, 'g'), nx, ny); gl.uniform1f(gl.getUniformLocation(this.ch, 'k'), Math.max(5, Math.min(this.cv.width, this.cv.height) / 85)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, this.chispas.length); }
  }
}
