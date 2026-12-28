import re
btn='''<button id="vf" style="position:fixed;top:10px;right:10px;z-index:9;min-height:44px;padding:0 16px;background:#222;color:#eee;border:1px solid #777;border-radius:22px;font:14px sans-serif">1/3 Sin foto &#8635;</button>
<a href="index.html" style="position:fixed;top:10px;left:10px;z-index:9;color:#eee;font:28px/44px sans-serif;text-decoration:none;padding:0 12px">&larr;</a>
<script>(function(){var b=document.getElementById('vf');['touchstart','touchend'].forEach(function(t){[].forEach.call(document.querySelectorAll('#vf,body>a'),function(e){e.addEventListener(t,function(v){v.stopPropagation()})})});
var m=0,N3=['1/3 Sin foto','2/3 Solo letras, con color','3/3 Con foto (como antes)'];
function redraw(){ovs.forEach(function(o){o.remove()});ovs.length=0;dirty.length=0;buildStatic();fit()}
b.onclick=function(){m=(m+1)%3;var era=RICO;RICO=m===1;bgI=m===2?1:0;setBg();
if(RICO){lienzoTodo();LZ.style.display='';stage.style.filter=''}
else if(era){LZ.style.display='none';redraw();setBg()}
[art].concat(ovs).forEach(function(o){o.style.visibility=RICO?'hidden':''});b.innerHTML=N3[m]+' &#8635;'}})();</script>
</body>'''
for f,o in [('gioconda_anim','caricia.html'),('gioconda_dedo','dedo.html')]:
    s=open(f'/home/user/cacharros/gioconda-ascii/{f}.html',encoding='utf-8').read()
    s,n=re.subn(r'<script data-goatcounter[^>]*>\s*</script>\n?','',s); assert n==1
    assert s.count('</body>')==1
    for a,n in [('function paintBg(i){', open('rapido.js').read()+'var RICO = false;\nfunction paintBg(i){'),
                ('    paintBg(i);\n    var y','    paintBg(i);\n    if (RICO){ celda(i); continue; }\n    var y'),
                ('  bctx.putImageData(bimg, 0, 0);\n  for (var w2','  bctx.putImageData(bimg, 0, 0);\n  if (RICO) LZX.putImageData(LZI, 0, 0);\n  for (var w2'),
                ('  bctx.putImageData(bimg, 0, 0);\n  for (var w = 0','  bctx.putImageData(bimg, 0, 0);\n  if (RICO){ lienzoTodo(); return; }\n  for (var w = 0')]:
        assert s.count(a)==1,a; s=s.replace(a,n)
    open(o,'w',encoding='utf-8').write(s.replace('</body>',btn))
open('index.html','w').write('''<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Prueba Gioconda sin foto</title><meta name="claude:search" content="Prueba de dos animaciones de la Gioconda hecha con caracteres, con un botón para verlas con o sin el cuadro de fondo."><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#000;color:#eadfb8;font:18px sans-serif;padding:24px;text-align:center}a{display:block;margin:16px auto;max-width:320px;padding:18px;border:1px solid #6b5a2a;color:inherit;text-decoration:none}</style></head><body>
<p>Gioconda sin foto detrás (prueba)</p><a href="caricia.html">La caricia</a><a href="dedo.html">El dedo</a></body></html>''')
