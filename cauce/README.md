# Cauce

Un trozo de mundo del tamaño de una mesa donde llueve y el agua va esculpiendo el paisaje. Mil años en un minuto.

- **Arrastra** para girar la maqueta. **Rueda** o **dos dedos** para acercarte: de muy lejos se vuelve mapa, de cerca se oye el arroyo. Con el botón derecho (o dos dedos) la mueves.
- **Herramientas**: levantar, hundir, roca dura, manantial, presa (de orilla a orilla), reventarla, plantar y talar.
- **Tiempo**: de «1 s = 1 hora» a «1 min = 1.000 años». La línea de abajo rebobina toda la historia y la vuelve a pasar en 16 segundos. Se puede seguir desde cualquier año.
- **Cortar** saca una porción de tarta. Arrastra sobre el terreno para mover el corte.
- **Mundos**: montaña, volcán, meseta, isla y al azar. La semilla va en el enlace: `#meseta-7` abre siempre el mismo valle.
- Teclas: `espacio` pausa, `1`–`5` velocidad, `m` mapa, `c` corte, `s` sonido, `esc` suelta la herramienta.

Sin compilación y sin dependencias. Nada sale del navegador y no se usa el micrófono.

## Qué es física

La maqueta es una malla de 256 × 256 celdas de 10 m. Vive en un hilo aparte y tiene dos relojes.

**El agua que corre.** Aguas someras con el esquema inercial local (Bates y otros, 2010, con el amortiguado de De Almeida, 2012): el agua va por diferencia de nivel, con rozamiento. De ahí salen los lagos que se llenan y rebosan, las presas, la ola al reventarlas y las inundaciones.

**Los años.** Cada paso reparte la lluvia cuesta abajo por todo el terreno y mueve tierra:

- El río arranca según su caudal y su pendiente, y suelta lo que no puede cargar. Cada estrato tiene su dureza. Así salen valles, cañones, saltos, terrazas y abanicos.
- En las curvas la corriente come la orilla de fuera y deja la tierra en la de dentro, con el retraso que hace migrar los meandros (Ikeda, Parker y Sawai, 1981).
- En agua quieta la carga se posa: los lagos se colmatan y la isla crece por sus deltas.
- La tierra de las laderas repta, y lo que pasa de su ángulo se cae. Los derrumbes grandes pueden taponar el río. El tapón aguanta, rebosa y se abre solo.
- Hierba y árboles crecen según humedad, suelo, pendiente y altura. Sus raíces frenan la erosión. Una tala deja la tierra removida unos doce años.
- El pueblo se funda donde hay agua cerca, tierra llana y poca riada. Crece con sus campos, tiende puentes donde el río es estrecho y pierde casas y puentes cuando el agua llega. No hay fechas escritas.

## Qué está simplificado

- **El tiempo hace trampa a propósito.** Las tasas de erosión están afinadas para que mil años cuenten una historia: un valle real tardaría entre decenas y cientos de miles de años.
- **Los dos relojes no van a la par.** Con los años deprisa no se simula cada ola: el nivel de ríos y lagos se lleva hacia el que tendrían en equilibrio. Esa agua se apunta en las cuentas como una entrada más.
- La lluvia no corre en lámina por las laderas: brota donde se junta bastante para hacer un arroyo.
- Hay una sola altura por punto: no hay cuevas, voladizos ni cascadas en el aire.
- Una celda son 10 m. Los ríos tienen pocas celdas de ancho y las curvas pequeñas no caben.
- Donde el suelo sube un año y baja al siguiente, un freno achica los cambios. Es estabilidad numérica, no geología.
- Las crecidas grandes llegan al azar, una o dos por siglo.
- Al rebobinar se mezclan fotos guardadas del valle; no se simula hacia atrás. Seguir desde un año salta a la foto más cercana.

## Qué es truco visual

