// dirige sozinho dentro da página, com o mesmo robô do teste sem tela
(()=>{
const {abs,sin,min,max,sqrt}=Math
// Pista de várias faixas: testa cada lugar possível e fica no que tem mais caminho livre, sem ziguezaguear à toa.
function largaPista(s,casa,want,largo){
  let melhor=-1e9,go=casa,vai=want
  const lim=3+largo
  for(let l=-lim;l<=lim;l+=.45){
    let livre=140,seg=want
    for(const b of s.traffic){
      if(!b.active||b.cop&&!b.parked&&!b.wrecked)continue
      const dz=b.d-s.d,contra=b.sign<0&&!b.cop
      if(dz<-6||dz>140*(contra?1.6:1))continue
      const w=b.muro?.w??2.3+1.6*abs(sin(b.yaw)),bl=b.muro?.l??b.l
      // No meio da troca também não pode bater: vale o caminho entre onde está e onde quer ir.
      if(abs(bl-l)>w&&!(dz<9&&(bl-l)*(bl-s.l)<0))continue
      const util=contra?dz*.55:b.parked||b.wrecked?dz:dz+max(0,b.speed)*2.2
      if(util<livre){livre=max(0,util);seg=contra?want*.8:b.parked||b.wrecked?max(3,sqrt(max(0,(dz-8)*10))):max(4,b.speed+sqrt(max(0,(dz-7)*8)))}
    }
    const nota=livre-abs(l-s.l)*3.2-abs(l-casa)*1.1-(l<0&&estrada.faixas.volta.length?9:0)
    if(nota>melhor){melhor=nota;go=l;vai=min(want,seg)}
  }
  return [go,vai]
}
window.fotografa=c=>{
  const {abs,sin,min,max,sqrt}=Math,cl=(x,a,b)=>min(b,max(a,x)),s=window.state,g=window.game
  if(!c.segue){s.seed=c.seed||1037;s.weather=g.rig.weather=c.weather??1;s.reset(0,'chase');window._l=1.6}
  const largo=estrada.pave(0)-4.25,adere=estrada.piso.aderencia;g.rig.style=c.style||mapa().clima?.estilo||'noite';const curve=window.curva,k0=.9,input={throttle:1,brake:0,turn:0,hand:0,boost:0};let plan=0,want=30
  const alvo=s.time+(c.seg||0)
  while((c.ate?s.d<c.ate:s.time<alvo)&&!s.finished){
    if(s.time>=plan){plan=s.time+.12;let lim=80**2;for(let i=0;i<=200;i+=8){const q=abs(curve(s.d+i));if(q>.001)lim=min(lim,8.2*adere*k0/q+12*adere*k0*max(0,i-10-s.vel*.3))}want=sqrt(lim);let go=1.5+(estrada.faixas.ida[0]-2.021)
      if(largo>.3)[go,want]=largaPista(s,go,want,largo);else
      for(const b of s.traffic.slice().sort((a,b)=>b.d-a.d)){if(!b.active||b.cop&&!b.parked&&!b.wrecked)continue;const dz=b.d-s.d,r=20+s.vel*(b.sign<0&&!b.cop?2.6:1.7);if(dz<-5||dz>r)continue;const w=2.25+1.6*abs(sin(b.yaw));if(abs(b.l-go)<w){const L=b.l-w+3.4,R=3.4-(b.l+w);go=cl(b.l+(L>R?-1:1)*(w+.15),-3,3)}}window._l=go}
    input.turn=cl((window._l-s.l)*.45-s.lat*.11,-1,1);const df=want-s.vel;input.throttle=cl(.2+df*.4,0,1);input.brake=cl(-df*.17,0,1)
    s.tick(input,1/120);if(s.wrecked&&s.wreckTime>4.8)s.recover()
  }
  g.camIndex=c.cam||0;if(!c.filme){g.force=true;g.look.rear=!!c.tras}
  if(c.filme)g.draw(s,s.time,null,false);else for(let i=0;i<3;i++)g.draw(s,s.time,c.orb||null);window.app.hud.update(s,performance.now(),0)
  return {d:Math.round(s.d),v:Math.round(s.kmh),cops:s.chase&&s.chase.cops.map(t=>t.role+':'+Math.round(s.d-t.d)+'/'+t.l.toFixed(1))}
}
})()
