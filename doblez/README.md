# Doblez

Una ciudad que se dobla como una hoja de papel. Ada quiere devolver un paraguas y nadie la mueve a ella: se dobla la ciudad hasta que dos azoteas se tocan, y cruza de un salto.

**Pruébalo:** https://chuchivic.github.io/cacharros/doblez/

## Cómo se juega

- La ciudad se dobla por sus dos ríos. Se coge lo que hay más allá de uno y se arrastra hacia arriba para doblar, hacia abajo para desdoblar.
- El hilo rojo une a Ada con quien la espera: cuanto más corto, más cerca.
- Son tres encargos: el primero pide un río; el segundo, el otro; el tercero, los dos, hasta cerrar la ciudad en triángulo. Luego queda libre.
- Arrastrar de lado, o desde el cielo, gira la vista. Con dos dedos o la rueda se acerca. El muñeco baja a la calle, desde donde también se dobla.
- Con teclado: izquierda y derecha eligen río, arriba y abajo doblan.

## Cómo funciona

Nada se deforma de verdad: la ciudad se construye plana y se dobla al dibujarla.

- `js/pliegue.js`: **el motor**. Un punto plano es `(x, altura, s)`, con `s` de 0 a `FIN`. Cada doblez es un arco de largo `L` que empieza en `C[k]` y gira `T[k]` radianes; lo de después sigue recto. La cuenta está dos veces, en JavaScript (tocar, chocar, colocar a la gente) y en GLSL (pintar y sombras): **si se cambia una, hay que cambiar la otra**. `pliega(material)` se lo enseña a cualquier material de three.
- `mideCielo()`, ahí mismo: tira rayos en el corte de la ciudad para saber cuánto cielo ve cada calle. De eso salen la luz de relleno, las ventanas y las farolas: donde la otra mitad te tapa, se hace de noche.
- `js/ciudad.js`: calles, casas, puentes y azoteas en una sola malla. Ventanas, tejas y baldosas las pinta el sombreador según `aF`. También los ríos, las cascadas (que caen siempre hacia el suelo de verdad) y los choques.
- `js/vida.js`: coches, tranvías y paseantes, que avanzan solos en la tarjeta gráfica; palomas, cielo, lluvia y polvo.
- `js/gente.js`: los cuatro personajes, el paraguas y el hilo.
- `js/main.js`: los encargos (`NIVELES`), la mano, la física del doblez, las cámaras y el cuento.
- `js/sonido.js`: todo sintetizado. Suena desde el primer toque.

## Lo que no se ve a primera vista

- **La solución de cada encargo se calcula al arrancar** (`sol`), buscando los ángulos en que se juntan las dos azoteas. Las casas que estorbarían se hacen más bajas (`limita`). Cerca de la buena, la ciudad tira sola un poco.
- **Las torres no se pueden mover de sitio sin más.** Dos azoteas solo llegan a tocarse por un río si están a la misma distancia de él y en el mismo carril `x`. En el tercero, si la vecina está muy cerca del río, el techo choca con el suelo antes de llegar. Al tocar algo, mirar que `Doblez.choca(n.sol)` dé `null` en los tres.
- **En el salto gira la cámara, no solo Ada**: acaba de pie y es la ciudad la que se ha dado la vuelta. Con «reducir movimiento» no hay giro.
- Las sombras solo se recalculan cuando la ciudad se mueve. Si el aparato no llega, baja la resolución.

`?quieta` no arranca el bucle; `Doblez.avanza(1/60)`, `Doblez.dibuja()` y `Doblez.pon(a, b)` (los dos ángulos) sirven para las pruebas.
