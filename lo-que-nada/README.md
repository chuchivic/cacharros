# Lo que nada debajo

Un valle tapado por la niebla al amanecer, y algo enorme que nada dentro. Dura unos dos minutos y siempre acaba, toques o no.

WebGL2 sin bibliotecas ni archivos de fuera: todo, también el sonido, se calcula al abrir.

| Archivo | Qué hace |
|---|---|
| `js/guion.js` | Qué hace el animal en cada momento y cómo responde al dedo. No dibuja: se puede probar sin gráfica |
| `js/main.js` | Orden de cada cuadro, cámara, sol, dedo y botones |
| `js/animal.js` | El animal: perfil, mallas, dibujo de la piel y postura |
| `js/piel.js` | Cómo se pinta el animal, y el ojo |
| `js/humo.js` | La niebla en 3D alrededor del animal |
| `js/chorro.js` | El resoplido y lo que salta al romper la niebla |
| `js/sombras.js` | Valle, niebla en planta, estela, ola y dibujo de la niebla |
| `js/sonido.js` | El canto, el resoplido, el golpe y la campana |
| `js/mide.js` | El medidor de `?mide` |
| `js/mundo.js` | El valle en números: relieve, campos, casas, árboles, caminos. No dibuja |
| `js/gl.js` | Programas, texturas y matrices |

## Las cinco escenas (`ESCENAS`, en `guion.js`)

1. **Bulto.** Va por debajo. Solo se abomba la superficie y queda la estela.
2. **Aleta.** Se tumba de lado y saca una aleta del pecho, tan alta como el campanario.
3. **Costado.** Pasa cerca, resopla y tarda en acabarse.
4. **Ojo.** La niebla sube por la ladera, asoma la cabeza y te mira.
5. **Salto.** Silencio, se abomba junto al campanario, salta, y la ola destapa el valle.

En las tres primeras nada por un camino marcado, y el cuerpo entero pasa por donde ha pasado la cabeza. Entre escena y escena se muda bajo tierra.

## Cómo te responde

- **Te esquiva**: el dedo aparta la cabeza del camino, y cada vértebra se aparta además por su cuenta.
- **Se acerca** si llevas dos segundos y medio sin mover el dedo (`cerca`). El ojo sube antes si te estás quieto; si no paras, tarda unos 13 segundos, pero sube.
- **Se hunde** con los manotazos (`susto`): más de una pantalla y media por segundo, un rato seguido. Vuelve a los cinco segundos. Si por eso no se ha visto una escena, se repite, dos veces como mucho en total.
- El ojo te mira a ti o, si lo mueves, al dedo.

## Cómo funciona la niebla

Hay dos a la vez:

1. **En planta**, una rejilla de 320 × 320 sobre 2 km (`MUEVE`) con el grosor de la niebla y su viento. Se comporta como agua lenta: baja por las cuestas y vuelve poco a poco a su nivel. El dedo quita grosor y empuja. El animal la levanta por delante y detrás deja un surco con un cordón a cada lado (`surco`), que tarda medio minuto en cerrarse. La ola del final es un anillo que vacía lo que deja detrás.
2. **En 3D**, una caja de 312 × 156 m y hasta 156 de alto que va con el animal. Es un fluido de verdad: el cuerpo, hecho de 20 cápsulas, empuja la niebla; la presión hace que se aparte y se cierre. Cada capa de altura es una baldosa de una textura, así que basta WebGL2.

La caja guarda la misma cuenta que usa la niebla en planta (0 en la superficie, más hacia abajo) y tiende poco a poco a ella. Por eso no se ve la costura.

**Un bulto blanco sobre niebla blanca no se ve**: `PLANO` guarda también hacia dónde cae la superficie, y con eso una ladera queda al sol y la otra en sombra.

La luz del sol dentro de la niebla cuesta una sola lectura: `PLANO` guarda, por cada punto, la altura a la que la niebla de alrededor lo tapa.

## El valle

- **Se pinta una vez y se guarda**, sin luz: color a la sombra y color al sol por separado. Solo se repinta al mover la cámara o cuando el sol ha subido un poco.
- **Los árboles son láminas** dibujadas rama a rama al arrancar. Guardan hacia dónde mira cada rama, no el color. Funciona porque la cámara gira y se acerca, pero no cambia de sitio.
- **El sol** sale dentro del encuadre también en vertical: su rumbo depende de la forma de la pantalla.

## El animal

- Mide 165 m; el campanario, unos 45. Las proporciones son de yubarta, algo más larga, y el ojo es más grande de lo que le toca.
- En el aire va casi rígido, con la gravedad de verdad (`vuela`): por eso el salto dura nueve segundos y parece tan grande.
- Bajo la niebla atraviesa el suelo y las casas: no se ve.

## Para que vaya en el móvil

- La niebla en planta y la caja se turnan: un cuadro una y otro la otra (`aLaVez`, solo en la calidad 3, calcula las dos).
- La caja solo calcula el alto que necesita cada escena, y la presión arranca de la del cuadro anterior.
- El rayo salta directo a la caja o al techo de la niebla, y a partir de la mitad de los pasos da zancadas más largas.
- El grano se quita con un pase barato (`LIMPIA`) en vez de con más pasos. El resplandor se calcula a un octavo (`BRILLO`).
- La calidad baja sola si no llega a 40 fps y nunca sube.
- Medido en un móvil con `?mide`, calidad 1 a 616 × 1167: 60 fps en los seis momentos, y entre 12,6 y 17,4 ms por cuadro.

## El sonido

El canto baja de 50 Hz, que un móvil no da. Por eso va apretado hasta que salen armónicos por encima de 200 Hz. Suena antes de que se vea nada, riza la niebla en anillos y, en Android, hace vibrar el teléfono. Lo que se oye depende de lo cerca que esté.

## Para probar

- **`?mide`** recorre los seis momentos más caros y da los fps y lo que tarda cada cuadro en ese aparato. Dura menos de un minuto en un móvil normal.
- `?fps` los enseña mientras se usa. `?q=0` a `3` fija la calidad y `?escena=4&t=5` empieza en esa escena (0 a 4) y ese segundo.
- Con `?para`, `nada.foto(4, [11, 14], 5)` calcula la escena 4 desde el segundo 5 y devuelve una imagen de cada instante. `nada.ver(1, 12, [34, 124, 326], [-20, 45, 70])` enseña el animal sin niebla, desde un punto y mirando a otro.
