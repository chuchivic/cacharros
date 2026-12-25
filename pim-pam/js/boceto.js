/* Fase 3: el punto sin pintar. Un visor gris para juzgar solo el movimiento. */
import { mat, v3 } from './pintor.js';
import { pelota, angulo, GOLPES, BOTES } from './golpe.js';
import { MESA } from './punto.js';
import { Cuerpos } from './cuerpos.js';
const $ = s => document.querySelector(s), lim = (v, a, b) => v < a ? a : v > b ? b : v, cv = $('#c'), Q = new URLSearchParams(location.search), calma = matchMedia('(prefers-reduced-motion:reduce)').matches;
const CAB = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
const VS = CAB + `layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;layout(location=3)in uvec4 j;layout(location=4)in vec4 w;
uniform mat4 VP,M,H[24];uniform int piel;out vec3 P,N,C;void main(){mat4 m=piel==1?H[j.x]*w.x+H[j.y]*w.y+H[j.z]*w.z+H[j.w]*w.w:M;vec4 q=m*vec4(p,1);P=q.xyz;N=mat3(m)*n.xyz;C=c.rgb*c.rgb;gl_Position=VP*q;}`;
const FS = CAB + `in vec3 P,N,C;uniform vec3 ojo,luz;uniform mat4 SVP;uniform sampler2DShadow S;uniform float plana;out vec4 o;
float som(vec3 p){vec4 q=SVP*vec4(p,1);vec3 c=q.xyz/q.w*.5+.5;if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return 1.;float s=0.;for(int i=0;i<9;i++)s+=texture(S,vec3(c.xy+(vec2(i%3,i/3)-1.)*.0007,c.z));return s/9.;}
void main(){if(plana>.5){o=vec4(pow(C,vec3(.4545)),1);return;}vec3 n=normalize(N),V=normalize(ojo-P),l=normalize(luz-P);if(!gl_FrontFacing)n=-n;float s=som(P+n*.12);vec3 k=C*(vec3(1.,.95,.88)*1.05*max(dot(n,l),0.)*s+vec3(.34,.37,.42)*(.62+.38*n.y)+vec3(.12)*pow(1.-max(dot(n,V),0.),3.));
  float d=length(P-ojo);k=mix(k,vec3(.062,.064,.07),smoothstep(70.,190.,d));o=vec4(pow(k/(1.+k*.25),vec3(.4545)),1);}`;
