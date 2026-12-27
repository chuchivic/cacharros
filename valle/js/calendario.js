// El calendario de color: una fila por planta y una columna por día. Se guarda en una textura que se repite a lo ancho,
// así que el 31 de diciembre toca el 1 de enero y cada hoja puede leerla con su propio adelanto o retraso.
import { lazo, f, ANIO } from './tiempo.js';
import { hex, aLab, deLab } from './paleta.js';
import { textura } from './gl.js';

// [mes, día, color] y, en los árboles que la pierden, la frondosidad: [mes, día, cuánta hoja]
const FILAS = {
  prado:      [[1, 1, '#6d6a48'], [2, 15, '#746f4b'], [3, 16, '#7c7a4a'], [4, 6, '#7c9247'], [4, 26, '#6b9a41'], [5, 20, '#5b923b'], [6, 20, '#528637'], [7, 20, '#5f8536'], [8, 25, '#7d8a3c'], [9, 25, '#93903f'], [10, 20, '#a08c3e'], [11, 15, '#806d44'], [12, 10, '#716749']],
  pradoLuz:   [[1, 1, '#8d865f'], [3, 16, '#9a955c'], [4, 6, '#a2b556'], [4, 26, '#a2c653'], [5, 20, '#9ec24e'], [6, 20, '#a9c052'], [7, 20, '#bdbd59'], [8, 25, '#d0ba60'], [9, 25, '#d6bb5c'], [10, 20, '#dcb858'], [11, 15, '#a8895a'], [12, 10, '#918462']],
  pradoSeco:  [[1, 1, '#7a6b4b'], [3, 16, '#8d8053'], [4, 20, '#8fa04e'], [5, 25, '#7f9a47'], [7, 1, '#9a9b4a'], [8, 20, '#b8a052'], [10, 1, '#b48f4c'], [11, 1, '#9c7547'], [12, 10, '#7f6a4c']],
  ribera:     [[1, 1, '#6a6a4c'], [3, 20, '#76804b'], [4, 25, '#5f9546'], [6, 10, '#467e3c'], [8, 10, '#4f7c3a'], [9, 25, '#6f8a3e'], [10, 25, '#83893f'], [12, 1, '#6f6748']],
  sotobosque: [[1, 1, '#5b4d40'], [3, 25, '#625440'], [4, 25, '#58663a'], [6, 15, '#3a5a34'], [8, 25, '#435a33'], [10, 5, '#7d6236'], [10, 28, '#96602f'], [11, 25, '#7c5136'], [12, 15, '#644b3e']],
  abeto:      [[1, 1, '#2d4a4a'], [4, 1, '#2f5145'], [5, 25, '#35603f'], [7, 15, '#285040'], [10, 1, '#2b4f40'], [11, 20, '#2b4a45']],
  abetoLuz:   [[1, 1, '#56766c'], [4, 1, '#5f8562'], [5, 25, '#7da657'], [7, 15, '#5f8d50'], [10, 1, '#688650'], [11, 20, '#5c7a62']],
  haya:       [[1, 1, '#6d5a60'], [4, 10, '#8a7a58'], [4, 28, '#a9c856'], [5, 22, '#76ab44'], [7, 10, '#41803c'], [9, 8, '#5b8a3d'], [10, 3, '#c69b38'], [10, 22, '#cb6b2c'], [11, 10, '#8f4a2b'], [12, 5, '#6f5552']],
  abedul:     [[1, 1, '#7a6a70'], [4, 1, '#9a9060'], [4, 16, '#bcd65e'], [5, 14, '#90c04e'], [7, 10, '#5f9c48'], [9, 14, '#93a645'], [9, 30, '#dcc242'], [10, 14, '#f2c03c'], [11, 1, '#d79a30'], [11, 20, '#8a7058']],
  arce:       [[1, 1, '#6f5c60'], [4, 8, '#96705c'], [4, 22, '#bd9a5a'], [5, 14, '#6fa647'], [7, 10, '#437d3f'], [9, 12, '#6f8a3c'], [9, 28, '#c8822f'], [10, 12, '#d9502b'], [10, 28, '#b2302b'], [11, 16, '#7c4038']],
  roble:      [[1, 1, '#66564e'], [4, 20, '#8b7d50'], [5, 8, '#b6b85a'], [5, 30, '#7e9f45'], [7, 15, '#4c763a'], [9, 20, '#6d8038'], [10, 14, '#a38c3a'], [11, 6, '#a5692f'], [11, 26, '#7b4e32'], [12, 15, '#6a544a']],
  cerezo:     [[1, 1, '#8f5a3a'], [3, 20, '#8f6a45'], [4, 14, '#c6b05c'], [5, 2, '#b4cf58'], [5, 22, '#7fb347'], [7, 5, '#478940'], [8, 28, '#4b8540'], [9, 16, '#84953f'], [9, 30, '#dba338'], [10, 14, '#ea7a30'], [10, 28, '#d64a2c'], [11, 12, '#b23a30'], [11, 30, '#9c4a34'], [12, 15, '#93553a']],
  monte:      [[1, 1, '#6e6069'], [4, 8, '#7c705f'], [4, 30, '#93b257'], [5, 25, '#5f9446'], [7, 15, '#447539'], [9, 10, '#6b853d'], [10, 1, '#b59a3e'], [10, 18, '#c97f36'], [11, 2, '#b05e31'], [11, 20, '#80584c'], [12, 12, '#6f606a']],
  alto:       [[1, 1, '#77735c'], [4, 25, '#7c8a58'], [6, 1, '#76a052'], [7, 20, '#81a150'], [9, 10, '#a79d50'], [10, 15, '#a5854c'], [11, 20, '#84795b']],
  roca:       [[1, 1, '#74727c'], [7, 1, '#8a857f'], [10, 15, '#83787a']],
  pajizo:     [[1, 1, '#a08a5c'], [5, 1, '#a9b25c'], [6, 25, '#c9bd6c'], [8, 20, '#e2c876'], [10, 15, '#dfb566'], [11, 25, '#ab8f62']],
};
const HOJA = {
  haya: [[4, 18, 0], [5, 14, 1], [10, 16, 1], [11, 16, 0]], abedul: [[4, 6, 0], [5, 2, 1], [10, 10, 1], [11, 8, 0]], arce: [[4, 12, 0], [5, 10, 1], [10, 14, 1], [11, 10, 0]],
  roble: [[4, 28, 0], [5, 26, 1], [11, 2, 1], [12, 6, 0]], monte: [[4, 14, 0], [5, 16, 1], [10, 20, 1], [11, 18, 0]],
};
export const FILA = Object.fromEntries(Object.keys(FILAS).map((k, i) => [k, i])), NFILAS = Object.keys(FILAS).length;
const curvas = Object.entries(FILAS).map(([k, c]) => {
  const color = lazo(c.map(([m, d, h]) => [f(m, d), aLab(hex(h))])), hoja = HOJA[k] ? lazo(HOJA[k].map(([m, d, v]) => [f(m, d), v])) : () => 1;
  return (dia) => [...deLab(color(dia)).map((v) => Math.max(0, v)), hoja(dia)];
});
/** Color lineal y frondosidad de una planta en un día. */
export const color = (planta, dia) => curvas[FILA[planta]](dia);

export function creaCalendario(gl) {
  const W = ANIO, d = new Float32Array(W * NFILAS * 4);
  curvas.forEach((c, j) => { for (let i = 0; i < W; i++) d.set(c(i + .5), (j * W + i) * 4); });
  return textura(gl, { w: W, h: NFILAS, fmt: gl.RGBA16F, datos: d, repite: [true, false] });
}
