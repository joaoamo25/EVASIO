// Escolhe o ângulo da câmera parada para que ninguém fique entre ela e o carro do jogador.
// Mesmas coordenadas da câmera de órbita (orbit.js): d ao longo da estrada, l para o lado.
const {abs,cos,hypot,max,min,PI,sign,sin}=Math
// Quanto um veículo invade o caminho da câmera até o carro. Zero ou menos: caminho livre.
function alcance(s,o){
  const cruz=sin(o.azimuth),livre=max(.182,(o.finish?7.2:4.023)+s.l*sign(cruz))
  return min(o.radius*cos(o.pitch),livre/max(.001,abs(cruz)))
}
export function invasao(s,t,o){
  const cruz=sin(o.azimuth),longe=alcance(s,o),cd=-longe*cos(o.azimuth),cl=-longe*cruz
  const c=cos(t.yaw||0),n=sin(t.yaw||0)
  let pior=-9
  for(let u=.24;u<=1.13;u+=.07){
    const x=u*cd-(t.d-s.d),y=u*cl-(t.l-s.l)
    const a=max(0,abs(x*c+y*n)-2.42),b=max(0,abs(y*c-x*n)-1.04)
    // O cone de visão é largo perto do carro, onde precisa caber ele inteiro, e fecha na lente.
    pior=max(pior,.5+max(0,1-u)*1.5-hypot(a,b))
  }
  return pior
}
export function enquadra(s,orbita,limpa=false){
  const perto=(s.traffic||[]).filter(t=>t.active&&abs(t.d-s.d)<18)
  const base=orbita.azimuth,lista=[0]
  for(let q=.11;q<=1.3;q+=.11)lista.push(q,-q)
  for(let q=0;q<=.9;q+=.12)lista.push(PI-2*base-q,PI-2*base+q,PI+q)
  let melhor=null
  for(const q of lista){
    const o={...orbita,azimuth:base+q}
    // De lado a mureta não deixa a câmera se afastar e ela sobe demais: melhor de frente ou de trás.
    const aperto=.76-alcance(s,o)/(o.radius*cos(o.pitch))
    const pior=max(aperto>0?.2+aperto*6:-9,perto.reduce((m,t)=>max(m,invasao(s,t,o)),-9))
    if(pior<=0)return o
    if(!melhor||pior<melhor.pior)melhor={o,pior}
  }
  // Cercado por todo lado: no fim da corrida quem ainda tapa a vista sai de cena.
  if(limpa)for(const t of perto)if(invasao(s,t,melhor.o)>0)t.active=false
  return melhor.o
}
