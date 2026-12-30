# Perro mojado

Un perro grande y peludo, lleno de barro. Lo mojas, lo frotas y, cuando menos conviene, se sacude y te pone perdida la pantalla.

**Pruébalo:** https://chuchivic.github.io/cacharros/perro/ (es una prueba: no está en la portada ni en la lista, y lleva `noindex`)

## Cómo se juega

- Decide lo que hay bajo el dedo al tocar. **En el aire**, sale agua, y se puede arrastrar hasta el perro. **Sobre el perro**, el dedo frota y peina. **Sobre una gota del cristal**, la limpia.
- El barro seco no sale: el agua lo ablanda y frotar se lo lleva. Una vez limpio, frotar lo escurre y lo ahueca.
- **Antes de sacudirse avisa**: se queda quieto, mira de reojo y tensa el cuello. Hay que sostener la **toalla** hasta que acabe. Con un toque suelto aguanta un segundo.
- Rascarle donde le gusta (detrás de las orejas, la grupa y el pecho) le quita las ganas de sacudirse. El agua en la cara se las da.
- Dura un minuto, o menos si queda limpio y seco. El mejor baño se guarda en `localStorage` (`perro.record`).
- Con teclado: flechas, mover la mano; espacio, mojar o frotar; `T`, toalla; `Intro`, otra vez.

## Cómo funciona

- `js/bulto.js`: un cuerpo hecho de cápsulas: distancia a la piel, malla y puntos donde nace el pelo. No sabe que es un perro.
- `js/pelo.js`: el motor del pelo y del agua que lleva. No sabe nada de la pantalla.
- `js/gotas.js`: las gotas sueltas.
- `js/perro.js`: las cápsulas y los huesos del perro, el largo y el color de cada pelo, los gestos y el humor.
- `js/juego.js`: las reglas, sin pantalla.
- `js/pelaje.js`: dibuja los pelos y la piel, con su luz.
- `js/escena.js`: el patio, los ojos, la manguera, la toalla, las gotas del cristal y la cámara, con [three.js](../vendor/three-0.180.0/).
- `js/sonido.js`: todo calculado.
- `js/main.js`: el dedo, las frases y la calidad que baja sola.

### La física

La unidad es medio metro. Hay 560 mechones guía en móvil y 680 en ordenador, cada uno una cadena de ocho nudos que nace en la piel.

- **Cada nudo** tiene peso, un muelle que lo lleva hacia donde está peinado, una longitud que no cambia y un choque contra las cápsulas de su zona.
- **El agua es masa.** Mojado, el nudo pesa hasta cuatro veces más y su muelle afloja: por eso cuelga. No hay una postura de «mojado» escrita.
- **Baja por el mechón** según la fuerza que nota, sea la gravedad o el giro. La gota de la punta se suelta cuando ya no aguanta, y cuanto más tira la fuerza, menor es la gota (ley de Tate).
- **La sacudida** solo gira el cuerpo sobre su eje: una onda de 4,7 vueltas por segundo que sale de la cabeza y llega a la cola unas tres décimas después. Las gotas salen de las puntas porque la fuerza las arranca, con la velocidad que llevaba la punta. La que sale es la que pierde el pelo.
- **En el cristal** solo hay gotas que han llegado volando hasta él. En la toalla, también.
- **Frenos.** Cada nudo se frena con el anterior. Sin eso, la cadena entera resuena y el pelo mojado no para quieto.
- 120 pasos por segundo en calma y 230 al sacudirse.

### El dibujo

- Hay 15.000 pelos en móvil y 27.000 en ordenador. Cada uno sigue a sus tres mechones más cercanos. Seco va por su lado; mojado se junta en la punta de su mechón. Eso apelmaza el pelo.
- Las posiciones de los mechones van en una textura y el resto lo hace la tarjeta gráfica. La luz se calcula por vértice.
- El contraluz enciende los pelos del borde, donde hay poco pelo detrás.
- Las gotas del cristal vuelven a mirar lo ya pintado, del revés, como una lente.

### Lo que no se ve a primera vista

- Al apuntar al aire por encima del perro, el agua sube en arco para caerle encima. Apuntando al perro, va recta.
- Solo hay barro donde llega la mano.
- Las orejas son péndulos colgados de la cabeza. El aleteo suena cuando la cabeza cambia de lado.
- La cola sube y baja con el humor, y al rascarle la grupa o el pecho la pata se va sola.
- El pelo de la cara crece menos al esponjarse, para que se le vean los ojos.
- La primera sacudida va a cámara lenta. Con «reducir movimiento», no.
- Si va justo, baja primero la nitidez y después el número de pelos, que se hacen más gordos.

## Pruebas

- `node perro/pruebas/fisica.mjs`: que el pelo no atraviesa el cuerpo, que mojado cuelga más, que el agua cuadra, que vuelve al reposo sin temblar y los milisegundos. Con `partida`, además, dos minutos jugados. Medio minuto.
- `node perro/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, capturas en cuatro tamaños y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- [`pruebas/bloque.html`](https://chuchivic.github.io/cacharros/perro/pruebas/bloque.html): el bloque peludo con el que se probó el motor, con sus cuadros por segundo.
- En la dirección, `?fps` enseña los cuadros por segundo, `?guias=` y `?pelos=` cambian las cantidades y `?para` no arranca el reloj (se adelanta con `perro.haz(segundos)`).
