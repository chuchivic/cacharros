// Toda la voz de Brasa sale de osciladores y ruido. Ni un archivo de audio.
import { clamp, rand, mix } from './util.js';
export class Sound {
  constructor(){ this.on=true; this.ctx=null; this.level=0; this.busyUntil=0; }
  start(){
    if(this.ctx){ this.ctx.resume&&this.ctx.resume(); return; }
    const A=window.AudioContext||window.webkitAudioContext; if(!A) return; const c=this.ctx=new A(); c.resume&&c.resume();
    this.out=c.createGain(); this.out.gain.value=this.on?.9:0; const cmp=c.createDynamicsCompressor(); cmp.threshold.value=-16; cmp.ratio.value=5; this.out.connect(cmp).connect(c.destination);
    // sala pequeña
    const len=c.sampleRate*.5|0, ir=c.createBuffer(2,len,c.sampleRate); for(let k=0;k<2;k++){ const d=ir.getChannelData(k); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,4)*.5; }
    const rv=c.createConvolver(); rv.buffer=ir; this.wet=c.createGain(); this.wet.gain.value=.16; this.wet.connect(rv).connect(this.out);
    const n=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate), d=n.getChannelData(0); let b=0; for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; const bn=this.bb=c.createBuffer(1,c.sampleRate*3,c.sampleRate), e=bn.getChannelData(0); for(let i=0;i<e.length;i++){ b=(b+.03*(Math.random()*2-1))/1.03; e[i]=b*4; }
    // ronroneo: grave, modulado a ~24 Hz, respira con él
    const pg=this.pg=c.createGain(); pg.gain.value=0; const am=c.createGain(); am.gain.value=.5; const lfo=this.plfo=c.createOscillator(); lfo.type='sawtooth'; lfo.frequency.value=24; const ld=c.createGain(); ld.gain.value=.5; lfo.connect(ld).connect(am.gain);
    const o1=this.po=c.createOscillator(); o1.type='triangle'; o1.frequency.value=92; const o2=c.createOscillator(); o2.type='sawtooth'; o2.frequency.value=46; const og=c.createGain(); og.gain.value=.35; const lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=420; const pn=this.loop(this.bb), png=c.createGain(); png.gain.value=.9; o1.connect(lp); o2.connect(og).connect(lp); pn.connect(png).connect(lp); lp.connect(am).connect(pg).connect(this.out); lfo.start();o1.start();o2.start();
    // fuego: soplido grave + siseo
    const fg=this.fg=c.createGain(); fg.gain.value=0; const f1=this.f1=c.createBiquadFilter(); f1.type='lowpass'; f1.frequency.value=500; const fb=this.loop(this.bb), fbg=c.createGain(); fbg.gain.value=1.5; fb.connect(fbg).connect(f1).connect(fg); const fh=this.loop(this.nb), f2=c.createBiquadFilter(); f2.type='bandpass'; f2.frequency.value=1700; f2.Q.value=.5; const fhg=c.createGain(); fhg.gain.value=.12; fh.connect(f2).connect(fhg).connect(fg); fg.connect(this.out); fg.connect(this.wet);
  }
  loop(b){ const s=this.ctx.createBufferSource(); s.buffer=b; s.loop=true; s.start(0,Math.random()); return s; }
  mute(m){ this.on=!m; if(this.ctx) this.out.gain.setTargetAtTime(m?0:.9,this.ctx.currentTime,.05); }
  mark(d){ this.busyUntil=Math.max(this.busyUntil,performance.now()+d*1000+220); }   // para no asustarse de su propia voz
  // Voz: tono con curva, vibrato y dos formantes (una garganta diminuta)
  voice(pts,dur,{vol=.16,vib=0,vf=26,type='triangle',form=2200,breath=.05,delay=0}={}){
    const c=this.ctx; if(!c||!this.on) return; const t=c.currentTime+delay+.005, o=c.createOscillator(), o2=c.createOscillator(), g=c.createGain(), k=rand(.94,1.07); this.mark(dur+delay);
    o.type=type; o2.type='sine'; pts.forEach(([u,f],i)=>{ const x=t+u*dur; for(const [q,m] of [[o,1],[o2,2.01]]) i?q.frequency.exponentialRampToValueAtTime(f*k*m,x):q.frequency.setValueAtTime(f*k*m,x); });
    if(vib){ const l=c.createOscillator(), lg=c.createGain(); l.frequency.value=vf*rand(.9,1.1); lg.gain.value=vib; l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency); l.start(t); l.stop(t+dur+.1); }
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,dur*.2)); g.gain.setTargetAtTime(vol*.7,t+dur*.3,dur*.2); g.gain.setTargetAtTime(0,t+dur*.72,dur*.09);
    const bp=c.createBiquadFilter(); bp.type='peaking'; bp.frequency.value=form; bp.gain.value=9; bp.Q.value=1.6; const g2=c.createGain(); g2.gain.value=.28; o.connect(bp); o2.connect(g2).connect(bp); bp.connect(g);
    if(breath) { const n=c.createBufferSource(); n.buffer=this.nb; const nf=c.createBiquadFilter(); nf.type='bandpass'; nf.frequency.value=form*1.4; nf.Q.value=2; const ng=c.createGain(); ng.gain.value=breath*4; n.connect(nf).connect(ng).connect(g); n.start(t,Math.random()); n.stop(t+dur+.15); }
    g.connect(this.out); g.connect(this.wet); o.start(t);o2.start(t);o.stop(t+dur+.2);o2.stop(t+dur+.2);
  }
  burst(f0,f1,dur,vol,{q=1,type='bandpass',delay=0,att=.004}={}){
    const c=this.ctx; if(!c||!this.on) return; const t=c.currentTime+delay+.003, n=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(); n.buffer=this.nb; f.type=type; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+dur); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+att); g.gain.exponentialRampToValueAtTime(.0004,t+dur); n.connect(f).connect(g); g.connect(this.out); g.connect(this.wet); n.start(t,Math.random()*1.5); n.stop(t+dur+.02);
  }
  say(k,a=1){ switch(k){
    case 'chirp': { const n=1+(Math.random()*3|0); for(let i=0;i<n;i++){ const f=rand(900,1350); this.voice([[0,f],[.35,f*rand(1.25,1.6)],[1,f*rand(.85,1.1)]],rand(.08,.15),{vol:.10*a,vib:30,delay:i*rand(.11,.17)}); } break; }
    case 'ask': this.voice([[0,760],[.5,820],[1,1420]],.26,{vol:.10*a,vib:22}); break;
    case 'happy': [0,.11,.22,.36].forEach((d,i)=>this.voice([[0,1000+i*130],[.4,1500+i*120],[1,1250+i*150]],.1,{vol:.09*a,delay:d,vib:40})); break;
    case 'squeak': this.voice([[0,1300],[.2,2100],[1,1500]],.16,{vol:.15*a,vib:90,vf:48,form:3000}); break;
    case 'fear': this.voice([[0,1500],[.15,1900],[1,780]],.42,{vol:.10*a,vib:60,vf:17}); break;
    case 'coo': this.voice([[0,520],[.4,640],[1,430]],.5,{vol:.085*a,vib:34,vf:19,form:1200}); break;
    case 'sad': this.voice([[0,860],[.5,800],[1,520]],.55,{vol:.07*a,vib:14,vf:8,form:1500}); break;
    case 'yawn': this.voice([[0,480],[.35,920],[.7,820],[1,330]],1.15,{vol:.07*a,vib:10,vf:7,form:1100,breath:.12}); break;
    case 'grunt': this.voice([[0,300],[1,210]],.13,{vol:.10*a,form:800,type:'sawtooth'}); break;
    case 'proud': this.voice([[0,620],[.25,900],[.6,840],[1,1300]],.5,{vol:.13*a,vib:26,vf:30}); break;
    case 'baby': this.voice([[0,1150],[.3,1750],[.6,1300],[1,1900]],.34,{vol:.12*a,vib:60,vf:22}); break; } }
  sneeze(a=1){ this.voice([[0,700],[.7,1050],[1,1150]],.32,{vol:.07*a,breath:.2}); this.burst(5200,900,.22,.42*a,{q:.7,delay:.36}); this.voice([[0,1700],[1,600]],.13,{vol:.13*a,delay:.35}); this.mark(.7); }
  flap(a=1){ this.burst(380,130,.11,.34*a,{q:.8,att:.03}); this.burst(1500,500,.07,.05*a,{q:.6,att:.02}); this.mark(.1); }
  step(a=1){ this.burst(900,300,.035,.05*a,{q:1.4}); }
  sniff(){ this.burst(2400,4200,.07,.07,{q:1.6,att:.03}); this.burst(2600,4600,.06,.06,{q:1.6,att:.03,delay:.12}); this.mark(.2); }
  crack(a=1){ for(let i=0;i<4;i++) this.burst(rand(2500,5200),rand(700,1500),rand(.02,.05),.4*a*rand(.4,1),{q:2.5,delay:i*rand(.01,.05)}); this.mark(.2); }
  spark(a=1){ for(let i=0;i<5;i++) this.burst(rand(4000,8000),rand(3000,5000),rand(.008,.03),.10*a,{q:4,delay:rand(.25)}); this.mark(.3); }
  whoosh(a=1){ this.burst(260,1300,.32,.55*a,{q:.6,att:.07}); this.mark(.4); }
  pop(){ this.burst(300,90,.35,.8,{q:.7}); this.spark(1.3); this.mark(.5); }
  hiss(a=1){ this.burst(5200,2200,.9,.14*a,{q:.5,att:.05}); this.mark(.9); }
  heart(a=1){ this.voice([[0,95],[1,48]],.11,{vol:.34*a,type:'sine',form:120,breath:0}); this.voice([[0,82],[1,44]],.10,{vol:.24*a,type:'sine',form:120,breath:0,delay:.17}); }
  snore(a=1){ this.burst(300,520,.7,.045*a,{q:2.2,att:.3}); this.burst(700,380,.8,.03*a,{q:2,att:.25,delay:.95}); }
  shutter(){ this.burst(3200,1800,.03,.3,{q:1.5}); this.burst(2200,900,.05,.26,{q:1.5,delay:.07}); this.mark(.2); }
  purr(v,breath=0){ if(!this.ctx) return; const t=this.ctx.currentTime; this.pg.gain.setTargetAtTime(v*(.34+.2*breath),t,.18); this.po.frequency.setTargetAtTime(88+breath*12,t,.2); this.plfo.frequency.setTargetAtTime(23+breath*4,t,.2); if(v>.1) this.mark(.05); }
  fire(v){ if(!this.ctx) return; const t=this.ctx.currentTime; this.fg.gain.setTargetAtTime(v*.55*(this.on?1:0),t,v>.05?.05:.16); this.f1.frequency.setTargetAtTime(300+900*v,t,.08); if(v>.05) this.mark(.05); if(v>.15&&Math.random()<v*.2) this.burst(rand(1500,5000),rand(900,2000),rand(.01,.03),.12*v,{q:3}); }
}
// El oído (opcional): sólo mide volumen, no graba nada
export class Ear {
  constructor(snd){ this.snd=snd; this.on=false; this.db=-90; this.floor=-55; this.loud=0; this.soft=0; }
  async start(){ const s=this.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}}); const c=this.snd.ctx; this.src=c.createMediaStreamSource(s); this.an=c.createAnalyser(); this.an.fftSize=1024; this.src.connect(this.an); this.b=new Float32Array(1024); this.on=true; this.t=0; }
  stop(){ this.on=false; this.loud=this.soft=0; this.stream&&this.stream.getTracks().forEach(t=>t.stop()); this.src&&this.src.disconnect(); }
  update(dt){ if(!this.on) return; this.t+=dt; this.an.getFloatTimeDomainData(this.b); let s=0; for(const x of this.b) s+=x*x; const db=10*Math.log10(s/this.b.length+1e-10); this.db+= (db-this.db)*(db>this.db?.5:.12); if(this.t<.8){ this.floor=Math.max(-70,this.db); return; } this.floor+=(db-this.floor)*(db<this.floor?.05:.0012);
    const own=performance.now()<this.snd.busyUntil, up=this.db-this.floor; this.loud=own?0:clamp((up-24)/16)*clamp((this.db+42)/14); this.soft=own?0:clamp((up-7)/6)*(1-clamp((up-22)/6)); }
}