- El rizo del agua, la espuma y los brillos son texturas que viajan con la velocidad calculada. La espuma sale donde el agua corre o cae.
- El grano de la roca y de la hierba, y el desenfoque de miniatura.
- Los árboles son una muestra al azar del bosque calculado. Casas y puentes van donde dice la simulación, pero son más grandes de lo que tocaría.
- A más de dos años por segundo, el nivel del agua se suaviza en pantalla entre cuadro y cuadro.
- Al rebobinar, la corriente es de adorno: solo se guardan niveles.
- La lluvia que cae no toca nada. La que cuenta va por dentro.
- El sonido es ruido filtrado y burbujas, mezclados según el caudal, la velocidad y los saltos que haya cerca del punto que miras.

## Medidas

`node pruebas/cuentas.mjs` pasa los años a toda velocidad y hace las cuentas. Tras 10.000 años, semilla 7:

| | Montaña | Meseta | Isla |
|---|---|---|---|
| Años por paso | 1 | 2 | 2 |
| Tierra arrancada (miles de m³) | 1.587.769 | 1.319.792 | 280.803 |
| Tierra que salió por el borde (miles de m³) | 584.569 | 602.700 | 22.899 |
| **Tierra que no cuadra, sobre el total** | 1,7 · 10⁻¹⁴ | 1,6 · 10⁻¹⁴ | 2,0 · 10⁻¹⁴ |
| **Agua que no cuadra, sobre lo que entró** | 4,7 · 10⁻¹³ | 1,6 · 10⁻¹³ | 4,5 · 10⁻¹³ |
| Picos u hoyos sueltos de más de 10 m | 0 | 0 | 0 |
| Celdas de suelo que tiemblan | 0 | 0 | 0 |
| Celdas de agua que tiemblan | 0 | 0 | 0 |
| Agua que sube sola, con el terreno quieto | 0,001 % | 0 % | 0 % |
| Agua que sube sola, a toda velocidad | 0,12 % | 0,67 % | 0 % |

El error es el redondeo del ordenador. «Tiembla» es ir y venir más de un metro cuatro veces en diez pasos. «Sube sola» es el caudal que trepa más de lo que su propio impulso permite.

El valle de la montaña a los 0, 500, 2.000 y 10.000 años:

![El mismo valle a los 0, 500, 2.000 y 10.000 años](edades.jpg)

`node pruebas/mano.mjs` prueba lo que hace la mano, con las cuentas cerradas en cada caso:

- Una presa de 290 m deja el río en el 9 % de su caudal, se llena, rebosa y, al reventar, suelta una ola de unas 30 veces el caudal normal.
- Tras una tala, en 20 años las laderas pierden 0,61 m de tierra en vez de 0,16, y sus arroyos bajan 1,4 veces más cargados. En el río grande, que ya trae barro de otros sitios, se nota menos.
- Rebobinar devuelve el terreno exacto.

`node pruebas/pagina.cjs` maneja la página con ratón y con dedos en Chromium. Comprueba además que no sale ninguna petición, aparte del contador de visitas.

## Rendimiento

- La simulación llega a unos 1.000 años por minuto con pasos de unos 40 ms en la máquina de pruebas, un servidor compartido. En un aparato más lento da pasos de hasta dos años y, si no basta, el calendario va más despacio. La velocidad real sale en la crónica.
- El dibujo tiene cuatro calidades y se ajusta solo. `?calidad=0` a `3` la fija.

## Sin probar

- **No se ha visto en una tarjeta gráfica real.** Se ha dibujado con un Chromium sin GPU, así que la fluidez en portátil y móvil está por medir. El ajuste automático está para eso.
- Los dedos se han probado con toques simulados, no en un móvil.
- Safari y Firefox.
- El sonido se ha medido (−16 dB junto al río, −39 dB de lejos), pero nadie lo ha escuchado todavía.

Tipografías: Brygada 1918 y Ysabeau Office, con licencia OFL.
