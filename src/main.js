import {profiles,pixelBudget} from './fidelity.js'
import {showPlates} from './plates.js'
import {warmDevice,loaderProgress} from './warmup.js'
import {Journey} from './journey.js'
import {FramePacer,frameRates} from './pacing.js'
import {Nivel} from './nivel.js'
import {nextScale,resolutionPlan,WorkTimer} from './driving-resolution.js'
import {stillSamples} from './lens.js'
import {impactRate,captureImpact,wreckDuration} from './incident.js'
import {designFor,normalizedPaint} from './livery.js'
import {SectorBook} from './sectors.js'
import {Trial} from './trial.js'
import {climate} from './climate.js'
import {Renderer} from './renderer.js'
import {Drive,TICK} from './drive.js'
import {lineup,colours,paint} from './motor.js'
import {clamp,curve,tunnelShade,sections} from './route.js'
import * as estrada from './route.js'
import {conserta,podeConsertar} from './chase.js'
import {Input} from './input.js'
import {HUD} from './hud.js'
import {Fuga} from './fuga.js'
import {achaCarro,pinta,primeiro,vestir,Guardado} from './garagem.js'
import {usaFicha} from './fichas.js'
import {AudioDirector,tracks} from './audio.js'
import {adianta,escolheMapa,mapaAtual,resumo,PADRAO} from './mapas/index.js'
import {climaDe} from './clima.js'

