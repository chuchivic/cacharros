// Cámara simulada: sustituye getUserMedia por un lienzo con una cara conocida (la Gioconda del repo)
// que se mueve por una trayectoria exacta. Como se sabe dónde está en cada instante, se puede medir el error.
// window.__ruta(ms) → {x,y,z} en cm respecto a la CÁMARA (x a la derecha de quien mira, y arriba, z distancia), o null (sin cara)
(() => {
  const W = 640, H = 480, F = .80 * W, IPD = 6.3;       // focal supuesta igual que la de la app en móvil
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const img = new Image(); img.src = window.__caraURL || '/gioconda-ascii/mona.jpg';
  const grano = document.createElement('canvas'); grano.width = grano.height = 256;
  { const q = grano.getContext('2d'), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = v; d.data[i+1] = Math.random()*255; d.data[i+2] = Math.random()*255; d.data[i+3] = 26; } q.putImageData(d, 0, 0); }
  window.__apagada = false; window.__retardoCam ??= 45;
  window.__ruta ||= t => ({ x: 9 * Math.sin(t / 900), y: -8 + 3 * Math.sin(t / 1300), z: 40 + 5 * Math.sin(t / 2100) });
  const pinta = () => {
    const p = window.__ruta(performance.now() - window.__retardoCam);
    g.fillStyle = '#6b6a62'; g.fillRect(0, 0, W, H);
    if (p && img.complete) {
      const px = F / p.z * IPD, s = px / 103, u = W/2 - p.x / p.z * F, v = H/2 - p.y / p.z * F;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, u - 432.5 * s, v - 331 * s, img.width * s, img.height * s);
    }
    g.drawImage(grano, -Math.random()*200, -Math.random()*200, 1024, 1024);
  };
  const flujo = () => { const s = c.captureStream(0), pista = s.getVideoTracks()[0]; pinta(); const id = setInterval(() => { if (pista.readyState !== 'live') return clearInterval(id); pinta(); pista.requestFrame ? pista.requestFrame() : s.requestFrame(); }, 1000 / (window.__camFps || 30)); return s; };
  const md = navigator.mediaDevices || (Object.defineProperty(navigator, 'mediaDevices', { value: {} }), navigator.mediaDevices);
  md.getUserMedia = async () => { window.__pedida = performance.now(); if (window.__apagada) throw new DOMException('no', 'NotAllowedError'); return flujo(); };
})();
