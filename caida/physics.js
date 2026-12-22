// Física de «Caída» en unidades G = c = M = 1. Horizonte: r = 2. Órbita estable más interna: r = 6.
const Phys = (() => {
  const BC = Math.sqrt(27);                 // parámetro de impacto crítico: radio teórico de la sombra
  const SUN_S = 4.925491e-6;                // GM☉/c³ en segundos
  const SUN_KM = 1.476625;                  // GM☉/c² en km

  // --- Caída libre desde el reposo en el infinito -------------------------------------------
  const K = Math.SQRT2/3;
  const tauLeft = r => K*Math.pow(r, 1.5);                    // tiempo propio hasta la singularidad
  const rOfTau = t => Math.pow(Math.max(t,0)/K, 2/3);
  // Tiempo de Schwarzschild (Tierra) menos tiempo propio, forma cerrada. Diverge en r = 2.
  // e = r-2 se pasa aparte para no perder precisión junto al horizonte.
  const L = (r, e) => { const x = Math.sqrt(r/2), xm = (e/2)/(x+1); return 4*(x + .5*Math.log(xm/(x+1))); };
  const lag = (r0, r, e = r-2) => L(r0, r0-2) - L(r, e);

  // Semiángulo de la sombra visto por quien cae:  r·sin a = b·(1 - β cos a)
  function shadowFall(r){
    const b = Math.sqrt(2/r); let lo = 0, hi = Math.PI;
    if(b > 1) lo = Math.acos(1/b);          // más adentro, E<=0
    // rama física: por encima del ángulo mínimo donde b(a) crece hacia fuera del cono de captura
    const f = a => r*Math.sin(a)/(1-b*Math.cos(a));
    if(b <= 1){                             // b(a) sube hasta cos a = β y luego baja
      const top = Math.acos(b);
      if(r > 3){ hi = top; for(let i=0;i<60;i++){ const m=(lo+hi)/2; f(m)<BC ? lo=m : hi=m; } }
      else { lo = top; for(let i=0;i<60;i++){ const m=(lo+hi)/2; f(m)>BC ? lo=m : hi=m; } }
    } else for(let i=0;i<60;i++){ const m=(lo+hi)/2; f(m)>BC ? lo=m : hi=m; }
    return (lo+hi)/2;
  }
  const shadowStatic = r => { const a = Math.asin(Math.min(1, BC*Math.sqrt(1-2/r)/r)); return r<3 ? Math.PI-a : a; };

  // --- Tabla de lente: para un observador quieto en r0, ¿en qué ángulo se ve un punto (φ, r)? ---
  const NF = 160, NS = 96, NA = 420;
  const lutU = new Float32Array(NA*NF), lutA = new Float32Array(NA), lutOut = new Float32Array(NF*NS);
  function buildLut(r0){
    const ac = shadowStatic(r0), sf = Math.sqrt(1-2/r0), half = NA/2;
    for(let i=0;i<NA;i++){                  // muestras apretadas junto al ángulo crítico
      const k = i<half ? 1-i/half : (i-half+1)/half, e = (Math.exp(12*(k-1))-Math.exp(-12)) + 1e-6*k;
      const a = i<half ? ac*(1-Math.min(e,.99999)) : ac+(Math.PI-ac)*Math.min(e,.99999);
      lutA[i] = a;
      let u = 1/r0, w = u*sf*Math.cos(a)/Math.sin(a), st = 0; lutU[i*NF] = u;
      const sub = 2, h = 2*Math.PI/(NF-1)/sub;
      for(let j=1;j<NF;j++){
        for(let s=0;s<sub && !st;s++){
          const F = x => x*(3*x-1);
          const a1=F(u),u2=u+.5*h*w,w2=w+.5*h*a1,a2=F(u2),u3=u+.5*h*w2,w3=w+.5*h*a2,a3=F(u3),u4=u+h*w3,w4=w+h*a3,a4=F(u4);
          u += h/6*(w+2*w2+2*w3+w4); w += h/6*(a1+2*a2+2*a3+a4);
          if(u>.6 || u!==u) st = 1; else if(u<=0) st = 2;
        }
        lutU[i*NF+j] = st===1 ? 9 : st===2 ? 0 : u;
      }
    }
    for(let j=0;j<NF;j++) for(let s=0;s<NS;s++){
      const u = Math.max((s/(NS-1)*.7072)**2, 1e-5);
      if(j===0){ lutOut[s*NF] = u>1/r0 ? 0 : Math.PI; continue; }
      let lo = 0, hi = NA-1;                // u decrece al abrir el ángulo
      if(lutU[j] <= u){ lutOut[s*NF+j] = lutA[0]*.5; continue; }
      while(hi-lo>1){ const m=(lo+hi)>>1; lutU[m*NF+j]>u ? lo=m : hi=m; }
      const ua = lutU[lo*NF+j], ub = lutU[hi*NF+j];
      lutOut[s*NF+j] = ua>=9 ? lutA[hi] : lutA[lo]+(lutA[hi]-lutA[lo])*(ua-u)/Math.max(ua-ub,1e-9);
    }
    return lutOut;
  }

  // --- Estrellas: nubes de partículas sobre geodésicas exactas ------------------------------
  // d²x/dτ² = -(1/r³ + 3h²/r⁵)·x ,  avanzando todas al mismo tiempo lejano t:  dτ = dt·(1-2/r)/E
  const PER = 3600, SLOTS = 5, N = PER*SLOTS;
  const pos = new Float32Array(N*4), vel = new Float32Array(N*3), off = new Float32Array(N*3), hh = new Float32Array(N), en = new Float32Array(N);
  const stars = Array.from({length:SLOTS}, () => ({on:false}));
  const energy = (r, vr, h2) => Math.sqrt(Math.max(vr*vr+(1-2/r)*(1+h2/(r*r)), 1e-6));
  function consts(x,y,z,vx,vy,vz){
    const r = Math.hypot(x,y,z), a=y*vz-z*vy, b=z*vx-x*vz, c=x*vy-y*vx, h2=a*a+b*b+c*c;
    return [h2, energy(r,(x*vx+y*vy+z*vz)/r,h2)];
  }
  // Radio de marea de una estrella como el Sol, en unidades del agujero.
  const tidal = mass => 696000/SUN_KM*Math.pow(mass,-2/3);
  let next = 0;
  function launch(kind, camAz, mass){
    const slot = next; next = (next+1)%SLOTS;
    const s = stars[slot], sg = Math.random()<.5?-1:1;
    const r0 = kind==='orbita' ? 12 : 30, az = camAz + sg*(kind==='orbita' ? .6 : 1.25+.35*Math.random());
    const inc = kind==='orbita' ? .32 : (.25+.3*Math.random())*(Math.random()<.5?-1:1);
    const L2 = kind==='roza' ? 2*49/5 : kind==='cae' ? 5 : r0*r0/(r0-3);
    const vr = kind==='orbita' ? 0 : -Math.sqrt(Math.max(1-(1-2/r0)*(1+L2/r0/r0),0)), vt = Math.sqrt(L2)/r0;
    const er = [Math.cos(az),Math.sin(az),0], et = [-Math.sin(az)*Math.cos(inc)*sg, Math.cos(az)*Math.cos(inc)*sg, Math.sin(inc)];
    if(kind==='orbita'){ et[0]=-Math.sin(az)*Math.cos(inc); et[1]=Math.cos(az)*Math.cos(inc); }
    Object.assign(s, {on:true, whole:true, age:0, kind, p:er.map(v=>v*r0), v:er.map((v,i)=>v*vr+et[i]*vt),
      R:Math.max(.95*Math.pow(4.3e6/mass,.2),.4), rt:tidal(mass), fell:false});
    [s.h2, s.E] = consts(...s.p, ...s.v);
    for(let i=slot*PER;i<(slot+1)*PER;i++){
      const q = Math.pow(Math.random(),.42)*s.R, c = 2*Math.random()-1, f = 6.2832*Math.random(), t = Math.sqrt(1-c*c);
      off[i*3]=q*t*Math.cos(f); off[i*3+1]=q*t*Math.sin(f); off[i*3+2]=q*c; pos[i*4+3]=0;
    }
    return s;
  }
  function clear(){ stars.forEach(s=>s.on=false); pos.fill(0); }
  function kick(x,y,z,h2){ const r2=x*x+y*y+z*z, r=Math.sqrt(r2); return -(1+3*h2/r2)/(r2*r); }
  function step(dt){
    const events = [];
    for(let si=0;si<SLOTS;si++){
      const s = stars[si]; if(!s.on) continue;
      s.age += dt; const a = si*PER, b = a+PER;
      const fade = Math.min(1, s.age/8)*Math.max(0, Math.min(1, (900-s.age)/200));
      if(fade<=0 && s.age>10){ s.on=false; for(let i=a;i<b;i++) pos[i*4+3]=0; continue; }
      const n = Math.max(1, Math.ceil(dt/.14)), h = dt/n;
      if(s.whole){
        const p=s.p, v=s.v; let r=Math.hypot(...p);
        for(let k=0;k<n && r>2.015;k++){
          const d=h*(1-2/r)/s.E; let q=kick(p[0],p[1],p[2],s.h2)*d*.5;
          for(let j=0;j<3;j++) v[j]+=q*p[j];
          for(let j=0;j<3;j++) p[j]+=d*v[j];
          q=kick(p[0],p[1],p[2],s.h2)*d*.5; for(let j=0;j<3;j++) v[j]+=q*p[j];
          r=Math.hypot(...p);
        }
        // La marea la estira hacia el agujero y la estrecha a los lados antes de romperla.
        const st = 1+.8*Math.min(1,Math.pow(s.rt/r,3)), sq = 1/Math.sqrt(st), ux=p[0]/r, uy=p[1]/r, uz=p[2]/r;
        const brk = r<s.rt && r>2.3;
        for(let i=a;i<b;i++){
          const o=i*3, ox=off[o], oy=off[o+1], oz=off[o+2], c=ox*ux+oy*uy+oz*uz, e=c*(st-sq);
          const x=p[0]+ox*sq+e*ux, y=p[1]+oy*sq+e*uy, z=p[2]+oz*sq+e*uz;
          pos[i*4]=x; pos[i*4+1]=y; pos[i*4+2]=z; pos[i*4+3]=fade;
          if(brk){ vel[o]=v[0]; vel[o+1]=v[1]; vel[o+2]=v[2]; [hh[i],en[i]]=consts(x,y,z,v[0],v[1],v[2]); }
        }
        if(brk){ s.whole=false; events.push('rota'); }
        else if(r<2.05){ if(!s.fell){ s.fell=true; events.push('entera'); } s.age=Math.max(s.age,850); }
        else if(r>70) s.age=Math.max(s.age,800);
      } else for(let i=a;i<b;i++){
        const m=i*4, o=i*3; if(pos[m+3]<=0) continue;
        let x=pos[m],y=pos[m+1],z=pos[m+2],r=Math.sqrt(x*x+y*y+z*z);
        for(let k=0;k<n;k++){
          if(r<2.03 || r>160) break;
          const d=h*(1-2/r)/en[i]; let q=kick(x,y,z,hh[i])*d*.5;
          vel[o]+=q*x; vel[o+1]+=q*y; vel[o+2]+=q*z;
          x+=d*vel[o]; y+=d*vel[o+1]; z+=d*vel[o+2];
          q=kick(x,y,z,hh[i])*d*.5; vel[o]+=q*x; vel[o+1]+=q*y; vel[o+2]+=q*z;
          r=Math.sqrt(x*x+y*y+z*z);
        }
        pos[m]=x; pos[m+1]=y; pos[m+2]=z; pos[m+3]=(r<2.03||r>160)?0:fade;
      }
    }
    return events;
  }
  return {BC,SUN_S,SUN_KM,tauLeft,rOfTau,lag,shadowFall,shadowStatic,buildLut,NF,NS,PER,N,pos,vel,hh,en,stars,launch,clear,step,tidal,consts};
})();
if(typeof module!=='undefined') module.exports = Phys;
