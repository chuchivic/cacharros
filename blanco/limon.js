/* El limón de muestra: una lista de pinceladas que pinta el mismo pincel que usas tú. Lienzo de 1000 × 800. */
{
const{mezcla,azar,lim,mez}=Pintura,PI=Math.PI;
const Q=o=>mezcla(o);
const PARED=[{sombra:5,negro:2.4,ultramar:.7},{sombra:6,negro:1,ocre:.6},{sombra:6,ocre:1.6,blanco:.35,negro:.5},{sombra:5,ocre:2.2,blanco:.9,negro:.3,ultramar:.15}].map(Q);
const PANO=[{blanco:3.2,sombra:1.7,ultramar:.75,bermellon:.12},{blanco:7,sombra:.75,ultramar:.32,ocre:.2},{blanco:10,sombra:.28,ultramar:.10,ocre:.35},{blanco:12,ocre:.42,amarillo:.05},{blanco:14,ocre:.12}].map(Q);
const LIMON=[{sombra:3.4,ocre:2.6,ultramar:.32,amarillo:1.4},{ocre:4.2,sombra:1.1,amarillo:3,ultramar:.08},{amarillo:5,ocre:3,sombra:.12},{amarillo:8,ocre:.7,blanco:.5},{amarillo:8,blanco:4.5},{blanco:9,amarillo:1.3}].map(Q);
const tono=(P,t)=>{t=lim(t,0,P.length-1);const i=Math.min(P.length-2,t|0),f=t-i;return P[i].map((v,b)=>Math.exp(mez(Math.log(v),Math.log(P[i+1][b]),f)))};
const REFLEJO=Q({ocre:4,blanco:2,amarillo:1.6,bermellon:.1,sombra:.3}),BRILLO=Q({blanco:12,amarillo:.12}),HONDO=Q({sombra:5,ultramar:1.3,negro:.6,bermellon:.3}),VERDE=Q({amarillo:4,ultramar:.5,ocre:1.5,sombra:.6});

const C=[505,455],G=-.2,A=205;                        /* centro, giro y medio largo */
const radio=u=>{const c=Math.abs(u)<1?.735*Math.pow(1-u*u,.56):0,p=u>.8&&u<1.17?.17*Math.sqrt(1-((u-.95)/.22)**2||0):0,t=u<-.86&&u>-1.07?.12*Math.sqrt(1-((u+.96)/.11)**2||0):0;return Math.max(c,p||0,t||0)};
const mundo=(u,v)=>[C[0]+A*(u*Math.cos(G)-v*Math.sin(G)),C[1]+A*(u*Math.sin(G)+v*Math.cos(G))];
const L=[-.56,-.62,.55];
const luz=(u,s)=>{const r=radio(u),d=(radio(u+.03)-radio(u-.03))/.06,z=Math.sqrt(Math.max(0,1-s*s));let nx=-d*.8,ny=s,nz=z;const m=Math.hypot(nx,ny,nz);nx/=m;ny/=m;nz/=m;
  const X=nx*Math.cos(G)-ny*Math.sin(G),Y=nx*Math.sin(G)+ny*Math.cos(G);return X*L[0]+Y*L[1]+nz*L[2]};

function limon(sem=3){
  const r=azar(sem),S=[],J=a=>(r()-.5)*2*a;
  const trazo=(q,R,l,p)=>S.push({q,R,l,p});
  /* pared: penumbra, más clara hacia la derecha para que el limón se recorte */
  for(let i=0;i<120;i++){const x=(i*.618%1)*1100-50,y=(i*.755%1)*470-5,a=-.7+J(.55),l=80+r()*110,d=Math.hypot((x-760)/420,(y-330)/330);
    trazo(tono(PARED,lim(2.9-d*2+J(.4),0,3)),40+r()*18,.6+r()*.15,[0,.35,.7,1].map((k,j)=>[x+Math.cos(a)*l*(k-.5),y+Math.sin(a)*l*(k-.5)+Math.sin(k*3)*12,.8-.05*j]))}
  /* paño: una luz continua con tres pliegues suaves */
  const borde=x=>470+10*Math.sin(x*.006+1);
  const pano=(x,y)=>{const q=(y-470)/330,g=(c,w,s)=>{const t=(x-c-(y-640)*s)/w;return Math.exp(-t*t)},e=(c,w,s)=>{const t=(x-c-(y-640)*s)/w;return t*Math.exp(-t*t)};
    return 3.15-(x-300)*.0011+.25*q+1.5*e(215,70,-1.1)+1.3*e(800,80,.9)+1.0*e(930,50,1.1)-.8*g(60,60,-.7)};
  for(let i=0;i<34;i++){const x=(i*.618%1)*1060-30,y=borde(x)+40+(i/34)*320,l=230;trazo(tono(PANO,lim(pano(x,y)-.25,.7,3)),44,.8,[0,.33,.66,1].map(k=>[x+l*(k-.5),y+J(5),.9]))}
  for(let i=0;i<120;i++){const x=(i*.618%1)*1100-50,y=borde(x)+22+(i*.755%1)*350,pl=x<470?-.95:.8,a=(i%4?pl*(.75+.25*Math.sin(x*.01)):.1)+J(.3),l=80+r()*110;
    trazo(tono(PANO,lim(pano(x,y)+J(.2),.7,4)),19+r()*12,.75+r()*.25,[0,.3,.65,1].map(k=>[x+Math.cos(a)*l*(k-.5),Math.max(borde(x)+12,y+Math.sin(a)*l*(k-.5)),.6+.2*Math.sin(k*3)]))}
  for(let i=0;i<9;i++){const x=i*125-20;trazo(tono(PANO,3.2-x*.0012+J(.3)),11,.8,[0,.5,1].map(k=>[x+k*140,borde(x+k*140)+9+J(2),.6]))}
  /* sombra que cae */
  for(let i=0;i<26;i++){const f=i/25,y=545+f*76,w=185*Math.sqrt(Math.max(.05,1-((f-.5)/.56)**2)),x=622+f*8;
    trazo(tono(PANO,.05+Math.max(0,f-.62)*1.7+J(.12)),16,.75,[0,.33,.66,1].map(k=>[x-w+2*w*k+J(7),y+J(3)-k*22,.7]))}
  for(let i=0;i<6;i++)trazo(HONDO,8,.6,[0,.33,.66,1].map(k=>[448+k*195,592-k*k*42+i*3-6+Math.sin(k*PI)*8,.35+.35*Math.sin(k*PI)]));
  S.push({reserva:1});
  /* limón: primero las masas, luego la forma */
  const val=k=>.15+Math.max(0,k)*4.5;
  const capa=(n,R,cg,j0,a0)=>{const P=[];for(let i=0;i<n;i++){const s=lim(((i+.5)/n*2-1)*a0+J(.05),-a0,a0),u0=-.95+r()*1.0,u1=Math.min(u0+.4+r()*.6,.97);P.push([s,u0,u1])}
    P.sort((a,b)=>luz(0,a[0])-luz(0,b[0]));
    for(const[s,u0,u1]of P){const um=(u0+u1)/2;let q=tono(LIMON,val(luz(um,s))+J(j0));if(s>.8&&um>-.6&&um<.6&&r()<.55)q=REFLEJO;
      trazo(q,R*(.85+r()*.3),cg,[0,.25,.5,.75,1].map(t=>{const u=mez(u0,u1,t),ra=radio(u),v=s*Math.max(0,ra-R/A*.8);return[...mundo(u,v),.5+.3*Math.sin(t*PI)]}))}};
  capa(46,21,.8,.12,1);capa(58,13,.95,.28,.97);
  /* a través de la forma, con toques cortos */
  for(let i=0;i<17;i++){const u=-.75+r()*1.45,s0=-.92+r()*1.45,s1=s0+.2+r()*.22,k=luz(u,(s0+s1)/2);
    trazo(tono(LIMON,val(k)+.12+J(.2)),9+r()*4,1,[0,.33,.66,1].map(t=>{const s=mez(s0,s1,t);return[...mundo(u+.05*Math.sin(t*PI),s*Math.max(0,radio(u)-.06)),.45+.3*Math.sin(t*PI)]}))}
  /* pezón y rabillo */
  trazo(LIMON[2],13,.9,[mundo(.72,.07).concat(.8),mundo(.9,.05).concat(.65),mundo(1.09,.02).concat(.35)]);
  trazo(LIMON[1],8,.8,[mundo(.74,.19).concat(.5),mundo(.92,.13).concat(.5),mundo(1.09,.07).concat(.3)]);
  trazo(LIMON[3],10,1,[mundo(.7,-.12).concat(.6),mundo(.88,-.05).concat(.55),mundo(1.07,-.035).concat(.35)]);
  trazo(VERDE,8,.8,[mundo(-.88,.05).concat(.5),mundo(-1.03,.02).concat(.5)]);trazo(HONDO,4,.5,[mundo(-1.0,.06).concat(.4),mundo(-1.05,.02).concat(.4)]);
  /* luces cargadas */
  for(const[u,s,l,R]of[[-.42,-.52,.26,12],[-.2,-.62,.22,10],[-.5,-.3,.14,9]])trazo(LIMON[5],R,1.15,[0,.5,1].map(t=>mundo(u+l*t,s*radio(u+l*t)).concat(.5)));
  trazo(BRILLO,9,1.3,[mundo(-.36,-.37).concat(.6),mundo(-.27,-.385).concat(.65),mundo(-.2,-.385).concat(.3)]);
  trazo(BRILLO,5,1.3,[mundo(-.06,-.4).concat(.5),mundo(-.02,-.4).concat(.4)]);
  trazo(PANO[4],11,1.2,[[250,628,.4],[330,640,.7],[410,652,.4]]);
  return S}
const contorno=()=>{const a=[],b=[];for(let u=-1.069;u<=1.169;u+=.012){a.push(mundo(u,-radio(u)));b.push(mundo(u,radio(u)))}return a.concat(b.reverse())};
const dentro=(x,y)=>{const X=(x-C[0])/A,Y=(y-C[1])/A,u=X*Math.cos(G)+Y*Math.sin(G),v=-X*Math.sin(G)+Y*Math.cos(G);return u<1.02&&Math.abs(v)<radio(u)*.95};
/* hacia dónde mira la piel en un punto; null si es fuera */
const normal=(x,y)=>{if(!dentro(x,y))return null;const X=(x-C[0])/A,Y=(y-C[1])/A,u=X*Math.cos(G)+Y*Math.sin(G),v=-X*Math.sin(G)+Y*Math.cos(G),s=lim(v/radio(u),-1,1),d=(radio(u+.03)-radio(u-.03))/.06;const a=-d*.8,z=Math.sqrt(1-s*s),m=Math.hypot(a,s,z);return[(a*Math.cos(G)-s*Math.sin(G))/m,(a*Math.sin(G)+s*Math.cos(G))/m,z/m]};
window.Limon={limon,contorno,dentro,normal,mundo,radio,reserva:S=>S.reserva(dentro,C[0]-A*1.3,C[1]-A,C[0]+A*1.3,C[1]+A)};
}
