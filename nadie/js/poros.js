// La piel de cerca. Todo se dibuja al cargar, sobre la piel desplegada: nada que descargar y cada persona tiene la suya.
//  color  rgb = tono (raíz) · a = brillo graso          relieve  rg = pendiente de poros y grano · b, a = hondura de las arrugas 1 y 2
//  arrugas  rg = pendiente de las arrugas 1 (frente, patas de gallo, surcos) · ba = arrugas 2 (entrecejo, nariz, barbilla, contorno de los labios)
import * as T from '../vendor/three/three.min.js'; import { estiloDe } from './personas.js';
const azar = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, RAD = 9, EJE = -1, ALTO = [-18, 12.5], W = 2048, H = 1110;
export const ESCALA_UV = 29;       // cm de cara que cubre la textura entera, de media

// ── Dibujo a mano sobre un cilindro alrededor de la cabeza: venas, lunares y líneas de expresión ──
function mapas(m, gesto) {
  const es = estiloDe(m.quien), r = azar(es.semilla * 7 + 3), P = gesto.R0, px = W / (2 * Math.PI * RAD), py = H / (ALTO[1] - ALTO[0]);
  const lienzo = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round'; return [c, x]; };
  const cil = (x, y, z) => [W/2 + Math.atan2(x, z - EJE) * RAD * px, (ALTO[1] - y) * py], en = i => cil(P[i*3], P[i*3+1], P[i*3+2]), cm = px;
  const mez = (a, b, t) => [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t], col = (c, a) => `rgba(${c === 0 ? 255 : 0},${c === 1 ? 255 : 0},${c === 2 ? 255 : 0},${a})`;
  // línea con perfil de surco: fina y honda en el centro, y que nace y muere poco a poco
  const surco = (x, c, pts, ancho, fuerza, tiembla = .03) => {
    const N = 26, q = []; let d1 = 0, d2 = 0; for (let i = 0; i <= N; i++) { const t = i/N * (pts.length-1), k = Math.min(pts.length-2, t|0), f = t-k, a = pts[Math.max(0, k-1)], b = pts[k], e = pts[k+1], g = pts[Math.min(pts.length-1, k+2)], cr = j => .5*((2*b[j]) + (-a[j]+e[j])*f + (2*a[j]-5*b[j]+4*e[j]-g[j])*f*f + (-a[j]+3*b[j]-3*e[j]+g[j])*f*f*f); d1 = d1*.8 + (r()-.5)*tiembla*cm; d2 = d2*.8 + (r()-.5)*tiembla*cm; q.push([cr(0)+d1, cr(1)+d2]); }
    // cintas que se afilan: varias, de ancha y tenue a fina y honda, para que el fondo del surco sea suave
    const v = q.map((_, i) => Math.sin(Math.PI*i/N)**.8 * (.72+.5*r())), n = q.map((p, i) => { const a = q[Math.max(0, i-1)], b = q[Math.min(N, i+1)], x = b[1]-a[1], y = a[0]-b[0], l = Math.hypot(x, y) || 1; return [x/l, y/l]; });
    for (let k = 0; k < 7; k++) { const h = ancho*cm*.5*(1.25 - k*.17); x.fillStyle = col(c, Math.min(1, fuerza*(.07 + .015*k))); x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0]+n[i][0]*h*v[i], p[1]+n[i][1]*h*v[i])); for (let i = N; i >= 0; i--) x.lineTo(q[i][0]-n[i][0]*h*v[i], q[i][1]-n[i][1]*h*v[i]); x.fill(); }
  };
  // ── arrugas ──
  const [cA, a] = lienzo(); const T0 = 0, T1 = 1;
  { // frente: líneas que siguen el arco de las cejas, partidas y desiguales
    const L = [70, 105, 107].map(en), R = [336, 334, 300].map(en), c = en(9), alto = (en(10)[1] - (L[1][1] + R[1][1])/2); for (let k = 0; k < 5; k++) { const s = [.17, .34, .53, .73, .92][k] + (r()-.5)*.06, y = p => p[1] + alto*s*1.02, on = (1-s)*.8, pts = [[mez(L[0], L[1], .35)[0], y(L[0])*on + (1-on)*y(L[1]) + .1*cm], [L[1][0], y(L[1])], [L[2][0], y(L[2]) + .12*cm], [c[0] + (r()-.5)*.3*cm, y(L[2]) + (.30 + .16*r())*cm*on], [R[0][0], y(R[0]) + .1*cm], [R[1][0], y(R[1])], [mez(R[1], R[2], .65)[0], y(R[2])*on + (1-on)*y(R[1]) + .1*cm]];
      for (const p of pts) p[1] += (r()-.5)*.26*cm; pts[0][0] += r()*1.2*cm; pts[6][0] -= r()*1.2*cm; if (k > 2) { pts[0][0] += .8*cm; pts[6][0] -= .8*cm; } const f = [.55, .95, .85, .7, .4][k]; if (r() < .5) { const j = 2 + (r()*3|0); surco(a, T0, pts.slice(0, j+1), .46, f, .05); surco(a, T0, pts.slice(j).map(([x, y]) => [x, y + (r()-.5)*.35*cm]), .46, f, .05); } else surco(a, T0, pts, .5, f, .05); } }
  for (const [ext, inf, lado, ala, com] of [[263, [382, 381, 380, 374, 373, 390, 249], 1, 358, 291], [33, [155, 154, 153, 145, 144, 163, 7], -1, 129, 61]]) {
    const e = en(ext); for (let i = 0; i < 6; i++) { const an = (-.55 + i*.23 + (r()-.5)*.16), l = (.7 + .9*r()) * (1 - .10*Math.abs(i-2.5)), o = .50 + .25*r(), p = t => [e[0] + lado*Math.cos(an)*(o + l*t)*cm, e[1] + (Math.sin(an)*(o + l*t) + .22*t*t*(an > 0 ? 1 : -.4))*cm]; surco(a, T0, [p(0), p(.5), p(1)], .24, .35 + .35*r(), .03); }   // patas de gallo
    for (let k = 0; k < 4; k++) { const b = (.20 + .19*k)*cm, l = inf.map((i, j) => { const q = en(i); return [q[0] + lado*.05*k*cm, q[1] + b*(.7 + .5*Math.sin(Math.PI*(j+.6)/7))]; }); surco(a, T0, l.slice(k % 2, 7 - (k > 2 ? 2 : 0)), .18, .38 - .05*k, .018); }   // bajo el párpado
    const n = en(ala), c = en(com), g = [n[0] + lado*.32*cm, n[1] - .45*cm]; surco(a, T0, [g, [n[0] + lado*.85*cm, n[1] + .35*cm], [mez(n, c, .6)[0] + lado*1.05*cm, mez(n, c, .55)[1]], [c[0] + lado*.95*cm, c[1] - .1*cm], [c[0] + lado*.80*cm, c[1] + .5*cm]], .85, .42, .02);   // surco de la nariz a la boca
    for (let k = 0; k < 2; k++) surco(a, T0, [[c[0] + lado*(1.35+.45*k)*cm, c[1] - .75*cm], [c[0] + lado*(1.62+.5*k)*cm, c[1]], [c[0] + lado*(1.45+.45*k)*cm, c[1] + .8*cm]], .42, .22, .03);
    // comisura hacia abajo
    surco(a, T1, [[c[0] + lado*.12*cm, c[1] + .1*cm], [c[0] + lado*.32*cm, c[1] + .7*cm], [c[0] + lado*.30*cm, c[1] + 1.4*cm]], .42, .4, .02);
    const ce = en(lado > 0 ? 285 : 55), ar = en(lado > 0 ? 336 : 107); for (let k = 0; k < 2; k++) surco(a, T1, [[ar[0] - lado*(.10+.42*k)*cm, ar[1] - (.9-.35*k)*cm], [ce[0] - lado*(.22+.34*k)*cm, (ar[1]+ce[1])/2 - .05*cm], [ce[0] - lado*(.10+.38*k)*cm, ce[1] + (.45-.2*k)*cm]], .52 - .12*k, .85 - .4*k, .03);   // entrecejo
    const nz = en(6); for (let k = 0; k < 4; k++) surco(a, T1, [[nz[0] + lado*(.12+.1*k)*cm, nz[1] + (.35+.30*k)*cm], [nz[0] + lado*(.55+.12*k)*cm, nz[1] + (.22+.34*k)*cm], [nz[0] + lado*(.95+.1*k)*cm, nz[1] + (.55+.36*k)*cm]], .22, .4, .02);   // nariz arrugada
  }
  { const n = en(8), b = en(168); for (let k = 0; k < 2; k++) surco(a, T1, [[b[0]-.75*cm, b[1] + (.12+.36*k)*cm], [b[0], b[1] + (.02+.36*k)*cm], [b[0]+.75*cm, b[1] + (.14+.36*k)*cm]], .34, .45, .03);
    // alrededor de los labios: rayas cortas que salen del borde
    const lab = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146], cx = (en(0)[0]+en(17)[0])/2, cy = (en(61)[1]+en(291)[1])/2; for (let i = 0; i < 54; i++) { const t = (i + r()*.5)/54*20, k = t|0, p = mez(en(lab[k]), en(lab[(k+1)%20]), t-k), dx = p[0]-cx, dy = (p[1]-cy)*1.7, l = Math.hypot(dx, dy), u = [dx/l, dy/l], q = s => [p[0]+u[0]*s*cm, p[1]+u[1]*s*cm]; surco(a, T1, [q(-.10), q(.25), q(.5 + .45*r())], .17, .42, .012); } }
  for (let k = 0; k < 3; k++) { const y = -11.2 - 1.75*k + (r()-.5)*.4, f = x => { const [u] = cil(x, y, 4 - .1*x*x); return [u, (ALTO[1] - y + .035*x*x - (k ? 0 : .3))*py]; }; a.globalAlpha = .55; surco(a, 2, [-6.5, -4, -1.5, 1, 3.5, 6.2].map(f), .5, .5, .05); a.globalAlpha = 1; }   // collares del cuello: están siempre
  // ── color: rojo = capilares · verde = venas · azul = lunares y manchas ──
  const [cC, c] = lienzo(); const rama = (x, y, an, w, l, ch, al, paso, giro, brota) => { let q = an; for (let k = 0; k < l; k++) { const nx = x + Math.cos(q)*paso, ny = y + Math.sin(q)*paso; c.strokeStyle = col(ch, al*(1-.5*k/l)); c.lineWidth = Math.max(.8, w); c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx; y = ny; q += (r()-.5)*giro + Math.sin(an-q)*.08; w *= .985; if (r() < brota && l > 5) rama(x, y, q + (r() < .5 ? -1 : 1)*(.5+.6*r()), w*.7, l*.55|0, ch, al*.8, paso, giro, brota); } };
  for (const [ala, lado, n] of [[358, 1, 34], [129, -1, 30]]) { const p = en(ala); for (let i = 0; i < n; i++) { const lejos = r()**1.6*3.2; rama(p[0] + lado*(lejos*.9 - .15)*cm, p[1] + ((r()-.6)*(.8 + lejos*.55))*cm, r()*6.28, .8 + r()*.4, 8 + r()*16|0, 0, (.65 - lejos*.12)*(.4+.6*r()), .035*cm, 1.1, .09); } }
  { const p = en(4); for (let i = 0; i < 12; i++) rama(p[0] + (r()-.5)*1.4*cm, p[1] + (r()-.7)*1.0*cm, r()*6.28, .9, 8 + r()*12|0, 0, .3*r()+.12, .03*cm, 1.2, .08); }
  for (const l of [1, -1]) { const s = cil(l*7.3, 5.2 + r(), 3.2); rama(s[0], s[1], 1.6 + l*.15, .30*cm, 34, 1, .16, .14*cm, .55, .10); rama(s[0] - l*.9*cm, s[1] + .4*cm, 1.9 - l*.5, .22*cm, 26, 1, .12, .14*cm, .6, .10); const o = en(l > 0 ? 386 : 159); rama(o[0] - .4*cm, o[1] - .55*cm, l*.2, .10*cm, 12, 1, .15, .08*cm, .7, .12); const n = cil(l*4.5, -10.5, 2); rama(n[0], n[1], 1.75, .32*cm, 34, 1, .12, .16*cm, .3, .05); }
  // lunares: pocos, irregulares y en sitios que no molesten a la mirada
  const boca = en(13), ojo = [en(468), en(473)], mal = (x, y) => Math.hypot(x-boca[0], (y-boca[1])*1.4) < 3.1*cm || ojo.some(o => Math.hypot(x-o[0], (y-o[1])*1.1) < 1.9*cm), mancha = (x, y, R, al) => { for (let k = 0; k < 7; k++) { const an = r()*6.28, d = R*.35*r(), q = R*(.55+.4*r()), g = c.createRadialGradient(x+Math.cos(an)*d, y+Math.sin(an)*d, 0, x+Math.cos(an)*d, y+Math.sin(an)*d, q); g.addColorStop(0, col(2, al*.3)); g.addColorStop(.62, col(2, al*.24)); g.addColorStop(1, col(2, 0)); c.fillStyle = g; c.fillRect(x-R*2, y-R*2, R*4, R*4); } };
  let hechos = 0; for (const [i, dx, dy, R, al] of es.lunares) { const p = en(i); mancha(p[0]+dx*cm, p[1]-dy*cm, R*cm, al); }
  while (hechos < 9) { const [x, y] = cil((r()-.5)*15, -13 + r()*22, 5); if (mal(x, y)) continue; mancha(x, y, (.05 + .05*r())*cm, .30 + .35*r()); hechos++; }
  for (let i = 0; i < es.pecas; i++) { const g = (r()+r()+r()-1.5)*7, [x, y] = cil(g, -1.2 + (r()+r()-1)*3.2 + .10*Math.abs(g), 6); if (!mal(x, y)) mancha(x, y, (.035 + .05*r())*cm, .06 + .10*r()); }
  for (let i = 0; i < 26; i++) { const [x, y] = cil((r()-.5)*17, -14 + r()*24, 4); if (!mal(x, y)) mancha(x, y, (.10 + .22*r())*cm, .03 + .05*r()); }
  return [cA, cC].map(l => { const t = new T.CanvasTexture(l); t.wrapS = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t; });
}

