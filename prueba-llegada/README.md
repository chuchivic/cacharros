# Prueba de llegada

Prueba suelta, sin enlazar: qué pasa si no hay portada. Se entra en un cacharro ya en marcha y abajo asoma el cajón, del que sale el siguiente.

**Abrirla:** https://chuchivic.github.io/cacharros/prueba-llegada/ (`?n=humo-y-fuego`, `catapulta` u `oleaje` elige con cuál empieza).

**Qué se quiere saber:** si alguien a quien no se le explica nada tira del cajón, y si entiende que hay más. También la fluidez en móviles modestos.

## Cómo funciona

- `llegada.js` pone el cacharro en un marco (`iframe`) sin cambiarle nada: como es la misma web, puede escuchar cuándo se toca y esconder su «volver», su cajón del final y los botones de cambiar de escena («Ahora, la vela»), que eran otro «siguiente» encima del cajón; esas escenas siguen en Ajustes. El que sale se cierra del todo; nunca hay dos en marcha.
- **El borde del cajón** está siempre, 52 px, y la escena acaba encima. Primero se escondía al jugar y volvía al parar: parecía un fallo y, al volver, tapaba la base de la escena. La cosa que viene asoma por encima o, si ahí hay mandos (Catapulta), va dentro.
- **Tirar**: un toque o un tirón corto trae otro; hasta arriba, o con «Todo el cajón», va a la portada de siempre.
- **El cambio**: el propio cajón sube y tapa la pantalla con la cosa y su frase mientras carga. El siguiente se va descargando de antes, sin ponerlo en marcha.
- **Quién recibe**: `RECIBEN`, solo los que arrancan solos y sin permisos. El nombre, la frase y la forma salen de la lista de la portada.
- Otro día empieza por el siguiente al último visto (`localStorage`, `cacharros.prueba-llegada`).

## Ojo

- No cuenta visitas: GoatCounter no cuenta dentro de un marco. Si esto se queda, habrá que contarlas aparte.
- El botón «atrás» sale de la página, no vuelve al cacharro anterior.
- En Humo y fuego y Oleaje, el botón de compartir iba con esos botones, así que aquí no sale.
- Lo que se abre aquí se apunta como abierto en la portada.
