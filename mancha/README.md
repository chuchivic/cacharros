# Mancha

Un Coloroid (también conocido como Flood-It) pintado al óleo, en el que los colores se mezclan de verdad.

**Pruébalo:** https://chuchivic.github.io/cacharros/mancha/

## La mecánica

- Tu mancha empieza arriba a la izquierda y es la **mezcla de los dos últimos tubos** tocados. Al cambiar de color se come las casillas de ese color que la tocan. Hay que cubrir las 10×10 antes de quedarse sin movimientos.
- Tres tubos, seis colores (amarillo, rojo, azul, naranja, verde, violeta). Nunca se llega a todos a la vez, así que hay que pensar una jugada por delante. Un tubo que no cambiaría nada no gasta.
- El límite es lo que tarda un resolutor que planifica, más cuatro (`MARGEN`). Se calcula al abrir cada tablero. De media, unos 23 movimientos.
- Un tablero al día, igual para todos, y los que se quieran después. El número del tablero es la semilla y va en `?n=`.
- Sin depender del color: cada uno tiene su pincelada (tumbada, de pie, en redondo, al bies, en abanico y en uve).

## Los archivos

Sin compilación.

| Archivo | Qué hace |
|---|---|
| `js/juego.js` | Las reglas y el resolutor, sin pintura ni pantalla. |
| `js/cuadro.js` | El tablero pintado: la receta de cada color, la onda de pinceladas, el contorno de tiza y las gotas. |
| `js/pintura.js` | El motor de óleo; ver [`js/pintura.md`](js/pintura.md). |
| `js/tubo.js` | Los tubos, calculados punto a punto en un lienzo 2D. |
| `js/demo.js` | La regla jugada en tres pasos sobre una tela de 4×4. |
| `js/sonido.js` | Todo el sonido, sintetizado. |
| `js/main.js` | La pantalla: partida, tubos, contador y final. |

## Lo que no se ve a primera vista

- **La jugada en dos tiempos**: el pincel llega con el color del tubo, arrastra lo que había, y luego cada casilla se funde hasta su mezcla (`funde`). Los naranjas, verdes y violetas llevan proporciones propias (`RECETAS`), porque a partes iguales no salen.
- **Los tubos** son un relieve: cada píxel tiene altura (sello, cuerpo, hombros, rosca, tapón) y de ella salen la luz y los reflejos. `gasto` enrolla la cola y `aprieta` hunde el cuerpo; solo se repintan cuando cambia algo.
- **La demostración** salta sola a quien no tiene `mancha.visto` ni `mancha.sabe` (ganó algún tablero) en `localStorage`; siempre vuelve con «?». `mancha.sabe` también esconde la frase de la regla.
- **El tamaño del tablero** (`--lado`, en `estilo.css`) es el alto de la pantalla menos lo que ocupa la mesa. Si cambia el alto de los tubos, hay que cambiar esa resta en cada corte.
- Al tocar un `.js`, sube su `?v=` donde se carga (`index.html` o el `import`).
- **Desconchón** usa `js/pintura.js` desde aquí: si se toca, probar los dos.

Pruebas de las reglas: `node --test mancha/pruebas/juego.test.mjs`
