// En pantalla: el botón de colgar y el cajón con los cuadros guardados, para descargarlos o quitarlos.
import { memoria } from './cuadros.js';
const $ = (s) => document.querySelector(s), nuevo = (t, o) => Object.assign(document.createElement(t), o);
export class Cajon {
  constructor({ cuelga, quita }) { this.quita = quita; this.urls = []; this.d = $('#cajon'); $('#colgar').addEventListener('click', cuelga); $('#ver').addEventListener('click', () => this.abre()); this.d.addEventListener('close', () => this.vacia()); this.d.addEventListener('click', (e) => { if (e.target === this.d) this.d.close(); }); }
  async cuenta() { try { const n = (await memoria.todos()).length; $('#ver').hidden = !n; $('#ver').textContent = `Tus cuadros (${n})`; return n; } catch { return 0; } }
  vacia() { this.urls.forEach(URL.revokeObjectURL); this.urls = []; this.d.querySelector('ul').replaceChildren(); }
  async abre() {
    this.vacia(); const L = (await memoria.todos()).sort((a, b) => b.id - a.id); for (const c of L) {
      const url = URL.createObjectURL(c.imagen), li = nuevo('li'), caja = nuevo('div'), f = new Date(c.id), dia = f.toLocaleDateString('es', { day: 'numeric', month: 'long' }), baja = nuevo('a', { href: url, download: `remolino-${c.id}.jpg`, textContent: 'Descargar' }), b = nuevo('button', { type: 'button', textContent: 'Quitar' }); this.urls.push(url); b.setAttribute('aria-label', `Quitar el cuadro del ${dia}`);
      b.addEventListener('click', async () => { if (!b.seguro) { b.seguro = true; b.textContent = '¿Seguro?'; b.setAttribute('aria-label', `¿Seguro? Se borra el cuadro del ${dia}`); setTimeout(() => { b.seguro = false; b.textContent = 'Quitar'; b.setAttribute('aria-label', `Quitar el cuadro del ${dia}`); }, 3000); return; } await memoria.quita(c.id); this.quita(c.id); li.remove(); if (!await this.cuenta()) this.d.close(); });
      caja.append(baja, b); li.append(nuevo('img', { src: url, alt: `Cuadro del ${dia}` }), caja); this.d.querySelector('ul').append(li);
    }
    if (!this.d.open) this.d.showModal();
  }
}
