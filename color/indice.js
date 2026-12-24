/* Índice: cinco partes arriba y todas las paradas en el desplegable. */
{
const P=[['El caso',['caso','encajes','vecinos','fantasma','ley']],['La gramática',['tono','ovillo','tres','tabla','cafe','escaparate','granada']],['El óleo',['juntos','mezclados','pizca','paleta','acordes','roto','veladuras','halo','sombra']],['Los cuadros',['sorolla','delacroix','vangogh','seurat']],['Tu turno',['mentir','igualar','transparencia','frontera','escalera','salvar','tapiz']]];
const T={caso:'La queja de los negros',tono:'El tono'},nav=document.getElementById('indice'),d=nav.querySelector('details'),as=[...nav.querySelectorAll(':scope>a')];
document.getElementById('paradas').innerHTML=P.map(([t,l])=>`<div><b>${t}</b>${l.map(i=>`<a href="#${i}">${T[i]||document.querySelector('#'+i+' h2').textContent}</a>`).join('')}</div>`).join('');
d.addEventListener('click',e=>{if(e.target.closest('a'))d.open=false});
addEventListener('pointerdown',e=>{if(d.open&&!d.contains(e.target))d.open=false});addEventListener('keydown',e=>{if(e.key==='Escape'&&d.open){d.open=false;d.querySelector('summary').focus()}});
let q=false;const mira=()=>{q=false;let k=-1;P.forEach(([,l],i)=>{if(document.getElementById(l[0]).getBoundingClientRect().top<innerHeight*.4)k=i});as.forEach((a,i)=>i===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
addEventListener('scroll',()=>{if(!q){q=true;requestAnimationFrame(mira)}},{passive:true});mira();
}
