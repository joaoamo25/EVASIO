import {clamp} from './route.js'

// Sirene sintetizada: sobe e desce devagar longe, acelera quando encosta.
export class Sirene{
  constructor(ac,out){
    this.ac=ac
    this.gain=ac.createGain();this.gain.gain.value=0
    const tone=ac.createBiquadFilter();tone.type='bandpass';tone.frequency.value=1150;tone.Q.value=.7
    const pan=this.pan=ac.createStereoPanner()
    this.osc=['sawtooth','square'].map((type,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.detune.value=i*7;g.gain.value=i?.16:.34;o.connect(g).connect(tone);o.start();return o})
    tone.connect(this.gain).connect(pan).connect(out)
    this.phase=0;this.last=0
  }
  quiet(){this.gain.gain.setTargetAtTime(0,this.ac.currentTime,.12)}
  set(s,near){
    const t=this.ac.currentTime,dt=Math.min(.1,Math.max(0,t-this.last));this.last=t
    const c=s.chase,lead=c.cops.filter(q=>q.active&&!q.wrecked).sort((a,b)=>Math.abs(a.d-s.d)-Math.abs(b.d-s.d))[0]
    if(!lead||s.finished||!s.started||near>230){this.quiet();return}
    this.phase+=dt*(near<16?3.1:.42)
    const w=.5-.5*Math.cos(this.phase*Math.PI*2),dop=1+clamp((lead.vel-s.vel)*(lead.d<s.d?1:-1)/340,-.08,.08)
    for(const o of this.osc)o.frequency.setTargetAtTime((610+780*w)*dop,t,.018)
    this.gain.gain.setTargetAtTime(.30/(1+near*near*.0011),t,.09)
    this.pan.pan.setTargetAtTime(clamp((lead.l-s.l)*.22,-.7,.7),t,.1)
  }
}
