# Pasar de una experiencia a otra

`siguiente.js` pone delante unos objetos, uno por experiencia: se coge uno, se sujeta hasta que se llena el aro y se va allí sin quitarse las gafas. Salen solos al acabar o manteniendo B o Y (sin mandos, un dedo en la otra muñeca). Se ven tres y «Más».

**Cada experiencia virtual nueva entra en esta interacción y obliga a revisarla** (pedido por Jesús, 27 de diciembre de 2026).

## Añadir una

1. En la portada, va en el cajón «Virtual»: así, al cogerla, pone «Experiencia VR» antes de entrar. Ponle también `data-min`.

   En su `index.html`, justo bajo el enlace de volver, `<p class="aviso-vr">Experiencia VR. Aquí la ves en esta pantalla, sin gafas.</p>` (con `../volver.css`); sale cuando `main.js` pone `data-vr` a `no`. Tiene que verse sin bajar en el móvil.

   Y antes de cualquier módulo: `<script src="../virtual/llega.js"></script>`. En el texto de ayuda: «Para ir a otra experiencia, mantén B o Y».
2. En `siguiente.js`: su objeto en `FORMAS` y su entrada en `DEMOS` (`nombre`, `forma`, `tranquila` si no marea, `tambien` con los datos que convenga traer antes).
3. En su `main.js`:
   - `new Siguiente({ yo, padre, vibra, alIr, lleva, sonido })`; `padre` es lo que viaja con quien mira.
   - En cada fotograma, con las gafas puestas: `saca({ …, fin: true })` si ha acabado y `actualiza(dt, manos, cabeza, frente)`. Las manos se dan con `aMandos` o `deMano`.
   - Mientras `sig.abierto && !sig.fin`, el viaje se para (`frena`, o lo que pare su reloj) y lo que hagan las manos no cuenta para nada más.
   - Pásale `renderer`: con el menú de las gafas delante (`sig.tapada`), el viaje también espera. Mientras frena o arranca (`sig.tira`), cierra la vista con la viñeta aunque el modo no la lleve.
   - En los sombreadores, `projectionMatrix * (viewMatrix * p)`, con ese paréntesis: sin él, lejos del origen se pierde precisión y lo que está muy junto parpadea.
   - El gatillo no repite si `sig.suyo(manos)`. `guarda(true)` al repetir y al salir.
   - Al cargar: `await viene(yo)`; si devuelve algo, entrar en las gafas, y si falla, `botonSeguir`.

## Revisar

- ¿Caben todas en páginas de tres? ¿Tras una rápida sigue habiendo una tranquila a la vista?
- ¿Usa ya B o Y para otra cosa? Como en Parquesol: el toque corto hace lo suyo al soltar.
- ¿Coger con el gatillo dispara algo más dentro de la experiencia?
- ¿Se ven los objetos, o algo de la escena los tapa?
- Probar el viaje de ida y el de llegada.

`prueba/` es la página con la que se comprobó que cambiar de página no saca de la realidad virtual.
