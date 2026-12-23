# Púas

Un charco de ferrofluido que se eriza cuando le acercas un imán. El imán es tu dedo.

- **Pulsa y arrastra**: acercas un imán. Con varios dedos hay varios imanes, que se atraen o se repelen.
- **Doble toque**: clavas un imán. Tócalo para soltarlo.
- **Arrastra fuera del plato** (o con el botón derecho): giras la cámara. La rueda acerca.
- Teclas: `1`–`4` escenas, flechas mueven un imán, `f` foto, `v` vídeo, `h` esconde los mandos.

Sin compilación y sin dependencias. Nada sale del navegador: ni el micrófono, ni tus canciones, ni las fotos.

## Qué es física

El líquido es una capa de espesor `h(x, y)` en una malla de 256 × 256, resuelta en un hilo aparte (C compilado a WebAssembly).

- **Presión magnética no local.** Las crestas concentran el campo y tiran más. Se calcula con una transformada de Fourier en cada paso. Contra ella empujan la gravedad y la tensión superficial. De esa pelea salen el umbral, la separación, el panal y la histéresis: no hay ninguna púa dibujada ni colocada.
- **Volumen.** El caudal pasa de una celda a otra, así que lo que sale de una entra en la vecina.
- **Imanes.** Suman su campo como polos bajo el plato. Entre ellos hay fuerza de atracción o repulsión.
- **Gotas.** Al saltar se quita ese volumen del charco y se devuelve donde caen.

## Qué está simplificado

- Es una capa fina con una sola altura por punto. Una púa no puede doblarse sobre sí misma ni estrangularse.
- La saturación magnética de las púas altas usa una fórmula de cierre ajustada, no las ecuaciones de Maxwell en 3D.
- La curvatura de la tensión superficial está linealizada.
- El tiempo corre unas tres veces más despacio que en un charco real de ese tamaño: así se ve pesado.
- Las gotas en vuelo son proyectiles sin física de fluido, y saltan por una regla: fuerza por encima del 84 % y una púa alta cerca del imán.
- Justo pasado el umbral se añade una agitación pequeña que ayuda a que las crestas se rompan en púas.
- Dos polos opuestos cercanos suben hacia el líquido, para que no se anulen del todo.
- La columna y la botella se resuelven sobre la superficie desenrollada.

## Qué es truco visual

- Las puntas se afilan al dibujar: la malla las deja algo redondas.
- La inclinación de las púas siguiendo el campo, y el borde redondo del charco.
- Los reflejos entre púas recorren el relieve con un solo rebote. Las luces de estudio son rectángulos calculados.
- La irisación es una película fina con espesor inventado.
- En vivo, el desenfoque es un filtro. En la foto sí se acumulan tomas moviendo el ojo por la lente.

## Medidas

`node pruebas/mide.mjs` las repite todas. También acepta una sola: `umbral`, `separacion`, `orden`, `histeresis`, `imanes`, `volumen`, `ritmo`.

Las longitudes van en longitudes capilares y el campo, relativo al crítico de la teoría de Rosensweig.

| Qué | Resultado |
| --- | --- |
| Umbral en capa plana | 0,96 del campo crítico teórico |
| Histéresis | nacen a 0,98 y se van a 0,81: un 17 % menos de campo |
| Orden subiendo despacio | panal al 0,90 (1 es perfecto; puntos al azar, 0,38) |
| Separación, campo uniforme de golpe | 6,17 → 5,46 → 4,83 → 4,58 con campos de 1,02, 1,10, 1,20 y 1,35. A 1,50 vuelve a 4,83: la malla no resuelve púas más finas |
| Separación con el electroimán | 6,06 → 5,63 → 5,31 → 5,24 → 4,82 con la fuerza al 40, 55, 70, 85 y 100 % |
| Púas con el electroimán | 27 → 51 → 58 → 58 → 78 en esos mismos puntos |
| Volumen tras 5 minutos con todo en marcha | peor caso de las cuatro escenas: 0,00002 % de diferencia |
| Ritmo a 120 pulsaciones | las púas llegan arriba 83 ms después del golpe. Con un archivo, el audio se retrasa lo justo para compensarlo; con el micrófono no se puede |

## Rehacer el núcleo

Solo si cambias `fisica/fluido.c`: `sh fisica/compila.sh` (hacen falta clang y lld).

Tipografías: Grenze y Grenze Gotisch, con licencia OFL (`fuentes/OFL.txt`).
