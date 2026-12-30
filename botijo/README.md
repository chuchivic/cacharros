# El botijo

¿Por qué sale fresca el agua del botijo en pleno agosto, sin nevera? Un patio pintado al sol y un botijo de barro grande, cortado por la mitad: por fuera suda y por dentro se ve el agua con su calor, en motas rojas. Cada gota que se seca se lleva una. Arriba, los dos termómetros, el del aire y el del agua, se van separando con las horas.

**Pruébalo:** https://cacharros.eu/botijo/

Está en la portada, en «Para entender».

## Cómo va

1. **Llenarlo.** El botijo empieza vacío. Con el dedo quieto encima, un cántaro lo llena gorgoteando, con agua del grifo. Al soltar se para, así que se puede dejar a medias.
2. **Las horas.** Arrastrando de lado desde cualquier sitio pasan las horas: hacia la derecha, y una pantalla son cuatro horas. Si no se toca, también pasan, despacio (dos minutos y medio por segundo). El sol cruza el patio, el aire se calienta hasta media tarde y el agua no le sigue. También anochece.
3. **Lo que se descubre tocando**, sin que se diga antes:
   - **El sitio.** El botijo se arrastra por el patio: bajo la parra hay sombra; al otro lado, sol.
   - **La corriente.** Un toque en la puerta del zaguán la abre y entra aire. Corre más cerca de la puerta.
   - **El barro.** En una hornacina de la pared esperan otros dos, vacíos: uno vidriado y otro pintado. Un toque en uno lo trae delante, al sitio del que estaba, y el otro sube a su hueco. Se llenan y se mueven igual, pero no sudan. En la hornacina se ve la temperatura de cada uno, y sigue su cuenta: allí hay sombra y no llega la corriente.
   - **Medio lleno.** El que está a medias, porque se llenó así o porque se ha bebido, se calienta antes.
   - **La ciudad.** El botón «A Bilbao» lleva el mismo patio a Bilbao, a la misma hora y con el agua como estaba.
4. **Beber.** «Beber» levanta el botijo de delante e inclina el pitorro, y sale el chorro. La primera vez que el agua sale fresca de verdad (4 grados por debajo del aire, o cerca de su límite si el aire es húmedo), sale la explicación, una vez y con los números de ese momento. Es el final para `siguiente.js`.

Las frases cuentan lo que se ve («El aire se calienta y el agua no le sigue», «El vidriado no suda»), nunca el porqué. Las pistas («¿Y si abres la puerta del zaguán?», «¿Y en Bilbao?») salen de una en una, después de la explicación o de cinco horas de reloj, y solo si no se está tocando nada. El botijo de delante hace un amago (`amago.js`) hasta que se mueve por primera vez. Vacío, lo rodea un aro de puntos que late.

Con teclado: Intro llena (mientras se mantiene), la flecha derecha o el espacio pasan un cuarto de hora, A y D mueven el botijo, 1, 2 y 3 traen delante el de barro, el vidriado o el pintado, P abre la puerta, B bebe y C cambia de ciudad.

## Cómo funciona

- `js/fisica.js`: el tiempo que hace (aire, humedad, sol y viento según la ciudad, la hora y el sitio) y cada botijo. No sabe nada de la pantalla.
- `js/patio.js`: el patio pintado; el botijo de delante, cortado, con el agua y las motas de calor; los de la hornacina; el panel con los termómetros y la gráfica; el cántaro y el chorro. Todo hecho con código, en un lienzo 2D; lo que no cambia se pinta una vez por ciudad y tamaño. De pie, el panel va arriba a todo lo ancho y la hornacina encima del asa del botijo; tumbado, el panel a la derecha y la hornacina debajo o a su lado, y el botijo solo anda hasta ella.
- `js/sonido.js`: todo calculado: cigarras de día (pocas en Bilbao) y grillos de noche, la corriente, el gorgoteo al llenarlo (más agudo cuanto más lleno), el chorro y los tragos.
- `js/main.js`: el dedo, el reloj, las frases y el final.