const VS = 'attribute vec3 aRep; attribute vec4 aCol; attribute vec3 aMas; attribute vec4 aZona; uniform float uAtras; varying vec3 vR, vM; varying vec4 vC, vZ; varying vec2 vU; void main(){ vR=aRep; vC=aCol; vM=aMas; vZ=aZona; vU=uv-vec2(uAtras,0.); gl_Position=vec4(vU*2.-1.,0.,1.); }';
const AZAR = /* glsl */`precision highp float; precision highp int; varying vec3 vR, vM; varying vec4 vC, vZ; varying vec2 vU; uniform sampler2D uArr, uTin; uniform float uSem, uBarba, uAtras, uPxCm;
uint rev(uvec3 p) { p = p*1664525u + 1013904223u; p.x += p.y*p.z; p.y += p.z*p.x; p.z += p.x*p.y; p ^= p >> 16u; p.x += p.y*p.z; p.y += p.z*p.x; p.z += p.x*p.y; return p.x ^ (p.y >> 3u); }
float a3(vec3 i) { return float(rev(uvec3(ivec3(i) + 4096)) >> 8u) / 16777216.; }
float rn(vec3 p) { vec3 i = floor(p), f = p - i; f = f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(a3(i), a3(i+vec3(1,0,0)), f.x), mix(a3(i+vec3(0,1,0)), a3(i+vec3(1,1,0)), f.x), f.y), mix(mix(a3(i+vec3(0,0,1)), a3(i+vec3(1,0,1)), f.x), mix(a3(i+vec3(0,1,1)), a3(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p) { return .5*rn(p) + .27*rn(p*2.03+7.) + .15*rn(p*4.1+13.) + .08*rn(p*8.3+3.); }
// celdas en el plano de la piel: x = al centro más próximo, y = al segundo, z = azar de la celda
vec3 cel(vec2 p, float s) { vec2 i = floor(p), f = p - i; vec3 r = vec3(9., 9., 0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); vec3 k = vec3(i+g, s); vec2 o = g + .5 + .42*(vec2(a3(k), a3(k+vec3(0,0,51))) * 2. - 1.) - f; float d = dot(o, o); if (d < r.x) { r.y = r.x; r.x = d; r.z = a3(k+vec3(0,0,77)); } else r.y = min(r.y, d); } r.xy = sqrt(r.xy); return r; }
// lo mismo en el espacio: no se estira donde la piel desplegada se deforma
vec3 cel(vec3 p, float s) { vec3 i = floor(p), f = p - i; vec3 r = vec3(9., 9., 0.); for (int z = -1; z < 2; z++) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec3 g = vec3(x, y, z), k = i + g + s*131.; uint h = rev(uvec3(ivec3(k) + 4096)); vec3 a = vec3(h & 1023u, (h >> 10u) & 1023u, (h >> 20u) & 1023u) / 1023.; vec3 o = g + .5 + .40*(a*2. - 1.) - f; float d = dot(o, o); if (d < r.x) { r.y = r.x; r.x = d; r.z = fract(a.x*7.3 + a.y*3.1 + a.z*11.7); } else r.y = min(r.y, d); } r.xy = sqrt(r.xy); return r; }
vec2 cil(vec3 p) { return vec2(.5 + atan(p.x, p.z + 1.) / 6.2831853, (p.y + 18.) / 30.5); }
float cuero(vec3 p) { float ax = abs(p.x), hl = 8.5 + .9*smoothstep(1.2, 4.6, ax) - 4.6*smoothstep(5.3, 7.7, ax), l = p.y + .30*max(0., 5. - p.z) + (fb(p*1.1) - .5)*1.0 + (rn(p*6.) - .5)*.5 + (rn(p*15.) - .5)*.45; float s = smoothstep(hl - .5, hl + 1.0, l); float at = smoothstep(-1.5, -4.0, p.z) * smoothstep(-6.8, -4.2, p.y + (fb(p*1.1)-.5)*2.); float oreja = smoothstep(8.6, 8.2, ax); return max(s, at) * max(oreja, smoothstep(5.2, 6., p.y)) * smoothstep(-13., -11., p.y); }
float barba(vec3 p) { float ax = abs(p.x); float j = smoothstep(-2.6, -4.6, p.y + (fb(p*1.4)-.5)*1.6 + .22*max(0., ax-4.2)) * smoothstep(-12.6, -9.8, p.y) * smoothstep(-1., 1.8, p.z); float pat = smoothstep(6.0, 6.8, ax) * smoothstep(3.4, 2.2, p.z) * smoothstep(.2, 1.2, p.z) * step(-5., p.y) * smoothstep(5., 3., p.y); return max(j, pat*.8); }
`;
const FS_ALTURA = AZAR + /* glsl */`void main() {
  vec3 p = vR + uSem; vec2 q = vU * ${ESCALA_UV}.; float labio = vM.x, piel = (1. - labio) * (1. - vM.y);
  // poros: más abiertos en la nariz y la zona de al lado; casi nada junto a los ojos
  float zona = vZ.x, t = mix(9.5, 13., 1. - zona); vec3 c = cel(p * t, 1.), c2 = cel(p * 21., 5.); float poro = smoothstep(.44 + .10*c.z, .12, c.x) * mix(.30, 1., zona) * (.35 + .9*c.z), fino = smoothstep(.46, .16, c2.x);
  // el grano: una red de surquitos entre plaquitas, como en una lupa
  vec3 g = cel(p * 15. + 1.1*rn(p*5.), 9.); float red = smoothstep(.0, .24, g.y - g.x);
  float h = -.0105 * poro - .0022 * fino + .0028 * red * (1. - .5*zona) + .0045 * (rn(p*7.) - .5) + .009 * (rn(p*3.1) - .5);
  h *= piel; vec2 cu = cil(vR); vec3 ar = texture2D(uArr, cu).rgb, an = textureLod(uArr, cu, 3.6).rgb; float fr = smoothstep(-2.5, 0., vR.z + 1.);
  // labios: pliegues verticales desiguales
  if (labio > .01) { float s = rn(vec3(p.x*9. + rn(p*2.)*1.2, p.y*1.1, p.z*2.)), s2 = rn(vec3(p.x*21., p.y*2.2, p.z*3.)); h += labio * (-.011*smoothstep(.55, .12, s) - .009*smoothstep(.55, .2, s2) + .006*rn(p*16.)); }
  float lun = texture2D(uTin, cu).b; h += .012 * smoothstep(.55, .95, lun) * piel; h -= (ar.b - .5*an.b) * .05 * fr;
  vec2 w = max(vec2(0.), ar.rg) - .55 * an.rg; gl_FragColor = vec4(h, -w.x * .062 * fr, -w.y * .085 * fr, 1.); }`;
