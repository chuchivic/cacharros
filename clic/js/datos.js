// Lee datos/cuarto.bin: 4 bytes con el largo de la cabecera, 4 vacíos, la cabecera en JSON y las tablas de números.
export async function baja(url, avanza = () => {}) { const r = await fetch(url); if (!r.ok) throw Error('No llega ' + url); const b = new Uint8Array(await r.arrayBuffer()); avanza(1);
  return b[0] == 31 && b[1] == 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.buffer; }
export function abre(buf) { const n = new DataView(buf).getUint32(0, true), D = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), o = 8 + n + (4 - (8 + n) % 4) % 4;
  for (const [k, [tipo, a, l]] of Object.entries(D.tablas)) D[k] = new globalThis[tipo](buf, o + a, l);
  D.pos16 = D.pos; const p = new Float32Array(D.pos.length); for (let i = 0; i < p.length; i++) p[i] = D.pos[i] / 65535 * D.caja.es[i % 3] + D.caja.lo[i % 3]; D.pos = p; return D; }
