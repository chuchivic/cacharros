# Mojado

Te ves detrás de un cristal: soplas y se empaña, limpias con la mano o el dedo, das manotazos que salpican y llueve sobre tu silueta.

Todo está en `index.html`. Nada sale del móvil.

## Cómo funciona

- **Dibujo** (WebGL2): un solo sombreador junta cuatro texturas: la cámara, las gotas del cristal, el vaho y el agua que cae. Las gotas son un campo de altura (manchas suaves que al juntarse se funden); de su pendiente sale la refracción y el brillo.
- **Gotas del cristal**: las gordas resbalan, limpian el vaho a su paso, dejan gotitas y se comen a las que tocan.
- **Silueta**: el segmentador de personas de MediaPipe (`vendor/`). El agua rebota y resbala en el borde y chorrea por dentro. Si no carga, todo lo demás sigue.
- **Manotazo y limpiar con la mano**: no hay detector de manos; se compara cada cuadro con el anterior en 64 px de ancho. Si cambia casi toda la imagen se toma por un movimiento de la cámara y no salpica.
- **Soplar**: el micrófono busca un ruido grave, fuerte y sostenido. El sonido de la lluvia va filtrado por arriba para que no empañe solo.
- Sin permiso de cámara hay un fondo de luces y se juega con el dedo.