const FS_COLOR = AZAR + /* glsl */`uniform vec3 uPelo; void main() {
  vec3 p = vR + uSem, al = vC.rgb * vec3(1.03, .955, .99); float labio = vM.x, hum = vM.y, piel = 1. - labio, zona = vZ.x, rubor = vZ.y; vec2 q = vU * ${ESCALA_UV}., cu = cil(vR); vec3 t = texture2D(uTin, cu).rgb; float fr = smoothstep(-2.5, 0., vR.z + 1.), cc = cuero(vR);
  // manchas grandes y pequeñas: sangre (rojo) y pigmento (pardo) van cada una por su lado
  float m1 = fb(p*.55), m2 = fb(p*1.7 + 9.), m3 = fb(p*4.6 + 21.), m4 = rn(p*17.); float san = (m1-.5)*.45 + (m2-.5)*.46 + (m3-.5)*.42 + rubor*.18*(m3-.35), pig = (fb(p*.8+50.)-.5)*.35 + (fb(p*3.1+70.)-.5)*.34;
  san += smoothstep(.62, .80, fb(p*2.6 + 33.)) * .13 * (.3 + rubor); al *= exp(-san * vec3(.13, .62, .56) * mix(.35, 1., piel)); al *= exp(-pig * vec3(.20, .32, .50) * piel); al *= 1. + (m4-.5)*.08;
  // capilares, venas, lunares
  al *= exp(-t.r * vec3(.05, .40, .33) * fr * piel); al = mix(al, al * vec3(.80, .95, 1.07), t.g * 1.35 * piel); { float l = smoothstep(.10, .85, t.b) * piel; al = mix(al, al * vec3(.36, .22, .17), l * .92); }
  // poros con sombra propia
  vec3 c = cel(p * mix(9.5, 13., 1. - zona), 1.); al *= 1. - .30 * piel * smoothstep(.44, .12, c.x) * mix(.25, 1., zona) * (.3 + .9*c.z) * vec3(.7, 1., 1.1); al *= 1. + .05 * piel * smoothstep(.1, .5, c.y - c.x);
  // pelo afeitado: un punto por folículo, y debajo el tono frío de la raíz
  float bz = barba(vR) * uBarba, den = max(cc, bz) * piel; if (den > .01) { vec3 f = cel(p * mix(12.5, 13.5, cc), 21.), f2 = cel(p * 17. + 5., 27.); float r = mix(.24, .33, f.z), pt = smoothstep(r + .15, r - .08, f.x) * step(f.z, .30 + .8*den), p2 = smoothstep(.40, .16, f2.x) * step(f2.z, .75*den); float k = den * (cc > bz ? 1. : .82);
    al = mix(al, al * vec3(.74, .82, .93), (cc > bz ? .66 : .42) * k); al = mix(al, uPelo * 1.5, clamp(pt * .62 + p2 * .34, 0., .8) * k); }
  if (labio > .01) { float s = rn(vec3(p.x*9. + rn(p*2.)*1.2, p.y*1.1, p.z*2.)); al *= mix(vec3(1.), vec3(.93, .82, .82), labio * smoothstep(.5, .15, s) * .6); al *= 1. + labio * (m3 - .5) * vec3(.2, .45, .4); }
  // brillo: la zona T y la nariz, más grasas; la barba y el cráneo, algo menos
  float gr = .485 + .22 * (fb(p*1.2 + 90.) - .5) + .16 * (rn(p*9.) - .5) - .22 * vZ.z - .06 * zona + .05 * den; gr = mix(gr, .40, labio);
  gl_FragColor = vec4(sqrt(clamp(al, 0., 1.)), clamp(gr, .05, 1.)); }`;