const VZ = CAB + `layout(location=0)in vec3 p;layout(location=3)in uvec4 j;layout(location=4)in vec4 w;uniform mat4 VP,M,H[24];uniform int piel;void main(){mat4 m=piel==1?H[j.x]*w.x+H[j.y]*w.y+H[j.z]*w.z+H[j.w]*w.w:M;gl_Position=VP*m*vec4(p,1);}`;
let g, cu, pr, pz, som, malla, fijas = [], bola, hilo, w, h, s = -1.2, anda = !calma, vel = 1, sucio = true; const INI = -1.4, FIN = 1.5;
const cam = { az: .75, al: .16, d: 62, c: [-24, -3.5, 8] }, meta = { ...cam, c: [...cam.c] };
const VISTAS = { Grada: { az: 2.61, al: .16, d: 78, c: [-28, -4, 0] }, Devuelve: { az: -1.95, al: .24, d: 36, c: [-1, -4, 4] }, Ataca: { az: 1.75, al: .06, d: 36, c: [-57, -3.5, -5] }, Golpe: { az: 3.62, al: .12, d: 13, c: [.4, .2, 1.6] } };
function prog(a, b) { const p = g.createProgram(); for (const [t, x] of [[g.VERTEX_SHADER, a], [g.FRAGMENT_SHADER, b]]) { const s = g.createShader(t); g.shaderSource(s, x); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s)); g.attachShader(p, s) } g.linkProgram(p); const U = {}; return { p, u: n => U[n] ??= g.getUniformLocation(p, n) } }
/* mallas sencillas: posición, normal y color */
function hace(v, t) { const a = g.createVertexArray(); g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 3, g.FLOAT, false, 36, i * 12) } g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), g.STATIC_DRAW); return { a, n: t.length } }
function caja(L, a, b, col) { const v = [], t = []; for (let e = 0; e < 3; e++) for (const s of [0, 1]) { const n = [0, 0, 0]; n[e] = s * 2 - 1; const k = v.length / 9; for (let i = 0; i < 4; i++) { const q = [0, 0, 0]; q[e] = s ? b[e] : a[e]; q[(e + 1) % 3] = i & 1 ? b[(e + 1) % 3] : a[(e + 1) % 3]; q[(e + 2) % 3] = i & 2 ? b[(e + 2) % 3] : a[(e + 2) % 3]; v.push(...L(q), ...L(n), ...col) } t.push(...(s ? [k, k + 1, k + 3, k, k + 3, k + 2] : [k, k + 3, k + 1, k, k + 2, k + 3])) } return hace(v, t) }
function esfera(R) { const v = [], t = [], A = 40, B = 24; for (let i = 0; i <= B; i++) for (let j = 0; j <= A; j++) { const a = i / B * Math.PI, b = j / A * 2 * Math.PI, n = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)], c = Math.abs(n[1]) < .2 ? [.30, .32, .38] : [1.08, 1.05, .98]; v.push(...n.map(x => x * R), ...n, ...c); if (i < B && j < A) { const k = i * (A + 1) + j; t.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2) } } return hace(v, t) }
function monta(ind, bin) {
  g = cv.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' }); if (!g) throw Error('WebGL2'); cu = new Cuerpos(ind, bin); pr = prog(VS, FS); pz = prog(VZ, CAB + 'void main(){}');
  const a = g.createVertexArray(); g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Uint8Array(bin, ind.verts[0], ind.verts[1] * 28), g.STATIC_DRAW);
  [0, 1, 2, 3, 4].forEach(i => g.enableVertexAttribArray(i)); g.vertexAttribPointer(0, 3, g.FLOAT, false, 28, 0); g.vertexAttribPointer(1, 4, g.BYTE, true, 28, 12); g.vertexAttribPointer(2, 4, g.UNSIGNED_BYTE, true, 28, 16); g.vertexAttribIPointer(3, 4, g.UNSIGNED_BYTE, 28, 20); g.vertexAttribPointer(4, 4, g.UNSIGNED_BYTE, true, 28, 24);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, ind.tris[0], ind.tris[1] * 2), g.STATIC_DRAW); malla = { a, n: ind.tris[1] };
  const c = Math.cos(MESA.giro), k = Math.sin(MESA.giro), L = q => [c * q[0] - k * q[2], q[1], k * q[0] + c * q[2]], [x0, x1] = MESA.x, [z0, z1] = MESA.z, y = MESA.y, S = MESA.suelo, B = [.86, .86, .86], V = [.36, .42, .44], O = [.24, .24, .25], xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
  fijas = [caja(L, [x0, y - .3, z0], [x1, y, z1], V), caja(L, [x0, y, z0], [x1, y + .015, z0 + .2], B), caja(L, [x0, y, z1 - .2], [x1, y + .015, z1], B), caja(L, [x0, y, z0], [x0 + .2, y + .015, z1], B), caja(L, [x1 - .2, y, z0], [x1, y + .015, z1], B), caja(L, [x0, y, zm - .04], [x1, y + .015, zm + .04], B), caja(L, [xm - .03, y + 1.4, z0 - 1.5], [xm + .03, y + 1.525, z1 + 1.5], B), caja(L, [xm - .01, y, z0 - 1.5], [xm + .01, y + 1.4, z1 + 1.5], [.42, .42, .43]), ...[[x0 + 3, z0 + 2], [x0 + 3, z1 - 2.4], [x1 - 3.4, z0 + 2], [x1 - 3.4, z1 - 2.4]].map(([a, b]) => caja(L, [a, S, b], [a + .4, y - .3, b + .4], O)), caja(q => q, [-160, S - .5, -130], [110, S, 130], [.52, .50, .49])];
  bola = esfera(.2); hilo = { a: g.createVertexArray(), b: g.createBuffer() }; g.bindVertexArray(hilo.a); g.bindBuffer(g.ARRAY_BUFFER, hilo.b); for (let i = 0; i < 3; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 3, g.FLOAT, false, 36, i * 12) }
  g.vertexAttribI4ui(3, 0, 0, 0, 0); /* lo que no es cuerpo no trae huesos, y WebGL pide que el tipo cuadre */
  const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, 2048, 2048); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); som = { t, f: g.createFramebuffer() }; g.bindFramebuffer(g.FRAMEBUFFER, som.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0);
}
const ID = mat.de([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]);
function cuadro() {
  const t = s, p = pelota(t), H = [cu.piel(0, t), cu.piel(1, t)], luz = [-30, 70, -25], sv = mat.por(mat.persp(.85, 1, 30, 150), mat.mira(luz, [-27, -8, 6], [0, 0, 1]));
  const alto = w < h, D = cam.d * (alto ? 1.55 : 1), ojo = v3.sum(cam.c, v3.esc([Math.cos(cam.al) * Math.sin(cam.az), Math.sin(cam.al), Math.cos(cam.al) * Math.cos(cam.az)], D)); ojo[1] = Math.max(ojo[1], MESA.suelo + .5); const VP = mat.por(mat.persp(.62, w / h, Math.max(.2, D * .03), 400), mat.mira(ojo, cam.c));
  const bm = mat.de(...mat.eje([0, 0, 1], angulo(t)), p), dib = q => { for (const k of [0, 1]) { g.uniform1i(q.u('piel'), 1); g.uniformMatrix4fv(q.u('H'), false, H[k]); g.bindVertexArray(malla.a); g.drawElements(g.TRIANGLES, malla.n, g.UNSIGNED_SHORT, 0) } g.uniform1i(q.u('piel'), 0); g.uniformMatrix4fv(q.u('M'), false, bm); g.bindVertexArray(bola.a); g.drawElements(g.TRIANGLES, bola.n, g.UNSIGNED_SHORT, 0); g.uniformMatrix4fv(q.u('M'), false, ID); for (const f of fijas) { g.bindVertexArray(f.a); g.drawElements(g.TRIANGLES, f.n, g.UNSIGNED_SHORT, 0) } };
  g.enable(g.DEPTH_TEST); g.bindFramebuffer(g.FRAMEBUFFER, som.f); g.viewport(0, 0, 2048, 2048); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(pz.p); g.uniformMatrix4fv(pz.u('VP'), false, sv); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 3); dib(pz); g.disable(g.POLYGON_OFFSET_FILL);
  g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.clearColor(.272, .276, .288, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.useProgram(pr.p); g.uniformMatrix4fv(pr.u('VP'), false, VP); g.uniformMatrix4fv(pr.u('SVP'), false, sv); g.uniform3fv(pr.u('ojo'), ojo); g.uniform3fv(pr.u('luz'), luz); g.uniform1f(pr.u('plana'), 0); g.bindTexture(g.TEXTURE_2D, som.t); dib(pr);
  /* la estela: por dónde ha pasado la pelota en las últimas centésimas */
  const v = [], K = 48; for (let i = 0; i <= K; i++) { const u = i / K * .16, a = pelota(t - u), b = pelota(t - u - .001), d = v3.uni(v3.res(a, b)), l = v3.uni(v3.cruz(d, v3.res(ojo, a))), r = .16 * (1 - i / K), q = .95 - .55 * i / K; for (const s of [1, -1]) v.push(...v3.sum(a, v3.esc(l, s * r)), 0, 1, 0, q, q * .82, q * .55) }
  g.uniform1f(pr.u('plana'), 1); g.bindVertexArray(hilo.a); g.bindBuffer(g.ARRAY_BUFFER, hilo.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLE_STRIP, 0, v.length / 9);
  $('#v').textContent = (t < 0 ? '−' : '+') + Math.abs(t).toFixed(2).replace('.', ',') + ' s'; if (document.activeElement !== $('#t') || anda) $('#t').value = (t - INI) / (FIN - INI);
}
let antes = 0; function bucle(a) {
  const dt = Math.min(.05, (a - antes) / 1000 || 0); antes = a; if (anda) { s += dt * vel; if (s > FIN) s = INI; sucio = true }
  let m = 0; for (const k of ['az', 'al', 'd']) { const x = (meta[k] - cam[k]) * (calma ? 1 : 1 - Math.exp(-dt * 6)); cam[k] += x; m += Math.abs(x) } cam.c = v3.mez(cam.c, meta.c, calma ? 1 : 1 - Math.exp(-dt * 6)); if (m > 1e-4 || v3.lar(v3.res(cam.c, meta.c)) > .01) sucio = true;
  if (sucio && !document.hidden) { sucio = false; cuadro() } requestAnimationFrame(bucle);
}
function pausa(p) { anda = !p; $('#play').textContent = p ? '▶' : '❚❚'; $('#play').setAttribute('aria-label', p ? 'Seguir' : 'Pausa'); sucio = true }
/* en vertical no caben los dos de lado: se mira desde detrás del que devuelve */
const DETRAS = { az: 1.36, al: .24, d: 74, c: [-22, -5, 4] };
function va(n) { const q = n === 'Grada' && innerWidth < innerHeight ? DETRAS : VISTAS[n]; Object.assign(meta, q, { c: [...q.c] }); meta.az += Math.round((cam.az - meta.az) / 6.28319) * 6.28319; for (const b of document.querySelectorAll('#vistas button')) b.setAttribute('aria-pressed', b.textContent === n); sucio = true }
function manos() {
  const P = new Map; let pd = 0; const gira = (x, y) => { meta.az -= x * .006; meta.al = lim(meta.al + y * .005, -.15, 1.5); sucio = true }, zoom = k => { meta.d = lim(meta.d * k, 2, 140); sucio = true };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); pd = 0 });
  cv.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const x = e.clientX - a[0], y = e.clientY - a[1]; P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) gira(x, y); else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pd) zoom(pd / d); pd = d; gira(x * .5, y * .5) } });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { P.delete(e.pointerId); pd = 0 });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)) }, { passive: false });
  cv.addEventListener('keydown', e => { const k = { ArrowLeft: () => gira(-30, 0), ArrowRight: () => gira(30, 0), ArrowUp: () => gira(0, 30), ArrowDown: () => gira(0, -30), '+': () => zoom(.88), '-': () => zoom(1.14), ' ': () => pausa(anda) }[e.key]; if (k) { k(); e.preventDefault() } });
  $('#play').onclick = () => pausa(anda); $('#t').oninput = e => { pausa(true); s = INI + e.target.value * (FIN - INI); sucio = true }; $('#vel').onclick = () => { vel = { 1: .25, .25: .05, .05: 1 }[vel]; $('#vel').textContent = { 1: 'Tiempo real', .25: '4 veces más lento', .05: '20 veces más lento' }[vel] };
  for (const n in VISTAS) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => va(n); $('#vistas').append(b) }
}
function mide() { const d = Math.min(devicePixelRatio || 1, 2); w = cv.width = Math.round(innerWidth * d); h = cv.height = Math.round(innerHeight * d); sucio = true }
try {
  const [i, b] = await Promise.all([fetch('datos/jugadores.json').then(r => { if (!r.ok) throw 0; return r.json() }), fetch('datos/jugadores.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer() })]);
  monta(i, b); mide(); addEventListener('resize', mide); manos(); va('Grada'); Object.assign(cam, meta); pausa(!anda); $('#mandos').hidden = $('#vistas').hidden = false; $('#aviso').textContent = '';
  window.pimpam = { cu, ve(o) { pausa(true); s = o.t; if (o.vista) va(o.vista); for (const k of ['az', 'al', 'd', 'c']) if (k in o) meta[k] = o[k]; Object.assign(cam, meta); cuadro(); return g.getError() } };
  requestAnimationFrame(bucle);
} catch (e) { console.error(e); $('#aviso').textContent = e instanceof Error && /WebGL2/.test(e.message) ? 'Este navegador no tiene WebGL2.' : 'No se han podido cargar los jugadores. Prueba a recargar la página.' }
