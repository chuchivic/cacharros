// La cabeza: malla de ICT-FaceKit deformada en la CPU.
//  base + Σ peso·forma  →  tirón fino punto a punto (retoque)  →  párpado sobre el ojo  →  cuello  →  subdivisión y normales
// Todo en centímetros. La izquierda de la cabeza está en +x; la cara mira hacia +z.

export async function cargarModelo(quien = '', url = new URL('../modelo/', import.meta.url)) {
  const [meta, buf] = await Promise.all([fetch(new URL('cabeza.json', url)).then(r => r.json()), fetch(new URL('cabeza.bin', url)).then(r => r.arrayBuffer())]);
  const b = (n, T) => new T(buf, meta.bloques[n][0], meta.bloques[n][1]);
  const m = { ...meta, posicion: b('posicion', Float32Array), uv: b('uv', Float32Array), vertice: b('vertice', Uint16Array), quads: b('quads', Uint16Array), indices: b('indices', Uint16Array), deltas: b('deltas', Int16Array) };
  if (quien) await vestir(m, quien, url); return m;
}
// Otra persona con la misma malla y los mismos músculos: solo cambian los vértices de partida y los ojos
async function vestir(m, quien, url = new URL('../modelo/', import.meta.url)) {
  const [o, p] = await Promise.all([fetch(new URL(quien + '/ojos.json', url)).then(r => r.json()), fetch(new URL(quien + '/posicion.bin', url)).then(r => r.arrayBuffer())]);
  m.quien = quien; m.posicion = new Float32Array(p); m.ojos = { I: { ...m.ojos.I, ...o.I }, D: { ...m.ojos.D, ...o.D } }; return m;
}

export class Deformador {
  constructor(m) {
    this.m = m; this.n = m.vertices; this.base = m.posicion; this.pos = new Float32Array(this.base);
    this.nombres = m.formas.map(f => f.n); this.id = Object.fromEntries(this.nombres.map((n, i) => [n, i]));
    this.w = new Float32Array(this.nombres.length);
  }
  // Desplazamiento de una forma en unos vértices concretos (para montar el resolvedor)
  forma(k) {
    const f = this.m.formas[k], d = new Float32Array(this.n * 3);
    for (let j = f.i; j < f.i + f.c; j++) { const v = this.m.indices[j] * 3; d[v] = this.m.deltas[j*3] * f.e; d[v+1] = this.m.deltas[j*3+1] * f.e; d[v+2] = this.m.deltas[j*3+2] * f.e; }
    return d;
  }
  aplicar(w = this.w) {
    const p = this.pos, I = this.m.indices, D = this.m.deltas; p.set(this.base);
    for (let k = 0; k < w.length; k++) {
      const f = this.m.formas[k], e = w[k] * f.e; if (Math.abs(w[k]) < 1e-4) continue;
      for (let j = f.i, q = j * 3, fin = f.i + f.c; j < fin; j++, q += 3) { const v = I[j] * 3; p[v] += D[q] * e; p[v+1] += D[q+1] * e; p[v+2] += D[q+2] * e; }
    }
    return p;
  }
}

