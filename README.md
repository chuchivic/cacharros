# Oleaje realista

Simulador de agua en tiempo real en el navegador con **fluido 3D volumétrico** (WebGPU): el agua es un fluido de verdad (FLIP en rejilla de voxels, dibujado en espacio de pantalla), no un campo de alturas, de modo que las olas pueden romper, volcar y salpicar, y las gotas, el rocío y la espuma saldrán del mismo fluido. Todo en un `index.html`, sin compilación.

**Ver:** https://chuchivic.github.io/oleaje-realista/ (necesita un navegador con WebGPU: Edge o Chrome recientes)

Sucesor de [oleaje](https://github.com/chuchivic/oleaje), la versión 2.5D (aguas someras, three.js), que seguirá siendo el *fallback* para navegadores sin WebGPU.

## Estado: Fases 0, 1 y 2 hechas (la 3, piscina, en curso)

`index.html` es todavía el banco/prototipo: una rotura de presa (o una piscina de prueba provisional) con fluido 3D FLIP, ratón (arrastrar empuja, pulsar golpea), medidor de GPU/CPU y resolución dinámica automática hacia 60 fps.

| Fase | Qué se hizo | Resultado (RTX 2060, 1600×1000) |
|---|---|---|
| 0 · tecnología y coste | FLIP en rejilla MAC (WebGPU) + SSF; comparación con MLS-MPM, SPH y WebGL2 | Primera versión: Normal 5,9 ms y Ligera 1,44 ms de GPU, muy por encima del presupuesto. [docs/FASE0.md](docs/FASE0.md) |
| 1 · dentro del presupuesto | Solo partículas de superficie con `drawIndirect`, grosor a 1/4, presión por teselas en memoria compartida, orden de partículas por celda, ratón | Normal 6,3 → 1,46 ms, Ligera 2,1 → 0,58 ms (con la física aún rota, ver Fase 2). Datos: `docs/fase1-rtx2060.json` |
| 2 · física y presupuesto | Corregido un bug de gravedad (g efectiva ≈ 5 %), corrección de volumen, reescalado bilateral de la profundidad, resolución dinámica, paso fijo 1/60 s | **Normal** 120k partículas en 48×40×48 = **0,97 ms** (presupuesto 1,0); **Ligera** 40k en 32×24×32 = **0,48 ms** (0,5); **Alta** 500k en 96×64×96 = 3,5 ms |

Física validada (`?bench=fis`, `docs/fase2-fisica-rtx2060.json`): presión hidrostática 1,00·g y volumen conservado (±0,6 %) con agua de hasta ~14-20 celdas de profundidad; con 30 celdas el solver no converge. Presa en canal: el frente va al 55-59 % de la distancia de Ritter (rms del perfil 12 %).

Límites conocidos: la piscina de prueba (`?scene=piscina`) es provisional (7 celdas de profundidad) y la resolución dinámica solo se ha probado con carga sintética (el equipo solo tiene la RTX 2060; las cifras para gráfica integrada serían extrapolación).

### Fases que faltan

3. Piscina (vaso que se agita y se lanza, ola gigante, paredes como SDF).
4. Rocas (obstáculos voxelizados, entrada de olas desde el campo de alturas, absorción, acantilado, agua somera).
5. Mar abierto (campo de alturas lejos + parche 3D cerca, cielo, luces, tormenta, niebla).
6. Aspecto (espuma persistente, rocío, translucidez, reflejo del cielo, roca mojada; cáusticas y desenfoque de movimiento recortables).
7. Fallback WebGL2 con el 2.5D, prueba en móvil y documentación.

## Parámetros de URL

`?scene=presa|piscina` · `?q=ligera|normal|alta` · `?t=<s>` (avanza la simulación y la congela) · `?n= ?gx= ?gy= ?gz= ?iters= ?scale= ?blur= ?az= ?el= ?w= ?h=` · `?bench=f1|fis|cnt`. Lista completa (opciones de dibujado, presión, resolución dinámica…) en [CLAUDE.md](CLAUDE.md). Depuración: `window.__oleaje`.

Para medir con fiabilidad hay que lanzar Edge con `--disable-gpu-vsync --disable-frame-rate-limit --enable-webgpu-developer-features` (ver [CLAUDE.md](CLAUDE.md) y `tools/cdp.ps1`).
