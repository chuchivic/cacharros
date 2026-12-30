# Flan (prueba)

Una mesa de postres. Cae un flan del molde, tiembla, y se le puede dar con el dedo, coger, lanzar y apilar.

**Pruébalo:** https://chuchivic.github.io/cacharros/flan/

**El camarero:** https://chuchivic.github.io/cacharros/flan/camarero/ (también desde «Ajustes»)

Es una prueba: no sale en la portada ni en la lista. Para darlo por bueno le faltan la foto, compartir y contar visitas.

## Cómo se juega

- **Tocar** un postre lo hace temblar. **Arrastrarlo** lo coge: se estira, se balancea y se suelta donde sea; lanzado, bota y rueda.
- **Arrastrar la mesa**, darle un golpe o sacudir el móvil los mueve a todos. En iPhone hay que dar permiso en «Ajustes».
- El reto no se explica: una torre de tres o más que aguante tres segundos quieta recibe una guinda. La mejor altura se guarda en `localStorage` (`flan.record`).
- «Otro» saca flan, gelatina o pudin, hasta ocho. «Recoger» barre la mesa. En «Ajustes», el sonido y la dureza.
- Con teclado: espacio toca, las flechas mueven la mesa y `O` saca otro.

### El camarero

Llevar los postres a la mesa sin que se caigan y antes de que el cliente se impaciente. Cuatro viajes, cada uno con su cliente:

1. Un flan, camino recto. Perdona un arranque torpe.
2. Dos flanes apilados y tres escalones.
3. Una gelatina y dos puertas batientes: hay que esperar a que se aparten.
4. Pudin, flan y gelatina, con un gato que cruza dos veces y se sienta en medio.


- La bandeja va detrás del dedo: cuanto más lejos, más deprisa. Al soltar, frena sola.
- Cuenta como servido si se para sobre la alfombra, a tiempo y con todo de pie; entonces el cliente se lo come de un bocado. Si se cae, un toque lo repite.
- Con teclado: las flechas mueven la bandeja y espacio repite. El viaje abierto y los mejores tiempos se guardan en `flan.camarero`.

## Cómo funciona

- `js/fisica.js`: los cuerpos blandos, los contactos, la mano y la torre. No sabe nada de la pantalla.
- `js/caramelo.js`: el caramelo. Tampoco.
- `js/piel.js`: la malla que se ve y sus materiales.
- `js/escena.js`: la habitación, el mantel, el plato, los moldes y la cámara, con [three.js](../vendor/three-0.180.0/).
- `js/sonido.js`: todo sintetizado.
- `js/main.js`: el dedo, los moldes, la torre, las frases y la calidad que baja sola.
- `js/camino.js`: el viaje del camarero, sin pantalla: la bandeja, los escalones y lo que cuenta como llegar.
- `js/pasillo.js`: el pasillo, las puertas, la mesa y el camarero de una rueda. Amplía `escena.js`.
- `js/gente.js`: los cuatro clientes y el gato, hechos de formas redondas, con sus caras y sus andares.
- `js/camarero.js`: el dedo, las frases y el bucle del camarero. La página está en `camarero/`.

### Los postres

Cada `Cuerpo` son 114 puntos: seis pisos de diecinueve, unidos por tetraedros. Se mueve con XPBD, ocho pasos por cuadro.

- **Dureza y volumen.** Cada tetraedro resiste a cambiar de forma (`mu`) y de volumen (`la`), con el modelo Neo-Hooke de Macklin y Müller (2021). Además, cada postre corrige su volumen entero en cada paso: no se aparta más de un 2 %, y solo en los golpes.
- **El temblor.** La frecuencia no está escrita en ningún sitio: sale del tamaño, el peso y la dureza. Son unos 4,4 Hz el flan, 6,3 la gelatina y 7 el pudin. `freno` quita solo la deformación, no el movimiento del conjunto, y así un flan lanzado no se frena en el aire.
- **Contacto.** Los puntos de uno contra los triángulos del otro, con rozamiento. Lo que está quieto se pega un poco (`pega`), de ahí el chupetón al levantarlo. Al tocarlo se agarra más (`AGARRE`), para que tiemble en vez de resbalar; al cogerlo, ese agarre se quita.
- **La torre.** Cada piso pesa un 12 % más que el anterior. Se comba porque los de abajo ceden de verdad, no hay ninguna animación. Con tres flanes aguanta; con cuatro casi nunca, salvo con un pudin debajo.
- **Dormir.** Lo que para se duerme y no se calcula ni se pinta hasta que algo lo toca.

Los números de cada postre están en `POSTRES`, al principio de `fisica.js`.

### El caramelo

