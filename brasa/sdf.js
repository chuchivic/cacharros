// Escultor: une elipsoides y cápsulas con fusión suave y saca de ahí una malla
// orgánica («surface nets»), con pesos de hueso, máscaras de color y oclusión.
const { sqrt, min, max, abs, exp } = Math;

// Elipsoide: E(centro, radios, hueso, k de fusión, máscara, {resta, giro en x})
export const E = (c,r,bone,k=.12,mask=0,o={}) => ({t:0,c,r,bone,k,mask,...o});
// Cápsula cónica: C(a, b, radio a, radio b, hueso, k, máscara)
export const C = (a,b,ra,rb,bone,k=.12,mask=0,o={}) => ({t:1,a,b,ra,rb,bone,k,mask,...o});

function dist(p,x,y,z){
  if(p.t===0){
    let X=x-p.c[0], Y=y-p.c[1], Z=z-p.c[2];
    if(p.rx){ const c=Math.cos(p.rx), s=Math.sin(p.rx), t=Y*c+Z*s; Z=-Y*s+Z*c; Y=t; }
    if(p.rz){ const c=Math.cos(p.rz), s=Math.sin(p.rz), t=X*c+Y*s; Y=-X*s+Y*c; X=t; }
    const r=p.r, a=X/r[0], b=Y/r[1], c=Z/r[2], k0=sqrt(a*a+b*b+c*c), d=X/(r[0]*r[0]), e=Y/(r[1]*r[1]), f=Z/(r[2]*r[2]), k1=sqrt(d*d+e*e+f*f);
    return k1<1e-6 ? -min(r[0],r[1],r[2]) : k0*(k0-1)/k1;
  }
  const a=p.a, b=p.b, bx=b[0]-a[0], by=b[1]-a[1], bz=b[2]-a[2], px=x-a[0], py=y-a[1], pz=z-a[2];
  let h=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz); h=h<0?0:h>1?1:h;
  const u=px-bx*h, v=py-by*h, w=pz-bz*h;
  return sqrt(u*u+v*v+w*w)-(p.ra+(p.rb-p.ra)*h);
}
export function field(prims){
  const add=prims.filter(p=>!p.sub), sub=prims.filter(p=>p.sub);
  return (x,y,z)=>{
    let d=9;
    for(const p of add){ const e=dist(p,x,y,z), k=p.k, h=max(k-abs(d-e),0)/k; d=min(d,e)-h*h*k*.25; }
    for(const p of sub){ const e=-dist(p,x,y,z), k=p.k, h=max(k-abs(d-e),0)/k; d=max(d,e)+h*h*k*.25; }
    return d;
  };
}

