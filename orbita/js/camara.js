// Planos: punto de mira, azimut, elevación y ancho encuadrado. La distancia sale sola según la forma de la pantalla.
// Los planos `todo` enseñan el tablero entero: se proyectan sus esquinas y se busca la distancia con la que caben en el hueco libre.
const mez = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;
/** Rellena el desplazamiento por defecto y, en vertical, lo que el plano pida aparte (`v`). */
export const deForma = (f, W, H) => { const v = W / H < 0.8; return { cx: v ? 0 : 0.09, cy: 0, todo: 0, ...f, ...(v ? f.v || (f.todo ? null : { ancho: f.ancho * 0.84 }) : null) }; };
export const mezclaFoto = (a, b, k) => ({ mira: a.mira.map((v, i) => mez(v, b.mira[i], k)), az: mez(a.az, b.az, k), el: mez(a.el, b.el, k), ancho: mez(a.ancho, b.ancho, k), cx: mez(a.cx, b.cx, k), cy: mez(a.cy, b.cy, k), r: mez(a.r, b.r, k), b: mez(a.b, b.b, k), sigue: mez(a.sigue || 0, b.sigue || 0, k), todo: mez(a.todo || 0, b.todo || 0, k), fijo: a.todo && b.todo ? null : b.todo ? b : a });
const BORDE = 6, lente = (W, H) => (W / H < 0.8 ? 54 : W / H < 1.25 ? 42 : 33);
const PUNTOS = [[-5.05, -0.3, 5.05], [5.05, -0.3, 5.05], [-5.05, 0, -5.05], [5.05, 0, -5.05], [-3.5, 1.3, -3.6], [0.5, 1.85, -3.6], [3.5, 1.3, -3.6]];

/** Distancia y desplazamiento con los que el tablero entero llena el rectángulo r = [x0, y0, x1, y1] en píxeles. */
export function ajusta(f, W, H, r) {
  const az = f.az * RAD, el = f.el * RAD, tv = Math.tan(lente(W, H) * RAD / 2), sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el), [mx, my, mz] = f.mira;
  const caja = (d) => { let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (const [px, py, pz] of PUNTOS) { const x = px - mx, y = py - my, z = pz - mz, lx = x * ca - z * sa, ly = y * ce - (x * sa + z * ca) * se, h = d - (y * se + (x * sa + z * ca) * ce), X = lx / h / tv * H / 2, Y = -ly / h / tv * H / 2; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); e = Math.max(e, Y); } return [a, c, b, e]; };
  let lo = 7, hi = 60; for (let k = 0; k < 18; k++) { const d = (lo + hi) / 2, c = caja(d); if (c[2] - c[0] > r[2] - r[0] || c[3] - c[1] > r[3] - r[1]) lo = d; else hi = d; }
  const c = caja(hi); return { d: hi, sx: ((r[0] + r[2] - c[0] - c[2]) / 2 - W / 2) / W, sy: ((r[1] + r[3] - c[1] - c[3]) / 2 - H / 2) / H };
}
/** Hueco para el tablero entero cuando solo está el texto: arriba del todo en vertical, a su derecha en horizontal. */
const libre = (W, H) => (W / H < 0.8 ? [6, 66, W - 18, H - Math.max(190, H * 0.27)] : [W * 0.27, 16, W - 34, H - 14]);

/** En vertical el texto va abajo y la escena sube; en horizontal el texto va a la izquierda y la escena se aparta. */
export function encuadre(cam, W, H, f, rect, giro) {
  const v = W / H, alto = v < 0.8, fov = cam.fov = lente(W, H), tv = Math.tan(fov * RAD / 2), th = tv * v;
  let d = Math.max(f.ancho / (2 * th * (alto ? 1 : 0.86)), f.ancho * 0.64 / (2 * tv * 0.86)), sx = f.cx, sy = f.cy;
  // En los planos bajos la cámara se queda fuera del tablero, para no meterse entre las piezas
  if (!giro) { const s = Math.sin(f.az * RAD), c = Math.cos(f.az * RAD), r = Math.min((BORDE - f.mira[0] * Math.sign(s)) / Math.max(1e-3, Math.abs(s)), (BORDE - f.mira[2] * Math.sign(c)) / Math.max(1e-3, Math.abs(c))); d = Math.max(d, r / Math.cos(f.el * RAD) * Math.min(1, Math.max(0, (40 - f.el) / 12))); }
  if (f.todo) { const a = ajusta(f.fijo?.todo ? f.fijo : f, W, H, rect || libre(W, H)); d = mez(d, a.d, f.todo); sx = mez(sx, a.sx, f.todo); sy = mez(sy, a.sy, f.todo); }
  let az = f.az, ele = f.el; if (giro) { az += giro.az; ele = Math.max(8, Math.min(86, ele + giro.el)); d *= giro.zoom; }
  az *= RAD; const el = Math.min(88, Math.max(-12, ele)) * RAD, [x, y, z] = f.mira;
  cam.position.set(x + Math.sin(az) * Math.cos(el) * d, Math.max(0.35, y + Math.sin(el) * d), z + Math.cos(az) * Math.cos(el) * d); cam.lookAt(x, y, z);
  cam.setViewOffset(W, H, -sx * W, -sy * H, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