### La física

**El resultado no está escrito en ningún sitio.** Cada botijo es una esfera de barro de 19 cm con su agua dentro, y el reloj avanza en pasos de diez segundos. En cada paso:

- **Entra calor** por el aire que lo rodea (convección, más con viento), por la radiación de las paredes, del suelo (que al sol quema) y del cielo (que está más frío que el aire), y por el sol si le da, directo y rebotado en el suelo.
- **Sale calor** con el agua que atraviesa el barro y se seca por fuera. Se seca más cuanto más vapor quepa junto al barro mojado (según su temperatura) y menos lleve ya el aire. El viento la aumenta, igual que la convección.
- **La cara de fuera** se busca en cada paso: la temperatura a la que cuadra lo que le llega del agua por la pared (8 mm de barro) y del aire, el sol y las paredes, con lo que se lleva el vapor. Está más fría que el agua.
- **Por encima del agua** el barro está seco (el agua solo sube 2 cm por los poros): le da el sol, se calienta y pasa calor al agua sin poder sudar. Por eso el que está a medias se calienta antes.
- **El vidriado** no deja pasar el agua. **El pintado** casi tampoco: la pintura tapa los poros (se le pone una resistencia al vapor 800 veces la del barro). Los dos sudan cero, o casi.

**El límite.** Ningún botijo baja de la temperatura de bulbo húmedo: la de un termómetro envuelto en un trapo mojado al viento. Ahí el aire ya no puede llevarse calor secando más deprisa de lo que lo trae. El sol, las paredes y el barro seco lo dejan siempre algo por encima. El límite sale de la misma cuenta, no se le pone a mano: la prueba comprueba que ningún caso lo cruza.

Se llena a las 10 con agua del grifo y se mira a las 17:00, lo más caluroso (`node botijo/pruebas/fisica.mjs`):

| Caso | Aire | Agua | Por debajo del aire | Bulbo húmedo | Tarda en estar 4° por debajo | Secado |
|---|---|---|---|---|---|---|
| Sevilla, sombra y corriente | 35,5° | 23,6° | 11,8° | 22,3° | 0,8 h | 459 g |
| Sevilla, sombra | 35,5° | 24,0° | 11,5° | 22,3° | 1,0 h | 230 g |
| Sevilla, al sol | 35,5° | 29,6° | 5,9° | 22,3° | 2,7 h | 401 g |
| Sevilla, vidriado a la sombra | 35,5° | 34,3° | 1,2° | 22,3° | no llega | 0 g |
| Sevilla, pintado a la sombra | 35,5° | 33,5° | 2,0° | 22,3° | no llega | 9 g |
| Sevilla, vidriado al sol | 35,5° | 47,1° | 11,7° por encima | 22,3° | no llega | 0 g |
| Sevilla, a medias, a la sombra | 35,5° | 25,3° | 10,2° | 22,3° | 1,0 h | 158 g |
| Bilbao, sombra y corriente | 26,0° | 20,1° | 5,9° | 19,2° | 2,5 h | 237 g |
| Bilbao, sombra | 26,0° | 20,6° | 5,4° | 19,2° | 3,0 h | 121 g |
| Bilbao, al sol | 26,0° | 24,9° | 1,1° | 19,2° | no llega | 234 g |

- **Sevilla y Bilbao llevan casi el mismo vapor en el aire** (unos 1.800 Pa), pero en Bilbao hace nueve grados menos, así que ese vapor está mucho más cerca de llenarlo: por la tarde, 31 % de humedad en Sevilla y 53 % en Bilbao. Con un día de agosto normal, en Bilbao el botijo enfría menos de la mitad que en Sevilla, no nada. Lo que no hay en Bilbao es margen: el agua acaba a un grado del bulbo húmedo.
- **La corriente** apenas cambia dónde acaba el agua, porque a la sombra ya está cerca del límite. Lo que cambia es la prisa: a las 12, un grado más fría, y llega antes a estar fresca. Seca el doble de agua.
- **Al sol** enfría la mitad, y en Bilbao (medio nublado) casi nada.
- El vidriado y el pintado siguen al aire con retraso: a las 17 están algo por debajo solo porque aún no lo han alcanzado. Al sol, el vidriado pasa de 45 grados.
- En un día entero a la sombra de Sevilla, un botijo lleno pierde algo más de medio litro.
- **El número de la explicación**: secar un gramo de agua se lleva unos 2.430 julios, lo mismo que enfriar 58 gramos de agua diez grados. Se calcula con la temperatura del agua en ese momento.

