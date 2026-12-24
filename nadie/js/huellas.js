// La superficie de la plastilina: huellas de dedo, bultos, arañazos y alguna mota. Se dibuja una vez al cargar y se repite sin costuras.
//  rg = pendiente · b = hondura · a = motas de otro color
import * as T from '../vendor/three/three.min.js';
export const HUELLA = 10;          // cm que cubre la textura
export function huellas(semilla = 5, N = 1024) {
  let s = semilla; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, h = new Float32Array(N*N), mota = new Float32Array(N*N), m = N - 1, cm = N / HUELLA;
  const suma = (x, y, v, a = h) => { a[(y & m)*N + (x & m)] += v; };
  // bultos: ondas largas que encajan en los bordes
  const on = Array.from({ length: 26 }, () => [Math.round((r()-.5)*14), Math.round((r()-.5)*14), r()*6.28, .3 + .7*r()]).filter(o => o[0] || o[1]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [a, b, f, k] of on) v += k * Math.sin((a*x + b*y) * 6.28318/N + f) / Math.hypot(a, b); h[y*N+x] = v * .040; }
  // huellas: óvalos hundidos con sus crestas, que giran alrededor de un remolino
  for (let i = 0; i < 34; i++) {
    const cx = r()*N, cy = r()*N, an = r()*6.28, A = (.62 + .25*r())*cm, B = A*(1.25 + .3*r()), pr = .55 + .45*r(), paso = (.060 + .014*r())*cm, wx = (r()-.5)*A*.5, wy = (r()-.2)*B*.4, c = Math.cos(an), q = Math.sin(an), R = Math.ceil(B*1.15), f1 = r()*6, f2 = r()*6;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const u = x*c + y*q, v = -x*q + y*c, d = Math.sqrt((u/A)**2 + (v/B)**2); if (d > 1.15) continue; const k = d > .72 ? Math.max(0, 1 - (d-.72)/.43)**1.5 : 1, dx = u - wx, dy = (v - wy)*(v > wy ? .62 : .95), rad = Math.hypot(dx, dy) + paso*(.9*Math.sin(u*.045 + f1) + .7*Math.sin(v*.038 + f2)), cr = Math.sin(rad / paso * 6.28318); suma(Math.round(cx+x), Math.round(cy+y), -k*pr*.034*(1-d*d*.5) + .020*Math.exp(-(((d-1.0)/.10)**2))*pr + k*pr*.0085*cr*(.65+.35*Math.sin(u*.03+f2))); }
  }
  // arañazos de la herramienta y del borde de la uña
  for (let i = 0; i < 26; i++) { let x = r()*N, y = r()*N, a = r()*6.28; const l = 20 + r()*90, cu = (r()-.5)*.03, w = 1 + r()*1.4; for (let k = 0; k < l; k++) { x += Math.cos(a); y += Math.sin(a); a += cu; const f = Math.sin(Math.PI*k/l); for (let j = -3; j <= 3; j++) suma(Math.round(x - Math.sin(a)*j), Math.round(y + Math.cos(a)*j), -.020*f*Math.exp(-((j/w)**2)) + .008*f*Math.exp(-(((Math.abs(j)-2.6)/.8)**2))); } }
  for (let i = 0; i < 60; i++) { const x = r()*N, y = r()*N, q = 1 + r()*r()*3.2; for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) suma(Math.round(x+a), Math.round(y+b), Math.max(0, 1 - Math.hypot(a, b)/q)*(.4+.6*r()), mota); }
  const d = new Uint8Array(N*N*4), b8 = v => Math.max(0, Math.min(255, Math.round(v))); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = y*N+x, gx = (h[y*N+((x+1)&m)] - h[y*N+((x-1)&m)])*cm*.5, gy = (h[((y+1)&m)*N+x] - h[((y-1)&m)*N+x])*cm*.5; d[o*4] = b8(127.5 + gx*127.5); d[o*4+1] = b8(127.5 + gy*127.5); d[o*4+2] = b8(128 + h[o]*900); d[o*4+3] = b8(mota[o]*255); }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
