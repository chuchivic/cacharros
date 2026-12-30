# El Turco

El autómata ajedrecista contra Napoleón (Schönbrunn, 1809), en 3D y movido con el scroll. Tú eres el público: ves al Turco jugar, ves al emperador hacer trampas y ves al muñeco barrer las piezas. Al final abres el armario puerta a puerta, como se hacía antes de cada partida, y en el último hueco encuentras a la persona que jugaba de verdad, a la luz de una vela. Luego puedes volver a pasar la partida viéndola desde dentro.

**Estado:** solo está este README, con la historia comprobada y el guion. Todavía no hay código.

- **Tres actos y un regreso.** El salón (la apertura del armario y las trampas), la partida (24 jugadas) y el armario, que se abre con el dedo. Después, la misma partida desde dentro.
- **Antes de jugar, el armario se abre.** Mälzel lo abre puerta a puerta en el orden que contó Poe: la maquinaria, una vela detrás para que se vea a través, el cajón, el compartimento vacío y las tripas del muñeco. Luego le da cuerda con una llave. Lo ves desde la cuerda que separa al público, y no hay nadie.
- **Las trampas.** El emperador hace dos o tres jugadas y mueve mal a propósito. La primera vez, el Turco saluda y devuelve la pieza a su casilla. La segunda, se la quita del tablero. La tercera, pasa la mano por encima y lo tira todo.
- **La partida.** Napoleón juega con blancas y empieza él, aunque el Turco solía mover primero. El Turco juega con la mano izquierda, se mueve en ángulo recto, a tirones, y cada vez que se mueve suena la maquinaria. Para dar jaque golpea la caja con la derecha.
- **El armario, abierto por ti.** Se toca la puerta o la llave que toca y todo sale en el orden del espectáculo. El último paso no lo hacía nunca Mälzel: sacar el cajón entero y quitar la maquinaria falsa. Detrás está la persona, con su vela. Después se repite todo con el costado del armario transparente: el asiento se desliza y la maquinaria falsa se pliega, siempre por delante de la puerta que abres. Es una segunda vuelta seguida, no un modo.
- **Cada pieza dice qué hace y a quién engaña.** Los discos imantados bajo cada casilla, el tablero de clavijas, el pantógrafo que mueve el brazo, la palanca que abre la mano, el asiento corredero, la vela y su salida de humo, la maquinaria de pega y la llave de la cuerda, que no mueve nada.
- **Desde dentro.** La misma partida a la luz de la vela. Cuando alguien levanta una pieza arriba, su disco cae; cuando la posa, otro salta. La persona copia la jugada en su tablero de clavijas y arriba se mueve el brazo. Las trampas se ven como discos que caen donde no puede llegar ninguna pieza.
- **En las jugadas clave se ve el tablero entero** (jaques, capturas de dama y torre y el mate), desde media altura, y la cámara se mueve antes o después que la pieza, nunca a la vez. Tras varias de ellas el scroll se detiene 0,6 s, como en [La Inmortal](../inmortal/).
- **Sin pausas para buscar jugada.** Aquí no juegas: miras. Lo que se toca es el armario.
- **Teclado**: ↓ ↑ avanzan y retroceden una parada, Inicio y Fin van a los extremos. En el armario, ← → cambian de puerta, Intro la abre y Escape vuelve.
- **Sonido** puesto: empieza con el primer toque o tecla. La llave dando cuerda, el carraspeo de la maquinaria a cada movimiento, el murmullo del salón, la madera y las velas. Desde dentro, todo amortiguado y una respiración.
- Con movimiento reducido, las piezas cambian de sitio con un fundido y la cámara no viaja.

Empieza con el scroll, así que en la portada lleva `data-recibe="no"`.

`?calidad=0`, `1` o `2` fija la calidad. Si no se pone, se elige según el aparato y baja sola cuando faltan fotogramas.

## Guion

Las paradas, en el orden del scroll. **Clave**: plano de las 64 casillas. **Retén**: el scroll se detiene 0,6 s.

### I. El salón

