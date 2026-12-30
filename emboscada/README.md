# La emboscada

Capablanca contra Marshall, Nueva York, 1918, en 3D y movida con el scroll. Tú eres Capablanca: Marshall te sorprende con un ataque preparado y tienes que salir vivo. Son 36 jugadas.

**Pruébalo:** https://chuchivic.github.io/cacharros/emboscada/

- **Al rival no se le ve.** Solo están su silla vacía y su sombra, que entra en el tablero cuando ataca y se aparta cuando te defiendes bien.
- **La luz cuenta la partida.** Empieza por la tarde. El sol baja mientras dura el ataque y las sombras de las piezas negras se alargan hacia tu rey. Cuando se acaban los jaques se hace de noche, se enciende tu lámpara y las sombras apuntan hacia él.
- **Tres pausas** para encontrar la jugada: 17.hxg4 y 23.Rd3, que son las únicas que te salvan, y 36.Axf7+, el remate. Se juega arrastrando, tocando pieza y casilla, o con el teclado. Hay pistas y se pueden saltar.
- **En las jugadas clave se ve el tablero entero** (jaques, entregas y respuestas de las pausas), desde media altura, y la cámara se mueve antes o después que la pieza, no a la vez. Tras varias de ellas el scroll se detiene 0,6 s. La tabla `CLAVE` de `js/guion.js` dice cuáles; `GIRO` retoca azimuts para no girar más de 30° entre jugadas.
- **Tablero libre** al final: deslizador de jugadas, variantes propias y las casillas que controla cada bando.
- **Teclado**: ↓ ↑ avanzan y retroceden una parada, Inicio y Fin van a los extremos. En el tablero, flechas, Intro y Escape.
- **Sonido** puesto: empieza con el primer toque o tecla: madera, un reloj que se acelera con el ataque y la calle al fondo.
- Con movimiento reducido, las piezas cambian de sitio con un fundido y la cámara no viaja.

`?calidad=0`, `1` o `2` fija la calidad. Si no se pone, se elige según el aparato y baja sola cuando faltan fotogramas.

## Qué es cierto y qué no

- **La partida** es la real. Las jugadas son las que recoge [Wikipedia](https://en.wikipedia.org/wiki/Marshall_Attack), que llega a la misma posición cambiando el orden de algunas de las primeras.
- **«Solo una jugada te salva»** está comprobado con Stockfish 10: con 17.hxg4 y con 23.Rd3 las blancas quedan mejor, y con cualquier otra jugada, perdidas.
- **«Faltaban cinco jugadas para el mate»** también, y `pruebas/partida.mjs` lo demuestra probando todas las defensas.
- **Los nueve años de espera** son una leyenda. Se contó que Marshall guardaba este ataque desde que perdió su encuentro de 1909 contra Capablanca. [Edward Winter](https://www.chesshistory.com/winter/extra/marshallgambit.html) reunió los datos que lo desmienten: Marshall tuvo antes otras ocasiones de usarlo contra él y jugó otra cosa. Además, la idea ya se había jugado antes de 1918.

Inventado:

- **La sala, la hora y la luz.** No sé cómo era el sitio ni a qué hora se jugó.
- **La silueta** de Marshall y sus gestos.
- **El rey que cae.** Marshall se rindió, pero no consta que tumbara el rey.
- **La ciudad** de la ventana no es una vista real.

## Por dentro

El motor es el de [La Inmortal](../inmortal/): la posición de cada pieza es una función pura del instante, así que hacia atrás se ve lo mismo que hacia delante. Aquí también lo son la hora y la sombra.

`js/guion.js` planos, textos, hora del día y sombra del rival · `js/sala.js` sala, ciudad, luces, tablero y piezas; el sol que entra por las ventanas se calcula en el sombreador · `js/partida.js` partida y poses (con chess.js) · `js/sonido.js` sonido sintetizado · `js/camara.js`, `js/piezas.js`, `js/materia.js` encuadres, formas y maderas · `js/main.js` scroll, pausas y tablero libre.

## Pruebas

```
node pruebas/partida.mjs          # legalidad, poses frente a FEN, lo que dicen los textos, el mate anunciado, guion y luz
node pruebas/planos.mjs           # la pieza que mueve se ve en las 71 jugadas, en vertical y en horizontal; en las clave, las 64 casillas
node pruebas/pagina.cjs           # la página en Chromium: scroll, dedo, teclado, luz, sonido, tablero libre (necesita Playwright)
```

## Material ajeno

Sin compilación. Van incluidas [three.js](https://threejs.org) 0.188 (MIT) y [chess.js](https://github.com/jhlywa/chess.js) 1.4 (BSD-2), y las tipografías League Gothic y Libre Franklin (OFL). `lib/three.min.js` lleva solo las partes que se usan: es un `export { … } from 'three'` pasado por esbuild.
