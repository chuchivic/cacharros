// Gatos de barrio: duermen donde da el sol, no cruzan calzadas y acuden a quien les da de comer
import { azar } from './azar.js';
const NOMBRES = ['Bigotes', 'Felipe', 'Pelusa', 'Ceniza', 'Naranjito', 'Sota', 'Pizarrín', 'Marquesa', 'Tinto', 'Greca', 'Moka', 'Zapatones'];
const PELAJE = [[.82, .5, .25], [.2, .19, .2], [.75, .72, .68], [.5, .45, .4], [.9, .86, .78], [.35, .3, .28]];
export function crearGatos(B) {
  const r = B.rg = azar('gatos·' + B.semilla), C = B.C, G = C.grafo;
  const ls = C.bancos.map(b => ({ x: b.x, z: b.z, alto: 0.24 })), por = C.edificios.filter(b => b.acera).map(b => ({ x: b.portal.x + 0.42, z: b.portal.z + (b.lado === 'S' ? 0.18 : -0.18), alto: 0 }));
  B.puntosGato = r.mezcla(ls.concat(por)).map(s => ({ ...s, n: C.cerca(s.x, s.z) })).filter(s => Math.hypot(G.x[s.n] - s.x, G.z[s.n] - s.z) < 1.6 && C.alcanzable.has(s.n));
  // islas sin pasos de peatones
  const isla = new Int32Array(G.x.length).fill(-1); let k = 0; for (let i = 0; i < G.x.length; i++) if (isla[i] < 0) { const q = [i]; isla[i] = k; while (q.length) for (const e of G.ady[q.pop()]) if (e.paso < 0 && isla[e.a] < 0) { isla[e.a] = k; q.push(e.a); } k++; } B.isla = isla;
  B.gatos = NOMBRES.map((n, i) => { const s = i < 4 ? r.de(B.puntosGato.filter(q => C.zonas.jardin.nodos.includes(q.n)).concat(B.puntosGato.slice(0, 2))) : B.puntosGato[i * 3 % B.puntosGato.length]; return { id: i, nombre: n, color: PELAJE[i % PELAJE.length], x: s.x, z: s.z, alto: s.alto, n: s.n, rot: r.en(-3, 3), est: 'duerme', hasta: B.t + r.en(40, 300), w: null, i: 0, llama: null, v: 0 }; });
}
function camina(B, g, n, fin) { const G = B.C.grafo; const r = B.C.ruta(g.n, n, 1e5); if (!r || r.some(q => q.paso >= 0)) return false; g.w = r.map(q => ({ x: G.x[q.n], z: G.z[q.n], n: q.n })); g.w.push(fin); g.i = 0; g.est = 'anda'; return true; }
export function pasoGatos(B, dt) {
  const r = B.rg, t = B.t;
  for (const g of B.gatos) {
    if (g.est === 'anda') {
      g.alto = 0; let d = 1.3 * dt; const q = g.w[g.i], dx = q.x - g.x, dz = q.z - g.z, l = Math.hypot(dx, dz); g.v = 1.3;
      if (l <= d) { g.x = q.x; g.z = q.z; if (q.n >= 0) g.n = q.n; g.i++; if (g.i >= g.w.length) { g.v = 0; g.est = q.come ? 'come' : 'duerme'; g.alto = q.alto || 0; g.hasta = q.come ? t + 20 : t + r.en(50, 260); g.w = null; } } else { g.x += dx / l * d; g.z += dz / l * d; g.rot = Math.atan2(dx, dz); }
      continue;
    }
    if (g.llama && g.est !== 'come') { const L = g.llama; g.llama = null; if (L.hasta > t) { const n = B.C.cerca(L.x, L.z); if (camina(B, g, n, { x: L.x, z: L.z, n: -1, come: 1 })) continue; } }
    const llueve = B.lluvia > 0.3 && !g.seco;
    if (t > g.hasta || llueve) {
      let l = B.puntosGato.filter(s => B.isla[s.n] === B.isla[g.n] && !B.gatos.some(o => o !== g && Math.hypot(o.x - s.x, o.z - s.z) < 0.3)); if (llueve) { l = l.filter(s => s.alto === 0); g.seco = true; }
      g.hasta = t + r.en(40, 200); if (l.length) { const s = r.de(l); camina(B, g, s.n, { x: s.x, z: s.z, n: -1, alto: s.alto }); }
    }
    if (B.lluvia < 0.1) g.seco = false;
  }
}
