// La nieve. Sin dibujo ni navegador: la usan main.js y pruebas/fisica.mjs. Cómo funciona, en el README.
//   manto      rejilla de 0,625 m: masa (M, kg/m²), grosor (H, m), cohesión (C) y revuelto (R). La densidad es M / H.
//   placa      bloques sobre una capa débil: el daño la gasta, la grieta corre y los bloques se sueltan
//   corriente  partículas pesadas que bajan rozando, se empujan y se paran
//   terrones   lo que vuela suelto: del surco, de la bola, de las palas
//   polvo      nubes que salen de la corriente, flotan y se posan
//   bolas      cuerpos que ruedan y cogen la nieve que pisan
// Todo lo que sale de un sitio entra en otro. Solo la nevada suma (nevado) y solo el deshielo y las palas restan (retirado).
import { NX, NZ, D, X0, LX, LZ, S, mez, dado, ruido, tierra, calma, enPlaca, CASAS, COCHES, MONTONES, SALIDAS, casaEn, caminoZ } from './terreno.js';
const N = NX * NZ, A = D * D, G = 9.81, LECHO = .36, RHO0 = 125, RHOMAX = 520, RHOBOLA = 230, RHOALUD = 380;
export const VX = 32, VZ = 40, VL = 5;                         // semillas de los bloques, cada 5 m
const FX = 128, FZ = 160, FD = 1.25;                           // la rejilla de la corriente
const T8 = 16, TX = NX / T8, TZ = NZ / T8;                     // las baldosas que se despiertan
const corta = (x, a, b) => x < a ? a : x > b ? b : x;

