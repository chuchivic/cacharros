// De lo que ve la cámara a un cuerpo con volumen, en metros. El centro de la pantalla es (0, 0, 0), y arriba, +z hacia quien mira.
const mez = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mas = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], lejos = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
export const NOMBRES = ['cabeza', 'cuello', 'hombros', 'costadoI', 'costadoD', 'brazoI', 'anteI', 'manoI', 'brazoD', 'anteD', 'manoD'];
const RADIOS = { cabeza: [.076, .09], cuello: [.055, .06], hombros: [.062, .062], costadoI: [.095, .1], costadoD: [.095, .1], brazoI: [.055, .044], anteI: [.043, .032], manoI: [.038, .036], brazoD: [.055, .044], anteD: [.043, .032], manoD: [.038, .036] };

export class Cuerpo {
  constructor() {
    this.palos = NOMBRES.map(n => ({ nombre: n, a: [0, 0, 0], b: [0, 1, 0], a0: [0, 0, 0], b0: [0, 1, 0], ra: RADIOS[n][0], rb: RADIOS[n][1], on: false }));
    this.silueta = null; this.cabeza = null; this.ojos = null; this.manos = [mano(), mano()]; this.hay = false;
  }
  // J: { hI, hD, cI, cD, mI, mD, dI, dD (dedos), cab, arriba, ve: {brazoI, brazoD} }
  pon(J, dt) {
    const nuevo = !this.hay || lejos(J.cab, this.cabeza) > .5, medio = mez(J.hI, J.hD, .5), aba = [0, -1, 0]; this.hay = true;
    const P = { cabeza: [mas(J.cab, J.arriba, -.055), mas(J.cab, J.arriba, .045)], cuello: [mas(medio, aba, -.02), mas(J.cab, J.arriba, -.09)], hombros: [J.hI, J.hD] };
    const i1 = mez(J.hI, J.hD, .25), d1 = mez(J.hD, J.hI, .25); P.costadoI = [mas(i1, aba, .06), mas(i1, aba, .8)]; P.costadoD = [mas(d1, aba, .06), mas(d1, aba, .8)];
    P.brazoI = [J.hI, J.cI]; P.anteI = [J.cI, J.mI]; P.manoI = [J.mI, J.dI]; P.brazoD = [J.hD, J.cD]; P.anteD = [J.cD, J.mD]; P.manoD = [J.mD, J.dD];
    for (const q of this.palos) { const [a, b] = P[q.nombre], salto = nuevo || !q.on || lejos(a, q.a) > .4 || lejos(b, q.b) > .4; q.a0 = salto ? a : q.a; q.b0 = salto ? b : q.b; q.a = a; q.b = b; q.on = true; }
    const v0 = this.cabeza; this.vel = nuevo ? [0, 0, 0] : v0.map((v, i) => (J.cab[i] - v) / dt); this.cabeza = J.cab; this.arriba = J.arriba; this.ojos = J.ojos;
    [[J.dI, J.ve.brazoI], [J.dD, J.ve.brazoD]].forEach(([p, ve], i) => { const m = this.manos[i]; if (!ve) { m.on = false; m.v = [0, 0, 0]; return; } if (m.on && dt > 0) for (let d = 0; d < 3; d++) m.v[d] += (lim((p[d] - m.p[d]) / dt, -9, 9) - m.v[d]) * Math.min(1, dt * 22); m.p = p; m.on = true; });
    if (this.silueta) { this.silueta.vx = lim(this.vel[0], -3, 3); this.silueta.vy = lim(this.vel[1], -3, 3); }
  }
  quita() { this.hay = false; this.silueta = null; this.ojos = null; for (const q of this.palos) q.on = false; for (const m of this.manos) { m.on = false; m.v = [0, 0, 0]; } }
}
const mano = () => ({ p: [0, 0, 0], v: [0, 0, 0], on: false });

// Filtro «un euro»: quieto cuando no te mueves, sin retraso cuando sí. Guarda la velocidad para adelantarse a la cámara.
class Euro {
  constructor(min = 1.6, beta = 9) { this.min = min; this.beta = beta; this.x = null; this.v = 0; }
  pon(x, dt) { if (this.x == null || dt > .5) { this.x = x; this.v = 0; return; } const al = f => 1 / (1 + 1 / (6.283 * f * dt)); this.v += ((x - this.x) / dt - this.v) * al(3); this.x += (x - this.x) * al(this.min + this.beta * Math.abs(this.v)); }
}