// ── Malla de dibujo ────────────────────────────────────────────────────────────────────────────────────────────────
// Catmull-Clark (un nivel) en las caras elegidas; el resto queda como está y se cose sin grietas.
export function montarMalla(m, gruposFinos, gruposBastos) {
  const caras = [], finas = [];
  for (const [lista, fina] of [[gruposFinos, true], [gruposBastos, false]]) for (const g of lista) {
    const [i, n] = m.grupos[g];
    for (let q = i; q < i + n; q++) { const r = [...m.quads.subarray(q * 4, q * 4 + 4)]; if (r[3] === r[2]) r.pop(); caras.push(r); finas.push(fina); }
  }
  const P = r => m.vertice[r], uvde = r => [m.uv[r*2], m.uv[r*2+1]];
  const aristas = new Map(), incid = new Map(), clave = (a, b) => a < b ? a * 65536 + b : b * 65536 + a;
  caras.forEach((c, k) => { for (let i = 0; i < c.length; i++) {
    const a = P(c[i]), b = P(c[(i+1) % c.length]), q = clave(a, b); let e = aristas.get(q); if (!e) aristas.set(q, e = { a, b, f: [], fina: 0 });
    e.f.push(k); if (finas[k]) e.fina++;
    let v = incid.get(a); if (!v) incid.set(a, v = { f: [], todas: true, vec: new Set() }); v.f.push(k); v.todas &&= finas[k];
  } });
  for (const e of aristas.values()) { e.lisa = e.f.length === 2 && e.fina === 2; incid.get(e.a).vec.add(e.b); incid.get(e.b).vec.add(e.a); if (e.f.length !== 2) { incid.get(e.a).todas = false; incid.get(e.b).todas = false; } }

  const plant = [], vid = new Map(), uvs = [], pid = [], tri = [], quad = [], visto = new Map();   // plantillas de cada vértice fino
  const punto = (k, hacer) => { let i = vid.get(k); if (i === undefined) { i = plant.length; plant.push(hacer()); vid.set(k, i); } return i; };
  const suma = (l) => { const s = new Map(); for (const [p, w] of l) for (const [i, x] of p) s.set(i, (s.get(i) || 0) + x * w); return [...s]; };
  const pc = k => caras[k].map(r => [P(r), 1 / caras[k].length]);
  const pv = a => { const v = incid.get(a); if (!v.todas) return [[a, 1]]; const n = v.vec.size; if (n < 3) return [[a, 1]];
    const F = suma(v.f.map(k => [pc(k), 1 / v.f.length])), R = suma([...v.vec].map(b => [[[a, .5], [b, .5]], 1 / n])); return suma([[F, 1 / n], [R, 2 / n], [[[a, 1]], (n - 3) / n]]); };
  const pe = e => e.lisa ? suma([[[[e.a, .25], [e.b, .25]], 1], [pc(e.f[0]), .25], [pc(e.f[1]), .25]]) : [[e.a, .5], [e.b, .5]];
  const V = (p, u) => { const k = p + ':' + Math.round(u[0] * 20000) + ':' + Math.round(u[1] * 20000); let i = visto.get(k); if (i === undefined) { i = pid.length; pid.push(p); uvs.push(u[0], u[1]); visto.set(k, i); } return i; };
  const med = (a, b) => [(a[0]+b[0])/2, (a[1]+b[1])/2];
  let corte = -1; caras.forEach((c, k) => {
    if (corte < 0 && !finas[k]) corte = quad.length; const n = c.length, u = c.map(uvde), ed = c.map((r, i) => aristas.get(clave(P(r), P(c[(i+1) % n]))));
    const iv = c.map((r, i) => V(punto('v' + P(r), () => pv(P(r))), u[i]));
    const ie = ed.map((e, i) => e.fina ? V(punto('e' + clave(e.a, e.b), () => pe(e)), med(u[i], u[(i+1) % n])) : -1);
    if (finas[k]) {
      const cu = [0, 0]; u.forEach(x => { cu[0] += x[0] / n; cu[1] += x[1] / n; }); const ic = V(punto('c' + k, () => pc(k)), cu);
      for (let i = 0; i < n; i++) quad.push(iv[i], ie[i], ic, ie[(i + n - 1) % n]);
    } else {
      const pol = []; for (let i = 0; i < n; i++) { pol.push(iv[i]); if (ie[i] >= 0) pol.push(ie[i]); }
      if (pol.length === 4) quad.push(...pol); else if (pol.length === 3) quad.push(pol[0], pol[1], pol[2], pol[2]);
      else { let s = 0; for (let i = 0; i < n; i++) if (ie[i] >= 0) s = pol.indexOf(ie[i]); for (let i = 1; i < pol.length - 1; i++) quad.push(pol[s], pol[(s+i) % pol.length], pol[(s+i+1) % pol.length], pol[(s+i+1) % pol.length]); }
    }
  });
  let corteTri = -1; for (let q = 0; q < quad.length; q += 4) { if (q === corte) corteTri = tri.length; tri.push(quad[q], quad[q+1], quad[q+2]); if (quad[q+3] !== quad[q+2]) tri.push(quad[q], quad[q+2], quad[q+3]); }
  // plantillas en formato compacto
  const ini = new Uint32Array(plant.length + 1); let t = 0; plant.forEach((p, i) => { ini[i] = t; t += p.length; }); ini[plant.length] = t;
  const de = new Uint16Array(t), pe_ = new Float32Array(t); t = 0; for (const p of plant) for (const [i, w] of p) { de[t] = i; pe_[t++] = w; }
  return new Malla({ ini, de, peso: pe_, pid: Uint32Array.from(pid), uv: Float32Array.from(uvs), tri: Uint32Array.from(tri), quad: Uint32Array.from(quad), corte: corteTri < 0 ? tri.length : corteTri });
}

