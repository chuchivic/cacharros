# Surco

Eres diminuto y vas sentado en la aguja de un tocadiscos, por dentro del surco de un vinilo. El cañón es la onda de la canción que suena: los graves son colinas, los platillos gravilla, y el estribillo te lanza por los aires. Realidad virtual para Meta Quest 2 en el navegador de las gafas (WebXR), sentado. También se ve en una pantalla normal.

![El salto antes del estribillo](docs/salto.jpg)

Web estática, sin compilación ni servidor propio. Three.js r188 va incluido en `vendor/three` (licencia MIT) y la letra es Barlow Condensed (SIL OFL 1.1, en `vendor/fuentes`). Lo demás, imágenes, mallas, sonido y la canción de demostración, se genera en el momento.

## Estado

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Prototipo con la canción de demostración: bajada de la aguja, cañón con relieve, saltos que caen en un golpe, freno con la mano y surco final | Hecha. Probada con emulador; **falta probarla en las gafas** |
| 2 | Cargar tu canción | Hecha. Probada en el ordenador con WAV y MP3; **falta probarla en las gafas** |
| 3 | El arañazo que te cambia de surco | Hecho. Probado con emulador; **falta probarlo en las gafas** |
| | Ajustes después de probarla (comodidad, fps, vibración) | Primera prueba en las gafas: se pedía poder ir más rápido, y nada más. Hecho el acelerón, probado con emulador; **falta probarlo en las gafas**. Lo de abajo sigue sin darse por bueno |

### Sin probar en las gafas

- Mareo, con calma y a toda velocidad; sobre todo en el arañazo, que es lo único que mueve la vista de lado sin pedirlo.
- Fps en los saltos, los estribillos y el arañazo (`?fps`).
- Si se cae justo en el bombo, y qué `?desfase=` va mejor.
- El freno: si se llega a la pared sentado, con mandos y con las manos, y la vibración.
- El acelerón: si se nota, si marea al entrar, al soltarlo y al llegar a un salto, y si el pellizco se dispara solo con las manos en el regazo.
- El volumen, el crujido, el rasguño y la canción de demostración.
- Tu canción: si se puede elegir y leer el MP3, y cuánto tarda.

**Abrirlo:** https://chuchivic.github.io/cacharros/surco/, en el navegador de las gafas o en cualquiera con WebGL2.

## Poner tu canción

El botón «Poner mi canción» de la portada, antes de entrar en las gafas; en el ordenador también vale arrastrar el archivo. Entre 5 segundos y 12 minutos, en cualquier formato que reproduzca el navegador (MP3, M4A, OGG, WAV). En la etiqueta sale el nombre del archivo, sin número de pista. Todo ocurre dentro del navegador: la canción no se sube ni se guarda, así que al recargar la página hay que volver a ponerla.

**Por comprobar en las gafas:** el navegador de Quest ha tenido fallos con algunos tipos de archivo, que se podían elegir pero no leer. No he encontrado nada sobre los de audio. Si pasa, la página lo dice con el error exacto.

## Manejo

| | Gafas | Pantalla |
|---|---|---|
| Frenar el disco | Bajar una mano hacia un lado hasta tocar la pared, a la altura del asiento (o el agarre del mando) | S, flecha abajo o espacio |
| Acelerar el disco, mientras se mantiene | Gatillo, o pellizco sin mandos | W o flecha arriba |
| Ir de lado en los saltos | Inclinar el cuerpo (o la palanca) | A y D, o flechas |
| Repetir, al acabar | Gatillo, o pellizco sin mandos (si ya estaba apretado, soltar y volver a pulsar) | Intro. R, en cualquier momento |
| Centrarse | A o X | |
| Ir a otra experiencia | Mantener B o Y · sin mandos, un dedo en la otra muñeca | |
| Salir | Botón Meta | Esc |

Funciona con mandos o con las manos, si las gafas las siguen. Sin mandos no hay vibración.

### Parámetros de la URL

`?fps` medidor (en las gafas, sobre la mano derecha, y un resumen al salir) · `?t=20` empieza en ese segundo del disco (la música entra en el 10,2) · `?desfase=20` adelanta la imagen 20 ms respecto al sonido; negativo, la atrasa · `?escala=0.8` resolución en las gafas.

## Cómo está hecho

**La sincronía.** No hay física: sólo un reloj, el del sonido.

1. `js/obrero.js` (un Worker) sintetiza la canción, o recibe la tuya por trozos desde `js/cargar.js`, y `js/analisis.js` la escucha entera antes de empezar: graves, medios y agudos de cada canal, golpes afinados al milisegundo, energía y saltos. Nunca corre en el hilo de la página. Lo único que la para es el navegador al entregar la canción decodificada: un cuarto de segundo para 4 minutos, con el procesador frenado cuatro veces.
2. `js/surco.js` convierte eso en un trazado. Todo depende de `T`, el segundo de surco que hay bajo la aguja: metros recorridos, altura y relieve. La velocidad es la energía de la canción.
3. `js/plato.js` (un AudioWorklet) es el plato: lee la canción a la velocidad del disco y dice por qué `T` va. Tocar la pared baja esa velocidad y el gatillo la sube, y con ella el tono.
4. `js/reloj.js` averigua qué `T` se está *oyendo* ahora, descontando lo que tarda el sonido en salir por el altavoz, y ahí se coloca la imagen.

