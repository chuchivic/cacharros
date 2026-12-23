// Una interpretación grabada (solo gestos ya resueltos, ninguna imagen) para probarlo sin cámara. Se crea con herramientas/interpretacion.mjs
export class Interprete {
  async cargar() { return this.listo ||= Promise.all(['json', 'bin'].map(x => fetch(new URL('../modelo/interpretacion.' + x, import.meta.url)).then(r => x === 'json' ? r.json() : r.arrayBuffer()))).then(([j, b]) => { this.j = j; this.d = new Int16Array(b); }); }
  // Estado en el segundo s, en el mismo formato que Gesto.procesar
  en(s) {
    const { fps, n, tam, partes, escala } = this.j, f = (s * fps) % n, a = Math.floor(f), b = (a + 1) % n, u = f - a, v = this._v ||= new Float32Array(tam); for (let i = 0; i < tam; i++) v[i] = (this.d[a*tam+i] * (1-u) + this.d[b*tam+i] * u) * escala; const p = k => v.subarray(partes[k][0], partes[k][0] + partes[k][1]); const o = p('ojos'), q = Array.from(p('q')), l = Math.hypot(...q);
    return { w: p('w'), retoque: p('retoque'), hueco: Array.from(p('hueco')), comisura: Array.from(p('com')), q: q.map(x => x/l), pos: Array.from(p('pos')), ojos: { I: { ab: o[0], bajo: o[1], vis: 1 }, D: { ab: o[2], bajo: o[3], vis: 1 }, mirada: [o[4], o[5]], fiable: 1 } };
  }
}