Es una película con grosor sobre la piel del postre, extendida en un disco de 64 × 64. Corre hacia donde tira la gravedad de cada punto, contando el tirón del temblor. Lo que rebosa por el borde o cuelga demasiado pasa al postre de abajo, a una gota o al charco del plato. En el mantel se embebe. El volumen total no cambia.

### El dibujo

- La tarjeta gráfica mueve la piel fina con los 114 puntos de la física: lo que se ve deformarse es lo que choca.
- La luz del flan entra un poco por los bordes finos. La gelatina refracta lo que tiene detrás y tiñe la luz que deja pasar a la mesa.
- Si va justo, primero baja la nitidez y después la gelatina deja de refractar. Con todo quieto no pinta.

### El viaje

- **La bandeja no se mueve.** Está siempre en el origen y lo que corre es el mundo. Los acelerones, los escalones y los pasos les llegan a los postres como inercia (`mundo.inercia`), y el suelo es otra superficie que se mueve más abajo (`mundo.piso`). Así valen tal cual la física, el caramelo y las sombras.
- **Se inclina.** La bandeja es un balancín: con el acelerón se vence hacia atrás y tarda en volver. Inclinada, el peso tira de lado. Avisa de que algo se va y es lo que más tira cosas.
- **Los números están en `PASO`** y los viajes en `VIAJES`, al principio de `camino.js`. En la bandeja los postres rozan y se pegan mucho menos que en el plato (`resbala` y `pringue`): si no, un flan solo no se inmuta con nada.
- **El bote de los pasos es muy pequeño a propósito.** Más grande, a cierta velocidad coincidía con la frecuencia del flan y lo tiraba sin que se pudiera evitar.
- **La puerta** va y viene con un muelle. Se la puede empujar, pero el golpe frena la bandeja, y eso es lo que tira la gelatina. Pasar despacio es peor que esperar: da en los dos sentidos.
- **El gato** echa a andar cuando la bandeja está a 12, maúlla y se sienta un segundo y medio. Si se le da, sale corriendo y la bandeja rebota; al gato no le pasa nada.
- **La cámara se abre** con una puerta, un gato o el cliente por delante. En el móvil, sin eso, no se veían a tiempo. La bandeja no cambia de sitio en la pantalla, para que el dedo mande igual.
- **El cliente** mira la bandeja y cambia de humor (`humor`): espera, mete prisa con cinco segundos, se enfada si se acaba el tiempo y se apena si algo cae. Para comer usa la misma mano que coge los postres en la mesa libre (`mundo.coge`): el flan se estira de verdad. Lo único fingido es que encoge al llegar a la boca.
- Los ventanales de la pared son los mismos por los que entra el sol: la función `ventana` de `piel.js` calcula las dos cosas.

### Lo que no se ve a primera vista

- Solo se puede apuntar en dos direcciones, así que el fondo se pone solo: lo que se lleva en la mano se coloca a la profundidad de lo que hay debajo, y un imán flojo ayuda a centrarlo.
- El toque empuja siempre de lado, porque hacia el fondo no se vería temblar.
- El imán ayuda a la puntería, no al equilibrio: con un dedo simulado, una torre de tres sale unas 15 de cada 16 veces en el móvil, pero solo unas 10 en una pantalla de ordenador, donde el piso de en medio se vence mientras se trae el tercero. Está por mirar.
- La cuchara y el corte no están, pero cada `Cuerpo` lleva sus propios tetraedros, masas y piel. Cortar sería repartir los tetraedros entre dos cuerpos y volver a calcular la piel y sus pesos, que hoy son iguales para todos los del mismo tipo.

## Pruebas

- `node flan/pruebas/fisica.mjs`: volumen, energía, torres, que nada atraviese nada, caramelo y milisegundos con ocho a la vez. Unos segundos.
- `node flan/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, capturas en móvil y ordenador y gestos de verdad. Escenas: `movil`, `pc`, `tumbado`, `temblor`, `tacto` y `raton`.
- `node flan/pruebas/camino.mjs [viaje]`: viajes enteros con conductores de distinto pulso. El fino llega, el lento llega tarde y el bruto lo tira.
- `node flan/pruebas/camarero.cjs [carpeta] [escenas]`: el camarero en el navegador, con un dedo que reacciona 150 ms tarde y con toques de verdad. Escenas: `uno`, `dos`, `tres`, `cuatro`, `caras`, `cae`, `pc`, `tumbado` y `tacto`.
- En la dirección, `?fps` enseña los cuadros por segundo, `?q=0` fuerza la calidad baja y `?para` no arranca el reloj (se adelanta con `flan.haz(segundos)` o `camarero.haz(segundos)`). En el camarero, `?viaje=3` va directo al tercero.
