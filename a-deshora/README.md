# A deshora (prueba, sin enlazar)

Una cocina pintada al óleo en la que cada pincelada lleva su propia hora. Arrastras a la derecha y ahí se hace más tarde; a la izquierda, más temprano. No hay nadie, pero se nota quién ha pasado. El plan de la experiencia completa está en [PLAN.md](PLAN.md).

- **Se abre a la hora de tu reloj.** Lo que no tocas sigue en hora solo.
- **El trazo coge la hora que hay donde empieza y la estira.** Al subir o bajar, pinta con la que lleva. Un paseo de lado a lado son unas 15 horas.
- **El reloj de la pared** marca la hora que haya en el reloj.
- **El gato** tiene seis sitios. Con paciencia salen los seis a la vez en apaisado y cinco en vertical, donde dos casi se tocan.
- **Tres parejas**: los abrigos, las tazas, y la nota y el plato tapado. Son de dos personas que casi no coinciden. Si están las tres a la vez, pasa algo.
- **Mandos**: dedo, lápiz o ratón; la rueda; y con teclado, flechas, Espacio y Mayúsculas+Espacio (Control+Z deshace).
- **Sonido** apagado al entrar. Grillos o pájaros, según cuánta cocina esté de noche o amaneciendo.
- Si nadie toca nada, una pincelada enseña cómo va y se deshace sola. Con «reducir movimiento» no sale, y los cambios son al momento.

`?hora=7.2` abre a esa hora.

## Por dentro

- `js/cocina.js`: el mapa de horas, los gestos y los textos (todos en `mira`, `NG`, `PAR` y `FALTA`).
- `js/cuadro.js`: el dibujo, en WebGL2. Una pasada pequeña guarda por dónde va cada pincelada; la otra pinta.
- `js/sonido.js`: el sonido, sintetizado.
- `pintura/`: las pinceladas de cada formato (`ancha` y `alta`), hechas por el taller. No se editan a mano.
- `fuentes/`: Averia Serif Libre, con licencia SIL Open Font.

## Volver a hacer la pintura

Hacen falta gcc, Node e ImageMagick. Unos 6 minutos por formato con cuatro núcleos.

```
gcc -O3 -march=native -ffast-math -fopenmp taller/cuarto.c -o /tmp/cuarto -lm
mkdir -p /tmp/ancha && MU=8 /tmp/cuarto ancha /tmp/ancha 0 1.5 3 4.5 5.5 6 6.5 7 7.17 7.5 $(seq 8 .5 21 | sed 's/\.0//') 22 23
node taller/pinceladas.mjs ancha /tmp/ancha
```

Y lo mismo con `alta`. Para probar cambios, `CHICO=.5 MU=4` tarda un segundo por hora.

## Pruebas

`node pruebas/pagina.cjs http://localhost:8000/a-deshora/ [carpeta para capturas]` (con Playwright). Dedo, ratón, rueda y teclado, en seis tamaños de pantalla. Sin carpeta va más deprisa: no hace capturas y pinta con menos puntos.
