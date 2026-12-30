// node totalidad/pruebas/viaje.mjs: el guion, sin gráficos. Falla con un código distinto de 0 si algo no cuadra.
import { Viaje, MODO, C1, C2, MAX, C3, C4, DURA, queda, luna, enSombra, hora, SOMBRA } from '../js/viaje.js';

let fallos = 0; const mal = (m) => { fallos++; console.log('  MAL:', m); }, ok = (c, m) => { if (!c) mal(m); };
const r = (x, n = 2) => Number(x).toFixed(n);

console.log('Contactos (s desde el 2.º):', { C1, C2, MAX, C3, C4, DURA });
ok(C1 === -3857 && MAX === 138 && C3 === 278 && C4 === 4536, 'contactos del IGN');
ok(hora(C2) === '10:45:11' && hora(C3) === '10:49:49' && hora(C1) === '09:40:54' && hora(C4) === '12:00:47', 'las horas vuelven a ser las del IGN');

// la Luna: toca el sol en C1 y C4, lo tapa justo en C2 y C3
const d = (E) => Math.hypot(...luna(E));
ok(Math.abs(queda(d(C1)) - 1) < 1e-3 && Math.abs(queda(d(C4)) - 1) < 1e-3, 'C1 y C4: el sol entero');
ok(queda(d(C2 - 1)) > 0 && queda(d(C2 + 1)) === 0 && queda(d(C3 - 1)) === 0 && queda(d(C3 + 1)) > 0, 'C2 y C3: se tapa y se destapa');
ok(luna(C2 - 600)[1] > 0 && luna(C3 + 600)[1] < 0, 'entra por arriba y sale por abajo');

// la sombra: dentro justo entre C2 y C3, a 1,29 km/s
ok(enSombra(C2 - 2, [0, 0]) > 1 && enSombra(C2 + 2, [0, 0]) < 1 && enSombra(C3 - 2, [0, 0]) < 1 && enSombra(C3 + 2, [0, 0]) > 1, 'la sombra llega en C2 y se va en C3');
console.log(`Sombra: ${SOMBRA.vel} km/s = ${Math.round(SOMBRA.vel * 3600)} km/h`);

for (const [k, m] of Object.entries(MODO)) {
  const v = new Viaje(); v.modo = k; v.reinicia(); const avisos = []; v.al = (q) => { if (q !== 'paso') avisos.push([q, r(v.s, 1)]); }; let pasos = 0, al = v.al; v.al = (q) => { if (q === 'paso') pasos++; else al(q); };
  let antes = -Infinity, s2 = null, s3 = null, minG = 99, rmax = 0; const filas = [];
  for (let s = 0; s <= m.fin + 2; s += 0.05) {
    v.s = s; v.mide(); if (v.E < antes - 1e-9) mal(`${k}: el reloj va atrás en s=${r(s)}`); antes = v.E; rmax = Math.max(rmax, v.ritmo);
    if (s2 === null && v.E >= C2) s2 = s; if (s3 === null && v.E >= C3) s3 = s; minG = Math.min(minG, v.grados);
    if (Math.abs(s % 10) < 0.025 || Math.abs((s % 10) - 10) < 0.025) filas.push(`  ${r(s, 0).padStart(4)} s  ${hora(v.E)}  ${v.fase.padEnd(7)} tapado ${r(v.tapado * 100, 1).padStart(5)} %  luz ${r(v.luz)}  ${r(v.grados, 1)}°  ritmo ×${r(v.ritmo, 1)}`);
  }
  console.log(`\n${m.nombre}: ${r(m.fin, 0)} s (${r(m.fin / 60, 1)} min). Totalidad para quien mira: ${r(s3 - s2, 1)} s (de verdad ${DURA} s)`); console.log(filas.join('\n'));
  console.log('  avisos:', avisos.map(([q, s]) => `${q}@${s}`).join(' '), `· toques de avance: ${pasos}`);
  // alrededor de los contactos, el reloj va a su paso: las perlas y el anillo no se aceleran
  for (const E of [C2 - 5, C2 + 3, C3 - 5, C3 + 2]) { v.ve(E); ok(v.ritmo < 1.4, `${k}: cerca del contacto (E=${E}) el ritmo es ×${r(v.ritmo)}`); }
  v.ve(-40); ok(v.ritmo < 1.6, `${k}: la sombra se acerca a su paso (×${r(v.ritmo)})`);
  v.ve(-2400); const g0 = v.grados; ok(g0 - minG > 3 && g0 - minG < 5, `${k}: la temperatura baja unos 4 grados (de ${r(g0, 1)} a ${r(minG, 1)})`);
  ok(avisos.findIndex((a) => a[0] === 'c2') > avisos.findIndex((a) => a[0] === 'sombra'), `${k}: la sombra se anuncia antes de C2`);
  ok(avisos.some((a) => a[0] === 'fin'), `${k}: acaba`); ok(pasos >= 4, `${k}: vibra al avanzar`);
  v.ve(C2 + 100); ok(v.total && v.noche === 1 && v.grillos === 1 && v.pajaros === 0 && v.chicharras === 0, `${k}: en la totalidad, de noche, grillos y nada de pájaros`);
  v.ve(-2000); ok(v.pajaros > 0.9 && v.grillos === 0 && v.luz > 0.85, `${k}: en la parcial, de día y con pájaros`);
}
ok(MODO.corta.fin > 180 && MODO.corta.fin < 260, 'la corta dura 3-4 minutos');

console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
