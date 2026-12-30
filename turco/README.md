# El Turco

El autómata ajedrecista contra Napoleón (Schönbrunn, 1809), en 3D y movido con el scroll. Tú eres el público: ves al Turco jugar, ves al emperador hacer trampas y ves al muñeco barrer las piezas. Al final abres el armario puerta a puerta, como se hacía antes de cada partida, y en el último hueco encuentras a la persona que jugaba de verdad, a la luz de una vela. Luego puedes volver a pasar la partida viéndola desde dentro.

- **Tres actos y un regreso.** El salón (la muestra del armario y las trampas), la partida (24 jugadas) y el armario, que se abre con el dedo. Después, la misma partida desde dentro.
- **Antes de jugar, el armario se abre.** Mälzel lo abre puerta a puerta en el orden que contó Poe, con su vela, mientras la cámara mira desde la cuerda que separa al público. No hay nadie. Luego le da cuerda con una llave.
- **Las trampas.** El emperador hace dos jugadas y luego mueve mal a propósito. La primera vez el Turco saluda y devuelve la pieza a su casilla. La segunda, saluda y se la queda. La tercera, pasa la mano por encima y lo tira todo; Mälzel vuelve a colocar las piezas.
- **La partida.** Napoleón juega con blancas y empieza él, aunque el Turco solía mover primero. El Turco juega con la mano izquierda, coge cada pieza desde su cojín y, cada vez que se mueve, suena la maquinaria. Cuando da jaque, golpea la caja tres veces con la derecha.
- **El armario, abierto por ti.** Tocas el armario (o el botón) y se abre lo siguiente, en el orden del espectáculo. El séptimo paso no lo hacía nunca Mälzel: sacar el cajón entero y apartar la maquinaria falsa. Ahí está la persona, con su vela.
- **Segunda vuelta.** El armario se cierra en el orden de Poe (túnica y giro, puertas grandes, cajón, puerta 1) y se vuelve a abrir con la madera y el paño casi transparentes. En cada paso se ve dónde está él y se dice por qué no se le veía. Es una vuelta seguida, no un modo.
- **Cada pieza dice qué hace y a quién engaña.** Con el armario abierto de verdad, tocar los discos, el tablero de clavijas, el pantógrafo, la palanca de la mano, el asiento corredero, la maquinaria de adorno, la vela, la llave o a la persona da una frase. Están en `PARTES`, en [js/armario.js](js/armario.js).
- **Desde dentro.** La misma partida, con el armario transparente y la cámara junto a él: los discos cuelgan bajo cada casilla y caen cuando arriba levantan la pieza; él copia la jugada en las clavijas y el pantógrafo mueve el brazo. Las frases cambian (en cada tramo hay `frase` y `dentro`).
- **En las jugadas clave se ve el tablero entero** (jaques, la dama blanca que cae, la torre y el mate), desde media altura. Tras las tres trampas y cuatro jugadas el scroll se detiene 0,6 s, como en [La Inmortal](../inmortal/).
- **Teclado**: ↓ ↑ (y Av Pág, Re Pág, espacio) van de parada en parada; Inicio y Fin, a los extremos. En el armario, Intro abre lo siguiente. Con el dedo no se explica nada de esto.
- **Sonido** puesto: empieza con el primer toque o tecla. La llave dando cuerda, el zumbido y los clics de la maquinaria al moverse, las bisagras, el cajón, las ruedas, el murmullo del salón, las piezas al caer al suelo y las velas. Desde dentro, todo amortiguado y una respiración. Todo sintetizado en [js/sonido.js](js/sonido.js).
- Con movimiento reducido la cámara no viaja ni se balancea: salta al plano siguiente.

Empieza con el scroll, así que en la portada lleva `data-recibe="no"`.

`?calidad=0`, `1` o `2` fija la calidad. Si no se pone, se elige según el aparato y baja sola cuando faltan fotogramas.

## Guion

Los textos exactos están en [js/guion.js](js/guion.js). **Clave**: plano de las 64 casillas. **Retén**: el scroll se detiene 0,6 s.

### I. El salón