**Los saltos** se eligen al revés: primero el golpe en el que conviene caer (fuerte, y mejor si después la canción aprieta) y luego otro golpe del que salir entre 1,7 y 3,3 segundos antes.

**El arañazo**, uno por canción (`elige` y `cruce`, en `js/surco.js`): empieza en un golpe fuerte, lejos de los saltos. El surco se vuelve somero, la aguja se sale por una raya y 26 metros a la izquierda entra en el surco de dentro. Dura unos 2 segundos, y más de 3 con calma. Mientras cruza, la altura no cambia: la vista sólo va de lado. El desvío es función del metro, así que sale de `T` como todo lo demás y también se para con el freno (con el agarre del mando: ahí no hay pared que tocar). La canción sigue sonando debajo del rasguño. Si la canción es corta o no deja sitio entre saltos, no hay arañazo.

**El acelerón.** Con el gatillo apretado el disco gira hasta 1,35 veces más deprisa (1,15 con calma), entra en segundo y medio y al soltar se va en unos dos. Si a la vez se frena, manda el freno. La aceleración de la vista crece con el cuadrado, así que `limita`, en `js/surco.js`, calcula para cada `T` hasta dónde se puede llegar sin pasar de los límites, y el plato no pasa de ahí. Cada salto y el arañazo llevan un solo valor de punta a punta, y se baja a él, sin tirón, en el segundo y medio de antes. Con la canción de demostración, en m/s²:

| | Límite | Sin acelerar | A 1,35 sin limitar | Como está |
|---|---|---|---|---|
| En marcha | 14 | 13,4 | 24,4 | 13,9 |
| En saltos | 32 | 19,5 | 35,5 | 21,3 |
| De lado, en el arañazo | 38 | 31,3 | 56,8 | 37,5 |
| Con calma (a 1,15): en marcha, en saltos y de lado | 14, 32 y 16 | 11,3, 10,8 y 10,3 | 14,8, 14,2 y 13,6 | 13,8, 13,4 y 13,6 |

Lo que se consigue apretando siempre: 1,35 en los tramos sin saltos, 1,10 en el arañazo y sólo de 1,02 a 1,05 en los saltos. Ahí no limita el vuelo, sino el arranque de la rampa: dura un segundo, pero la medida sólo cuenta como rampa los últimos 0,85, y lo de antes tiene que caber en los 14 de la marcha, donde ya se llega a 13,4 sin acelerar. Con calma apenas hay que limitar: de 1,11 a 1,15.

**El relieve.** La pared izquierda es el canal izquierdo y la derecha, el derecho. Va en una textura con una muestra cada medio metro (`js/relieve.js`) que lee el sombreador de `js/canon.js`. Además, la pared lleva grabada la onda de verdad: a toda velocidad es un borrón, y al frenar aparece.

**El mundo.** `js/mundo.js` pinta el salón una sola vez, desenfocado, en una textura que hace de cielo y de reflejo en el vinilo. `js/gato.js`, `js/aguja.js`, `js/sueltos.js` y `js/particulas.js` son lo que dicen sus nombres; `js/jugador.js`, la cabeza, el recentrado y la lectura del cuerpo.

**Contra el mareo:** la vista nunca gira ni se inclina sola; los graves hacen botar la aguja y las zapatillas, no la cabeza, que sólo sigue colinas lentas y saltos, y el arañazo hacia un lado; el asiento se ve siempre; y «Con calma» va a la mitad, salta poco y cierra la visión al correr.

### Medido con la canción de demostración

| | Error |
|---|---|
| Cima de cada colina contra su bombo (tabla que va a la tarjeta gráfica) | 3 ms lo típico, 8 el peor |
| Gravilla contra su platillo | 4 ms lo típico, 7 el peor |
| Aterrizaje contra su bombo, grabando el sonido que sale | de 1 a 6 ms |
| Imagen contra sonido, en marcha y en el aire | 0,1 ms lo típico; el 95 %, por debajo de 1 |
| Imagen contra sonido, en el arañazo | 0,1 ms el peor |
| Imagen contra sonido, acelerando | 0,1 ms lo típico; el 95 %, por debajo de 0,3 |
| Imagen contra sonido, frenando | menos de 1 ms lo típico; el 95 %, por debajo de 6 |

Un fotograma de las gafas dura 14 ms. Estas medidas se fían de la latencia que declara el navegador; si las gafas o unos auriculares Bluetooth tardan más de lo que dicen, se corrige con `?desfase=`.

Con el emulador: hasta 48 llamadas de dibujo y 188.000 triángulos con los dos ojos; lo más, mientras se ve la raya, que añade dos surcos vecinos.
