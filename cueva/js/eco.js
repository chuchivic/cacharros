'use strict';
/* ---------- sonido: fuego, gotas con eco y el roce del carbón, el soplo y los pasos. Todo sintetizado. Apagado al entrar ---------- */
const Eco=(()=>{const b=$('#sonido');let c=null,ruido,sala,gf,rg,sg,arde=false,tc=0,tg=0;
  const suena=(f,q,v,d)=>{const s=c.createBufferSource(),i=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;s.buffer=ruido;i.type='bandpass';i.frequency.value=f;i.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0006,t+d);s.connect(i).connect(g);g.connect(c.destination);g.connect(sala);s.start(t,Math.random()*1.8,d+.02)};
  const chasca=()=>{clearTimeout(tc);if(!c)return;if(arde)suena(500+Math.random()*2600,1.6,.08+Math.random()*.2,.01+Math.random()*.05);tc=setTimeout(chasca,40+Math.random()**2*600)};
  const gota=()=>{clearTimeout(tg);if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime,f=750+Math.random()*700;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.7,t+.05);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05,t+.006);g.gain.exponentialRampToValueAtTime(.0002,t+.11);o.connect(g);g.connect(sala);o.start(t);o.stop(t+.13);tg=setTimeout(gota,arde?2200+Math.random()*6500:900+Math.random()*2400)};
  const abre=()=>{c=new AudioContext;const n=c.sampleRate;ruido=c.createBuffer(1,n*2,n);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const im=c.createBuffer(2,n*3,n);for(let k=0;k<2;k++){const a=im.getChannelData(k);let v=0;for(let i=0;i<a.length;i++){v+=((Math.random()*2-1)-v)*.35;a[i]=v*Math.pow(1-i/a.length,3.2)}}sala=c.createConvolver();sala.buffer=im;const gs=c.createGain();gs.gain.value=.8;sala.connect(gs).connect(c.destination);
    const lazo=(t,f,q)=>{const s=c.createBufferSource(),i=c.createBiquadFilter(),g=c.createGain();s.buffer=ruido;s.loop=true;i.type=t;i.frequency.value=f;i.Q.value=q;g.gain.value=0;s.connect(i).connect(g);g.connect(c.destination);s.start();return g};
    gf=lazo('lowpass',260,.8);rg=lazo('bandpass',2300,.8);sg=lazo('bandpass',820,.6);fuego(arde);chasca();gota()};
  const fuego=v=>{arde=v;if(c)gf.gain.setTargetAtTime(v?.11:0,c.currentTime,.5)};
  const roce=l=>{if(!c)return;const t=c.currentTime;rg.gain.cancelScheduledValues(t);rg.gain.setTargetAtTime(Math.min(.09,.02+l*.0025),t,.02);rg.gain.setTargetAtTime(0,t+.07,.04)};
  const soplo=v=>{if(c)sg.gain.setTargetAtTime(v?.16:0,c.currentTime,v?.06:.12)};
  /* unos pasos que se alejan */
  const pasos=()=>{if(c)for(let i=0;i<6;i++)setTimeout(()=>{if(c){suena(130+Math.random()*50,1.2,.5-.05*i,.12);suena(1900,.8,.03,.07)}},300+i*520+Math.random()*70)};
  b.onclick=()=>{if(c){c.close();c=null;clearTimeout(tc);clearTimeout(tg)}else try{abre()}catch{c=null}b.setAttribute('aria-pressed',!!c)};
  // El sonido viene puesto: arranca con el primer toque o tecla, que es cuando el navegador deja.
  for(const t of['pointerup','touchend','keydown'])addEventListener(t,()=>{if(b.getAttribute('aria-pressed')!=='true')return;if(c){if(!document.hidden)c.resume()}else try{abre()}catch{c=null;b.setAttribute('aria-pressed',false)}},true);
  document.addEventListener('visibilitychange',()=>{if(c)document.hidden?c.suspend():c.resume()});return{fuego,roce,soplo,pasos,chasquido:()=>c&&suena(3200,3,.25,.02)}})();
