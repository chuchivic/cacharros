// Cámara → puntos de la cara. La imagen vive en este aparato y se descarta en cuanto se han leído los puntos.
// Un móvil tarda unos 70 ms por imagen en la CPU: diez caras por segundo, y con eso se pierden los gestos. Por eso hay varios «motores»:
// se prueba la GPU con tu cámara en marcha y, si no gana, se reparten las imágenes entre dos trabajadores.
const med = (l, q = .5) => { if (!l.length) return 0; const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; }, cola = (l, v, n = 90) => { l.push(v); if (l.length > n) l.shift(); };
const op = new URLSearchParams(location.search), CLAVE = 'nadie.motor.2', limite = (p, ms) => Promise.race([p, new Promise((_, mal) => setTimeout(() => mal(Error('tarda demasiado')), ms))]);
const guarda = v => { try { localStorage.setItem(CLAVE, v); } catch {} }, leida = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

class Motor {
  constructor(delegado) { this.delegado = delegado; this.espera = null; }
  async iniciar() {
    // desde un blob: así hereda la política de seguridad de index.html y tampoco puede conectar con otros servidores
    const url = new URL('./rastreador.worker.js', import.meta.url), w = this.w = new Worker(URL.createObjectURL(new Blob([`self.__base=${JSON.stringify(url.href)};importScripts(self.__base);`], { type: 'text/javascript' })));
    try { await limite(new Promise((ok, mal) => { w.onmessage = ({ data }) => data.tipo === 'listo' ? ok() : mal(Error(data.mensaje)); w.onerror = e => mal(Error(e.message || 'worker')); w.postMessage({ tipo: 'iniciar', delegado: this.delegado }); }), 25000); } catch (e) { w.terminate(); throw e; }
    w.onmessage = ({ data }) => { const f = this.espera; this.espera = null; f?.(data); }; w.onerror = () => { const f = this.espera; this.espera = null; f?.({ tipo: 'error', mensaje: 'worker' }); }; return this;
  }
  get libre() { return !this.espera; }
  detectar(img, t, rec) { return new Promise(ok => { this.espera = ok; this.w.postMessage({ tipo: 'cuadro', img, t, rec }, [img]); }); }
  cerrar() { this.w?.terminate(); const f = this.espera; this.espera = null; f?.({ tipo: 'error', mensaje: 'cerrado' }); }
}