const CABE = .84; // metros de ancho que se intentan ver: los hombros y un poco de aire
export class Camara {
  constructor() {
    const v = this.video = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true }); v.setAttribute('playsinline', '');
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(v); // Safari no da imágenes de un vídeo suelto
    this.ojo = document.createElement('canvas'); this.lapiz = this.ojo.getContext('2d', { willReadFrequently: true }); this.luz = document.createElement('canvas'); this.luz.width = 12; this.luz.height = 16; this.mide = this.luz.getContext('2d', { willReadFrequently: true });
    this.lado = 'user'; this.on = false; this.f = Array.from({ length: 33 }, () => [new Euro(), new Euro(), new Euro(.7, 2)]); this.ve = new Float32Array(33); this.esc = 0; this.visto = -1e9; this.ms = 0; this.veces = 0;
  }
  async abre(flujo) {
    this.flujo?.getVideoTracks().forEach(t => t.stop()); this.flujo = flujo; this.on = false; this.visto = -1e9; this.esc = 0; this.k = this.kM = 0; this.corta = true; this.d = this.dQ = null;
    const pista = flujo.getVideoTracks()[0], z = pista.getCapabilities?.().zoom; if (z && z.min < (pista.getSettings().zoom ?? 1)) await pista.applyConstraints({ advanced: [{ zoom: z.min }] }).catch(() => { }); // lo más ancho que dé la cámara
    this.video.srcObject = flujo; await this.video.play(); this.on = true;
  }
  get espejo() { return this.lado === 'user'; }
  prepara() { return this.lista ||= this.#carga(); }
  async #carga() {
    const url = new URL('./vigia.worker.js', import.meta.url), q = new URLSearchParams(location.search);
    if (!q.has('sinworker')) try {
      // nace de un blob para heredar la política de seguridad de la página: así tampoco él puede sacar nada fuera
      const w = new Worker(URL.createObjectURL(new Blob([`self.__base=${JSON.stringify(url.href)};importScripts(self.__base);`], { type: 'text/javascript' })));
      await new Promise((ok, mal) => { w.onmessage = ({ data }) => data.que === 'listo' ? ok() : mal(Error(data.dice)); w.onerror = e => mal(Error(e.message || 'worker')); w.postMessage({ que: 'prepara', delegado: q.has('gpu') ? 'GPU' : 'CPU' }); });
      w.onmessage = ({ data }) => this.#llega(data); this.worker = w; return;
    } catch (e) { console.warn('Sábana: detección en el hilo principal.', e.message); }
    window.exports = {};
    for (const s of ['../vendor/mediapipe/vision_bundle.js', './vigia.worker.js']) await new Promise((ok, mal) => { const e = document.createElement('script'); e.src = new URL(s, import.meta.url); e.onload = ok; e.onerror = () => mal(Error(s)); document.head.append(e); });
    this.local = new window.Vigia(); try { await this.local.prepara('GPU'); } catch { this.local = new window.Vigia(); await this.local.prepara('CPU'); }
  }
  // El vídeo entero, y del revés si es la cámara de delante
  recorta(c, x) { x.setTransform(this.espejo ? -1 : 1, 0, 0, 1, this.espejo ? c.width : 0, 0); x.drawImage(this.video, 0, 0, c.width, c.height); x.setTransform(1, 0, 0, 1, 0, 0); }
  // Cuánto se aleja el vídeo. De lejos llena la pantalla; en un selfie se ve entero, más pequeño, para que quepan los hombros
  // y haya sitio por donde caer. `cubre`: qué parte de la pantalla ocupa (ancho, alto). `baja`: a qué altura queda su centro.
  encuadra(W, H, dt) {
    const w = this.video.videoWidth, h = this.video.videoHeight; if (!w || !h) return; const lleno = Math.max(W / w, H / h), entero = Math.max(Math.min(W / w, H / h) * .82, lleno / 2.1), E = this.esc;
    let k = E ? lim(lleno * (E / h * W / lleno) / CABE, entero, lleno) : W < H ? entero : lleno; if (this.kM && Math.abs(Math.log(k / this.kM)) < .14) k = this.kM; else this.kM = k; // sin vaivenes por moverte un poco
    if (this.W != W || this.H != H || this.w0 != w || !this.k) { this.W = W; this.H = H; this.w0 = w; this.k = k; } else this.k *= Math.pow(k / this.k, this.corta && E ? 1 : 1 - Math.exp(-dt / .7)); if (E) this.corta = false;
    this.cubre = [w * this.k / W, h * this.k / H]; this.baja = .5 + Math.max(0, 1 - this.cubre[1]) * .14; this.alto = (E || .9) / this.cubre[1];
  }
  async mira(ahora) {
    const v = this.video; if (!this.on || this.ocupada || !(this.worker || this.local) || v.readyState < 2 || v.currentTime === this.tVideo || (this.local && ahora - (this.tLocal || 0) < 70)) return;
    this.ocupada = true; this.tVideo = v.currentTime; this.tLocal = ahora; const k = 320 / Math.max(v.videoWidth, v.videoHeight), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k); if (this.ojo.width != w || this.ojo.height != h) { this.ojo.width = w; this.ojo.height = h; }
    this.asp = w / h; this.recorta(this.ojo, this.lapiz);
    try { if (this.worker) { const img = await createImageBitmap(this.ojo); this.worker.postMessage({ que: 'mira', img, t: ahora }, [img]); } else { const t0 = performance.now(), s = this.local.mira(this.ojo, ahora); this.#llega({ que: 'visto', t: ahora, ms: performance.now() - t0, ...s }); } }
    catch (e) { this.ocupada = false; console.warn(e); }
  }
  #llega(m) {
    this.ocupada = false; if (m.que !== 'visto') { console.warn(m.dice); return; } this.ms = m.ms; this.veces++; this.fallos = m.p ? 0 : (this.fallos || 0) + 1; if (!m.p) return;
    const dt = lim((m.t - this.visto) / 1000, .001, 9), p = m.p, A = this.asp;
    if (dt > 1.6) { for (const f of this.f) for (const e of f) e.x = null; this.esc = 0; }
    // cuánto mide la pantalla de alto en metros, según lo ancho de los hombros y lo grande de la cara
    const L = (i, j) => Math.hypot((p[i * 4] - p[j * 4]) * A, p[i * 4 + 1] - p[j * 4 + 1]), medio = (i, j) => [(p[i * 4] + p[j * 4]) / 2 * A, (p[i * 4 + 1] + p[j * 4 + 1]) / 2];
    const o = medio(2, 5), b = medio(9, 10), cara = Math.max(L(7, 8) / .15, Math.hypot(o[0] - b[0], o[1] - b[1]) / .07, L(2, 5) / .066), hom = p[11 * 4 + 3] > .6 && p[12 * 4 + 3] > .6 ? L(11, 12) / .35 : 0, e = lim(1 / Math.max(cara * .97, hom, .1), .42, 5);
    this.esc = this.esc ? this.esc * Math.pow(e / this.esc, 1 - Math.exp(-dt / .7)) : e;
    const E = this.esc; this.t = m.t; this.visto = m.t;
    for (let i = 0; i < 33; i++) { const f = this.f[i], z = -p[i * 4 + 2] * A * E; f[0].pon(p[i * 4] - .5, dt); f[1].pon(.5 - p[i * 4 + 1], dt); f[2].pon(z, dt); this.ve[i] += (p[i * 4 + 3] - this.ve[i]) * .5; }
    if (m.d) { this.dQ = m.d; this.dw = m.w; this.dh = m.h; if (!this.d || this.d.length != m.d.length) this.d = m.d.slice(); }
  }
  // Un móvil lento tarda en contestar: solo te has ido si ha mirado varias veces sin verte
  hayAlguien(ahora) { return this.on && this.visto > 0 && !(this.fallos > 2 && ahora - this.visto > 1200) && ahora - this.visto < 6000; }
  cuerpo(C, dt, ahora) {
    if (!this.hayAlguien(ahora)) { if (C.hay) C.quita(); return; }
    const E = this.esc, A = this.asp, ad = lim((ahora - this.t) / 1000 + .02, 0, .09), V = this.ve, zH = (this.f[11][2].x + this.f[12][2].x) / 2;
    const dy = (.5 - this.baja) * this.alto; // el vídeo no siempre está en el centro
    const q = i => { const f = this.f[i]; return [(f[0].x + f[0].v * ad) * A * E, (f[1].x + f[1].v * ad) * E + dy, lim((f[2].x - zH) * .8, -.18, .42)]; };
    const J = { ve: {} }, oI = q(2), oD = q(5), oM = mez(oI, oD, .5), bo = mez(q(9), q(10), .5), or = mez(q(7), q(8), .5);
    let ar = [oM[0] - bo[0], oM[1] - bo[1], 0]; const l = Math.hypot(ar[0], ar[1]) || 1; ar = ar.map(v => v / l); J.arriba = ar;
    J.cab = [(or[0] * .75 + oM[0] * .25) + ar[0] * .012, (or[1] * .6 + oM[1] * .4) + ar[1] * .012, .01]; J.ojos = [oI, oD].map(o => [o[0] + ar[0] * .006, o[1] + ar[1] * .006, .085]);
    const izq = q(11)[0] < q(12)[0]; // que «I» sea siempre la izquierda de la pantalla
    const brazo = (h, c, m, ix, me, s, sg) => { const H = q(h), ok = V[h] > .4; H[2] = -.01; if (!ok) { H[0] = J.cab[0] + sg * .18; H[1] = J.cab[1] - .25; }
      let K = q(c), N = q(m), D = mez(q(ix), q(me), .5); const veC = V[c] > .35, veM = V[m] > .4 && Math.abs(this.f[m][0].x) < .56 && Math.abs(this.f[m][1].x) < .56;
      if (!veC && !veM) K = [H[0] + sg * .07, H[1] - .27, 0]; if (!veM) N = D = [K[0] + sg * .02, K[1] - .24, .06]; else D = mas(N, D.map((v, i) => v - N[i]), 1.5);
      J['h' + s] = H; J['c' + s] = K; J['m' + s] = N; J['d' + s] = D; J.ve['brazo' + s] = veM; };
    izq ? brazo(11, 13, 15, 19, 17, 'I', -1) : brazo(12, 14, 16, 20, 18, 'I', -1); izq ? brazo(12, 14, 16, 20, 18, 'D', 1) : brazo(11, 13, 15, 19, 17, 'D', 1);
    C.pon(J, dt);
    if (this.dQ) { // la silueta va hacia la última que llegó, sin saltos
      const d = this.d, Q = this.dQ, w = this.dw, h = this.dh, paso = E / h, k = Math.min(1, dt * 22); if (!C.silueta || C.silueta.w != w || C.silueta.h != h) C.silueta = { d: new Float32Array(w * h), w, h, vx: 0, vy: 0 };
      const S = C.silueta, s = S.d; for (let i = 0; i < s.length; i++) { d[i] += (Q[i] - d[i]) * k; s[i] = d[i] * paso; } S.paso = paso; S.x0 = -E * A / 2 + paso / 2; S.y0 = dy + E / 2 - paso / 2;
    }
  }
  // La luz de tu habitación, en 12×16: { color[], y dónde hay persona no cuenta como fondo }
  mideLuz(sil) { this.recorta(this.luz, this.mide); return resume(this.mide.getImageData(0, 0, 12, 16).data, sil); }
}