const params=new URLSearchParams(location.search)
const staging=params.get('test')==='1'
const canvas=document.getElementById('world')
const loader=document.getElementById('load')
const saveKey='fuga-2'
function settings(){
  const p={
    mapa:PADRAO,sky:0,weather:1,layout:0,difficulty:0,camera:0,car:0,assist:0,gearbox:0,quality:0,dynamic:true,frameLimit:0,traffic:true,hands:true,imperial:false,vibra:true,cinematic:!matchMedia('(prefers-reduced-motion: reduce)').matches,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    steering:0,reach:1,controlSize:1,contrast:1,leftPedals:false,
    muted:false,track:0,rival:0,sfx:.8,music:0,fps:false,best:0,paints:lineup.map(c=>c.tint),designs:lineup.map((c,i)=>designFor(i?undefined:[0,0,3]))
  }
  if(staging)return p
  let data
  try{data=JSON.parse(localStorage.getItem(saveKey))}catch{}
  if(!data)return p
  const caps={steering:1,reach:2,controlSize:2,contrast:2,layout:1,difficulty:1,sky:2,weather:3,car:lineup.length-1,assist:1,gearbox:1,camera:3,quality:profiles.length-1,frameLimit:2,rival:2,track:tracks.length-1}
  for(const key in p){
    const value=data[key]
    if(typeof value==='boolean'&&typeof p[key]==='boolean')p[key]=value
    if(typeof p[key]==='number'&&Number.isFinite(value)){
      if(key in caps)p[key]=clamp(Math.round(value),0,caps[key])
      else p[key]=clamp(value,0,key==='best'?1e6:1)
    }
  }
  if(resumo(data.mapa))p.mapa=data.mapa
  p.paints=p.paints.map((col,i)=>normalizedPaint(colours,col,data.paints?.[i]))
  p.designs=lineup.map((_,i)=>designFor(data.designs?.[i]))
  return p
}
// Recado que cobre a tela, com um botão que recarrega a página.
function recado(texto,botao=true){
  loader.hidden=false;loader.className='error'
  const n=document.getElementById('loadMessage')
  n.textContent=texto
  let b=loader.querySelector('.denovo')
  if(!b){
    b=document.createElement('button');b.className='denovo';b.textContent='Tentar de novo'
    b.onclick=()=>location.reload()
    n.after(b)
  }
  b.hidden=!botao
}
function fatal(e){
  console.error(e)
  recado(/webgl|context/i.test(e?.message)?
    'Seu navegador está sem aceleração de vídeo. Ligue a aceleração gráfica nas configurações dele e abra de novo.':
    'O jogo não conseguiu abrir. Confira a internet e tente de novo.')
}
export class Evasio {
  constructor(){
    this.prefs=settings()
    this.pacer=new FramePacer()
    this.nivel=new Nivel()
    this.hud=new HUD(name=>this.action(name))
    this.state=new Drive((type,data)=>this.event(type,data))
    this.trial=new Trial()
    this.sectors=new SectorBook(staging)
    this.journey=new Journey(staging)
    this.audio=new AudioDirector(this.prefs)
    this.audio.onTrack=id=>{
      this.save()
      if(!this.menu.page)this.hud.toast('Now playing   /   '+tracks[id],3)
    }
    this.input=new Input(this)
    this.menu=this.fuga=new Fuga(this)
    this.duo={locked:false,setup:null}
    this.hideHud=false
    this.record=false
    this.fps=0
    this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
    this.still=true;this.samples=0;this.saving=false
    this.step=0
    this.last=0;this.lastDraw=0;this.autoScale=.88;this.cooldown=0
    this.resetStats()
    this.frame=this.frame.bind(this)
    this.dirty=true
  }
  async prepare(){
    const report=loaderProgress(loader,document.getElementById('loadMessage'),!!window.__evasioFiles)
    report(0,'Abrindo a estrada')
    const game=this.game=new Renderer(canvas,v=>report(.54*v,v<.49?'Montando o mapa':'Preparando a estrada'))
    const chegou=primeiro(this.fuga.guardado)
    await Promise.all([game.prepare(mapaAtual,this.prefs.quality||this.nivel.perfil,()=>{if(this.still)game.force=true;this.invalidate()}),0])
    await chegou(game)
    usaFicha(this.fuga.guardado.carro.id)
    this.hud.chart.attach(game)
    this.workTimer=new WorkTimer(game.r.getContext())
    const sample=this.audio.surfaceMaps(game.rig.u,game.r)
      .then(()=>{this.state.sampleWater=game.trails.sample=this.audio.sonic.water})
    if(this.prefs.car)await this.select(this.prefs.car)
    else this.applyDesign()
    this.state.seed=1+Math.floor(Math.random()*9e4)
    this.state.reset(0,'chase')
    this.applyPrefs()
    report(.55,'Acendendo os faróis')
    await Promise.all([sample,warmDevice(game,(v,stage)=>report(.55+.4*v,stage),this.prefs.camera===4)])
    report(.97,'Pronto')
    game.draw(this.state,0,null,true)
    this.samples=1;this.dirty=false
    this.hud.update(this.state,performance.now(),0)
    report(1,'Pronto')
    this.hud.root.hidden=staging&&!params.has('hud')
    if(staging)loader.hidden=true
    else{
      loader.classList.add('done')
      setTimeout(()=>loader.hidden=true,470)
    }
    this.ready=true
    // Texturas inteiras entram com o jogo já aberto; dirigindo, uma de cada vez e com folga.
    this.completo=game.images.completa(()=>this.still?16:700)
    if(!staging)this.menu.show('inicio')
    document.body.dataset.mapa=mapaAtual.id
    if(staging||import.meta.env.DEV||params.has('diagnostics')){
      Object.assign(window,{game,state:this.state,app:this,curva:curve,estrada,mapa:()=>mapaAtual})
      window.ready=true
      if(staging)this.installStudio()
    }
    if(!staging)requestAnimationFrame(this.frame)
    const checkpoint=()=>{}
    addEventListener('pagehide',checkpoint)
    addEventListener('resize',()=>{this.plan=null;this.quality();game.resize();this.invalidate()})
    document.addEventListener('fullscreenchange',()=>{
      if(this.menu.page==='settings')this.menu.build()
    })
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)checkpoint()
      if(document.hidden&&this.state.started&&!this.menu.page&&!staging)this.menu.show('pause')
      this.audio.sleep(document.hidden)
      this.last=0
      this.clearInput()
      this.invalidate()
    })
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      this.lost=true
      this.audio.sleep(true)
      if(!this.menu.page)this.menu.show('pause')
      recado('O vídeo parou. Esperando o navegador religar.',false)
      setTimeout(()=>{if(this.lost)recado('O navegador não religou o vídeo. Feche outros jogos e abas e tente de novo.')},9000)
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      game.images.restaura()
      game.force=true
      this.workTimer=new WorkTimer(game.r.getContext())
      this.lost=false;this.last=0
      this.audio.sleep(false)
      loader.hidden=true
      this.invalidate()
    })
  }
  installStudio(){
    const g=this.game,s=this.state
    g.scale=1;if(g.mundo.nature)g.mundo.nature.density=1;g.resize()
    window.show=(d=0,style='afternoon',view=0,orb=null,l=1.38)=>{
      s.select(g.car.data.id)
      s.weather=g.rig.weather
      s.reset(d);s.l=l;s.lamps=tunnelShade(d)
      g.rig.style=style;g.camIndex=view
      this.hud.updatePrefs({...this.prefs,camera:view})
      g.force=true
      g.draw(s,0,orb)
      g.draw(s,0,orb)
      for(let i=1;i<Math.min(8,Number(params.get('samples')));i++)g.refine(s,i)
      this.hud.nextMap=0
      if(!this.hud.root.hidden)this.hud.update(s,performance.now(),0)
    }
    window.show()
  }
  // Troca de mapa sem recarregar a página: solta o mundo antigo, redesenha a estrada e monta o novo.
  async trocaMapa(id){
    if(id===mapaAtual.id||!resumo(id)||this.trocando)return false
    const {game,state:s}=this
    this.trocando=true
    const antes=mapaAtual.id
    const abre=async id=>{
      loader.hidden=false;loader.className=''
      const report=loaderProgress(loader,document.getElementById('loadMessage'),false)
      report(.02,'Abrindo '+resumo(id).nome)
      await adianta(id)
      const imagens=new Set(game.images.items)
      game.soltaMundo()
      try{
        const mapa=await escolheMapa(id)
        let n=0
        game.notify=()=>report(Math.min(.6,.05+ ++n/(mapa.passos??26)*.55),'Abrindo '+mapa.nome)
        await game.carregaMundo(mapa)
      }catch(e){
        // Chegou pela metade: o que veio sai, senão fica preso na placa de vídeo.
        game.images.items=game.images.items.filter(q=>imagens.has(q)||void q.texture.dispose())
        throw e
      }
      s.reset(0,'chase')
      this.prefs.mapa=id
      document.body.dataset.mapa=id
      this.applyPrefs()
      this.hud.chart.last=this.hud.current=undefined
      this.hud.trocaEstrada()
      this.fuga.novoMapa?.()
      game.stream(0,true)
      await warmDevice(game,(v,stage)=>report(.6+.38*v,stage),false)
      game.draw(s,0,null,true)
      report(1,'Pronto')
    }
    let deu=true
    try{await abre(id)}
    catch(e){
      console.warn(e);deu=false
      // Sem o mapa novo, volta pro que estava aberto: os arquivos dele já passaram por aqui.
      if(!game.mundo)try{await abre(antes)}catch(e){fatal(e);return false}
    }finally{this.trocando=false;this.last=0;this.clearInput()}
    loader.classList.add('done')
    setTimeout(()=>{if(!this.trocando&&!this.lost)loader.hidden=true},470)
    this.invalidate()
    return deu
  }
  save(){
    if(!staging)try{localStorage.setItem(saveKey,JSON.stringify(this.prefs))}catch{}
  }
  invalidate(){this.dirty=true}
  clearInput(){this.pacer.reset();this.input.clear();this.state.request=0;this.step=0;this.last=0;this.resetStats()}
  resetStats(){this.stats={start:0,count:0,steady:0,seconds:0,fast:0,lag:0}}
  // Ponto único de ligação da casa com o resto: chamado antes de toda largada, com os ids do mapa e do carro.
  // Quem troca a estrada entra aqui; se devolver uma promessa, a largada espera.
  async aoEscolher(mapa,carro){
    if(resumo(mapa)&&mapa!==mapaAtual.id&&!await this.trocaMapa(mapa))throw Error('Mapa '+mapa+' não abriu')
    await this.veste(carro)
    this.state.mapa=mapa
  }
  // Põe na pista o carro e a cor que estão guardados na garagem.
  async veste(id=this.fuga.guardado.d.carro){
    await vestir(this.game,id,this.fuga.guardado.cor(id))
    usaFicha(achaCarro(id).id)
    this.applyDesign()
    this.invalidate()
  }
  restart(inicio=false){
    this.nivel.largada()
    this.state.seed=1+Math.floor(Math.random()*9e4)
    this.state.reset(0,'chase')
    this.fuga.begin()
    this.trial.start(this.state)
    this.sectors.result=null
    this.record=false
    this.game.crashes.reset()
    this.hud.peer('')
    this.hud.expire(Infinity)
    this.game.trails.reset()
    this.game.leaves.reset()
    this.game.cockpit.repair?.()
    this.game.force=true
    this.hud.nextMap=0
    this.audio.bird=3
    if(inicio)this.menu.show('inicio')
    else this.menu.close()
    this.applyPrefs()
  }
  async select(id){
    if(id===this.state.carId||(this.state.competing||this.state.racing)&&this.state.started)return
    await this.game.changeCar(id,this.prefs.paints[id])
    this.state.select(id)
    this.prefs.car=id
    this.applyDesign()
    this.save()
    this.invalidate()
  }
  applyDesign(){
    const id=this.state.carId
    if(id===0){
      const cor=this.fuga.guardado.cor(this.game.vestido)
      pinta(this.game.car,cor);pinta(this.game.reflector,cor)
      this.state.railPaint=paint(cor.hex).toArray()
      return
    }
    this.game.car.setPaint(this.prefs.paints[id])
    this.state.railPaint=paint(this.prefs.paints[id]).toArray()
    this.game.car.setDesign(this.prefs.designs[id])
  }
  setPaint(){
    this.applyDesign()
    this.save()
    this.invalidate()
  }
  quality(){
    const g=this.game,q=this.prefs.quality||this.nivel.perfil
    const rate=Math.min(frameRates[this.prefs.frameLimit]||60,this.nivel.teto.hz) // tela travada em 30: o dobro do tempo por quadro vira imagem
    if(!this.plan||q!==this.plan.profile||rate!==this.plan.rate){
      g.images?.select(q)
      this.plan=resolutionPlan(profiles[q],g.canvas.clientWidth,g.canvas.clientHeight,devicePixelRatio,rate,g.handheld)
      Object.assign(this.plan,{profile:q,rate})
      this.autoScale=this.plan.initial
      this.cooldown=0
    }
    const {view,scale,mirrorScale,driving}=pixelBudget(q,this.autoScale,this.still&&!this.nivel.lento,this.prefs.dynamic)
    if(g.view!==view||g.scale!==scale||g.mirrorScale!==mirrorScale||g.adaptive!==driving){
      this.workTimer?.reset()
      g.setFidelity(view,scale,mirrorScale,driving)
    }
  }
  applyPrefs(){
    const p=this.prefs,g=this.game,s=this.state
    const light=s.pair&&this.duo.setup||p
    // Na fuga quem manda no céu e na chuva é o mapa.
    const clima=mapaAtual.clima??{},estilo=clima.estilo??'noite'
    const tempo=s.chasing?clima.tempo??climaDe(estilo).tempo:light.weather
    const style=s.chasing?estilo:['journey','afternoon','sunset'][light.sky]
    if(g.rig.style!==style||g.rig.weather!==tempo)g.force=true
    s.weather=g.rig.weather=tempo
    climate(s,tempo,s.d)
    g.rig.style=style
    g.camIndex=p.camera;g.motion=p.motion
    if(s.pair||!p.cinematic||this.reducedMotion.matches)s.incident=null
    g.cockpit.imperial=!!p.imperial
    g.cockpit.hands=p.hands
    this.quality()
    s.assist=p.assist?'sport':'tour'
    s.manual=p.gearbox===1
    if(!s.manual)s.request=0
    if(!s.competing)s.difficulty=p.difficulty
    s.trafficEnabled=(s.chasing||p.traffic)&&!s.racing&&!s.competing&&!s.pair
    s.updateTraffic(0)
    this.trial.show(s,p.rival)
    this.audio.apply()
    this.hud.updatePrefs(p)
    this.hud.nextMap=0
    this.save()
    this.invalidate()
  }
  async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{this.fuga.aviso('Este navegador não abre em tela cheia')}
    this.invalidate()
  }
  async photo(){
    if(this.saving||this.lost||this.menu.page!=='photo')return
    const {state:s,game:g}=this
    const orbit=this.menu.orbit
    const button=this.menu.root.querySelector('[data-action="download"]')
    const label=button?.innerHTML
    const name=sections[Math.min(5,s.sector)].name
    const pixels=matchMedia('(pointer:coarse)').matches?2073600:3686400
    this.saving=true
    if(button){button.disabled=true;button.textContent='Exposing…'}
    try{
      g.resize(pixels)
      g.draw(s,s.time,{...orbit},true)
      // One GPU submission per refresh keeps large captures responsive.
      for(let i=1;i<stillSamples(orbit,true);i++){
        await new Promise(resolve=>requestAnimationFrame(resolve))
        if(this.lost||this.menu.page!=='photo'||this.menu.orbit!==orbit||g.force)return
        g.refine(s,i)
      }
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
      if(!blob)throw new Error('Empty image')
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download='Evasio - '+name+' - '+Date.now()+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    }catch(error){
      console.warn('Foto indisponível',error)
      this.hud.toast('Não deu pra salvar a foto')
    }finally{
      if(button){button.disabled=false;button.innerHTML=label}
      this.saving=false
      if(!this.lost)g.resize()
      this.invalidate()
    }
  }
  action(name){
    if(!this.ready||this.menu.page)return
    const s=this.state,p=this.prefs
    if(name==='pause'||name==='photo'){
      this.audio.cue('confirm')
      this.menu.show(name)
    }
    if(name==='sound'){
      p.muted=!p.muted
      this.applyPrefs()
      this.audio.cue('tap')
    }
    if(name==='hud'){
      this.hideHud=!this.hideHud
      this.hud.root.hidden=this.hideHud
      this.hud.nextMap=0
    }
    if(name==='recover'&&podeConsertar(s))conserta(s)
    if(name==='upshift'||name==='downshift')s.paddle(name==='upshift'?1:-1)
    if(name==='pilot'&&!s.chasing){
      if(s.competing)this.hud.toast('Piloto automático não vale na corrida')
      else if(s.racing)this.hud.toast('Piloto automático não vale na corrida')
      else s.toggleCruise()
    }
    if(name==='camera'){
      if(s.wrecked&&s.incident){s.incident=null;this.invalidate();return}
      p.camera=(p.camera+1)%4
      this.applyPrefs()
    }
    if(name==='next'){
      p.muted=false
      if(!p.music)p.music=.38
      this.audio.switchTrack((p.track+1)%tracks.length)
      this.applyPrefs()
    }
    if(name==='full')this.fullscreen()
    this.invalidate()
  }
  event(type,data){
    const {state:s,hud,game:g}=this
    if(type==='chase'){this.fuga.event(data);if(data.type==='derrubou'||data.type==='estrela')this.audio.cue('confirm');return}
    if(type==='chaseEnd'){this.fuga.finish(s);return}
    this.audio.cue(type,data)
    if(type==='blowout')this.input.feedback.blowout()
    if(type==='impact'){
      hud.expire(Infinity)
      if(data.critical)s.incident=captureImpact(s,data,!s.pair&&this.prefs.cinematic&&!this.reducedMotion.matches)
      this.input.feedback.impact(data)
      g.crashes.impact(data)
      g.cockpit.impact?.(data)
      if(data.penalty>0)hud.toast('Impact   +'+data.penalty+' s',1.45)
    }
    if(type==='recover'){
      this.input.feedback.stop()
      g.crashes.reset(s)
      g.trails.reset()
      g.leaves.reset()
      g.cockpit.repair?.()
      g.force=true
      this.fuga.say('Consertado','','',1.1)
    }
    if(type==='shiftLimit')hud.toast('Rápido demais pra essa marcha',1.18)
    if(type==='pilot')this.audio.cue(data?'confirm':'back')
    if(type==='split'&&!s.chasing)hud.toast(this.sectors.notice(s,this.trial,this.prefs.rival),3)
    if(type==='finish'){
      if(s.pair){this.menu.show('duoFinish');return}
      if(s.racing&&s.valid&&(!this.prefs.best||s.timing<this.prefs.best)){
        this.record=true;this.prefs.best=s.timing;this.save()
      }
      this.journey.finish(s)
      this.sectors.finish(s,this.trial,this.prefs.rival)
      this.trial.finish(s,this.record,!staging)
      this.menu.show('finish')
    }
  }
  measure(now,dt){
    const f=this.stats
    const teto=this.nivel.teto,target=Math.min(frameRates[this.prefs.frameLimit]||60,teto.hz)
    if(!this.prefs.quality&&this.prefs.dynamic){
      const {floor,maxScale}=this.plan,ordem=this.nivel.quadro(dt,target,this.autoScale<=floor+.03,this.autoScale>=maxScale-.03)
      if(ordem){
        this.quality() // o plano muda com o nível
        if(ordem!=='normal'){this.autoScale=ordem==='topo'?maxScale:this.plan.floor;this.quality()}
        this.resetStats()
        return
      }
    }
    if(!f.start){f.start=now;return}
    f.count++
    // Include every interval in displayed FPS. Use only normal frame
    // intervals to decide whether fewer shaded pixels would actually help.
    if(dt>0&&dt<.157){
      f.steady++;f.seconds+=dt
      if(dt*target>1.32)f.lag++
      if(dt*target<1.08)f.fast++
    }
    const elapsed=now-f.start
    if(elapsed<1160)return
    this.fps=1000*f.count/elapsed
    this.nivel.folgado(this.autoScale>=this.plan.maxScale-.03,this.fps,target)
    if(this.prefs.dynamic&&now>this.cooldown&&f.seconds>.59){
      const gpu=this.workTimer.cost(),volta=gpu?0:teto.janela(this.autoScale,this.fps)
      if(volta){
        // Encolher não trouxe quadro nenhum: devolve a imagem e só tenta de novo daqui a um bom tempo.
        this.autoScale=volta;this.quality()
        this.cooldown=now+(teto.hz===30?1500:45000)
        this.resetStats()
        return
      }
      const next=nextScale(this.autoScale,this.plan,f,target,gpu)
      if(next!==this.autoScale){
        this.cooldown=now+(next>this.autoScale?3390:1060)
        this.autoScale=next
        this.quality()
      }
    }
    this.resetStats()
  }
  frame(now){
    requestAnimationFrame(this.frame)
    if(document.hidden||this.lost||this.saving||this.trocando)return
    const s=this.state,g=this.game
    const seconds=this.last?(now-this.last)*.001:0
    this.last=now
    const input=this.input.read(now)
    // Na garagem quem desenha é o estúdio; a serra espera.
    if(this.menu.palco(now)){this.still=true;this.dirty=true;this.game.look.update(input,seconds,true,true);return}
    if(s.pair)this.duo.tickGate()
    if(g.look.update(input,seconds,!!this.menu.page,this.reducedMotion.matches))this.invalidate()
    const parked=!s.pair&&!s.time&&!s.started&&!s.autopilot&&s.rain<.01&&
      !input.brake&&!input.hand&&!input.throttle&&!input.turn
    const still=!!this.menu.page||parked||this.duo.locked||this.fuga.empe.matches
    if(this.still!==still){
      this.still=still
      if(still){this.nivel.teto.comeca();if(!this.prefs.quality&&this.prefs.dynamic)this.nivel.sobe()}
      this.dirty=true
      this.fps=0
      this.resetStats()
      this.quality()
    }
    if(!still){
      this.step+=clamp(seconds,0,.1)
      while(this.step>=TICK&&!s.finished){
        const budget=TICK/impactRate(s)
        if(this.step<budget)break
        this.step-=budget
        s.tick(input)
        this.input.feedback.sample(s,TICK)
        if(s.racing)this.trial.tick(s)
        if(s.wrecked&&s.wreckTime>wreckDuration)s.recover()
      }
            this.input.feedback.flush(now)
      if(s.racing&&!s.finished)this.trial.show(s,this.prefs.rival)
      const active=!!s.pair||s.wrecked||s.autopilot||Math.abs(s.vel)>.12||s.idle<1.6||(s.racing||s.competing)&&s.started
      if(!active&&!this.dirty&&now-this.lastDraw<65)return
      if(!this.pacer.present(now,frameRates[this.prefs.frameLimit],this.dirty||s.finished))return
      if(active)this.measure(now,(now-this.lastDraw)*.001)
      else{this.fps=0;this.resetStats()}
      this.audio.update(s)
      if(!this.hud.root.hidden){
        if(s.pair&&now>=this.hud.nextMap)this.hud.peer(this.duo.status())
        this.hud.update(s,now,this.fps)
      }
      this.fuga.update(s,now) // com o placar escondido (H) a sirene ainda precisa saber onde a polícia está
    }else{
      if(!this.menu.page&&this.dirty){
        this.audio.update(s)
        if(!this.hud.root.hidden){this.hud.update(s,now,0);this.fuga.update(s,now)}
      }
      this.hud.expire(now)
      if(this.menu.page&&this.nivel.teto.medindo(seconds)){this.desenhou=false;return}
      if(this.nivel.parado(this.desenhou&&seconds)){this.autoScale=this.plan.floor;this.quality()}
      this.desenhou=this.dirty||this.samples<8
      if(!this.dirty){
        if(!this.nivel.lento&&this.samples<stillSamples(this.menu.page==='photo'?this.menu.orbit:null))g.refine(s,this.samples++)
        return
      }
    }
    this.lastDraw=now
    this.dirty=false
    this.samples=1
    const measure=!still&&this.prefs.dynamic&&this.workTimer.begin()
    try{g.draw(s,s.time,this.menu.page?this.menu.orbit:null,still)}
    finally{if(measure)this.workTimer.end()}
  }
}

async function start(){
  const release=showPlates(loader)
  try{
    // O mapa que ficou escolhido na garagem já abre no carregamento.
    const guardado=new Guardado().d.mapa
    await escolheMapa(params.get('mapa')||(resumo(guardado)?guardado:PADRAO))
    const app=new Evasio();await app.prepare()
  }finally{release()}
}
export function launch(){return start().catch(fatal)}
