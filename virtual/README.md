# Pasar de una experiencia a otra

`siguiente.js` pone delante unos objetos, uno por experiencia: se coge uno, se sujeta hasta que se llena el aro y se va allí sin quitarse las gafas. Salen solos al acabar o manteniendo B o Y (sin mandos, un dedo en la otra muñeca). Se ven tres y «Más».

**Cada experiencia virtual nueva entra en esta interacción y obliga a revisarla** (pedido por Jesús, 27 de diciembre de 2026).

## Añadir una

1. En su `index.html`, bajo el enlace de volver, el aviso para móvil y tableta (`virtual/llega.js` lo oculta en las gafas): `<p class="de-rv"><b>¡VR!</b> <span>Realidad virtual. Aquí, sin gafas.</span></p>` (con `../volver.css`).

   Y antes de cualquier módulo: `<script src="../virtual/llega.js"></script>`. En el texto de ayuda: «Para ir a otra experiencia, mantén B o Y».
2. En `siguiente.js`: su objeto en `FORMAS` y su entrada en `DEMOS` (`nombre`, `forma`, `tranquila` si no marea, `tambien` con los datos que convenga traer antes).
3. En su `main.js`:
   - `new Siguiente({ yo, padre, vibra, alIr, lleva, sonido })`; `padre` es lo que viaja con quien mira.
   - En cada fotograma, con las gafas puestas: `saca({ …, fin: true })` si ha acabado y `actualiza(dt, manos, cabeza, frente)`. Las manos se dan con `aMandos` o `deMano`.
   - Mientras `sig.abierto && !sig.fin`, el viaje se para (`frena`, o lo que pare su reloj) y lo que hagan las manos no cuenta para nada más.
   - El gatillo no repite si `sig.suyo(manos)`. `guarda(true)` al repetir y al salir.
   - Al cargar: `await viene(yo)`; si devuelve algo, entrar en las gafas, y si falla, `botonSeguir`.

## Revisar

- ¿Caben todas en páginas de tres? ¿Tras una rápida sigue habiendo una tranquila a la vista?
- ¿Usa ya B o Y para otra cosa? Como en Parquesol: el toque corto hace lo suyo al soltar.
- ¿Coger con el gatillo dispara algo más dentro de la experiencia?
- ¿Se ven los objetos, o algo de la escena los tapa?
- Probar el viaje de ida y el de llegada.

`prueba/` es la página con la que se comprobó que cambiar de página no saca de la realidad virtual.
