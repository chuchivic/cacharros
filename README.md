# Oleaje realista

Simulador de agua en tiempo real en el navegador con **fluido 3D volumétrico** (WebGPU): el agua es un fluido de verdad (FLIP en rejilla de voxels, dibujado en espacio de pantalla), no un campo de alturas, de modo que las olas pueden romper, volcar y salpicar, y las gotas, el rocío y la espuma saldrán del mismo fluido. Todo en un `index.html`, sin compilación.

**Ver:** https://chuchivic.github.io/oleaje-realista/ (necesita un navegador con WebGPU: Edge o Chrome recientes)

Sucesor de [oleaje](https://github.com/chuchivic/oleaje), la versión 2.5D (aguas someras, three.js), que seguirá siendo el *fallback* para navegadores sin WebGPU.

## Estado: Fases 0, 1, 2 y 3 hechas (siguiente: Fase 4, rocas)

`index.html` es todavía el banco/prototipo. Por defecto muestra una rotura de presa con fluido 3D FLIP (ratón: arrastrar empuja, pulsar golpea), con medidor de GPU/CPU y resolución dinámica automática hacia 60 fps. **`?scene=piscina`** es la escena de la Fase 3: un vaso de cristal con agua que se **agita** (arrastrar con el ratón) y se **lanza** (soltarlo en movimiento) sobre un suelo, con la tecla **G** para la **ola gigante** y **R** para reiniciar.

| Fase | Qué se hizo | Resultado (RTX 2060, 1600×1000) |
|---|---|---|
| 0 · tecnología y coste | FLIP en rejilla MAC (WebGPU) + SSF; comparación con MLS-MPM, SPH y WebGL2 | Primera versión: Normal 5,9 ms y Ligera 1,44 ms de GPU, muy por encima del presupuesto. [docs/FASE0.md](docs/FASE0.md) |
| 1 · dentro del presupuesto | Solo partículas de superficie con `drawIndirect`, grosor a 1/4, presión por teselas en memoria compartida, orden de partículas por celda, ratón | Normal 6,3 → 1,46 ms, Ligera 2,1 → 0,58 ms (con la física aún rota, ver Fase 2). Datos: `docs/fase1-rtx2060.json` |
| 2 · física y presupuesto | Corregido un bug de gravedad (g efectiva ≈ 5 %), corrección de volumen, reescalado bilateral de la profundidad, resolución dinámica, paso fijo 1/60 s | **Normal** 120k partículas en 48×40×48 = **0,97 ms** (presupuesto 1,0); **Ligera** 40k en 32×24×32 = **0,48 ms** (0,5); **Alta** 500k en 96×64×96 = 3,5 ms |

| 3 · piscina (vaso) | Paredes como SDF (cono truncado, boca abierta), simulación en el sistema de referencia del vaso con gravedad efectiva `g − a` (agitar, lanzar y chocar sin mover paredes en la rejilla), derrame (partículas muertas), vaso de cristal, suelo con sombra y cielo en el sombreado, ola gigante por sacudida resonante | Vaso en reposo: **Normal** 109k partículas = **0,825 ms** (presupuesto 1,0); **Ligera** 28k = **0,397 ms** (0,5); **Alta** 355k = 2,19 ms. El mundo cuesta +0,043 ms. Datos: `docs/fase3-rtx2060.json` |

Física validada (`?bench=fis`, `docs/fase2-fisica-rtx2060.json`): presión hidrostática 1,00·g y volumen conservado (±0,6 %) con agua de hasta ~14-20 celdas de profundidad; con 30 celdas el solver no converge. Presa en canal: el frente va al 55-59 % de la distancia de Ritter (rms del perfil 12 %); tras la Fase 3 va al 60-64 % (rms 11 %): al anular también `gridOld` en las caras contra celdas sólidas desaparece un rozamiento artificial con la pared (comprobado: restituyendo el código antiguo salen exactamente las cifras de la Fase 2). El reposo en caja no cambia (pendiente 1,00·g).

Vaso (`?bench=pis`, Normal, medido): en reposo, pendiente de presión 1,00·g, 0 partículas en la pared y 0 muertas, energía residual ~0,4 celdas/s. **Caída libre:** el agua queda quieta respecto al vaso (v rms 0,04-0,4 celdas/s con g_ef = 0). **Aterrizaje desde 30 celdas (≈98 celdas/s):** chapoteo violento (v máx 189 celdas/s ≈ 3 celdas por paso), el 4,2 % del agua sale por la boca en Normal y el 9 % en Ligera. **Ola gigante** (3,2 periodos de sacudida resonante de ±3,5 celdas): la superficie sube hasta 20 celdas sobre el nivel de reposo (14 celdas de agua) sin derramar apenas.

Límites conocidos:
- Vaso: el cristal es analítico y simple, no hay refracción ni translucidez (Fase 6); la pared voxelizada se ve algo escalonada; el vaso solo se mueve en el plano z = 0 y no gira (no hay inercia rotacional); el choque con el suelo se reparte en 3 pasos y es muy violento por encima de ~100 celdas/s de caída (se limita la altura a la que la mano sube el vaso); el coste se midió con el agua asentada, no durante un chapoteo fuerte.
- El agua se ve «de arcilla»: la superficie y el borde con la pared salen rugosos y escalonados por las partículas y la rejilla (se afina en la Fase 6).
- La resolución dinámica solo se ha probado con carga sintética (el equipo solo tiene la RTX 2060; las cifras para gráfica integrada serían extrapolación).
- La escena `?scene=tanque` conserva la piscina antigua de las Fases 0-2 (solo para pruebas).

### Fases que faltan

4. Rocas (obstáculos voxelizados, entrada de olas desde el campo de alturas, absorción, acantilado, agua somera).
5. Mar abierto (campo de alturas lejos + parche 3D cerca, cielo, luces, tormenta, niebla).
6. Aspecto (espuma persistente, rocío, translucidez, reflejo del cielo, roca mojada; cáusticas y desenfoque de movimiento recortables).
7. Fallback WebGL2 con el 2.5D, prueba en móvil y documentación.

## Continuar en un chat nuevo

Pega esto en un chat nuevo de Claude Code (el repo ya contiene todo el contexto y las reglas de trabajo):

```text
Lee el repositorio /home/jesus/oleaje-realista (README.md, CLAUDE.md, docs/ y git log) y continúa con la siguiente fase pendiente.
```

## Parámetros de URL

`?scene=presa|piscina|tanque|reposo` · `?q=ligera|normal|alta` · `?t=<s>` (avanza la simulación y la congela) · `?n= ?gx= ?gy= ?gz= ?iters= ?scale= ?blur= ?az= ?el= ?w= ?h=` · vaso: `?depth= ?px= ?py= ?vx= ?vy= ?ola=<s> ?world=0|1` · `?bench=f1|fis|cnt|pis`. Lista completa (opciones de dibujado, presión, resolución dinámica…) en [CLAUDE.md](CLAUDE.md). Depuración: `window.__oleaje`.

Para medir con fiabilidad hay que lanzar Edge con `--disable-gpu-vsync --disable-frame-rate-limit --enable-webgpu-developer-features` (ver [CLAUDE.md](CLAUDE.md) y `tools/cdp.ps1`).
