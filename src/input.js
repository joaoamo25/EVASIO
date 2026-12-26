import {clamp} from './route.js'
import {TouchDeck} from './touch.js'
import {Feedback} from './feedback.js'
import {Controle,BOTOES as B} from './controle.js'

const commands={
  Escape:'pause',KeyP:'pause',KeyH:'hud',KeyC:'camera',KeyV:'pilot',
  KeyM:'sound',KeyF:'full',KeyR:'recover',KeyX:'upshift',KeyZ:'downshift'
}
const directions={
  ArrowLeft:'left',ArrowRight:'right',ArrowUp:'throttle',ArrowDown:'brake',
  KeyW:'throttle',KeyS:'brake',KeyA:'left',KeyD:'right',Space:'hand',
  KeyQ:'lookLeft',KeyE:'lookRight',KeyB:'back',ShiftLeft:'boost',ShiftRight:'boost',KeyN:'boost'
}
const menuKeys=new Set(['Enter','NumpadEnter','Backspace','KeyT'])
// O que cada botão do controle faz com o carro andando. Os analógicos e gatilhos são lidos à parte.
const naCorrida={[B.start]:'pause',[B.select]:'pause',[B.y]:'camera',[B.b]:'recover'}

export class Input {
  constructor(app){
    this.app=app
    this.keys=new Set()
    this.deck=new TouchDeck(app.prefs)
    this.controle=new Controle()
    this.pad=null
    this.feedback=new Feedback()
    this.toque=globalThis.matchMedia?.('(pointer:coarse)')??{matches:false}
    // Quem está mandando agora: 'teclado', 'toque' ou 'controle'. As dicas da tela seguem isto.
    this.modo=this.toque.matches?'toque':'teclado'
    this.values={turn:0,throttle:0,brake:0,hand:0,boost:0,look:0,back:0}
    const unlock=()=>app.audio.start()
    addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||!app.ready||e.target?.closest?.('input,textarea,select,[contenteditable]'))return
      const code=e.code
      if(!(directions[code]||commands[code]||menuKeys.has(code)&&app.menu.page))return
      this.troca('teclado')
      e.preventDefault()
      if(!e.repeat)unlock()
      if(app.menu.page){
        if(!e.repeat||code.startsWith('Arrow'))app.menu.key(code)
      }else if(directions[code]){
        this.keys.add(code)
      }else if(!e.repeat)app.action(commands[code])
    })
    addEventListener('keyup',e=>this.keys.delete(e.code))
    addEventListener('pointerdown',e=>{
      if(!app.ready)return
      this.troca(e.pointerType==='touch'?'toque':'teclado')
      unlock()
      const target=e.target.closest?.('[data-hold]')
      if(target&&!app.menu.page){
        e.preventDefault()
        this.deck.begin(e,target)
      }
    })
    addEventListener('pointermove',e=>this.deck.move(e),{passive:true})
    for(const ev of ['pointerup','lostpointercapture','pointercancel'])addEventListener(ev,e=>this.deck.end(e.pointerId))
    addEventListener('resize',()=>this.deck.mede())
    addEventListener('blur',()=>this.clear())
    addEventListener('contextmenu',e=>{if(e.target.closest?.('#touch'))e.preventDefault()})
  }
  troca(modo){
    if(modo===this.modo)return
    this.modo=modo
    if(modo==='controle'){this.keys.clear();this.deck.clear()}
    this.app.menu?.trocouModo?.()
  }
  clear(){
    this.feedback.stop()
    this.keys.clear()
    this.deck.clear()
    this.controle.trava()
    this.values.turn=this.values.throttle=this.values.brake=this.values.hand=this.values.boost=this.values.look=this.values.back=0
  }
  // Entrou ou saiu um controle. Se ele era o volante, a fuga espera.
  ligou(pad,antes){
    const {app}=this
    if(pad&&!antes){this.troca('controle');app.menu.aviso('Controle ligado');return}
    if(pad||!antes)return
    this.feedback.attach(null)
    const dirigia=this.modo==='controle'
    if(dirigia)this.troca(this.toque.matches?'toque':'teclado')
    app.menu.aviso('Controle desligado')
    if(dirigia&&!app.menu.page&&app.state.chase&&!app.state.finished)app.menu.show('pause',{motivo:'O controle desligou. Ligue de novo ou siga no '+(this.modo==='toque'?'toque':'teclado')+'.'})
  }
  read(now=performance.now()){
    const {app,values:v,controle:c}=this
    v.turn=v.throttle=v.brake=v.hand=v.boost=v.look=v.back=0
    const apply=type=>{
      if(type==='left')v.turn--
      else if(type==='right')v.turn++
      else if(type==='lookLeft')v.look--
      else if(type==='lookRight')v.look++
      else if(type)v[type]=1
    }
    const antes=this.pad,nome=c.nome
    const pad=this.pad=c.ler(now)
    if(!!pad!==!!antes)this.ligou(pad,antes)
    else if(pad&&nome!==c.nome)app.menu.trocouModo()
    if(pad){
      if(c.novos.length||c.ativo)this.troca('controle')
      if(c.novos.length&&app.audio.ac?.state!=='running')app.audio.start()
      if(app.menu.page)app.menu.controle(c,now)
      else{
        const b=c.b,e=c.e,manual=!!app.prefs.gearbox
        for(const i of c.novos){
          const nome=naCorrida[i]||manual&&(i===B.lb?'downshift':i===B.rb?'upshift':'')
          if(nome)app.action(nome)
          if(app.menu.page)break
        }
        if(!app.menu.page){
          v.turn=e[0]||b[B.direita]-b[B.esquerda]
          v.throttle=b[B.rt];v.brake=b[B.lt];v.hand=b[B.a];v.boost=b[B.x]
          v.look=e[2]
          v.back=!manual&&b[B.rb]>.49||e[3]>.69?1:0
        }
      }
    }
    this.feedback.attach(app.prefs.vibra&&this.modo==='controle'&&!app.menu.page?pad:null)
    for(const code of this.keys)apply(directions[code])
    this.deck.read(v)
    v.turn=clamp(v.turn,-1,1)
    v.look=clamp(v.look,-1,1)
    return v
  }
}
