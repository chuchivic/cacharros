// Cámara simulada: sustituye getUserMedia por un lienzo con una de las fotos de ejemplo que se mueve por una trayectoria conocida,
// con ruido y desenfoque. Como se sabe dónde están las esquinas en cada instante, se puede medir retardo, error y temblor.
// window.__ruta(ms) → { x, y (píxeles), s (escala), a (giro en radianes) }
(() => {
  const W = window.__camW || 1080, H = window.__camH || 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), img = new Image(); img.src = window.__foto || 'ejemplos/monstruo.jpg';
  const gr = document.createElement('canvas'); gr.width = gr.height = 256; { const q = gr.getContext('2d'), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 20; } q.putImageData(d, 0, 0); }
  window.__apagada ??= false; window.__pedidas = 0; window.__ruta ||= t => ({ x: 26 * Math.sin(t / 700), y: 18 * Math.sin(t / 930), s: 1 + .02 * Math.sin(t / 1100), a: .02 * Math.sin(t / 1300) });
  const mat = t => { const r = window.__ruta(t), k = Math.max(W / img.width, W / img.width) * r.s, c = Math.cos(r.a) * k, s = Math.sin(r.a) * k; return [c, s, -s, c, W / 2 + r.x, H / 2 + r.y]; };
  window.__dondeEsta = (t, P) => { const m = mat(t); return P.map(([x, y]) => { const X = x - img.width / 2, Y = y - img.height / 2; return [m[0] * X + m[2] * Y + m[4], m[1] * X + m[3] * Y + m[5]]; }); };
  window.__pintados = []; const pinta = () => { const t = performance.now(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#23344f'; g.fillRect(0, 0, W, H); if (img.complete && img.width) { g.setTransform(...mat(t)); g.drawImage(img, -img.width / 2, -img.height / 2); } g.setTransform(1, 0, 0, 1, 0, 0); const o = Math.random() * 200, u = Math.random() * 200; g.setTransform(6, 0, 0, 6, 0, 0); g.drawImage(gr, -o * .3, -u * .3); window.__pintados.push(t); };
  const flujo = () => { const s = c.captureStream(0), p = s.getVideoTracks()[0]; pinta(); const id = setInterval(() => { if (p.readyState !== 'live') return clearInterval(id); pinta(); p.requestFrame ? p.requestFrame() : s.requestFrame(); }, 1000 / (window.__camFps || 30)); return s; };
  const md = navigator.mediaDevices || (Object.defineProperty(navigator, 'mediaDevices', { value: {} }), navigator.mediaDevices); md.getUserMedia = async () => { window.__pedidas++; if (window.__apagada) throw new DOMException('no', 'NotAllowedError'); return flujo(); };
})();
