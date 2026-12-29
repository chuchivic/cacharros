# Lo que nada debajo

El valle de [Mar de niebla](../mar-de-niebla/), pero algo enorme nada dentro.

**Es una prueba, y no está en la portada.** De momento hace siempre lo mismo, en bucle de 66 segundos: pasa por delante sacando el lomo, deja su estela, se hunde, salta detrás del campanario y la ola destapa el valle. Faltan el guion de dos minutos, que esquive el dedo, que se acerque si te estás quieto, el ojo y el sonido.

WebGL2 sin bibliotecas ni archivos de fuera: todo se calcula al abrir.

| Archivo | Qué hace |
|---|---|
| `js/main.js` | Orden de cada cuadro, cámara, sol, dedo y el guion de la prueba (`postura` y `guion`) |
| `js/animal.js` | El animal: perfil, mallas, dibujo de la piel y postura |
| `js/piel.js` | Cómo se pinta el animal |
| `js/humo.js` | La niebla en 3D alrededor del animal |
| `js/sombras.js` | Valle, niebla en planta, ola y dibujo de la niebla. Sale de mar-de-niebla |
| `js/mundo.js`, `js/gl.js` | Copiados de mar-de-niebla |

## Cómo funciona la niebla

Hay dos a la vez:

1. **En planta**, la de Mar de niebla: 320 × 320 sobre 2 km. El animal la levanta al pasar por debajo y la arrastra, y ahí queda la estela. La ola del final es un anillo que corre hacia fuera y vacía lo que deja detrás.
2. **En 3D**, una caja de 312 × 138 × 156 m que va con el animal. Es un fluido de verdad: el cuerpo, hecho de 18 cápsulas, empuja la niebla; la presión hace que se aparte y se cierre; los remolinos se refuerzan y lo que sube cae por su peso. Cada capa de altura es una baldosa de una textura, así que basta WebGL2 y no hace falta WebGPU.

La caja guarda la misma cuenta que usa la niebla en planta (0 en la superficie, más hacia abajo) y tiende poco a poco a ella. Por eso no se ve la costura.

## El animal

- Mide 165 m; el campanario, unos 45. Las proporciones son de yubarta, algo más larga.
- Son 33 vértebras. Nadando, el cuerpo pasa por donde ha pasado la cabeza (`sigue`). En el aire va casi rígido, con la gravedad de verdad (`vuela`): por eso el salto dura nueve segundos y parece tan grande.
- La piel junta un dibujo hecho una vez (arañazos, percebes, cicatrices) con ruido en 3D y los pliegues de la garganta, que se borran con la distancia para que no hagan aguas.
- Da sombra sobre la niebla y sobre sí mismo.
- Bajo la niebla atraviesa el suelo y las casas: no se ve.

## Para probar

- Abajo salen los fps, la calidad y el tamaño. `?q=0` a `3` fija la calidad y `?t=28` empieza en ese segundo.
- Con `?para`, `nada.foto([31, 34], 28)` calcula desde el segundo 28 y devuelve una imagen de cada instante. `nada.ver(33, [60, 120, 30], [-20, 125, -80])` enseña el animal sin niebla, desde un punto y mirando a otro.