class Malla {
  constructor(d) {
    Object.assign(this, d); this.nf = this.ini.length - 1; this.nv = this.pid.length;
    this.fino = new Float32Array(this.nf * 3); this.norF = new Float32Array(this.nf * 3);
    this.pos = new Float32Array(this.nv * 3); this.nor = new Float32Array(this.nv * 3);
    this.qp = this.quad.map(r => this.pid[r]); this.identica = this.de.length === this.nf;
  }
  medirTension() { this.a0 = new Float32Array(this.nv); this.ten = new Float32Array(this.nv).fill(1); }
  // Valor por vértice de la malla de control → vértices de dibujo
  repartir(v, tam = 1, out = new Float32Array(this.nv * tam)) {
    for (let i = 0; i < this.nv; i++) { const f = this.pid[i]; for (let c = 0; c < tam; c++) { let s = 0; for (let j = this.ini[f]; j < this.ini[f+1]; j++) s += this.peso[j] * v[this.de[j] * tam + c]; out[i * tam + c] = s; } }
    return out;
  }
  actualizar(p) {
    const { ini, de, peso, fino, norF, qp, pid, pos, nor, nf, nv, ten, a0 } = this;
    for (let i = 0, o = 0; i < nf; i++, o += 3) { let x = 0, y = 0, z = 0; for (let j = ini[i], f = ini[i+1]; j < f; j++) { const w = peso[j], v = de[j] * 3; x += w * p[v]; y += w * p[v+1]; z += w * p[v+2]; } fino[o] = x; fino[o+1] = y; fino[o+2] = z; }
    norF.fill(0);
    for (let q = 0; q < qp.length; q += 4) {
      const a = qp[q]*3, b = qp[q+1]*3, c = qp[q+2]*3, d = qp[q+3]*3;
      const ux = fino[c]-fino[a], uy = fino[c+1]-fino[a+1], uz = fino[c+2]-fino[a+2], vx = fino[d]-fino[b], vy = fino[d+1]-fino[b+1], vz = fino[d+2]-fino[b+2];
      const x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx;
      norF[a]+=x; norF[a+1]+=y; norF[a+2]+=z; norF[b]+=x; norF[b+1]+=y; norF[b+2]+=z; norF[c]+=x; norF[c+1]+=y; norF[c+2]+=z; if (d !== c) { norF[d]+=x; norF[d+1]+=y; norF[d+2]+=z; }
    }
    for (let i = 0, o = 0; i < nv; i++, o += 3) {
      const f = pid[i] * 3, x = norF[f], y = norF[f+1], z = norF[f+2], a = Math.sqrt(x*x+y*y+z*z) || 1, l = 1 / a; if (ten) ten[i] = a0[i] ? a / a0[i] : (a0[i] = a, 1);   // la normal sin normalizar mide el área: de ahí sale cuánto se estira la piel
      pos[o] = fino[f]; pos[o+1] = fino[f+1]; pos[o+2] = fino[f+2]; nor[o] = x*l; nor[o+1] = y*l; nor[o+2] = z*l;
    }
  }
}
