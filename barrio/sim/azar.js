// Azar con semilla. Nada en Barrio usa Math.random(): misma semilla, misma ciudad y misma vida.
export function hash(s) {
  let h = 2166136261;
  for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function azar(semilla) {
  let a = hash(semilla) || 1;
  const r = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.en = (a, b) => a + (b - a) * r();
  r.ent = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.de = l => l[Math.floor(r() * l.length)];
  r.si = p => r() < p;
  r.gauss = (m, s) => m + s * (r() + r() + r() + r() - 2) * 1.22;
  r.mezcla = l => { const v = l.slice(); for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
  r.peso = (l, f) => { let s = 0; for (const x of l) s += f(x); let k = r() * s; for (const x of l) { k -= f(x); if (k <= 0) return x; } return l[l.length - 1]; };
  return r;
}
