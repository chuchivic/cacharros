# Fase 0 · Elección de tecnología y coste medido

Banco: [`index.html`](../index.html) (`?bench=suite`). Datos crudos: [`fase0-rtx2060.json`](fase0-rtx2060.json). Medido en **RTX 2060** (Turing), Edge 159, **1600×1000**, `--disable-gpu-vsync --disable-frame-rate-limit --enable-webgpu-developer-features`, bucle libre (2 fotogramas en vuelo, render fuera de pantalla), timestamps de GPU por pasada. Cada cifra es la **mediana de 5 rondas × 60 fotogramas** tras 240 de calentamiento. Dos ejecuciones completas del banco coinciden (Normal 5,91 y 5,88 ms; Ligera 1,441 y 1,445 ms). Todos los ms son de GPU salvo que se diga otra cosa.

![Tablas del banco](img/fase0-tablas.png)

## Veredicto sobre el presupuesto

| Calidad | Partículas · rejilla | Simulación | Dibujado (SSF) | **Total fluido** | Presupuesto | Desviación |
|---|---|---|---|---|---|---|
| Ligera | 60k · 40×32×40 | 0,53 | 0,91 | **1,44 ms** | 0,5 ms | **2,9×** por encima |
| Normal | 200k · 64×48×64 | 1,72 | 4,14 | **5,88 ms** | 1,0 ms | **5,9×** por encima |
| Alta | 500k · 96×64×96 | 10,8 | 5,1 | **16,0 ms** | – | – |

**Con esta primera implementación el fluido no cabe en el presupuesto en ninguna calidad.** En una integrada (×4–6, **extrapolación, no medida**: este equipo solo tiene la RTX 2060) Normal costaría ~24–35 ms y Ligera ~6–9 ms.

## Dónde se va el tiempo (Normal, 200k)

| Pasada | ms | Cómo escala (medido) |
|---|---|---|
| P2G (atomics, 8 nodos MAC) | 0,40 | lineal hasta 200k (≈2 ns/partícula); a 400k sube a 1,46 (1,24 aislado); con la rejilla 96³ y 500k (acc 14,7 MB, más que la L2) llega a 4,5 ms |
| Rejilla (normalizar, tipos, paredes) | 0,14 | fija |
| Divergencia / proyección | 0,01 / 0,03 | fija |
| **Presión (Gauss-Seidel rojo-negro)** | **0,76** | **≈25 µs por iteración** (10 it. 0,26 · 20 it. 0,52 · 40 it. 1,03). En Ligera, 16 µs por iteración con ~4× menos nodos: está dominada por la latencia de los dispatches, no por el ancho de banda |
| G2P | 0,39 | 0,18 con el orden inicial secuencial (el P2G no mejora: 0,45 frente a 0,40): **ordenar partículas por celda ahorraría ~2× en G2P** |
| **SSF · profundidad + grosor** | **2,15 + 1,64** | lineal en partículas (50k 1,35 · 100k 2,35 · 200k 4,14 · 400k 7,72) y en píxeles (0,75× → 2,62 · 0,5× → 1,38) |
| SSF · filtro bilateral (2 pasadas) / sombreado | 0,27 / 0,07 | el radio apenas importa (4 taps 0,19 · 12 taps 0,35) |
| CPU (codificar + enviar, media) | 0,05 ms | despreciable |

A/B alternado (8 rondas × 60 fotogramas, A,B,A,B…): quitar el dibujado ahorra **3,79 ms** en Normal (5,50 → 1,70) y **0,81 ms** en Ligera (1,35 → 0,54); quitar la simulación ahorra 1,82 ms en Normal. Coincide con las sumas por pasada.

## Comparación de tecnologías

| Opción | Medido | Conclusión |
|---|---|---|
| **FLIP en rejilla MAC, WebGPU** | Simulación completa 1,72 ms (200k) | **Elegida.** Incompresible y la presión es lo que más margen de mejora tiene |
| MLS-MPM | Solo el P2G de 27 nodos: **0,80 ms frente a 0,37** de FLIP (2,1×; 1,63 frente a 1,24 a 400k). No medí su G2P ni su paso de rejilla | Descartada: solo su P2G cuesta 2× el de FLIP y para agua casi incompresible exige varios subpasos por fotograma (estimación mía: ≥2–3×) |
| SPH/PBF | **No medido** (Fase 0 reducida a petición del usuario) | Descartada por razonamiento, no por medida: búsqueda de vecinos + 3–4 iteraciones con ~40 vecinos por partícula, y más partículas para el mismo volumen |
| WebGL2 (FLIP o PBF) | No medido | Sin compute ni atomics: el scatter va con blending por rodajas. Fallback = el 2.5D de `oleaje` |
| Híbrido (alturas lejos, 3D cerca) | No aplica aún | Necesario: el coste del 3D es lineal en partículas, así que solo se paga donde hay interacción |
| Dibujado SSF | 4,14 ms sin optimizar | Elegido; su coste depende de píxeles × partículas dibujadas. Marching cubes y SDF necesitan construir geometría o un campo cada fotograma |

## Qué recortaría (estimaciones, **aún sin medir**; se miden en la Fase 1)

1. **Dibujar solo las partículas de superficie** (las de las celdas con vecino de aire; unas 10–20 % con 8 partículas/celda) con `drawIndirect`. Es el recorte más grande: el 92 % del dibujado son los dos splats.
2. **Grosor a 1/4 de resolución** y profundidad a 0,5–0,75×.
3. **Presión**: varias iteraciones por dispatch con memoria compartida (teselas con halo), o menos iteraciones, o una rejilla más gruesa.
4. **Ordenar partículas por celda** cada N fotogramas (G2P ~2× según lo medido; no ayuda al P2G).
5. Simular a 30 Hz con interpolación visual si el resto no basta.

Mi expectativa, a validar: con 1–3 en Normal se bajaría a ~2 ms en la 2060, es decir **2× el presupuesto**. Llegar a 1,0 ms probablemente exige ~60–100k partículas. Si prefieres 200k, el coste realista serían ~2 ms (~10 ms en integrada).

## Límites de esta fase (para no sobreinterpretar)

- Es un **FLIP afín por gradiente de velocidad** (no un APIC cuadrático), con avance de Euler y sin extrapolación de velocidades al aire.
- La física solo está validada **cualitativamente**: sin NaN, ninguna partícula fuera de la caja, la presa fluye y rebota y la piscina trepa por la pared. La frente de la presa va algo rezagada frente a la teoría (hay disipación); sin medida cuantitativa todavía.
- Sin ratón, sin espuma, sin cielo ni escenas finales (Fases 1 y siguientes).
- El aspecto ("arcilla", partículas visibles) se afina con el radio y el filtro en la Fase 1.

## Hallazgos de medición que condicionan el resto

- **Sin `--enable-webgpu-developer-features` los timestamps no sirven a esta escala**: salen cuantizados (~0,1 ms) y las pasadas cortas devuelven inicio = fin (todas las muestras de Ligera inválidas). Con el flag las repeticiones coinciden en ~1,5 %.
- El tiempo de pared por fotograma tiene un suelo de ~1 ms de coste fijo de envío y no resuelve efectos de 0,5 ms: hay que medir con timestamps.
- Un nombre mal escrito en `timestampWrites` (`beginningOfPassWriteIndex`, no `…PassIndex`) invalida el command buffer en silencio y devuelve ceros: hay que escuchar siempre `uncapturederror`.
- `performance.now()` está cuantizado a 0,1 ms: el CPU por fotograma se da como media.
