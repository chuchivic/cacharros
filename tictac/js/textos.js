// Qué hace cada pieza, de quién recibe la fuerza, a quién se la pasa y qué ocurre si falta.
export const FICHAS = {
  corona: { n: 'Corona', f: 'Al girarla, tus dedos meten en el reloj toda la energía que va a gastar en casi dos días.', de: [], a: ['ruedaCorona'], de0: 'tus dedos', sin: 'Nada cambia de momento, pero ya no puedes darle cuerda: andará hasta vaciar el muelle.' },
  ruedaCorona: { n: 'Rueda de corona', f: 'Dobla la esquina: convierte el giro de la corona, que entra de lado, en un giro plano como el del resto de ruedas.', de: ['corona'], a: ['rochete'], sin: 'La corona gira en vacío. El reloj sigue con la cuerda que tenía.' },
  rochete: { n: 'Rochete', f: 'Está fijo al árbol del barrilete: al girar, enrolla el muelle desde dentro.', de: ['ruedaCorona'], a: ['muelle'], sin: 'Nadie sujeta ya el centro del muelle y se desenrolla de golpe hacia dentro.' },
  trinquete: { n: 'Trinquete', f: 'Deja que el rochete avance diente a diente y le impide volver: es el clic que oyes al dar cuerda.', de: ['rochete'], a: ['rochete'], sin: 'El rochete queda libre y el muelle se descarga hacia atrás, girando el rochete a toda velocidad.' },
  muelle: { n: 'Muelle real', f: 'Una cinta de acero enrollada a la fuerza que solo quiere estirarse: es el motor del reloj.', de: ['rochete'], a: ['barrilete'], sin: 'No hay fuerza. El volante da unas oscilaciones más y se apaga.' },
  barrilete: { n: 'Barrilete', f: 'El tambor que encierra el muelle: gira despacio, una vuelta cada siete horas, y mueve todo lo demás.', de: ['muelle'], a: ['centro'], sin: 'El tren se queda sin motor y el reloj se para.' },
  centro: { n: 'Rueda de centro', f: 'Da una vuelta por hora y sobre su eje viaja el minutero.', de: ['barrilete'], a: ['tercera', 'canon'], sin: 'El barrilete no tiene a quién empujar: gira solo y vacía el muelle en un par de segundos.' },
  tercera: { n: 'Rueda tercera', f: 'Un paso intermedio que cambia fuerza por velocidad: una vuelta cada siete minutos y medio.', de: ['centro'], a: ['segundos'], sin: 'El freno del escape deja de llegar al muelle: barrilete y minutero se disparan.' },
  segundos: { n: 'Rueda de segundos', f: 'Da una vuelta por minuto y lleva el segundero en la punta de su eje.', de: ['tercera'], a: ['escape', 'segundero'], sin: 'Sin ella el escape no puede frenar el tren: el minutero corre sin control.' },
  escape: { n: 'Rueda de escape', f: 'Quince dientes que quieren correr y solo pueden avanzar medio paso cada vez que el áncora lo permite.', de: ['segundos'], a: ['ancora'], sin: 'El áncora no tiene nada que frenar y el tren entero corre libre.' },
  ancora: { n: 'Áncora', f: 'Frena y suelta la rueda de escape con sus dos rubíes, y de paso le da un empujoncito al volante.', de: ['escape'], a: ['volante'], sin: 'Nada retiene la rueda de escape: el muelle se descarga de golpe y las agujas se vuelven locas.' },
  volante: { n: 'Volante', f: 'Cambia de sentido seis veces por segundo, siempre al mismo ritmo: es quien decide cuánto dura un segundo.', de: ['ancora', 'espiral'], a: ['espiral', 'ancora'], sin: 'Nadie desbloquea el áncora: el tren se queda clavado con el muelle cargado.' },
  espiral: { n: 'Espiral', f: 'El muelle que devuelve el volante al centro; su longitud marca el ritmo del reloj.', de: ['volante'], a: ['volante'], sin: 'El volante recibe su último empujón, se va y no vuelve.' },
  canon: { n: 'Piñón de cañón', f: 'Va a presión sobre el eje de centro: lleva el minutero y resbala cuando pones el reloj en hora.', de: ['centro'], a: ['minuteria', 'minutero'], sin: 'El reloj late igual, pero minutero y horaria se quedan quietos.' },
  minuteria: { n: 'Rueda de minutería', f: 'Primera mitad de la reducción de doce a uno: gira tres veces más despacio que el minutero.', de: ['canon'], a: ['horas'], sin: 'El minutero sigue; la aguja de las horas se queda atrás.' },
  horas: { n: 'Rueda de horas', f: 'Segunda mitad de la reducción: da una vuelta cada doce horas y lleva la aguja corta.', de: ['minuteria'], a: ['horaria'], sin: 'Te quedas sin horas: el minutero da vueltas, pero nadie las cuenta.' },
  minutero: { n: 'Minutero', f: 'Copia la rueda de centro: una vuelta cada sesenta minutos.', de: ['canon'], a: [], a0: 'tus ojos', sin: 'El reloj sabe la hora; tú ya no.' },
  horaria: { n: 'Aguja de las horas', f: 'Copia la rueda de horas: una vuelta cada doce horas.', de: ['horas'], a: [], a0: 'tus ojos', sin: 'Sabes el minuto, pero no la hora.' },
  segundero: { n: 'Segundero', f: 'Avanza en seis saltitos por segundo, uno por cada golpe del escape.', de: ['segundos'], a: [], a0: 'tus ojos', sin: 'El reloj no nota que falta.' },
  pBarrilete: { n: 'Puente de barrilete', f: 'Sujeta por arriba los ejes del barrilete y del centro para que sus dientes no se separen.', de: ['platina'], a: ['barrilete', 'centro', 'rochete'], fijo: true, sin: 'Barrilete, rochete y rueda de centro se ladean, los dientes dejan de encajar y el tren se queda sin motor.' },
  pRodaje: { n: 'Puente de rodaje', f: 'Tres dedos que sostienen, cada uno en su rubí, las ruedas tercera, de segundos y de escape.', de: ['platina'], a: ['tercera', 'segundos', 'escape'], fijo: true, sin: 'Las tres ruedas pequeñas se tumban y sueltan al centro: el minutero corre sin freno.' },
  pAncora: { n: 'Puente de áncora', f: 'Mantiene el áncora vertical; un par de centésimas de juego bastarían para estropearlo todo.', de: ['platina'], a: ['ancora'], fijo: true, sin: 'El áncora se tumba y suelta la rueda de escape: descarga de golpe.' },
  pVolante: { n: 'Puente del volante', f: 'Sostiene el volante, el extremo fijo de la espiral y la raqueta con la que se regula.', de: ['platina'], a: ['volante', 'espiral'], fijo: true, sin: 'El volante cae y nadie desbloquea el áncora: el reloj se para.' },
  platina: { n: 'Platina', f: 'La base donde se apoya todo: cada rubí es el cojinete de un eje.', de: ['caja'], a: ['pBarrilete', 'pRodaje', 'pAncora', 'pVolante'], fijo: true, unica: 'Es la única pieza que no se puede quitar: todo lo demás está apoyado en ella.' },
  aro: { n: 'Aro de horas', f: 'La escala: sin ella las agujas serían solo tres ángulos.', de: [], a: [], fijo: true, a0: 'tus ojos', sin: 'El reloj sigue en hora, pero leerla es cosa tuya.' },
  caja: { n: 'Caja y correa', f: 'Protege el movimiento del polvo y de los golpes.', de: [], a: ['platina'], fijo: true, sin: 'Al mecanismo le da igual.' },
};
// Orden de desmontaje: primero lo de arriba. [pieza, altura final en mm]
export const ORDEN = [['minutero', 53], ['horaria', 50], ['segundero', 48], ['aro', 45.5], ['corona', 0], ['caja', 0], ['horas', 42], ['minuteria', 40.5], ['canon', 39], ['ruedaCorona', 37],
  ['pVolante', 37.5], ['espiral', 34], ['volante', 31], ['trinquete', 29.5], ['pAncora', 28], ['ancora', 25.5], ['rochete', 25.5], ['pBarrilete', 21.5], ['pRodaje', 18.5], ['escape', 15.5], ['segundos', 13], ['tercera', 10.5], ['muelle', 10], ['barrilete', 6], ['centro', 3]];