| Tramo | Qué se ve | Frase |
|---|---|---|
| apertura | El salón con velas, el público tras una cuerda y el Turco al fondo | Schönbrunn, 1809. Viena está ocupada por los franceses. |
| armario | Mälzel abre la puerta 1, pone una vela detrás y la luz atraviesa los engranajes; luego el cajón, el compartimento grande y el muñeco. Retén | Antes de jugar, el armario se abre entero para que se vea que no hay nadie. |
| cuerda | Le da cuerda por un lado con una llave | Y le da cuerda. |
| emperador | Napoleón se sienta delante del Turco | «Vamos, camarada, estamos listos.» |
| trampa 1 | Dos o tres jugadas y una pieza que se mueve donde no puede. El Turco saluda y la devuelve. Retén | El emperador hace trampa. |
| trampa 2 | Otra vez. El Turco saluda y se queda la pieza | Otra vez. Esta vez, el Turco se queda la pieza. |
| trampa 3 | La mano pasa por encima del tablero y las piezas caen al suelo. Retén | A la tercera, lo tira todo. |

### II. La partida

Las de trámite van de dos en dos medias jugadas; las clave, de una en una.

| Jugadas | Qué pasa | Frase | |
|---|---|---|---|
| 1.e4 e5 2.Df3 | La dama blanca sale en la segunda jugada | Empiezan otra vez. El emperador saca la dama enseguida. | |
| 2…Cc6 3.Ac4 Cf6 4.Ce2 Ac5 5.a3 d6 6.O-O | Desarrollo | | |
| 6…Ag4 7.Dd3 Ch5 8.h3 Axe2 9.Dxe2 Cf4 | Los caballos negros se acercan al enroque | Los caballos negros van hacia el rey. | |
| 10.De1 Cd4 11.Ab3 | | | |
| 11…Cxh3+ | Primer jaque. El Turco golpea la caja | Primer jaque. El caballo se mete entre los peones. | clave, retén |
| 12.Rh2 Dh4 13.g3 | | | |
| 13…Cf3+ | Jaque al rey y ataque a la dama | Otro caballo, otro jaque. Y detrás está la dama. | clave |
| 14.Rg2 Cxe1+ | La dama blanca sale del tablero | Se queda sin dama. | clave, retén |
| 15.Txe1 Dg4 16.d3 Axf2 | | | |
| 17.Th1 Dxg3+ | | | clave |
| 18.Rf1 Ad4 19.Re2 Dg2+ 20.Rd1 | El rey blanco huye por el centro | El rey del emperador sale corriendo. | |
| 20…Dxh1+ | La torre | Ahora la torre. | clave, retén |
| 21.Rd2 Dg2+ 22.Re1 Cg1 23.Cc3 | | | |
| 23…Axc3+ 24.bxc3 | | | clave |
| 24…De2# | Mate. El Turco cabecea y apoya la mano en el cojín | Mate. | clave, retén |

| Cierre | Qué se ve | Frase |
|---|---|---|
| fin | El emperador se levanta | Mate en 24. O se rindió en la 19: depende de quién lo cuente. |
| duda | El tablero, quieto | Esta partida no la escribió nadie aquel día. Apareció en un periódico de Londres en 1844. |
| inventor | Mälzel saluda | El emperador felicitó mucho al inventor. |
| no | El retrato de Kempelen, o su silla vacía | Pero Mälzel no lo había inventado. Kempelen lo construyó en 1770 y llevaba cinco años muerto. |

### III. El armario

Interactivo, sin scroll. Los pasos del espectáculo, en el orden de Poe:

1. La puerta 1, con la llave: maquinaria apretada.
2. La puerta de atrás de la 1, con una vela detrás: la luz la atraviesa.
3. El cajón: las piezas del Turco y su cojín.
4. Las puertas 2 y 3: el compartimento grande, forrado de tela oscura y casi vacío.
5. La puerta de atrás del compartimento grande, con la vela dentro.
6. El armario gira sobre sus ruedas y se levantan los ropajes del Turco: dos portezuelas, en la espalda y en el muslo, llenas de maquinaria.
7. Lo que Mälzel no hacía: sacar el cajón entero y quitar la maquinaria falsa. Ahí está la persona.

En la segunda vuelta, con el costado transparente, cada paso enseña dónde está la persona en ese momento y por qué no se la ve. La persona lleva la cara en sombra, y al tocarla dice: «En 1809, seguramente Johann Allgaier. Nadie lo dejó escrito entonces».

