# Cinco segundos

Ves una posición de ajedrez durante cinco segundos, desaparece y la reconstruyes de memoria. Es el experimento de De Groot y de Chase y Simon, hecho por el visitante sobre sí mismo. No hace falta saber jugar.

> Aviso: lo que sigue destripa la demo.

**Pruébalo:** https://chuchivic.github.io/cacharros/cinco-segundos/

- **Dos o cuatro rondas**, alternadas: una posición de partida y las mismas piezas tiradas al azar. No se avisa del cambio hasta el final.
- **Reconstruir**: tocar pieza y tocar casilla, o arrastrar. Tocar una pieza puesta la quita. Sin límite de tiempo.
- **Teclado**: flechas para moverse; `R D T A C P` ponen blancas y, con Mayús, negras; Intro pone o quita la pieza elegida; Supr quita; Ctrl+Z deshace.
- **Lector de pantalla**: se leen las casillas, la bandeja, la corrección y el resultado. Los cinco segundos no: leer 25 piezas en voz alta sería otro experimento.
- **Sonido** puesto: empieza con el primer toque o tecla. Con movimiento reducido, la luz baja en cinco escalones y la corrección sale de una vez.
- **El resultado no sale del aparato.** En el almacén del navegador solo se apunta qué posiciones han salido, para no repetirlas.

## El tiempo

La posición se pinta detrás del obturador, que se abre y se cierra de golpe, sin fundido. El reloj arranca en el fotograma siguiente al que la enseña y se cierra en el más cercano a los 5000 ms, así que el margen es de un fotograma. Si la página pierde el foco, o el navegador se atasca y pasan más de 150 ms de la cuenta, la prueba se anula y se repite con otra posición. Reconstruyendo ya no importa.

## La puntuación

Un acierto es pieza, color y casilla exactos. Lo que has puesto de más se empareja con lo que falta de la misma pieza y color, empezando por lo más cercano: eso es «movida». El resto «se escapó» (estaba y no la pusiste) o «no estaba» (la pusiste y no había ninguna que casara). Poner de más no resta. En la bandeja hay un juego completo, para no chivar cuántas piezas tenía la posición.

Se habla de efecto a partir de dos piezas de diferencia entre reales y azar. Es un umbral elegido para esta demo, no un criterio estadístico; por debajo se dice que no ha salido y que con tan pocas rondas pesa mucho la suerte.

**Trozos**: tres o más piezas acertadas, colocadas seguidas y que van juntas (del mismo color y contiguas, o una defiende a otra a dos casillas). Chase y Simon separaban los trozos por las pausas al colocar; con una bandeja en pantalla ese tiempo mide sobre todo el dedo, así que aquí cuentan el orden y la relación entre piezas.

## Las posiciones

- **Reales**: 25, de 24 a 26 piezas, entre las jugadas 14 y 26 de partidas verdaderas. El estudio usó diez de medio juego, hacia la jugada 21 de las blancas y con 24 a 26 piezas. Las partidas salen de los ficheros PGN que acompañan a python-chess, chess.js, cm-pgn, cm-chess, kokopu-react, lichess-pgn-viewer y @mliebelt/pgn-parser. `pruebas/nucleo.mjs` juega cada una entera con chess.js y comprueba que llega a la posición.
- **Al azar**: las mismas piezas de la posición anterior, cada una en cualquiera de las 64 casillas. **Se permiten peones en la primera y la octava fila.** Chase y Simon describen las suyas como posiciones reales con las piezas recolocadas al azar, y en lo que he podido leer no mencionan ninguna condición; Gobet y Simon critican que otros estudios vetaran esos peones, porque entonces la posición ya no es del todo aleatoria.

## Las cifras y de dónde salen

| | De partida | Al azar |
|---|---|---|
| Maestros | 93 % | 3 o 4 piezas |
| Principiantes | unas 8 piezas, 33 % | 3 o 4 piezas |

- A. D. de Groot, *Thought and Choice in Chess*, Mouton, 1965. El 93 % de los maestros. El tiempo de exposición que se le atribuye varía de una cita a otra, y por eso la demo no lo da.
- H. A. Simon y W. G. Chase, «Skill in Chess», *American Scientist* 61, 394-403, 1973. «Novice players (from our own experiments) could recall only about eight pieces (about 33%)»; con las piezas al azar, todos, «from master to novice, recalled only about three or four pieces on the average».
- W. G. Chase y H. A. Simon, «Perception in Chess», *Cognitive Psychology* 4, 55-81, 1973. El diseño del experimento.
- F. Gobet y H. A. Simon, «Recall of rapidly presented random chess positions is a function of skill», *Psychonomic Bulletin & Review* 3, 159-163, 1996. Los maestros conservan una pequeña ventaja también al azar.

Estas cifras se han contrastado con fragmentos literales de los artículos y con citas de terceros, no con los textos completos, que no se podían abrir al hacer la demo. Se ha dejado fuera lo que no cuadraba: circula mucho que en Chase y Simon el maestro acertaba 16 piezas, el intermedio 8 y el principiante 4, pero solo apareció en fuentes secundarias y choca con las ocho piezas del principiante que dan los propios autores.

En la gráfica, las 3 o 4 piezas se sitúan sobre un tablero de 25.

## Por dentro

`js/nucleo.js` posiciones, azar, puntuación, trozos y lectura del resultado, sin tocar la pantalla · `js/posiciones.js` las 25 partidas · `js/piezas.js` las seis piezas · `js/dibujo.js` gráfica, minitableros e imagen para compartir · `js/sonido.js` síntesis · `js/main.js` fases, reloj, dedo y teclado.

## Pruebas

```
node pruebas/nucleo.mjs           # partidas, azar, puntuación, trozos y frases
node pruebas/pagina.cjs           # la página en Chromium: dedo, teclado, tiempos, foco, sonido, tamaños (necesita Playwright)
node pruebas/pagina.cjs dedo dir  # solo una parte, dejando capturas en dir
```

`?semilla=11` fija el azar.

## Material ajeno

Sin compilación ni librerías en la página. Las pruebas usan el [chess.js](https://github.com/jhlywa/chess.js) (BSD-2) que ya está en `../inmortal/lib/`. Tipografías Jost y Courier Prime (OFL). Las piezas están dibujadas para esta demo.
