// Los 478 puntos de la cara. Mismo código como Worker (lo normal) o como <script> (Safari antiguo). Todo local: ../vendor/mediapipe.
// Dos detalles que importan:
//  · numFaces = 2: con una sola cara MediaPipe suaviza por su cuenta, retrasa las cejas y se come los gestos pequeños.
//  · recorte cuadrado: con imagen apaisada coloca mal los puntos en cuanto inclinas la cabeza.
(() => {
  const enWorker = typeof importScripts === 'function' && typeof document === 'undefined';
  const raiz = enWorker ? new URL('../vendor/mediapipe/', self.__base || self.location.href).href : new URL('../vendor/mediapipe/', document.currentScript.src).href;
  class Rastreador {
    async iniciar(delegado = 'CPU') {
      const { FaceLandmarker } = self.exports;
      const nuevo = await FaceLandmarker.createFromOptions({ wasmLoaderPath: raiz + 'vision_wasm_internal.js', wasmBinaryPath: raiz + 'vision_wasm_internal.wasm' },
        { baseOptions: { modelAssetPath: raiz + 'face_landmarker.task', delegate: delegado }, runningMode: 'VIDEO', numFaces: 2, minFaceDetectionConfidence: .5, minFacePresenceConfidence: .5, minTrackingConfidence: .5, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: false });
      this.modelo?.close(); this.modelo = nuevo; this.ultimo = 0; this.delegado = delegado;
    }
    // img: recorte cuadrado de lado l que empieza en (ox, oy) de una imagen W×H. Devuelve puntos 0…1 de la imagen entera.
    detectar(img, t, { ox, oy, l, W, H }) {
      t = Math.max(this.ultimo + 1, Math.round(t)); this.ultimo = t; const r = this.modelo.detectForVideo(img, t); let mejor = -1, tam = 0;
      r.faceLandmarks.forEach((f, i) => { if (f.length < 478) return; const d = Math.hypot(f[10].x - f[152].x, f[10].y - f[152].y); if (d > tam) { tam = d; mejor = i; } }); if (mejor < 0) return null;
      const f = r.faceLandmarks[mejor], p = new Float32Array(478 * 3); for (let i = 0; i < 478; i++) { p[i*3] = (f[i].x * l + ox) / W; p[i*3+1] = (f[i].y * l + oy) / H; p[i*3+2] = f[i].z * l / W; }
      const bs = {}; for (const c of r.faceBlendshapes[mejor]?.categories || []) bs[c.categoryName] = c.score; return { p, bs };
    }
  }
  if (!enWorker) { self.NadieRastreador = Rastreador; return; }
  self.exports = {}; importScripts(raiz + 'vision_bundle.js'); const r = new Rastreador();
  self.onmessage = async ({ data: m }) => {
    try {
      if (m.tipo === 'iniciar') { if (typeof OffscreenCanvas === 'undefined' || !new OffscreenCanvas(1, 1).getContext('webgl2')) throw Error('sin WebGL2 en Worker'); await r.iniciar(m.delegado); self.postMessage({ tipo: 'listo', delegado: r.delegado }); }
      else if (m.tipo === 'cuadro') { const t0 = performance.now(); let d = null; try { d = r.detectar(m.img, m.t, m.rec); } finally { m.img.close?.(); } self.postMessage({ tipo: 'cara', t: m.t, rec: m.rec, p: d?.p || null, bs: d?.bs, ms: performance.now() - t0, n: m.n }, d ? [d.p.buffer] : []); }
    } catch (e) { self.postMessage({ tipo: 'error', en: m.tipo, mensaje: String(e?.message || e) }); }
  };
})();
