/* Conoce tu paleta: cartas de mezclas al modo del ejercicio de Richard Schmid, con los pigmentos de esta página. */
{
const{NEUTRO,alVer,$,nombre,medio,aTono}=Taller,{lienzo,mano,pincel}=Estudio,{PIG,mezcla,css,lab,lim,mez}=Pintura,F=5;
const hx=r=>{const q=Array.from(r,R=>(1-R)**2/(2*R));return Float32Array.from([...q.map(k=>k*.6),.6])};
const T=[['Carmín',PIG.laca],['Bermellón',PIG.bermellon],['Cadmio oscuro',PIG.naranja],['Cadmio claro',PIG.amarillo],['Cenizas verdes',hx([.28,.42,.60,.62,.42,.25,.20,.22])],['Verde esmeralda',PIG.viridiana],['Cobalto',PIG.cobalto],['Violeta',hx([.30,.32,.15,.07,.08,.15,.32,.50])],['Negro',PIG.negro]];
const une=(a,b,t)=>a.map((v,i)=>mez(v,b[i],t)),d=(p,q)=>Math.hypot(p.L-q.L,p.a-q.a,p.b-q.b);
const busca=(f,ok)=>{let a=0,b=1;for(let i=0;i<16;i++){const m=(a+b)/2;ok(f(m))?a=m:b=m}return f((a+b)/2)};
/* un poco: hasta alejarse del que manda un tercio del camino. Luego, blanco hasta el tono de cada fila */
const carta=m=>{const A=T[m][1],la=lab(A);return T.map(([,B],j)=>{let q=A;if(j!==m){const D=d(la,lab(B));q=busca(t=>une(A,B,t),x=>d(lab(x),la)<D*.33)}const L0=lab(q).L;return Array.from({length:F},(_,i)=>i?busca(t=>une(q,PIG.blanco,t),x=>lab(x).L<mez(L0,93,i/(F-1))):q)})};
alVer($('#paleta'),()=>{const g=$('#y-carta'),v=$('#y-voz');let m=2,K,gris=false,cargada=null;const hechas=new Set;
  const S=lienzo($('#paleta canvas'),800,384,{fondo:mezcla({blanco:9,negro:.06,sombra:.06}),trama:.55,brillo:.4});
  const que=(j,i)=>j===m?`${T[m][0]} solo`:`${T[m][0]} con un poco de ${T[j][0].toLowerCase()}`;
  const ve=()=>{[...g.querySelectorAll('button')].forEach(b=>{const k=b.dataset.k,[j,i]=k.split('-').map(Number),h=hechas.has(k),c=lab(K[j][i]).C;b.style.background=h?css(K[j][i]):'none';b.classList.toggle('no',gris&&h&&!(c<15&&c>2&&j!==8&&j!==m));b.classList.toggle('sel',k===cargada);b.setAttribute('aria-label',`${que(j,i)}, paso ${i+1}${h?': '+nombre(lab(K[j][i])):''}`)})};
  const nueva=()=>{K=carta(m);hechas.clear();cargada=null;gris=false;$('#y-gris').setAttribute('aria-pressed',false);
    g.innerHTML=T.map(t=>`<span class="cab" style="background:${css(t[1])}"></span>`).join('')+Array.from({length:F},(_,i)=>T.map((_,j)=>`<button data-k="${j}-${i}"></button>`).join('')).join('');ve()};
  const coge=k=>{cargada=k;hechas.add(k);const[j,i]=k.split('-').map(Number);ve();const l=lab(K[j][i]);v.textContent=`${que(j,i)}${i?`, y blanco (paso ${i+1})`:''}: ${nombre(l)}, tono ${medio(aTono(l.L))}. El pincel está cargado.`};
  $('#y-manda').innerHTML=T.map((t,i)=>`<button data-n="${i}" aria-pressed="${i===m}"><i style="background:${css(t[1])}"></i>${t[0]}</button>`).join('');
  $('#y-manda').onclick=e=>{const b=e.target.closest('button');if(!b)return;m=+b.dataset.n;for(const x of $('#y-manda').children)x.setAttribute('aria-pressed',x===b);nueva();v.textContent=`Ahora manda el ${T[m][0].toLowerCase()}. Toca casillas o llena la carta.`};
  g.onclick=e=>{const b=e.target.closest('button');if(b)coge(b.dataset.k)};
  $('#y-todo').onclick=()=>{T.forEach((_,j)=>{for(let i=0;i<F;i++)hechas.add(j+'-'+i)});ve();v.textContent='Fíjate en la última fila: casi blanca, y al mismo tono en todas las columnas.'};
  $('#y-gris').onclick=e=>{gris=!gris;e.currentTarget.setAttribute('aria-pressed',gris);if(gris){T.forEach((_,j)=>{for(let i=0;i<F;i++)hechas.add(j+'-'+i)});const n=T.map((t,j)=>[t[0],j]).filter(([,j])=>j!==8&&j!==m&&K[j].slice(0,3).some(q=>lab(q).C<15)).map(x=>x[0].toLowerCase());v.textContent=m===8?'Aquí todo tira al gris porque manda el negro. Compáralo con los grises que salen de dos colores.':n.length?`Un poco de ${n.join(' o de ')} ya lo lleva hacia el gris, sin nada de negro.`:'Con solo un poco, ningún tubo lo apaga del todo. Quedan pardos y tonos rotos. Para llegar al gris hay que echar más.'}ve()};
  mano(S,{antes:()=>{if(!cargada)coge(m+'-0');const[j,i]=cargada.split('-').map(Number);pincel.moja(K[j][i],1.15)}});$('#y-limpia').onclick=()=>S.limpia();nueva()});
}
