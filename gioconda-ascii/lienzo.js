// Las letras se pintan en un lienzo: cada glifo se dibuja una vez como máscara y luego solo se copian píxeles.
// Lo usan gioconda_color.html, gioconda_anim.html y gioconda_dedo.html.
function Lienzo(stage, COLS, ROWS, CHARS, CH, RGB){
  var CW = 6, CHH = 10, W = COLS * CW, H = ROWS * CHH, MASC = {}, DENSOS = '@#MW8B&%';
  var lz = document.createElement('canvas'); lz.width = W; lz.height = H; lz.style.display = 'block';
  stage.appendChild(lz);
  var ctx = lz.getContext('2d'), img = ctx.createImageData(W, H), px = new Uint32Array(img.data.buffer);
  function mascara(c){
    if (MASC[c]) return MASC[c];
    var k = document.createElement('canvas'); k.width = CW; k.height = CHH;
    var x = k.getContext('2d', {willReadFrequently:true});
    x.font = 'bold 10px "Cascadia Mono",Consolas,"DejaVu Sans Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 0.5; x.fillText(c, CW / 2, CHH / 2 + .5); x.strokeText(c, CW / 2, CHH / 2 + .5);
    var d = x.getImageData(0, 0, CW, CHH).data, m = new Uint8Array(CW * CHH);
    for (var i = 0; i < m.length; i++) m[i] = d[i * 4 + 3];
    return MASC[c] = m;
  }
  // los glifos ralos se cambian por uno denso y el color se sube, o las sombras se quedan en negro
  function celda(i){
    var x = i % COLS, y = (i / COLS) | 0, c = CHARS[CH[i]];
    if (DENSOS.indexOf(c) < 0 && c !== '$') c = DENSOS[(x * 7 + y * 13) % 8];
    var r = RGB[i * 3], g = RGB[i * 3 + 1], b = RGB[i * 3 + 2], M = Math.max(r, g, b, 1),
        k = Math.min(255, 330 * Math.pow(M / 255, 0.88)) / M;
    r = Math.min(255, r * k); g = Math.min(255, g * k); b = Math.min(255, b * k);
    var m = mascara(c), p = y * CHH * W + x * CW, j = 0;
    for (var v = 0; v < CHH; v++, p += W - CW) for (var u = 0; u < CW; u++, p++){
      var a = m[j++] / 255;
      px[p] = 0xff000000 | (b * a << 16) | (g * a << 8) | (r * a);
    }
  }
  function pinta(){ ctx.putImageData(img, 0, 0); }
  return {
    celda: celda,
    pinta: pinta,
    todo: function(){ for (var i = 0; i < COLS * ROWS; i++) celda(i); pinta(); },
    // ver entero, o cubrir toda la pantalla
    ajusta: function(cubrir){
      var s = (cubrir ? Math.max : Math.min)(innerWidth / W, innerHeight / H) * 0.996;
      lz.style.width = W * s + 'px'; lz.style.height = H * s + 'px';
    }
  };
}
