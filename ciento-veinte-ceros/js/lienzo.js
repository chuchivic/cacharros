// Dibujo en WebGL 2. Dos cosas: el árbol real, trazo a trazo, y la red que sigue desde la quinta jugada.
// La red se dibuja una vez en una textura que guarda, en cada punto, cuándo le llega la tinta; cada fotograma solo compara. No hay fundido.
import { LADO, CORRE, leeRed } from './red.js';
import { HONDO, VAIVEN } from './guion.js';
const ESC = 1.1;   // los puntos de control pueden salirse un poco del disco

const V_RAMA = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 b;
uniform vec2 centro, lienzo; uniform float radio, segs, grueso, punta, pluma, crece, reparto; out float lado; out float medio; out float tinta;
void main(){ float g=clamp(crece*(1.+reparto)-reparto*fract(sin(float(gl_InstanceID)*12.9898)*43758.5453),0.,1.); if(g<=0.){ gl_Position=vec4(2,2,2,1); return; }
 float t=float(gl_VertexID>>1)/segs*g, s=1.-t, l=float(gl_VertexID&1)*2.-1.;
 vec2 A=(a.xy*${ESC}-centro)*radio, B=(a.zw*${ESC}-centro)*radio, C=(b.xy*${ESC}-centro)*radio, D=(b.zw*${ESC}-centro)*radio;
 vec2 p=s*s*s*A+3.*s*s*t*B+3.*s*t*t*C+t*t*t*D, d=s*s*(B-A)+2.*s*t*(C-B)+t*t*(D-C); float m=length(d); d=m>1e-5?d/m:vec2(1,0);
 float w=max(mix(grueso,punta,t)*radio,pluma); tinta=min(1.,w); w=max(1.,w); medio=w*.5; lado=l*(medio+.7);
 p+=vec2(-d.y,d.x)*lado; gl_Position=vec4(p/lienzo*2.,0,1); }`;
const F_RAMA = `#version 300 es
precision highp float; in float lado; in float medio; in float tinta; uniform vec3 color; out vec4 o;
void main(){ float k=clamp(medio+.5-abs(lado),0.,1.)*tinta; o=vec4(color*k,k); }`;
const V_RED = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec3 b; uniform vec2 corre; out vec2 q; flat out vec2 e; flat out float l, r;
void main(){ int v=gl_VertexID; vec2 d=a.zw; l=length(d); vec2 u=l>0.?d/l:vec2(1,0); r=b.z*.5; vec2 k=vec2((v&1)==0?-r:l+r, v<2?-r:r); q=k; e=b.xy;
 gl_Position=vec4((a.xy+corre+u*k.x+vec2(-u.y,u.x)*k.y)/${LADO}.*2.-1.,0,1); }`;
const F_RED = `#version 300 es
precision highp float; in vec2 q; flat in vec2 e; flat in float l, r; out vec4 o;
void main(){ float k=clamp(q.x,0.,l); if(distance(q,vec2(k,0))>r) discard; o=vec4(l>0.?mix(e.x,e.y,k/l):e.x); }`;
const V_TODO = `#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1); }`;
// Cada punto del papel: su radio y su ángulo dicen qué téxel mirar; hay tinta si el frente ya pasó y se ha cumplido su espera
const F_PAPEL = `#version 300 es
precision highp float; precision highp int; uniform highp sampler2D red; uniform vec2 centro, lienzo; uniform float radio, frente; uniform vec3 papel, tinta; out vec4 o;
const float L=${LADO}., PI=3.14159265;
float hay(ivec2 c,float h){ int v=c.y>>11; c=ivec2((c.x-v*${CORRE})&${LADO - 1}, c.y&${LADO - 1}); return texelFetch(red,c,0).r<=h?1.:0.; }
float mota(vec2 p){ return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 g=gl_FragCoord.xy-lienzo*.5, p=g/radio+centro; float r=length(p), k=0.; 
 if(frente>-.4){ float a=atan(p.y,p.x), borde=.965*(.9+.045*sin(3.*a+1.)+.03*sin(5.*a+4.)+.022*sin(11.*a)), u=log(max(r/borde,1e-5));
  float on=.5*sin(a*2.+1.3*u+.8)+.3*sin(a*5.-2.1*u+2.)+.2*sin(a*9.+3.7*u);
  // Dentro del disco también siguen creciendo las ramas, pero con retraso: ahí ya había tinta
  float h=(frente+${VAIVEN}*on-(u<0.?min(.55,-u*3.):u))/${HONDO};
  if(h>=1.) k=1.; else if(h>0.){ float f=3.*L/(2.*PI); vec2 q=vec2(a+PI,u)*f; q+=vec2(26.*sin(u*3.1+a*2.)+9.*sin(u*7.3-a*4.),0.); float paso=f/(r*radio);
   if(paso<1.15){ q-=.5; ivec2 c=ivec2(floor(q)); vec2 m=q-floor(q); m=clamp((m-.5)/max(paso,.35)+.5,0.,1.); k=mix(mix(hay(c,h),hay(c+ivec2(1,0),h),m.x),mix(hay(c+ivec2(0,1),h),hay(c+ivec2(1),h),m.x),m.y); }
   else { vec2 d=normalize(p); for(int i=0;i<8;i++){ vec2 s=(vec2(fract(float(i)*.625+.06),float(i)/8.+.06)-.5)*paso; k+=hay(ivec2(floor(q+vec2(-d.y*s.x+d.x*s.y,d.x*s.x+d.y*s.y))),h); } k/=8.; } } }
 vec3 c=papel*(1.-.022*mota(g/1.5)-.02*mota(g/vec2(9.,2.))); o=vec4(mix(c,tinta,k),1.); }`;

