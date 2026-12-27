# Un año en el valle

Un valle pintado a mano que se recorre con dos mandos: uno lleva el año y otro la hora del día. Funciona en el navegador, en tiempo real, y todo está hecho con código: no hay imágenes, modelos ni sonidos externos.

![Cuatro estaciones a cuatro horas](docs/laminas/hoja.jpg)

**Verlo:** https://chuchivic.github.io/cacharros/valle/ (hace falta un navegador con WebGL2)

## Manejarlo

| | Ratón o dedo | Teclado |
|---|---|---|
| Cambiar la fecha | Arrastrar la cinta del año, o tocar un punto | ← → un día; con Mayús, una semana; RePág y AvPág, un mes |
| Cambiar la hora | Arrastrar la cinta del día | ↑ ↓ diez minutos; con Mayús, una hora |
| Sacudir el árbol | Tocarlo | T |
| Mirar alrededor | Arrastrar el cuadro; rueda o pellizco para acercarse; doble clic para volver | |
| El año en 90 segundos | Botón de reproducir | Espacio o A |
| Sonido | Botón; se enciende solo con el primer toque | S |
| Menos movimiento | Botón; si el sistema ya lo pide, viene activado | M |
| Ir a hoy | | Inicio |

En la dirección se puede pedir una fecha: `?dia=294&hora=7.4`. También una calidad fija: `?calidad=alta`, `media` o `ligera`.

## Cómo está hecho

WebGL2 y módulos de JavaScript, sin bibliotecas. [docs/MODELO.md](docs/MODELO.md) explica cómo sale cada elemento de la fecha y la hora, y qué licencias se han tomado.

| Archivo en `js/` | Qué hace |
|---|---|
| `tiempo.js`, `calendario.js`, `paleta.js` | El modelo: estado del valle, colores de las plantas y paletas |
| `mundo.js` | Pasa ese estado a la tarjeta gráfica |
| `pintor.js`, `gl.js`, `glsl.js`, `pincel.js`, `acabado.js` | El cuadro: pasadas, pincelada, luz y acabado |
| `terreno.js`, `suelo.js`, `arbol.js`, `bosque.js`, `hierba.js`, `rio.js`, `cabana.js`, `cielo.js`, `vida.js` | Lo que se ve |
| `sonido.js` | Lo que se oye, fabricado al encenderlo |
| `camara.js`, `interfaz.js`, `ritmo.js`, `main.js` | Encuadre, mandos, calidad adaptable y bucle |

## Medidas

En una NVIDIA RTX 2060 con Edge y Windows 11:

| | Resultado |
|---|---|
| Ventana de 1600×900, calidad alta | 60 fps, el tope de la pantalla |
| Coste por cuadro a 1920×1080 | de 7,4 a 9,9 ms de media según la escena |
| Coste por cuadro a 2560×1440 | de 8,7 a 10,4 ms de media según la escena |
| Carga | unos 4 segundos |

Para ir a 60 fps bastan 16,7 ms. En los primeros segundos puede haber algún cuadro suelto de unos 80 ms, mientras el controlador de la tarjeta termina de optimizar.

## Sin probar

- **Tabletas y móviles reales.** Los tamaños de pantalla y el toque se han probado simulados en el ordenador; los fps en esos aparatos, no.
- **Firefox y Safari.**
- **El sonido, de oído.** Se han medido volúmenes y agudos, pero falta que alguien lo escuche y opine.
