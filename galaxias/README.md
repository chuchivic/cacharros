# Choque de galaxias

Simulador 3D de colisiones de galaxias en el navegador: decenas de miles de estrellas forman colas de marea, anillos y puentes cuando dos galaxias se cruzan. Renderizado con three.js.

**Pruébalo:** https://chuchivic.github.io/cacharros/galaxias/

- Escenas: Las Antenas, Los Ratones, Rueda de carro, Vía Láctea y Andrómeda, Satélite devorado y Grupo compacto.
- Modo **Lanzar galaxia**: arrastra para soltar una galaxia nueva con la velocidad que quieras; una línea muestra su trayectoria prevista.
- Controles de velocidad del tiempo, brillo, estelas de larga exposición y fricción entre halos.

Modelo simplificado (al estilo de Toomre & Toomre, 1972): cada galaxia tiene un halo que atrae a las demás y las estrellas se mueven bajo esa gravedad sin atraerse entre sí. Todo está en un único `index.html`, sin compilación; cada push a `main` del repo cacharros se despliega solo en GitHub Pages.
