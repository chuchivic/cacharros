# Pupila

Corto de animación de dos minutos y medio. Un niño mira por un telescopio, entramos por su pupila y cruzamos el universo cada vez más deprisa, hasta el negro total. El negro es su pupila.

Todo el viaje, del tubo del telescopio a la oscuridad, es un solo plano: una única cámara recorre un único universo, y cada cosa asoma a lo lejos antes de que la anterior haya pasado.

El aspecto imita la rotoscopia de *A Scanner Darkly*: manchas planas de color que se mueven solas y una línea de tinta que tiembla. Las imágenes de partida se calculan en 3D y después pasan, una a una, por un filtro propio. La música es original y también es código.

Es primo de [El niño del telescopio](../telescopio/): la misma idea, hecha de otra manera.

- `pupila.mp4`: el corto, 1920 × 1080 a 24 fotogramas por segundo.
- `musica.m4a`: la banda sonora suelta.
- `index.html`: la página que lo reproduce. Sin dependencias ni compilación.
- `codigo/`: los programas que lo generan, en Python.

| Archivo | Qué contiene |
|---|---|
| `codigo/film.py` | La línea de tiempo: qué se ve en cada segundo, cortes y fundidos. |
| `codigo/roto2.py` | El filtro de dibujo. |
| `codigo/rumbo.py` | La cámara del viaje: por dónde va y hacia dónde mira. |
| `codigo/viaje.py` | El viaje en un solo plano: coloca cada cosa en la ruta y la pinta. |
| `codigo/space.py` | Planetas, anillos, cometa, nebulosa, agujero negro y galaxias. |
| `codigo/human.py`, `boy.py` | El niño y su ojo, en Blender. |
| `codigo/moonfly.py`, `craft.py`, `rock.py` | La Luna, las naves y los asteroides, en Blender. |
| `codigo/comp.py`, `galaxy.py`, `maps.py` | El cielo del anochecer, las estrellas y los mapas de los planetas. |
| `codigo/music.py` | La música: órgano, cuerdas, coro, reloj y percusión, sintetizados. |
| `codigo/render.sh` | El orden para rehacerlo todo. |

## Rehacerlo

La música sale sola, con numpy y scipy:

```
mkdir -p out && python3 codigo/music.py
```

La imagen necesita además `bpy` (Blender 5.3), `opencv-python`, `numba` y `ffmpeg`, y estos materiales, que no están aquí. Se buscan dentro de la carpeta de trabajo, que es la actual o la que diga la variable `CORTO`:

| Carpeta | Qué es | De dónde sale |
|---|---|---|
| `tex/` | Mapas de la Tierra, Marte, Júpiter, Saturno y Neptuno, y `Moon.jpg` | [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources) |
| `assets/` | `iss_d.glb`, `hubble_d.glb` y `voyb_d.glb`: la Estación Espacial, el Hubble y la Voyager | El mismo sitio. Hay que quitarles la compresión Draco con `gltf-transform`. |
| `dl/mh/` | El cuerpo base de MakeHuman y su esqueleto | [MakeHuman](https://github.com/makehumancommunity/makehuman) |
| `dl/deb/x/` | El pelo, la ropa, los ojos, las cejas y las pestañas | El paquete `makehuman-data` de Ubuntu, versión 1.1.1, extraído |

`render.sh` junta los pasos que se dieron por separado. No se ha vuelto a ejecutar de principio a fin.
