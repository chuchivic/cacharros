# Dominó

Dibujas una línea con el dedo y se llena de fichas de dominó. Un toque en la primera y caen todas, hasta una del tamaño de un armario.

**Pruébalo:** https://chuchivic.github.io/cacharros/domino/ (es una prueba: no está en la portada ni en la lista, y lleva `noindex`)

## Cómo se juega

- **Arrastrar por la mesa** planta fichas. **Desde la última de una fila**, la sigue; **desde una del medio**, saca una rama; desde un sitio vacío, empieza otra.
- **Tocar una ficha** la empuja. Hay que llegar a la campana con las fichas que quedan.
- **Si la ola se para**, un aro marca dónde, las caídas se levantan solas y se arregla solo ese trozo. «Deshacer» quita el último trazo.
- Cuatro mesas (la curva, el salto entre libros, dos campanas y la serie que crece) y una libre con 600 fichas. La última mesa a la que se ha llegado se guarda en `localStorage` (`domino.mesa`).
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

### Lo que no se ve a primera vista

- El pincel no gira más de 40 grados por ficha: una curva dibujada con prisa sale redonda y cae.
- Al llegar a un borde o a un libro, planta una ficha justo en el borde y la siguiente al otro lado, cuando el dedo ya está allí. En una rendija estrecha no planta: se salta.
- La ficha de la que sale una rama se cambia por una ancha, que empuja a las dos filas a la vez.
- El color no está hasta que caen: la ola las va pintando, por tramos de cinco.
- La cámara elige el lado que no tapan la taza ni los lápices y, con dos frentes, mira al medio.
- Las fichas se levantan con una animación; después el mundo se monta de nuevo.
- Con «reducir movimiento» la cámara no se mueve y no hay cámara lenta.

## Pruebas

- `node domino/pruebas/fisica.mjs`: el motor, los milisegundos con 600 y las cuatro mesas resueltas dibujando. Unos segundos.
- `node domino/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, capturas en cuatro tamaños y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- En la dirección, `?mesa=1` a `5` abre esa mesa, `?fps` enseña los cuadros por segundo y `?para` no arranca el reloj (se adelanta con `domino.haz(segundos)`).
