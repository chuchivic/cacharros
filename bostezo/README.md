# No bosteces

Un minuto delante de unos bichos con sueño. Bostezan, se lo van pegando, y tú tienes que aguantar.

**Pruébalo:** https://chuchivic.github.io/cacharros/bostezo/

## Cómo va

- Empieza solo, con un bicho en primer plano. Amaga dos veces, y el primer bostezo entero llega hacia los diez segundos.
- Luego salen de debajo del edredón un gato, un hipopótamo, un bebé y un perro. El bostezo pasa de uno a otro, cada vez más seguido, y al final van todos a la vez.
- **«He bostezado»** para el reloj, dice tu tiempo y quién te lo ha pegado. Al minuto se quedan dormidos y ganas.
- «Otra vez» empieza al momento. El mejor tiempo se guarda en el aparato (`bostezo.mejor`).
- Tocar a un bicho lo sobresalta. No sirve para nada más.
- Con teclado, el espacio es «He bostezado» y «Otra vez».

No usa cámara ni micrófono: se fía de ti.

## Cómo funciona

- `js/gesto.js`: **el bostezo**. `planea()` decide uno entero antes de que empiece: cuánto dura cada parte y una pista por cada cosa que se mueve. `cara()` dice cómo está la cara en cada instante.
- `js/voz.js`: la voz, calculada muestra a muestra a partir del mismo plan. `js/voz.worker.js` la calcula aparte.
- `js/cabeza.js`: una cabeza que se deforma. `js/bichos.js`: la escultura, la pintura y las manías de cada uno.
- `js/cuarto.js`: el edredón, el cuarto, la luz y la cámara, con [three.js](../vendor/three-0.180.0/).
- `js/reto.js`: el minuto, quién bosteza y cuándo.
- `js/sonido.js`: reparte las voces y pone el tictac, los grillos, los ronquidos y la nana.
- `js/main.js`: el dedo, las frases, las miradas, la cámara y la calidad que baja sola.

### El bostezo

1. **Coge aire** despacio, con alguna duda. Se le cierran los ojos y echa la cabeza atrás.
2. **El tope.** Cuando parece que no da más, la mandíbula baja un poco más. Aprieta los ojos, la lengua se echa atrás y todo tiembla, con dos frecuencias que baten para que no parezca un motor.
3. **Lo suelta**, con la voz cayendo.
4. **Chasquea** la boca, traga y parpadea con los ojos húmedos. A veces se le cae una lágrima.

Ninguno se repite: cambian las duraciones, las dudas, hacia dónde se ladea y cuántas veces chasquea. A veces, en pleno tope, abre un ojo para ver si has caído.

La voz y la cara leen el mismo plan. Por eso el «aaah» se abre y se cierra a la vez que la boca.

### La cabeza

La piel es una malla de anillos alrededor de la boca. Cada punto sabe a qué distancia está del labio y en qué ángulo, y sigue hacia dentro hasta la garganta, así que la boca no es un agujero pintado. El cuerpo se esculpe al cargar fundiendo bolas y se guarda en una textura con la distancia del centro a la piel. Luego lo mueve todo la tarjeta gráfica:

- La mandíbula gira sobre su bisagra. Cada punto gira según lo cerca que esté del labio de abajo.
- Los bultos (`uBul`) suben los mofletes y hunden los carrillos. Los surcos se dibujan en la piel al apretar.
- Los hombros no siguen a la cabeza (`uCuerpo`): si no, se salían del edredón.

Para otro bicho: una entrada en `BICHOS`, `MODOS` y `VOCES`, su sitio y su nombre en `main.js`, y su entrada en `reto.js`. `pinta` dibuja en la medida de la cara, con el cero en la boca.

### La voz

Aire (ruido) y cuerdas vocales (pulsos) por cinco resonancias que siguen a la boca, como en una garganta. El ruido sale de lo deprisa que se mueve el pecho. `talla` encoge o agranda el tubo: es lo que hace que uno suene a gato y otro a hipopótamo.

Mientras alguien está en el tope, los grillos y el tictac se apagan un poco, como cuando se te taponan los oídos al bostezar.

## Lo que dice al final

- **Se pega con verlo, con oírlo y hasta con leerlo.** Verlo y leerlo: [Provine, *Yawning*, 2005](https://www.americanscientist.org/sites/americanscientist.org/files/200510314450_646.pdf). Oírlo: [Massen, Church y Gallup, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4636538/).
- **Aguantarse da más ganas.** Con 36 personas, a las que se pedía que se resistieran les subían las ganas: [Brown y otros, 2017](https://eprints.nottingham.ac.uk/44492). No bostezaban más, y por eso solo se habla de ganas.
- **Por qué se contagia aún no se sabe seguro.** Se suele decir que es por empatía, pero las pruebas no se ponen de acuerdo: [Massen y Gallup, 2017](https://scholarlypublications.universiteitleiden.nl/access/item%3A2977503/download).
- **A una de cada tres personas no se le pegó.** De 328 que vieron un vídeo de tres minutos, bostezaron 222: [Bartholomew y Cirulli, 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC3954725).

## Pruebas

- `node bostezo/pruebas/bostezo.mjs`: cien partidas del guion y las voces, sin pantalla.
- `node bostezo/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, partidas enteras con capturas y gestos de verdad. Las escenas se pueden lanzar a la vez en varias órdenes.
- En la dirección, `?fps` enseña los cuadros por segundo, `?semilla=77` repite la partida y `?para` no arranca el reloj (se adelanta con `bostezo.haz(segundos)`).
