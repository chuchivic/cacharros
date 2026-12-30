# Jaque desde la órbita

La primera partida de ajedrez entre el espacio y la Tierra (Soyuz 9, junio de 1970), contada en 3D desde dentro de la nave y movida con el scroll. Andrián Nikoláyev y Vitali Sevastiánov juegan con blancas; abajo contestan el general Nikolái Kamanin y el cosmonauta Víktor Gorbatko. Son 35 jugadas y acaba en tablas.

**Pruébalo:** https://chuchivic.github.io/cacharros/orbita/

- **Te sientas con los cosmonautas.** Detrás de las piezas rojas, que son las de la Tierra, está la ventanilla.
- **El scroll mueve también la nave.** Lo que se ve fuera es la órbita calculada para ese minuto, con su Sol, su noche y sus ciudades.
- **Las jugadas van por radio.** Cada respuesta es una onda que sale de una estación de seguimiento soviética, y la pieza roja se mueve cuando llega.
- **Sin radio no hay partida.** La línea de arriba son las cuatro vueltas, en rojo donde hay señal. Al otro lado del planeta nadie contesta.
- **Nada cae.** Las piezas capturadas se quedan flotando por la cabina.
- **Dos pausas** (31.Ae5+ y 34.Te8+) para encontrar la jugada: arrastrando, tocando pieza y casilla, o con el teclado. Hay pistas y se pueden saltar.
- **En las jugadas clave se ve el tablero entero** (jaques, entregas y respuestas de las pausas), desde media altura, y la cámara se mueve antes o después que la pieza, no a la vez. Tras varias de ellas el scroll se detiene 0,6 s. La tabla `CLAVE` de `js/guion.js` dice cuáles; `GIRO` retoca azimuts para no girar más de 30° entre jugadas.
- **Tablero libre** al final: deslizador de jugadas, variantes propias y las casillas que controla cada bando.
- **Teclado**: ↓ ↑ avanzan y retroceden una parada, Inicio y Fin van a los extremos. En el tablero, flechas, Intro y Escape.
- **Sonido** puesto: empieza con el primer toque o tecla. Las voces de la radio son sílabas sintetizadas: no dicen nada.
- Con movimiento reducido, las piezas cambian de sitio con un fundido y la cámara no viaja.

`?calidad=0`, `1` o `2` fija la calidad. Si no se pone, se elige según el aparato y baja sola cuando faltan fotogramas.

## Qué es cierto y qué no

Contrastado en Wikipedia, en [inglés](https://en.wikipedia.org/wiki/Soyuz_9) y en [ruso](https://ru.wikipedia.org/wiki/Космос_—_Земля): las 70 medias jugadas, los jugadores, el 10 de junio (hay webs que dicen el 9), las cuatro vueltas, unas seis horas de partida y el tablero, que sujetaba las piezas con ranuras y sin imanes. La órbita usa el despegue, la inclinación y el periodo reales.

Licencias:

- **Qué jugada tocó en cada vuelta** no consta. El reparto (nueve, nueve, nueve y ocho) es de la demo, y con él la espera de más de una hora entre 18…Axc3 y 19.bxc3.
- **Las cuatro vueltas** que se ven son de ese día, pero unas horas posteriores a las de la partida, para que cada paso acabe anocheciendo.
- **La altura** está exagerada: unos 760 km en vez de poco más de 200, para que se vea la curva del planeta.
- **La ventanilla** es mucho mayor que las de la Soyuz, y la cabina está muy simplificada.
- **Los colores** del juego y de la cabina son inventados.
- **Las estaciones** son lugares donde hubo seguimiento soviético, pero no se sabe por cuál pasó cada jugada.
- **Las nubes** no son las de aquel día y las luces de las ciudades son actuales.

## Por dentro

El motor es el de [La Inmortal](../inmortal/) y [Una noche en la Ópera](../opera/): la posición de cada pieza es una función pura del instante, así que hacia atrás se ve lo mismo que hacia delante.

`js/orbita.js` posición, avance y Sol para un minuto de vuelo · `js/tierra.js` el planeta, dibujado en un solo sombreador a pantalla completa: suelo, nubes, luces, atmósfera, estrellas y la onda de radio · `js/nave.js` cabina, tablero, piezas y la Soyuz por fuera · `js/guion.js` planos, textos y minuto de vuelo de cada tramo · `js/partida.js` partida y poses (con chess.js) · `js/sonido.js` radio, voces, cabina y coro, sintetizados · `js/camara.js`, `js/piezas.js` encuadres y formas · `js/main.js` scroll, pausas y tablero libre.

## Pruebas

```
node pruebas/partida.mjs          # legalidad, poses frente a FEN, lo que dicen los textos, pausas, órbita y guion
node pruebas/planos.mjs           # la pieza que mueve se ve en las 70 jugadas, en vertical y en horizontal; en las clave, las 64 casillas
node pruebas/pagina.cjs           # la página en Chromium: scroll, dedo, teclado, radio, sonido, tablero libre (necesita Playwright)
```

## Material ajeno

Sin compilación. Van incluidas [three.js](https://threejs.org) 0.188 (MIT) y [chess.js](https://github.com/jhlywa/chess.js) 1.4 (BSD-2), y las tipografías Unbounded y Golos Text (OFL). `lib/three.min.js` lleva solo las partes que se usan: es un `export { … } from 'three'` pasado por esbuild.

Los mapas salen de imágenes de la NASA (Blue Marble y luces nocturnas), tomadas del paquete de npm [three-globe](https://github.com/vasturiano/three-globe) (MIT) y retocadas con `herramientas/mapas.py`: la nieve de Siberia se cambia por bosque, porque la partida fue en junio.
