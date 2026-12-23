// Construye la malla fuera de la página, para que no dé tirones
import { construir } from './tipos.js';
self.onmessage = e => { const { id, tipo, prop, calidad, op } = e.data; try { const m = construir(tipo, prop, calidad, op); self.postMessage({ id, m }, [m.V.buffer, m.I.buffer]); } catch (x) { self.postMessage({ id, error: String(x?.message || x) }); } };
