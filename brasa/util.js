// Utilidades pequeñas: interpolación, muelles, ruido y filtro One Euro.
export const TAU = Math.PI*2;
export const clamp = (x,a=0,b=1) => x<a?a:x>b?b:x;
export const mix = (a,b,t) => a+(b-a)*t;
export const smooth = (a,b,x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };
export const damp = (a,b,k,dt) => b+(a-b)*Math.exp(-k*dt);
export const rand = (a=1,b) => b===undefined ? Math.random()*a : a+Math.random()*(b-a);
export const pick = l => l[Math.random()*l.length|0];
export const wrap = a => { a = (a+Math.PI)%TAU; return (a<0?a+TAU:a)-Math.PI; };

// Ruido suave de una dimensión: para balanceos que nunca se repiten.
const H = new Float32Array(512).map(()=>Math.random()*2-1);
export const noise = (t,s=0) => { t += s*37.7; const i = Math.floor(t), f = t-i, u = f*f*(3-2*f); return mix(H[i&511],H[(i+1)&511],u); };

// Muelle amortiguado (z=1 crítico, <1 rebota)
export class Spring {
  constructor(x=0,f=3,z=1){ this.x=x; this.v=0; this.f=f; this.z=z; }
  to(target,dt,f=this.f,z=this.z){
    const w = TAU*f; let n = Math.max(1,Math.ceil(dt*w/.5)); dt = Math.min(dt,.1)/n;
    while(n--){ this.v += (w*w*(target-this.x)-2*z*w*this.v)*dt; this.x += this.v*dt; }
    return this.x;
  }
}

// One Euro: quieto cuando la señal está quieta, rápido cuando se mueve.
export class OneEuro {
  constructor(n,min=1,beta=.02,dc=1){ this.n=n; this.min=min; this.beta=beta; this.dc=dc; this.x=null; this.d=new Float64Array(n); }
  reset(){ this.x=null; this.d.fill(0); }
  // group: cuántos componentes comparten velocidad (2 para puntos de la imagen)
  run(v,dt,group=1){
    if(!this.x){ this.x = Float64Array.from(v); return this.x; }
    const ad = 1/(1+1/(TAU*this.dc*dt));
    for(let i=0;i<this.n;i+=group){
      let s = 0;
      for(let k=0;k<group;k++){ const dv=(v[i+k]-this.x[i+k])/dt; this.d[i+k]+=(dv-this.d[i+k])*ad; s+=this.d[i+k]**2; }
      const a = 1/(1+1/(TAU*(this.min+this.beta*Math.sqrt(s))*dt));
      for(let k=0;k<group;k++) this.x[i+k]+=(v[i+k]-this.x[i+k])*a;
    }
    return this.x;
  }
}
