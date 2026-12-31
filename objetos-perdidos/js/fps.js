// Medidor (?fps): en pantalla, una esquina; en las gafas, una placa sobre la mano derecha. Al salir de la VR deja un resumen de la sesión.
import * as THREE from 'three';

export class Medidor {
  constructor(renderer, manos) {
    this.r = renderer; this.dts = []; this.cpu = 0; this.t = 0; this.sesion = null; this.dom = document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'fps' }));
    this.c = Object.assign(document.createElement('canvas'), { width: 512, height: 256 }); this.tex = new THREE.CanvasTexture(this.c); this.placa = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); this.placa.renderOrder = 200; this.placa.visible = false; manos.lados[1].malla.malla.parent.add(this.placa); this.manos = manos;
    renderer.xr.addEventListener('sessionstart', () => { this.sesion = []; this.dts.length = 0; }); renderer.xr.addEventListener('sessionend', () => this.resumen());
  }
  cuadro(ms, cpu) {
    if (ms > 1000) return; this.dts.push(ms); this.cpu = this.cpu * 0.95 + cpu * 0.05; this.sesion?.push(ms); this.t += ms; if (this.t < 500) return; this.t = 0; const d = this.dts.slice(-144), m = d.reduce((a, b) => a + b, 0) / d.length, i = this.r.info.render; if (this.dts.length > 400) this.dts.splice(0, 200);
    const l = [`${(1000 / m).toFixed(1)} fps`, `peor ${Math.max(...d).toFixed(1)} ms   JS ${this.cpu.toFixed(1)} ms`, `${i.calls} llamadas   ${(i.triangles / 1000).toFixed(0)}k tri`]; this.dom.textContent = l.join('\n');
    const E = this.manos.lados[1].E; this.placa.visible = this.r.xr.isPresenting; this.placa.position.set(0, 0.07, -0.06).applyQuaternion(E.q).add(E.p); this.placa.quaternion.copy(E.q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.1)); if (this.r.xr.isPresenting) { const c = this.c.getContext('2d'); c.fillStyle = '#10161c'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#fff'; l.forEach((x, k) => { c.font = k ? '32px monospace' : 'bold 64px monospace'; c.fillText(x, 20, k ? 100 + k * 50 : 76); }); this.tex.needsUpdate = true; }
  }
  resumen() { const s = this.sesion?.slice(72) ?? []; this.sesion = null; if (s.length < 72) return; const o = [...s].sort((a, b) => a - b), med = o[o.length >> 1], tot = s.reduce((a, b) => a + b, 0), tarde = s.filter((x) => x > med * 1.5).length; this.dom.textContent = `Última sesión: ${(tot / 1000).toFixed(0)} s\nmedia ${(1000 * s.length / tot).toFixed(1)} fps\n1 % peor: más de ${o[Math.floor(o.length * 0.99)].toFixed(1)} ms\ntarde: ${tarde} de ${s.length} (${(100 * tarde / s.length).toFixed(1)} %)`; this.t = -1e9; }
}
