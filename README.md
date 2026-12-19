# Oleaje

Agua hiperrealista en el navegador con WebGL: mar abierto y una piscina que se puede mover e inclinar.

**Pruébalo:** https://chuchivic.github.io/oleaje/

- **Mar abierto**: trenes de olas de Gerstner con la longitud de onda y la velocidad de las olas reales, rizos del viento, crestas turquesa al trasluz, espuma con textura de encaje, reflejos del cielo (Fresnel) y destellos del sol.
- **Piscina**: simulación de aguas someras en la tarjeta gráfica; al moverla o inclinarla el agua chapotea contra las paredes. Se ve el fondo a través del agua, con absorción por la profundidad y cáusticas.
- Toca el agua para hacer ondas, provoca una ola gigante o lluvia, y cambia la luz: mediodía, tarde, atardecer o tormenta.

Todo está en un único `index.html` (three.js desde CDN), sin compilación; cada push a `main` se despliega solo en GitHub Pages.