// Los átomos: puntos de papel sobre el negro. El primero es el que queda
const V_ASTRO = `#version 300 es
precision highp float; uniform float dpr, cuantas, una, deriva; out float r;
float h(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ float i=float(gl_VertexID); vec2 p=vec2(h(i+.3),h(i+7.7))*2.-1.; float m=h(i+3.1), a; if(gl_VertexID==0){ p=vec2(.36,.34); a=una; m=.985; } else a=clamp((cuantas-h(i+11.9)*.9)*10.,0.,1.);
 r=(.42+.5*m*m+1.1*pow(m,24.))*a*dpr; gl_Position=vec4(p*(1.12-.22*deriva*(.4+m)),0,1); if(r<=0.01) gl_Position=vec4(2,2,2,1); gl_PointSize=2.*r+2.; }`;
const F_ASTRO = `#version 300 es
precision highp float; in float r; uniform vec3 color; out vec4 o; void main(){ float k=clamp(r+.5-length(gl_PointCoord-.5)*(2.*r+2.),0.,1.)*min(1.,r); o=vec4(color*k,k); }`;

function programa(gl, v, f) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
}

/** Lee datos/arbol.bin: cuántos hijos tiene cada nodo y dónde está. */
export function leeArbol(buf) {
  const N = [20, 400, 8902, 197281], cab = 1 + 20 + 400 + 8902, u8 = new Uint8Array(buf, 0, cab), i16 = new Int16Array(buf, cab + cab % 2), hijos = [], pos = [];
  let o = 0; for (const n of [1, 20, 400, 8902]) { hijos.push(u8.subarray(o, o + n)); o += n; } o = 0; for (const n of N) { pos.push(i16.subarray(o, o + n * 2)); o += n * 2; }
  return { N, hijos, pos };
}
/** Cada rama es una curva que sale en la dirección en que llegó su padre: por eso se abren como raíces. */
function curvas({ N, hijos, pos }) {
  const E = 1 / 32000, tan = [new Float32Array(2)], sale = []; let q;
  for (let k = 0; k < 4; k++) {
    const P = k ? pos[k - 1] : [0, 0], C = pos[k], t = new Float32Array(N[k] * 2), r = new Int16Array(N[k] * 8), pon = (v) => Math.max(-32767, Math.min(32767, Math.round(v / ESC * 32767))); q = 0; let nieto = 0;
    for (let i = 0; i < hijos[k].length; i++) for (let h = 0; h < hijos[k][i]; h++, q++) {
      const ax = P[i * 2] * E, ay = P[i * 2 + 1] * E, dx = C[q * 2] * E, dy = C[q * 2 + 1] * E, l = Math.hypot(dx - ax, dy - ay) || 1e-6; let tx = (dx - ax) / l, ty = (dy - ay) / l;
      if (k < 3) { let mx = 0, my = 0; const n = hijos[k + 1][q]; for (let j = 0; j < n; j++, nieto++) { mx += pos[k + 1][nieto * 2] * E; my += pos[k + 1][nieto * 2 + 1] * E; } mx = mx / n - dx; my = my / n - dy; const m = Math.hypot(mx, my) || 1; tx = tx * 0.35 + mx / m; ty = ty * 0.35 + my / m; const g = Math.hypot(tx, ty) || 1; tx /= g; ty /= g; }
      t[q * 2] = tx; t[q * 2 + 1] = ty; const px = tan[k][i * 2], py = tan[k][i * 2 + 1], o = q * 8, z = Math.sin(q * 12.9898) * 0.16;
      const bx = k ? ax + px * l * 0.42 : ax + (dx - ax) * 0.3 - (dy - ay) * z * 1.6, by = k ? ay + py * l * 0.42 : ay + (dy - ay) * 0.3 + (dx - ax) * z * 1.6, cx = k < 3 ? dx - tx * l * 0.38 : dx - (dx - ax) * 0.35 + (dy - ay) * z, cy = k < 3 ? dy - ty * l * 0.38 : dy - (dy - ay) * 0.35 - (dx - ax) * z;
      [ax, ay, bx, by, cx, cy, dx, dy].forEach((v, w) => { r[o + w] = pon(v); });
    } tan.push(t); sale.push(r);
  } return sale;
}