export const PASOS = {
  minutero: 'Fuera el minutero. El reloj ni se entera.', horaria: 'La aguja de las horas.', segundero: 'El segundero. Ya no se ve la hora, pero el reloj la sigue sabiendo.', aro: 'El aro de horas.',
  corona: 'La corona sale con su tija. Desde aquí no se le puede dar cuerda.', caja: 'El movimiento sale de la caja, andando.', horas: 'La rueda de horas.', minuteria: 'La rueda de minutería.', canon: 'El piñón de cañón, que iba a presión.', ruedaCorona: 'La rueda de corona. Todavía late.',
  pVolante: 'Fuera el puente del volante, y con él el latido: el reloj se para aquí.', espiral: 'La espiral.', volante: 'El volante. Sin él nadie desbloquea el áncora.', trinquete: 'Se levanta el trinquete para soltar la cuerda. Si no, el tren saldría disparado al quitar el áncora.', pAncora: 'El puente de áncora.', ancora: 'El áncora, ya sin peligro.',
  rochete: 'El rochete, con el árbol del barrilete.', pBarrilete: 'El puente de barrilete.', pRodaje: 'El puente de rodaje.', escape: 'La rueda de escape.', segundos: 'La rueda de segundos.', tercera: 'La rueda tercera.', muelle: 'El muelle real, fuera de su tambor.', barrilete: 'El barrilete.', centro: 'Y la rueda de centro. Solo queda la platina.',
};
export const FASES = {
  entrando: ['El volante vuelve', 'Llega empujado por la espiral. El áncora espera apoyada en su tope y un diente descansa contra el rubí: el tren entero está parado.'],
  desbloqueo: ['Desbloqueo', 'La elipse del volante entra en la horquilla y gira el áncora. El rubí se retira y, por un instante, hace retroceder la rueda un pelo.'],
  piedra: ['Impulso en el rubí', 'El diente queda libre y resbala por el plano inclinado del rubí. Ahora es la rueda la que empuja: la fuerza del muelle llega al volante.'],
  diente: ['Impulso en el diente', 'La esquina del rubí recorre la cabeza del diente. Es el último empujoncito, el que repone lo que el volante perdió por rozamiento.'],
  caida: ['Caída', 'El diente se suelta y la rueda corre sola unos dos grados, hasta que el otro rubí la frena en seco. Ese golpe es el tic.'],
  tiro: ['Reposo', 'El diente, al apretar contra el plano inclinado, tira del áncora hasta su tope. Queda bloqueada sin tocar al volante.'],
  saliendo: ['Arco libre', 'El volante sigue solo hasta que la espiral lo detenga y lo devuelva. Han pasado 0,167 segundos: la rueda ha avanzado medio diente.'],
};
