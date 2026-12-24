/* Sonido, siempre apagado al entrar: el roce del pincel, la espátula, las gotas, la llama y el viento. Todo sintetizado aquí. */
window.Sonido=(()=>{
const b=document.querySelector('#sonido');let c=null,ruido,rg,rf,vg,ll=0,fuego=false,aire=false;
const lazo=(tipo,f,q)=>{const s=c.createBufferSource(),fi=c.createBiquadFilter(),g=c.createGain();s.buffer=ruido;s.loop=true;fi.type=tipo;fi.frequency.value=f;fi.Q.value=q;g.gain.value=0;s.connect(fi).connect(g).connect(c.destination);s.start(0,Math.random()*1.5);return[g,fi]};
const golpe=(f0,f1,d,v)=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(c.destination);o.start(t);o.stop(t+d)};
const chispa=()=>{clearTimeout(ll);if(!c||!fuego)return;if(!document.hidden){const s=c.createBufferSource(),fi=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime,d=.008+Math.random()*.03;s.buffer=ruido;fi.type='bandpass';fi.frequency.value=900+Math.random()*3200;fi.Q.value=2;g.gain.setValueAtTime(.05+Math.random()*.12,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(fi).connect(g).connect(c.destination);s.start(t,Math.random()*1.9,d)}ll=setTimeout(chispa,60+Math.random()**2*900)};
const enciende=()=>{c=new AudioContext;ruido=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=ruido.getChannelData(0);let z=0;for(let i=0;i<d.length;i++){if(i%130===0)z=.5+Math.random()*.5;d[i]=(Math.random()*2-1)*z}
  [rg,rf]=lazo('bandpass',1500,.7);let vf;[vg,vf]=lazo('lowpass',420,1.2);const o=c.createOscillator(),p=c.createGain();o.frequency.value=.19;p.gain.value=170;o.connect(p).connect(vf.frequency);o.start();chispa();viento(aire)};
const viento=v=>{aire=v;if(c)vg.gain.setTargetAtTime(v?.16:0,c.currentTime,v?.7:.25)};
/* cada aviso dura un instante: si la mano para, el roce se apaga solo */
const roce=(v,tono=1500)=>{if(!c)return;const t=c.currentTime;rf.frequency.setTargetAtTime(tono*(.75+Math.min(v,3)*.22),t,.04);rg.gain.cancelScheduledValues(t);rg.gain.setTargetAtTime(Math.min(v,2.2)*.085,t,.03);rg.gain.setTargetAtTime(0,t+.09,.05)};
b.onclick=()=>{if(c){c.close();c=null;clearTimeout(ll)}else try{enciende()}catch{c=null}b.setAttribute('aria-pressed',!!c)};
document.addEventListener('visibilitychange',()=>{if(c)document.hidden?c.suspend():c.resume()});
new IntersectionObserver(e=>{fuego=e[0].isIntersecting;chispa()},{threshold:.25}).observe(document.querySelector('#s-llama'));
return{roce,viento,gota(){if(c)golpe(520+Math.random()*160,1250,.09,.16)},raspa(){if(!c)return;for(let i=0;i<9;i++)setTimeout(()=>roce(2.2,3400),i*55)},get si(){return!!c}}})();