export class Captura extends EventTarget {
  constructor() {
    super(); const v = this.video = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, autoplay: true }); v.setAttribute('playsinline', ''); v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(v);   // Safari no entrega imágenes de un vídeo suelto
    this.d = { retardo: [], proceso: [], intervalo: [], camara: [] }; this.cx = this.cy = .5; this.estado = 'parado'; this.gen = 0; this.motores = []; this.nota = ''; this.tSal = 0;
  }
  preparar() { return this.listo ||= this.#cargar().catch(e => { this.listo = null; throw e; }); }
  async #cargar() {
    const [antes, nota] = (leida() || '').split('|'), pide = op.has('gpu') ? 'GPU' : op.has('cpu') ? 'CPU2' : antes; if (pide === antes) this.nota = nota || ''; if (!op.has('sinworker')) try {
      if (pide === 'GPU') try { this.motores = [await new Motor('GPU').iniciar()]; this.elegido = true; return; } catch (e) { console.warn('Nadie: sin GPU.', e.message); }
      this.motores = [await new Motor('CPU').iniciar()]; if (pide === 'CPU2') { this.motores.push(await new Motor('CPU').iniciar()); this.elegido = true; } else if (pide === 'CPU') this.elegido = true; return;
    } catch (e) { console.warn('Nadie: rastreo en el hilo principal.', e.message); this.motores.forEach(m => m.cerrar()); this.motores = []; }
    window.exports = {}; for (const s of ['../vendor/mediapipe/vision_bundle.js', './rastreador.worker.js']) await new Promise((ok, mal) => { const e = document.createElement('script'); e.src = new URL(s, import.meta.url); e.onload = ok; e.onerror = () => mal(Error('no se pudo cargar ' + s)); document.head.append(e); });
    const r = new window.NadieRastreador(); try { await r.iniciar('GPU'); } catch { await r.iniciar('CPU'); } this.elegido = true;
    this.motores = [{ delegado: r.delegado + ' · principal', libre: true, cerrar() {}, async detectar(img, t, rec) { const t0 = performance.now(), d = r.detectar(img, t, rec); img.close?.(); return { tipo: 'cara', t, rec, p: d?.p || null, bs: d?.bs, ms: performance.now() - t0 }; } }];
  }
  get modo() { return this.motores.map(m => m.delegado).join(' + ') + this.nota; }
  async abrir() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(Error('sin cámara'), { name: 'NotFoundError' });
    this.flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 } } });
    this.flujo.getVideoTracks()[0].addEventListener('ended', () => { this.cerrar(); this.dispatchEvent(new Event('fin')); }); this.video.srcObject = this.flujo; await this.video.play().catch(() => {});
  }
  #recorte() { const v = this.video, W = v.videoWidth, H = v.videoHeight, l = Math.min(W, H), ox = Math.round(Math.max(0, Math.min(W - l, this.cx*W - l/2))), oy = Math.round(Math.max(0, Math.min(H - l, this.cy*H - l/2))); return { ox, oy, l, W, H }; }
  // Una sola vez por aparato: ¿GPU, uno o dos trabajadores? Se mide con la cabeza dibujándose, que es como va a funcionar
  async #elegir(gen) {
    const v = this.video, prueba = async (m, n, ref) => { const T = []; let difer = [], cara = 0; for (let i = 0; i < n && gen === this.gen; i++) { const rec = this.#recorte(), a = await createImageBitmap(v, rec.ox, rec.oy, rec.l, rec.l), b = ref && i % 4 === 3 ? await createImageBitmap(a) : null, t0 = performance.now(), d = await m.detectar(a, t0, rec); if (d.tipo === 'error') throw Error(d.mensaje); if (i > n * .3) T.push(performance.now() - t0); if (d.p) { cara++; this.#centrar(d.p); } if (b) { const e = await ref.detectar(b, t0, rec); if (e.p && !d.p) difer.push(1); else if (e.p) { const h = Math.hypot(e.p[30]-e.p[456], e.p[31]-e.p[457]) || 1; const q = []; for (let k = 0; k < 468; k += 3) q.push(Math.hypot(e.p[k*3]-d.p[k*3], e.p[k*3+1]-d.p[k*3+1]) / h); difer.push(med(q)); } } } return { ms: med(T), difer: med(difer), cara }; };
    while (!v.videoWidth && gen === this.gen) await new Promise(r => setTimeout(r, 40)); const cpu = this.motores[0], a = await prueba(cpu, 12); if (gen !== this.gen) return; this.nota = ` (cpu ${a.ms.toFixed(0)}`;
    let que = 'CPU'; if (a.ms > 24) {
      let g = null; try { g = await limite(new Motor('GPU').iniciar(), 9000); const b = await limite(prueba(g, 14, cpu), 6000); this.nota += `, gpu ${b.ms.toFixed(0)}, dif. ${(b.difer*100).toFixed(1)} %`; if (b.ms < a.ms * .62 && b.difer < .025 && (b.cara || !a.cara)) que = 'GPU'; } catch (e) { this.nota += ', gpu no'; }
      if (gen !== this.gen) { g?.cerrar(); return; } if (que === 'GPU') { cpu.cerrar(); this.motores = [g]; } else { g?.cerrar(); let c = null; try {
        // dos a la vez solo si compensa: en un móvil se estorban, y un espejo que llega tarde se nota más que uno con menos imágenes
        c = await limite(new Motor('CPU').iniciar(), 9000); const T = [], fin = [], t9 = performance.now(), corre = async (m, espera) => { await new Promise(r => setTimeout(r, espera)); while (performance.now() - t9 < 1500 && gen === this.gen) { const rec = this.#recorte(), im = await createImageBitmap(v, rec.ox, rec.oy, rec.l, rec.l), t0 = performance.now(), d = await m.detectar(im, t0, rec); if (d.tipo === 'error') throw Error(d.mensaje); T.push(performance.now() - t0); fin.push(performance.now()); if (d.p) this.#centrar(d.p); } };
        await Promise.all([corre(cpu, 0), corre(c, a.ms / 2)]); const n = fin.length, cada = n > 4 ? (Math.max(...fin) - Math.min(...fin)) / (n - 1) : 1e9, dos = med(T) + Math.max(cada, 33) / 2, una = a.ms + Math.max(a.ms, 33) / 2; this.nota += `, dos ${med(T).toFixed(0)} cada ${cada.toFixed(0)}`; if (dos < una) { que = 'CPU2'; this.motores.push(c); c = null; }
      } catch (e) { this.nota += ', dos no'; } c?.cerrar(); if (gen !== this.gen) return; }
      } this.nota += ')'; if (a.cara) guarda(que + '|' + this.nota); this.elegido = true;
  }
  async empezar() { await this.preparar(); const gen = ++this.gen; if (!this.elegido) try { await this.#elegir(gen); } catch (e) { this.nota += ' sin elegir)'; this.elegido = true; } if (gen !== this.gen) return; this.estado = 'activo'; this.tSal = 0; this.#bombear(gen); }
  cerrar() { this.gen++; this.estado = 'parado'; this.flujo?.getTracks().forEach(t => t.stop()); this.flujo = null; this.video.srcObject = null; }
  #bombear(gen) {
    const v = this.video, cuadro = (_, meta) => {
      if (gen !== this.gen) return; sig(); if (!v.videoWidth || document.hidden) return; const ya = performance.now(); if (this.tCam) cola(this.d.camara, ya - this.tCam, 60); this.tCam = ya;
      const per = med(this.d.camara) || 33; let t = meta?.captureTime; const est = ya - Math.min(50, per * 1.5); if (!(t > est - 250 && t <= ya)) t = est; this.pend = t; this.#reparte();
    }; let ult = -1; const sig = v.requestVideoFrameCallback ? () => v.requestVideoFrameCallback(cuadro) : () => requestAnimationFrame(a => { if (gen !== this.gen) return; if (v.currentTime !== ult) { ult = v.currentTime; cuadro(a); } else sig(); }); sig();
  }
  // La imagen más reciente, en cuanto haya un motor libre. Con dos, se alternan a medio paso uno del otro
  #reparte() {
    if (!this.pend || this.estado !== 'activo') return; const m = this.motores.find(x => x.libre && !x.reserva); if (!m) return; const ya = performance.now(), n = this.motores.length;
    if (n > 1 && ya - (this.tEnv || 0) < (med(this.d.proceso) || 40) / n * .72) return;
    const t = this.pend; this.pend = 0; this.tEnv = ya; this.#enviar(m, t);
  }
  async #enviar(m, t) {
    const gen = this.gen; m.reserva = true; let d; try {
      const v = this.video, rec = this.#recorte(); let img;
      if (m.w || typeof createImageBitmap === 'function') img = await createImageBitmap(v, rec.ox, rec.oy, rec.l, rec.l); else { const c = this.lz ||= document.createElement('canvas'); if (c.width !== rec.l) c.width = c.height = rec.l; c.getContext('2d').drawImage(v, rec.ox, rec.oy, rec.l, rec.l, 0, 0, rec.l, rec.l); img = c; }
      d = await m.detectar(img, t, rec);
    } catch (e) { d = { tipo: 'error', mensaje: String(e.message || e) }; }
    m.reserva = false; if (gen !== this.gen) return; if (d.tipo === 'error') this.fallo = d.mensaje; else this.#respuesta(d); this.#reparte();
  }
  #centrar(p) { this.cx += (p[3] - this.cx)*.25; this.cy += (p[4] - this.cy)*.25; }
  #respuesta(d) {
    if (this.estado !== 'activo') return; const ya = performance.now(); cola(this.d.proceso, d.ms, 40); if (d.t <= this.tSal) return; this.tSal = d.t; cola(this.d.retardo, ya - d.t); if (this.tUlt) cola(this.d.intervalo, ya - this.tUlt, 60); this.tUlt = ya;   // los que llegan tarde y desordenados no cuentan
    if (!d.p) { this.cx += (.5 - this.cx)*.05; this.cy += (.5 - this.cy)*.05; this.puntos = null; return; } this.#centrar(d.p); this.puntos = d.p; this.dims = [d.rec.W, d.rec.H];
    this.dispatchEvent(new CustomEvent('cara', { detail: { L: d.p, w: d.rec.W, h: d.rec.H, bs: d.bs, t: d.t } }));
  }
  resumen() { const d = this.d; return { retardo: med(d.retardo), proceso: med(d.proceso), fps: 1000 / (med(d.intervalo) || 1e9), camara: 1000 / (med(d.camara) || 1e9), modo: this.modo }; }
}
