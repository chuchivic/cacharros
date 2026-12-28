# Jardín de la tortuga

Un jardín japonés de vóxeles sobre el caparazón de una tortuga gigante que nada despacio entre nubes volumétricas, del amanecer al anochecer. Hecho con three.js.

**Pruébalo:** https://chuchivic.github.io/cacharros/jardin-tortuga/

- **Luz indirecta en tiempo real**: una rejilla de sondas traza rayos por los vóxeles en la GPU, así que el color rebota entre superficies y cambia con la hora.
- **Linternas** que proyectan sombra y parpadean en cuatro grupos independientes.
- **Nubes volumétricas** que se apartan al paso de la tortuga y reciben su sombra.
- **Sonido** generado en la propia página, sin grabaciones: acordes lentos, aire, la cascada, gotas, campanillas, un cuenco, el canto de la tortuga y la brazada de sus aletas; pájaros al amanecer y grillos de noche. Cambia con la hora, el viento y lo cerca que estés. Viene puesto y empieza con el primer toque o tecla; se quita con el botón «Quitar sonido» o la tecla M.
- **Pétalos** que siguen las rachas de viento y se posan en el suelo y en el estanque, que refleja el jardín.

Arrastra para girar, rueda o pellizca para acercarte. Abajo, a todo lo ancho, la barra de la hora (con su botón para parar o seguir el día); «Más» abre luz, cámara, animación, atmósfera y calidad. Teclado: Espacio pausa · H oculta el panel · M pone o quita el sonido.

Necesita WebGL2 y agradece una buena gráfica. En calidad automática empieza en «Media» y baja sola si va lento.

La escena está en `index.html` y el sonido en `sonido.js`, sin compilación, con three.js incluido (licencia MIT, en `LICENSE-three.txt`).
