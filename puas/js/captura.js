// Vídeo en bucle: se guardan los primeros instantes y el final se funde con ellos,
// así el último fotograma cae justo donde empieza el primero.
export function descarga(blob, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }

export function grabaBucle(lz, engancha, di, DUR = 6, FUN = .9, FPS = 30) {
  return new Promise((ok, mal) => {
    if (!window.MediaRecorder || !lz.captureStream) return mal(new Error('sin MediaRecorder'));
    const tipo = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); if (!tipo) return mal(new Error('sin formato'));
    const k = Math.min(1, 1440 / Math.max(lz.width, lz.height)), c = document.createElement('canvas'); c.width = Math.round(lz.width * k / 2) * 2; c.height = Math.round(lz.height * k / 2) * 2; const x = c.getContext('2d');
    const copia = [], NF = Math.round(FUN * FPS); let t0 = 0, n = 0, rec = null, trozos = [], ultimo = -1, fin = false;
    x.drawImage(lz, 0, 0, c.width, c.height);
    engancha(t => {
      if (fin) return; if (!t0) t0 = t; const s = (t - t0) / 1000;
      // 1. de 0 a FUN se guardan fotogramas; 2. de FUN a DUR se graba; 3. de DUR a DUR+FUN se funde con lo guardado
      if (s < FUN) { const i = Math.floor(s * FPS); if (i !== ultimo && i < NF) { const b = document.createElement('canvas'); b.width = c.width; b.height = c.height; b.getContext('2d').drawImage(lz, 0, 0, c.width, c.height); copia[i] = b; ultimo = i; } di('Preparando el bucle…'); return; }
      if (!rec) { x.drawImage(lz, 0, 0, c.width, c.height); rec = new MediaRecorder(c.captureStream(FPS), { mimeType: tipo, videoBitsPerSecond: 16e6 }); rec.ondataavailable = e => e.data.size && trozos.push(e.data); rec.onerror = e => mal(e.error || e); rec.onstop = () => ok({ blob: new Blob(trozos, { type: tipo.split(';')[0] }), ext: /mp4/.test(tipo) ? 'mp4' : 'webm' }); rec.start(500); }
      x.globalAlpha = 1; x.drawImage(lz, 0, 0, c.width, c.height);
      // al acabar se espera un instante para que entre el último fotograma
      if (s >= DUR) { const a = Math.min(1, (s - DUR) / FUN); let i = Math.min(NF - 1, Math.floor((s - DUR) * FPS)); while (i > 0 && !copia[i]) i--; if (copia[i]) { x.globalAlpha = a * a * (3 - 2 * a); x.drawImage(copia[i], 0, 0); x.globalAlpha = 1; } if (s >= DUR + FUN) { fin = true; setTimeout(() => rec.stop(), 70); return; } }
      n++; di(`Grabando… ${Math.max(0, Math.ceil(DUR + FUN - s))}`);
    });
  });
}
