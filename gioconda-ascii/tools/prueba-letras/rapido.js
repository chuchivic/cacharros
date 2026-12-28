// Letras pintadas en un lienzo: cada glifo se dibuja una vez como máscara y luego solo se copian píxeles
var LZ = null, LZX, LZI, LZP, MASC = {}, CW = 6, CHH = 10;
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
function celda(i){
  var x = i % COLS, y = (i / COLS) | 0, c = CHARS[CH[i]];
  if ("@#MW8B&%$".indexOf(c) < 0) c = "@#MW8B&%"[(x * 7 + y * 13) % 8];
  var r = RGB[i * 3], g = RGB[i * 3 + 1], b = RGB[i * 3 + 2], M = Math.max(r, g, b, 1),
      k = Math.min(255, 330 * Math.pow(M / 255, 0.88)) / M;
  r = Math.min(255, r * k); g = Math.min(255, g * k); b = Math.min(255, b * k);
  var m = mascara(c), W = COLS * CW, p = y * CHH * W + x * CW, j = 0;
  for (var v = 0; v < CHH; v++, p += W - CW) for (var u = 0; u < CW; u++, p++){
    var a = m[j++] / 255;
    LZP[p] = 0xff000000 | (b * a << 16) | (g * a << 8) | (r * a);
  }
}
function lienzoTodo(){
  if (!LZ){
    LZ = document.createElement('canvas'); LZ.width = COLS * CW; LZ.height = ROWS * CHH;
    LZ.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;z-index:3';
    stage.appendChild(LZ); LZX = LZ.getContext('2d');
    LZI = LZX.createImageData(LZ.width, LZ.height); LZP = new Uint32Array(LZI.data.buffer);
  }
  for (var i = 0; i < N; i++) celda(i);
  LZX.putImageData(LZI, 0, 0);
}
