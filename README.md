# Oleaje

Agua hiperrealista en el navegador con WebGL: mar abierto y una piscina que se puede mover e inclinar.

**Pruébalo:** https://chuchivic.github.io/oleaje/

- **Mar abierto**: mar de fondo de Gerstner y mar de viento en dos cascadas de textura, con la longitud de onda y la velocidad de las olas reales. Crestas turquesa al trasluz, borreguillos que nacen donde la ola se pliega y dejan estelas de espuma que el viento arrastra, rocío en las crestas con temporal, reflejos del cielo (Fresnel) y destellos del sol.
- **Piscina**: un vaso elevado sobre una peana, en una terraza. Simulación de aguas someras en la tarjeta gráfica; al moverlo o inclinarlo el agua chapotea contra las paredes. Se ve el fondo a través del agua, con absorción por la profundidad, cáusticas calculadas a partir de la superficie y la sombra de los muros.
- Toca el agua para hacer ondas y salpicar, provoca una ola gigante o lluvia, y cambia la luz: mediodía, tarde, atardecer o tormenta.
- **Salpicaduras y choques**: las gotas son cápsulas con volumen (geometría instanciada, un quad por partícula) estiradas según su velocidad en pantalla y sombreadas como esferas de agua: centro transparente, borde con reflejo del cielo (Fresnel), destello del sol y la misma niebla que el agua. El rocío y la niebla usan `foamTone`, la misma función de tono que la espuma de la superficie, y nacen desvanecidos para emerger de ella.
  - Viven en el espacio de la simulación (mundo en el mar y las rocas; espacio del vaso en la piscina, con la gravedad efectiva local, de modo que al inclinarlo caen hacia donde toca) y, al caer, devuelven masa y espuma a la malla (`addDrop` con espuma, uniforme `dropFoam`), de modo que lo que salta vuelve a notarse en el agua.
  - Un detector de choques (`impactScan`) lee cada 0,1 s una copia en CPU de la simulación y trabaja en las tres escenas: contactos con una pared (la roca o el anillo interior del vaso) y picos libres donde chocan frentes de olas (subida de nivel y convergencia del flujo a la vez). Los umbrales son propios de cada escena (tabla `CFG`). Cada choque suelta un chorro estrecho, gotas grandes balísticas y niebla blanca.
  - Máximo de partículas: Ligera 0, Normal 2500, Alta 4000.
  - Depuración (consola): `__oleaje.RS.dbg` guarda los máximos medidos (subida, convergencia, velocidad hacia la pared, choques emitidos) para calibrar umbrales, y `__oleaje.SC` es la copia en CPU de la simulación.
- **Sonido de tormenta**: sintetizado con Web Audio, sin archivos. La lluvia suena con cuerpo grave-medio, siseo agudo y gotas sueltas, y crece con la tormenta; el viento sube y baja; y cada rayo trae su trueno: chasquido seco y retumbo grave con varios golpes, que llega más tarde y más sordo cuanto más lejos cae. El navegador no deja sonar hasta el primer clic o tecla. Botón **Sonido** o tecla `M` para silenciar; `?sound=0` arranca en silencio.
- La calidad (Ligera, Normal, Alta) cambia de verdad el coste, y la resolución baja sola si no se llega a 60 fps.

Todo está en un único `index.html` (three.js desde CDN), sin compilación; cada push a `main` se despliega solo en GitHub Pages.
