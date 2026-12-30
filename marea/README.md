# El agua no sube

Cómo funcionan las mareas. Parece que el mar sube y baja, pero el agua está quieta, estirada hacia la Luna, y es el puerto el que entra y sale de ella montado en la Tierra.

**Pruébalo:** https://chuchivic.github.io/cacharros/marea/

## Cómo va

1. **El puerto** (`puerto`). Se arrastra a los lados y pasan las horas. Sube, baja y vuelve a subir: dos mareas en un día.
2. **La cámara se aleja** (`sube`, `globo`) sin cortes, hasta ver el planeta desde el polo norte. El agua es un huevo de resina que apunta a la Luna. La lupa sigue enseñando el puerto y la curva apunta lo que hace el agua.
3. **¿Y por qué dos?** (`tres`, `junta`). Agua, Tierra y agua, atadas con muelles. Se acerca la Luna: la de delante corre más, la de atrás se queda rezagada y el conjunto se estira por los dos lados.
4. **El Sol** (`sol`). Se lleva la Luna a su lado (marea viva, que tapa el muelle) y luego a un ángulo recto (marea muerta).
5. **Al acabar** (`fin`), se gira la Tierra, se mueve la Luna, se quita o se deja pasar un mes entero, que dibuja en la curva las vivas y las muertas.

El dedo decide por lo que tiene debajo: la Luna se mueve y todo lo demás gira la Tierra. Con teclado: izquierda y derecha giran, arriba y abajo mueven la Luna, e Intro sigue.

## Cómo funciona

- `js/cuentas.js`: la marea, la hora y la forma de la isla. La isla está escrita dos veces, en JavaScript y en GLSL (`suelo`): si se cambia una, se cambia la otra.
- `js/mundo.js`: el planeta, el agua, el cielo, la Luna, el Sol, las luces y los muelles.
- `js/puerto.js`: la isla y lo que hay encima, con las barcas, el cangrejo y la gaviota.
- `js/capa.js`: lo dibujado encima en 2D: la hora, la lupa, la curva, el círculo de «sin marea» y las flechas.
- `js/sonido.js`: todo calculado.
- `js/main.js`: el guion, el dedo y las cámaras.
- `mapas/polo.webp`: la Tierra vista desde el polo, de los mapas de `orbita/` (`herramientas/mapa.py`): rojo, altura; verde, vegetación; azul, nieve. `luna.webp` y `relieve.webp` son los de `luna/`.

### Lo que no se ve a primera vista

- **Todo es una sola escena.** El puerto se modela en plano y el shader (`dobla`) lo curva sobre el planeta. Cerca y lejos son la misma isla: solo cambian los uniforms compartidos (`U`).
- **De lejos, todo crece** (`KT` a lo ancho, `KR` a lo alto), el agua y la isla a la vez. Sin eso la marea serían tres píxeles.
- **La escena se dibuja dos veces** por cuadro, una para la pantalla y otra para la lupa. `viste()` coloca los astros, las luces y el tamaño para cada una. Por eso, después de pintar la lupa, la Luna de la escena no está donde se ve: el dedo usa `lunaEn`, guardada antes.
- **El agua sabe a qué profundidad está el suelo** porque calcula la misma isla: de ahí salen el color y la espuma de la orilla.
- **La fase de la Luna** se pone a mano: desde el puerto es la que se vería desde la Tierra, y desde el espacio está siempre iluminada por el lado del Sol.
- **Al pasar un mes**, la lupa se queda con una luz fija para que los días no parpadeen.

### Lo que es de verdad

- **La forma**: la marea de equilibrio, `(3·cos² − 1) / 2`, con sus dos bultos iguales.
- **El Sol** tira 0,46 veces lo que la Luna, y por eso la viva sube 2,7 veces más que la muerta.
- **El mes**: 29,53 días. Entre dos pleamares pasan 12 horas y 25 minutos, porque la Luna también anda.
- **La hora y los astros**: a las 12 el Sol está encima, y al empezar la Luna es cuarto menguante, así que sale a medianoche y está encima a las 6.

### Lo que no lo es

- Ni los tamaños, ni las distancias, ni la altura del agua están a escala.
- Los continentes van dentro de la resina para que se vea el huevo: en la Tierra real desvían el agua, y cada costa retrasa y agranda la marea a su manera. Lo dice la tarjeta del final.
- En «los tres», la Luna tira con una distancia suavizada para que las tres flechas quepan.
- Mientras se gira a mano, la Luna no avanza: solo lo hace en «Un mes».

## Pruebas

- `node marea/pruebas/cuentas.mjs`: los números contra los conocidos.
- `node marea/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, partidas enteras con capturas y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- En la dirección, `?fps` enseña los cuadros por segundo y `?para` no arranca el reloj (se adelanta con `marea.haz(segundos)`).
