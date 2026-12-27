// Tu canción: se lee, se decodifica y se manda por trozos al obrero. Todo pasa dentro del navegador; aquí no hay ni una petición de red.
import { FS } from './analisis.js';

export const MAXIMO = 12; // minutos: más, y las gafas se quedarían sin memoria
class Pega extends Error {} // lo que se le puede contar tal cual a quien juega
const respira = () => new Promise((ok) => setTimeout(ok));

/** En algún navegador (el de Quest, con ciertos tipos de archivo) se puede elegir un archivo y luego no poder leerlo: se prueba de dos maneras. */
async function lee(archivo) {
  let b = null, por = null; try { b = await archivo.arrayBuffer(); } catch (e) { por = e; }
  if (!b?.byteLength) b = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => { por = r.error; ok(null); }; r.readAsArrayBuffer(archivo); });
  if (b?.byteLength) return b; if (!archivo.size && !por) throw new Pega('Ese archivo está vacío.');
  throw new Pega(`El navegador ha dejado elegir «${archivo.name}» pero no leerlo (${por?.name ?? 'llega vacío'}). Mira si tiene permiso para los archivos de audio, o prueba con la canción en otro formato.`);
}

/** Devuelve los mensajes para el obrero a medida que están listos. alIr(0..1) */
export async function carga(archivo, manda, alIr = () => {}) {
  const datos = await lee(archivo); alIr(0.05); let a;
  try { a = await new OfflineAudioContext(2, 1, FS).decodeAudioData(datos); } catch { throw new Pega(`No entiendo «${archivo.name}»: no parece una canción, o está en un formato que este navegador no reproduce. Prueba con MP3, M4A, OGG o WAV.`); } // de paso, la deja a 48 kHz. Al entregarla, el navegador para la página un momento (una sola vez, y no se puede trocear)
  if (a.duration < 5) throw new Pega('Esa canción es demasiado corta: hacen falta al menos 5 segundos.'); if (a.duration > MAXIMO * 60) throw new Pega(`Esa canción dura más de ${MAXIMO} minutos y no cabe en la memoria de las gafas.`);
  const n = a.length, der = a.numberOfChannels > 1 ? 1 : 0; manda({ que: 'empieza', n }); let t = performance.now();
  for (let en = 0; en < n; en += FS) { const k = Math.min(FS, n - en), L = new Float32Array(k), R = new Float32Array(k); a.copyFromChannel(L, 0, en); a.copyFromChannel(R, der, en); manda({ que: 'trozo', en, L, R }, [L.buffer, R.buffer]); if (performance.now() - t > 6) { await respira(); t = performance.now(); } }
  manda({ que: 'analiza' });
}
/** El nombre que va en la etiqueta: el del archivo, sin número de pista ni extensión. */
export const titulo = (nombre) => nombre.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ').replace(/^\s*\d{1,3}\s*[.\-)]\s*/, '').trim().slice(0, 70) || 'Sin título';
export { Pega };
