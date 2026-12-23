// Cada tejido es un comportamiento (peso, caída, sesgo, aguante) y un aspecto.
// Colores en sRGB. dibujo: 0 liso, 1 rayas, 2 vichy, 3 lunares, 4 cuadros escoceses.
export const MATERIALES = {
  algodon: {
    nombre: 'Algodón', etiqueta: '100 % algodón', peso: .13, hilo: 1, encoge: .5, sesgo: .1, dobla: .012, cede: 1.03, roce: .45, aguanta: 1.24, memoria: .985,
    trama: 'tafetan', baldosa: .024, relieve: .55, brillo: .04, rugoso: .7, pelusa: .12, pasa: .5, pliegues: 1, fina: .8, costura: 0, tono: [1700, 1.1],
    tintes: [{ a: '#f7f5ef', b: '#7fa6d6', d: 1 }, { a: '#f8f4ec', b: '#d2403a', d: 2 }, { a: '#f2c14e', b: '#fff6df', d: 3 }, { a: '#fbfaf6', b: '#fbfaf6', d: 0 }]
  },
  lino: {
    nombre: 'Lino', etiqueta: '100 % lino lavado', peso: .19, hilo: 1, encoge: .55, sesgo: .12, dobla: .04, cede: 1.02, roce: .55, aguanta: 1.26, memoria: .9992,
    trama: 'lino', baldosa: .032, relieve: .95, brillo: .05, rugoso: .65, pelusa: .1, pasa: .42, pliegues: 1.4, fina: 1.7, costura: 0, tono: [1100, 1.2],
    tintes: [{ a: '#d9c7a6', b: '#c9b48e', d: 0 }, { a: '#8fa58d', b: '#8fa58d', d: 0 }, { a: '#c9795a', b: '#c9795a', d: 0 }, { a: '#efe9dc', b: '#4d6b8a', d: 1 }]
  },
  seda: {
    nombre: 'Seda', etiqueta: '100 % seda (satén)', peso: .075, hilo: 1, encoge: .35, sesgo: .035, dobla: .004, cede: 1.03, roce: .16, aguanta: 1.3, memoria: .95,
    trama: 'raso', baldosa: .02, relieve: .14, brillo: 1, rugoso: .3, pelusa: 0, pasa: .16, pliegues: 0, fina: .25, costura: 0, tono: [3600, .8],
    tintes: [{ a: '#0f6b66', b: '#0f6b66', d: 0 }, { a: '#d8b98a', b: '#d8b98a', d: 0 }, { a: '#a8173c', b: '#a8173c', d: 0 }, { a: '#5b4a9c', b: '#5b4a9c', d: 0 }]
  },
  terciopelo: {
    nombre: 'Terciopelo', etiqueta: '82 % algodón, 18 % seda', peso: .36, hilo: 1, encoge: .6, sesgo: .14, dobla: .05, cede: 1.02, roce: .7, aguanta: 1.34, memoria: .97,
    trama: 'pelo', baldosa: .05, relieve: .5, brillo: .02, rugoso: .8, pelusa: 1, pasa: 0, pliegues: 0, fina: .3, costura: 0, tono: [700, .7],
    tintes: [{ a: '#8e1024', b: '#8e1024', d: 0 }, { a: '#16406b', b: '#16406b', d: 0 }, { a: '#1f5a3a', b: '#1f5a3a', d: 0 }, { a: '#5a2c6b', b: '#5a2c6b', d: 0 }]
  },
  vaquero: {
    nombre: 'Vaquero', etiqueta: '100 % algodón, sarga 14 oz', peso: .45, hilo: 1, encoge: .8, sesgo: .4, dobla: .22, cede: 1.01, roce: .65, aguanta: 1.36, memoria: .996,
    trama: 'sarga', baldosa: .024, relieve: .8, brillo: .03, rugoso: .75, pelusa: .08, pasa: .02, pliegues: 0, fina: .9, costura: 1, tono: [800, 1.4],
    tintes: [{ a: '#2b4a78', b: '#d5dbe2', d: 0 }, { a: '#1a2438', b: '#8d97a8', d: 0 }, { a: '#7fa0c4', b: '#eef2f5', d: 0 }, { a: '#2a2a2c', b: '#8a8a8a', d: 0 }]
  },
  punto: {
    nombre: 'Punto', etiqueta: '100 % lana merina', peso: .3, hilo: .3, encoge: .25, sesgo: .02, dobla: .02, cede: 1.14, roce: .8, aguanta: 1.75, memoria: .96,
    trama: 'punto', baldosa: .052, relieve: 1.5, brillo: .02, rugoso: .85, pelusa: .4, pasa: .12, pliegues: 0, fina: 0, costura: 0, tono: [500, .5],
    tintes: [{ a: '#d9962b', b: '#d9962b', d: 0 }, { a: '#efe6d6', b: '#b3372f', d: 1 }, { a: '#a23b33', b: '#22405c', d: 4 }, { a: '#5d7b6a', b: '#5d7b6a', d: 0 }]
  },
  gasa: {
    nombre: 'Gasa', etiqueta: '100 % gasa de seda', peso: .04, hilo: 1, encoge: .3, sesgo: .02, dobla: .0008, cede: 1.03, roce: .25, aguanta: 1.2, memoria: .95,
    trama: 'tafetan', baldosa: .02, relieve: .25, brillo: .1, rugoso: .5, pelusa: .1, pasa: .9, pliegues: 0, fina: .4, costura: 0, tono: [4200, .5], alfa: .4,
    tintes: [{ a: '#e8637a', b: '#e8637a', d: 0 }, { a: '#f4efe6', b: '#f4efe6', d: 0 }, { a: '#4d8fd1', b: '#4d8fd1', d: 0 }, { a: '#f0a63a', b: '#f0a63a', d: 0 }]
  }
};
export const lineal = h => [1, 3, 5].map(i => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
