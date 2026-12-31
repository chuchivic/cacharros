# Remolino

Remover óleo con una espátula sobre una losa de mármol, en realidad virtual, y colgar lo que salga en la pared. No hay objetivos ni prisa: es de las tranquilas.

**Pruébala:** https://cacharros.eu/remolino/

- **Remover**: la espátula va en el mando; sin mandos, el índice. Cuanto más bajas la mano, más aprieta.
- **Cargar y extender**: el óleo se acumula en la hoja y se queda al levantarla. Es como una pala: inclinada y empujando, el filo entra por debajo y carga; tirando hacia el mango, o casi tumbada, extiende. El dedo carga mucho menos. En pantalla el mango cae abajo a la derecha: hacia arriba o a la izquierda carga; hacia abajo o a la derecha, extiende.
- **Despegar**: al levantar la espátula o el dedo, el óleo se estira en hilos que se afinan, se rompen y dejan picos en la losa y un resto en la hoja. Cremoso, hilos largos que caen en curva; espeso, cortos y con picos altos.
- **Dureza**: el tirador de la izquierda, de cremoso a espeso. Se coge con el gatillo o pellizcando.
- **Echar más**: coge un tubo (amarillo, rojo, carmín, ultramar o blanco) con el gatillo, o pellizcando, y aprieta sobre la losa. El rojo es bermellón: con amarillo da naranja; con ultramar, un gris pardo. Para violetas está el carmín (la laca del motor), mejor con más carmín que ultramar.
- **Peinar**: dos peines, uno fino y otro ancho, abren surcos y estiran los colores en rayas. Se cogen como los tubos y al soltarlos vuelven a su sitio. En pantalla se pueden arrastrar hasta la losa, o tocarlos: el tocado se queda levantado y es el que se usa hasta tocarlo otra vez. Con el dedo, el ratón o la mano se ponen solos de través; con el mando, mandas tú.
- **Girar**: el tirador «Giro» hace dar vueltas a la losa, de parada a rápida. Con la mano quieta salen anillos, y moviéndola despacio, espirales. Al ponerlo en «parada», la losa se frena y se pone recta. Si se coge por el borde o se da a «Colgar» mientras gira, primero hace eso y luego se levanta.
- **Limpiar**: la espátula en el trapo un momento, y queda limpia. Si frotas segundo y medio se limpia la losa; con la mano quieta encima, no. En pantalla, un toque para cada cosa. Si ha sido sin querer, el trapo otra vez la devuelve, hasta que vuelvas a pintar.
- **Levantar la losa**: se coge por el borde con el gatillo, con el agarre o pellizcando, con una mano o con las dos. Al inclinarla, la lámpara no se mueve y el brillo corre por el relieve. Si se suelta baja, vuelve a la mesa como estaba.
- **Colgar el cuadro**: alta y de cara, se enciende un marco en la pared; al soltarla se cuelga ahí y baja una losa nueva con sus cuatro chorros (el rojo, el más gordo). En pantalla, un botón. Los cuadros siguen al volver, solo en ese navegador; en «Cuadros» se descargan o se quitan.
- **A o X** coloca la mesa delante, igual que al centrar con el botón Meta. Es para estar sentado: la mesa nunca pasa de 76 cm, y si entras de pie se recoloca al sentarte.
- **B o Y mantenido** (sin mandos, un dedo en la otra muñeca) saca las otras experiencias: [virtual/README.md](../virtual/README.md). Mientras se elige, las manos no pintan ni cogen nada.
- **La primera vez**: una espátula de luz (o un dedo, si vas sin mandos) da una pasada hasta que pintas. En las gafas, cuando llevas un rato, una losa de luz sube y se cuelga, dos veces como mucho.
- **Sin gafas**, lo mismo con el dedo o el ratón.

Con `?fps`, la tarjeta de la mesa enseña los fps, lo que tarda la pintura (media, en su hilo) y el peor fotograma del último segundo. Si va justa: `?sombra=0` quita la sombra que se echa la pintura y `?escala=0.8` baja la resolución.

## Archivos

- `js/pasta.js`: el movimiento de la pintura. Los pigmentos y la mezcla (Kubelka-Munk) son los del motor de Aprender a mirar, en `../mancha/js/pintura.js`, sin cambios.
- `js/obrero.js`: la pintura, en un hilo aparte. Solo devuelve los trozos que cambian.
- `js/losa.js`: la losa en relieve, con el brillo y la sombra calculados para cada ojo.
- `js/hilos.js`: los hilos al despegar: su forma, cuándo se rompen y cómo caen.
- `js/alza.js`: levantar la losa: quién la sujeta, cómo se mueve y cuándo se cuelga.
- `js/cuadros.js`: el retrato de la losa, la pared con sus seis sitios y la memoria (IndexedDB). `js/cajon.js`: los botones y «Tus cuadros».
- `js/fantasma.js`: lo que enseña a usarla sin leer. Lo ya aprendido queda en `localStorage`, en `remolino.sabe`: bórralo para volver a verlo.
- `js/cosas.js`: tubos, espátula, peines, trapo, lámpara, manos, el mando de la dureza y el pegote de la hoja (`Pegote`). `js/sonido.js`: el sonido, sintetizado.

## Lo que no se ve a primera vista

- Girando, la mano está en la mesa y la pintura no: `losa.punto` pasa de una a otra y `losa.sitio` hace lo contrario. Lo que va al obrero (posición, giro del filo y hacia dónde sube la hoja) va siempre en coordenadas de la pintura.
- `plato`, en `main.js`, lleva el giro. Antes de arrancar aparta los tubos, el trapo y, en vertical, lo de abajo, para que pasen las esquinas (`sitios`). Si la pintura no da abasto, gira más despacio.
- La losa tiene dos partes: `losa.grupo` es la mesa y no se mueve; `losa.cuerpo` es lo que se levanta. Mientras está en el aire, `losa.fuera` hace que nada pueda pintarla.
- En la mesa, con una sola mano la losa no se despega hasta que la subes 3 cm, para no levantarla sin querer. Si se pierde de vista la mano más de un segundo, vuelve a la mesa.
- El cuadro colgado es una foto de la losa vista desde arriba, no la pintura: ya no se puede seguir removiendo. Se guarda en JPEG de 1024 × 768.
- En la pared caben seis. El séptimo ocupa el sitio del más antiguo, que sigue en «Cuadros».

Pruebas: `node --test remolino/pruebas/pasta.test.mjs`
