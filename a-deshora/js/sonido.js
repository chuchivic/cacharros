/* El sonido, sintetizado y apagado al entrar: el reloj, el pincel, y grillos o pájaros según qué parte de la cocina esté a qué hora. */
'use strict';
const Sonido=(()=>{const b=$('#sonido');let c=null,sale,ruido,gp,gg,gd,noche=0,alba=0,dia=0,lado=0,tr=0,tp=0,tg=0;
  const golpe=(f,q,v,d)=>{const s=c.createBufferSource(),i=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;s.buffer=ruido;i.type='bandpass';i.frequency.value=f;i.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(i).connect(g).connect(sale);s.start(t,Math.random()*1.6,d+.02)};
  const nota=(f,v,d,en=0,f2=f)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+en;o.frequency.setValueAtTime(f,t);if(f2!==f)o.frequency.exponentialRampToValueAtTime(f2,t+d*.7);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.02,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(sale);o.start(t);o.stop(t+d+.05)};
  const tic=(v=.05)=>{if(!c)return;lado^=1;golpe(lado?2500:1850,9,v*6,.035)};
  const reloj=()=>{clearTimeout(tr);if(!c)return;tic(.03);tr=setTimeout(reloj,1000)};
  const pajaro=()=>{clearTimeout(tp);if(!c)return;if(alba>.05){const f=2600+Math.random()*1600,n=2+Math.random()*4|0;for(let i=0;i<n;i++)nota(f*(1+Math.random()*.12),.018*Math.sqrt(alba),.07+Math.random()*.06,i*.12,f*(1.15+Math.random()*.3))}tp=setTimeout(pajaro,700+Math.random()*2600)};
  const grillo=()=>{clearTimeout(tg);if(!c)return;if(noche>.05)for(let i=0;i<3;i++)nota(4350,.014*Math.sqrt(noche),.045,i*.062);tg=setTimeout(grillo,520+Math.random()*260)};
  const abre=()=>{c=new(window.AudioContext||webkitAudioContext);sale=c.createGain();sale.gain.value=.9;sale.connect(c.destination);const n=c.sampleRate;ruido=c.createBuffer(1,n*2,n);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const lazo=(t,f,q)=>{const s=c.createBufferSource(),i=c.createBiquadFilter(),g=c.createGain();s.buffer=ruido;s.loop=true;i.type=t;i.frequency.value=f;i.Q.value=q;g.gain.value=0;s.connect(i).connect(g).connect(sale);s.start();return g};
    gp=lazo('bandpass',1500,.7);gd=lazo('lowpass',190,.5);gd.gain.value=.05*dia;c.resume?.();reloj();pajaro();grillo()};
  b.onclick=()=>{if(c){c.close();c=null;for(const t of[tr,tp,tg])clearTimeout(t)}else try{abre()}catch{c=null}b.setAttribute('aria-pressed',!!c)};
  // El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
  for(const t of['pointerup','touchend','keydown'])addEventListener(t,()=>{if(b.getAttribute('aria-pressed')!=='true')return;if(c){if(!document.hidden)c.resume()}else try{abre()}catch{c=null;b.setAttribute('aria-pressed',false)}},true);
  document.addEventListener('visibilitychange',()=>{if(c)document.hidden?c.suspend():c.resume()});
  return{tic,roce(v){if(!c)return;const t=c.currentTime;gp.gain.cancelScheduledValues(t);gp.gain.setTargetAtTime(Math.min(.10,.012+v*.004),t,.03);gp.gain.setTargetAtTime(0,t+.08,.06)},
    ambiente(n,a,d){noche=n;alba=a;dia=d;if(c)gd.gain.setTargetAtTime(.05*d,c.currentTime,.4)},
    /* cuando está todo: cinco notas, como una cuchara en cinco tazas */
    halla(n){if(c){const f=523.25*Math.pow(2,[0,2,4,7,9,12][n-1]/12);nota(f,.06,1.1);nota(f*2.76,.012,.35)}},
    todo(){if(c)[523.25,659.25,783.99,987.77,1174.66].forEach((f,i)=>{nota(f,.06,1.9,i*.19);nota(f*2.76,.012,.5,i*.19)})}}})();
