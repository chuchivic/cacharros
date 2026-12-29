// Medidor: ?mide recorre los momentos más caros y dice cuánto cuesta cada uno en este aparato.
//   fps   como se ve de verdad, con el tope de la pantalla       ms    lo que tarda un cuadro sin ese tope, esperando a la gráfica
export async function mide(nada, Q) {
  await new Promise(r => setTimeout(r, 900)); const caja = document.body.appendChild(document.createElement('div')); caja.id = 'medidor'; const di = t => { caja.textContent = t; };
  const MOMENTOS = [['Bulto', 0, 7], ['Aleta', 1, 8], ['Costado', 2, 11], ['Ojo', 3, 9], ['Salto', 4, 10], ['Ola', 4, 21]], corto = +Q.get('mide') || 4, sigue = () => new Promise(r => requestAnimationFrame(r)); const I = nada.info(), filas = [];
  document.querySelector('header').hidden = document.querySelector('#barra').hidden = true;
  for (const [n, e, t] of MOMENTOS) { di(`Midiendo: ${n.toLowerCase()}…`); nada.ocupada = true; nada.G.salta(e, Math.max(0, t - 2)); for (let i = 0; i < 30; i++) { nada.cuadro(1 / 15); if (i % 4 === 0) await sigue(); }
    const ms = []; for (let i = 0; i < 24; i++) { ms.push(nada.cuadro(1 / 60)); if (i % 6 === 5) await sigue(); } nada.ocupada = false; await sigue(); await sigue();
    const T = []; let a = await sigue(); const fin = a + corto * 1000; while (a < fin) { const b = await sigue(); T.push(b - a); a = b; } T.sort((x, y) => x - y); ms.sort((x, y) => x - y);
    filas.push(`${n.padEnd(8)} ${String(Math.round(1000 * T.length / T.reduce((x, y) => x + y))).padStart(3)} fps   peor 5 %: ${String(Math.round(1000 / T[T.length * .95 | 0])).padStart(3)}   ${ms.reduce((x, y) => x + y / ms.length, 0).toFixed(1).padStart(5)} ms`); }
  nada.ocupada = true; const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'), quien = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?';
  const texto = `Lo que nada debajo · calidad ${I.nivel} · ${I.W}×${I.H}\n${quien}\n\n${filas.join('\n')}`; di(texto); window.nada.medido = filas; const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Copiar'; b.onclick = async () => { try { await navigator.clipboard.writeText(texto); b.textContent = 'Copiado'; } catch { prompt('Copia esto:', texto); } }; caja.append(document.createElement('br'), b);
}
