# El niño del telescopio

Corto de animación de minuto y medio. Un niño mira por su telescopio y la vista se aleja, cada vez más deprisa, hasta el negro total. El negro es su pupila.

Todo está dibujado con código (Canvas 2D), con aspecto de rotoscopia: planos de sombra recortados, tinta doble que tiembla y capas que flotan por separado. La música también es código y es original.

- `telescopio.mp4`: el corto, 1920 × 1080 a 30 fotogramas por segundo.
- `index.html`: la página que lo reproduce. Sin dependencias ni compilación.
- `codigo/`: las escenas, el decorado, el viaje y la partitura. Están escritas para Motion, la herramienta de animación de Claude, que pone el reproductor, el modelo articulado del niño y el sintetizador. Sin ella no se ejecutan sueltas.

| Archivo | Qué contiene |
|---|---|
| `codigo/scenes.json` | La lista de escenas y su duración. |
| `codigo/shared-1-kit.js` | La tinta, los tonos y el temblor. |
| `codigo/shared-2-azotea.js` | El cielo, la ciudad y la azotea. |
| `codigo/shared-3-nino.js` | El niño y el telescopio. |
| `codigo/shared-4-viaje.js` | El espacio entero y la velocidad a la que se aleja. |
| `codigo/scene-ojo.js` | El ojo. |
| `codigo/score.js` | La música. |

Para verlo en local: `python3 -m http.server` en esta carpeta y abrir `http://localhost:8000`.