### De dónde sale cada cifra

- **El clima** es un día de agosto normal: la media de las máximas y de las mínimas y la humedad media de los valores normales 1981-2010 de AEMET en los aeropuertos de [Sevilla](https://www.aemet.es/es/serviciosclimaticos/datosclimatologicos/valoresclimatologicos?l=5783) (20,4 a 35,5 grados, 48 %) y [Bilbao](https://www.aemet.es/es/serviciosclimaticos/datosclimatologicos/valoresclimatologicos?l=1082) (15,7 a 26 grados, 72 %). El vapor del aire se saca de la humedad media a la temperatura media y se deja igual todo el día. La mínima va al amanecer y la máxima a las 16:30. AEMET usa ya las normales 1991-2020; no se han podido consultar las de estas dos estaciones.
- **La prueba de laboratorio** de José Ignacio Zubizarreta y Gabriel Pinto (UPM): 3,2 litros a 39 grados, en aire a 39 grados y seco, bajaron unos 15 grados, hasta 24, en unas siete horas, y se secaron entre 0,4 y 0,5 litros. Lo publicaron como «An Ancient Method for Cooling Water Explained by Mass and Heat Transfer», *Chemical Engineering Education*, 1995. Los datos están tal como los cuentan el [Museo del Botijo](https://museodelbotijo.com/en/science-of-a-botijo/) y [tiempo.com](https://www.tiempo.com/noticias/ciencia/la-ciencia-del-botijo.html); el artículo original no se ha podido leer. Las dos fuentes no coinciden en la humedad: se toma la del museo (0,011 kg de vapor por kg de aire, un 25 %), porque con el 42 % de tiempo.com el bulbo húmedo estaría a 28 grados y el agua no habría podido bajar a 24.
- **El modelo repite esa prueba**: a las siete horas, 24,9 grados y 416 g secados. Para eso, la convección de una esfera lisa se multiplica por 2,5 (`RUGOSO`), porque el botijo tiene asa, pitorro y el barro rugoso y lleno de gotas. Es lo único ajustado, y vale igual para los tres botijos.
- **Las fórmulas**: el vapor que cabe en el aire, con la de Magnus (Alduchov y Eskridge); la convección de una esfera, con las correlaciones de Whitaker (con viento) y Churchill (sin él); la evaporación, con la analogía entre calor y masa (Lewis); el frío del cielo, con la emisividad de Idso; el sol de cielo despejado, con la fórmula de Meinel y la altura del sol a mediados de agosto en cada ciudad, con el horario de verano.
- **Puesto a ojo**: el agua del grifo (26 grados en Sevilla y 21 en Bilbao), las nubes de Bilbao (le quitan el 45 % del sol directo), la brisa del patio (0,35 m/s) y la corriente (hasta 2,5 m/s junto a la puerta), la pared (8 mm de barro, que conduce 1 W/mK) y lo que absorbe del sol cada botijo (68 % el barro, 62 % el vidriado, 45 % el pintado de blanco).

### Lo que no se ve a primera vista

- **Las motas rojas** son el calor (lo dice una clave junto al botijo): tres por cada grado por encima de 12, con el botijo lleno (a medias, la mitad). Así, cada mota vale lo que enfría un tercio de grado un botijo lleno, unos 4.500 julios. Lo caliente que está el agua se lee en lo apretadas que van.
- **Cada vez que se ha secado agua por valor de una mota**, una se marca con un aro blanco, cruza el barro hasta una gota del borde, la gota crece y se seca, y la mota se va con el vapor. El calor que llega del aire, las paredes y el sol entra en motas iguales, con estela para que se vea de dónde vienen (amarillas las del sol). Las tres primeras de cada van más despacio y con su rótulo, «sale calor» y «entra calor»; los rótulos vuelven al traer otro botijo o cambiar de ciudad. Las dos son la cuenta de `fisica.js`, y se ve cuál gana; si se cruzan más de las que se pueden dibujar, el número de motas se cuadra solo con la temperatura. El vidriado no suelta ninguna.
- Simplificado: el calor de fuera llega a la cara mojada y casi todo se va con el vapor sin llegar al agua. Se dibuja como si entrara y saliera; lo que cuenta, la diferencia, es lo mismo.
- La pared del corte se pinta más gorda de lo que es (14 % del radio, no 8 mm), con sus poros, para que se vea por dónde pasa el agua. El vidriado y el pintado llevan una raya por fuera: la capa que los tapa.
- El agua es siempre azul, más pálida cuanto más caliente, y solo por encima de 37 grados se vuelve rosada: en beis no parecía agua. Lo caliente lo dicen las motas. Se pinta encima de las luces del patio, como las gotas del sudor, para que se lea igual a la sombra que al sol; de noche, algo apagada.
- Bajo la parra, la sombra es fría y bastante más oscura que el lado del sol, con el borde difuminado; el botijo empieza bien dentro.
- El barro mojado es más oscuro, hasta donde llega el agua, y en la mitad sin cortar salen las gotas del sudor.
- El panel enseña los dos termómetros a la misma escala que la gráfica, y la diferencia en grande. La gráfica son las horas que lleva el de delante, hasta doce, sin retocar; el hueco sombreado entre el aire y el agua es lo que ha conseguido. Tras la explicación aparece el bulbo húmedo, a rayas, con la palabra «límite».
- **La humedad del aire** va escrita en el panel, porque es lo que cambia en Bilbao. Allí el límite baja (hace menos calor), pero queda más cerca del aire; por eso la explicación dice a cuántos grados del aire está, no solo cuál es, y se pone al día con la hora y la ciudad. Al cambiar de ciudad la línea del aire salta y la del agua no: el agua tarda.
- **Al seguir jugando, la explicación se pliega** a su primera frase, para dejarle sitio al patio; «Leer más» la abre. Tumbado, abierta, va encima del panel, y se pliega también al cambiar de ciudad. El cajón de `siguiente.js` espera veinte segundos y no la tapa, para que dé tiempo a leerla. En un móvil bajo, con ella abierta, el panel se queda en dos barras.
- El botijo grande puede ponerse delante de la hornacina: su asa y su pitorro no tapan a los pequeños para el dedo. Y si se tarda en arrastrarlo y ya había empezado a llenarse, deja de llenarse y se mueve.
- Con «reducir movimiento» las motas no viajan ni tiemblan: solo cambia cuántas hay.

## Pruebas

- `node botijo/pruebas/fisica.mjs`: el experimento de laboratorio y días enteros sin pantalla, en cada sitio y con cada botijo. Comprueba lo que se descubre tocando. Si se toca la física, la tabla de arriba y los números de la explicación salen de aquí.
- `node botijo/pruebas/fotos.cjs [carpeta] [escenas]`: con la raíz del repo servida en el puerto 8000, capturas en cuatro tamaños y gestos de verdad (llenar con el dedo, pasar las horas, mover el botijo, abrir la puerta, beber y traer otro de la hornacina). Comprueba también que el botijo, el panel y la hornacina no se pisan y que las motas siguen a la temperatura. Si no está `playwright`, vale `playwright-core` con el navegador en la variable `CHROMIUM`.
- En la dirección, `?fps` enseña los cuadros por segundo y `?para` no arranca el reloj. Se adelanta con `botijo.haz(segundos)` (cuadros) o `botijo.pasa(segundos)` (reloj de golpe).
