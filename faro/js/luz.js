// Formato de datos/luz.bin, común al horneado y al navegador: 'FARO', huella de la geometría, número de vértices y 4 bytes por vértice.
export const ESCALA_LUZ = [1, 0.8, 0.35, 0.35]; // valor que corresponde a 255 en cada canal (guardados en raíz cuadrada)

/** Resume la geometría en un número: si no coincide con la del archivo, hay que volver a hornear. Redondea a 0,1 mm para que dé igual el motor de JavaScript. */
export function huella(piezas) {
  let h = 2166136261; const mete = (x) => { h = Math.imul(h ^ (x & 0xffff), 16777619); h = Math.imul(h ^ (x >> 16), 16777619); };
  for (const p of piezas) { mete(p.n); mete(p.ind.length); for (let i = 0; i < p.pos.length; i += 7) mete(Math.round(p.pos[i] * 1000 + 0.137)); }
  return h >>> 0;
}

/** Reparte la luz entre las piezas. Si falta o no corresponde, devuelve una luz plana y avisa. */
export async function cargaLuz(piezas, url = 'datos/luz.bin') {
  const total = piezas.reduce((s, p) => s + p.n, 0); let luz = null;
  try { const r = await fetch(url); if (r.ok) { const b = await r.arrayBuffer(), d = new DataView(b); if (d.getUint32(4, true) === huella(piezas) && d.getUint32(8, true) === total) luz = new Uint8Array(b, 12); } } catch { /* sin red: luz plana */ }
  if (!luz) { console.error('La luz horneada no corresponde a la sala: node herramientas/hornear.mjs'); luz = new Uint8Array(total * 4).fill(110); }
  let o = 0; for (const p of piezas) { p.luz = luz.slice(o * 4, (o + p.n) * 4); o += p.n; }
}