const VSP = 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
// Rellena el borde de la piel desplegada para que los filtros no cojan negro
const FS_BORDE = `precision highp float; varying vec2 v; uniform sampler2D t, tH; uniform float uN; void main(){ vec4 c = texture2D(t, v); if (texture2D(tH, v).a < .5) { vec4 s = vec4(0.); float n = 0.; for (int k = 1; k < 7; k++) { for (int i = 0; i < 8; i++) { float a = float(i)*.7853982; vec2 u = v + vec2(cos(a), sin(a))*float(k)/uN; if (texture2D(tH, u).a > .5) { s += texture2D(t, u); n += 1.; } } if (n > 0.) break; } c = n > 0. ? s/n : vec4(.65, .5, .45, .5); } gl_FragColor = c; }`;
const FS_PEND = `precision highp float; varying vec2 v; uniform sampler2D tH; uniform float uN, uQue; vec4 h(vec2 d) { return texture2D(tH, v + d/uN); }
void main(){ vec4 c = h(vec2(0.)); if (c.a < .5) { gl_FragColor = uQue < .5 ? vec4(.5, .5, 0., 0.) : vec4(.5); return; } vec4 a = h(vec2(1,0)), b = h(vec2(-1,0)), e = h(vec2(0,1)), f = h(vec2(0,-1)); a = a.a < .5 ? c : a; b = b.a < .5 ? c : b; e = e.a < .5 ? c : e; f = f.a < .5 ? c : f; vec3 x = (a-b).rgb * uN * .5 / ${ESCALA_UV}., y = (e-f).rgb * uN * .5 / ${ESCALA_UV}.;
  gl_FragColor = uQue < .5 ? vec4(vec2(x.r, y.r) * .5 + .5, clamp(-c.gb / .05, 0., 1.)) : vec4(vec4(x.g, y.g, x.b, y.b) * .5 + .5); }`;