export function sculpt(prims,lo,hi,cell,nMask=3,soft=.09){
  const f=field(prims), B=4;
  const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell/B)*B+1), [nx,ny,nz]=n, S=new Float32Array(nx*ny*nz).fill(1);
  const at=(i,j,k)=>i+nx*(j+ny*k), R=B*cell*.5*1.733*1.5+.05;
  // Solo se evalúan los bloques cercanos a la superficie
  for(let K=0;K<nz-1;K+=B)for(let J=0;J<ny-1;J+=B)for(let I=0;I<nx-1;I+=B){
    const d=f(lo[0]+(I+B/2)*cell,lo[1]+(J+B/2)*cell,lo[2]+(K+B/2)*cell), far=abs(d)>R;
    for(let k=K;k<=K+B;k++)for(let j=J;j<=J+B;j++)for(let i=I;i<=I+B;i++){
      const q=at(i,j,k);
      if(far){ if(S[q]===1) S[q]=d; } else S[q]=f(lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell);
    }
  }
  const id=new Int32Array(nx*ny*nz).fill(-1), P=[], idx=[];
  const g=[], e=cell*.5;
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    let m=0, c=0, x=0, y=0, z=0;
    for(let q=0;q<8;q++) if((g[q]=S[at(i+(q&1),j+(q>>1&1),k+(q>>2))])<0) m|=1<<q;
    if(m===0||m===255) continue;
    for(let a=0;a<8;a++)for(let s=1;s<8;s<<=1){ const b=a|s; if(b===a||((m>>a&1)===(m>>b&1))) continue;
      const t=g[a]/(g[a]-g[b]); x+=(a&1)+(s===1?t:0); y+=(a>>1&1)+(s===2?t:0); z+=(a>>2)+(s===4?t:0); c++; }
    id[at(i,j,k)]=P.length/3; P.push(lo[0]+(i+x/c)*cell,lo[1]+(j+y/c)*cell,lo[2]+(k+z/c)*cell);
  }
  const quad=(a,b,c,d,fl)=>{ if(a<0||b<0||c<0||d<0) return; fl?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c); };
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const s=S[at(i,j,k)]<0;
    if(s!==S[at(i+1,j,k)]<0) quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],s);
    if(s!==S[at(i,j+1,k)]<0) quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],s);
    if(s!==S[at(i,j,k+1)]<0) quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],s);
  }
  const N=P.length/3, nor=new Float32Array(N*3), bi=new Float32Array(N*4), bw=new Float32Array(N*4), col=new Float32Array(N*4);
  const bones=new Map();
  for(let v=0;v<N;v++){
    let x=P[v*3], y=P[v*3+1], z=P[v*3+2], a,b,c,l;
    for(let it=0;it<3;it++){ // proyecta sobre la superficie exacta
      const d=f(x,y,z); a=f(x+e,y,z)-f(x-e,y,z); b=f(x,y+e,z)-f(x,y-e,z); c=f(x,y,z+e)-f(x,y,z-e); l=sqrt(a*a+b*b+c*c)||1; a/=l;b/=l;c/=l;
      if(it<2){ const s=max(-cell*.6,min(cell*.6,d)); x-=a*s; y-=b*s; z-=c*s; }
    }
    P[v*3]=x;P[v*3+1]=y;P[v*3+2]=z; nor[v*3]=a;nor[v*3+1]=b;nor[v*3+2]=c;
    let ao=0; for(let s=1;s<=4;s++){ const h=s*.09; ao+=(h-f(x+a*h,y+b*h,z+c*h))*(1.5/s); } col[v*4+3]=max(.25,min(1,1-ao*1.6));
    bones.clear(); let w0=0; const mk=[0,0,0,0];
    for(const p of prims){ if(p.sub) continue; const d=dist(p,x,y,z), o=bones.get(p.bone); if(o===undefined||d<o) bones.set(p.bone,d); const w=exp(-max(0,d)/.03); w0+=w; mk[p.mask]+=w; }
    for(let m=1;m<=nMask;m++) col[v*4+m-1]=w0>0?mk[m]/w0:0;
    const L=[...bones].map(([q,d])=>[q,exp(-max(0,d)/soft)]).sort((p,q)=>q[1]-p[1]).slice(0,4), s=L.reduce((p,q)=>p+q[1],0)||1;
    L.forEach(([q,w],i)=>{ bi[v*4+i]=q; bw[v*4+i]=w/s; }); if(!L.length) bw[v*4]=1;
  }
  return {pos:new Float32Array(P),nor,bi,bw,col,idx:new Uint32Array(idx)};
}

// Une varias mallas con los mismos atributos en una sola
export function merge(list){
  const o={}, keys={pos:3,nor:3,bi:4,bw:4,col:4}, n=list.reduce((s,m)=>s+m.pos.length/3,0);
  for(const k in keys){ o[k]=new Float32Array(n*keys[k]); let q=0; for(const m of list){ o[k].set(m[k],q); q+=m[k].length; } }
  const L=[]; let base=0; for(const m of list){ for(const i of m.idx) L.push(i+base); base+=m.pos.length/3; } o.idx=new Uint32Array(L); return o;
}
// Malla rígida asociada a un hueso
export function rigid(pos,nor,idx,bone,col){
  const n=pos.length/3, bi=new Float32Array(n*4), bw=new Float32Array(n*4), c=new Float32Array(n*4);
  for(let i=0;i<n;i++){ bi[i*4]=bone; bw[i*4]=1; const q=typeof col==='function'?col(i):col; c.set(q,i*4); }
  return {pos:new Float32Array(pos),nor:new Float32Array(nor),bi,bw,col:c,idx};
}
