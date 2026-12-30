# Dominó

Dibujas una línea con el dedo y se llena de fichas de dominó. Un toque en la primera y caen todas, hasta una del tamaño de un armario.

**Pruébalo:** https://chuchivic.github.io/cacharros/domino/ (es una prueba: no está en la portada ni en la lista, y lleva `noindex`)

## Cómo se juega

- **Arrastrar por la mesa** planta fichas. **Desde la última de una fila**, la sigue; **desde una del medio**, saca una rama; desde un sitio vacío, empieza otra.
- **Tocar una ficha** la empuja. Hay que llegar a la campana con las fichas que quedan.
- **Si la ola se para**, un aro marca dónde, las caídas se levantan solas y se arregla solo ese trozo. «Deshacer» quita el último trazo.
- Seis mesas (la curva, el salto entre libros, dos campanas, la escalera, dos campanas a la vez y la serie que crece) y una libre con 600 fichas.
- **Tu marca** es con cuántas fichas has resuelto cada mesa: cuantas menos, mejor. Se guarda en `localStorage` (`domino.marcas`, por la letra de cada mesa), igual que la mesa a la que se ha llegado (`domino.mesa`).
- **Compartir** al acabar manda tu dibujo: quien abre el enlace lo ve puesto y le da el toque. No le cuenta como marca.
- Con teclado: flechas, plantar; `Intro` o espacio, empujar; `Z`, deshacer.

## Cómo funciona

- `js/fisica.js`: cajas rígidas en 3D. No sabe nada de fichas ni de la pantalla.
- `js/mesas.js`: los datos de cada mesa, en centímetros.
- `js/juego.js`: el pincel, las ramas, el empujón, dónde se para la ola y levantarla. Tampoco sabe nada de la pantalla.
- `js/fichas.js`: la malla repetida, con el canto y los puntos hechos en el sombreador.
- `js/escena.js`: la mesa, la habitación, las cosas y la cámara, con [three.js](../vendor/three-0.180.0/).
- `js/sonido.js`: todo calculado.
- `js/main.js`: el dedo, las frases, hacia dónde mira la cámara, la cámara lenta y la calidad que baja sola.

### La física

240 pasos por segundo, siempre del mismo tamaño: el mismo trazo cae siempre igual.

- **Choques**: caja contra caja con ejes separadores y recorte de caras, hasta cuatro puntos por par. Se ven venir un paso antes, para que nada fino se atraviese.
- **Impulsos** repetidos con arranque en caliente y contacto blando. Cada impulso guardado se hereda una sola vez: repetido, daba energía y las filas caídas saltaban.
- **El primer golpe rebota** (0,56 entre fichas). Sin rebote, una ficha no tumba a otra vez y media mayor. Con él sí, y a una de más del doble, no: no hay ningún truco en la serie que crece.
- **La velocidad de la ola** sale sola. Con fichas cuatro veces mayores va el doble de rápida, como la raíz del tamaño.
- **Dormir**: lo que en un cuarto de segundo casi no se ha movido deja de calcularse y cuenta como fijo. Despierta si lo golpean, si se mueve algo que lo toca o si se lo quitan de debajo. En una fila de 600 hay unas 25 despiertas.
- La gravedad es 400 y no 981: es como si cada ficha midiera un palmo. Pesan más y da tiempo a verlas.

### El dibujo en el enlace

- Va detrás de `#` (`#d=…`), así que no llega a ningún servidor. Solo está en la dirección mientras se ve el final; `compartir.js` manda la que haya.
- Todo se planta en una cuadrícula fina, y por eso cada ficha normal cabe en una letra: lo que gira respecto a la anterior. Lo escribe `texto()` y lo monta `lee()`, en `js/juego.js`; si algo no cuadra, se abre la mesa normal.
- El `id` de cada mesa no se cambia, o los enlaces viejos dejarían de abrir. Mover una mesa, sus cosas o la física también cambia cómo caen.

### Lo que no se ve a primera vista

- En «A la vez» las campanas pueden separarse 0,15 s, unas tres fichas. Si no, dice cuál se adelantó y cuánto rodeo le falta.
- El pincel no gira más de 40 grados por ficha: una curva dibujada con prisa sale redonda y cae.
- Al llegar a un borde o a un libro, planta una ficha justo en el borde y la siguiente al otro lado, cuando el dedo ya está allí. En una rendija estrecha no planta: se salta.
- La ficha de la que sale una rama se cambia por una ancha, que empuja a las dos filas a la vez.
- El color no está hasta que caen: la ola las va pintando, por tramos de cinco.
- La cámara elige el lado que no tapan la taza ni los lápices y, con dos frentes, mira al medio.
- Las fichas se levantan con una animación; después el mundo se monta de nuevo.
- Con «reducir movimiento» la cámara no se mueve y no hay cámara lenta.

## Pruebas

- `node domino/pruebas/fisica.mjs`: el motor, los milisegundos con 600 y las seis mesas resueltas dibujando, y cada dibujo pasado por su enlace. Unos segundos.
- `node domino/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, capturas en cuatro tamaños y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- En la dirección, `?mesa=1` a `7` abre esa mesa, `?fps` enseña los cuadros por segundo y `?para` no arranca el reloj (se adelanta con `domino.haz(segundos)`).