// Grietas de la porcelana. r = distancia a la grieta gorda · g = tono de cada trozo · b = cuarteado fino del barniz · a = dónde hay grietas
const FS_GRIETA = AZAR + /* glsl */`void main() {
  vec3 p = vR + uSem, w = p + .50*vec3(rn(p*.9), rn(p*.9+20.), rn(p*.9+40.)) + .07*vec3(rn(p*4.), rn(p*4.+20.), rn(p*4.+40.)); vec3 g = cel(w*.20 + 3.3, 2.), g2 = cel(w*.62 + 8., 4.), f = cel(p*3.1 + .25*rn(p*5.), 6.);
  // tres golpes: la sien, la mandíbula y la nuca. Cerca se rompe en trozos; lejos solo llegan unas pocas grietas largas
  float n = (rn(p*.8) - .5) * 1.6, q = min(min(length(vR - vec3(5.2, 5.0, 6.5)) - 2.3, length(vR - vec3(-3.4, -8.6, 7.5)) - 1.5), length(vR - vec3(-5., 5., -8.)) - 3.) + n, foco = smoothstep(1.1, -.4, q), largo = smoothstep(7.5, 3.5, q);
  float d1 = (g.y - g.x)*2.1 + (1. - largo)*.4, d2 = (g2.y - g2.x)*.75 + (1. - foco)*.5, d = min(d1, d2);
  gl_FragColor = vec4(clamp(d/.16, 0., 1.), mix(.5, g2.z, foco), clamp((f.y - f.x)*2.2, 0., 1.), clamp(foco*.6 + .4, 0., 1.)); }`;

