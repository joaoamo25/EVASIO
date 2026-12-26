// joga várias fugas sem tela e confere que no fim ninguém fica entre a câmera e o carro: node testes/camera-fim.mjs 40
import {Drive} from '../src/drive.js'
import {enquadra,invasao} from '../src/enquadra.js'
import {joga} from './bot.mjs'
let fim;Object.defineProperty(Drive.prototype,'finished',{get(){return this._f},set(v){this._f=v;if(v)fim=this},configurable:true})
const N=+process.argv[2]||30,base={azimuth:.42,pitch:.2,radius:7.4,height:.9,fov:44,shift:.2}
let ruim=0,antes=0,sumiram=0;const conta={}
for(let i=0;i<N;i++){
  fim=null;const r=joga([.35,.5,.7,.9][i%4],i);const s=fim;if(!s)continue
  const perto=()=>s.traffic.filter(t=>t.active&&Math.abs(t.d-s.d)<18),n=perto().length
  if(perto().some(t=>invasao(s,t,base)>0))antes++
  const o=enquadra(s,{...base},true);sumiram+=n-perto().length
  if(perto().some(t=>invasao(s,t,o)>0))ruim++
  conta[r.fim]=(conta[r.fim]||0)+1
}
console.log('fins',JSON.stringify(conta),'| com alguém na frente no ângulo antigo',antes,'| no novo',ruim,'| carros tirados de cena',sumiram)
process.exit(ruim?1:0)