export function crearLienzo(canvas, arbol, bufRed) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const rama = programa(gl, V_RAMA, F_RAMA), papel = programa(gl, V_TODO, F_PAPEL), astro = programa(gl, V_ASTRO, F_ASTRO), datos = curvas(arbol), caras = datos.map((d) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; });
  const vacia = gl.createVertexArray(), va = gl.createVertexArray(), rojo = gl.createBuffer(); gl.bindVertexArray(va); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
  // Las 400 regiones de dos jugadas, con su caja, para no mandar a la tarjeta lo que queda fuera de la pantalla
  const zonas = []; { let a3 = 0, a4 = 0; for (let i = 0; i < 400; i++) { const z = { n3: a3, n4: a4, x0: 9, y0: 9, x1: -9, y1: -9 }; for (let h = arbol.hijos[2][i]; h--; a3++) a4 += arbol.hijos[3][a3]; z.m3 = a3 - z.n3; z.m4 = a4 - z.n4; for (const [d, n, m] of [[datos[2], z.n3, z.m3], [datos[3], z.n4, z.m4]]) for (let o = n * 8; o < (n + m) * 8; o += 2) { const x = d[o] / 32767 * ESC, y = d[o + 1] / 32767 * ESC; if (x < z.x0) z.x0 = x; if (x > z.x1) z.x1 = x; if (y < z.y0) z.y0 = y; if (y > z.y1) z.y1 = y; } zonas.push(z); } }

  // La red, una sola vez: el valor que queda en cada téxel es el del primer trazo que lo pisa (mezcla MIN)
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, LADO, LADO); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  { const red = programa(gl, V_RED, F_RED), fb = gl.createFramebuffer(), vb = gl.createVertexArray(), b = gl.createBuffer(), { n, trazos } = leeRed(bufRed); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, LADO, LADO); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindVertexArray(vb); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, trazos, gl.STATIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    gl.enable(gl.BLEND); gl.blendEquation(gl.MIN); gl.useProgram(red.p); for (const v of [-1, 0, 1]) for (const h of [-1, 0, 1, 2]) { const x = v * CORRE + h * LADO; if (Math.abs(x) <= LADO + CORRE) { gl.uniform2f(red.u.corre, x, v * LADO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } }
    gl.blendEquation(gl.FUNC_ADD); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteBuffer(b); gl.deleteVertexArray(vb); gl.deleteFramebuffer(fb); }

  const GRUESO = [[0.0085, 0.0048], [0.0042, 0.002], [0.0017, 0.0007], [0.00055, 0.00028]], INICIO = [0.2, 0.12, 0.045, 0.018]; let W = 1, H = 1, dpr = 1; const info = { trazos: 0, vertices: 0 };
  const lista = (k, ini, n, segs, fuente = caras[k]) => { gl.bindBuffer(gl.ARRAY_BUFFER, fuente); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 16, ini * 16); gl.vertexAttribPointer(1, 4, gl.SHORT, true, 16, ini * 16 + 8); gl.uniform1f(rama.u.segs, segs); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (segs + 1) * 2, n); info.trazos += n; info.vertices += n * (segs + 1) * 2; };
  const PAPEL = [0.937, 0.905, 0.835], TINTA = [0.066, 0.056, 0.05], ROJO = [0.76, 0.1, 0.075];
  return {
    gl, info, tex, PAPEL, TINTA,
    medida(w, h, d) { dpr = d; W = canvas.width = Math.round(w * d); H = canvas.height = Math.round(h * d); },
    /** Dibuja a otro tamaño y deja el lienzo como estaba: para la lámina. */
    aparte(w, h, d, f) { const g = [W, H, dpr]; W = canvas.width = Math.round(w * d); H = canvas.height = Math.round(h * d); dpr = d; try { f(); } finally { [W, H, dpr] = g; canvas.width = W; canvas.height = H; } },
    hilo(ind) { const r = new Int16Array(32); ind.forEach((i, k) => r.set(datos[k].subarray(i * 8, i * 8 + 8), k * 8)); gl.bindBuffer(gl.ARRAY_BUFFER, rojo); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW); },
    /** centro en unidades del disco; radio del disco en píxeles del lienzo */
    pinta({ x, y, radio, frente, crece = [1, 1, 1, 1], astros }) {
      info.trazos = info.vertices = 0; gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.bindVertexArray(vacia); gl.useProgram(papel.p); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform2f(papel.u.centro, x, y); gl.uniform2f(papel.u.lienzo, W, H); gl.uniform1f(papel.u.radio, radio); gl.uniform1f(papel.u.frente, frente); gl.uniform3fv(papel.u.papel, PAPEL); gl.uniform3fv(papel.u.tinta, TINTA); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(va); gl.useProgram(rama.p); gl.uniform2f(rama.u.centro, x, y); gl.uniform2f(rama.u.lienzo, W, H); gl.uniform1f(rama.u.radio, radio); gl.uniform3fv(rama.u.color, TINTA);
      const tapado = frente - VAIVEN - 0.55 > HONDO, segs = (k) => Math.max(1, Math.min(20, Math.round(Math.sqrt(INICIO[k] * radio) * (k === 3 ? 0.5 : 1.1)))), pon = (k, pluma, rojo) => { gl.uniform1f(rama.u.crece, crece[k]); gl.uniform1f(rama.u.reparto, rojo ? 0 : [0.5, 0.8, 1, 1.4][k]); gl.uniform1f(rama.u.grueso, GRUESO[k][0]); gl.uniform1f(rama.u.punta, GRUESO[k][1]); gl.uniform1f(rama.u.pluma, pluma * dpr); };
      if (!tapado) {   // cuando la red ya ha cubierto el disco entero, el árbol está debajo y no se manda
        const mx = W / 2 / radio, my = H / 2 / radio, ve = zonas.filter((z) => z.x1 > x - mx && z.x0 < x + mx && z.y1 > y - my && z.y0 < y + my);
        for (const [k, a, m] of [[3, 'n4', 'm4'], [2, 'n3', 'm3']]) { if (!crece[k]) continue; pon(k, k === 3 ? 0.3 : 0.34); let ini = -1, n = 0; for (const z of ve) { if (z[a] === ini + n) n += z[m]; else { if (n) lista(k, ini, n, segs(k)); ini = z[a]; n = z[m]; } } if (n) lista(k, ini, n, segs(k)); }
        for (const k of [1, 0]) if (crece[k]) { pon(k, 0.5); lista(k, 0, arbol.N[k], segs(k)); }
      }
      if (astros && (astros.cuantas > 0 || astros.una > 0)) { gl.bindVertexArray(vacia); gl.useProgram(astro.p); gl.uniform1f(astro.u.dpr, dpr); gl.uniform1f(astro.u.cuantas, astros.cuantas); gl.uniform1f(astro.u.una, astros.una); gl.uniform1f(astro.u.deriva, astros.deriva); gl.uniform3fv(astro.u.color, PAPEL); gl.drawArrays(gl.POINTS, 0, 1600); gl.bindVertexArray(va); gl.useProgram(rama.p); }
      gl.uniform3fv(rama.u.color, ROJO); for (let k = 0; k < 4; k++) if (crece[k]) { pon(k, radio > 40 * dpr ? 1.7 : 1.7 + 1.5 * (1 - radio / 40 / dpr), true); lista(k, k, 1, 24, rojo); }
    },
  };
}
