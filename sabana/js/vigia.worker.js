// Mira cada imagen de la cámara y devuelve los 33 puntos del cuerpo y la distancia de cada celda al borde de la silueta.
// Vale como Worker clásico (lo normal: no roba tiempo al dibujo) y como <script>, donde el Worker no puede (Safari < 17).
// Todo es local: ../vendor.
(() => {
  const enWorker = typeof importScripts === 'function' && typeof document === 'undefined';
  const raiz = new URL('../vendor/', enWorker ? self.__base || self.location.href : document.currentScript.src).href;

  // Distancia con signo al borde (dentro positiva), en celdas. Dos pasadas de chaflán y un suavizado.
  function distancias(m, w, h) {
    const n = w * h, a = new Float32Array(n), b = new Float32Array(n), G = 1e4;
    for (let k = 0; k < n; k++) { const c = m[k]; a[k] = c > .5 ? (c < .95 ? c - .5 : G) : 0; b[k] = c > .5 ? 0 : (c > .05 ? .5 - c : G); }
    const pasa = d => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; let v = d[k]; if (i && d[k - 1] + 1 < v) v = d[k - 1] + 1; if (j) { const u = k - w; if (d[u] + 1 < v) v = d[u] + 1; if (i && d[u - 1] + 1.414 < v) v = d[u - 1] + 1.414; if (i < w - 1 && d[u + 1] + 1.414 < v) v = d[u + 1] + 1.414; } d[k] = v; }
      for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const k = j * w + i; let v = d[k]; if (i < w - 1 && d[k + 1] + 1 < v) v = d[k + 1] + 1; if (j < h - 1) { const u = k + w; if (d[u] + 1 < v) v = d[u] + 1; if (i && d[u - 1] + 1.414 < v) v = d[u - 1] + 1.414; if (i < w - 1 && d[u + 1] + 1.414 < v) v = d[u + 1] + 1.414; } d[k] = v; }
    };
    pasa(a); pasa(b);
    for (let k = 0; k < n; k++) a[k] = Math.max(-40, Math.min(40, a[k] - b[k]));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { // suaviza el escalón de las celdas
      const i0 = i ? i - 1 : 0, i1 = i < w - 1 ? i + 1 : i, j0 = (j ? j - 1 : 0) * w, j1 = (j < h - 1 ? j + 1 : j) * w, J = j * w;
      b[J + i] = (a[J + i] * 4 + (a[J + i0] + a[J + i1] + a[j0 + i] + a[j1 + i]) * 2 + a[j0 + i0] + a[j0 + i1] + a[j1 + i0] + a[j1 + i1]) / 16;
    }
    return b;
  }

  class Vigia {
    async prepara(delegate) {
      const { PoseLandmarker } = self.exports;
      this.modelo = await PoseLandmarker.createFromOptions({ wasmLoaderPath: raiz + 'mediapipe/vision_wasm_internal.js', wasmBinaryPath: raiz + 'mediapipe/vision_wasm_internal.wasm' },
        { baseOptions: { modelAssetPath: raiz + 'modelo/pose_landmarker_lite.task', delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minPosePresenceConfidence: .5, minTrackingConfidence: .5, outputSegmentationMasks: true });
      this.ultimo = 0; this.delegado = delegate;
    }
    mira(img, t) {
      t = this.ultimo = Math.max(this.ultimo + 1, Math.round(t)); let s = { p: null, d: null, w: 0, h: 0 };
      this.modelo.detectForVideo(img, t, r => {
        const q = r.landmarks[0]; if (!q) return; const p = s.p = new Float32Array(33 * 4);
        for (let i = 0; i < 33; i++) { p[i * 4] = q[i].x; p[i * 4 + 1] = q[i].y; p[i * 4 + 2] = q[i].z; p[i * 4 + 3] = q[i].visibility ?? 1; }
        const m = r.segmentationMasks?.[0]; if (!m) return;
        const f = m.getAsFloat32Array(), W = m.width, H = m.height, e = Math.max(1, Math.round(Math.max(W, H) / 160)), w = Math.floor(W / e), h = Math.floor(H / e), g = new Float32Array(w * h);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = 0; for (let y = 0; y < e; y++) for (let x = 0; x < e; x++) v += f[(j * e + y) * W + i * e + x]; g[j * w + i] = v / (e * e); }
        s.d = distancias(g, w, h); s.w = w; s.h = h;
      });
      return s;
    }
  }
  if (!enWorker) { self.Vigia = Vigia; return; }
  self.exports = {}; importScripts(raiz + 'mediapipe/vision_bundle.js');
  const v = new Vigia();
  self.onmessage = async ({ data: m }) => {
    try {
      if (m.que === 'prepara') {
        if (typeof OffscreenCanvas === 'undefined' || !new OffscreenCanvas(1, 1).getContext('webgl2')) throw Error('sin WebGL2 en Worker');
        await v.prepara(m.delegado); self.postMessage({ que: 'listo' });
      } else { const t0 = performance.now(); let s; try { s = v.mira(m.img, m.t); } finally { m.img.close(); } self.postMessage({ que: 'visto', t: m.t, ms: performance.now() - t0, ...s }, [s.p?.buffer, s.d?.buffer].filter(Boolean)); }
    } catch (e) { self.postMessage({ que: 'error', de: m.que, dice: String(e?.message || e) }); }
  };
})();
