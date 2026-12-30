# La vuelta

Una tortilla de patatas en la sartén. Se le pone el plato encima, se sujeta y se le da la vuelta de un tirón. Corto, se parte; pasado, sale volando.

**Pruébalo:** https://cacharros.eu/vuelta/

## Cómo se juega

- **El plato** está en la encimera. Se arrastra hasta la sartén y se queda boca abajo encima, apoyado en el borde.
- **Sujetar y tirón.** Con el plato puesto, el dedo en cualquier sitio sujeta. Un tirón hacia arriba le da la vuelta: lo deprisa que sube el dedo es lo deprisa que gira la muñeca. Basta un tirón corto: con el impulso, la vuelta se acaba sola.
- **Si vas despacio**, lo pegado no se arranca: al levantar la sartén, la tortilla sube con ella, y la sartén se gira para que lo veas.
- **Si te pasas**, la mano no aguanta el plato: se abre y la tortilla sale por donde iba: a la encimera, contra la nevera, al suelo, al perro (que la coge al vuelo) o, alguna vez, a la campana o al techo. El plato, si cae fuerte, se rompe.
- **Si sale bien**, cae en el plato, la sartén vuelve al fuego y la tortilla resbala dentro con su ruido.
- Tras un fallo, un toque trae otra tortilla al momento (si no, llega sola a los tres segundos).
- Con teclado: `P` pone el plato y espacio da la vuelta; con mayúsculas, a lo loco, y con `Ctrl`, despacio.

### Las mesas

Van en orden: se pasa a la siguiente con una vuelta buena. La mesa y la mejor racha de vueltas buenas seguidas se guardan en `localStorage` (`vuelta.mesa`, `vuelta.marca`).

1. **Bien cuajada.** Dura, poco pegada. Perdona mucho.
2. **Jugosa.** La de verdad: el centro está crudo, se dobla, gotea y se parte por ahí.
3. **De doce huevos.** Más grande, más gorda y casi el triple de pesada: a la misma velocidad, la mano aguanta peor.
4. **Con la sartén ardiendo.** Humea desde el principio, se va pegando y al rato se quema. Hay prisa.

Al acabar la cuarta sale el final (`#fin`) con el botón de compartir. La racha se ve en «Ajustes», donde también se vuelve a cualquier mesa ya alcanzada.

## Cómo funciona

- `js/fisica.js`: la tortilla, la sartén, el plato, la mano y la cocina, vistos de lado. No sabe nada de la pantalla.
- `js/mesas.js`: las cuatro tortillas y sus sartenes.
- `js/escena.js`: la cocina, el perro, la sartén, el plato, el fuego, el humo, las gotas y la cámara, con [three.js](../vendor/three-0.180.0/). Todo hecho por código. No hay manos: el brazo vendría hacia la cámara y taparía la sartén.
- `js/tortilla.js`: la malla que se ve, sacada del corte de la física.
- `js/sonido.js`: todo calculado.
- `js/main.js`: el dedo, las mesas, las frases, la cámara (sigue a lo que vuela), la cámara lenta, el amago y la calidad que baja sola.

### La física

**El resultado no está escrito en ningún sitio.** La vuelta es un giro en el plano de la pantalla (el mango apunta hacia ti), así que la física es de lado, en dos dimensiones, como en La tostada. Todo en metros, segundos y gravedad de verdad, a 2.000 pasos por segundo (unos 5 ms de cálculo por cuadro).

- **La tortilla** es un corte por el diámetro: una tira de 29 columnas por 3 filas de puntos, unidos en triángulos. Cada triángulo resiste a deformarse y a cambiar de área con el mismo Neo-Hooke de Macklin y Müller que los postres de `flan/`, pasado a dos dimensiones. Como un disco no es una tira, cada columna pesa y aguanta según lo ancha que es la tortilla ahí (la cuerda del círculo): el centro manda más que los bordes.
- **Cuajada por zonas.** Cada triángulo sabe lo cuajado que está: más por fuera y por abajo, que ha tocado la sartén; menos en el centro y arriba. De eso salen su dureza y lo que estira antes de romperse.
- **Se rompe como la tela de `tela/`:** no se borra nada a mano. El triángulo que estira más de la cuenta durante unos milisegundos se suelta; la grieta empieza por la cara que más estira al doblarse y sigue por lo menos cuajado. Las columnas no se rompen por dentro, así que un trozo suelto sigue siendo tortilla.
- **Gotea.** Lo crudo de la cara de arriba, y de cualquier grieta, suelta gotas cuando le queda hacia abajo y la empujan. Las gotas caen de verdad y se quedan donde dan.
- **Se pega a la sartén** por abajo, con una zona más pegada en un sitio al azar. Cada punto pegado vuelve a su sitio con una fuerza que tiene tope (más hacia fuera que de lado) y se despega si se aparta más de unos milímetros **o si se aparta deprisa**: el huevo pegado aguanta un tirón lento y se arranca con uno seco (`arranca` en `mesas.js`). La cuarta se pega más cuanto más espera.
- **La sartén y el plato** son sólidos, con su grosor. La sartén va siempre en la mano. El plato también, hasta que la mano no puede con él.
- **La mano** sujeta el plato contra la sartén con una fuerza que no es infinita: en cada paso se calcula lo que hace falta para que el plato siga a la sartén (su peso, lo que acelera y lo que empuja la tortilla). Y no sigue a cualquier muñeca: cada mesa tiene una velocidad de giro (`escapa` en `mesas.js`) a partir de la cual el plato se escapa. Suelto, el plato es un cuerpo libre, con su peso y su giro, que choca con la cocina y se rompe si cae fuerte.
- **La muñeca** gira lo que sube el dedo, alrededor de un eje un poco por debajo de la sartén, y la levanta mientras gira para que el plato, boca abajo, no dé en el fuego. Es un muelle con tope de velocidad, y el tope crece con lo deprisa que sube el dedo (medido con el reloj de los toques, no con el de la física). Si el dedo se levanta a medio camino pero iba deprisa, la muñeca acaba la vuelta con ese impulso: un tirón corto y seco da la vuelta entera.

