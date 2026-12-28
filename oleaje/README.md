# Oleaje

Agua hiperrealista en el navegador con WebGL: mar abierto y una piscina que se puede mover e inclinar.

**Pruébalo:** https://chuchivic.github.io/cacharros/oleaje/

- **Mar abierto**: mar de fondo de Gerstner y mar de viento en dos cascadas de textura, con la longitud de onda y la velocidad de las olas reales. Crestas turquesa al trasluz, borreguillos que nacen donde la ola se pliega y dejan estelas de espuma que el viento arrastra, rocío en las crestas con temporal, reflejos del cielo (Fresnel) y destellos del sol.
- **Piscina**: un vaso elevado sobre una peana, en una terraza. Simulación de aguas someras en la tarjeta gráfica; al moverlo o inclinarlo el agua chapotea contra las paredes. Se ve el fondo a través del agua, con absorción por la profundidad, cáusticas calculadas a partir de la superficie y la sombra de los muros.
- **Qué se coge** (`mandos.js`, común a las tres versiones): no hay modos, decide lo que hay bajo el dedo. El agua hace ondas y salpica; la piscina se mueve cogiéndola por fuera; el cielo, la roca o la terraza giran la vista, igual que dos dedos o el botón derecho. La ola gigante y la escena siguiente asoman abajo al jugar un poco; el resto (escena, lluvia, sonido, luz, viento) está tras «Ajustes».
- **Salpicaduras y choques**: las gotas son cápsulas con volumen (geometría instanciada, un quad por partícula) estiradas según su velocidad en pantalla y sombreadas como esferas de agua: centro transparente, borde con reflejo del cielo (Fresnel), destello del sol y la misma niebla que el agua. El rocío y la niebla usan `foamTone`, la misma función de tono que la espuma de la superficie, y nacen desvanecidos para emerger de ella.
  - Viven en el espacio de la simulación (mundo en el mar y las rocas; espacio del vaso en la piscina, con la gravedad efectiva local, de modo que al inclinarlo caen hacia donde toca) y, al caer, devuelven masa y espuma a la malla (`addDrop` con espuma, uniforme `dropFoam`), de modo que lo que salta vuelve a notarse en el agua.
  - Un detector de choques (`impactScan`) lee cada 0,1 s una copia en CPU de la simulación y trabaja en las tres escenas: contactos con una pared (la roca o el anillo interior del vaso) y picos libres donde chocan frentes de olas (subida de nivel y convergencia del flujo a la vez). Los umbrales son propios de cada escena (tabla `CFG`). Cada choque suelta un chorro estrecho, gotas grandes balísticas y niebla blanca.
  - Máximo de partículas: Ligera 0, Normal 2500, Alta 4000.
  - Depuración (consola): `__oleaje.RS.dbg` guarda los máximos medidos (subida, convergencia, velocidad hacia la pared, choques emitidos) para calibrar umbrales, y `__oleaje.SC` es la copia en CPU de la simulación.
- **Sonido**: sintetizado con Web Audio, sin archivos, y distinto en cada escena. El navegador no deja sonar hasta el primer clic o tecla. Botón **Sonido** o tecla `M` para silenciar; `?sound=0` arranca en silencio.
  - **Mar abierto**: marejadas que llegan y se retiran (más grandes y seguidas con más oleaje y viento), rumor grave, viento según el slider y gaviotas de día.
  - **Rocas**: lo mismo con más cuerpo y, cuando una ola choca contra la roca, un estruendo con su espuma y burbujas. Lo dispara el detector de choques, con panorama y atenuación según dónde caiga; si no hay detector (calidad Ligera) o no hay choques, las olas se programan solas.
  - **Piscina**: agua que lame y chapotea según lo agitado que esté el vaso (movimiento, inclinación, sacudida y choques con las paredes), pájaros de día y grillos al atardecer.
  - **En todas**: viento, chapoteo al tocar el agua (más agudo en la piscina, más grave en el mar), ola gigante y sacudida con su sonido.
  - **Lluvia**: ya no es ruido blanco. Son gotas sueltas de tres tamaños (chasquidos, golpes con tono y burbujas) con rachas de intensidad, sobre un lecho grave muy suave. Medido contra la versión anterior: la variación de la envolvente a 10 ms pasa de 0,15 a más de 0,5 y la planitud espectral de 0,43 a menos de 0,1.
  - **Tormenta**: la lluvia crece y cada rayo trae su trueno: chasquido seco y retumbo grave con varios golpes, que llega más tarde y más sordo cuanto más lejos cae.
  - Los niveles se ajustaron midiendo la salida (RMS, bandas y granularidad) con un analizador, no a oído: conviene escucharlo y retocar las ganancias de `sndStep` si algún ambiente destaca.
- La calidad (Ligera, Normal, Alta) cambia de verdad el coste, y la resolución baja sola si no se llega a 60 fps.
- **Versiones**: el selector «Malla · Voxels · Realista» lleva la escena y los ajustes a [`voxels/`](voxels/) o [`realista/`](realista/) en la dirección. Los parámetros están en el [README principal](../README.md#versiones-de-oleaje).

La página es `index.html`, el estilo `estilo.css` y el motor `oleaje.js` (three.js está copiado en `../vendor/`); el selector es `versiones.js` y los gestos, `mandos.js`. Sin compilación. La versión Realista carga los mismos `estilo.css` y `oleaje.js` y sólo cambia el agua: lo que se toque aquí cambia en las dos. Cada push a `main` del repo cacharros se despliega solo en GitHub Pages.

`prueba-trago/` es una prueba suelta, sin enlazar: esta misma piscina con el agua de [Trago](../trago/). Usa `oleaje.js`, `estilo.css` y `../trago/js/fluido.js` sin cambiarlos; el puente es `prueba-trago/agua.js`. Trago es plano: la altura es la suma de varios cortes a lo largo y a lo ancho, y los anillos finos del toque van aparte.
