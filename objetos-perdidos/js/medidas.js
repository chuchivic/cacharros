// Medidas del puesto, en metros. El origen está en el suelo, bajo la cabeza de quien se sienta, y se mira hacia -Z.
// De aquí salen la geometría (sala.js), los choques (fisica.js) y la luz horneada (taller/hornear.mjs).
export const OJOS = 1.15;                                  // la cabeza se lleva siempre a esta altura: así todo queda al alcance de cualquiera
export const MOSTRADOR = { y: 0.76, x: 0.42, z0: -0.92, z1: -0.30 };
export const PARED = -0.80;                                // la pared de la ventanilla
export const HUECO = { x: 0.47, y0: 0.76, y1: 1.72 };      // por donde se asoma la gente
export const LAMPARA = [0, 1.74, -0.42];
export const ESTANTE = { r: 0.66, giro: 70 * Math.PI / 180, medio: 0.31, fondo: 0.10, baldas: [0.62, 0.90, 1.18], alto: 1.46, grueso: 0.018 };
export const PERCHA = [0.64, 1.25, 0.17];                  // de donde cuelga el paraguas, a tu lado
export const PERSONA = { z: -1.22, mano: [0, 0.93, -0.74] }; // dónde se paran y dónde ponen la mano para recibir

const giro = (yaw, x, z) => [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
/** Un punto de una estantería: lado -1 o 1, u de -1 a 1 a lo largo, y, z hacia quien mira. */
export function enEstante(lado, u, y, z = 0) {
  const a = ESTANTE.giro * lado, yaw = -a, [x, w] = giro(yaw, u * ESTANTE.medio, z); return { p: [Math.sin(a) * ESTANTE.r + x, y, -Math.cos(a) * ESTANTE.r + w], yaw };
}
/** Todo lo que para a un objeto: cajas con su centro, sus medios lados y su giro. */
export const FIJOS = (() => {
  const l = [], caja = (x0, x1, y0, y1, z0, z1, de = 'madera') => l.push({ c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], yaw: 0, de });
  const M = MOSTRADOR; caja(-M.x, M.x, 0, M.y, M.z0, M.z1);
  caja(-M.x, M.x, M.y - 0.02, M.y + 0.012, M.z1 - 0.004, M.z1 + 0.014); for (const s of [-1, 1]) caja(s * M.x - 0.009, s * M.x + 0.009, M.y - 0.02, M.y + 0.012, PARED + 0.03, M.z1 + 0.014); // un listón, para que nada ruede fuera
  for (const s of [-1, 1]) caja(s > 0 ? HUECO.x : -2.2, s > 0 ? 2.2 : -HUECO.x, 0, 2.5, PARED - 0.03, PARED + 0.03);
  caja(-HUECO.x, HUECO.x, HUECO.y1, 2.5, PARED - 0.03, PARED + 0.03); caja(-3, 3, -0.5, 0, -2.5, 2.5, 'suelo');
  for (const s of [-1, 1]) caja(s > 0 ? 1.3 : -1.4, s > 0 ? 1.4 : -1.3, 0, 2.5, -0.8, 1.6); caja(-1.4, 1.4, 0, 2.5, 1.5, 1.6);
  const E = ESTANTE; for (const lado of [-1, 1]) {
    const pon = (u, y, z, hx, hy, hz) => { const { p, yaw } = enEstante(lado, u / E.medio, y, z); l.push({ c: p, h: [hx, hy, hz], yaw, de: 'madera', estante: true }); };
    for (const y of [...E.baldas, E.alto]) { pon(0, y - E.grueso / 2, 0, E.medio, E.grueso / 2, E.fondo); if (y < E.alto) pon(0, y + 0.004, E.fondo - 0.004, E.medio, 0.006, 0.004); }
    for (const u of [-1, 1]) pon(u * (E.medio + 0.009), E.alto / 2, 0, 0.009, E.alto / 2, E.fondo); pon(0, E.alto / 2, -E.fondo - 0.008, E.medio + 0.018, E.alto / 2, 0.008);
  }
  return l;
})();
