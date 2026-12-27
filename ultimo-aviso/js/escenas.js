// Las diez escenas, juntas. Cada grupo se enciende sólo en el trozo de cinta desde el que se ve.
import * as THREE from 'three';
import { C, alarma } from './mundo.js';
import { Obra, solido, grupo } from './obra.js';
import { Panel } from './panel.js';
import { tira, goma, guardas } from './cinta.js';
import { PISTA, ESCENAS, SALTOS, MOSTRADOR, BOCA, SALA_NAVE, PUERTA_SOL, FIN_ASFALTO, FACHADA, SENALERO, punto, medio, avion, suave } from './pista.js';
import { terminal, Tiras } from './escenas/terminal.js';
import { tripas } from './escenas/tripas.js';
import { nave, Sueltas, hojas, lazo, otraVez } from './escenas/nave.js';
import { fuera, aeroplano, librea, calor, senalero, palas } from './escenas/campo.js';
import { SALA, embarque, Cabezas, boton } from './escenas/sala.js';

const S1 = SALTOS[0], FIN = punto(PISTA.largo), Y0 = punto(0).y, X9 = FIN.x; // X9: el eje de la pista de despegue

export class Escenas {
  constructor(maletas) {
    const g = (l, nombre, o, op) => o.malla(nombre, solido({ luz: l, ...op })); this.grupo = new THREE.Group(); this.lista = [];
    this.repite = false; this.segunda = false; const siempre = () => true, alSol = () => !this.repite, pon = (G, desde, hasta, si = siempre) => { this.grupo.add(G); this.lista.push({ G, desde, hasta, si }); return G; }; // desde, hasta: metros de tu cinta desde los que se ve
    const te = terminal(); this.panel = new Panel(3.4, 1.06); this.panel.malla.position.set(-2.3, Y0 + MOSTRADOR.y + 3.45, -3.33); this.tiras = new Tiras(); pon(grupo('facturación', g('terminal', 'terminal', guardas(te.o, -1.4, BOCA + 0.02, { izquierda: 2.2, color: 0xcfc6b8 })), te.L.malla('carteles de la terminal', 'terminal'), tira(-1.4, BOCA + 0.02, medio, goma('terminal'), 'goma, terminal'), this.panel.malla, this.tiras.malla), -9, 100);
    this.tripas = tripas(); pon(this.tripas.G, -9, S1.s0); pon(nave(), 60, PUERTA_SOL + 90); pon(lazo(), S1.s0 - 60, PUERTA_SOL, () => this.repite); pon(otraVez(), 100, S1.s1, () => this.segunda);
    const azul = { base: [0.085, 0.105, 0.165], marca: [0.20, 0.27, 0.42], borde: [0.55, 0.38, 0.10] }; pon(grupo('gomas', tira(SALA_NAVE, S1.s0, medio, goma('tripas', azul), 'goma 1'), tira(S1.s1 - 2, PUERTA_SOL, medio, goma('tripas', { ...azul, sol: PUERTA_SOL }), 'goma 2')), 60, PUERTA_SOL + 90);
    this.sueltas = new Sueltas(maletas); this.grupo.add(this.sueltas.grupo); this.hojas = hojas(); pon(grupo('trampilla', ...this.hojas.map((h) => h.g)), S1.s0, PUERTA_SOL + 400); pon(fuera(), ESCENAS.trampilla.s0 - 60, 1e9, alSol);
    const mf = solido({ luz: 'fuera' }), q = punto(SENALERO), s = senalero().malla('señalero', mf); this.avion = aeroplano().malla('tu avión', mf); this.avion.add(librea('NUBARRÓN', '#12808a'), calor()); this.palas = palas(); s.position.set(X9 + 6.4, 0, q.z); s.rotation.y = Math.PI; this.palas.position.set(X9 + 6.4, 1.28, q.z); this.palas.rotation.y = Math.PI; pon(grupo('avión', this.avion, s, this.palas), ESCENAS.trampilla.s0 - 60, 1e9, alSol);
    const e = embarque(); this.panel2 = new Panel(4, 1.25); this.panel2.malla.position.set(X9, SALA.y + 3.15, FIN.z - 6.53); this.boton = boton(); this.cabezas = new Cabezas(e.caras);
    this.otro = aeroplano({ cola: C.violeta, panza: C.violeta, claro: 0xb9a4e0 }).malla('el otro avión', mf); this.otro.rotation.y = -Math.PI / 2; const tuya = new Obra().blanda(0.46, 0.25, 0.64, 0.05, { color: C.coral, emite: 0.15 }, 2).caja(0.05, 0.27, 0.66, { en: [0.1, 0, 0], color: C.blanco }).caja(0.05, 0.27, 0.66, { en: [-0.1, 0, 0], color: C.blanco }).malla('tu maleta, sola', mf); tuya.scale.setScalar(7); tuya.position.set(0, 7.3, -6); this.otro.add(tuya, librea('ALPARGATA', '#6a4fa3', true));
    pon(grupo('puerta', g('sala', 'sala de embarque', e.o), e.L.malla('carteles de la sala', 'sala'), g('fuera', 'fachada', e.f), e.LF.malla('rótulo de la fachada', 'fuera'), tira(FIN_ASFALTO, FACHADA, medio, goma('fuera'), 'goma, cinta de carga'), tira(FACHADA, PISTA.largo + 0.5, medio, goma('sala'), 'goma, sala'), this.panel2.malla, this.cabezas.malla, this.boton, this.otro), ESCENAS.pista.s0 + 200, 1e9); this.reinicia();
  }
  /** repite: esta vuelta acaba en el túnel. segunda: la del cartel, los ríos al revés y la luz de alarma. */
  vuelta(repite, segunda) { this.repite = repite; this.segunda = segunda; alarma(segunda); this.tripas.pilotos.visible = !segunda; }
  reinicia() { this.vuelta(false, false); this.panel.pon('EMBARCANDO'); this.panel2.pon('EMBARCANDO'); this.abre = 0; for (const q of this.tiras.t) q.a = q.v = 0; this.actualiza(0.001, 0, null); }
  aviso() { this.panel.pon('ÚLTIMO AVISO', true, false); }
  retraso() { this.panel2.pon('RETRASADO · 21:40', true, false); }
  maleta() { this.panel2.pon('SU MALETA YA SALE', true, false); }
  /** Enciende lo que se ve desde el metro s. */
  mira(s) { for (const e of this.lista) e.G.visible = s >= e.desde && s < e.hasta && e.si(); }
  get sitioBoton() { return this.boton.position; }

  actualiza(dt, t, V) {
    const s = V?.s ?? 0; this.mira(s); if (V) this.sueltas.actualiza(V); if (s < 40) for (let h = dt; h > 1e-6; h -= 1 / 120) this.tiras.pon(Math.min(h, 1 / 120), s, V?.x ?? 0); if (V && s < 90) this.tripas.mira(s, V.p); this.panel.actualiza(dt); this.panel2.actualiza(dt);
    this.abre = suave(PUERTA_SOL - 45, PUERTA_SOL - 14, s); for (const h of this.hojas) h.g.rotation.y = h.l * 1.75 * this.abre;
    this.avion.position.set(X9 - 13, 0, punto(avion(s)).z); if (s > ESCENAS.pista.s0) this.palas.userData.mueve(t); // menos de una vez por segundo
    const k = V?.fase === 'sala' ? V.sala : -1; this.cabezas.mira(k); this.otro.visible = k > 0; if (k > 0) this.otro.position.set(X9 - 45 + 4.5 * k, 0, SALA.z1 - 36); this.boton.scale.y = V?.listo ? 1 : 0.6;
  }
}