export function nevada(semilla = 1, { max = 7000, plano = null } = {}) {
  const r = dado(semilla * 7919), az = (a, b) => a + (b - a) * r();
  const B = new Float32Array(N), M = new Float32Array(N), H = new Float32Array(N), C = new Float32Array(N), R = new Float32Array(N), K = new Float32Array(N), Z = new Float32Array(N);   // Z: la nieve en calma. K: grieta
  const muro = new Uint8Array(N), bloque = new Int16Array(N).fill(-1), sano = new Uint8Array(N), corte = new Float32Array(N);
  const viva = new Uint8Array(TX * TZ), filas = { a: 0, b: NZ - 1 }, sucesos = [];
  // La placa no es igual en todas partes: el viento carga un lado (dura y gruesa: baja en bloques) y deja el otro blando (baja en polvo). Dos lomos, donde es más fina, frenan la grieta
  const viento = dado(semilla * 31 + 5)() < .5 ? -1 : 1, duro = (x, z) => S(-30, 30, x * viento + 16 * (ruido(x / 14 + 3, z / 14) - .5)), lomo = (x, z) => { let m = 0; for (const c of [-17, 17]) m = Math.max(m, Math.exp(-(((x - c - 3.5 * Math.sin(z / 8 + c)) / 3) ** 2))); return m; };
  const enLomo = (x, z) => S(122, 138, -z) * S(190, 172, -z) * S(58, 44, Math.abs(x)), DU = new Float32Array(N), RP = new Float32Array(N).fill(RHO0);   // DU: dureza, de 0 a 1. RP: densidad en calma
  const mancha = j => { if (j < filas.a) filas.a = j; if (j > filas.b) filas.b = j; };
  const despierta = (i, j) => { viva[(j >> 4) * TX + (i >> 4)] = 30; mancha(j); };
  const suceso = (tipo, x, z, f = 1) => { if (sucesos.length < 60) sucesos.push({ tipo, x, z, f }); };
  const e = { t: 0, brio: 1, ritmo: 0, ola: null, vOla: 0, olaX: 0, refugio: null, nevado: 0, retirado: 0, nieva: .12, fase: 'calma', tf: 0, alud: { t: -1, masa: 0, frente: 0, v: 0, bloques: 0 }, tension: 0, filas, sucesos };

  /* ---------- el manto en calma ---------- */
  const montones = MONTONES.map(([x, z]) => ({ x, z, r: 2.5, h: 1.25, vivo: true }));
  const bulto = (x, z) => { let h = 0; for (const m of montones) if (m.vivo) { const d = ((x - m.x) ** 2 + (z - m.z) ** 2) / (m.r * m.r) * (.75 + .6 * ruido(x * .55 + m.x, z * .55)); if (d < 1.7) h = Math.max(h, m.h * Math.pow(Math.max(0, 1 - d / 1.7), .8)); } return h; };
  const base = plano || tierra, sem = new Float32Array(VX * VZ * 2); for (let b = 0; b < VZ; b++) for (let a = 0; a < VX; a++) { sem[(b * VX + a) * 2] = X0 + (a + az(.12, .88)) * VL; sem[(b * VX + a) * 2 + 1] = -(b + az(.12, .88)) * VL; }
  for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) {
    const x = X0 + (i + .5) * D, z = -(j + .5) * D; B[k] = base(x, z); if (plano) { Z[k] = 0; continue; }
    for (const c of CASAS) if (casaEn(c, x, z, .1)) muro[k] = 1;
    Z[k] = muro[k] ? 0 : calma(x, z); { const w = enLomo(x, z); if (w > 0) { DU[k] = duro(x, z); Z[k] += w * (.55 * DU[k] - .34 * lomo(x, z)); } }
    if (enPlaca(x, z)) { const a0 = (x - X0) / VL | 0, b0 = -z / VL | 0; let m = 1e9, q = 0; for (let b = b0 - 1; b < b0 + 2; b++) for (let a = a0 - 1; a < a0 + 2; a++) if (a >= 0 && b >= 0 && a < VX && b < VZ) { const n = b * VX + a, d = (sem[n * 2] - x) ** 2 + (sem[n * 2 + 1] - z) ** 2; if (d < m) { m = d; q = n; } } bloque[k] = q; sano[k] = 1; }
    if (sano[k]) RP[k] = mez(185, 275, DU[k]); H[k] = Z[k] + bulto(x, z); M[k] = H[k] * RP[k]; C[k] = sano[k] ? .62 : .17;
  }
  const celdas = []; for (let k = 0; k < N; k++) if (bloque[k] >= 0) (celdas[bloque[k]] ??= []).push(k);
  // El cordón de cada bloque: el contorno sale de recortar un cuadrado con sus vecinas
  const forma = q => { const x = sem[q * 2], z = sem[q * 2 + 1], a0 = q % VX, b0 = q / VX | 0; let p = [[-7, -7], [7, -7], [7, 7], [-7, 7]]; for (let b = b0 - 2; b < b0 + 3; b++) for (let a = a0 - 2; a < a0 + 3; a++) { if (a < 0 || b < 0 || a >= VX || b >= VZ || (a === a0 && b === b0)) continue; const n = b * VX + a, X = (sem[n * 2] - x) / 2, Y = (sem[n * 2 + 1] - z) / 2, l = X * X + Y * Y, o = []; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length], du = u[0] * X + u[1] * Y - l, dv = v[0] * X + v[1] * Y - l; if (du <= 0) o.push(u); if (du * dv < 0) { const t = du / (du - dv); o.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } } p = o; } return p; };

  const Zb = new Float32Array(N), bultos = () => { for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) Zb[k] = Z[k]; for (const m of montones) if (m.vivo) for (let j = Math.max(0, (-m.z - 5) / D | 0); j < Math.min(NZ, (-m.z + 5) / D); j++) for (let i = Math.max(0, (m.x - 5 - X0) / D | 0); i < Math.min(NX, (m.x + 5 - X0) / D); i++) { const k = j * NX + i; if (!muro[k]) Zb[k] = Z[k] + bulto(X0 + (i + .5) * D, -(j + .5) * D); } }; bultos();
  const iDe = x => corta((x - X0) / D | 0, 1, NX - 2), jDe = z => corta(-z / D | 0, 1, NZ - 2);
  const alto = (F, x, z) => { const u = corta((x - X0) / D - .5, 0, NX - 1.01), v = corta(-z / D - .5, 0, NZ - 1.01), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * NX + i; return (F[k] * (1 - f) + F[k + 1] * f) * (1 - g) + (F[k + NX] * (1 - f) + F[k + NX + 1] * f) * g; };
  const suelo = (x, z) => x > X0 && x < X0 + LX && z < 0 && z > -LZ ? alto(B, x, z) + alto(H, x, z) : base(x, z) + (plano ? 0 : .9);
  // Meter nieve en el manto: masa en kg, con su densidad. Se reparte entre las cuatro celdas de alrededor
  const mete = (x, z, m, rho, c = .06, rev = 1) => {
    const u = corta((x - X0) / D - .5, 1, NX - 2.01), v = corta(-z / D - .5, 1, NZ - 2.01), i = u | 0, j = v | 0, f = u - i, g = v - j; let p = [(1 - f) * (1 - g), f * (1 - g), (1 - f) * g, f * g], s = 0; const ks = [j * NX + i, j * NX + i + 1, j * NX + NX + i, j * NX + NX + i + 1];
    for (let n = 0; n < 4; n++) { if (muro[ks[n]]) p[n] = 0; s += p[n]; }
    if (s < .01) { // dentro de una casa: a la celda libre más cercana
      let mejor = -1, dm = 1e9; for (let b = -12; b < 13; b++) for (let a = -12; a < 13; a++) { const I = i + a, J = j + b; if (I < 1 || J < 1 || I > NX - 2 || J > NZ - 2) continue; const k = J * NX + I, d = a * a + b * b; if (!muro[k] && d < dm) { dm = d; mejor = k; } } if (mejor < 0) mejor = ks[0]; p = [1, 0, 0, 0]; ks[0] = mejor; s = 1; }
    for (let n = 0; n < 4; n++) if (p[n]) { const k = ks[n], q = m * p[n] / s / A, dh = q / rho, w = dh / (H[k] + dh + 1e-6); M[k] += q; H[k] += dh; C[k] += (c - C[k]) * Math.min(1, w * 1.6); R[k] += (rev - R[k]) * Math.min(1, dh * 9); despierta(ks[n] % NX, ks[n] / NX | 0); } };
  // Sacar grosor de una celda: devuelve los kg que salen
  const saca = (k, h) => { const h0 = H[k]; if (h0 <= 1e-5) return 0; if (h > h0) h = h0; const q = M[k] * h / h0; M[k] -= q; H[k] -= h; return q * A; };

  /* ---------- 1. el talud: lo que está demasiado empinado resbala a la celda de al lado ---------- */
  const VEC = [[1, 0, D], [0, 1, D], [1, 1, D * Math.SQRT2], [-1, 1, D * Math.SQRT2]];
  function talud() {
    let n = 0;
    for (let b = 0; b < TZ; b++) for (let a = 0; a < TX; a++) { const t = b * TX + a; if (!viva[t]) continue; viva[t]--; n++; let movida = 0;
      const i0 = a * T8, j0 = b * T8;
      for (let j = j0; j < j0 + T8; j++) for (let i = i0; i < i0 + T8; i++) { const k = j * NX + i; if (muro[k]) continue; const s = B[k] + H[k];
        for (let v = 0; v < 4; v++) { const I = i + VEC[v][0], J = j + VEC[v][1]; if (I < 0 || I >= NX || J >= NZ) continue; const l = J * NX + I; if (muro[l]) continue;
          const dif = B[k] + H[k] - B[l] - H[l], de = dif > 0 ? k : l, ad = dif > 0 ? dif : -dif, exc = ad - (.8 + 2.4 * C[de]) * VEC[v][2]; if (exc <= .004 || H[de] < .03) continue;
          const pa = dif > 0 ? l : k, q = Math.min(exc * .24, H[de] - .02), rho = M[de] / H[de], dm = q * rho, w = q / (H[pa] + q);
          M[de] -= dm; H[de] -= q; M[pa] += dm; H[pa] += q; C[de] *= 1 - Math.min(.3, q * 1.5); C[pa] += (.04 - C[pa]) * Math.min(1, w * 1.5); const rr = Math.min(1, q * 5); R[pa] += (1 - R[pa]) * rr; R[de] += (.7 - R[de]) * rr * .5; if (q > .002) { movida = 1; if (I >> 4 !== a || J >> 4 !== b) viva[(J >> 4) * TX + (I >> 4)] = 30; } } }
      if (movida) { viva[t] = 30; mancha(j0); mancha(Math.min(NZ - 1, j0 + T8)); } }
    e.baldosas = n; }

  /* ---------- 2. el dedo ---------- */
  const dedos = new Map();
  // Un dedo que va de a a b, con un surco de radio Rr. Devuelve lo que ha apartado, para el sonido
  function surca(id, ax, az_, bx, bz, Rr, dt, hondura = 1) { // hondura < 1: unos esquís, que marcan sin apretar la placa
    let f = dedos.get(id); if (!f) dedos.set(id, f = { ref: alto(H, ax, az_), resto: 0, dx: 0, dz: 0 });
    const L = Math.hypot(bx - ax, bz - az_), pasos = Math.max(1, Math.ceil(L / (Rr * .3))), v = Math.min(30, L / Math.max(dt, 1e-3)); let ux = 0, uz = 0, total = 0, dura = 0; if (L > .02) { ux = (bx - ax) / L; uz = (bz - az_) / L; }
    for (let n = 1; n <= pasos; n++) { const cx = ax + (bx - ax) * n / pasos, cz = az_ + (bz - az_) * n / pasos; if (cx < X0 + 3 || cx > X0 + LX - 3 || cz > -2 || cz < -LZ + 3) continue;
      f.ref += (Math.min(3.2, alto(H, cx + ux * Rr * 1.5, cz + uz * Rr * 1.5)) - f.ref) * (L > .02 ? .4 : 0);
      const kc = jDe(cz) * NX + iDe(cx), rho = M[kc] / Math.max(.05, H[kc]); dura = Math.max(dura, S(150, 420, rho)); const P = hondura * Math.min(.66 * f.ref, 1.05) * (1 - .75 * S(230, 470, rho)), Rg = Rr * 1.95, i0 = iDe(cx - Rg), i1 = iDe(cx + Rg), j0 = jDe(cz + Rg), j1 = jDe(cz - Rg); let cubo = 0, pesos = 0; const ap = [];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * NX + i; if (muro[k]) continue; const dx = X0 + (i + .5) * D - cx, dz = -(j + .5) * D - cz, d = Math.hypot(dx, dz) / Rr; if (d > 1.95) continue;
        if (d < 1) { const meta = Math.max(.1, f.ref - P * Math.pow(1 - d * d, .65)), q = (H[k] - meta) * (L > .02 ? .75 : .25); if (q <= .002) continue;
          const ro = M[k] / H[k], hc = Math.min(q * .42, H[k] * Math.max(0, 1 - ro / RHOMAX)); H[k] -= hc; cubo += saca(k, q - hc); C[k] += (.55 - C[k]) * .5; R[k] += (.12 - R[k]) * .5; if (sano[k] && H[k] < .8) { sano[k] = 0; } despierta(i, j); }
        else { const lado = L > .02 ? Math.abs(dx * uz - dz * ux) / (d * Rr) + .45 * Math.max(0, (dx * ux + dz * uz) / (d * Rr)) : 1, w = lado * lado * Math.sin((d - 1) / .95 * Math.PI) * (.6 + .8 * r()); if (w > .02) { ap.push(k, w); pesos += w; } } }
      if (cubo > 0) { total += cubo; if (pesos <= 0) { mete(cx, cz, cubo, 180); continue; } const vuela = L > .02 ? .16 * Math.min(1, v / 8) : 0; f.resto += cubo * vuela; cubo *= 1 - vuela;
        for (let q = 0; q < ap.length; q += 2) { const k = ap[q], m = cubo * ap[q + 1] / pesos / A, dh = m / 185; M[k] += m; H[k] += dh; C[k] += (.12 - C[k]) * Math.min(1, dh * 6); R[k] += (1 - R[k]) * Math.min(1, dh * 14); despierta(k % NX, k / NX | 0); }
        while (f.resto > 9) { const m = Math.min(f.resto, az(6, 26)), l = r() < .5 ? 1 : -1; f.resto -= m; const q = Rr * az(.7, 1.15) * l; terron(cx + uz * q, cz - ux * q, ux * v * az(.1, .4) + uz * l * az(1, 3.4), az(1.2, 3.6), uz * v * az(.1, .4) - ux * l * az(1, 3.4), m, 170); } }
      if (hondura === 1) insiste(cx, cz, dt / pasos * (.45 + Math.min(1.3, v / 9)), Rr * 2.6); }
    return { kg: total, v, dura }; }
  function suelta(id) { const f = dedos.get(id); if (f) { dedos.delete(id); if (f.resto > 0) e.pendiente = (e.pendiente || 0) + f.resto, f.resto = 0; } }

  /* ---------- 3. la placa ---------- */
  const dano = new Float32Array(FX * FZ), aguante = new Float32Array(FX * FZ), llega = new Float32Array(FX * FZ).fill(1e9), hayPlaca = new Uint8Array(FX * FZ);
  const debil = () => { const o = r() * 90; for (let j = 0; j < FZ; j++) for (let i = 0; i < FX; i++) aguante[j * FX + i] = (.72 + .6 * ruido(i / 9 + o, j / 7 + o)) * mez(.85, 1.25, DU[j * 2 * NX + i * 2]); }; debil();
  const sana = (i, j) => { const k = (j * 2) * NX + i * 2; return sano[k] + sano[k + 1] + sano[k + NX] + sano[k + NX + 1] > 1; };
  for (let j = 0; j < FZ; j++) for (let i = 0; i < FX; i++) hayPlaca[j * FX + i] = sana(i, j) ? 1 : 0;
  let crujio = 0; const enCurso = [];
  function insiste(x, z, f, rad) { // aprieta la capa débil. f, segundos de insistencia
    const ci = (x - X0) / FD | 0, cj = -z / FD | 0; if (ci < 0 || cj < 0 || ci >= FX || cj >= FZ || !hayPlaca[cj * FX + ci]) return false; const n = Math.ceil(rad / FD); e.tension = Math.min(2.4, e.tension + f * .3); let roto = -1, peor = 0;
    for (let j = Math.max(0, cj - n); j <= Math.min(FZ - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(FX - 1, ci + n); i++) { const k = j * FX + i; if (!hayPlaca[k]) continue; const d = Math.hypot(i - ci, j - cj) * FD / rad; if (d >= 1) continue; dano[k] += f * .5 * (1 - d); const q = (dano[k] + e.tension * .42) / aguante[k]; if (q > peor) peor = q; if (q > 1 && d < .5) roto = k; }
    if (peor > .25) { const R2 = 5 + 9 * peor, m = Math.ceil(R2 / FD), f1 = S(.25, 1, peor); for (let j = Math.max(0, cj - m); j <= Math.min(FZ - 1, cj + m); j++) for (let i = Math.max(0, ci - m); i <= Math.min(FX - 1, ci + m); i++) { if (!hayPlaca[j * FX + i]) continue; const d = Math.hypot(i - ci, j - cj) * FD / R2, g = f1 * (1 - d * d), c0 = j * 2 * NX + i * 2; if (g > 0) for (const c of [c0, c0 + 1, c0 + NX, c0 + NX + 1]) if (K[c] < g) K[c] = g; } mancha(Math.max(0, (cj - m) * 2)); mancha(Math.min(NZ - 1, (cj + m) * 2 + 1)); }
    e.aguanta = 1 - Math.min(1, peor); if (peor > .3 && peor - crujio > .11) { crujio = peor; suceso('cruje', x, z, peor); }
    if (roto >= 0) grieta(roto); return true; }
  // Las huellas del esquiador la cortan de una vez, por la celda con placa más cercana
  function corta_(x, z) { let m = 1e9, q = -1; const ci = (x - X0) / FD | 0, cj = -z / FD | 0; for (let b = -6; b < 7; b++) for (let a = -9; a < 10; a++) { const i = ci + a, j = cj + b, d = a * a + b * b; if (i > 0 && j > 0 && i < FX && j < FZ && hayPlaca[j * FX + i] && d < m) { m = d; q = j * FX + i; } } if (q < 0) return false; grieta(q); return true; }
  // La grieta corre por la capa débil: a cada celda, el tiempo que tarda en llegar.
  // lim, hasta dónde llega: abajo suelta una bolsa; en lo alto, un paño entero; en lo alto y en el centro, donde más tira la placa, casi todo
  function grieta(k0) {
    const sube = S(132, 163, ((k0 / FX | 0) + .5) * FD), lim = (mez(15, 66, sube) + 34 * sube * S(18, 5, Math.abs(X0 + (k0 % FX + .5) * FD))) * az(.88, 1.12), cola = [[0, k0, 0]], visto = new Set(), x0 = X0 + (k0 % FX + .5) * FD, z0 = -((k0 / FX | 0) + .5) * FD; const pon = q => { cola.push(q); let i = cola.length - 1; while (i) { const p = i - 1 >> 1; if (cola[p][0] <= cola[i][0]) break; [cola[p], cola[i]] = [cola[i], cola[p]]; i = p; } }, quita = () => { const q = cola[0], u = cola.pop(); if (cola.length) { cola[0] = u; let i = 0; for (;;) { let m = i; for (const h of [2 * i + 1, 2 * i + 2]) if (h < cola.length && cola[h][0] < cola[m][0]) m = h; if (m === i) break; [cola[m], cola[i]] = [cola[i], cola[m]]; i = m; } } return q; };
    let ultima = 0; while (cola.length) { const [t, k, d] = quita(); if (visto.has(k)) continue; visto.add(k); llega[k] = e.t + t; if (t > ultima) ultima = t; const i = k % FX, j = k / FX | 0;
      for (const [a, b, l0] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]]) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= FX || J >= FZ) continue; const q = J * FX + I; if (!hayPlaca[q] || visto.has(q)) continue; const l = l0 * (1 + 5 * lomo(X0 + (I + .5) * FD, -(J + .5) * FD)); if (d + l * FD > lim * (.75 + .5 * ruido(I / 6, J / 6))) continue; pon([t + l0 * FD / (mez(30, 60, DU[J * 2 * NX + I * 2]) * (.5 + ruido(I / 5 + 7, J / 5 + 3))), q, d + l * FD]); } }
    // Bloques con más de la mitad agrietada: caerán
    const cu = new Map(); for (const k of visto) { const c = (k / FX | 0) * 2 * NX + (k % FX) * 2, q = bloque[c]; if (q >= 0) { const o = cu.get(q) || { n: 0, t: 0 }; o.n++; o.t = Math.max(o.t, llega[k] - e.t); cu.set(q, o); } hayPlaca[k] = 0; }
    { let m = 0; for (const q of cu.keys()) for (const k of celdas[q]) if (sano[k]) m += M[k] * A * .8; masaP = Math.max(75, m / (Math.max(max - np, max * .25) * .84)); }   // que haya partículas para todo
    let zm = -1e9; for (const q of cu.keys()) zm = Math.max(zm, sem[q * 2 + 1]);
    // sin islas: el bloque que se queda rodeado de otros que caen, cae
    for (const [q, o] of cu) if (o.n * 4 < celdas[q].length * .35) cu.delete(q); for (let v = 0; v < 3; v++) for (let q = VX + 1; q < VX * VZ - VX - 1; q++) { if (cu.has(q) || !celdas[q] || !celdas[q].some(k => sano[k])) continue; let n = 0, t = 0; for (const d of [-1, 1, -VX, VX, -VX - 1, -VX + 1, VX - 1, VX + 1]) { const o = cu.get(q + d); if (o) { n++; t = Math.max(t, o.t); } } if (n >= 4) cu.set(q, { n: 99, t }); }
    for (const [q, o] of cu) { enCurso.push({ q, t: e.t + (Math.max(o.t, ultima * .75) + .45 + .25 * r()) / e.brio + (zm - sem[q * 2 + 1]) * .006, listo: false }); }
    // la corona: hacia dónde queda placa sin romper
    let du = 0; for (const k of visto) du += DU[(k / FX | 0) * 2 * NX + (k % FX) * 2]; const sigue = e.fase === 'alud';
    suceso('whumpf', x0, z0, Math.min(1, visto.size / 2000)); Object.assign(e.alud, { t: e.t, masa: sigue ? e.alud.masa : 0, area: visto.size * FD * FD, duro: du / visto.size, frente: sigue ? e.alud.frente : z0, v: 0, bloques: enCurso.length, x: x0, z: z0, dura: ultima }); e.fase = 'alud'; e.tf = 0; e.tension = 0; crujio = 0; e.agrietando = [...visto]; }

  /* ---------- 4. bloques ---------- */
  const bloques = [];
  function rompePlaca(dt) {
    if (e.agrietando) { const resta = []; let g = 0; for (const k of e.agrietando) { if (llega[k] > e.t) { resta.push(k); continue; } const c = (k / FX | 0) * 2 * NX + (k % FX) * 2; for (const q of [c, c + 1, c + NX, c + NX + 1]) if (sano[q]) { K[q] = 1; H[q] *= .93; } mancha((k / FX | 0) * 2); mancha((k / FX | 0) * 2 + 1); llega[k] = 1e9; if (++g % 14 === 0) suceso('grieta', X0 + (k % FX) * FD, -(k / FX | 0) * FD); } e.agrietando = resta.length ? resta : null; }
    // En la bajada la placa no cae de golpe: se desmorona de arriba abajo, en una ola que va detrás del esquiador
    const persigue = e.ola != null; if (persigue && (e.ola += e.vOla * dt) > -116) e.ola = null;
    for (let n = enCurso.length - 1; n >= 0; n--) { const o = enCurso[n]; if (persigue && e.ola != null ? sem[o.q * 2 + 1] > e.ola - .22 * Math.abs(sem[o.q * 2] - e.olaX) - 1.5 + 3 * ((o.q * 7 % 11) / 11 - .5) : o.t > e.t) continue; enCurso.splice(n, 1); const q = o.q; let m = 0, area = 0, x = 0, z = 0, g = 0;
      for (const k of celdas[q]) if (sano[k]) { const h = H[k] - LECHO - .06 * r(); sano[k] = 0; K[k] = 0; hayPlaca[(k / NX >> 1) * FX + (k % NX >> 1)] = 0; if (h <= 0) continue; const d = saca(k, h); m += d; g += h; area++; x += d * (k % NX); z += d * (k / NX | 0); C[k] = .5; R[k] = .25; for (const l of [k - 1, k + 1, k - NX, k + NX]) if (C[l] > .3) C[l] = .3; despierta(k % NX, k / NX | 0); }
      if (m < 50) { if (m > 0) mete(sem[q * 2], sem[q * 2 + 1], m, 220); continue; } e.alud.masa += m; const px = sem[q * 2], pz = sem[q * 2 + 1];
      bloques.push({ q, x: px, z: pz, y: suelo(px, pz), vx: 0, vz: persigue ? Math.max(.3, e.vOla * .55) : .3, m, h: g / area, p: forma(q), giro: 0, vg: az(-.25, .25), t: 0, ido: 0, duro: DU[jDe(pz) * NX + iDe(px)], aguanta: az(3, 8) + 26 * DU[jDe(pz) * NX + iDe(px)] * r(), cab: 0, lad: 0, vc: az(-.12, .12), vl: az(-.12, .12) }); if (persigue && r() < .6) polvo(px, suelo(px, pz) + 1, pz, 0, 1.2, e.vOla * .6, 0, 2.2); if (r() < .35) suceso('parte', px, pz); }
    for (let n = bloques.length - 1; n >= 0; n--) { const b = bloques[n], [gx, gz] = grad(b.x, b.z), q = 1 + gx * gx + gz * gz, v = Math.hypot(b.vx, b.vz) + 1e-4, mu = .22 / e.brio * G / Math.sqrt(q);
      b.t += dt; b.vx += (-G * gx / q - mu * b.vx / v) * dt; b.vz += (-G * gz / q - mu * b.vz / v) * dt; if (e.ritmo) b.vz += (e.ritmo * .9 - b.vz) * Math.min(1, dt * 1.6); b.x += b.vx * dt; b.z += b.vz * dt; b.ido += v * dt; b.giro += b.vg * dt * Math.min(1, v / 3); const s = Math.min(1, b.ido / 6); b.cab += b.vc * dt * v * .4; b.lad += b.vl * dt * v * .4; b.y += (suelo(b.x, b.z) - b.y) * Math.min(1, dt * 14);
      // De lo que se va desmenuzando sale polvo por los bordes
      if (s > .15 && r() < dt * mez(3, 1, b.duro)) { const a = r() * 6.28, m = Math.min(b.m * .002, 20); b.m -= m; polvo(b.x + Math.cos(a) * 2.5, b.y + .8, b.z + Math.sin(a) * 2.5, b.vx * .6, .7, b.vz * .6, m, 1.3); }
      if (b.ido * e.brio > b.aguanta || b.t > 9) { bloques.splice(n, 1); parte(b); } } }
  function parte(b) { // un bloque se deshace en partículas, con trozos de todos los tamaños
    const n = Math.min(Math.max(6, Math.round(b.m / masaP)), max - np), c = Math.cos(b.giro), s = Math.sin(b.giro); if (n <= 0) { mete(b.x, b.z, b.m, RHOALUD, .12); return; } const u = b.m / n;
    for (let i = 0; i < n; i++) { let x, z, d = 0; do { const a = b.p[r() * b.p.length | 0], q = b.p[r() * b.p.length | 0], w = r(), f = Math.sqrt(r()); x = (a[0] + (q[0] - a[0]) * w) * f; z = (a[1] + (q[1] - a[1]) * w) * f; } while (++d < 4 && Math.hypot(x, z) < 1);
      const j = np++; pX[j] = b.x + x * c + z * s; pZ[j] = b.z - x * s + z * c; vX[j] = b.vx + az(-.8, .8); vZ[j] = b.vz + az(-.8, .8); pM[j] = u; pL[j] = 0; pT[j] = 0; const f = r(); pR[j] = f < mez(.02, .32, b.duro) ? az(.7, mez(1.1, 2, b.duro)) : f < mez(.2, .72, b.duro) ? az(.3, .7) : 0; pH[j] = r() * b.h; pK[j] = b.duro; }
    for (let i = b.duro < .35 ? 3 : 1; i--;) polvo(b.x + az(-2, 2), b.y + 1, b.z + az(-2, 2), b.vx, az(.5, 2), b.vz, 0, 2.2); suceso('rompe', b.x, b.z, Math.min(1, b.m / 9000)); }

  /* ---------- 5. la corriente ---------- */
  let np = 0; const f32 = () => new Float32Array(max), pX = f32(), pZ = f32(), vX = f32(), vZ = f32(), pM = f32(), pR = f32(), pL = f32(), pT = f32(), pH = f32(), pK = f32(); let masaP = 1.15e6 / max;   // pR: el tamaño del trozo que se ve. pL: cuánto lleva casi parada. pH: a qué altura va. pK: lo dura que era la placa
  const FM = new Float32Array(FX * FZ), FU = new Float32Array(FX * FZ), FW = new Float32Array(FX * FZ), FH = new Float32Array(FX * FZ), caja = { a: 0, b: 0, c: 0, d: 0 };
  const grad = (x, z) => { const i = corta((x - X0) / D | 0, 2, NX - 3), j = corta(-z / D | 0, 2, NZ - 3), k = j * NX + i, s = q => B[q] + H[q], l = muro[k - 2] ? k : k - 2, d = muro[k + 2] ? k : k + 2, u = muro[k + 2 * NX] ? k : k + 2 * NX, a = muro[k - 2 * NX] ? k : k - 2 * NX; return [(s(d) - s(l)) / ((d - l || 1) * D), (s(a) - s(u)) / ((((u - a) / NX) || 1) * D)]; };
  const casas = CASAS.map((c, i) => ({ ...c, i, golpe: 0, luz: 1, nieve: 0 })), cercana = new Int8Array(FX * FZ).fill(-1); if (!plano) for (let j = 0; j < FZ; j++) for (let i = 0; i < FX; i++) for (const c of casas) if (casaEn(c, X0 + (i + .5) * FD, -(j + .5) * FD, 1.6)) cercana[j * FX + i] = c.i;
  const coches = COCHES.map(c => ({ ...c, a0: c.a, x0: c.x, z0: c.z, vx: 0, vz: 0, va: 0 }));
  function choca(c, x, z, vx, vz, m) { // fuera de la casa, por la pared más cercana
    const a = x - c.x, b = z - c.z, p = a * c.c - b * c.s, q = a * c.s + b * c.c, W = c.w / 2 + m, Dd = c.d / 2 + m; if (Math.abs(p) >= W || Math.abs(q) >= Dd) return null; let P = p, Q = q, vp = vx * c.c - vz * c.s, vq = vx * c.s + vz * c.c; const ep = W - Math.abs(p), eq = Dd - Math.abs(q), g = Math.abs(ep < eq ? vp : vq);
    if (ep < eq) { P = Math.sign(p || 1) * W; if (vp * p < 0) vp *= -.1; } else { Q = Math.sign(q || 1) * Dd; if (vq * q < 0) { vq *= -.08; vp += Math.sign(p || 1) * g * .35; } }
    return [c.x + P * c.c + Q * c.s, c.z - P * c.s + Q * c.c, vp * c.c + vq * c.s, -vp * c.s + vq * c.c, g]; }
  function corriente(dt) {
    for (let j = caja.c; j <= caja.d; j++) { const a = j * FX + caja.a, b = j * FX + caja.b + 1; FM.fill(0, a, b); FU.fill(0, a, b); FW.fill(0, a, b); FH.fill(0, a, b); } if (caja.b) { mancha(Math.max(0, caja.c * 2 - 2)); mancha(Math.min(NZ - 1, caja.d * 2 + 3)); } caja.a = FX; caja.b = 0; caja.c = FZ; caja.d = 0;
    const al = e.alud; if (!np && !bloques.length) { al.v = 0; caja.a = 0; caja.c = 0; return; }
    const pon = (x, z, m, u, w) => { const a = corta((x - X0) / FD - .5, 1, FX - 2.01), b = corta(-z / FD - .5, 1, FZ - 2.01), i = a | 0, j = b | 0, f = a - i, g = b - j, k = j * FX + i; if (i < caja.a) caja.a = i; if (i + 1 > caja.b) caja.b = i + 1; if (j < caja.c) caja.c = j; if (j + 1 > caja.d) caja.d = j + 1; const p = [(1 - f) * (1 - g) * m, f * (1 - g) * m, (1 - f) * g * m, f * g * m]; let q = k; for (let n = 0; n < 4; n++) { q = k + (n & 1) + (n >> 1) * FX; FM[q] += p[n]; FU[q] += p[n] * u; FW[q] += p[n] * w; } };
    for (let i = 0; i < np; i++) { // a mano y sin listas: es el bucle que más pesa
      const m = pM[i], a = corta((pX[i] - X0) / FD - .5, 1, FX - 2.01), b = corta(-pZ[i] / FD - .5, 1, FZ - 2.01), I = a | 0, J = b | 0, f = a - I, g = b - J, k = J * FX + I, u = vX[i], w = vZ[i]; if (I < caja.a) caja.a = I; if (I + 1 > caja.b) caja.b = I + 1; if (J < caja.c) caja.c = J; if (J + 1 > caja.d) caja.d = J + 1;
      const p0 = (1 - f) * (1 - g) * m, p1 = f * (1 - g) * m, p2 = (1 - f) * g * m, p3 = f * g * m, l = k + FX; FM[k] += p0; FU[k] += p0 * u; FW[k] += p0 * w; FM[k + 1] += p1; FU[k + 1] += p1 * u; FW[k + 1] += p1 * w; FM[l] += p2; FU[l] += p2 * u; FW[l] += p2 * w; FM[l + 1] += p3; FU[l + 1] += p3 * u; FW[l + 1] += p3 * w; }
    for (const b of bloques) pon(b.x, b.z, b.m * .15, b.vx, b.vz);
    caja.a = Math.max(1, caja.a - 1); caja.b = Math.min(FX - 2, caja.b + 1); caja.c = Math.max(1, caja.c - 1); caja.d = Math.min(FZ - 2, caja.d + 1);
    const ek = 1 / (FD * FD * 300 * 16); for (let j = caja.c; j <= caja.d; j++) for (let i = caja.a, k = j * FX + i; i <= caja.b; i++, k++) { FH[k] = ek * (4 * FM[k] + 2 * (FM[k - 1] + FM[k + 1] + FM[k - FX] + FM[k + FX]) + FM[k - FX - 1] + FM[k - FX + 1] + FM[k + FX - 1] + FM[k + FX + 1]); }
    let vmax = 0, frente = -1e9, sv = 0, sm = 0, sx = 0;
    for (let i = np - 1; i >= 0; i--) {
      let x = pX[i], z = pZ[i], u = vX[i], w = vZ[i]; const I = corta((x - X0) / FD | 0, 1, FX - 2), J = corta(-z / FD | 0, 1, FZ - 2), k = J * FX + I, h = Math.max(.04, FH[k]);
      const fi = corta((x - X0) / D | 0, 2, NX - 3), fj = corta(-z / D | 0, 2, NZ - 3), c = fj * NX + fi; let gx = muro[c - 2] || muro[c + 2] ? 0 : (B[c + 2] + H[c + 2] - B[c - 2] - H[c - 2]) / (4 * D), gz = muro[c - 2 * NX] || muro[c + 2 * NX] ? 0 : (B[c - 2 * NX] + H[c - 2 * NX] - B[c + 2 * NX] - H[c + 2 * NX]) / (4 * D);
      gx = corta(gx, -1.3, 1.3); gz = corta(gz, -1.3, 1.3); const q = 1 + gx * gx + gz * gz, px = (FH[k + 1] - FH[k - 1]) / (2 * FD), pz = (FH[k - FX] - FH[k + FX]) / (2 * FD), v = Math.hypot(u, w), roza = (.27 + .06 * pK[i] + .13 * Math.exp(-v / 6) + .26 * Math.exp(-h / .4)) / e.brio * G / Math.sqrt(q) + G * v * v / (mez(2700, 1700, pK[i]) * e.brio * Math.max(.45, h));
      u -= (G * gx / q + 6 * px) * dt; w -= (G * gz / q + 6 * pz) * dt; if (e.ritmo) w += (e.ritmo * (.84 + .2 * Math.min(1, pH[i])) - w) * Math.min(1, dt * 2.6); const v1 = Math.hypot(u, w), fr = v1 > 1e-5 ? Math.max(0, 1 - roza * dt / v1) : 0; u *= fr; w *= fr;
      if (FM[k] > 1) { const b = Math.min(1, dt * 4); u += (FU[k] / FM[k] - u) * b; w += (FW[k] / FM[k] - w) * b; }
      x += u * dt; z += w * dt; const cc = cercana[k]; if (cc >= 0) { const o = choca(casas[cc], x, z, u, w, .25); if (o) { [x, z, u, w] = o; casas[cc].golpe += o[4] * pM[i] * 1e-4; } }
      if (x < X0 + 2) { x = X0 + 2; u *= -.2; } if (x > X0 + LX - 2) { x = X0 + LX - 2; u *= -.2; } if (z > -1.5) { z = -1.5; w = 0; } if (z < -LZ + 2) { z = -LZ + 2; w = 0; }
      if (e.refugio) { const o = e.refugio, X = x - o.x, Z = z - o.z, d = Math.hypot(X, Z) + 1e-4; if (d < o.r) { const a = X / d, b = Z / d, n = u * a + w * b; x = o.x + a * o.r; z = o.z + b * o.r; if (n < 0) { u -= n * a; w -= n * b; } u *= .9; w *= .9; } }
      const vf = Math.hypot(u, w); pX[i] = x; pZ[i] = z; vX[i] = u; vZ[i] = w; pT[i] += dt; if (vf > vmax) vmax = vf; if (z > frente && vf > 2) frente = z; sv += vf * pM[i]; sm += pM[i]; sx += x * pM[i];
      // Al pasar deprisa arranca algo del manto y levanta polvo; los trozos se van gastando
      if (vf > 3 && !muro[c]) { if (pM[i] < masaP * 2.3 && H[c] > .42) { const m = Math.min(pM[i] * .0045 * vf * dt, (H[c] - .4) * M[c] / H[c] * A * .2), d = saca(c, m * H[c] / (M[c] * A)); pM[i] += d; R[c] += (.9 - R[c]) * .02; if (sano[c]) sano[c] = 0; } if (pR[i] > .28) pR[i] -= vf * dt * .0035;
        if (vf > 5.5 && r() < dt * (vf - 4) * tasa * mez(1.7, .4, pK[i]) * (z > al.frente - 30 ? 1 : .12)) { const m = Math.min(pM[i] * .02, 6); pM[i] -= m; polvo(x, suelo(x, z) + h + .5, z, u * az(.95, 1.3), az(.2, 2.2), w * az(.95, 1.3), m, az(1.3, 2.4)); } if (vf > 9 && r() < dt * .035) { const m = Math.min(pM[i] * .1, 25); pM[i] -= m; terron(x, z, u * az(.8, 1.3), az(2, 5.5), w * az(.8, 1.3), m, 300); } }
      if (vf < .75) pL[i] += dt; else pL[i] = 0; if (pL[i] > .2 || pT[i] > 32) { mete(x, z, pM[i], RHOALUD * (.9 + .2 * r()), .15); if (pR[i] > .3) resto(x, z, pR[i]); quitaP(i); } }
    al.v = vmax; al.media = sm ? sv / sm : 0; al.enMarcha = sm; al.x = sm ? sx / sm : al.x; if (np && frente > -1e8) al.frente = frente;
    tasa = nn > NMAX - 4 ? 0 : corta(260 / Math.max(np, 200) * Math.max(0, 1 - nn / (NMAX * corta(sm / 4.5e5, .3, 1) * mez(1, .42, al.duro || 0))), .002, .3); }
  let tasa = .16; const quitaP = i => { const l = --np; if (i !== l) for (const F of [pX, pZ, vX, vZ, pM, pR, pL, pT, pH, pK]) F[i] = F[l]; };

  // Los trozos que se paran siguen a la vista, a medio hundir, hasta que la nevada los tapa. Su peso ya está en el manto
  const RMAX = 900, restos = { x: new Float32Array(RMAX), z: new Float32Array(RMAX), r: new Float32Array(RMAX), n: 0, i: 0 }; const resto = (x, z, a) => { const i = restos.i++ % RMAX; restos.x[i] = x; restos.z[i] = z; restos.r[i] = a; restos.n = Math.min(RMAX, restos.i); };

  /* ---------- 6. terrones ---------- */
  const GMAX = 420; let ng = 0; const g32 = () => new Float32Array(GMAX), gX = g32(), gY = g32(), gZ = g32(), gU = g32(), gV = g32(), gW = g32(), gM = g32(), gD = g32(), gT = g32();
  function terron(x, z, u, v, w, m, rho = 200, y = null) { if (ng >= GMAX) { mete(x, z, m, rho); return; } const i = ng++; gX[i] = x; gZ[i] = z; gY[i] = y ?? suelo(x, z) + .3; gU[i] = u; gV[i] = v; gW[i] = w; gM[i] = m; gD[i] = rho; gT[i] = 0; }
  function terrones(dt) {
    if (e.pendiente > 0) { e.retirado += 0; const m = e.pendiente; e.pendiente = 0; let x = 0, z = -70; if (e.ultimo) [x, z] = e.ultimo; mete(x, z, m, 180); }
    for (let i = ng - 1; i >= 0; i--) { gT[i] += dt; gV[i] -= G * dt; const f = 1 - .25 * dt; gU[i] *= f; gW[i] *= f; gX[i] += gU[i] * dt; gY[i] += gV[i] * dt; gZ[i] += gW[i] * dt; const x = gX[i], z = gZ[i], s = suelo(x, z); let fin = x < X0 + 1 || x > X0 + LX - 1 || z > -1 || z < -LZ + 1;
      if (!fin && gY[i] < s) { gY[i] = s; const [gx, gz] = grad(x, z), q = 1 + gx * gx + gz * gz; if (gV[i] < -2.5) { gV[i] *= -.22; gU[i] *= .7; gW[i] *= .7; } else { gV[i] = 0; const v = Math.hypot(gU[i], gW[i]) + 1e-5, k = Math.max(0, 1 - .5 * G / Math.sqrt(q) * dt / v); gU[i] = (gU[i] - G * gx / q * dt) * k; gW[i] = (gW[i] - G * gz / q * dt) * k; if (v < .5 && gT[i] > .4) fin = true; } }
      if (muro[jDe(z) * NX + iDe(x)] || gT[i] > 9) fin = true;
      if (fin) { mete(x, z, gM[i], gD[i], .1, .9); const l = --ng; if (i !== l) for (const F of [gX, gY, gZ, gU, gV, gW, gM, gD, gT]) F[i] = F[l]; } } }

  /* ---------- 7. polvo ---------- */
  const NMAX = 620; let nn = 0; const n32 = () => new Float32Array(NMAX), nX = n32(), nY = n32(), nZ = n32(), nU = n32(), nV = n32(), nW = n32(), nM = n32(), nR = n32(), nT = n32(), nD = n32();   // nD: lo que tapa
  function polvo(x, y, z, u, v, w, m, rad) { if (nn >= NMAX) { if (m > 0) mete(x, z, m, 140, .08, .3); return; } const i = nn++; nX[i] = x; nY[i] = y; nZ[i] = z; nU[i] = u; nV[i] = v; nW[i] = w; nM[i] = m; nR[i] = rad; nT[i] = 0; nD[i] = 1; }
  function nubes(dt) {
    for (let i = nn - 1; i >= 0; i--) { const t = nT[i] += dt, x = nX[i], z = nZ[i], [gx, gz] = x > X0 + 2 && x < X0 + LX - 2 && z < -2 && z > -LZ + 2 ? grad(x, z) : [0, .05], s = suelo(x, z), al = nY[i] - s, v = Math.hypot(nU[i], nW[i]);
      // El polvo pesa: cae ladera abajo pegado al suelo, se frena con el aire y se hincha
      const cae = 5.4 * Math.exp(-t / 9), roce = .13 + .10 * S(5, 12, t); { const c = corta(-z / FD | 0, 0, FZ - 1) * FX + corta((x - X0) / FD | 0, 0, FX - 1); if (FM[c] > 40 && t < 8) { const q = dt * 2.2 * (1 - t / 8); nU[i] += (FU[c] / FM[c] * 1.22 - nU[i]) * q; nW[i] += (FW[c] / FM[c] * 1.22 - nW[i]) * q; } } nU[i] += (-gx * cae + (r() - .5) * 9 - nU[i] * roce) * dt; nW[i] += (-gz * cae + (r() - .5) * 9 - nW[i] * roce) * dt; nV[i] += ((v * .09 + .9 * Math.exp(-t / 3)) * (al < nR[i] * .7 ? 1 : -.8) - .9 - nV[i] * .9) * dt;
      nX[i] += nU[i] * dt; nZ[i] += nW[i] * dt; const s2 = suelo(nX[i], nZ[i]); nY[i] += nV[i] * dt + (s2 - s); if (nY[i] < s2 + nR[i] * .45) { nY[i] = s2 + nR[i] * .45; if (nV[i] < 0) nV[i] *= .3; } nR[i] = Math.min(7.2, nR[i] + (.35 + .07 * v) * dt * (nR[i] < 5 ? 1 : .5));
      nD[i] = Math.min(1, t * 1.1) * Math.exp(-Math.max(0, t - 5.5) / 3.2);
      if (t > 3 && nM[i] > 0) { const m = nM[i] * dt * .4; nM[i] -= m; if (x > X0 + 1 && x < X0 + LX - 1 && z < -1 && z > -LZ + 1) posa(x + (r() - .5) * nR[i] * 1.6, z + (r() - .5) * nR[i] * 1.6, m); else posa(corta(x, X0 + 2, X0 + LX - 2), corta(z, -LZ + 2, -2), m); }
      if (t > 2 && nD[i] < .04 || t > 20) { if (nM[i] > 0) mete(corta(x, X0 + 2, X0 + LX - 2), corta(z, -LZ + 2, -2), nM[i], 140, .08, .3); const l = --nn; if (i !== l) for (const F of [nX, nY, nZ, nU, nV, nW, nM, nR, nT, nD]) F[i] = F[l]; } } }
  const posa = (x, z, m) => { const k = jDe(z) * NX + iDe(x); if (muro[k]) return mete(x, z, m, 140, .08, .3); M[k] += m / A; H[k] += m / A / 140; mancha(k / NX | 0); };

  /* ---------- 8. bolas ---------- */
  const bolas = [], radio = m => Math.cbrt(3 * m / (4 * Math.PI * RHOBOLA));
  function coge(x, z, tol = 0) { // qué hay bajo el dedo: una bola, un montoncito o nada
    let q = null, d = 1e9; for (const b of bolas) { const l = Math.hypot(b.x - x, b.z - z) - b.r; if (l < tol && l < d) { d = l; q = b; } } if (q) { q.dedo = [q.x, q.z]; q.quieta = 0; return q; }
    for (const m of montones) if (m.vivo) { const l = Math.hypot(m.x - x, m.z - z) - m.r * .8; if (l < tol && l < d && alto(H, m.x, m.z) > .6) { d = l; q = m; } } return q ? hazBola(q) : null; }
  function hazBola(m) { m.vivo = false; m.t = e.t; bultos(); const quiere = 4 / 3 * Math.PI * RHOBOLA; let kg = 0; const Rg = m.r * 1.3, l = []; for (let j = jDe(m.z + Rg); j <= jDe(m.z - Rg); j++) for (let i = iDe(m.x - Rg); i <= iDe(m.x + Rg); i++) { const k = j * NX + i, d = Math.hypot(X0 + (i + .5) * D - m.x, -(j + .5) * D - m.z) / Rg; if (d < 1 && !muro[k]) l.push([k, H[k] - mez(.35, Z[k], S(.3, 1, d))]); }
    const hay = l.reduce((s, [k, h]) => s + (h > 0 ? h * M[k] / H[k] * A : 0), 0), f = Math.min(1, quiere / Math.max(1, hay)); for (const [k, h] of l) if (h > 0) { kg += saca(k, h * f); R[k] = Math.max(R[k], .5); despierta(k % NX, k / NX | 0); }
    if (kg < 60) return null; while (bolas.length > 3) deshaz(bolas.shift(), false); const b = { x: m.x, z: m.z, y: 0, m: kg, r: radio(kg), vx: 0, vz: 0, q: [0, 0, 0, 1], ref: Z[jDe(m.z) * NX + iDe(m.x)], dedo: [m.x, m.z], quieta: 0, ido: 0, nace: 0 }; b.y = suelo(b.x, b.z) + b.r * .8; bolas.push(b); return b; }
  function deshaz(b, golpe) { let m = b.m; const i = bolas.indexOf(b); if (i >= 0) bolas.splice(i, 1); b.muerta = true;
    if (golpe) { for (let n = 0; n < 26 && m > 0; n++) { const u = Math.min(m, b.m * az(.01, .035)), a = r() * 6.28, d = b.r * r(); m -= u; terron(b.x + Math.cos(a) * d, b.z + Math.sin(a) * d, b.vx * .35 + az(-4, 4), az(1, 6), b.vz * .35 + az(-4, 4), u, 260, b.y); } for (let n = 0; n < 5; n++) polvo(b.x, b.y + .5, b.z, az(-2, 2) + b.vx * .3, az(.5, 2), az(-2, 2) + b.vz * .3, 0, b.r * .8); suceso('rompe', b.x, b.z, Math.min(1, b.r / 3)); }
    const n = 40; for (let k = 0; k < n; k++) { const a = r() * 6.28, d = b.r * 1.1 * Math.sqrt(r()); mete(b.x + Math.cos(a) * d, b.z + Math.sin(a) * d, m / n, 260, .3, .6); } }
  function ruedan(dt) {
    for (const b of [...bolas]) { const [gx, gz] = grad(b.x, b.z), q = 1 + gx * gx + gz * gz; b.nace += dt; let v;
      if (b.dedo) { const k = 22 / (1 + b.r * .28), ax = (b.dedo[0] - b.x) * k - b.vx * 7, az_ = (b.dedo[1] - b.z) * k - b.vz * 7; b.vx += ax * dt; b.vz += az_ * dt; v = Math.hypot(b.vx, b.vz); if (v > 26) { b.vx *= 26 / v; b.vz *= 26 / v; } }
      else { v = Math.hypot(b.vx, b.vz); const roce = (.26 + .012 * v) * G / Math.sqrt(q), f = v > 1e-4 ? Math.max(0, 1 - roce * dt / v) : 0; b.vx = (b.vx - .71 * G * gx / q * dt) * f; b.vz = (b.vz - .71 * G * gz / q * dt) * f; }
      const dx = b.vx * dt, dz = b.vz * dt, L = Math.hypot(dx, dz); b.x += dx; b.z += dz; v = L / dt;
      if (b.x < X0 + 3 || b.x > X0 + LX - 3) { b.x = corta(b.x, X0 + 3, X0 + LX - 3); b.vx *= -.3; } if (b.z > -3) { b.z = -3; b.vz = 0; } if (b.z < -LZ + 4) { b.z = -LZ + 4; b.vz = 0; }
      for (const c of casas) { const o = choca(c, b.x, b.z, b.vx, b.vz, b.r * .85); if (!o) continue; [b.x, b.z, b.vx, b.vz] = o; if (o[4] > 5.5 && b.r > 1.1) { c.golpe += o[4] * b.m * 2e-4; suceso('golpe', b.x, b.z, Math.min(1, b.r / 3)); deshaz(b, true); break; } } if (b.muerta) continue;
      for (const c of coches) { const X = b.x - c.x, Y = b.z - c.z, d = Math.hypot(X, Y); if (d < b.r + 1.4 && v > 2) { c.vx += b.vx * .25 * b.r / 2; c.vz += b.vz * .25 * b.r / 2; c.va += az(-.6, .6); b.vx *= .5; b.vz *= .5; if (v > 7) { suceso('golpe', b.x, b.z, .5); deshaz(b, true); break; } } } if (b.muerta) continue;
      if (L > 1e-4) { const w = L / b.r, X = dz / L, Zz = -dx / L, s = Math.sin(w / 2), c = Math.cos(w / 2), [x, y, z, n] = b.q, a = [X * s, 0, Zz * s, c]; b.q = [a[3] * x + a[0] * n + a[1] * z - a[2] * y, a[3] * y - a[0] * z + a[1] * n + a[2] * x, a[3] * z + a[0] * y - a[1] * x + a[2] * n, a[3] * n - a[0] * x - a[1] * y - a[2] * z]; const l = Math.hypot(...b.q); b.q = b.q.map(o => o / l);
        // Se lleva una tira de nieve, a lo ancho de lo que pisa, y aprieta lo que deja
        const ux = dx / L, uz = dz / L, Rg = b.r * .92, pasos = Math.max(1, Math.ceil(L / .5)); for (let n1 = 1; n1 <= pasos; n1++) { const cx = b.x - dx * (1 - n1 / pasos), cz = b.z - dz * (1 - n1 / pasos); b.ref += (Math.min(2.5, alto(H, corta(cx + ux * b.r * 1.3, X0 + 1, X0 + LX - 1), corta(cz + uz * b.r * 1.3, -LZ + 1, -1))) - b.ref) * .3; const P = Math.min(b.ref * .72, .28 + .2 * b.r); let cog = 0;
          for (let j = jDe(cz + Rg); j <= jDe(cz - Rg); j++) for (let i = iDe(cx - Rg); i <= iDe(cx + Rg); i++) { const k = j * NX + i; if (muro[k]) continue; const X1 = X0 + (i + .5) * D - cx, Z1 = -(j + .5) * D - cz, d = Math.hypot(X1, Z1) / Rg; if (d >= 1) continue; const h = (H[k] - Math.max(.12, b.ref - P * Math.pow(1 - d * d, .55))) * .7; if (h <= .002) continue; const ro = M[k] / H[k], hc = Math.min(h * .25, H[k] * Math.max(0, 1 - ro / RHOMAX)); H[k] -= hc; cog += saca(k, h - hc); C[k] += (.6 - C[k]) * .5; R[k] += (.15 - R[k]) * .5; if (sano[k] && H[k] < .8) sano[k] = 0; despierta(i, j); }
          if (b.r > 4.4) { mete(b.x - ux * b.r, b.z - uz * b.r, cog, 260, .3); } else b.m += cog; } b.r = radio(b.m); b.ido += L; insiste(b.x, b.z, dt * b.r * .5, b.r * 2.4); }
      b.y += (suelo(b.x, b.z) + b.r * .86 - b.y) * Math.min(1, dt * 18); const F = corta(-b.z / FD | 0, 0, FZ - 1) * FX + corta((b.x - X0) / FD | 0, 0, FX - 1); if (FH[F] > .55 && !b.dedo) { deshaz(b, true); continue; }
      if (v < .15 && !b.dedo) { b.quieta += dt; if (b.quieta > 45) { const m = montones.find(o => !o.vivo); deshaz(b, false); if (m && b.z < -44 && !casas.some(c => casaEn(c, b.x, b.z, 4))) { m.x = b.x; m.z = b.z; m.vivo = false; m.t = e.t; } } } else b.quieta = 0; } }

  /* ---------- 9. vuelve a nevar ---------- */
  let tanda = 0; const NT = 12;
  function cuaja(dt) {
    const n = e.nieva, sube = (.0016 + .062 * n * n) * dt * NT, baja = (.0008 + .034 * n * n) * dt * NT, j0 = Math.floor(NZ * tanda / NT), j1 = Math.floor(NZ * (tanda + 1) / NT); tanda = (tanda + 1) % NT; const mezcla = Math.min(1, (.004 + .16 * n * n) * dt * NT), alisa = Math.min(.2, (.02 + 1.4 * n * n) * dt * NT); let toca = false;
    for (let j = j0; j < j1; j++) for (let i = 0, k = j * NX; i < NX; i++, k++) { if (muro[k]) continue; const f = Zb[k] - H[k];
      if (Math.abs(f) < .012 && R[k] < .02) { if (bloque[k] >= 0 && !sano[k]) cura(k); continue; } toca = true;
      if (f > 0) { const dh = Math.min(f, sube * (.35 + .65 * Math.min(1, f * 3))); H[k] += dh; M[k] += dh * 110; e.nevado += dh * 110 * A; } else if (H[k] > .1) { const dh = Math.min(-f, baja * (.3 + Math.min(1.4, -f))); e.retirado += saca(k, dh); }
      // Lo nuevo tapa: con el tiempo pesa, aguanta y se ve como al principio. El peso que cambia al asentarse también se apunta
      const pl = bloque[k] >= 0, ro = RP[k]; R[k] -= R[k] * mezcla; if (Math.abs(f) < .5) { const m1 = M[k] + (H[k] * ro - M[k]) * mezcla * .5, d = (m1 - M[k]) * A; if (d > 0) e.nevado += d; else e.retirado -= d; M[k] = m1; C[k] += ((pl ? .62 : .17) - C[k]) * mezcla * .5; }
      if (i < NX - 1 && j < NZ - 1) for (const l of [k + 1, k + NX]) { if (muro[l]) continue; const q = ((H[k] - Zb[k]) - (H[l] - Zb[l])) * alisa; if (Math.abs(q) < 1e-4) continue; const a = q > 0 ? k : l, b = q > 0 ? l : k, h = Math.min(Math.abs(q), H[a] * .3), m = saca(a, h) / A; M[b] += m; H[b] += h; }
      if (pl && !sano[k] && f < .1) cura(k); }
    if (n > .3 && !tanda) for (let i = 0; i < restos.n; i++) restos.r[i] = Math.max(0, restos.r[i] - .042 * n * dt * NT);
    if (toca) { mancha(j0); mancha(Math.min(NZ - 1, j1)); }
    for (const m of montones) if (!m.vivo && e.t - m.t > 25 && n > .5) { m.vivo = true; m.h = az(1, 1.35); bultos(); } }
  const cura = k => { if (e.fase === 'alud' || M[k] / H[k] > 300) return; sano[k] = 1; K[k] = 0; const f = (k / NX >> 1) * FX + (k % NX >> 1); hayPlaca[f] = 1; dano[f] = 0; };
  function descansa(dt) { // el daño y la tensión se van olvidando
    e.tension *= Math.exp(-dt / 14); crujio *= Math.exp(-dt / 10); if (!(cuadro % 30)) { const q = Math.exp(-dt * 30 / 22); for (let k = 0; k < dano.length; k++) if (dano[k] > .001) dano[k] *= q; if (!e.agrietando && !enCurso.length) { let s = 0; for (let k = 0; k < N; k++) if (K[k] > 0) { K[k] = K[k] < .03 ? 0 : K[k] * .985; s = 1; if (K[k] === 0) mancha(k / NX | 0); } if (s) { mancha(200); mancha(300); } } } }

  /* ---------- 10. el pueblo: coches, ventanas y vecinos con la pala ---------- */
  const vecinos = [];
  function pueblo(dt) {
    for (const c of coches) { const k = corta(-c.z / FD | 0, 1, FZ - 2) * FX + corta((c.x - X0) / FD | 0, 1, FX - 2), h = FH[k]; if (h > .35 && FM[k] > 1) { const q = Math.min(1, h) * dt * .55; c.vx += (FU[k] / FM[k] - c.vx) * q; c.vz += (FW[k] / FM[k] - c.vz) * q; c.va += (FU[k] / FM[k]) * .02 * dt; }
      const f = Math.max(0, 1 - dt * 1.9); c.vx *= f; c.vz *= f; c.va *= f; if (Math.abs(c.vx) + Math.abs(c.vz) < .03) { if (e.fase === 'calma' && e.nieva < .3 && Math.hypot(c.x - c.x0, c.z - c.z0) > .3 && H[jDe(c.z) * NX + iDe(c.x)] < .8) { c.x += (c.x0 - c.x) * dt * .4; c.z += (c.z0 - c.z) * dt * .4; c.a += (c.a0 - c.a) * dt * .4; } continue; } c.x += c.vx * dt; c.z += c.vz * dt; c.a += c.va * dt; for (const o of casas) { const q = choca(o, c.x, c.z, c.vx, c.vz, 1.3); if (q) [c.x, c.z, c.vx, c.vz] = q; } }
    if (!(cuadro % 20)) for (const c of casas) { let h = 0; for (let n = 0; n < 12; n++) { const l = n / 12 * 4, s = l % 1 * 2 - 1, L = l | 0, p = L === 0 ? s * c.w / 2 : L === 1 ? s * c.w / 2 : (L === 2 ? -1 : 1) * (c.w / 2 + .9), q = L === 0 ? -c.d / 2 - .9 : L === 1 ? c.d / 2 + .9 : s * c.d / 2, x = c.x + p * c.c + q * c.s, z = c.z - p * c.s + q * c.c; h = Math.max(h, alto(H, x, z) - Math.max(.8, alto(Z, x, z))); } c.nieve = h; }
    for (const c of casas) { if ((c.golpe > 2.4 || c.nieve > 1.5 && e.fase === 'alud') && c.luz > .5) { c.luz = r() < .3 ? 0 : .5; c.tl = e.t; suceso('ventana', c.x, c.z); } c.golpe *= Math.exp(-dt / 2); if (c.luz < 1 && e.t - c.tl > 32 && e.fase !== 'alud' && c.nieve < 1) { c.luz = 1; suceso('luz', c.x, c.z); } }
    if (e.fase === 'despues' && e.tf > 5 && !e.salen) { e.salen = true; SALIDAS.forEach(([x, z, c], i) => { let n = 0; for (let a = 0; a < 16; a++) n = Math.max(n, alto(H, x + Math.cos(a) * 5, z + Math.sin(a) * 5) - alto(Z, x + Math.cos(a) * 5, z + Math.sin(a) * 5)); if (n > .3) vecinos.push({ casa: c, px: x, pz: z, x, z, a: 0, t: -i * 1.1 - az(0, 1), fase: r(), ropa: i % 5, ido: 0, mx: 0, mz: 0, busca: 0 }); }); }
    for (let i = vecinos.length - 1; i >= 0; i--) { const p = vecinos[i]; p.t += dt; if (p.t < 0) continue; if (e.fase === 'alud') p.vuelve = true;
      if (p.vuelve) { const d = Math.hypot(p.px - p.x, p.pz - p.z); if (d < .4) { p.ido += dt; if (p.ido > .4) vecinos.splice(i, 1); continue; } p.a = Math.atan2(p.px - p.x, p.pz - p.z); const v = e.fase === 'alud' ? 3.4 : 1.3; p.x += (p.px - p.x) / d * v * dt; p.z += (p.pz - p.z) / d * v * dt; p.anda = 1; continue; }
      if ((p.busca -= dt) < 0) { p.busca = 7; let m = .16, ok = false; for (let n = 0; n < 50; n++) { const a = r() * 6.28, d = 1 + r() * 6.5, x = p.px + Math.cos(a) * d, z = p.pz + Math.sin(a) * d; if (x < X0 + 4 || x > X0 + LX - 4 || z > -2 || z < -47 || muro[jDe(z) * NX + iDe(x)] || casas.some(c => casaEn(c, x, z, .7)) || vecinos.some(o => o !== p && Math.hypot(o.mx - x, o.mz - z) < 2.4)) continue; const h = (alto(H, x, z) - alto(Z, x, z)) / (1 + d * .1); if (h > m) { m = h; p.mx = x; p.mz = z; ok = true; } } if (!ok && p.t > 24) p.vuelve = true; else if (!ok) { p.mx = p.px + az(-2, 2); p.mz = p.pz + az(.5, 2.4); } }
      const dx = p.mx - p.x, dz = p.mz - p.z, d = Math.hypot(dx, dz); p.a += Math.atan2(Math.sin(Math.atan2(dx, dz) - p.a), Math.cos(Math.atan2(dx, dz) - p.a)) * Math.min(1, dt * 6); if (d > 1.25) { p.anda = 1; const x = p.x + dx / d * 1.2 * dt, z = p.z + dz / d * 1.2 * dt; if (!casas.some(c => casaEn(c, x, z, .35))) { p.x = x; p.z = z; } else p.busca = Math.min(p.busca, .3); continue; }
      p.anda = 0; const f0 = p.fase; p.fase = (p.fase + dt / 1.7) % 1; if (f0 < .55 && p.fase >= .55) { const s = Math.sin(p.a), c = Math.cos(p.a), X = p.x + s * 1.2, Zz = p.z + c * 1.2; let m = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (jDe(Zz) + b) * NX + iDe(X) + a; if (!muro[k] && H[k] > Z[k] + .02) { m += saca(k, Math.min(.13, H[k] - Z[k])); despierta(k % NX, k / NX | 0); } }
        if (m > 0) { const l = p.lado ??= r() < .5 ? 1 : -1; e.retirado += m * .4; m *= .6; for (let n = 0; n < 5; n++) terron(X, Zz, c * l * az(2.6, 3.8) + s * .8, az(2.2, 3.4), -s * l * az(2.6, 3.8) + c * .8, m / 5, 240, suelo(X, Zz) + 1); suceso('pala', X, Zz); } } } }

  /* ---------- el paso ---------- */
  let cuadro = 0;
  function paso(dt) {
    e.t += dt; e.tf += dt; cuadro++; if (!plano) rompePlaca(dt); corriente(dt); talud(); terrones(dt); nubes(dt); if (plano) return; ruedan(dt); descansa(dt); pueblo(dt);
    const quieto = !np && !bloques.length && !enCurso.length && !e.agrietando; if (e.fase === 'alud' && quieto && e.tf > 2) { e.fase = 'despues'; e.tf = 0; e.salen = false; } if (e.fase === 'despues' && e.tf > 20) { e.fase = 'nieva'; e.tf = 0; } if (e.fase === 'nieva' && e.tf > 66) { e.fase = 'calma'; e.tf = 0; debil(); }
    const q = e.fase === 'nieva' ? 1 : e.fase === 'calma' ? e.fondo ?? .12 : .06; e.nieva += (q - e.nieva) * Math.min(1, dt * .45); if (!e.agrietando && !enCurso.length) cuaja(dt); }
  const masa = () => { let s = 0; for (let k = 0; k < N; k++) s += M[k]; s *= A; const manto = s; let p = 0; for (let i = 0; i < np; i++) p += pM[i]; for (let i = 0; i < ng; i++) p += gM[i]; for (let i = 0; i < nn; i++) p += nM[i]; for (const b of bloques) p += b.m; for (const b of bolas) p += b.m; for (const d of dedos.values()) p += d.resto; p += e.pendiente || 0; return { manto, suelta: p, total: manto + p, cuadra: manto + p - e.nevado + e.retirado }; };
  return Object.assign(e, { viento, DU, B, M, H, C, R, K, Z, FH, FM, FU, FW, FX, FZ, FD, sem, muro, sano, hayPlaca, bloques, bolas, montones, casas, coches, vecinos, restos, dedos, paso, surca, suelta, insiste, corta: corta_, coge, mete, terron, polvo, suelo, grad, masa,
    p: { x: pX, z: pZ, vx: vX, vz: vZ, m: pM, r: pR, h: pH, get n() { return np; } }, g: { x: gX, y: gY, z: gZ, m: gM, d: gD, get n() { return ng; } }, n: { x: nX, y: nY, z: nZ, u: nU, v: nV, w: nW, r: nR, t: nT, d: nD, get n() { return nn; } } });
}
