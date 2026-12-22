// Rastreador de cara. Se usa de dos formas con el mismo código:
//  · como Worker clásico (lo normal: no roba tiempo al dibujo)
//  · como <script> en la página, si el navegador no sabe hacer WebGL dentro de un Worker (Safari < 17)
// Todo es local: el modelo y el WebAssembly están en ../vendor/mediapipe.
(() => {
  const enWorker = typeof importScripts === 'function' && typeof document === 'undefined';
  const raiz = enWorker ? new URL('../vendor/mediapipe/', self.__base || self.location.href).href
                        : new URL('../vendor/mediapipe/', document.currentScript.src).href;

  class Rastreador {
    async iniciar(delegado = 'CPU') {
      const { FaceLandmarker } = self.exports;
      this.delegado = delegado;
      const nuevo = await FaceLandmarker.createFromOptions(
        { wasmLoaderPath: raiz + 'vision_wasm_internal.js', wasmBinaryPath: raiz + 'vision_wasm_internal.wasm' },
        {
          baseOptions: { modelAssetPath: raiz + 'face_landmarker.task', delegate: delegado },
          runningMode: 'VIDEO',
          numFaces: 1,
          minFaceDetectionConfidence: .5, minFacePresenceConfidence: .5, minTrackingConfidence: .5,
          outputFaceBlendshapes: false, outputFacialTransformationMatrixes: false,
        });
      this.modelo?.close(); this.modelo = nuevo; this.ultimo = 0;
    }
    // Devuelve Float32Array [x,y,z]×478 en coordenadas 0…1 de la imagen, o null si no hay cara.
    detectar(imagen, t) {
      t = Math.max(this.ultimo + 1, Math.round(t)); this.ultimo = t;
      const r = this.modelo.detectForVideo(imagen, t).faceLandmarks[0];
      if (!r || r.length < 478) return null;
      const p = new Float32Array(478 * 3);
      for (let i = 0; i < 478; i++) { p[i*3] = r[i].x; p[i*3+1] = r[i].y; p[i*3+2] = r[i].z; }
      return p;
    }
  }

  if (!enWorker) { self.TragoRastreador = Rastreador; return; }

  self.exports = {};
  importScripts(raiz + 'vision_bundle.js');
  const r = new Rastreador();
  self.onmessage = async ({ data: m }) => {
    try {
      if (m.tipo === 'iniciar') {
        if (typeof OffscreenCanvas === 'undefined' || !new OffscreenCanvas(1, 1).getContext('webgl2')) throw Error('sin WebGL2 en Worker');
        await r.iniciar(m.delegado);
        self.postMessage({ tipo: 'listo', delegado: r.delegado });
      } else if (m.tipo === 'cuadro') {
        const t0 = performance.now();
        const w = m.img.displayWidth || m.img.width, h = m.img.displayHeight || m.img.height;
        let p = null;
        try { p = r.detectar(m.img, m.t); } finally { m.img.close?.(); }
        self.postMessage({ tipo: 'cara', t: m.t, w, h, p, ms: performance.now() - t0 }, p ? [p.buffer] : []);
      }
    } catch (e) { self.postMessage({ tipo: 'error', en: m.tipo, mensaje: String(e?.message || e) }); }
  };
})();