// Hornea por baldosas: ninguna orden a la tarjeta gráfica dura tanto como para que el móvil la corte
export function hornear(r, m, gesto, geo, corte, N = 2048, grietas = false) {
  const es = estiloDe(m.quien), [tA, tC] = grietas ? [new T.Texture(), new T.Texture()] : mapas(m, gesto), u = { uArr: { value: tA }, uTin: { value: tC }, uSem: { value: es.semilla % 40 }, uBarba: { value: es.barba }, uAtras: { value: 0 }, uPxCm: { value: N / ESCALA_UV }, uPelo: { value: new T.Vector3(...es.pelo) } };
  const s = new T.Scene(), cam = new T.Camera(), g = geo.clone(), mat = fs => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, side: T.DoubleSide, depthTest: false, depthWrite: false }), malla = new T.Mesh(g, null); malla.frustumCulled = false; s.add(malla);
  const s2 = new T.Scene(), tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new T.Mesh(tri, null); q.frustumCulled = false; s2.add(q);
  const rt = (n, tipo, mips) => { const t = new T.WebGLRenderTarget(n, n, { type: tipo, depthBuffer: false, generateMipmaps: mips, minFilter: mips ? T.LinearMipmapLinearFilter : T.NearestFilter, magFilter: mips ? T.LinearFilter : T.NearestFilter, anisotropy: mips ? 8 : 1 }); return t; };
  const antes = r.getRenderTarget(), pinta = (escena, dest, n, color = 0, alfa = 0) => { r.setRenderTarget(dest); r.setClearColor(color, alfa); r.clear(); const mip = dest.texture.generateMipmaps; dest.texture.generateMipmaps = false; const K = 4, l = n / K; dest.scissorTest = true; for (let i = 0; i < K*K; i++) { if (i === K*K-1) dest.texture.generateMipmaps = mip; dest.scissor.set((i % K)*l, (i/K|0)*l, l, l); r.setRenderTarget(dest); r.render(escena, cam); r.getContext().flush(); } dest.scissorTest = false; };
  const mats = [], usa = (o, x) => { mats.push(x); o.material = x; };
  const alt = rt(N, T.HalfFloatType, false), tmp = rt(N, T.UnsignedByteType, false), sal = {}, borde = { t: { value: tmp.texture }, tH: { value: alt.texture }, uN: { value: N }, uQue: { value: 0 } }, mFin = fs => new T.ShaderMaterial({ uniforms: borde, vertexShader: VSP, fragmentShader: fs, depthTest: false, depthWrite: false });
  const cierra = () => { r.setRenderTarget(antes); r.setClearColor(0, 1); for (const x of [alt, tmp, tA, tC, g, tri, ...mats]) x.dispose(); return { ...sal, dispose() { for (const k in sal) sal[k].dispose(); } }; };
  if (grietas) { for (const [k, a, b, at] of [['cara', 0, corte, 0], ['nuca', corte, Infinity, 1]]) { g.setDrawRange(a, b); u.uAtras.value = at; usa(malla, mat('varying vec2 vU; void main(){ gl_FragColor=vec4(1.); }')); pinta(s, alt, N); usa(malla, mat(FS_GRIETA)); pinta(s, tmp, N); usa(q, mFin(FS_BORDE)); pinta(s2, sal[k] = rt(N, T.UnsignedByteType, true), N); } return cierra(); }
  g.setDrawRange(0, corte); usa(malla, mat(FS_ALTURA)); pinta(s, alt, N); usa(malla, mat(FS_COLOR)); pinta(s, tmp, N); usa(q, mFin(FS_BORDE)); pinta(s2, sal.color = rt(N, T.UnsignedByteType, true), N); usa(q, mFin(FS_PEND)); pinta(s2, sal.relieve = rt(N, T.UnsignedByteType, true), N); borde.uQue.value = 1; pinta(s2, sal.arrugas = rt(N/2, T.UnsignedByteType, true), N/2);
  // la nuca, con las mismas cuentas en su propio trozo de piel
  g.setDrawRange(corte, Infinity); u.uAtras.value = 1; usa(malla, mat(FS_ALTURA)); pinta(s, alt, N); usa(malla, mat(FS_COLOR)); pinta(s, tmp, N); usa(q, mFin(FS_BORDE)); pinta(s2, sal.nuca = rt(N, T.UnsignedByteType, true), N);
  return cierra();
}

