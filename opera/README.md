# Una noche en la Ópera

La partida de Paul Morphy contra el duque de Brunswick y el conde Isouard (París, 1858), contada en 3D desde el palco y movida con el scroll. Morphy entrega un caballo, una torre y la dama, y da mate en diecisiete jugadas con una torre y un alfil.

**Pruébalo:** https://chuchivic.github.io/cacharros/opera/

- **Te sientas con los aliados.** Morphy juega enfrente, de espaldas al escenario, y la función pasa justo detrás de sus piezas.
- **Cada pieza es un instrumento.** La primera vez que se mueve una pieza blanca, entra un instrumento en la orquesta. La dama es la soprano: aparece en escena con 5.Dxf3 y, cuando Morphy la entrega en 16.Db8+, calla todo.
- **Las candilejas de arriba** cuentan las piezas que se han movido, sin peones ni rey. Las siete blancas salen a escena; de las negras, solo cinco. El alfil de f8 y la torre de h8 no se mueven nunca.
- **Dos pausas** (16.Db8+ y 17.Td8#) para encontrar la jugada: arrastrando, tocando pieza y casilla, o con el teclado. Hay pistas y se pueden saltar.
- **En las jugadas clave se ve el tablero entero** (jaques, entregas y respuestas de las pausas), desde media altura, y la cámara se mueve antes o después que la pieza, no a la vez. Tras varias de ellas el scroll se detiene 0,6 s. La tabla `CLAVE` de `js/guion.js` dice cuáles; `GIRO` retoca azimuts para no girar más de 30° entre jugadas.
- **Las pausas se ven desde las negras**, como el resto de la partida, así que las flechas del teclado van invertidas en ellas.
- **Tablero libre** al final: deslizador de jugadas, variantes propias y las casillas que controla cada bando.
- **Teclado**: ↓ ↑ avanzan y retroceden una jugada, Inicio y Fin van a los extremos. En el tablero, flechas, Intro y Escape.
- **Sonido** puesto: empieza con el primer toque o tecla.
- Con movimiento reducido, las piezas cambian de sitio con un fundido y la cámara no viaja.

`?calidad=0`, `1` o `2` fija la calidad. Si no se pone, se elige según el aparato y baja sola cuando faltan fotogramas.

## Qué es cierto y qué no

La partida es la que se conserva. Frederick Edge, que estuvo allí, contó que a Morphy le tocó sentarse de espaldas al escenario. La fecha exacta y la obra que se representaba no están claras: las fuentes se contradicen ([Edward Winter](https://www.chesshistory.com/winter/extra/morphy.html), [Wikipedia](https://en.wikipedia.org/wiki/Opera_Game)). Por eso aquí solo se dice «otoño de 1858» y no se nombra ninguna ópera.

El decorado, los cantantes y la música son inventados, y también que el telón cayera con el mate.

## Por dentro

El motor es el de [La Inmortal](../inmortal/): la posición de cada pieza es una función pura del instante, así que hacia atrás se ve lo mismo que hacia delante.

`js/partida.js` partida, poses y piezas en escena (con chess.js) · `js/guion.js` planos, textos y tensión · `js/teatro.js` escenario, telón, cantantes, palcos y terciopelos · `js/escena.js` luces, tablero y piezas · `js/sonido.js` una cavatina de ocho compases y sus ocho voces, sintetizada · `js/piezas.js`, `js/materia.js`, `js/camara.js` como en La Inmortal · `js/main.js` scroll, pausas y tablero libre.

Lo lejano se pinta una sola vez con los bordes blandos, y eso hace de desenfoque sin gastar nada en cada fotograma. Solo los cantantes se repintan, unas doce veces por segundo.

## Pruebas

```
node pruebas/partida.mjs          # legalidad, mate, poses frente a FEN, piezas en escena, pistas con solución única
node pruebas/planos.mjs           # la pieza que mueve se ve en los 33 planos, en vertical y en horizontal; en las clave, las 64 casillas
node pruebas/pagina.cjs           # la página en Chromium: scroll, dedo, teclado, sonido, tablero libre (necesita Playwright)
```

## Material ajeno

Sin compilación. Van incluidas [three.js](https://threejs.org) 0.188 (MIT) y [chess.js](https://github.com/jhlywa/chess.js) 1.4 (BSD-2), y las tipografías Abril Fatface y Old Standard TT (OFL). `lib/three.min.js` lleva solo las partes que se usan: es un `export { … } from 'three'` pasado por esbuild.