const lin = v => Math.pow(v / 255, 2.2);
// Resume una imagen de 12×16 en luz: por la izquierda, por la derecha, de arriba, de frente, y de dónde viene la más fuerte.
export function resume(D, S) {
  const s = { izq: [0, 0, 0, 0], der: [0, 0, 0, 0], arr: [0, 0, 0, 0], tod: [0, 0, 0, 0], per: [0, 0, 0, 0], pI: [0, 0], pD: [0, 0] }; let mx = 0, my = 0, mw = 0;
  const cx = S ? S.cx * 12 : 6;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 12; i++) {
    const k = (j * 12 + i) * 4, c = [lin(D[k]), lin(D[k + 1]), lin(D[k + 2])], Y = c[0] * .3 + c[1] * .6 + c[2] * .1, per = S ? S.d[Math.min(S.h - 1, (j + .5) / 16 * S.h | 0) * S.w + Math.min(S.w - 1, (i + .5) / 12 * S.w | 0)] > 0 : false;
    const suma = (o, w) => { for (let d = 0; d < 3; d++) o[d] += c[d] * w; o[3] += w; };
    if (per) { suma(s.per, 1); if (j < 9) { const q = i + .5 < cx ? s.pI : s.pD; q[0] += Y; q[1]++; } continue; }
    suma(s.tod, 1); suma(s.izq, 1 - (i + .5) / 12); suma(s.der, (i + .5) / 12); suma(s.arr, (1 - (j + .5) / 16) ** 2);
    const w = Y ** 3; mx += (i / 5.5 - 1) * w; my += (1 - j / 7.5) * w; mw += w;
  }
  const m = o => o[3] ? [o[0] / o[3], o[1] / o[3], o[2] / o[3]] : [.25, .24, .22], Y = c => c[0] * .3 + c[1] * .6 + c[2] * .1;
  const tod = m(s.tod[3] ? s.tod : s.per), per = s.per[3] > 3 ? Y(m(s.per)) : Y(tod) * .4, lI = s.pI[1] ? s.pI[0] / s.pI[1] : 1, lD = s.pD[1] ? s.pD[0] / s.pD[1] : 1;
  const lado = lim((lD - lI) / (lD + lI + 1e-3) * 1.6, -.8, .8); // qué lado de ti está más claro
  return { izq: m(s.izq), der: m(s.der), arr: m(s.arr), tod, contra: lim(1.25 - per / (Y(tod) + .01) * 1.15, 0, 1), dir: [lim(mw ? mx / mw * .45 + lado : lado, -.9, .9), lim(.75 + (mw ? my / mw * .3 : 0), .5, 1), .75] };
}