| Tramo | Qué se ve |
|---|---|
| apertura | El salón con dos candelabros, el público tras una cuerda, Mälzel a un lado y el Turco detrás del armario. «Napoleón juega contra una máquina. O eso cree.» |
| muestra | Mälzel abre los seis pasos del armario con su vela y lo vuelve a cerrar. Retén |
| cuerda | Le da cuerda por el lado izquierdo; la maquinaria zumba |
| emperador | Napoleón entra y se sienta delante del Turco. «Vamos, camarada, estamos listos.» |
| p2, p4 | 1.e4 e5 2.Df3 Cc6 |
| p5, p6 | Trampa 1: el caballo de g1 salta a e3. El Turco saluda y lo devuelve. Retén |
| p7, p8 | Trampa 2: la torre de a1 salta su peón hasta a4. El Turco saluda y se la queda. Retén |
| p9, p10 | Trampa 3: el alfil de c1 atraviesa su peón hasta g5. La mano del Turco barre el tablero y casi todo cae al suelo. Retén |
| p11 | Mälzel recoloca las piezas. «Ahora en serio» |

### II. La partida

Las de trámite van de dos en dos medias jugadas; las clave, de una en una.

| Jugadas | Qué pasa | |
|---|---|---|
| 1.e4 e5 2.Df3 Cc6 3.Ac4 Cf6 4.Ce2 Ac5 5.a3 d6 6.O-O | Empiezan otra vez; la dama blanca sale enseguida; el emperador enroca | |
| 6…Ag4 7.Dd3 Ch5 8.h3 Axe2 9.Dxe2 Cf4 10.De1 Cd4 11.Ab3 | Los caballos negros van hacia su rey | |
| 11…Cxh3+ | Primer jaque: el Turco golpea la caja | clave, retén |
| 12.Rh2 Dh4 13.g3 | Llega la dama negra | |
| 13…Cf3+ | Jaque, y detrás del rey está su dama | clave |
| 14.Rg2 Cxe1+ | Se queda sin dama | clave, retén |
| 15.Txe1 Dg4 16.d3 Axf2 17.Th1 | El alfil se come un peón y amenaza la torre | |
| 17…Dxg3+ | Jaque | clave |
| 18.Rf1 Ad4 19.Re2 Dg2+ 20.Rd1 | El rey blanco sale corriendo | |
| 20…Dxh1+ | Ahora, la torre | clave, retén |
| 21.Rd2 Dg2+ 22.Re1 Cg1 23.Cc3 | El caballo vuelve y cierra la última salida | |
| 23…Axc3+ 24.bxc3 | | clave |
| 24…De2# | Mate. El Turco inclina la cabeza | clave, retén |

| Cierre | Frase | Desde dentro |
|---|---|---|
| fin | En 24 jugadas. Otras versiones dicen que el emperador se rindió en la 19. | Y quien lo ha dado no es una máquina. |
| duda | Esta partida no la apuntó nadie aquel día. Apareció en un periódico de Londres en 1844. | Quién iba aquí en 1809 no lo apuntó nadie. Se suele decir que Johann Allgaier. |
| inventor | El emperador felicitó mucho al inventor. | El Turco ardió en Filadelfia el 5 de julio de 1854. |
| no | Pero Mälzel no lo había inventado. Kempelen lo construyó en 1770 y llevaba cinco años muerto. | Tres años después, el hijo de su último dueño contó cómo funcionaba. |

### III. El armario

Interactivo, sin scroll. Los pasos del espectáculo, en el orden de Poe (`PASOS` en [js/armario.js](js/armario.js)):

1. La puerta 1, la de la llave: maquinaria apretada.
2. Una vela detrás, por la puerta de atrás de la 1: la luz atraviesa las ruedas.
3. El cajón: las piezas del Turco y su cojín.
4. Las puertas 2 y 3: el compartimento grande, forrado de paño oscuro y casi vacío.
5. La vela dentro, por la puerta de atrás del grande.
6. El armario gira sobre sus ruedas, se levanta la capa del Turco y se abre una portezuela en su espalda: más maquinaria.
7. Lo que Mälzel no hacía: el cajón fuera del todo y la maquinaria falsa apartada. Ahí está él.

Dónde está él en cada paso: encogido detrás de las ruedas de la 1 con las piernas en el grande; cuando se abre la puerta de atrás de la 1, echado hacia el grande; cuando se abre el grande, de vuelta en el pequeño con las piernas detrás del cajón, que es más corto que el armario. Al tocarle: «En 1809, seguramente Johann Allgaier. Nadie lo dejó escrito entonces».

### IV. Desde dentro

Empieza en la muestra del armario y vuelve a pasar todo, trampas incluidas, con la vela encendida dentro. Al acabar, el botón vuelve a la vista de fuera.

## Qué es cierto y qué no

**Comprobado:**

