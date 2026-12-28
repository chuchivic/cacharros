# Disipador NH-L12 en 3D

Showroom 3D interactivo de un disipador de CPU de perfil bajo, recreado por código a partir de una foto.
Todo está en `index.html`: Three.js, OrbitControls y GSAP se cargan desde jsDelivr con versión fija; la geometría, los materiales y las texturas se generan en el navegador.

Para verlo, sirve la raíz del repo (`python3 -m http.server`) y abre `disipador-noctua/` en un navegador con WebGL 2. Three.js está en `../vendor/`; GSAP sigue viniendo de un CDN.

| Tecla | Acción | Tecla | Acción |
|---|---|---|---|
| Espacio | Encender / apagar | F | Cambiar acabado |
| E | Vista explotada | 1, 2, 3 | Cámaras |
| S | Soltar el ventilador | R | Giro de 360° |
| A | Flujo de aire | Flechas, + y − | Girar y acercar |
| C | Mapa de calor | | |

Recreación no oficial. Noctua es una marca de su propietario.
