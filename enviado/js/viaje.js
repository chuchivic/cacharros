// El viaje: cuándo pulsan enviar, por dónde se va, qué rama se elige y cuánto tarda en contestar quien lo lee. Sin three ni DOM.
// Avisa con this.al(que, dato): 'segundo', 'baja', 'pulsa', 'zona', 'puerta', 'aviso', 'rama', 'hablar', 'copia', 'llega', 'lee', 'escribe', 'tecla', 'contesta'.
import { vel, sitio, eje, real, senal, esquiva, FIN, LARGO, SITIOS, PUERTAS, CRUCES, HABLAR, CADENA, acota, suave } from './ruta.js';

export const MODO = { tope: { ritmo: 1, vineta: 0 }, calma: { ritmo: 0.5, vineta: 1 } }; // ritmo: a qué parte de la velocidad prevista se va
export const ESPERA = { baja: 4.6, pulsa: 6.4 }; // segundos: cuándo aparece el pulgar y cuándo toca el botón
export const FINAL = { lee: 1.2, tarda: 3.2, escribe: 6.0, contesta: 9.2, listo: 11 }; // segundos desde que se llega
export const IDAS = [{ de: 'ok', respuesta: '¿has comido?' }, { de: '¿has comido?', respuesta: 'ok' }]; // el viaje de ida y el de vuelta

export class Viaje {
  constructor() { this.al = () => {}; this.modo = 'tope'; this.vuelta = 0; this.reinicia(); }
  /** vuelta: 0 eres el «ok»; 1 eres la respuesta. */
  reinicia(vuelta = this.vuelta) {
    this.vuelta = vuelta; this.fase = 'espera'; this.t = 0; this.tau = 0; this.s = 0; this.v = 0; this.x = this.y = 0; this.lado = 0; this.quiere = 0; this.ramas = [0, 0, 0]; this.elige = 0; this.parado = 0;
    this.iZ = this.iP = this.iC = this.iA = this.iF = 0; this.letras = 0; this.copias = 1; this.hablo = false; this.bajando = false; this.ultimo = -1;
  }
  adelanta() { if (this.fase === 'espera' && this.t < ESPERA.baja) this.t = ESPERA.baja; }
  get mensaje() { return IDAS[this.vuelta].de; }
  get respuesta() { return IDAS[this.vuelta].respuesta; }
  get lugar() { return SITIOS[Math.max(0, this.iZ - 1)][1]; }
  get prisa() { return acota(this.v / 330); }
  get ms() { return real(this.tau); }
  get kms() { return this.fase === 'anda' ? senal(this.tau) : 0; }
  get listo() { return this.fase === 'llegada' && this.parado > FINAL.listo; }
  /** El cruce que se tiene delante, o ninguno. */
  get cruce() { const c = CRUCES[this.iC]; return c && this.fase === 'anda' && this.tau > c.aviso ? c : null; }

  /** inclina: -1 cuerpo a la izquierda, 1 a la derecha. */
  actualiza(dt, inclina = 0) {
    this.t += dt; const n = Math.floor(this.t); if (n !== this.ultimo) { this.ultimo = n; this.al('segundo', n); }
    this.lado += acota(inclina - this.lado, -dt * 2.2, dt * 2.2); if (Math.abs(inclina) > 0.15) this.quiere = Math.sign(inclina);
    if (this.fase === 'espera') { if (!this.bajando && this.t >= ESPERA.baja) { this.bajando = true; this.al('baja'); } if (this.t >= ESPERA.pulsa) { this.fase = 'anda'; this.quiere = 0; this.al('pulsa'); } }
    if (this.fase === 'anda') this.#anda(dt); else if (this.fase === 'llegada') this.#lee(dt);
  }
  #anda(dt) {
    const r = MODO[this.modo].ritmo; this.tau = Math.min(FIN, this.tau + dt * r); this.s = sitio(this.tau); this.v = vel(this.tau) * r;
    const c = CRUCES[this.iC]; if (c && this.tau > c.aviso && this.iA === this.iC) { this.iA++; this.quiere = 0; this.al('aviso', c); }
    if (c && this.tau >= c.a) { this.ramas[this.iC] = this.quiere || (this.vuelta ? 1 : -1); this.al('rama', { cruce: c, lado: this.ramas[this.iC] }); this.iC++; this.quiere = 0; }
    const p = eje(this.s, this.ramas); this.x = p.x + esquiva(this.tau); this.y = p.y;
    while (this.iZ < SITIOS.length && SITIOS[this.iZ][0] <= this.s) this.al('zona', SITIOS[this.iZ++][1]);
    while (this.iP < PUERTAS.length && PUERTAS[this.iP] < this.s) this.al('puerta', PUERTAS[this.iP++]);
    if (!this.hablo && this.tau > HABLAR.desde) { this.hablo = true; this.al('hablar'); }
    if (this.tau > CADENA.t && this.tau < CADENA.fin) { const k = Math.min(CADENA.copias, 2 ** Math.floor((this.tau - CADENA.t) / CADENA.paso)); if (k > this.copias) { this.copias = k; this.al('copia', k); } }
    if (this.tau >= FIN - 0.02) { this.tau = FIN; this.s = LARGO; this.v = 0; this.fase = 'llegada'; this.al('llega'); }
  }
  #lee(dt) {
    this.parado += dt; const p = this.parado, F = FINAL, pasos = [['lee', F.lee], ['tarda', F.tarda], ['escribe', F.escribe], ['contesta', F.contesta]]; while (this.iF < pasos.length && p >= pasos[this.iF][1]) this.al(pasos[this.iF++][0]);
    const n = Math.floor(this.respuesta.length * suave(F.escribe + 0.3, F.contesta - 0.5, p) + 0.001); if (n > this.letras) { this.letras = n; this.al('tecla', n); }
  }
}
