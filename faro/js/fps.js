// Medidor (?fps). En la pantalla, una esquina; en las gafas, una placa sobre la muñeca izquierda. Reparte la sesión por situaciones (sentado, cara al
// cristal, ventana abierta...) y por minutos; al salir de la VR deja la tabla en la página y, si está el servidor de desarrollo, en medidas/.
// Guarda recuentos, no fotogramas: no crece con la duración.
import * as THREE from 'three';

const PASO = 0.5, CASILLAS = 240; // ms por casilla
class Cuenta { // de una situación
  constructor() { this.h = new Uint32Array(CASILLAS); this.n = 0; this.ms = 0; this.js = 0; this.tri = 0; this.ll = 0; }
  mete(ms, js, tri, ll) { this.h[Math.min(CASILLAS - 1, Math.floor(ms / PASO))]++; this.n++; this.ms += ms; this.js += js; if (tri > this.tri) this.tri = tri; if (ll > this.ll) this.ll = ll; }
  pasan(ms) { let s = 0; for (let i = Math.ceil(ms / PASO); i < CASILLAS; i++) s += this.h[i]; return s; }
  peor(q) { let s = 0; for (let i = CASILLAS - 1; i >= 0; i--) { s += this.h[i]; if (s >= this.n * q) return i * PASO; } return 0; }
  datos(hz) { return { seg: +(this.ms / 1000).toFixed(1), fps: +(1000 * this.n / this.ms).toFixed(1), tarde: +(100 * this.pasan(1500 / hz) / this.n).toFixed(1), peor1: this.peor(0.01), js: +(this.js / this.n).toFixed(2), tri: Math.round(this.tri / 1000), ll: this.ll }; }
}

export class Medidor {
  /** situaciones(): nombres de lo que está pasando ahora; un fotograma cuenta en todas. */
  constructor(renderer, manos, situaciones = () => []) {
    this.r = renderer; this.manos = manos; this.situaciones = situaciones; this.dts = new Float32Array(144); this.i = 0; this.cpu = 0; this.t = 0; this.sesion = null; this.ahora = [];
    this.dom = document.body.appendChild(Object.assign(document.createElement('pre'), { id: 'fps' }));
    this.lienzo = Object.assign(document.createElement('canvas'), { width: 512, height: 256 }); this.tex = new THREE.CanvasTexture(this.lienzo); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.placa = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); this.placa.position.set(0, 0.05, -0.17); this.placa.rotation.set(-Math.PI / 4 - 0.3, 0, 0); // encima de la mano, de cara a quien la levanta
    this.placa.renderOrder = 50;
    renderer.xr.addEventListener('sessionstart', () => { this.sesion = { seg: -2, sitios: new Map(), minutos: [] }; this.i = 0; this.fijo = false; }); renderer.xr.addEventListener('sessionend', () => this.resumen());
  }
  cuadro(ms, cpu) { // ms desde el cuadro anterior; cpu: lo que ha tardado nuestro código
    if (ms > 1000) return; this.dts[this.i++ % 144] = ms; this.cpu = this.cpu * 0.95 + cpu * 0.05; const S = this.sesion, R = this.r.info.render, hz = this.hz = this.r.xr.getSession()?.frameRate || 72;
    if (S && (S.seg += ms / 1000) > 0) { // los dos primeros segundos no cuentan: aún está entrando
      this.ahora = this.situaciones(); for (const n of this.ahora) { let c = S.sitios.get(n); if (!c) S.sitios.set(n, c = new Cuenta()); c.mete(ms, cpu, R.triangles, R.calls); }
      const k = Math.floor(S.seg / 60); (S.minutos[k] ??= new Cuenta()).mete(ms, cpu, R.triangles, R.calls);
    }
    this.t += ms; if (this.t < 500) return; this.t = 0; if (!this.r.xr.isPresenting && this.fijo) return;
    const n = Math.min(144, this.i); let m = 0, peor = 0; for (let i = 0; i < n; i++) { m += this.dts[i] / n; peor = Math.max(peor, this.dts[i]); }
    this.lineas = [`${(1000 / m).toFixed(1)} fps${this.r.xr.isPresenting ? ` de ${Math.round(hz)}` : ''}`, `peor ${peor.toFixed(1)} ms   JS ${this.cpu.toFixed(1)} ms`, `${R.calls} llamadas   ${(R.triangles / 1000).toFixed(0)}k tri`, this.r.xr.isPresenting ? this.ahora.slice(1).join(', ') || this.ahora[0] || '' : `${this.r.domElement.width}x${this.r.domElement.height}`]; this.dom.textContent = this.lineas.join('\n');
    if (this.r.xr.isPresenting) { const c = this.lienzo.getContext('2d'); c.fillStyle = '#10161c'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#e8dfca'; this.lineas.forEach((l, k) => { c.font = k ? '32px monospace' : 'bold 58px monospace'; c.fillText(l, 20, k ? 82 + k * 46 : 68, 480); }); this.tex.needsUpdate = true; const L = this.manos.lado('left')?.agarre; if (L && this.placa.parent !== L) L.add(this.placa); }
  }
  resumen() {
    const S = this.sesion; this.sesion = null; if (!S || S.seg < 1) return; const hz = this.hz, d = { fecha: new Date().toISOString(), url: location.search, navegador: navigator.userAgent, hz, carga: this.carga, segundos: Math.round(S.seg), sitios: Object.fromEntries([...S.sitios].filter(([, c]) => c.n > 30).map(([n, c]) => [n, c.datos(hz)])), minutos: [...S.minutos].map((c) => c?.datos(hz) ?? null) };
    const fila = (n, x) => `${n.padEnd(18)}${String(Math.round(x.seg)).padStart(5)} s${x.fps.toFixed(1).padStart(7)}${x.tarde.toFixed(1).padStart(7)} %${x.js.toFixed(1).padStart(6)}${String(x.tri).padStart(6)}k`;
    this.dom.textContent = [`Última sesión: ${d.segundos} s a ${Math.round(hz)} Hz. Carga: ${(this.carga / 1000).toFixed(1)} s`, `${''.padEnd(18)} tiempo    fps   tarde    JS    tri`, ...Object.entries(d.sitios).map(([n, x]) => fila(n, x)), '', ...d.minutos.map((x, i) => x && fila(`minuto ${i + 1}`, x)).filter(Boolean)].join('\n'); this.fijo = true; this.medidas = d;
    if (/^(localhost|[\d.]+)$/.test(location.hostname)) fetch('medidas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }).then((r) => { if (r.ok) this.dom.textContent += '\n\nguardado en el ordenador'; }).catch(() => {}); // sólo al servidor de desarrollo; publicado, no manda nada a nadie
  }
}