### IV. Desde dentro

La misma partida y las mismas trampas, a la luz de la vela, desde el hueco. Al final:

| Tramo | Frase |
|---|---|
| fuego | El Turco ardió en Filadelfia el 5 de julio de 1854. |
| secreto | Tres años después, el hijo de su último dueño contó cómo funcionaba. |

## Qué es cierto y qué no

**Comprobado:**

- **Kempelen murió el 26 de marzo de 1804.** En 1809 enseñaba el Turco Johann Nepomuk Mälzel, que lo compró tras su muerte, en 1804 o 1805 según la fuente. Por eso aquí abre el armario Mälzel y no Kempelen.
- **El Turco ya había estado en Schönbrunn**: allí se estrenó ante María Teresa en 1770 ([Wikipedia](https://en.wikipedia.org/wiki/Mechanical_Turk), que cita a Ewart, 1980).
- **Las tres trampas** las cuenta Constant, el ayuda de cámara de Napoleón, en sus memorias ([vol. 7, cap. 21](https://www.gutenberg.org/cache/epub/3574/pg3574.txt)). Dice que el autómata se instaló en las habitaciones del príncipe de Neuchâtel y que el emperador se sentó delante y le dijo: «Vamos, camarada, estamos listos». A la primera trampa saludó y devolvió la pieza, a la segunda saludó y se la quedó y a la tercera «pasó la mano sobre el tablero y estropeó la partida». No dice quién ganó ni nombra a nadie de dentro. Sus memorias salieron en 1830.
- **Cómo funcionaba**, según la [Wikipedia](https://en.wikipedia.org/wiki/Mechanical_Turk) en inglés y en [alemán](https://de.wikipedia.org/wiki/Schacht%C3%BCrke), que citan a Standage (2002) y Levitt (2000). Cada pieza llevaba un imán en la base y atraía un disco de metal colgado bajo su casilla. La persona leía así las jugadas, las copiaba en un tablero de clavijas y un pantógrafo llevaba el brazo del muñeco. Una palanca abría y cerraba la mano. Un asiento corredero la apartaba de cada puerta abierta mientras la maquinaria falsa se colocaba delante. Se alumbraba con una vela.
- **El orden de las puertas, el cojín, la llave en el lado izquierdo, la mano izquierda, los movimientos en ángulo recto y la mano que golpea la caja en una jugada ilegal** son de Poe, [«Maelzel's Chess-Player»](https://en.wikisource.org/wiki/Maelzel%27s_Chess-Player) (1836), que vio a Mälzel en Estados Unidos. También dice que con Kempelen el Turco avisaba del jaque golpeando la caja y que el «échec» hablado lo añadió Mälzel.
- **Que la cuerda era de pega.** Poe lo razona: el eje de la llave no puede estar unido a ningún muelle ni peso. Al moverse, el Turco sí hacía ruido de maquinaria.
- **El Turco ardió el 5 de julio de 1854** en el museo de Peale, en Filadelfia, y Silas Mitchell, hijo de su último dueño, contó el secreto en *The Chess Monthly* en 1857 ([Wikipedia](https://de.wikipedia.org/wiki/Schacht%C3%BCrke)).
- **La partida es legal y acaba en mate**: 48 medias jugadas, comprobadas con chess.js. La tomo de la [Wikipedia en francés](https://fr.wikipedia.org/wiki/Ouverture_Napol%C3%A9on). No he encontrado una segunda fuente con las jugadas que pudiera leer: chessgames.com no deja.

**Dudoso, y el cacharro lo dice:**

- **La partida.** Murray, en *A History of Chess* (1913), la da por «de autenticidad muy dudosa» y la toma del *Illustrated London News* del 30 de noviembre de 1844, treinta y cinco años después ([Edward Winter](https://www.chesshistory.com/winter/extra/napoleon.html)). Esa página la reproduce en imagen y no he podido leerla. Constant, el único que estaba allí, no da ninguna partida.
- **Cómo acabó.** La partida que circula termina en mate en 24. La Wikipedia en inglés dice que el emperador se rindió en la 19, tumbando el rey.
- **Quién iba dentro.** Murray escribió que era Johann Allgaier, y es lo que repite casi todo el mundo, pero lo dijo un siglo después y en 1809 no lo apuntó nadie. Con Kempelen no se sabe quién jugaba.
- **Dónde se sentó Napoleón.** Constant dice que delante del Turco. Ewart (1980, citado por Wikipedia) dice que en otra mesa, tras una cuerda, y que Mälzel llevaba las jugadas de un tablero al otro. Aquí se sienta delante, como dice Constant: si no, el Turco no podría barrerle las piezas.
- **Si en 1809 ya decía «échec».** No consta cuándo lo añadió Mälzel. Aquí golpea la caja, como con Kempelen.
- **La salida del humo de la vela.** Consta que la había, pero no por dónde. Aquí sale por una rejilla escondida.
- **La fecha.** El año es seguro. El día, no.

**Leyenda, y se cuenta como tal:**

- **El imán y el chal.** Otras versiones dicen que Napoleón puso un imán grande sobre el tablero o tapó al Turco con el chal de una dama, y que perdió igual. Salen de la prensa de Nueva York de los años 1850 y [Wikipedia](https://en.wikipedia.org/wiki/Mechanical_Turk) las da por apócrifas. Lo mismo la partida de Potsdam en 1806.
- **Que la persona moviera las piezas con imanes.** No: los imanes solo le servían para ver. Las movía la mano del muñeco.
- **Que viera el tablero a través de una gasa en el pecho del Turco.** Es la explicación de Poe, que acertó en que había alguien dentro pero no en cómo veía.

**Inventado:**

- **Cuáles fueron las tres trampas.** Constant no dice qué piezas ni qué jugadas, así que las del cacharro son inventadas.
- **El salón, el público y la luz.** Las seis velas sobre el armario, de alturas distintas, las vio Poe en 1836, no en 1809.
- **La cara de la persona.** Queda en sombra a propósito.
- **Las medidas** son las de Poe: 3 pies y medio de largo, 2 pies y 4 pulgadas de fondo y 2 y medio de alto. El interior y su mecanismo están dibujados a partir de las explicaciones de Willis (1821) y Mitchell (1857), no de planos.

## Por dentro

El motor es el de [La emboscada](../emboscada/) y [La Inmortal](../inmortal/): la posición de cada pieza es una función pura del instante, así que hacia atrás se ve lo mismo que hacia delante. Aquí también lo son la postura del brazo del Turco, los discos de debajo del tablero y el asiento corredero. Las trampas son medias jugadas falsas en la línea de tiempo, antes de la primera jugada de la partida.

Archivos previstos, copiando de La emboscada lo que valga:

`js/partida.js` partida, trampas y poses (con chess.js) · `js/guion.js` planos, textos y paradas · `js/salon.js` el salón, el público y las velas · `js/turco.js` el armario, el muñeco y su brazo, que sigue la pieza · `js/dentro.js` la persona, la vela, el tablero de clavijas, el pantógrafo y los 64 discos · `js/armario.js` los siete pasos del armario y lo que se toca · `js/sonido.js` cuerda, maquinaria, salón y madera, sintetizados · `js/camara.js`, `js/piezas.js`, `js/materia.js` como en La emboscada · `js/main.js` scroll, armario y vuelta desde dentro.

## Pruebas previstas

```
node pruebas/partida.mjs          # legalidad, mate, poses frente a FEN, las trampas se deshacen y la partida empieza en la posición inicial
node pruebas/planos.mjs           # la pieza que mueve se ve en las 48 medias jugadas, en vertical y en horizontal; en las clave, las 64 casillas
node pruebas/armario.mjs          # en cada paso del espectáculo, ningún rayo que entra por una puerta abierta toca a la persona
node pruebas/pagina.cjs           # la página en Chromium: scroll, armario, dedo, teclado, sonido, vuelta desde dentro (necesita Playwright)
```

## Material ajeno

Sin compilación. Irán incluidas [three.js](https://threejs.org) 0.188 (MIT) y [chess.js](https://github.com/jhlywa/chess.js) 1.4 (BSD-2), y las tipografías Bodoni Moda y EB Garamond (OFL).
