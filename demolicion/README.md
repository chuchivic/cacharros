# Demolición

Se derriba un bloque de pisos abierto en canal, un muro con un anuncio pintado, una pirámide, un castillo o un puente, con física de sólidos rígidos, polvo y sonido.

Abajo, a la vista: con qué (Bola, Cañón, Dinamita, Mano), «Otra vez» y qué se derriba. La herramienta solo decide qué hace un toque donde no hay nada: con Cañón, dispara hacia ahí; con Dinamita, pone ahí la carga (algo más de un segundo de mecha); con Mano, coge la pieza más cercana. La bola, el cañón, la caja de dinamita y las piezas se siguen cogiendo directamente con cualquiera. Cuando un tercio de las piezas ha caído, salen los botones para levantarla otra vez o pasar a la siguiente. Lo demás está detrás de «Ajustes».

Aquí se salta a propósito la norma de «sin modos»: sin los botones no se veía que hubiera cañón ni dinamita.

**Pruébalo:** https://chuchivic.github.io/cacharros/demolicion/

## Archivos

Sin compilación. La física es Matter.js, el mismo archivo de la portada (`../portada/lib/`).

- `js/juego.js`: el mundo físico, lo que se coge, el bucle y el dibujo de cada fotograma.
- `js/pintura.js`: todo lo pintado: cielo, fondo y subsuelo de cada sitio (`SITIO`, `FONDOS`), la obra, el papel de las habitaciones y los muebles.
- `js/polvo.js`: el polvo, un fluido de baja resolución en una rejilla (fluidos estables de Stam). El polvo denso pesa y rueda por el suelo; el calor de las explosiones sube. Se deshace en los bordes de la rejilla para que no se vea dónde acaba.
- `js/sonido.js`: ruido filtrado y osciladores, nada grabado. Suena según lo que choca y la fuerza.
- `js/mandos.js`: panel de ajustes.

## Lo que no se ve a primera vista

- **La obra se pinta entera, una sola vez**, en un lienzo aparte (`pintaObra`). Cada pieza recuerda su sitio original (`plugin.de`) y dibuja solo ese trozo: por eso el anuncio o la puerta del castillo se descolocan al caer. Para pintar algo encima de una obra, va en `ENCIMA`.
- **Las habitaciones no son cuerpos**: van pintadas y cuelgan de su techo. Se rompen en trozos de papel cuando el techo o un tabique se separan más de la cuenta entre sí (`rota`). No se mira la distancia al suelo porque el edificio se asienta un poco al empezar.
- **Los muebles sí son cuerpos**, pero no cuentan para saber si ha caído. Qué hay en cada planta está en `PISOS`, y cada mueble en `MUEBLE`.
- **El cable de la bola tira, pero no empuja**: si la bola se acerca al carro, la restricción se suelta (rigidez casi cero) y `cable()` lo dibuja haciendo un seno.
- Las letras del anuncio necesitan la tipografía: al llegar, se vuelve a pintar.
