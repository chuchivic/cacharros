# Oleaje realista

Simulador de agua en tiempo real en el navegador con **fluido 3D volumétrico** (WebGPU): el agua es un fluido de verdad (FLIP en rejilla de voxels, dibujado en espacio de pantalla), no un campo de alturas, de modo que las olas pueden romper, volcar y salpicar, y las gotas, el rocío y la espuma saldrán del mismo fluido. Todo en un `index.html`, sin compilación.

**Ver:** https://chuchivic.github.io/oleaje-realista/ (necesita un navegador con WebGPU: Edge o Chrome recientes)

Sucesor de [oleaje](https://github.com/chuchivic/oleaje), la versión 2.5D (aguas someras, three.js), que seguirá siendo el *fallback* para navegadores sin WebGPU.

## Estado: Fase 0 (elección de tecnología y coste medido)

La página muestra una rotura de presa / piscina con fluido 3D FLIP (200.000 partículas por defecto) y un medidor de GPU por pasada. **▶ ejecutar el banco completo** corre en *tu* GPU los microbenchmarks (desglose por pasada, barridos de partículas, rejilla, presión y resolución del dibujado, P2G de FLIP frente a MLS-MPM y A/B alternado).

Resultado en una RTX 2060, 1600×1000: **Normal (200k) 5,9 ms y Ligera (60k) 1,44 ms de GPU, frente a un presupuesto de 1 ms y 0,5 ms**. Informe completo, comparación de tecnologías y qué recortar: [docs/FASE0.md](docs/FASE0.md).

## Parámetros de URL

`?scene=presa|piscina` · `?q=ligera|normal|alta` · `?t=<s>` (avanza la simulación y la congela) · `?n= ?gx= ?gy= ?gz= ?iters= ?scale= ?blur= ?az= ?el= ?w= ?h=` · `?bench=suite|ab`. Depuración: `window.__oleaje`.

Para medir con fiabilidad hay que lanzar Edge con `--disable-gpu-vsync --disable-frame-rate-limit --enable-webgpu-developer-features` (ver [CLAUDE.md](CLAUDE.md) y `tools/cdp.ps1`).
