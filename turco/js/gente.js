// La gente del salón: el emperador sentado delante del Turco (como cuenta Constant), Mälzel con su vela y el público
// tras una cuerda. Figuras sencillas de torno; las caras no se ven de cerca.
import * as T from '../lib/three.min.js';
import { entre, codo } from './turco.js';
import { SUELO } from './partida.js';
import { X0, Z0, Z1, PUERTA } from './armario.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, k) => a + (b - a) * k;
const mezV = (a, b, k) => V(mez(a.x, b.x, k), mez(a.y, b.y, k), mez(a.z, b.z, k));
const HUESO = new T.CylinderGeometry(1, 1, 1, 12, 1); HUESO.translate(0, 0.5, 0);
const azar = (n) => { const s = Math.sin(n * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); };

export function crearGente(tex) {
  const grupo = new T.Group(), pon = (g, m, p, padre = grupo, sombra = true) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
  const hueso = (r, m, padre) => { const o = pon(HUESO, m, null, padre); o.userData.r = r; return o; };
  const M = (color, r = 0.8, mas = {}) => new T.MeshStandardMaterial({ color, roughness: r, ...mas });
  const gris = M(0x6d6b66), blanco = M(0xe9e4d8), negro = M(0x15120f, 0.55), piel = M(0xd9a585, 0.6), azul = M(0x1d2a44), oro = M(0xc9a04d, 0.35, { metalness: 1 }), madera = new T.MeshStandardMaterial({ map: tex.mesa, color: 0x8a4a2a, roughness: 0.45 }), terciopelo = M(0x6a1420, 0.9);

  // ---------- el emperador ----------
  const nap = new T.Group(); grupo.add(nap);
  // Silla de respaldo bajo, de cara al Turco
  const silla = new T.Group(); grupo.add(silla); const SILLA = V(0.5, SUELO, 16.6), APARTADA = V(9, SUELO, 22);
  pon(new T.BoxGeometry(8, 0.9, 7.6), terciopelo, [0, 7.6, -0.6], silla); pon(new T.BoxGeometry(8, 6.4, 0.8), madera, [0, 11.1, 3.1], silla);
  for (const x of [-3.6, 3.6]) for (const z of [-3.9, 2.9]) pon(new T.CylinderGeometry(0.35, 0.28, 7.6, 8), madera, [x, 3.8, z], silla);
  const N = { tronco: pon(new T.LatheGeometry([[0, 0], [2.9, 0], [3.2, 2], [3.0, 6], [3.3, 9.5], [2.6, 11.2], [1.2, 11.8], [0, 11.8]].map(([r, y]) => new T.Vector2(r, y)), 24), gris, null, nap),
    chaleco: pon(new T.BoxGeometry(2.6, 6, 0.6), blanco, null, nap), cabeza: pon(new T.SphereGeometry(1.95, 22, 16), piel, null, nap), pelo: pon(new T.SphereGeometry(2.02, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), negro, null, nap),
    sombrero: new T.Group(), muslos: [hueso(1.35, blanco, nap), hueso(1.35, blanco, nap)], piernas: [hueso(1.0, negro, nap), hueso(1.0, negro, nap)], brazos: [hueso(1.05, gris, nap), hueso(0.85, gris, nap), hueso(1.05, gris, nap), hueso(0.85, gris, nap)], manos: [pon(new T.SphereGeometry(0.62, 12, 8), piel, null, nap), pon(new T.SphereGeometry(0.62, 12, 8), piel, null, nap)] };
  nap.add(N.sombrero);
  { const g = new T.CylinderGeometry(2.1, 2.1, 0.45, 28, 1, false, -Math.PI / 2, Math.PI); const a = pon(g, negro, [0, 0, 0], N.sombrero); a.rotation.set(Math.PI / 2, 0, 0); a.scale.set(1.85, 1, 1.0); const b = pon(new T.SphereGeometry(1.9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), negro, [0, -0.2, 0], N.sombrero); b.scale.set(1.05, 0.75, 1.05); pon(new T.SphereGeometry(0.4, 10, 8), M(0x2244aa), [0, 1.4, 0.3], N.sombrero).scale.set(1, 1, 0.3); }
  // Sentado: caderas en el asiento; de pie, junto a la silla
  const SENTADO = { cadera: V(0.5, -6.3, 16.0), pecho: V(0.5, 4.2, 15.6), rodilla: V(0.5, -6.1, 8.8), pie: V(0.5, SUELO + 0.6, 8.4) };
  const DE_PIE = { cadera: V(7.5, 1.1, 19.5), pecho: V(7.5, 10.6, 19.7), rodilla: V(7.6, -6.6, 19.2), pie: V(7.7, SUELO + 0.6, 19.4) };
  const LEJOS = V(18, 0, 30);
  const posa = (k, levanta, manoW, reloj) => {
    nap.visible = k > 0.001; const anda = lim(k * 2), sp = mez(1, 0, levanta) * lim(k * 2 - 1), A = {}; for (const j of ['cadera', 'pecho', 'rodilla', 'pie']) A[j] = mezV(DE_PIE[j], SENTADO[j], sp).add(V(LEJOS.x * (1 - anda), 0, LEJOS.z * (1 - anda) * 0.4));
    silla.position.copy(mezV(APARTADA, SILLA, lim(k * 3 - 1) * (1 - levanta * 0.4)));
    // Se inclina hacia delante cuando la pieza queda lejos
    const lejos = manoW && !manoW.reposo ? lim((Math.hypot(manoW.z - A.pecho.z, manoW.y - A.pecho.y) - 10.5) / 4) : 0; A.pecho.add(V(0, -lejos * 1.6, -lejos * 4.2));
    const eje = V().subVectors(A.pecho, A.cadera).normalize();
    N.tronco.position.copy(A.cadera); N.tronco.quaternion.setFromUnitVectors(V(0, 1, 0), eje); N.tronco.scale.set(1, A.pecho.distanceTo(A.cadera) / 11.2, 0.8);
    N.chaleco.position.copy(mezV(A.cadera, A.pecho, 0.62)).add(V(0, 0, -2.4)); N.chaleco.quaternion.copy(N.tronco.quaternion);
    const cab = A.pecho.clone().add(eje.clone().multiplyScalar(3.1)).add(V(0, 0, -0.2)); N.cabeza.position.copy(cab); N.pelo.position.copy(cab).add(V(0, 0.1, 0.25)); N.pelo.rotation.x = 0.35;
    N.sombrero.position.copy(cab).add(V(0, 1.75, 0.15)); N.sombrero.rotation.set(-0.12 + lejos * 0.2, 0.05 * Math.sin(reloj * 0.3), 0.04);
    for (const s of [0, 1]) { const o = V(s ? 1.3 : -1.3, 0, 0); entre(N.muslos[s], A.cadera.clone().add(o), A.rodilla.clone().add(o)); entre(N.piernas[s], A.rodilla.clone().add(o), A.pie.clone().add(o)); }
    // Brazos: el derecho (x positivo, porque mira hacia z negativo) juega; el izquierdo descansa en el muslo
    const hombros = [A.pecho.clone().add(V(2.7, -0.6, 0)), A.pecho.clone().add(V(-2.7, -0.6, 0))];
    const manos = [manoW && !manoW.reposo && k > 0.99 ? V(manoW.x, manoW.y, manoW.z) : mezV(A.rodilla.clone().add(V(2.6, 1.6, 1.5)), hombros[0].clone().add(V(0.6, -8.2, 0.6)), 1 - sp), mezV(A.rodilla.clone().add(V(-2.4, 1.5, 1.2)), hombros[1].clone().add(V(-0.6, -8.2, 0.4)), 1 - sp)];
    for (const s of [0, 1]) { const [c, m] = codo(hombros[s], manos[s], 5.6, 7.6, V(s ? -1 : 1, -0.6, 0.6)); entre(N.brazos[s * 2], hombros[s], c); entre(N.brazos[s * 2 + 1], c, m); N.manos[s].position.copy(m); }
  };

  // ---------- Mälzel ----------
  const mal = new T.Group(); grupo.add(mal);
  { pon(new T.LatheGeometry([[0, 0], [1.6, 0], [1.9, 10], [2.6, 15], [3.0, 22], [2.4, 25.3], [1.0, 26], [0, 26]].map(([r, y]) => new T.Vector2(r, y)), 20), azul, null, mal).scale.set(1, 1, 0.75);
    for (const x of [-1, 1]) { const p = pon(HUESO, negro, null, mal); entre(p, V(x * 0.9, 0, 0), V(x * 0.9, 13, 0), 0.75); }
    pon(new T.SphereGeometry(1.85, 18, 14), piel, [0, 28.1, 0], mal); pon(new T.SphereGeometry(1.92, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M(0xb8b2a8), [0, 28.3, -0.2], mal);
    pon(new T.BoxGeometry(1.6, 2.6, 0.5), blanco, [0, 24.3, 1.9], mal); }
  const brazoMal = hueso(0.75, azul, mal), antebrazoMal = hueso(0.6, azul, mal), manoMal = pon(new T.SphereGeometry(0.55, 10, 8), piel, null, mal);

  // ---------- el público y la cuerda ----------
  const publico = new T.Group(); grupo.add(publico);
  const ropa = [M(0x2b1f2a), M(0x3c2a1e), M(0x1f2633), M(0x4a1e1e), M(0x2d3326), M(0x5a4a3a)];
  for (let k = 0; k < 22; k++) {
    const f = k % 2, j = k >> 1, a = (j < 6 ? -1.12 - j * 0.115 : 0.16 + (j - 6) * 0.13) + azar(k) * 0.04, r = 36 + f * 6.5 + azar(k + 9) * 2.5, x = Math.sin(a) * r, z = Math.cos(a) * r + 2, alto = 25 + azar(k * 3) * 4.5, dama = azar(k * 5) < 0.4;
    const g = new T.Group(); g.position.set(x, SUELO, z); g.rotation.y = Math.atan2(-x, -z) + (azar(k * 7) - 0.5) * 0.5; publico.add(g);
    pon(new T.LatheGeometry((dama ? [[0, 0], [4.6, 0], [3.4, 6], [2.0, 13], [1.6, alto - 7], [2.4, alto - 4.2], [1.2, alto - 2.9], [0, alto - 2.9]] : [[0, 0], [1.9, 0], [1.9, 12], [2.5, 15], [2.9, alto - 5], [2.3, alto - 3.1], [1.0, alto - 2.6], [0, alto - 2.6]]).map(([r, y]) => new T.Vector2(r, y)), 16), ropa[k % ropa.length], null, g);
    pon(new T.SphereGeometry(1.7, 14, 10), piel, [0, alto - 1.1, 0], g); if (!dama && azar(k * 11) < 0.5) { const h = pon(new T.CylinderGeometry(2.2, 2.2, 0.4, 16, 1, false, 0, Math.PI), negro, [0, alto + 0.6, 0], g); h.rotation.set(Math.PI / 2, 0, Math.PI / 2); h.scale.set(1.6, 1, 1.1); }
    else if (dama) { pon(new T.SphereGeometry(1.9, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M(0xe8ddc8), [0, alto - 0.6, -0.2], g); }
  }
  // Postes y cordón de terciopelo
  const postes = []; for (let k = 0; k < 8; k++) { const a = 0.45 - k * 0.27, x = Math.sin(a) * 31, z = Math.cos(a) * 31 + 2; postes.push(V(x, SUELO + 9.5, z)); pon(new T.CylinderGeometry(0.4, 0.55, 9.5, 12), oro, [x, SUELO + 4.75, z]); pon(new T.SphereGeometry(0.75, 12, 8), oro, [x, SUELO + 9.9, z]); pon(new T.CylinderGeometry(1.4, 1.6, 0.5, 16), oro, [x, SUELO + 0.25, z]); }
  for (let k = 0; k < postes.length - 1; k++) { const a = postes[k], b = postes[k + 1], pts = []; for (let j = 0; j <= 12; j++) { const t = j / 12; pts.push(mezV(a, b, t).add(V(0, -Math.sin(Math.PI * t) * 2.2, 0))); } pon(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.28, 8), terciopelo, null); }

  // ---------- cada fotograma ----------
  /** e: { sentado 0..1, levanta 0..1, manoW, malzel: { x, z, mira, mano (punto o null), ve 0..1 }, reloj, publico 0..1 } */
  function pon_(e) {
    posa(e.sentado, e.levanta, e.manoW, e.reloj);
    const m = e.malzel; mal.visible = m.ve > 0.01; mal.position.set(m.x, SUELO, m.z); mal.rotation.y = Math.atan2(m.mira.x - m.x, m.mira.z - m.z); mal.updateMatrixWorld(true);
    const H = V(1.9, 22.6, 0.3), mano = m.mano ? mal.worldToLocal(m.mano.clone()) : V(2.4, 13.8, 1.2), [c, mm] = codo(H, mano, 7.2, 8.4, V(1, -0.5, -0.4));
    entre(brazoMal, H, c); entre(antebrazoMal, c, mm); manoMal.position.copy(mm);
    publico.visible = e.publico > 0.01;
  }
  return { grupo, pon: pon_, cabezaNapoleon: N.cabeza };
}

/** Dónde anda Mälzel según el paso del espectáculo: delante de la puerta 1, detrás con la vela, o a un lado. */
export function dondeMalzel(a, p, c, enMuestra) {
  const atras = enMuestra && ((p > 1.0 && p < 2.05) || (p > 4.0 && p < 5.12)) && c < 0.01;
  const frente1 = V(X0 + PUERTA * 0.3, 0, Z1 + 5.5), frente2 = V(X0 + PUERTA * 1.9, 0, Z1 + 6.5), detras1 = V(X0 - 2.6, 0, Z0 - 5.5), detras2 = V(X0 + PUERTA * 2.2, 0, Z0 - 6.5), lado = V(X0 - 3.2, 0, Z0 - 1.2);
  let pos = lado; if (enMuestra) pos = atras ? (p < 3 ? detras1 : detras2) : p < 2.2 ? frente1 : p < 5.2 ? frente2 : V(X0 - 6, 0, Z1 + 7);
  return { x: pos.x, z: pos.z, mira: V(0, 0, (Z0 + Z1) / 2), mano: a.vela ? V(a.vela.x, a.vela.y, a.vela.z) : null, ve: 1 };
}
