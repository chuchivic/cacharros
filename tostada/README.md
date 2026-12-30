# La tostada

Por qué cae siempre por la mantequilla. Se empuja una tostada, cae, y luego se sube la mesa hasta que deja de pasar.

**Pruébalo:** https://chuchivic.github.io/cacharros/tostada/

## Cómo se juega

- **Empujar la tostada**, en ella o arrastrando de lado desde cualquier sitio.
- **Arrastrar hacia arriba o abajo** mueve la mesa, de 16 cm a 3,2 m. Se engancha un poco en 75, que es una mesa normal. También vale la rueda del ratón.
- **Un manotazo** (un gesto muy rápido) la lanza sin tiempo de girar y también cae bien. No se dice: se descubre. Cuenta a partir de la tercera, para que las dos primeras caigan como siempre.
- La explicación sale una vez, la primera que cae bien desde una mesa alta. Es el final para `siguiente.js`.
- Con teclado: flecha derecha o espacio empujan, con mayúsculas es un manotazo, y arriba y abajo mueven la mesa.

## Cómo funciona

- `js/fisica.js`: la tostada, el canto de la mesa y el suelo. No sabe nada de la pantalla.
- `js/escena.js`: la cocina, la vara, el ratón, la luz y la cámara, con [three.js](../vendor/three-0.180.0/). Todo está hecho por código.
- `js/sonido.js`: todo calculado.
- `js/main.js`: el dedo, las frases, la cámara lenta, el ratón y la calidad que baja sola.

### La física

Es un rectángulo rígido de 11 × 1,4 cm visto de lado, con 3.000 pasos por segundo. **El resultado no está escrito en ningún sitio.** Al asomar más de la mitad, vuelca sobre el canto y se va girando; lo que gira depende del tiempo que tarda en llegar abajo.

| Mesa | Empuje | Vueltas | Cae |
|---|---|---|---|
| 75 cm | con calma | 0,56 | por la mantequilla |
| 1,3 m | con calma | 0,74 | según le dé |
| 1,6 m | con calma | 0,82 | bien casi siempre |
| 2,4 m | con calma | 1 | bien |
| 75 cm | manotazo | 0,15 | bien |

- Empujada con calma no pasa de 0,3 m/s, aunque el dedo vaya más deprisa: si no, cualquier gesto sería un manotazo.
- La mantequilla se pega y no bota. El pan es blando: al caer plano se frena, porque como tabla rígida se daba la vuelta después de tocar el suelo.
- No hay aire.

### Lo que no se ve a primera vista

- **La estela** son posiciones de verdad, una cada 36 milésimas. Es la explicación: se ve la vuelta a medias o entera.
- **La vara** es la gráfica. Cada caída deja una rebanadita a la altura que tenía la mesa: amarilla si cayó bien, marrón si no.
- La puerta, el interruptor, la balda y el reloj están a su altura real, para que se note lo alta que es la mesa.
- Con la mesa alta, la cámara se acerca arriba para poder empujar y luego baja con la tostada.
- El ratón tarda lo que tenga que andar. Si cae otra antes de que acabe, desaparece con la suya.
- Con «reducir movimiento» no hay cámara lenta ni la cámara sigue la caída.

## Pruebas

- `node tostada/pruebas/fisica.mjs`: cientos de caídas sin pantalla. Si se toca la física, la tabla de arriba sale de aquí.
- `node tostada/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, capturas en cuatro tamaños y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- En la dirección, `?fps` enseña los cuadros por segundo y `?para` no arranca el reloj (se adelanta con `tostada.haz(segundos)`).
