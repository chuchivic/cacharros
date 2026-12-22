// Sonido generado por código. No es el sonido de un agujero negro: es música que sigue a la distancia.
const Sound = (() => {
  let ac, out, parts, on = false;
  function build(){
    ac = new (window.AudioContext||window.webkitAudioContext)();
    out = ac.createGain(); out.gain.value = 0;
    const comp = ac.createDynamicsCompressor(); out.connect(comp).connect(ac.destination);
    const len = ac.sampleRate*5, ir = ac.createBuffer(2,len,ac.sampleRate);
    for(let c=0;c<2;c++){ const d=ir.getChannelData(c); let lp=0; for(let i=0;i<len;i++){ const k=i/len; lp+=(Math.random()*2-1-lp)*(.5-.42*k); d[i]=lp*Math.pow(1-k,2.6); } }
    const rev = ac.createConvolver(); rev.buffer = ir; const wet = ac.createGain(); wet.gain.value=.9; rev.connect(wet).connect(out);
    const bus = ac.createGain(); bus.connect(out); bus.connect(rev);
    const osc = (type,f,g,to,det=0) => { const o=ac.createOscillator(), a=ac.createGain(); o.type=type; o.frequency.value=f; o.detune.value=det; a.gain.value=g; o.connect(a).connect(to); o.start(); return {f:o.frequency,g:a.gain}; };
    const lfo = (f,amt,p) => { const o=ac.createOscillator(),a=ac.createGain(); o.frequency.value=f; a.gain.value=amt; o.connect(a).connect(p); o.start(); };
    const low = ac.createBiquadFilter(); low.type='lowpass'; low.frequency.value=160; low.Q.value=.8; low.connect(bus);
    const drone = [[1,-6],[1,7],[1.5,-4],[2,5],[3,-3]].map(([m,d],i)=>({m,...osc('sawtooth',55*m,[.09,.09,.06,.04,.02][i],low,d)}));
    lfo(.07,40,low.frequency);
    const sub = osc('sine',36,0,bus), choirBus = ac.createGain(); choirBus.gain.value=0; choirBus.connect(rev);
    const choir = [4,5,6,7.5,9].map((m,i)=>{ const c={m,...osc('sine',55*m,.05,choirBus,i*3-6)}; lfo(.05+.023*i,.035,c.g); return c; });
    const nb = ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate), nd=nb.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
    const ns = ac.createBufferSource(); ns.buffer=nb; ns.loop=true; const bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=220; bp.Q.value=.7; const ng=ac.createGain(); ng.gain.value=0;
    ns.connect(bp).connect(ng).connect(bus); ns.start(); lfo(.11,.02,ng.gain);
    const rise = osc('sine',110,0,bus), rise2 = osc('sine',165,0,rev);
    parts = {low,drone,sub,choir,choirBus,bp,ng,rise,rise2};
  }
  const to = (p,v,t=.4) => p.setTargetAtTime(v, ac.currentTime, t);
  return {
    get on(){ return on; },
    async toggle(v = !on){ try{ if(!ac) build(); on = v; await ac.resume(); to(out.gain, v?.85:0, v?1.2:.15); }catch(e){ on=false; } return on; },
    // d: 0 lejos … 1 horizonte ·  fall: null, o 0…1 durante los últimos 28 segundos
    update(d, fall, silent){
      if(!ac || !on) return; const P = parts;
      to(out.gain, silent?0:.85, silent?.012:.5);
      const root = 55*Math.pow(2, -d*7/12);
      P.drone.forEach(o=>to(o.f, root*o.m)); P.choir.forEach(o=>to(o.f, root*o.m));
      if(fall==null){
        to(P.low.frequency, 130+d*d*900); to(P.sub.g, .05+.34*d*d); to(P.sub.f, 41-9*d);
        to(P.choirBus.gain, .25+.9*Math.sin(Math.PI*Math.min(1,d*1.1))); to(P.ng.gain, .02+.16*d*d); to(P.bp.frequency, 180+420*d);
        to(P.rise.g,0); to(P.rise2.g,0);
      } else {                               // dentro: todo se apaga menos un tono que sube
        const e = fall*fall*fall;
        to(P.low.frequency, 90+700*e); to(P.sub.g, .3+.15*e); to(P.sub.f, 30+16*fall);
        to(P.choirBus.gain, .08+1.5*e); to(P.ng.gain, .015+.3*e*e); to(P.bp.frequency, 200+2600*e);
        to(P.rise.g,.03+.1*fall,.2); to(P.rise.f,82*Math.pow(2,3.2*e),.1); to(P.rise2.g,.02+.09*fall,.2); to(P.rise2.f,123*Math.pow(2,3.2*e),.1);
      }
    },
    thud(){ if(!ac||!on) return; const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime; o.frequency.setValueAtTime(90,t); o.frequency.exponentialRampToValueAtTime(28,t+1.2); g.gain.setValueAtTime(.7,t); g.gain.exponentialRampToValueAtTime(.001,t+2.4); o.connect(g).connect(out); o.start(); o.stop(t+2.5); }
  };
})();
