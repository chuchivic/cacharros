# El atasco fantasma

Prueba, fuera de la portada y de las listas: <https://chuchivic.github.io/cacharros/atasco/>. Una rotonda llena donde todo fluye. Tocas un coche, frena un segundo y aparece un atasco que ya no se va, sin nada delante. Luego te toca deshacerlo con un solo coche.

## Cómo se juega

- **Mirar.** Un toque frena un coche. La cola roja va hacia atrás mientras los coches van hacia delante, y cada conductor le echa la culpa a algo.
- **Arreglarlo.** El coche que tocaste pasa a ser el tuyo. Mantener pulsado acelera y soltar levanta el pie. La banda clara del suelo es el hueco que llevas delante.
- **Seguir.** Cada victoria mete otro coche, de autoescuela, que se cala al entrar. Se empieza con 16 y caben 20. Se guarda el récord (`localStorage`, clave `atasco`).

En Ajustes se cambia cuántos coches hay. Con pocos, el atasco se deshace solo.

## Archivos

- `js/trafico.js`: el motor (abajo). No sabe nada de dibujos.
- `js/pista.js`: de metros recorridos a sitio y rumbo.
- `js/escena.js`: la rotonda, los coches, las luces y la cámara. Todo hecho con código.
- `js/sonido.js`: el sonido, calculado.
- `js/main.js`: las rondas, los gestos y lo que se dice.

## Cómo funciona el motor

Cada conductor mira solo al de delante y decide cuánto acelera según su velocidad, el hueco y lo deprisa que se acerca. Es el modelo IDM, de los que se usan para estudiar el tráfico. El atasco no está programado en ningún sitio: sale solo.

Con más de unos 13 coches, la fila aguanta en equilibrio, pero cualquier frenazo crece de coche en coche. Los valores de `TIPO` están elegidos para tres cosas a la vez:

- sin tocar nada, se circula bien minutos enteros;
- pisando a fondo, o yendo pegado como los demás, no se arregla nunca;
- a un 60 % de la velocidad de crucero y sin parar, se deshace en unos 25 segundos.

Se gana cuando el más lento pasa de un tercio de la velocidad de crucero durante cinco segundos, o diez si acaba de entrar uno.

El tiempo de la calle va 1,4 veces más deprisa que el real (`RITMO`).

## De dónde sale

Del experimento de Sugiyama y otros (2008): 22 coches en un círculo de 230 metros, en Japón, con la única orden de seguir al de delante. Se atascaron solos. En 2018, otro equipo, el de Stern, deshizo esas ondas controlando un único coche.

## Pruebas

- `node atasco/pruebas/trafico.mjs`: las tres condiciones de arriba, de 15 a 20 coches, sin pantalla.
- `node atasco/pruebas/fotos.cjs carpeta [dedo|raton]`: gestos de verdad y fotos, con el repo servido en el 8000.
- `?fps` enseña el rendimiento y `?para` detiene el reloj, que se adelanta con `atasco.haz(segundos)`.
