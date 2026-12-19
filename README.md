# Oleaje realista

Simulador de agua en tiempo real en el navegador con **fluido 3D volumétrico** (WebGPU): el agua es un fluido de verdad (FLIP en rejilla de voxels, dibujado en espacio de pantalla), no un campo de alturas, de modo que las olas pueden romper, volcar y salpicar, y las gotas, el rocío y la espuma saldrán del mismo fluido. Todo en un `index.html`, sin compilación.

**Ver:** https://chuchivic.github.io/oleaje-realista/ (necesita un navegador con WebGPU: Edge o Chrome recientes)

Sucesor de [oleaje](https://github.com/chuchivic/oleaje), la versión 2.5D (aguas someras, three.js), que seguirá siendo el *fallback* para navegadores sin WebGPU.

## Estado: Fases 0, 1, 2, 3 y 4 hechas (siguiente: Fase 5, mar abierto)

`index.html` es todavía el banco/prototipo. Por defecto muestra una rotura de presa con fluido 3D FLIP (ratón: arrastrar empuja, pulsar golpea), con medidor de GPU/CPU y resolución dinámica automática hacia 60 fps. **`?scene=piscina`** es la escena de la Fase 3: un vaso de cristal con agua que se **agita** (arrastrar con el ratón) y se **lanza** (soltarlo en movimiento) sobre un suelo, con la tecla **G** para la **ola gigante** y **R** para reiniciar. **`?scene=costa`** es la escena de la Fase 4: un pistón genera olas que remontan un talud, rompen sobre una plataforma de callaos y chocan contra un acantilado (`?hw=` altura de ola en celdas, 0 = sin olas; `?per=` periodo; `?sig=` esponja).

![costa, t = 9 s](docs/img/costa-t9.png)

| Fase | Qué se hizo | Resultado (RTX 2060, 1600×1000) |
|---|---|---|
| 0 · tecnología y coste | FLIP en rejilla MAC (WebGPU) + SSF; comparación con MLS-MPM, SPH y WebGL2 | Primera versión: Normal 5,9 ms y Ligera 1,44 ms de GPU, muy por encima del presupuesto. [docs/FASE0.md](docs/FASE0.md) |
| 1 · dentro del presupuesto | Solo partículas de superficie con `drawIndirect`, grosor a 1/4, presión por teselas en memoria compartida, orden de partículas por celda, ratón | Normal 6,3 → 1,46 ms, Ligera 2,1 → 0,58 ms (con la física aún rota, ver Fase 2). Datos: `docs/fase1-rtx2060.json` |
| 2 · física y presupuesto | Corregido un bug de gravedad (g efectiva ≈ 5 %), corrección de volumen, reescalado bilateral de la profundidad, resolución dinámica, paso fijo 1/60 s | **Normal** 120k partículas en 48×40×48 = **0,97 ms** (presupuesto 1,0); **Ligera** 40k en 32×24×32 = **0,48 ms** (0,5); **Alta** 500k en 96×64×96 = 3,5 ms |

| 3 · piscina (vaso) | Paredes como SDF (cono truncado, boca abierta), simulación en el sistema de referencia del vaso con gravedad efectiva `g − a` (agitar, lanzar y chocar sin mover paredes en la rejilla), derrame (partículas muertas), vaso de cristal, suelo con sombra y cielo en el sombreado, ola gigante por sacudida resonante | Vaso en reposo: **Normal** 109k partículas = **0,825 ms** (presupuesto 1,0); **Ligera** 28k = **0,397 ms** (0,5); **Alta** 355k = 2,19 ms. El mundo cuesta +0,043 ms. Datos: `docs/fase3-rtx2060.json` |

| 4 · rocas (costa) | Terreno como campo de alturas bilineal (celdas sólidas por el centro de celda; las partículas colisionan con la superficie continua, margen 0,05), dibujado marchando rayos en el sombreado (roca oscura con puntos claros y franja mojada, corte lateral), pistón generador de olas con teoría lineal (dispersión + carrera) que mueve las caras de la rejilla, esponja de amortiguamiento en plataforma y acantilado | Costa en reposo: pendiente de presión **1,00·g**, 0 partículas dentro del terreno, 0 muertas. Ola generada: **4,3-4,4 celdas** con 4 pedidas (Normal) y **2,9-3,0** con 3 (Ligera). Coste con olas: **Normal** 104k partículas en 96×36×24 = **0,951 ms** (presupuesto 1,0); **Ligera** 34k en 64×30×16 = **0,528 ms** (presupuesto 0,5: **se pasa un 6 %**); **Alta** 301k en 144×52×36 = 2,10 ms. El terreno y el cielo cuestan +0,12 / +0,11 ms. Datos: `docs/fase4-rtx2060.json` |

Física validada (`?bench=fis`, `docs/fase2-fisica-rtx2060.json`): presión hidrostática 1,00·g y volumen conservado (±0,6 %) con agua de hasta ~14-20 celdas de profundidad; con 30 celdas el solver no converge. Presa en canal: el frente va al 55-59 % de la distancia de Ritter (rms del perfil 12 %); tras la Fase 3 va al 60-64 % (rms 11 %): al anular también `gridOld` en las caras contra celdas sólidas desaparece un rozamiento artificial con la pared (comprobado: restituyendo el código antiguo salen exactamente las cifras de la Fase 2). El reposo en caja no cambia (pendiente 1,00·g).

Vaso (`?bench=pis`, Normal, medido): en reposo, pendiente de presión 1,00·g, 0 partículas en la pared y 0 muertas, energía residual ~0,4 celdas/s. **Caída libre:** el agua queda quieta respecto al vaso (v rms 0,04-0,4 celdas/s con g_ef = 0). **Aterrizaje desde 30 celdas (≈98 celdas/s):** chapoteo violento (v máx 189 celdas/s ≈ 3 celdas por paso), el 4,2 % del agua sale por la boca en Normal y el 9 % en Ligera. **Ola gigante** (3,2 periodos de sacudida resonante de ±3,5 celdas): la superficie sube hasta 20 celdas sobre el nivel de reposo (14 celdas de agua) sin derramar apenas.

Costa (`?bench=cos`, medido, RTX 2060, 1600×1000): ver `docs/fase4-rtx2060.json`. Reposo sobre el terreno en las tres calidades: pendiente de presión 1,00 / 1,00 / 1,00 (Normal/Ligera/Alta) a t = 8 s, 0 partículas dentro del terreno. La ola del pistón sale un 9 % más alta de lo pedido en Normal y un 2 % más baja en Ligera (ventana limpia, antes de la primera reflexión). El choque contra el acantilado levanta el agua hasta la cota de la meseta (22 celdas en Normal, 15 de nivel) y **no la desborda** (0 partículas sobre la meseta); velocidad máxima de partícula 50 celdas/s. El coste se midió con las olas activas (t ≈ 4-8 s).

Límites conocidos:
- Costa: **la esponja no reduce medible la amplitud de las olas reflejadas** en las sondas (4,3 con y 4,3-4,5 sin esponja en Normal, resultados mezclados en Ligera); sí rebaja el choque (salpicadura máxima 22 frente a 28,5 celdas y velocidad máxima 50 frente a 64 sin ella). El pistón es una pared que refleja lo que vuelve (sin absorción activa). El terreno es un campo de alturas: sin voladizos ni cuevas. Ligera se pasa del presupuesto un 6 % (y el terreno solo explica 0,11 ms). Aspecto sin hacer (Fase 6): el agua sigue «de arcilla», sin espuma ni rocío (las fotos de referencia son agua blanca y salpicada sobre roca volcánica), roca lisa, sin cielo/mar alrededor (el bloque de costa flota como diorama con las caras de corte a la vista). La resolución dinámica no se ha probado en esta escena. La entrada de olas es un pistón analítico, aún no el campo de alturas de la Fase 5.
- Vaso: el cristal es analítico y simple, no hay refracción ni translucidez (Fase 6); la pared voxelizada se ve algo escalonada; el vaso solo se mueve en el plano z = 0 y no gira (no hay inercia rotacional); el choque con el suelo se reparte en 3 pasos y es muy violento por encima de ~100 celdas/s de caída (se limita la altura a la que la mano sube el vaso); el coste se midió con el agua asentada, no durante un chapoteo fuerte.
- El agua se ve «de arcilla»: la superficie y el borde con la pared salen rugosos y escalonados por las partículas y la rejilla (se afina en la Fase 6).
- La resolución dinámica solo se ha probado con carga sintética (el equipo solo tiene la RTX 2060; las cifras para gráfica integrada serían extrapolación).
- La escena `?scene=tanque` conserva la piscina antigua de las Fases 0-2 (solo para pruebas).

### Fases que faltan

5. Mar abierto (campo de alturas lejos + parche 3D cerca, cielo, luces, tormenta, niebla; sustituye el pistón por la entrada de olas desde el campo de alturas y revisa la absorción).
6. Aspecto (espuma persistente, rocío, translucidez, reflejo del cielo, roca mojada; cáusticas y desenfoque de movimiento recortables).
7. Fallback WebGL2 con el 2.5D, prueba en móvil y documentación.

## Continuar en un chat nuevo

Pega esto en un chat nuevo de Claude Code (el repo ya contiene todo el contexto y las reglas de trabajo):

```text
Lee el repositorio /home/jesus/oleaje-realista (README.md, CLAUDE.md, docs/ y git log) y continúa con la siguiente fase pendiente.
```

## Parámetros de URL

`?scene=presa|piscina|tanque|reposo` · `?q=ligera|normal|alta` · `?t=<s>` (avanza la simulación y la congela) · `?n= ?gx= ?gy= ?gz= ?iters= ?scale= ?blur= ?az= ?el= ?w= ?h=` · vaso: `?depth= ?px= ?py= ?vx= ?vy= ?ola=<s> ?world=0|1` · `?bench=f1|fis|cnt|pis|cos` · costa: `?hw= ?per= ?sig= ?wl=`. Lista completa (opciones de dibujado, presión, resolución dinámica…) en [CLAUDE.md](CLAUDE.md). Depuración: `window.__oleaje`.

Para medir con fiabilidad hay que lanzar Edge con `--disable-gpu-vsync --disable-frame-rate-limit --enable-webgpu-developer-features` (ver [CLAUDE.md](CLAUDE.md) y `tools/cdp.ps1`).