- **Kempelen murió el 26 de marzo de 1804.** En 1809 enseñaba el Turco Johann Nepomuk Mälzel, que lo compró tras su muerte, en 1804 o 1805 según la fuente. Por eso aquí abre el armario Mälzel y no Kempelen.
- **El Turco ya había estado en Schönbrunn**: allí se estrenó ante María Teresa en 1770 ([Wikipedia](https://en.wikipedia.org/wiki/Mechanical_Turk), que cita a Ewart, 1980).
- **Las tres trampas** las cuenta Constant, el ayuda de cámara de Napoleón, en sus memorias ([vol. 7, cap. 21](https://www.gutenberg.org/cache/epub/3574/pg3574.txt)). Dice que el autómata se instaló en las habitaciones del príncipe de Neuchâtel y que el emperador se sentó delante y le dijo: «Vamos, camarada, estamos listos». A la primera trampa saludó y devolvió la pieza, a la segunda saludó y se la quedó y a la tercera «pasó la mano sobre el tablero y estropeó la partida». No dice quién ganó ni nombra a nadie de dentro. Sus memorias salieron en 1830.
- **Cómo funcionaba**, según la [Wikipedia](https://en.wikipedia.org/wiki/Mechanical_Turk) en inglés y en [alemán](https://de.wikipedia.org/wiki/Schacht%C3%BCrke), que citan a Standage (2002) y Levitt (2000). Cada pieza llevaba un imán en la base y atraía un disco de metal colgado bajo su casilla. La persona leía así las jugadas, las copiaba en un tablero de clavijas y un pantógrafo llevaba el brazo del muñeco. Una palanca abría y cerraba la mano. Un asiento corredero la apartaba de cada puerta abierta mientras la maquinaria falsa se colocaba delante. Se alumbraba con una vela.
- **El orden de las puertas, el cojín, la llave en el lado izquierdo, las velas sobre el armario, la mano izquierda y la mano que golpea la caja** son de Poe, [«Maelzel's Chess-Player»](https://en.wikisource.org/wiki/Maelzel%27s_Chess-Player) (1836), que vio a Mälzel en Estados Unidos. También dice que con Kempelen el Turco avisaba del jaque golpeando la caja y que el «échec» hablado lo añadió Mälzel. Poe cuenta además que el brazo se movía en ángulo recto y a tirones; aquí va más suave.
- **Que la cuerda era de pega.** Poe lo razona: el eje de la llave no puede estar unido a ningún muelle ni peso. Al moverse, el Turco sí hacía ruido de maquinaria.
- **El Turco ardió el 5 de julio de 1854** en el museo de Peale, en Filadelfia, y Silas Mitchell, hijo de su último dueño, contó el secreto en *The Chess Monthly* en 1857 ([Wikipedia](https://de.wikipedia.org/wiki/Schacht%C3%BCrke)).
- **La partida es legal y acaba en mate**: 48 medias jugadas, comprobadas con chess.js. La tomo de la [Wikipedia en francés](https://fr.wikipedia.org/wiki/Ouverture_Napol%C3%A9on). No he encontrado una segunda fuente con las jugadas que pudiera leer: chessgames.com no deja.

**Dudoso, y el cacharro lo dice:**

- **La partida.** Murray, en *A History of Chess* (1913), la da por «de autenticidad muy dudosa» y la toma del *Illustrated London News* del 30 de noviembre de 1844, treinta y cinco años después ([Edward Winter](https://www.chesshistory.com/winter/extra/napoleon.html)). Esa página la reproduce en imagen y no he podido leerla. Constant, el único que estaba allí, no da ninguna partida.
- **Cómo acabó.** La partida que circula termina en mate en 24. La Wikipedia en inglés dice que el emperador se rindió en la 19, tumbando el rey.
- **Quién iba dentro.** Murray escribió que era Johann Allgaier, y es lo que repite casi todo el mundo, pero lo dijo un siglo después y en 1809 no lo apuntó nadie. Con Kempelen no se sabe quién jugaba.
- **Dónde se sentó Napoleón.** Constant dice que delante del Turco. Ewart (1980, citado por Wikipedia) dice que en otra mesa, tras una cuerda, y que Mälzel llevaba las jugadas de un tablero al otro. Aquí se sienta delante, como dice Constant: si no, el Turco no podría barrerle las piezas.
- **Si en 1809 ya decía «échec».** No consta cuándo lo añadió Mälzel. Aquí golpea la caja, como con Kempelen.
- **La salida del humo de la vela.** Consta que la había, pero no por dónde. Aquí sube por un tubo hacia la tapa, y al tocar la vela se dice que no se sabe.
- **La fecha.** El año es seguro. El día, no.

**Leyenda, y no sale:**

- **El imán y el chal.** Otras versiones dicen que Napoleón puso un imán grande sobre el tablero o tapó al Turco con el chal de una dama, y que perdió igual. Salen de la prensa de Nueva York de los años 1850 y [Wikipedia](https://en.wikipedia.org/wiki/Mechanical_Turk) las da por apócrifas. Lo mismo la partida de Potsdam en 1806.
- **Que la persona moviera las piezas con imanes.** No: los imanes solo le servían para ver. Las movía la mano del muñeco, y así se cuenta al tocar los discos.
- **Que viera el tablero a través de una gasa en el pecho del Turco.** Es la explicación de Poe, que acertó en que había alguien dentro pero no en cómo veía.

**Inventado:**

- **Cuáles fueron las tres trampas.** Constant no dice qué piezas ni qué jugadas, así que las del cacharro son inventadas, igual que las dos primeras jugadas antes de ellas.
- **El salón, el público y la luz.** Las seis velas sobre el armario, de alturas distintas, las vio Poe en 1836, no en 1809.
- **Las caras.** Ni la de la persona ni las del público se parecen a nadie.
- **Las medidas** son las de Poe: 3 pies y medio de largo, 2 pies y 4 pulgadas de fondo y 2 y medio de alto. El interior y su mecanismo están dibujados a partir de las explicaciones citadas, no de planos. Poe habla de dos portezuelas en el muñeco; aquí hay una.

## Por dentro

El motor es el de [La emboscada](../emboscada/) y [La Inmortal](../inmortal/): la posición de cada pieza es una función pura del instante, así que hacia atrás se ve lo mismo que hacia delante. El prólogo son 11 pasos antes de la partida (`PRE`): dos jugadas por bando, las tres trampas, el barrido y la recolocación. Las manos, los discos, el asiento y la persona también salen del instante; el armario sale de dos números, el paso del espectáculo `p` (0 a 7) y el cierre `c` (0 a 1).

- [js/partida.js](js/partida.js): la partida (con chess.js), el prólogo, las poses de cada pieza y las manos del Turco y del emperador.
- [js/guion.js](js/guion.js): tramos de scroll, planos, frases de fuera y de dentro, paradas y lo que pasa fuera del tablero en cada tramo.
- [js/armario.js](js/armario.js): medidas, los siete pasos, el estado de cada puerta y dónde está él, y las frases de lo que se toca.
- [js/turco.js](js/turco.js): el armario con sus puertas, el cajón y la maquinaria falsa; el muñeco con los brazos por cinemática inversa; los 64 discos, las clavijas, el pantógrafo, el asiento, la persona y su vela; los rayos X.
- [js/gente.js](js/gente.js): Napoleón, su silla, Mälzel con la vela, el público y la cuerda.
- [js/escena.js](js/escena.js): la sala, los candelabros, las velas del armario, las luces que tiemblan, el tablero y las piezas.
- [js/sonido.js](js/sonido.js): todo el sonido, sintetizado con Web Audio.
- [js/main.js](js/main.js): scroll, retenes, teclado, el armario con el dedo, la cámara de fuera y la de dentro, y la calidad adaptable.
- [js/camara.js](js/camara.js), [js/piezas.js](js/piezas.js), [js/materia.js](js/materia.js): como en La emboscada.

`window.turco` deja ver el estado y saltar a cualquier tramo, para las pruebas.

## Pruebas

```
node pruebas/partida.mjs   # legalidad y mate, prólogo y partida frente al FEN, sin saltos, guion sin huecos, y el armario: nunca se le ve
node pruebas/planos.mjs    # en cada jugada se ven la salida y la llegada, en cinco tamaños; en las clave, las 64 casillas
node pruebas/pagina.cjs    # en Chromium: teclado, paradas, armario, tocar a la persona, segunda vuelta, desde dentro, móvil y 44 px
```

`pagina.cjs` necesita Playwright; con `playwright-core`, pon en `CHROME` la ruta del navegador. Con `GPU=1` dibuja con la tarjeta en vez de por software.

## Material ajeno

Sin compilación. Incluidas en `lib/`: [three.js](https://threejs.org) 0.188 (MIT) y [chess.js](https://github.com/jhlywa/chess.js) 1.4 (BSD-2), con sus licencias. En `fuentes/`: [Bodoni Moda](https://fonts.google.com/specimen/Bodoni+Moda) y [EB Garamond](https://fonts.google.com/specimen/EB+Garamond), de Fontsource, con licencia OFL. El resto (modelos, texturas y sonido) está hecho en código.
