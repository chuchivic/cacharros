# A deshora (en obras, sin enlazar)

Cada pincelada lleva su propia hora. No mueves una luz: pintas tiempo. Arrastrar a la derecha hace que ahí sea más tarde; a la izquierda, más temprano. La misma mesa puede tener media sombra de las ocho y media de las once.

## La experiencia completa

Una casa abierta, como de muñecas. Dos personas viven en ella y casi no coinciden: una trabaja de día y la otra de noche.

1. **Juegas.** La tarde en el tejado y la madrugada en la cocina.
2. **Aparece alguien.** A las siete hay una persona desayunando. Si pintas otra hora, ya no está.
3. **Aparece otra,** cuando la primera se ha ido.
4. **Lo que se dejan.** Una nota, medio café, un plato tapado. Cada cosa solo existe a su hora.
5. **Haces trampa.** Media cama de noche y media de mañana: por primera vez están juntas. No se ven, pero una estira el brazo y la otra se mueve.
6. **El final.** A las 7:10 coinciden de verdad, en la escalera. La casa entera se pone a esa hora, pincelada a pincelada. Se cruzan, se paran y se van. La casa queda vacía, en la hora real del reloj de quien mira.

## Primero, la prueba: una cocina, sin personas

Hay que saber si mezclar horas engancha. Si no, lo demás no se sostiene.

- Se abre a la hora real: «Son las 14:23. Aquí también». No hace falta botón de empezar.
- El gato está en un sitio distinto según la hora (y a ratos en ninguno). Mezclando horas salen varios: «Dos gatos. Es el mismo».
- El abrigo azul es de quien trabaja de día (cuelga de 19:20 a 7:12) y el amarillo, de quien trabaja de noche (de 7:06 a 18:40). Solo coinciden hacia las 7:10. Los textos lo descubren si se encuentra; no lo anuncian.
- Mandos pensados: arrastrar; rueda del ratón; con teclado, flechas para moverse y Espacio o Mayús+Espacio para pasar media hora. Junto al dedo, la hora que hay ahí. Botones «Deshacer» y «Poner en hora» (todo vuelve al reloj real, pincelada a pincelada).

## Cómo se hace

1. `taller/cuarto.c` (hecho, por afinar) calcula la cocina entera a cada hora: sol, luna, lámpara, cielo, objetos y gato. Dos formatos: `ancha` (3:2) y `alta` (3:4, otra sala con techos altos).
   Compilar y probar: `gcc -O3 -march=native -ffast-math -fopenmp taller/cuarto.c -o /tmp/cuarto -lm && MU=4 /tmp/cuarto ancha CARPETA 7.17 13`. `MU` son las muestras: 4 para probar (3 s por hora), 12 o más para la buena.
2. Unas 39 horas, más juntas donde cambian cosas: 0 1.5 3 4.5 5.5 6 6.5 7 7.17 7.5 8, cada media hora hasta las 21, 22 y 23. Reducidas a unos 750×500 en webp.
3. Otro programa hace las pinceladas, comunes a todas las horas: parte de `../cueva/taller/pared.mjs`, siguiendo los bordes de varias horas a la vez y con trazo pequeño donde alguna vez hay detalle (gato, tazas, abrigos). Salen el centro de cada pincelada y el relieve del óleo.
4. En la página, WebGL2: las horas en un `TEXTURE_2D_ARRAY`; un mapa pequeño de horas (sin dar la vuelta en 24, para poder interpolar) que se cambia con el dedo; cada punto toma la hora y el color del centro de su pincelada. Entre dos horas, cada pincelada salta en su propio momento: así las sombras avanzan a brochazos y no hay fundidos dobles.
5. Las agujas del reloj se pintan en el sombreador, con la hora que haya en el reloj. La esfera está vacía a propósito.

El cuadro se ve entero, sin recortar, con el texto debajo (móvil de pie) o al lado (tumbado). Letra pensada: Averia Serif Libre, alojada aquí. Fondo azul petróleo.

## Por arreglar en el primer cálculo

Solo se han mirado las 7:10 y las 13:00 en `ancha`, con pocas muestras. `alta` y la noche están sin ver.

- La ventana sale quemada de día y las casas de enfrente, demasiado grandes y pálidas: bajar el cielo y los tejados, y que se vea más cielo.
- Puntos negros sueltos, sobre todo en paredes y techo.
- El sol de las 7:10 en la pared derecha es demasiado fuerte.
- Con luz de lámpara, los azulejos azules se van a verde. Bien si es poco.
