// La malla de la varilla: un tubo por cada medio tramo, para que se pueda partir por cualquiera sin rehacerla.
import * as T from 'three';
const { sqrt, cos, sin, PI, max } = Math;
export class Piel {
  constructor(mat, n, aspecto) { const fo = this.fo = mat.forma, R = this.R = mat.tau ? 26 : fo ? 28 : 12, K = this.K = mat.tau ? 5 : 3, N = n - 1, anillos = this.anillos = N * 2 * (K + 2) + 12; this.n = n; this.mat = mat; this.plana = mat.agarre == 'arco';
    const V = anillos * (R + 1), g = this.g = new T.BufferGeometry, ix = []; this.p = new Float32Array(V * 3); this.q = new Float32Array(V * 3); this.c = new Float32Array(V);
    const une = (a, b, inv) => { for (let j = 0; j < R; j++) { const A = a * (R + 1) + j, B = b * (R + 1) + j; inv ? ix.push(A, B, A + 1, B, B + 1, A + 1) : ix.push(A, A + 1, B, B, A + 1, B + 1); } };
    let k = 0; for (let h = 0; h < N * 2; h++) { for (let i = 0; i < K + 1; i++) if (i != K - 1) une(k + i, k + i + 1, h % 2); k += K + 2; } for (let e = 0; e < 2; e++) { for (let i = 0; i < 5; i++) une(k + i, k + i + 1, !e); k += 6; }
    g.setIndex(ix); const pon = (s, a, m) => { const b = new T.BufferAttribute(a, m); b.setUsage(T.DynamicDrawUsage); g.setAttribute(s, b); }; pon('position', this.p, 3); pon('normal', this.q, 3); pon('aCalor', this.c, 1);
    // de frente: un círculo o, con codo, una caja de esquinas redondas (o una elipse, con 2). Cada punto lleva su normal
    const e = fo?.codo || 2, po = (x, q) => Math.sign(x) * Math.abs(x) ** q; this.cs = Array.from({ length: R + 1 }, (_, j) => { const C = cos(j / R * 2 * PI), S = sin(j / R * 2 * PI); return [po(C, 2 / e), po(S, 2 / e), po(C, 2 - 2 / e), po(S, 2 - 2 / e)]; }); this.W = this.D = 0;
    const tono = this.tono = { value: new T.Color(aspecto.tono) }; delete aspecto.tono; const m = this.m = new T.MeshPhysicalMaterial(aspecto);
    m.onBeforeCompile = s => { s.uniforms.uTono = tono; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aCalor; varying float vCal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCal = aCalor;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTono; varying float vCal;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - .85 * vCal; diffuseColor.rgb = mix(diffuseColor.rgb, uTono, vCal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uTono * vCal * .75;'); };
    this.malla = new T.Mesh(g, m); this.malla.castShadow = this.malla.receiveShadow = true; this.malla.frustumCulled = false; this.t = new Float64Array(n * 3); }
  anillo(px, py, pz, tx, ty, tz, r, cal, da, dr) { // da, dr: cuánto mira la normal a lo largo y hacia fuera
    let bx = -tz * tx, by = -tz * ty, bz = 1 - tz * tz, q = sqrt(bx * bx + by * by + bz * bz); if (q < 1e-4) { bx = 1; by = bz = 0; q = 1; } bx /= q; by /= q; bz /= q; const nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx, { p, q: N, c, cs, R } = this; let v = this.k * 3, w = this.k; this.k += R + 1;
    if (this.fo) { const w0 = w, W = r ? this.W : 0, D = r ? this.D : 0, f = this.W ? this.r0 / this.W : 1; for (let j = 0; j <= R; j++) { const [C, S, c0, c1] = cs[j], u = C * r + D * (S * S - .5), w = S * W; let a = c0, b = c1 * f - 2 * D * S / (this.W || 1) * c0; const m = sqrt(a * a + b * b) || 1; a /= m; b /= m; p[v] = px + nx * u + bx * w; p[v + 1] = py + ny * u + by * w; p[v + 2] = pz + nz * u + bz * w; N[v] = (nx * a + bx * b) * dr + tx * da; N[v + 1] = (ny * a + by * b) * dr + ty * da; N[v + 2] = (nz * a + bz * b) * dr + tz * da; v += 3; c[w0 + j] = cal; } return; }
    for (let j = 0; j <= R; j++) { const C = cs[j][0], S = cs[j][1], x = nx * C + bx * S, y = ny * C + by * S, z = nz * C + bz * S; p[v] = px + x * r; p[v + 1] = py + y * r; p[v + 2] = pz + z * r; N[v] = x * dr + tx * da; N[v + 1] = y * dr + ty * da; N[v + 2] = z * dr + tz * da; v += 3; c[w++] = cal; } }
  // f: {x, y, z, corte, cal, rad(nodo), ds}
  pinta(f) { const { n, K, t } = this, N = n - 1, { x, y, z, corte, cal, ds } = f; this.k = 0;
    for (let i = 0; i < n; i++) { const a = i && !corte[i - 1] ? i - 1 : i, b = i < N && !corte[i] ? i + 1 : i; let dx = x[b] - x[a], dy = y[b] - y[a], dz = z[b] - z[a], q = sqrt(dx * dx + dy * dy + dz * dz); if (q < 1e-9) { dx = 0; dy = q = 1; dz = 0; } t[i * 3] = dx / q; t[i * 3 + 1] = dy / q; t[i * 3 + 2] = dz / q; }
    const rad = i => f.rad[i], fo = this.fo, an = f.ancho, ho = f.hondo;
    for (let s = 0; s < N; s++) for (let h = 0; h < 2; h++) { const a = h ? s + 1 : s, b = h ? s : s + 1, sg = h ? -1 : 1, roto = corte[s], A = a * 3, B = b * 3, ra = rad(a), rb = rad(b), lx = x[b] - x[a], ly = y[b] - y[a], lz = z[b] - z[a], l = sqrt(lx * lx + ly * ly + lz * lz), a0 = h ? (s + 2 <= N && !corte[s + 1] ? s + 2 : a) : (s && !corte[s - 1] ? s - 1 : a), pend = roto ? 0 : (rb - rad(a0)) / max(1e-6, l * (a0 == a ? 1 : 2)), rm = (ra + rb) / 2;
      let px, py, pz, ux, uy, uz, r, c;
      for (let i = 0; i < K; i++) { const u = i / (K - 1);
        if (roto) { const e = u * ds * .5 * sg; px = x[a] + t[A] * e; py = y[a] + t[A + 1] * e; pz = z[a] + t[A + 2] * e; ux = t[A]; uy = t[A + 1]; uz = t[A + 2]; r = ra; c = cal[a]; }
        else { const w = u * .5, w2 = w * w, w3 = w2 * w, h1 = w3 - 2 * w2 + w, h3 = w3 - w2, h2 = 3 * w2 - 2 * w3, L = l * sg; px = x[a] + lx * h2 + (t[A] * h1 + t[B] * h3) * L; py = y[a] + ly * h2 + (t[A + 1] * h1 + t[B + 1] * h3) * L; pz = z[a] + lz * h2 + (t[A + 2] * h1 + t[B + 2] * h3) * L; ux = t[A] + (t[B] - t[A]) * w; uy = t[A + 1] + (t[B + 1] - t[A + 1]) * w; uz = t[A + 2] + (t[B + 2] - t[A + 2]) * w; const m = sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= m; uy /= m; uz /= m; r = ra + (rb - ra) * h2; c = cal[a] + (cal[b] - cal[a]) * w; if (fo) { const k = fo.recta ? w : h2; r = ra + (rb - ra) * k; this.W = an[a] + (an[b] - an[a]) * k; this.D = ho[a] + (ho[b] - ho[a]) * k; } }
        if (fo) { this.r0 = r; if (roto) { this.W = an[a]; this.D = ho[a]; } }
        const d = pend * sg * (1 - u) + (roto ? 0 : (rb - ra) / max(1e-6, l) * sg * u), m = sqrt(1 + d * d); this.anillo(px, py, pz, ux, uy, uz, r, c, -d / m, 1 / m); }
      this.anillo(px, py, pz, ux, uy, uz, r, c, sg, 0); this.anillo(px, py, pz, ux, uy, uz, roto ? 0 : r, c, sg, 0); }
    for (let e = 0; e < 2; e++) { const i = e ? N : 0, sg = e ? 1 : -1, r = rad(i), A = i * 3, largo = this.plana ? 0 : this.mat.tau ? .75 : 1; if (fo) { this.W = an[i]; this.D = ho[i]; this.r0 = r; } for (let j = 0; j < 6; j++) { const a = j / 5 * PI / 2, o = sin(a) * r * sg * largo; this.anillo(x[i] + t[A] * o, y[i] + t[A + 1] * o, z[i] + t[A + 2] * o, t[A], t[A + 1], t[A + 2], cos(a) * r, cal[i], (this.plana ? 1 : sin(a)) * sg, this.plana ? 0 : cos(a)); } }
    for (const s in this.g.attributes) this.g.attributes[s].needsUpdate = true; }
  fuera() { this.g.dispose(); this.m.dispose(); this.malla.removeFromParent(); }
}
