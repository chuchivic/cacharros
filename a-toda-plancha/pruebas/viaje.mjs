// node pruebas/viaje.mjs — recorre las cinco posiciones y mide tiempos, empujones, curvas y pinzas por segundo.
import { Viaje, MARCHAS, ONDAS, amplitud } from '../js/viaje.js';
let mal = 0; const pide = (ok, q) => { console.log(`${ok ? 'bien' : 'MAL '}  ${q}`); if (!ok) mal++; };
for (const modo of ['tope', 'calma']) for (const hz of [72, 90, 120]) {
  const V = new Viaje(); V.modo = modo; const dt = 1 / hz, pin = [], hechos = []; let t = 0, aMax = 0, aMin = 0, lat = 0, ver = 0, hAc = 0, suelo = 9, techo = 99; V.al = (q) => { if (q === 'pinza') pin.push(t); else hechos.push([q, t.toFixed(1)]); };
  const X = [[], [], []]; const pos = (k) => ONDAS.reduce((s, o, i) => s + o[k] * amplitud(o, V.v) * Math.sin(2 * Math.PI * V.s / o.l + i * 1.7), 0);
  // lo que se ve moverse de lado: la suma de lo avanzado por cada onda, sin contar que su amplitud cambia despacio
  let ux = 0, uy = 0, vx0 = null, vy0 = null;
  while (t < 90 && !V.quieto) {
    if (V.fase !== 'vuelo' && V.fase !== 'fin' && (V.marcha < 0 || (V.marcha < 4 && V.tMarcha > (V.marcha ? 11 : 6)))) V.sube(); const h0 = V.h; V.actualiza(dt); t += dt;
    const vx = ONDAS.reduce((s, o, i) => s + o.x * amplitud(o, V.v) * 2 * Math.PI / o.l * V.v * Math.cos(2 * Math.PI * V.s / o.l + i * 1.7), 0), vy = ONDAS.reduce((s, o, i) => s + o.y * amplitud(o, V.v) * 2 * Math.PI / o.l * V.v * Math.cos(2 * Math.PI * V.s / o.l + i * 1.7 + 2), 0) + (V.h - h0) / dt;
    if (vx0 !== null) { lat = Math.max(lat, Math.abs(vx - vx0) / dt); ver = Math.max(ver, Math.abs(vy - vy0) / dt); } vx0 = vx; vy0 = vy; aMax = Math.max(aMax, V.a); aMin = Math.min(aMin, V.a); suelo = Math.min(suelo, V.forma.w); techo = Math.min(techo, V.forma.t);
  }
  let junta = 9; for (let i = 1; i < pin.length; i++) junta = Math.min(junta, pin[i] - pin[i - 1]);
  console.log(`\n${modo} a ${hz} Hz: ${t.toFixed(0)} s, ${(V.s / 1000).toFixed(1)} km, máxima ${(V.maxima * 3.6).toFixed(0)} km/h, ${pin.length} pinzas · ${hechos.map((x) => x.join(' ')).join(', ')}`);
  pide(aMax <= 56, `empuje ${aMax.toFixed(1)} m/s²`); pide(aMin >= -48, `frenada ${aMin.toFixed(1)} m/s²`); pide(lat < 14, `de lado ${lat.toFixed(1)} m/s²`); pide(ver < 18, `arriba y abajo ${ver.toFixed(1)} m/s²`); pide(junta > 0.35, `entre pinzas, ${junta.toFixed(2)} s`); pide(suelo > 0.8 && techo > 1.6, `medio ancho ${suelo.toFixed(2)} m y techo ${techo.toFixed(2)} m`); pide(V.quieto && Math.abs(V.s - V.sRopa) < 0.05, `se para en la ropa, a ${Math.abs(V.s - V.sRopa).toFixed(2)} m`);
}
process.exit(mal ? 1 : 0);
