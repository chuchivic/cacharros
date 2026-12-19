# Oleaje realista

Simulador de agua en tiempo real en el navegador con **fluido 3D volumétrico** (no un campo de alturas): las olas rompen, vuelcan y salpican, y las gotas, el rocío y la espuma salen del mismo fluido. Todo en un `index.html` sin compilación, desplegable en GitHub Pages (https://chuchivic.github.io/oleaje-realista/). Sucesor de https://github.com/chuchivic/oleaje (versión 2.5D con three.js r128, aguas someras).

## Reglas
- Interfaz, textos y mensajes de commit en español. Commits pequeños por fase.
- **No hacer push a `main` sin el visto bueno del usuario**: cada push despliega (`.github/workflows/pages.yml`). Excepción ya concedida: el usuario autorizó subir y desplegar al terminar la Fase 0.
- No decir que algo funciona sin haberlo medido. Si una técnica no cabe en el presupuesto, decirlo con datos.
- Todo en WSL (`/home/jesus/oleaje-realista`); Edge corre en Windows (PowerShell solo para lanzarlo).
- Tecnología: **WebGPU** (compute + render). Fallback WebGL2: la versión 2.5D de `oleaje` (decisión del plan; no se mantiene un segundo motor de fluido).
- WGSL: los literales enteros están permitidos, pero en cualquier GLSL del fallback: solo literales float en constructores (`vec3(0.0, 1.0, 0.0)`) y hashes sin `sin()`. En WGSL usar hashes enteros (PCG), sin senos.
- `timestampWrites` se escribe `beginningOfPassWriteIndex` / `endOfPassWriteIndex` (no `…PassIndex`: da command buffers inválidos y timestamps a 0 sin avisar). Escuchar siempre `uncapturederror`.
- **Nunca leer la GPU de forma síncrona.** Lecturas solo con `mapAsync` sobre un anillo de buffers de staging (los timestamps y las estadísticas ya lo hacen).

## Presupuesto y medición
- Presupuesto de GPU de la parte de fluido: **1 ms por fotograma en Normal y 0,5 ms en Ligera**, medido en la RTX 2060 (4-6× más rápida que una integrada), a **1600×1000** y con `--disable-gpu-vsync --disable-frame-rate-limit`.
- Para medir GPU se usa un **bucle libre** (2 fotogramas en vuelo, render a textura fuera de pantalla) y no rAF, para no depender del compositor ni del reloj de la GPU. (Con el canvas visible y los flags, rAF va a >300 fps; con el canvas en `display:none` se quedaba en ~58.)
- Medir con **medianas de varias rondas alternando A/B** (con y sin el efecto); el banco ya lo hace (`?bench=f1`). Resultados de la Fase 0 en `docs/FASE0.md`.
- **Los totales por fotograma son la media, no la mediana** (`m_frame`, `m_sim`…): una pasada periódica (la ordenación cada N pasos) no aparece en la mediana. Un A/B alternado no sirve para medir el beneficio de ordenar (el estado ordenado persiste entre brazos): ahí se comparan casos separados.
- Con partículas ordenadas por celda, las **primeras N no son una muestra**: `stats()` lee todas las partículas.
- **`--enable-webgpu-developer-features` es obligatorio para medir** (verificado): sin él los timestamps se cuantizan (~0,1 ms) y las pasadas cortas salen inicio = fin, así que no se puede medir 0,5–1 ms. Solo afecta al banco; la página desplegada no lo necesita. El tiempo de pared no lo sustituye (suelo de ~1 ms por fotograma).
- `performance.now()` está cuantizado a 0,1 ms: el CPU por fotograma se da como media.

## Probar
- Servidor: `python3 -m http.server 8000` en la carpeta del repo → `http://localhost:8000/`.
- Banco CDP: `powershell -File tools\cdp.ps1 -Url "http://localhost:8000/?bench=f1" -NoVsync -Flags '--enable-webgpu-developer-features' -Steps "waitfor 1500000 window.__oleaje.done ;; save C:\ruta\res.json JSON.stringify(window.__oleaje.result)"` (ver cabecera de `tools/cdp.ps1`; `?bench=f1` tarda ~12 min; partes sueltas: `?bench=ladder|press|sort|final|extra`). Ejecutar `cdp.ps1` desde `\\wsl.localhost\Debian\home\jesus\oleaje-realista`.
- Parámetros de URL reproducibles: `?scene=presa|piscina`, `?v0=<velocidad inicial de la piscina, 0 = reposo>`, `?q=ligera|normal|alta`, `?t=<segundos de simulación>` (congela la simulación), `?n= ?gx= ?gy= ?gz= ?iters= ?scale= ?blur= ?az= ?el= ?w= ?h=`. Opciones de la Fase 1 (todas conmutables en caliente): `?surf=0|1` (solo partículas de superficie), `?flat=0|1` (profundidad sin frag_depth), `?tsc=` (escala del grosor), `?tsub=` (1 de cada N partículas en el grosor), `?pm=glob|coef|tile` (`?td=` dispatches × `?tk=` iteraciones locales por dispatch; `?iters=` en glob/coef), `?sortN=` (orden por celda cada N pasos, 0 = no), `?mouse=0|1`.
- Depuración: `window.__oleaje` (`cfg`, `S`, `result`, `errors`, `run(n)`, `stats()` —energía, frente, fracción de superficie y divergencia tras proyectar—, `build(mkCfg({...}))`, `pause` para parar el bucle de la vista, `mouse` = `{x,y,b,on}` en píxeles del canvas, `abTest`, `benchCase`).
- El equipo solo tiene la RTX 2060 (sin gráfica integrada): las cifras para integrada son extrapolación (×4-6), no medidas.
