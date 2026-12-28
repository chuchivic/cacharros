# A deshora

Una cocina pintada al óleo en la que cada pincelada lleva su propia hora. Eliges una hora en la tira, pintas, y ahí es esa hora. No hay nadie, pero se nota quién ha pasado. El plan de la experiencia completa está en [PLAN.md](PLAN.md).

- **Se abre a la hora de tu reloj.** Lo que no tocas sigue en hora solo.
- **El pincel lleva la hora de la tira.** Al entrar lleva la más distinta a la tuya: la noche si es de día, y al revés. Tocar basta; frotar no deshace.
- **Primera parte:** el gato tiene seis sitios. Las huellas de la tira dicen a qué hora está en cada uno. No hace falta verlos a la vez.
- **Segunda parte:** dos abrigos, dos tazas, una nota y un plato tapado, de dos personas que casi no coinciden. Hay que tener los seis a la vista a la vez. Lo pequeño, una vez encontrado, no se borra al pintar al lado.
- **El reloj de la pared** marca la hora que haya en el reloj.
- **Si pintas mucho y no sale nada**, una pista.
- **Mandos**: dedo, lápiz o ratón; la rueda cambia la hora; con teclado, flechas y Espacio pintan, más y menos cambian la hora (Control+Z deshace).
- **Sonido** puesto: empieza con el primer toque o tecla. Grillos o pájaros, según cuánta cocina esté de noche o amaneciendo.
- Si nadie toca nada, una pincelada enseña cómo va y se deshace sola. Con «reducir movimiento» no sale, y los cambios son al momento.

`?hora=7.2` abre a esa hora.

## Por dentro

- `js/cocina.js`: el mapa de horas, los gestos y los textos (casi todos en `GATOS`, `COSAS` y `mira`).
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

Con `TANDA=1/2` y `TANDA=2/2` se parten en dos.
