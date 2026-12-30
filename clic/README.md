# Clic

Alguien enciende la luz de un cuarto y el tiempo casi se para. La luz sale de la bombilla como una burbuja y enciende cada cosa al tocarla. Película de 45 segundos; después, la luz es tuya.

**Verlo:** https://cacharros.eu/clic/

## La historia

No se explica en ningún sitio, así que va aquí. Un niño se ha dormido en el sillón, con el gato, esperando a su madre. En la mesa hay una cena tapada y una nota: «MAMÁ, TE ESPERO DESPIERTO». Ella vuelve del turno de noche y enciende la luz. Solo se la ve en el espejo, con la mano en la llave. Al final hay un segundo clic: la apaga para no despertarlo.

## Mandos

| | Ratón y teclado | Dedos |
|---|---|---|
| Llevar la luz adelante y atrás | Arrastrar, flechas | Un dedo |
| Poner otra bombilla (hasta tres luces) | Clic | Tocar |
| Girar la cámara | Botón derecho, el cubo, `W` `A` `S` `D` | Dos dedos, el cubo |
| Acercarse | Rueda | Pellizcar |
| Parar, repetir, sonido | Espacio, `R`, `M` | Botones de abajo |

Arrastrar durante la película la corta y te da la luz. Con «reducir movimiento», la cámara de cada plano se queda quieta y no hay destello.

## La regla del tiempo

La luz va a 30 cm por nanosegundo. Todo lo demás sale de una decisión: **a cada cosa se le descuenta lo que tarda su luz en llegar en línea recta a tu ojo.**

- **Lo directo** se enciende cuando la burbuja lo toca: cuenta solo la distancia a la bombilla. Una cámara de verdad sumaría también el viaje hasta ella. Entonces el frente no sería una esfera, sino un elipsoide con un foco en la bombilla y otro en el ojo, y cambiaría de forma al mover la cámara. No se vería ninguna burbuja.
- **En el espejo** cuenta el camino entero: bombilla → cosa → espejo → ojo, menos el mismo descuento (cosa → ojo). Lo que queda es el retraso real entre ver una cosa y ver su reflejo. Por eso el cuarto está ya encendido y en el espejo sigue siendo de noche. En el borde del espejo los dos tiempos coinciden y no hay salto.

En el código es `rodeo(p)`, en [js/glsl.js](js/glsl.js): vale 0 fuera del espejo, y todo (luz, sombras, rebotes, aire, pelo) pasa por ella.

## Los rebotes

La luz que rebota llega más tarde, más tenue y con el color de lo que ha tocado.

1. El taller parte el cuarto en parches y calcula con rayos cuáles se ven entre sí. Eso no depende de dónde esté la bombilla, y va en `datos/cuarto.bin`.
2. [js/rebotes.js](js/rebotes.js), en un Worker, reparte la luz de una bombilla cualquiera en 48 tramos de 25 cm de camino. Como la luz nunca va hacia atrás, basta una pasada en orden. Tarda alrededor de medio segundo, y por eso se puede poner una bombilla donde se quiera.
3. El resultado, ya acumulado, va a una textura. Para cada instante solo hay que leer dos tramos.

El espejo también alumbra: la parte de luz que devuelve se trata como otra bombilla detrás del cristal.

## Licencias que se toma

- En esos nanosegundos ningún gato abre un ojo y ninguna bombilla tarda cero en calentarse.
- Los planos no van uno detrás de otro: muchas cosas pasan a la vez, y el montaje vuelve un poco atrás al cambiar de plano.
- La burbuja se ve en el aire, con el borde brillante, porque hay polvo de sobra. La lluvia es más gorda de lo normal.

## Archivos

| | |
|---|---|
| [js/main.js](js/main.js) | Película, modo libre, dedos, teclado, calidad y guion del sonido |
| [js/pelicula.js](js/pelicula.js) | Los planos: cámara, luz, foco y exposición en cada segundo, en horizontal y de pie |
| [js/motor.js](js/motor.js) | El dibujo: sombras, espejo, rebotes, aire y lente |
| [js/glsl.js](js/glsl.js) | La regla del tiempo, las sombras y los rebotes, para todos los materiales |
| [js/rebotes.js](js/rebotes.js), [js/bvh.js](js/bvh.js) | El reparto de la luz y los rayos |
| [js/pelo.js](js/pelo.js), [js/cosas.js](js/cosas.js), [js/papeles.js](js/papeles.js) | Pelo hebra a hebra; bombillas, ojos, polvo y lluvia; nota, calendario y texturas dibujadas |
| [js/sonido.js](js/sonido.js) | Todo sintetizado: nevera, pasos, llaves, clic y el sonido que se estira |
| [taller/](taller/) | Hace `datos/cuarto.bin`. No se sirve a nadie |

No hay modelos, fotos ni sonidos de fuera: muebles y figuras salen de fórmulas en `taller/`. Si tocas algo de esa carpeta, hornea otra vez (un minuto): `node clic/taller/hornea.mjs 320`. El número son los rayos por parche; con 160 va más rápido y sirve de borrador.

## Que vaya fluido

Hay seis niveles de calidad. Al cargar se dibuja un plano del gato, el más caro, y se baja hasta que quepa; durante la película se vigila y se baja más si hace falta. Cambiar de nivel a mitad da un tirón, así que es mejor que acierte la prueba del principio.

Medido con la película en marcha en un portátil con Intel HD 620, no en un teléfono de verdad:

| Plano | Horizontal, 760×427 | Móvil de pie, 351×760 |
|---|---|---|
| Oscuro, burbuja, nota, sombras, calle | 60 fps | 60 fps |
| Gato | 58 | 60 |
| El niño | 47 | 60 |
| Espejo | 57 | 53, y baja a 277×600 |
| Libre, una luz | 60 | 60 |
| Libre, tres luces | 48 | 60 |

Con una gráfica mejor empieza en 1280 de ancho.

## Pruebas

Necesitan Playwright (`PW`) y el repositorio servido en local (`PUERTO`).

- `pruebas/fotos.cjs carpeta pc|movil segundos`: capturas de la película en esos segundos.
- `pruebas/libre.cjs carpeta pc|movil`: lo usa como una persona y comprueba mandos y errores.
- `pruebas/ritmo.cjs pc|movil nivel|auto`: fps de verdad, plano a plano. `pruebas/fps.cjs`: milisegundos por cuadro en cada nivel.
- `pruebas/rebotes.mjs`: cuánto tarda el reparto de la luz.

En la consola, `clic.ve(24)` enseña un segundo de la película y `clic.libre(2)` la luz a dos metros. Con `?para` no arranca el reloj, y con `?nivel=0` se ve a la máxima calidad.
