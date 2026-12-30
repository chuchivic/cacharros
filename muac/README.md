# Muac

En la mejilla de una abuela dormida hay un pueblo diminuto donde hace mucho que no pasa nada. Hasta que unos labios asoman por detrás de la nariz. Película de 78 segundos en 3D; al acabar, la cámara es tuya.

## La película

| Segundo | Qué pasa |
|---|---|
| 0 | El pueblo, casi a oscuras. La caja de música deja la melodía a medias |
| 16 | La nieta sale por detrás de la nariz, como una luna. Los vecinos dejan sus casas para mirarla |
| 34 | El beso. Los labios caen alrededor del pueblo y lo dejan dentro de una bóveda roja: solo se oye un corazón |
| 40,5 | Muac. Al despegarse, el pueblo entero sale volando y el tiempo casi se para |
| 51,5 | Todo cae en su sitio. El rubor se extiende, el vello florece y la melodía por fin se resuelve |
| 59 | La cámara se aleja, de la plaza al cuarto, sin cortes |

## Cómo se maneja

- Arrastrar gira y pellizcar o la rueda acercan. Durante la película, la cámara vuelve sola a su sitio.
- Al final, acercarse lleva otra vez a la plaza. Tocar la mejilla la hunde y la pone colorada.
- «Otro beso» empieza cuando asoma la nieta.
- Con teclado: flechas, `+`, `-` y espacio para parar.
- Con «reducir movimiento», cada escena es un plano fijo.

## Lo que no se ve a primera vista

- **Todo sale del segundo `t`.** Nada se acumula, ni siquiera lo que vuela, así que se puede saltar a cualquier punto. `muac.ve(43)` en la consola pinta ese instante.
- **El origen es la plaza**, `y` es hacia fuera de la mejilla y `z` va hacia la nariz. Una unidad es algo menos de 0,2 mm, y una vecina mide 1,6.
- **La cara es una sola malla**, pero alrededor del pueblo se recorta y se cambia por otra más fina con el mismo relieve (`Suelo`). Los surcos de la piel son las calles y solo salen de cerca.
- **La bóveda** no es un objeto aparte: el sombreador empuja los labios de la nieta contra el suelo y los levanta en el centro.
- **Las estrellas** son las luces de Navidad del cuarto, desenfocadas.
- **La nieta gira la cabeza** al acercarse: primero va de pie respecto al pueblo y acaba de pie respecto a la abuela.
- Si el aparato no llega, baja la resolución sola. `?fijo` lo desactiva y `?calidad=0.6` la elige.

## Archivos

- `js/guion.js`: tiempos, planos de cámara y frases. Para cambiar la historia, aquí.
- `js/obra.js`: monta la escena, el reloj y los mandos.
- `js/comun.js`: la luz, la sombra de los labios y el rubor, comunes a todos los materiales.
- `js/caras.js`: piel, ropa, vello, flores y pelo.
- `js/pueblo.js`: casas, vecinos, trastos, chispas y cohetes.
- `js/cuarto.js`: el cuarto y las luces. `js/post.js`: desenfoque, resplandor y color.
- `js/sonido.js`: todo el sonido, sintetizado, con su partitura.
- `datos/`: las dos cabezas, en dos poses, y el relieve de la mejilla.
- `taller/caras.mjs`: hace `datos/` a partir de `base.obj` y los `.target` de MakeHuman: `node taller/caras.mjs carpeta [abuela|nieta]`.
- `pruebas/caras.html`: las cabezas en gris.

## Material ajeno

Las caras parten de la malla base y los gestos de [MakeHuman](https://github.com/makehumancommunity/makehuman) (CC0). Three.js (MIT), de `vendor/`.
