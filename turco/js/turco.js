// El autómata: el armario con sus puertas y su cajón, el Turco sentado detrás y, dentro, la persona con su vela,
// los 64 discos, el tablero de clavijas, el pantógrafo y el asiento corredero. Todo cuelga de `grupo`, que gira entero
// cuando se le da la vuelta. Medidas en casillas (2¼ pulgadas); y = 0 es la tapa.
import * as T from '../lib/three.min.js';
import { LARGO, FONDO, X0, X1, Z0, Z1, Y0, TAPA, PUERTA, CAJON, RUEDAS } from './armario.js';
import { xz } from './partida.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), ARRIBA = V(0, 1, 0), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, k) => a + (b - a) * k;
const s = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mezV = (a, b, k) => V(mez(a.x, b.x, k), mez(a.y, b.y, k), mez(a.z, b.z, k));

/** Un cilindro de largo 1 que va de y = 0 a y = 1, para estirarlo entre dos puntos. */
const HUESO = new T.CylinderGeometry(1, 1, 1, 14, 1); HUESO.translate(0, 0.5, 0);
const q = new T.Quaternion(), d = V();
export function entre(m, a, b, r0 = m.userData.r ?? 0.3) { d.subVectors(b, a); const l = d.length() || 1e-4; m.position.copy(a); q.setFromUnitVectors(ARRIBA, d.divideScalar(l)); m.quaternion.copy(q); m.scale.set(r0, l, r0); }
/** Codo de un brazo de dos tramos a y b que va del hombro S a la mano M, doblado hacia `polo`. Devuelve [codo, mano alcanzada]. */
export function codo(S, M, a, b, polo) {
  const dd = V().subVectors(M, S); let L = dd.length(); L = lim(L, Math.abs(a - b) + 1e-3, a + b - 1e-3); const dir = dd.normalize();
  const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), p = polo.clone().sub(dir.clone().multiplyScalar(polo.dot(dir))).normalize();
  return [S.clone().add(dir.clone().multiplyScalar(x)).add(p.multiplyScalar(h)), S.clone().add(dir.multiplyScalar(L))];
}
/** Rueda dentada de n dientes. */
function rueda(R, n, grueso = 0.18, agujero = 0.18) {
  const f = new T.Shape(), d = R * 0.12; for (let k = 0; k < n * 4; k++) { const a = k / (n * 4) * Math.PI * 2, r = k % 4 < 2 ? R : R - d; f[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const h = new T.Path(); h.absarc(0, 0, R * agujero, 0, Math.PI * 2, true); f.holes.push(h);
  if (R > 0.9) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, c = new T.Path(), r = R * 0.55; c.absarc(Math.cos(a) * r, Math.sin(a) * r, R * 0.17, 0, Math.PI * 2, true); f.holes.push(c); }
  const g = new T.ExtrudeGeometry(f, { depth: grueso, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -grueso / 2); return g;
}

export function crearTurco(tex, calidad) {
  const grupo = new T.Group(), pon = (g, m, p, padre = grupo, sombra = true) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); o.castShadow = sombra; o.receiveShadow = true; padre.add(o); return o; };
  const caja = (w, h, dz, m, p, padre, sombra) => pon(new T.BoxGeometry(w, h, dz), m, p, padre, sombra);
  const tocable = (o, parte) => { o.traverse((x) => { x.userData.parte = parte; }); return o; };

  // ---------- materiales ----------
  const madera = new T.MeshStandardMaterial({ map: tex.mesa, color: 0xe0b98a, roughness: 0.48, envMapIntensity: 0.7 });
  const maderaC = new T.MeshStandardMaterial({ map: tex.mesa, color: 0xc89a68, roughness: 0.5, envMapIntensity: 0.6 });
  const laton = new T.MeshStandardMaterial({ color: 0xc99a48, metalness: 1, roughness: 0.32 });
  const hierro = new T.MeshStandardMaterial({ color: 0x3a3532, metalness: 0.85, roughness: 0.45 });
  const pano = new T.MeshStandardMaterial({ color: 0x14100f, roughness: 1 });
  const tunica = new T.MeshStandardMaterial({ color: 0x5c1424, roughness: 0.7 }), armino = new T.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.95 });
  const verde = new T.MeshStandardMaterial({ color: 0x23402c, roughness: 0.85, side: T.DoubleSide }), turbante = new T.MeshStandardMaterial({ color: 0xf1ead8, roughness: 0.8 }), rojo = new T.MeshStandardMaterial({ color: 0x9c1c18, roughness: 0.6 });
  const cara = new T.MeshStandardMaterial({ map: tex.mesa, color: 0xd9a37a, roughness: 0.45 }), negro = new T.MeshStandardMaterial({ color: 0x14100e, roughness: 0.4 });
  const guante = new T.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.7 });
  const piel = new T.MeshStandardMaterial({ color: 0xc58d6c, roughness: 0.62 }), camisa = new T.MeshStandardMaterial({ color: 0xd8cfbd, roughness: 0.9 }), chaleco = new T.MeshStandardMaterial({ color: 0x3b2b22, roughness: 0.85 }), calzon = new T.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9 });
  const cera = new T.MeshStandardMaterial({ color: 0xf0e6cc, roughness: 0.55, emissive: 0x000000 }), llama = new T.MeshBasicMaterial({ color: 0xffd089, transparent: true, blending: T.AdditiveBlending, depthWrite: false });
  // La caja se vuelve transparente para ver por dentro
  const vidrio = [madera, maderaC]; const caparazon = [];

  // ---------- el armario ----------
  const cuerpo = new T.Group(); grupo.add(cuerpo);
  const H = -TAPA - (Y0 + CAJON), Yp = (Y0 + CAJON - TAPA) / 2;   // alto y centro de las puertas
  // Tapa con moldura y el tablero encastrado
  caja(LARGO + 0.6, TAPA, FONDO + 0.6, madera, [0, -TAPA / 2, (Z0 + Z1) / 2], cuerpo);
  for (const [w, dz, x, z] of [[LARGO + 0.9, 0.3, 0, Z1 + 0.3], [LARGO + 0.9, 0.3, 0, Z0 - 0.3], [0.3, FONDO + 0.9, X0 - 0.3, (Z0 + Z1) / 2], [0.3, FONDO + 0.9, X1 + 0.3, (Z0 + Z1) / 2]]) caja(w, 0.22, dz, laton, [x, -0.2, z], cuerpo);
  // Suelo, costados, fondo y tabique entre el 1 y el compartimento grande
  caja(LARGO, 0.3, FONDO, madera, [0, Y0 + 0.15, (Z0 + Z1) / 2], cuerpo);
  const costado1 = caja(0.3, ALTO_TOTAL(), FONDO, madera, [X0 + 0.15, (Y0 - TAPA) / 2, (Z0 + Z1) / 2], cuerpo), costado2 = caja(0.3, ALTO_TOTAL(), FONDO, madera, [X1 - 0.15, (Y0 - TAPA) / 2, (Z0 + Z1) / 2], cuerpo); caparazon.push(costado1, costado2);
  function ALTO_TOTAL() { return -Y0 - TAPA; }
  caja(0.2, H, FONDO - 0.6, maderaC, [X0 + PUERTA, Yp, (Z0 + Z1) / 2], cuerpo);
  caja(LARGO - 0.6, 0.2, FONDO - 0.6, maderaC, [0, Y0 + CAJON, (Z0 + Z1) / 2], cuerpo);   // el suelo de los compartimentos, encima del cajón
  // Forro de paño oscuro del compartimento grande
  for (const [w, h, dz, p] of [[LARGO - PUERTA - 0.7, H - 0.2, 0.05, [X0 + PUERTA + (LARGO - PUERTA) / 2, Yp, Z0 + 0.45]], [0.05, H - 0.2, FONDO - 1, [X1 - 0.35, Yp, (Z0 + Z1) / 2]], [LARGO - PUERTA - 0.7, 0.05, FONDO - 1, [X0 + PUERTA + (LARGO - PUERTA) / 2, -TAPA - 0.1, (Z0 + Z1) / 2]]]) caparazon.push(caja(w, h, dz, pano, p, cuerpo, false));
  // Los dos cuadrantes de acero arriba al fondo y el bloque del suelo (Poe)
  for (const x of [X0 + PUERTA + 1.6, X1 - 1.6]) { const g = new T.CylinderGeometry(1.6, 1.6, 0.25, 16, 1, false, 0, Math.PI / 2); const o = pon(g, hierro, [x, -TAPA - 0.2, Z0 + 0.6], cuerpo); o.rotation.set(Math.PI / 2, 0, x < 0 ? Math.PI : -Math.PI / 2); }
  caja(2.4, 1.6, 2.4, pano, [X0 + PUERTA + 1.7, Y0 + CAJON + 0.9, Z0 + 1.7], cuerpo);
  // Ruedas de latón
  for (const x of [X0 + 1.2, X1 - 1.2]) for (const z of [Z0 + 1.2, Z1 - 1.2]) { pon(new T.CylinderGeometry(0.55, 0.45, RUEDAS * 0.55, 16), laton, [x, Y0 - RUEDAS * 0.27, z], cuerpo); const r = pon(new T.CylinderGeometry(RUEDAS * 0.42, RUEDAS * 0.42, 0.5, 20), laton, [x, Y0 - RUEDAS + RUEDAS * 0.42, z], cuerpo); r.rotation.z = Math.PI / 2; }

  // Puertas: grupo con bisagra en el canto; panel con moldura, cerradura y su número
  const puerta = (w, h, bisagra, z, signo, frente = true) => {
    const g = new T.Group(); g.position.set(bisagra, Yp, z); cuerpo.add(g); const cx = signo * w / 2, dz = frente ? 0.14 : -0.14;
    const tabla = caja(w - 0.08, h - 0.08, 0.26, madera, [cx, 0, 0], g); caparazon.push(tabla);
    for (const [a, b, x, y] of [[w - 1.2, 0.18, cx, h / 2 - 0.75], [w - 1.2, 0.18, cx, -h / 2 + 0.75], [0.18, h - 1.32, cx - (w / 2 - 0.69), 0], [0.18, h - 1.32, cx + (w / 2 - 0.69), 0]]) caparazon.push(caja(a, b, 0.12, maderaC, [x, y, dz], g, false));
    caja(0.32, 0.5, 0.1, laton, [signo * (w - 0.55), 0, dz * 1.4], g, false); return g;
  };
  const d1 = puerta(PUERTA, H, X0, Z1, 1), d2 = puerta(PUERTA, H, X0 + PUERTA, Z1, 1), d3 = puerta(PUERTA, H, X1, Z1, -1);
  const b1 = puerta(PUERTA, H, X0, Z0, 1, false), b2 = puerta(LARGO - PUERTA, H, X1, Z0, -1, false);
  // El cajón: frente con dos tiradores (solo hay uno de verdad) y una caja más corta que el armario
  const cajon = new T.Group(); cuerpo.add(cajon); const FC = FONDO * 0.56;
  caparazon.push(caja(LARGO - 0.1, CAJON - 0.1, 0.3, madera, [0, Y0 + CAJON / 2, Z1], cajon));
  for (const x of [-LARGO / 4, LARGO / 4]) { caja(0.9, 0.22, 0.2, laton, [x, Y0 + CAJON / 2, Z1 + 0.25], cajon, false); caja(0.2, 0.36, 0.1, negro, [x, Y0 + CAJON / 2 + 0.55, Z1 + 0.18], cajon, false); }
  caja(LARGO - 0.8, 0.2, FC, maderaC, [0, Y0 + 0.4, Z1 - FC / 2], cajon); caja(LARGO - 0.8, CAJON - 0.6, 0.2, maderaC, [0, Y0 + CAJON / 2, Z1 - FC], cajon);
  for (const x of [X0 + 0.5, X1 - 0.5]) caja(0.2, CAJON - 0.6, FC, maderaC, [x, Y0 + CAJON / 2, Z1 - FC / 2], cajon);
  // Dentro, el cojín del Turco y el marco de sus piezas
  { const c = pon(new T.SphereGeometry(1.5, 20, 12), rojo, [X0 + 4, Y0 + 1.1, Z1 - 3], cajon); c.scale.set(1.6, 0.4, 1); caja(5, 0.35, 3.6, maderaC, [3, Y0 + 0.7, Z1 - 3.2], cajon); }

  // La llave de la cuerda, en el costado izquierdo (Poe)
  const llave = tocable(new T.Group(), 'llave'); llave.position.set(X0 - 0.15, Y0 + CAJON + 3.2, (Z0 + Z1) / 2 + 1); cuerpo.add(llave);
  { const e = pon(new T.CylinderGeometry(0.16, 0.16, 1.1, 10), laton, [-0.5, 0, 0], llave); e.rotation.z = Math.PI / 2; const a = pon(new T.TorusGeometry(0.55, 0.13, 8, 20), laton, [-1.05, 0, 0], llave); a.rotation.y = Math.PI / 2; a.scale.set(1, 1.4, 1); caja(0.25, 0.5, 0.5, laton, [0, 0, 0], llave, false); }

  // ---------- la maquinaria del 1: solo una franja delante ----------
  const falsa = tocable(new T.Group(), 'falsa'); cuerpo.add(falsa); const ruedas = [];
  { const cx = X0 + PUERTA / 2, zf = Z1 - 1.0;
    const R = [[1.9, 28, -1.3, 1.6, 0], [1.2, 18, 1.4, 2.4, 0.5], [0.8, 12, 1.9, -0.6, 0], [1.6, 24, -1.6, -1.9, 0.5], [0.9, 14, 0.4, -0.1, 1], [1.3, 20, 0.6, -2.6, 1.5], [0.7, 10, -2.3, 3.3, 1], [1.1, 16, 2.0, 4.0, 1.6], [0.6, 9, -0.4, 4.2, 0.2]];
    R.forEach(([r, n, x, y, z], k) => { const m = pon(rueda(r, n), laton, [cx + x, Yp + y * 0.8, zf - z], falsa); m.userData.giro = (k % 2 ? -1 : 1) * 40 / n; ruedas.push(m); pon(new T.CylinderGeometry(0.12, 0.12, 2.2, 8), hierro, [cx + x, Yp + y * 0.8, zf - z - 0.4], falsa).rotation.x = Math.PI / 2; });
    for (let k = 0; k < 7; k++) { const a = V(cx - 2.8 + k * 0.9, Yp - H / 2 + 0.6, zf - 0.5 - (k % 3) * 0.6), b = V(cx - 2.1 + k * 0.7, Yp + H / 2 - 0.6, zf - 1.2 + (k % 2) * 0.8); const m = pon(HUESO, k % 2 ? hierro : laton, null, falsa); entre(m, a, b, 0.09); }
    for (const y of [-3, 0.5, 3.6]) { const m = pon(new T.CylinderGeometry(0.4, 0.4, PUERTA - 0.8, 12), hierro, [cx, Yp + y, zf - 1.9], falsa); m.rotation.z = Math.PI / 2; }
  }
  // Una segunda franja al fondo del 1 y otra en el compartimento grande, junto a la puerta de atrás
  for (const [x, z, k] of [[X0 + PUERTA / 2, Z0 + 0.9, 0], [X1 - 1.4, Z0 + 1.4, 1]]) for (let j = 0; j < 4; j++) { const m = pon(rueda(0.7 + j * 0.25, 12 + j * 3), laton, [x - 1.5 + j * 1.1, Yp + 2.5 - j * 1.6, z + (j % 2) * 0.4], cuerpo); m.userData.giro = (j % 2 ? 1 : -1) * 0.8; ruedas.push(m); if (k) m.scale.setScalar(0.7); }

  // ---------- lo que ve y lo que mueve la persona ----------
  // 64 discos de hierro colgados bajo las casillas: suben cuando hay una pieza encima (imán) y caen cuando la levantan
  const discos = tocable(new T.InstancedMesh(new T.CylinderGeometry(0.3, 0.3, 0.06, 16), hierro, 64), 'discos'), hilos = tocable(new T.InstancedMesh(HUESO, laton, 64), 'discos'); discos.castShadow = hilos.castShadow = false; cuerpo.add(discos, hilos);
  // El tablero de clavijas, el puntero, el pantógrafo y la palanca de la mano
  const PEG = V(1.4, -7.3, -0.4), ESC = 0.36, clavijas = tocable(new T.Group(), 'clavijas'); clavijas.position.copy(PEG); cuerpo.add(clavijas);
  { caja(8 * ESC + 0.4, 0.18, 8 * ESC + 0.4, maderaC, [0, -0.1, 0], clavijas); for (let k = 0; k < 64; k++) { const [x, z] = xz(k); caja(ESC * 0.92, 0.04, ESC * 0.92, (k + (k >> 3)) % 2 ? negro : chaleco, [x * ESC, 0.02, z * ESC], clavijas, false); } pon(new T.CylinderGeometry(0.08, 0.12, 5.2, 8), maderaC, [0, -2.7, 0], clavijas); }
  const puntero = tocable(pon(new T.CylinderGeometry(0.07, 0.04, 1.1, 8), laton, null, cuerpo), 'pantografo');
  const panto = [0, 1, 2].map(() => { const m = tocable(pon(HUESO, laton, null, cuerpo), 'pantografo'); m.userData.r = 0.09; return m; }), PIVOTE = V(2.6, -0.9, Z0 + 0.5);
  const palanca = tocable(pon(HUESO, hierro, null, cuerpo), 'palanca'); palanca.userData.r = 0.08;
  // El asiento corredero sobre dos carriles
  const asiento = tocable(new T.Group(), 'asiento'); cuerpo.add(asiento);
  for (const z of [-3.6, -1.6]) { const m = tocable(pon(new T.CylinderGeometry(0.1, 0.1, LARGO - 1.2, 8), laton, [0, Y0 + CAJON + 0.25, z], cuerpo), 'asiento'); m.rotation.z = Math.PI / 2; }
  caja(3.2, 0.5, 3, maderaC, [0, Y0 + CAJON + 0.65, -2.6], asiento);

  // ---------- la persona ----------
  const persona = tocable(new T.Group(), 'persona'); cuerpo.add(persona); const hp = (r, m) => { const o = pon(HUESO, m, null, persona); o.userData.r = r; return o; };
  const P = { tronco: hp(1.55, chaleco), cuello: hp(0.55, piel), cabeza: pon(new T.SphereGeometry(1.25, 24, 16), piel, null, persona), pelo: pon(new T.SphereGeometry(1.3, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), negro, null, persona),
    hombro: [hp(0.55, camisa), hp(0.48, camisa), hp(0.55, camisa), hp(0.48, camisa)], pierna: [hp(0.8, calzon), hp(0.62, calzon), hp(0.8, calzon), hp(0.62, calzon)], manos: [pon(new T.SphereGeometry(0.45, 12, 8), piel, null, persona), pon(new T.SphereGeometry(0.45, 12, 8), piel, null, persona)] };
  // Cara: ojos y nariz, para que se le reconozca cuando se le ve
  for (const x of [-1, 1]) pon(new T.SphereGeometry(0.13, 10, 8), negro, [x * 0.42, 0.18, 1.12], P.cabeza, false); pon(new T.SphereGeometry(0.24, 10, 8), piel, [0, -0.12, 1.22], P.cabeza, false).scale.set(0.8, 1.1, 1); P.pelo.rotation.order = 'YXZ';
  // Su vela, en un platillo con tubo para el humo
  const suVela = tocable(new T.Group(), 'vela'); cuerpo.add(suVela);
  { pon(new T.CylinderGeometry(0.5, 0.55, 0.12, 16), laton, [0, 0, 0], suVela); pon(new T.CylinderGeometry(0.18, 0.18, 1.1, 12), cera, [0, 0.6, 0], suVela); const t = pon(HUESO, hierro, null, suVela); entre(t, V(0, 2.1, 0), V(0.3, 6.5, -1.2), 0.22); }
  const suLlama = pon(new T.SphereGeometry(0.16, 10, 8), llama, null, suVela, false); suLlama.scale.set(1, 2.4, 1); suLlama.position.set(0, 1.4, 0);
  const luzDentro = new T.PointLight(0xffa64d, 0, 30, 1.6); cuerpo.add(luzDentro);

  // ---------- el Turco ----------
  const turco = new T.Group(); turco.position.set(0.6, 0, Z0 - 3.4); grupo.add(turco);
  // Silla y cojín detrás del armario
  caja(7.5, 0.6, 5, madera, [0, -4.2, 0.6], turco); caja(7.5, 9, 0.6, madera, [0, -0.3, -2.2], turco); for (const x of [-3.4, 3.4]) caja(0.6, 10, 0.6, madera, [x, -8.8, -2.2], turco);
  const pecho = new T.Group(); pecho.position.set(0, -3.6, 0.4); turco.add(pecho);
  { const perfil = [[0, 0], [3.8, 0], [4.1, 0.6], [3.5, 2.2], [3.0, 4.2], [2.9, 7.0], [3.3, 10.2], [3.1, 11.7], [1.6, 12.6], [0.7, 12.8], [0, 12.8]].map(([r, y]) => new T.Vector2(r, y));
    const t = pon(new T.LatheGeometry(perfil, 32), tunica, null, pecho); t.scale.set(1, 1, 0.7);
    const borde = pon(new T.TorusGeometry(2.55, 0.32, 8, 28), armino, [0, 12.2, 0], pecho); borde.rotation.x = Math.PI / 2; borde.scale.set(1, 0.8, 1);
    const faja = pon(new T.TorusGeometry(3.05, 0.42, 8, 32), new T.MeshStandardMaterial({ color: 0xc9a04d, metalness: 0.6, roughness: 0.4 }), [0, 5.2, 0], pecho); faja.rotation.x = Math.PI / 2; faja.scale.set(1, 0.72, 1);
  }
  const capa = new T.Group(); capa.position.set(0, 12.4, -0.6); pecho.add(capa);
  { const g = new T.PlaneGeometry(6.2, 9.4, 8, 8); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k); p.setZ(k, -1.9 + Math.cos(x / 3.1 * 1.3) * 1.1 + Math.sin(y * 1.7 + x) * 0.12); } g.computeVertexNormals(); g.translate(0, -4.6, 0); pon(g, verde, [0, 0, 0], capa); }
  // Portezuelas del tronco: en la espalda y en el muslo, con maquinaria detrás
  const tronco = new T.Group(); tronco.position.set(-1, 3.2, -2.05); pecho.add(tronco);
  const portezuela = caja(2.4, 2.4, 0.16, maderaC, [1.2, 0, 0], tronco); caja(2.2, 2.2, 0.1, negro, [1.4, 0.1, -0.5 + 0.1], pecho, false).position.set(0, 3.2, -1.95);
  for (let k = 0; k < 3; k++) { const m = pon(rueda(0.4 + k * 0.15, 10), laton, [-0.5 + k * 0.6, 3 + (k - 1) * 0.5, -1.7], pecho); m.userData.giro = 1.2 - k; ruedas.push(m); }
  // Cabeza: cara de madera pintada, bigote, turbante con pluma
  const cabeza = new T.Group(); cabeza.position.set(0, 12.3, 0.3); pecho.add(cabeza);
  { pon(new T.CylinderGeometry(0.9, 1.1, 1.6, 16), cara, [0, 0.4, 0], cabeza); const c = pon(new T.SphereGeometry(1.75, 28, 20), cara, [0, 2.3, 0.15], cabeza); c.scale.set(0.92, 1.08, 0.95);
    for (const x of [-1, 1]) { pon(new T.SphereGeometry(0.2, 12, 8), negro, [x * 0.62, 2.55, 1.6], cabeza); const b = pon(HUESO, negro, null, cabeza); entre(b, V(x * 0.08, 1.75, 1.72), V(x * 1.25, 1.25, 1.35), 0.14); const ce = pon(HUESO, negro, null, cabeza); entre(ce, V(x * 0.25, 3.05, 1.62), V(x * 0.95, 3.0, 1.45), 0.07); }
    pon(new T.SphereGeometry(0.28, 10, 8), cara, [0, 2.15, 1.8], cabeza).scale.set(0.8, 1.2, 1);
    const barba = pon(new T.SphereGeometry(0.75, 14, 10), negro, [0, 0.95, 1.05], cabeza); barba.scale.set(1, 1.3, 0.7);
    for (let k = 0; k < 4; k++) { const t = pon(new T.TorusGeometry(1.75 - k * 0.22, 0.5, 10, 28), turbante, [0, 3.6 + k * 0.42, 0.05], cabeza); t.rotation.x = Math.PI / 2 + (k % 2 ? 0.08 : -0.06); }
    pon(new T.SphereGeometry(1.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), rojo, [0, 4.6, 0.05], cabeza); const pl = pon(HUESO, armino, null, cabeza); entre(pl, V(0, 4.4, 1.3), V(0.3, 6.6, 1.9), 0.18); pon(new T.SphereGeometry(0.32, 10, 8), rojo, [0, 4.25, 1.75], cabeza); }
  // Brazos: hombros, tramos y manos enguantadas. La izquierda (x positivo) juega
  const brazo = (lado) => { const a = pon(HUESO, tunica, null, turco), b = pon(HUESO, tunica, null, turco), p = pon(new T.SphereGeometry(1.45, 18, 12), tunica, null, turco), m = new T.Group(); turco.add(m); a.userData.r = 1.15; b.userData.r = 0.92; pon(new T.SphereGeometry(0.75, 16, 12), guante, null, m).scale.set(1, 0.7, 1.25); const dedos = pon(new T.BoxGeometry(1.1, 0.35, 1.1), guante, [0, -0.25, 0.75], m); return { a, b, p, m, dedos, lado }; };
  const izq = brazo(1), der = brazo(-1); const HOMBRO = { 1: V(2.9, -3.6 + 11.6, 0.6), '-1': V(-2.9, -3.6 + 11.6, 0.6) }, BRAZO = 7.2, ANTEBRAZO = 8.2;

  // ---------- transparencia ----------
  // Con rayos X la madera y el paño de dentro se vuelven casi transparentes: cada pieza guarda su material y su clon claro
  const claros = new Map([madera, maderaC, pano].map((m) => { const c = m.clone(); c.transparent = true; c.depthWrite = false; return [m, c]; }));
  for (const o of caparazon) o.userData.propio = o.material;
  let rayosAntes = -1;
  const rayos = (k) => { if (Math.abs(k - rayosAntes) < 1e-3) return; rayosAntes = k; const claro = k > 0.001; for (const [m, c] of claros) c.opacity = mez(1, m === pano ? 0.04 : 0.1, k); for (const o of caparazon) { const m = o.userData.propio; o.material = claro ? claros.get(m) : m; o.castShadow = !claro && m !== pano; } };

  // ---------- poses de la persona ----------
  const POSE = {
    // Detrás de las ruedas del 1, encogido; piernas tumbadas en el compartimento grande o detrás del cajón
    uno: { cadera: V(-6.4, -9.6, -2.3), pecho: V(-6.6, -5.2, -3.1), cabeza: V(-6.2, -2.4, -2.2), rodilla: V(-1.6, -8.6, -2.2), pie: V(3.2, -9.9, -3.0), rodillaB: V(-3.1, -11.4, -3.6), pieB: V(2.8, -12.5, -3.9) },
    // Echado hacia el compartimento grande
    grande: { cadera: V(-3.6, -9.4, -2.4), pecho: V(0.4, -7.4, -2.6), cabeza: V(3.0, -6.3, -2.0) },
    // Jugando: sentado en el compartimento grande, la cabeza bajo el tablero, las clavijas sobre las rodillas
    juega: { cadera: V(1.4, -9.4, -2.6), pecho: V(1.3, -5.2, -3.0), cabeza: V(1.3, -2.45, -2.2), rodilla: V(2.0, -8.3, 1.4), pie: V(2.4, -10.0, 4.2) },
  };
  const tmp = {};
  function colocaPersona(e, mano) {
    const A = POSE.uno, piernas = e.piernas, j = e.juega, ech = e.echado * (1 - j);
    for (const k of ['cadera', 'pecho', 'cabeza']) tmp[k] = mezV(mezV(A[k], POSE.grande[k], ech), POSE.juega[k], j);
    const rod = mezV(mezV(A.rodilla, A.rodillaB, piernas), POSE.juega.rodilla, j), pie = mezV(mezV(A.pie, A.pieB, piernas), POSE.juega.pie, j);
    entre(P.tronco, tmp.cadera, tmp.pecho); const cu = mezV(tmp.pecho, tmp.cabeza, 0.45); entre(P.cuello, tmp.pecho, cu); P.cabeza.position.copy(tmp.cabeza); P.pelo.position.copy(tmp.cabeza).add(V(0, 0.15, -0.1)); P.pelo.rotation.x = -0.5 - j * 0.4; P.cabeza.rotation.y = P.pelo.rotation.y = (1 - j) * (1 - e.suya) * 1.3;
    for (const s of [0, 1]) { const off = V(0, 0, s ? 0.9 : -0.9); entre(P.pierna[s * 2], tmp.cadera.clone().add(off), rod.clone().add(off)); entre(P.pierna[s * 2 + 1], rod.clone().add(off), pie.clone().add(off)); }
    // Brazos: la derecha al puntero de las clavijas, la izquierda sujeta la vela
    const hombros = [tmp.pecho.clone().add(V(0.2, -0.4, 1.4)), tmp.pecho.clone().add(V(-0.2, -0.4, -1.4))], manos = [mano, mezV(tmp.pecho.clone().add(V(1.6, -2.6, -1.0)), tmp.pecho.clone().add(V(1.8, -2.2, 2.2)), j)];
    for (const s of [0, 1]) { const [c, m] = codo(hombros[s], manos[s], 3.4, 3.6, V(0, -1, s ? -0.4 : 0.4)); entre(P.hombro[s * 2], hombros[s], c); entre(P.hombro[s * 2 + 1], c, m); P.manos[s].position.copy(m); }
    return manos[1];
  }

  // ---------- cada fotograma ----------
  const tmpS = V(), tmpM = V(), polo = V();
  /** e: { armario, rayos, manoB {x,y,z,cierra}, golpe, saluda, mira (punto), giroRuedas, llave, discos (64 valores 0..1), vela: { encendida } } */
  function pon_(e) {
    const a = e.armario, abre = (g, k, signo) => { g.rotation.y = signo * k * 1.92; };
    abre(d1, a.d1, -1); abre(d2, a.d23, -1); abre(d3, a.d23, 1); abre(b1, a.b1, 1); abre(b2, a.b2, -1);
    cajon.position.z = a.cajon <= 1 ? a.cajon * FONDO * 0.46 : FONDO * 0.46 + (a.cajon - 1) * FONDO * 0.75; cajon.position.y = -s(1.6, 2, a.cajon) * (RUEDAS - 0.05);
    grupo.rotation.y = a.giro * Math.PI;
    capa.rotation.x = -a.tunica * 2.3; tronco.rotation.y = -a.tronco * 1.9;
    falsa.position.set(-a.falsa * 10, -s(0.5, 1, a.falsa) * 5.2 + Math.sin(a.falsa * Math.PI) * 1.2, a.falsa * 7); falsa.rotation.y = a.falsa * 0.15;
    rayos(e.rayos);
    for (const r of ruedas) r.rotation.z = e.giroRuedas * r.userData.giro;
    llave.rotation.x = e.llave * Math.PI * 12;
    // Discos: arriba pegados a la tapa si la pieza está posada; colgando si no
    const M = new T.Matrix4(), Q = new T.Quaternion(), S1 = V(1, 1, 1);
    for (let k = 0; k < 64; k++) { const [x, z] = xz(k), v = e.discos[k], y = -TAPA - 0.12 - (1 - v) * 0.85 - Math.sin((1 - v) * Math.PI) * 0.15; M.compose(V(x, y, z), Q, S1); discos.setMatrixAt(k, M); M.compose(V(x, y, z), Q, V(0.025, -TAPA - y, 0.025)); hilos.setMatrixAt(k, M); }
    discos.instanceMatrix.needsUpdate = hilos.instanceMatrix.needsUpdate = true;
    // Brazo del Turco (izquierdo) hacia su mano; el derecho descansa o golpea la caja
    const mb = e.manoB; tmpM.set(mb.x - turco.position.x, mb.y, mb.z - turco.position.z);
    const brazoA = (b, hombro, M, cierra) => { const [c, m] = codo(hombro, M, BRAZO, ANTEBRAZO, polo.set(b.lado * 1, -0.2, -0.9).normalize()); entre(b.a, hombro, c); entre(b.b, c, m); b.p.position.copy(hombro); b.m.position.copy(m); const dir = V().subVectors(m, c).normalize(); b.m.quaternion.setFromUnitVectors(V(0, 0, 1), V(dir.x, Math.min(dir.y, -0.2), dir.z).normalize()); b.dedos.position.set(0, -0.25 - cierra * 0.2, 0.75 - cierra * 0.45); b.dedos.scale.set(1 - cierra * 0.3, 1 + cierra * 0.6, 1 - cierra * 0.4); };
    const inclina = e.saluda * 0.32; pecho.rotation.x = inclina * 0.4; const hS = (lado) => HOMBRO[lado].clone().applyAxisAngle(V(1, 0, 0), pecho.rotation.x * 0.3);
    brazoA(izq, hS(1), tmpM, mb.cierra);
    tmpS.set(-5.3 - turco.position.x, 0.55 + e.golpe * 1.6, Z0 + 0.35 - turco.position.z); brazoA(der, hS(-1), tmpS, 0);
    // La cabeza mira a donde pasa algo, y saluda inclinándose
    const m = e.mira, dx = m.x - turco.position.x, dz = m.z - turco.position.z; cabeza.rotation.y = lim(Math.atan2(dx, dz), -0.9, 0.9) * 0.8; cabeza.rotation.x = lim(-Math.atan2(m.y - 11, Math.hypot(dx, dz)) * 0.6, -0.1, 0.55) + inclina;
    // Persona, puntero y pantógrafo
    const peg = V(PEG.x + (mb.x) * ESC, PEG.y + 0.55 + (mb.cierra > 0.5 ? -0.2 : 0), PEG.z + mb.z * ESC);
    puntero.position.copy(peg).add(V(0, 0.4, 0));
    const manoVela = colocaPersona(a, peg.clone().add(V(0, 0.8, 0.25)));
    const j1 = mezV(peg, PIVOTE, 0.5).add(V(-2.2, 0.6, 0.4)); entre(panto[0], peg.clone().add(V(0, 0.9, 0)), j1); entre(panto[1], j1, PIVOTE); entre(panto[2], PIVOTE, PIVOTE.clone().add(V(0.4, 0.9, -1.2)));
    entre(palanca, peg.clone().add(V(-1.2, 0, 0.5)), peg.clone().add(V(-1.6, 1.6 + mb.cierra * 0.5, 0.2)));
    asiento.position.x = (tmp.cadera.x);
    // La vela: en la mano izquierda al jugar; al final, junto a él en el 1
    const encendida = e.vela;
    suVela.position.copy(mezV(V(X0 + PUERTA * 0.72, Y0 + CAJON + 0.4, -0.6), manoVela.clone().add(V(0, -0.6, 0)), a.juega)); suVela.visible = encendida > 0.01 || e.rayos > 0;
    suLlama.visible = encendida > 0.01; suLlama.scale.set(1, 2.4 * (0.9 + 0.1 * Math.sin(e.reloj * 23)), 1);
    luzDentro.position.copy(suVela.position).add(V(0, 1.6, 0)); luzDentro.intensity = encendida * 60 * (0.92 + 0.08 * Math.sin(e.reloj * 17 + Math.sin(e.reloj * 5)));
  }
  /** Punto de la mano del Turco y del tablero de clavijas, para las pruebas. */
  return { grupo, cuerpo, turco, pon: pon_, partes: grupo, luzDentro, LADO: HOMBRO, BRAZO, ANTEBRAZO };
}