### Por qué hay un punto justo

Nadie elige el resultado. Sale de dos cosas que tiran en contra:

- **Despacio**, la tortilla se aparta de la sartén despacio y lo pegado aguanta. Al levantar la sartén, se va con ella.
- **Deprisa**, el giro arranca lo pegado, pero la mano no sigue a la muñeca: pasado lo que aguanta cada mesa, el plato se va. Más deprisa es siempre más riesgo, nunca menos.

Lo que sale según lo deprisa que sube el dedo, en pantallas por segundo, con cinco zonas pegadas distintas. Un arrastre tranquilo va a 0,5; un tirón normal de pulgar, a 2 o 3; uno a lo bestia, a 5 o más:

| Dedo | Bien cuajada | Jugosa | De doce huevos | Ardiendo |
|---|---|---|---|---|
| 0,3 | bien | pegada | casi siempre pegada | casi siempre pegada |
| 0,6 | bien | pegada o bien | pegada o bien | pegada o bien |
| 1,5 | bien | bien | bien | bien |
| 2 | bien | bien | bien | bien |
| 3 | bien | bien | vuela (al perro) | vuela (al perro) |
| 5 o más | vuela | vuela | vuela | vuela |

La de doce huevos pesa el triple y la de la sartén ardiendo tiene prisa: las dos piden un tirón decidido pero no a lo loco.

### Lo que no se ve a primera vista

- **El disco de tres dimensiones** se hace con el corte: cada columna se estira hacia el fondo lo que mide la cuerda del círculo en ese punto, y el borde se redondea. Donde se ha roto, se tapa con la cara de dentro, con su patata.
- **La cámara** va de cerca: la sartén, el plato y la tortilla, con lo justo alrededor. Cuando algo vuela, va detrás de la tortilla (y del plato mientras siga entero), no de toda la cocina.
- **La cámara lenta** solo llega cuando el plato se ha escapado, durante medio segundo de física: mientras el dedo manda, el tiempo es el de verdad.
- **Lo pegado se enseña.** Si la tortilla se queda en la sartén, la sartén sube y se gira hacia quien mira, para que se vea dentro. Ese giro solo se dibuja: la física sigue de lado.
- **La nevera** es un sólido más: lo que sale disparado hacia la derecha se estampa en ella y cae junto al perro, a la vista.
- **El perro** no es física: mira la tortilla y, si un trozo grande le pasa cerca de la boca, lo coge al vuelo y se lo come.
- **En el techo y en la campana** la tortilla se pega como a la sartén y se va despegando con su peso.
- **Las mesas** y el estado se guardan con `vuelta.mesa` (la última alcanzada) y `vuelta.marca` (la mejor racha).

## Pruebas

- `node vuelta/pruebas/fisica.mjs`: vueltas a distintas velocidades en cada mesa, sin pantalla. Lleva el plato con un dedo de mentira, como en la página, y comprueba que nada atraviesa la sartén y que la tortilla quieta no se rompe.
- `node vuelta/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, partidas en móvil, tumbado y ordenador con sus comprobaciones, toques de verdad, teclado, y `portada`, que hace `portada/vuelta.jpg` y sus recortes. Si el Chromium de Playwright no es el que toca, `CHROME=ruta`.
- En la dirección, `?fps` enseña los cuadros por segundo, `?mesa=3` va directo a la tercera (de 1 a 4) y `?para` no arranca el reloj (se adelanta con `vuelta.haz(segundos)`).
- `pruebas/ver.html`: la física sola, dibujada en 2D, para ver qué pasa por dentro (`?mesa=1&T=.3&zoom=1.5`).

## Licencia

Todo es del repositorio salvo [three.js](https://github.com/mrdoob/three.js) (MIT), de `vendor/`. La cocina, el perro, los sonidos y las texturas están hechos por código.
