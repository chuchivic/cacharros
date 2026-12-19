# Oleaje

Agua hiperrealista en el navegador con WebGL: mar abierto y una piscina que se puede mover e inclinar.

**Pruébalo:** https://chuchivic.github.io/oleaje/

- **Mar abierto**: mar de fondo de Gerstner y mar de viento en dos cascadas de textura, con la longitud de onda y la velocidad de las olas reales. Crestas turquesa al trasluz, borreguillos que nacen donde la ola se pliega y dejan estelas de espuma que el viento arrastra, rocío en las crestas con temporal, reflejos del cielo (Fresnel) y destellos del sol.
- **Piscina**: un vaso elevado sobre una peana, en una terraza. Simulación de aguas someras en la tarjeta gráfica; al moverlo o inclinarlo el agua chapotea contra las paredes. Se ve el fondo a través del agua, con absorción por la profundidad, cáusticas calculadas a partir de la superficie y la sombra de los muros.
- Toca el agua para hacer ondas y salpicar, provoca una ola gigante o lluvia, y cambia la luz: mediodía, tarde, atardecer o tormenta.
- La calidad (Ligera, Normal, Alta) cambia de verdad el coste, y la resolución baja sola si no se llega a 60 fps.

Todo está en un único `index.html` (three.js desde CDN), sin compilación; cada push a `main` se despliega solo en GitHub Pages.
