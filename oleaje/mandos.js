// Lo que se toca en Oleaje, igual en todas las versiones: los ajustes tras su botón (a la vista van siempre la versión, arriba, y el tiempo y la escena, abajo), la frase de cada escena, lo que asoma al jugar y qué se coge.
// No hay modos: decide lo que hay bajo el dedo. Cada versión lo contesta con su que(ev):
//   'agua' la toca · 'piscina' la mueve · 'borde' la inclina (solo Voxels) · 'vista' (cielo, roca, terraza) gira la cámara
//
// En cada página:   Mandos.monta({ el, que, bigWave })             → una vez, al arrancar
//                   Mandos.escena(nombre)                          → al cambiar de escena
//                   Mandos.usa()                                   → al soltar algo que se ha cogido
//                   Mandos.aviso(texto)                            → sale antes que la frase de la escena
//                   Mandos.caja(rayo, min, max, dentro, borde)     → 'agua', 'borde', 'piscina' o null, con el rayo en los ejes del vaso
//                   Mandos.dedos(mapa)                             → centro y separación de dos dedos
const Mandos = (() => {
  const $ = id => document.getElementById(id);
  const FRASE = {
    mar: ['Mete la mano en el agua.', 'Coge el cielo y miras alrededor.'],
    piscina: ['Coge la piscina y muévela de golpe.', 'También puedes meter la mano en el agua.'],
    rocas: ['Mete la mano en el agua.', 'Coge la roca y miras alrededor.']
  };
  // los dibujos de los tres tiempos: día, atardecer y tormenta
  const ICONO = {
    tarde: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1',
    ocaso: 'M6.5 16a5.5 5.5 0 0 1 11 0M2 16h20M6 20h12M12 4v4M4.5 9.5 6.6 11.6M19.5 9.5l-2.1 2.1',
    tormenta: 'M7 15H6.5a4 4 0 0 1-.3-8A6 6 0 0 1 17.7 8.2 3.4 3.4 0 0 1 17.5 15H16M13 12l-3 5h4l-3 5'
  };
  let actual = 'mar', usos = 0, avisa = '', T = 0;
  function frase(t, ms = 9000) { clearTimeout(T); $('hint').textContent = t; $('hint').classList.remove('used'); if (ms) T = setTimeout(() => $('hint').classList.add('used'), ms); }
  return {
    FRASE, frase,
    get usos() { return usos; },
    aviso(t) { avisa = t; },
    monta({ el, que, bigWave }) {
      const tg = $('toggle'), panel = $('panel');
      const abre = si => { panel.hidden = !si; tg.setAttribute('aria-expanded', si); tg.textContent = si ? 'Cerrar' : 'Ajustes'; };
      tg.addEventListener('click', () => abre(panel.hidden));
      el.addEventListener('pointerdown', () => abre(false));
      addEventListener('keydown', e => { if (e.key == 'Escape' && !panel.hidden) { abre(false); tg.focus(); } });
      el.addEventListener('pointermove', e => { if (e.pointerType == 'mouse') el.style.cursor = e.buttons ? 'grabbing' : que(e) == 'agua' ? 'pointer' : 'grab'; });
      $('wave').addEventListener('click', bigWave);
      document.querySelectorAll('#lights button').forEach(b => { b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONO[b.dataset.l] + '"/></svg>'; });
      if (new URLSearchParams(location.search).get('ui') == '0') { const s = document.createElement('style'); s.textContent = '#panel,#toggle,#fin,#hint,#versiones,#abajo{display:none!important}'; document.head.appendChild(s); }
    },
    escena(n) {
      actual = n; usos = 0;
      if (avisa) { frase(avisa, 0); avisa = ''; T = setTimeout(() => frase(FRASE[n][0], 0), 12000); } else frase(FRASE[n][0], 0);
    },
    usa() {
      if (++usos == 1) { $('hint').classList.add('used'); clearTimeout(T); T = setTimeout(() => frase(FRASE[actual][1]), 2500); }
      if (usos >= 2) $('fin').hidden = false;
    },
    // por dónde entra el rayo en el vaso: por arriba y por dentro es agua; por el borde o el muro, la piscina
    caja(r, min, max, dentro, borde = 0) {
      const p = r.intersectBox(new THREE.Box3(min, max), new THREE.Vector3()); if (!p) return null;
      if (p.y > max.y - 1e-3 && Math.abs(p.x) < dentro.x && Math.abs(p.z) < dentro.z) return 'agua';
      return borde && p.y > max.y - borde ? 'borde' : 'piscina';
    },
    dedos(m) { const [a, b] = [...m.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  };
})();
