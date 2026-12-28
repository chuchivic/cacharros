# La Inmortal

La partida Anderssen–Kieseritzky (Londres, 1851) contada en 3D y movida con el scroll. Las blancas entregan un alfil, las dos torres y la dama, y dan mate con las tres piezas menores que les quedan.

**Pruébalo:** https://chuchivic.github.io/cacharros/inmortal/

- **Cada tramo de scroll es una jugada**, y se deshace al subir. Si paras a medias, la pieza termina de posarse.
- **Dos velas miden las fuerzas.** Su altura es el material que le queda a cada bando: la blanca acaba en 15, la negra en 36. Con el mate se apaga la negra.
- **Tres pausas** (18.Ad6, 22.Df6+ y 23.Ae7#) para encontrar la jugada: arrastrando, tocando pieza y casilla, o con el teclado. Hay pistas y se pueden saltar.
- **Tablero libre** al final: deslizador de jugadas, variantes propias y las casillas que controla cada bando. Ámbar, blancas; verde, negras. Toca una casilla y dice cuántas piezas llegan.
- **Teclado**: ↓ ↑ avanzan y retroceden una jugada, Inicio y Fin van a los extremos. En el tablero, flechas, Intro y Escape.
- **Sonido** puesto: empieza con el primer toque o tecla. En el mate se para el reloj de pared.
- Con movimiento reducido, las piezas cambian de sitio con un fundido y la cámara no viaja.

`?calidad=0`, `1` o `2` fija la calidad. Si no se pone, se elige según el aparato y baja sola cuando faltan fotogramas.

## Por dentro

La posición de cada pieza es una función pura del instante, `pose(linea, t)`, y el instante sale del scroll. No se acumula estado, así que hacia atrás se ve exactamente lo mismo que hacia delante.

`js/partida.js` partida, poses y control de casillas (con chess.js) · `js/guion.js` planos, textos y tensión de cada tramo · `js/piezas.js` las seis Staunton: torno, y superficie implícita para el caballo y la mitra · `js/materia.js` maderas pintadas en la tarjeta gráfica al empezar · `js/escena.js` velas, luces, humo y tablero · `js/camara.js` encuadre según la forma de la pantalla · `js/sonido.js` síntesis · `js/main.js` scroll, pausas y tablero libre.

## Pruebas

```
node pruebas/partida.mjs          # legalidad, mate, poses frente a FEN, ida y vuelta, pistas con solución única
node pruebas/planos.mjs           # la pieza que mueve se ve en los 45 planos, en vertical y en horizontal
node pruebas/pagina.cjs           # la página en Chromium: scroll, dedo, teclado, sonido, tablero libre (necesita Playwright)
```

## Material ajeno

Sin compilación. Van incluidas [three.js](https://threejs.org) 0.188 (MIT) y [chess.js](https://github.com/jhlywa/chess.js) 1.4 (BSD-2), y las tipografías Besley y Libre Caslon Text (OFL). `lib/three.min.js` lleva solo las partes que se usan: es un `export { … } from 'three'` pasado por esbuild.
