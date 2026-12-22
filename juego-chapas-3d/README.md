# Chapas 3D 🏁

Juego de chapas en 3D con three.js: **arrastras el ratón, aparece una flecha con la fuerza y
la dirección del tiro, y sueltas**. Mete la chapa en el agujero del final de una **pista larga
nueva en cada partida**, mientras suena una **música ambiental relajante** de fondo.

![vista](https://img.shields.io/badge/three.js-r160-blue)

## Controles

| Acción | Resultado |
| --- | --- |
| Pulsar y arrastrar | Apunta: la flecha crece y pasa de verde a rojo según la fuerza |
| Soltar | Dispara la chapa en la dirección arrastrada |
| Botón **♪** | Silencia o vuelve a poner la música (se recuerda entre partidas) |
| Botón **Pista nueva** | Pista aleatoria nueva, chapa al inicio y contador a 0 |

* Cada partida tiene un **trazado distinto en 3D**: rectas, curvas peraltadas, colinas
  (desniveles), rampas de salto y túneles, con unos 50 unidades de largo. Se descartan los
  trazados que se pisan o con curvas demasiado cerradas, así que siempre es jugable.
* La pista es **el doble de ancha** (6,4 unidades) y va **cerrada por muros y tapas**: la chapa
  no se puede salir del recorrido ni con rebotes ni con bandazos. Además hay una red de
  seguridad que la recoloca dentro si la física se pasa de frenada.
* Repartidos por el recorrido hay **resaltes** (montículos de asfalto elevado): la chapa **sube
  por la elevación**, pega un **salto** al coronarla, se lleva un **pequeño acelerón** en la
  dirección en la que iba y un bandazo hacia un lado, y se oye un grito de alegría **"¡iuhuuu!"**
  (voz del sistema o sintetizada, ver abajo). Mientras vuela pasa por encima de los demás
  resaltes. El HUD lleva la cuenta (**Resaltes**) y sale en la tarjeta de victoria.
* Las curvas van **peraltadas** (se inclinan hacia el interior) y el trazado tiene **colinas**:
  la chapa sube y baja siguiendo la elevación real de la pista.
* Las **rampas de salto** son cuñas que lanzan la chapa muy alto al entrar con velocidad, y los
  **túneles** son arcos translúcidos con luces interiores que no tapan la vista.
* A los lados del recorrido se genera **decoración procedural** por tramos (árboles, rocas,
  postes y vallas) con `InstancedMesh`, siempre fuera de la calzada.
* La cámara sigue a la chapa y se orienta con la pista, así que **arrastrar hacia arriba
  en pantalla siempre es "hacia delante"** por la pista.
* Los rebotes en las paredes frenan la chapa (restitución 0,55) y la pista tiene rozamiento:
  no se llega a la meta en un solo tiro.
* El juego tiene **"jugo"** para que todo se sienta vivo: **chispas** que nacen blancas y mueren
  rojizas al rebotar contra los muros, **polvo** suave (sin brillo) y un **anillo** orientado a la
  superficie al aterrizar, **destellos dorados** al coronar un resalte, **estela estirada** que deja
  rastro en la dirección del movimiento, **estela de aire en las curvas peraltadas**, **ráfaga de
  viento** al salir de una rampa, **motas ambientales** flotando alrededor, **destello** al entrar en
  la meta y **lluvia dorada** en la victoria; además la chapa se **aplasta y estira** (squash &
  stretch) en impactos y aterrizajes.
* La **cámara es dinámica**: el campo de visión se abre con la velocidad y durante los saltos,
  tiembla en los golpes fuertes y hace **cámara lenta** al hundirse en el agujero y en la victoria.
* Al ganar cae **confetti** y suena una **fanfarria**; además hay sonido de **rodadura** que sube con
  la velocidad, **whoosh** de lanzamiento y **golpes** al aterrizar o rebotar.
* La música es **generada en el navegador con WebAudio** (no hay mp3): **tres temas** con el
  mismo aire (pads cálidos, bajo y notas de kalimba con reverb) que se suceden **al azar cada
  4 minutos como mínimo**, con un **fundido cruzado de 8 s** entre uno y otro. Arranca con el
  primer clic o arrastre, porque los navegadores no dejan sonar audio sin un gesto del usuario.
* El récord de tiros y el estado de la música se guardan en `localStorage`.

## Demo online

El juego está publicado con **GitHub Pages**, sin build ni servidor:

**<https://chuchivic.github.io/juego-chapas-3d/>**

* Repositorio: <https://github.com/chuchivic/juego-chapas-3d>
* Se publica solo en cada `git push` a `main` (detalles y alternativas en [DEPLOY.md](DEPLOY.md)).
* El récord y el ajuste de música van en `localStorage`, que es **por origen**: lo que juegues en
  `file://` o en `localhost` no aparece en la versión online (y al revés).

## Cómo abrirlo

**Doble clic en `index.html`** y listo. El juego va entero dentro del HTML (el JavaScript está
en un `<script type="module">` inline), así que funciona con `file://` sin servidor ni instalar
nada. Solo necesita internet, porque three.js se descarga del CDN.

La única dependencia externa es `three` r160, resuelta con el `importmap` de `index.html`
(`https://unpkg.com/three@0.160.0/build/three.module.js`). No hay build ni `npm install`.

Si además quieres probarlo desde el móvil (misma wifi), puedes servirlo por HTTP:

```powershell
python -m http.server 8080     # si tienes Python
npx serve -l 8080              # si tienes Node
```

Y abrir <http://localhost:8080/>.

## Estructura

```
index.html        Página completa: HUD, importmap y TODO el juego en un <script> inline
styles.css        HUD, barra de fuerza y pantalla de victoria
```

Dentro del `<script>` de `index.html`:

| Bloque | Qué hace |
| --- | --- |
| `CFG` | Ajustes: ancho, rozamiento, velocidad máxima, rebote, radio del agujero… |
| `ribbonGeometry` / `wallGeometry` | Generan la pista y las paredes a partir de la spline |
| `pathPointsAndSegs()` / `randomSegments()` | Trazado: rectas, curvas, rampas y túneles encadenados al azar |
| `applyElevation()` | Da altura (colinas) a los puntos del trazado |
| `analyzePath()` / `sampleTypes()` | Mide largo, radios y separación; etiqueta el tipo de tramo por muestra |
| `buildTrack()` / `newTrack()` | Construyen la pista 3D (elevación, peralte, meta); `newTrack()` cambia de pista |
| `buildTunnels()` / `buildRamps()` / `decorate()` | Tramos especiales y decoración procedural por muestras |
| `createChapa()` / `createArrow()` | Modelos 3D de la chapa y de la flecha de apuntado |
| `pointerToWorld()` | Convierte el ratón a coordenadas del plano de juego |
| `resolveWalls()` | Colisiones con paredes laterales y tapas de los extremos |
| `buildPotholes()` / `resolvePotholes()` | Resaltes: montículos repartidos por el recorrido y el salto que dan a la chapa |
| `resolveRamps()` | Rampas de salto: lanzan la chapa muy alto al entrar con velocidad |
| `terrainLiftAt()` / `surfaceHeightAt()` | Altura del terreno y de la superficie (elevación + peralte + resaltes) |
| `AudioKit` / `Voice` | Efectos del tiro, música y el grito "¡iuhuuu!" (voz del sistema o sintetizada) |
| `FX` | Partículas en dos pools (aditivo para chispas/dorado/estela y alpha para polvo), tamaño y alfa por partícula, colisión con el suelo, calidad global y anillos de onda |
| `Confetti` | Confetti 2D del canvas de victoria |
| `containChapa()` | Red de seguridad: devuelve la chapa al recorrido en cada frame |
| `stepPhysics()` | Rozamiento + integración con subpasos de 1/240 s |
| `checkHole()` / `updateSink()` | Detección de la meta y animación de caída |
| `Music` / `TRACKS` | Música ambiental: 3 temas (`chords`, `basses`, `melody`) que se alternan al azar cada 4 min con fundido cruzado |

## Trucos de ajuste

Casi todo se toca en `CFG`, al principio del `<script>` de `index.html`:

* `friction` alto → tiros más cortos, más difícil.
* `maxSpeed` alto → tiros más potentes (más fácil llegar lejos, menos preciso).
* `holeRadius` → agujero más o menos generoso.
* `restitution` → menos rebote = más control, más rebote = más caos.

Para la pista, en `randomSegments()` y en `RULES` (dentro de `buildTrack()`):

* `target` → largo objetivo del trazado antes de la recta final.
* `pick(9, 15)` → radio de las curvas (más pequeño = curvas más cerradas).
* `pick(20, 44)` → ángulo de las curvas en grados.
* `RULES.minGap` → separación mínima entre tramos (subirlo si quieres pistas más abiertas).

Para la variedad 3D, también en `CFG`:

* `elevAmp` / `elevWavelength` → altura y longitud de las colinas (desniveles).
* `bankGain` / `maxBank` → cuánto peralte se aplica en las curvas y su máximo.
* `rampHeight` / `rampKick` → altura de la rampa y fuerza del salto.
* `tunnelHeight` / `tunnelOpacity` → altura y transparencia del túnel.
* `decorSpacing` / `decorOffset` → cada cuánto aparece decoración y su margen lateral.

Y para los resaltes, también en `CFG`:

* `potholeSpacing` / `potholeCap` → cada cuánto aparece uno y cuántos como máximo.
* `potholeHeight` → altura de los montículos (más alto = se nota más la elevación).
* `hopSpeed` / `hopGravity` → altura y duración del salto (más `hopSpeed` = salto más alto).
* `potholeBoost` / `potholeBoostCap` → cuánto acelera el resalte y hasta qué velocidad tope.
* `potholeKick` → fuerza del bandazo lateral que la desvía.
* `cheerGain` → volumen del grito sintetizado (0 = mudo).

### El grito "¡iuhuuu!"

Al coronar un resalte salta una voz de alegría. Hay dos maneras de que suene:

1. **Voz del sistema** (`speechSynthesis`, la del navegador): dice literalmente "¡Iuhuuu!" con
   `pitch` 1.9 (agudo, gritando). Se usa si hay alguna voz en castellano instalada; si no hay
   ninguna, se ignora.
2. **Voz sintetizada** (`AudioKit.cheer()`): un "¡iuhuuu!" de dibujos animados generado con
   WebAudio — dos dientes de sierra con vibrato que pasan por tres filtros de formantes (la boca
   va de /i/ a /u/). No necesita ningún fichero de audio y suena siempre.

Si quieres silenciar la voz del sistema y quedarte solo con la sintetizada, pon `Voice.enabled =
false` justo después de su definición. Y para quitar también la sintetizada, deja `cheerGain: 0`.

Para la música, en `Music`:

* `bpm` → tempo (más bajo = más tranquilo).
* `level` → volumen de la música (0-1).
* `CHORDS`, `BASSES`, `MELODY` → armonía y melodía; `MELODY[i] = [[tiempo_en_pulsos, nota], …]`
  con notas MIDI (60 = Do central).

Para el jugo y la sensación (también en `CFG`):

* `fxPool` / `fxSparks` / `fxDust` / `fxGold` → partículas simultáneas máximas y cantidad por efecto.
* `fxQuality` → `'auto'` (táctil = ligero, escritorio = completo), `'low'`, `'medium'` o `'high'`: escala el pool y las cantidades por efecto.
* `fxAmbient` / `fxAmbientRadius` → motas de polvo flotante por segundo y radio alrededor de la chapa (0 = sin motas).
* `trailSpeed` / `trailPerSec` → a partir de qué velocidad sale estela y cuántas partículas/s.
* `camFovBase` / `camFovSpeed` / `camFovHop` → FOV en reposo, con la velocidad y durante un salto.
* `shakeWall` / `shakeLand` → intensidad del temblor de cámara en golpes de muro y aterrizajes.
* `slowSink` / `slowWin` → escala de tiempo (cámara lenta) al hundirse y en la victoria.
* `rollVolume` → volumen del sonido de rodadura al máximo (0 = sin rodadura).
