// As telas da FUGA: abertura, garagem, mapas, ajustes, pausa e fim, mais o placar da corrida.
// As regras ficam em chase.js, os carros e mapas em garagem.js, o carro em 3D em estudio.js, os botões em controle.js.
import './fuga.css'
import {asset} from './asset.js'
import {clamp} from './route.js'
import {GOAL,stage} from './chase.js'
import {mapaAtual} from './mapas/index.js'
import {wave} from './viatura.js'
import {profiles} from './fidelity.js'
import {BOTOES as B,LICOES,Licao,botaoDe,esquece,glifo} from './controle.js'
import {CARROS,MAPAS,Guardado,achaCarro,achaMapa} from './garagem.js'
import {Estudio} from './estudio.js'
import {Sirene} from './sirene.js'
import {compartilha,desafio} from './desafio.js'
import {enquadra} from './enquadra.js'

const mmss=t=>{const s=Math.max(0,t);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
const dec=t=>{const x=Math.round(t*10);return Math.floor(x/600)+':'+((x%600)/10).toFixed(1).padStart(4,'0').replace('.',',')} // 119,97 é 2:00,0, não 1:60,0
const el=(tag,cls,html='')=>{const n=document.createElement(tag);if(cls)n.className=cls;n.innerHTML=html;return n}
const finais={
  get fuga(){return ['Escapou',mapaAtual.textos.fugiu]},
  preso:['Preso','Ficou parado com a polícia em cima.'],
  destruido:['Acabou o carro','Bateu demais. Passe raspando, não por dentro.'],
  get fechou(){return [mapaAtual.textos.fechou.replace(/\.$/,''),'Faltou velocidade. Use o turbo nas retas.']}
}
const qualidades=['Automática','Leve','Média','Alta','Muito alta','Máxima']
const COTA='<div class="cota" aria-hidden="true"><i></i><span>ESCALA 1:1</span><i></i></div>'
const ASSINA='<div class="assina"><b>ESCALA 1:1</b><span>@joao.escala1p1</span></div>'
const cadeado='<svg class="cadeado" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 11h14v10H5zM8 11V7.5a4 4 0 0 1 8 0V11"/></svg>'
const orbitas={
  inicio:{azimuth:2.83,pitch:.085,radius:7.4,height:.9,fov:42,shift:.22},
  fim:{azimuth:.42,pitch:.2,radius:7.4,height:.9,fov:44,shift:.2}, // dentro da pista: fora dela as placas e a mureta entram na frente
  pause:{azimuth:.137,pitch:.246,radius:6.4,height:.966,fov:44,shift:.2}
}

export class Fuga{
  constructor(app){
    this.app=app
    this.page=null
    this.orbit=null
    this.guardado=new Guardado()
    this.pilha=[]
    const r=this.root=el('div');r.id='painel';r.hidden=true
    const n=this.nota=el('div');n.id='aviso';n.setAttribute('role','status')
    document.body.append(r,n)
    r.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)this.act(b.dataset.a,b)})
    r.addEventListener('focusin',e=>{r.querySelector('.foco')?.classList.remove('foco');e.target.closest('[data-a],a')?.classList.add('foco')})
    this.gestos(r)
    const h=this.hud=el('div');h.id='fuga'
    h.innerHTML=`<div class="edge l"></div><div class="edge r"></div>
      <div class="stars">${'<i></i>'.repeat(5)}</div>
      <div class="clock"><b></b><div class="road"><i></i><s></s><em></em></div><small><span class="falta"></span><span class="saida">saída</span></small></div>
      <div class="say"></div><div class="cerco"><b></b><span>Acelera, estão te cercando</span></div>
      <div class="dicas"></div>
      <div class="bars"><div class="bar turbo"><span><span>Turbo</span><span class="tc" data-tecla="turbo"></span></span><div><i></i></div></div><div class="bar vida"><span><span>Carro</span></span><div><i></i></div></div></div>
      <div class="gira">Vire o celular<br>pra fugir</div>`
    app.hud.root.append(h)
    const q=s=>h.querySelector(s)
    this.ui={clock:q('.clock'),time:q('.clock b'),road:q('.road i'),marcas:q('.road s'),dot:q('.road em'),left:q('.falta'),saida:q('.saida'),stars:[...h.querySelectorAll('.stars i')],say:q('.say'),cerco:q('.cerco'),count:q('.cerco b'),turbo:q('.turbo'),fuel:q('.turbo i'),vida:q('.vida'),hp:q('.vida i'),l:q('.edge.l'),r:q('.edge.r'),dicas:q('.dicas')}
    this.nitro=app.hud.root.querySelector('.nitro')
    this.last={}
    // Celular em pé pede pra virar: a fuga pausa na hora e só anda deitada.
    this.empe=matchMedia('(pointer:coarse) and (orientation:portrait)')
    this.empe.addEventListener?.('change',()=>{
      const s=app.state
      if(this.page||!app.ready)return
      if(this.empe.matches&&s.started&&!s.finished)this.show('pause')
      else{app.clearInput();app.audio.paused?.(this.empe.matches)}
      app.invalidate()
    })
    this.trocouModo()
  }
  // O nome da saída e as marcas de bloqueio na régua mudam com o mapa.
  novoMapa(){
    this.last={}
    this.hud.querySelector('.saida').textContent=mapaAtual.textos.saida
    if(this.page)this.build(true)
  }
  // ---- quem está jogando: teclado, toque ou controle. Toda tecla desenhada na tela segue isto.
  get modo(){return this.app.input?.modo||'teclado'}
  t(acao){return `<span class="tc" data-tecla="${acao}">${glifo(acao,this.modo,this.app.input?.controle.marca)}</span>`}
  trocouModo(){
    const {modo}=this,marca=this.app.input?.controle.marca
    this.root.dataset.modo=modo
    this.app.hud.root.classList.toggle('comControle',modo==='controle')
    this.app.hud.modo=modo;this.app.hud.marca=marca
    for(const n of [this.root,this.app.hud.root])for(const k of n.querySelectorAll('[data-tecla]'))k.innerHTML=glifo(k.dataset.tecla,modo,marca)
    if(!this.page)this.ensinaTeclas(5)
    else if(['como','ajustes','garagem'].includes(this.page))this.build(true)
  }
  aviso(texto,tempo=2.6){
    this.nota.textContent=texto;this.nota.classList.add('in')
    clearTimeout(this.notaFim);this.notaFim=setTimeout(()=>this.nota.classList.remove('in'),tempo*1000)
  }
  // Tira de teclas no começo da corrida. Depois de três fugas a pessoa já sabe.
  ensinaTeclas(tempo){
    const m=this.modo,d=this.ui.dicas
    if(m==='toque'||!this.app.state?.chase){d.classList.remove('in');return}
    const lista=[['vira','Vira'],['acelera','Acelera'],['freia','Freia'],['turbo','Turbo'],['mao','Freio de mão'],['atras','Olha pra trás']]
    d.innerHTML=lista.map(([a,n])=>`<span>${this.t(a)}${n}</span>`).join('')
    d.classList.add('in');this.dicasFim=performance.now()+tempo*1000
  }
  // ---- mesma interface que o jogo original espera do menu
  show(name,{motivo='',volta=false}={}){
    const {app}=this,s=app.state
    if(name==='photo'||name==='settings'||name==='lobby')name='pause'
    // Corrida acabada não tem o que continuar: quem pausa no segundo antes do placar cai direto nele.
    if(name==='finish'||name==='pause'&&s.finished)name='fim'
    if(volta||orbitas[name])this.pilha.length=volta?this.pilha.length:0
    else if(this.page&&this.page!==name)this.pilha.push(this.page)
    if(this.page==='garagem'&&name!=='garagem')this.estudio?.solta()
    this.page=name;this.motivo=motivo
    clearInterval(this.blink)
    if(name==='inicio'&&!s.chase.cops.length)stage(s)
    if(name==='inicio'||name==='fim')this.blink=setInterval(()=>{if(document.hidden)return;s.chase.clock=performance.now()/1000;app.invalidate()},70)
    app.clearInput()
    app.audio.paused?.(true)
    if(orbitas[name])this.orbit=name==='inicio'?{...orbitas.inicio}:enquadra(s,{...orbitas[name]},name==='fim')
    app.hud.root.classList.add('parado')
    this.hud.style.visibility='hidden'
    if(name==='garagem')this.abreGaragem()
    if(name==='mapas')this.vendoMapa=this.guardado.d.mapa
    if(name==='ensina')this.licao=new Licao(app.input.controle)
    this.root.hidden=false
    this.build()
    app.game.force=true
    app.invalidate()
  }
  close(){
    clearInterval(this.blink)
    if(!this.page)return
    if(this.page==='garagem')this.estudio?.solta()
    this.page=null
    this.orbit=null
    this.pilha.length=0
    this.root.hidden=true
    this.hud.style.visibility=''
    this.app.hud.root.classList.remove('parado')
    this.app.audio.paused?.(this.empe.matches)
    this.app.clearInput()
    this.app.game.force=true
    this.app.invalidate()
  }
  volta(){
    if(this.page==='pause')return this.close()
    if(this.page==='inicio')return
    if(this.page==='fim')return this.act('inicio')
    if(this.page==='mapas'&&this.guardado.aberto(this.vendoMapa)){this.guardado.d.mapa=this.vendoMapa;this.guardado.d.treino=false;this.guardado.salva()}
    this.show(this.pilha.pop()||'inicio',{volta:true})
  }
  // ---- montagem das telas
  linha(a,nome,valor=''){return `<button data-a="${a}"><span>${nome}</span>${valor?`<em>${valor}</em>`:''}</button>`}
  opcao(a,nome,valor){return `<button data-a="${a}" data-opcao><span>${nome}</span><em><u>‹</u>${valor}<u>›</u></em></button>`}
  pe(...dicas){
    return `<footer class="pe"><div>${dicas.map(([a,n,acao])=>acao?`<button class="dica" tabindex="-1" data-fora data-a="${acao}">${this.t(a)}${n}</button>`:`<span class="dica so">${this.t(a)}${n}</span>`).join('')}</div>${ASSINA}</footer>`
  }
  build(mesmoFoco=false){
    const {app}=this,p=app.prefs,s=app.state,c=s.chase,g=this.guardado,r=this.root
    const antes=mesmoFoco&&r.querySelector('.foco')?.dataset.a
    r.className='p-'+this.page
    const treino=g.d.treino?' · treino':'',conf=['confirma','Confirmar'],volta=['volta','Voltar','volta']
    if(this.page==='inicio')r.innerHTML=`<section class="capa"><div class="marca"><h1>EVASIO</h1>${COTA}</div><p>Cruze a estrada antes de a polícia fechar tudo.</p>
      <nav class="lista">${this.linha('fugir','Fugir',g.melhor(g.d.mapa)?'Recorde '+dec(g.melhor(g.d.mapa)):'').replace('<button','<button class="forte"')}${this.linha('garagem','Garagem',g.carro.nome)}${this.linha('mapas','Mapa',g.mapa.nome+treino)}${this.linha('como','Como jogar')}${this.linha('ajustes','Ajustes')}</nav></section>${this.pe(['lista','Escolher'],conf)}`
    if(this.page==='pause')r.innerHTML=`<section><h1 class="menor">Pausado</h1><p>${this.motivo||g.mapa.nome+treino+', '+g.carro.nome}</p>
      <nav class="lista">${this.linha('continuar','Continuar').replace('<button','<button class="forte"')}${this.linha('denovo','Recomeçar')}${this.linha('como','Como jogar')}${this.linha('ajustes','Ajustes')}${this.linha('inicio','Sair da corrida')}</nav></section>${this.pe(['lista','Escolher'],conf,['volta','Continuar','continuar'])}`
    if(this.page==='como')r.innerHTML=`<section class="larga"><h1 class="menor">Como jogar</h1>
      <ul><li>Chegue ao fim da estrada antes do tempo acabar.</li><li>Passe raspando nos carros pra encher o turbo.</li><li>Parou cercado por 3 segundos, foi preso.</li><li>Bateu demais, acabou o carro.</li></ul>
      ${this.modo==='toque'?'<p class="fino">Polegar esquerdo dirige, direito acelera e freia. O botão amarelo solta o turbo. Também dá pra ligar um controle no celular.</p>'
        :`<div class="mapaTeclas">${[['vira','Vira'],['acelera','Acelera'],['freia','Freia e dá ré'],['turbo','Turbo'],['mao','Freio de mão'],['atras','Olha pra trás'],['camera','Troca a câmera'],['conserta','Conserta o carro parado'],['pausa','Pausa']].map(([a,n])=>`<span>${this.t(a)}<b>${n}</b></span>`).join('')}</div>`}
      <nav><button class="forte" data-a="volta">Entendi</button></nav></section>${this.pe(volta)}`
    if(this.page==='ajustes'){
      const pad=app.input.pad,ens=pad&&app.input.controle.meus[pad.id]
      r.innerHTML=`<section><h1 class="menor">Ajustes</h1><nav class="lista">${this.opcao('qualidade','Imagem',qualidades[p.quality]||'Automática')}${this.opcao('som','Som',p.muted?'Desligado':'Ligado')}${this.opcao('vibra','Vibração do controle',p.vibra?'Ligada':'Desligada')}${pad?this.linha('ensina','Ensinar os botões do controle')+(ens?this.linha('esquece','Voltar os botões de fábrica'):''):`<div class="nada"><span>Controle</span><em>Ligue por cabo ou Bluetooth e aperte um botão</em></div>`}</nav>
      <div class="fonte"><a href="${asset('./LICENCAS.txt')}" target="_blank">Licenças</a></div></section>${this.pe(['lista','Escolher'],['navega','Mudar'],volta)}`
    }
    if(this.page==='ensina')this.telaEnsina()
    if(this.page==='fim'){
      const [titulo,frase]=finais[c.ending]||finais.preso,win=c.ending==='fuga',f=this.feito,abriu=f?.abriu
      r.innerHTML=`<section class="larga"><div class="marca"><h1 class="menor">${titulo}</h1>${COTA}</div><p>${f?.recorde?'Novo recorde. ':''}${frase}${s.treino?' Treino não conta recorde.':''}</p>
        ${abriu?`<p class="abriu">Mapa novo aberto: <b>${abriu.nome}</b>, ${abriu.lugar}.</p>`:''}
        <div class="placar"><div><b>${win?dec(c.time):(s.d/1000).toFixed(1).replace('.',',')}</b>${win?'tempo':'km de '+((c.goal||GOAL)/1000).toFixed(1).replace('.',',')}</div><div><b>${c.near}</b>${c.near===1?'fino':'finos'}</div><div><b>${c.downed}</b>${c.downed===1?'viatura fora':'viaturas fora'}</div><div><b>${Math.round(s.peak)}</b>km/h de pico</div></div>
        <nav>${abriu?`<button class="forte" data-a="proximo">Ir pra ${abriu.nome}</button>`:''}<button class="${abriu?'':'forte'}" data-a="denovo">${win?'Fugir de novo':'Tentar de novo'}</button><button data-a="desafiar">Desafiar um amigo</button><button data-a="mapas">Mapas</button><button data-a="garagem">Garagem</button></nav><div class="copia" hidden></div></section>${this.pe(conf,['volta','Tela inicial','inicio'])}`
    }
    if(this.page==='garagem')this.telaGaragem()
    if(this.page==='mapas')this.telaMapas()
    const alvo=(antes&&r.querySelector(`[data-a="${antes}"]`))||r.querySelector('.forte')||r.querySelector('nav button')
    this.foca(alvo)
  }
  foca(n){
    if(!n)return
    this.root.querySelector('.foco')?.classList.remove('foco')
    n.focus({preventScroll:true});n.classList.add('foco')
  }
  // ---- garagem
  abreGaragem(){
    const g=this.guardado
    this.vendo={carro:g.d.carro,cor:g.d.cores[g.d.carro]??0}
    const e=this.estudio??=new Estudio(this.app.game)
    e.onTroca=(id,m)=>{if(this.page==='garagem'&&id===this.vendo.carro)this.medidas(m)}
    document.fonts?.load?.('400 40px Michroma').then(()=>{if(e.motor)e.escreve()}).catch(()=>{})
  }
  telaGaragem(){
    const c=achaCarro(this.vendo.carro),barra=(n,v)=>`<div><dt>${n}</dt><dd class="regua" style="--v:${v*10}%"><i></i></dd></div>`
    this.root.innerHTML=`<div class="ident"><h2>${c.nome}</h2><p>${c.linha}</p>
      <dl class="barras">${barra('Velocidade',c.barras.velocidade)}${barra('Aderência',c.barras.aderencia)}${barra('Resistência',c.barras.resistencia)}</dl>
      <p class="casa">Feito pra <b>${achaMapa(c.mapa).nome}</b><span class="mm"></span></p></div>
      <div class="cabine"><div class="cores" role="group" aria-label="Cor">${c.cores.map((k,i)=>`<button data-a="cor:${i}" class="${i===this.vendo.cor?'on':''}" title="${k.nome}" aria-label="${k.nome}" style="--c:${k.hex};--c2:${k.segunda||k.hex}"></button>`).join('')}<span class="corNome">${c.cores[this.vendo.cor].nome}</span></div>
      <button class="forte" data-a="escolhe">Escolher</button></div>
      <div class="troca"><button data-a="carro:-1" data-fora tabindex="-1" aria-label="Carro anterior">${this.modo==='controle'?this.t('anterior'):'‹'}</button><div class="nomes">${CARROS.map(k=>`<button data-fora tabindex="-1" data-a="carro=${k.id}" class="${k.id===c.id?'on':''}">${k.curto}</button>`).join('')}</div><button data-a="carro:1" data-fora tabindex="-1" aria-label="Próximo carro">${this.modo==='controle'?this.t('proximo'):'›'}</button></div>
      ${this.pe(['navega','Carro'],['lista','Cor'],['confirma','Escolher','escolhe'],['volta','Voltar','volta'])}`
    this.root.querySelector('.nomes .on')?.scrollIntoView?.({inline:'center',block:'nearest'})
    this.mostraCarro()
  }
  async mostraCarro(){
    const e=this.estudio,{carro,cor}=this.vendo,c=achaCarro(carro)
    if(e.id===carro&&!e.troca){e.pinta(c.cores[cor]);if(e.medidas)this.medidas(e.medidas);return}
    this.root.classList.add('carregando')
    try{if(await e.mostra(carro,c.cores[cor]))this.root.classList.remove('carregando')}
    catch(erro){
      console.warn(erro)
      if(this.page!=='garagem'||this.vendo.carro!==carro)return
      this.root.classList.remove('carregando')
      this.aviso('Não deu pra carregar o '+c.nome+'. Tente de novo daqui a pouco.',4)
      if(e.id&&e.id!==carro){this.vendo={carro:e.id,cor:this.guardado.d.cores[e.id]??0};this.build()}
    }
  }
  medidas(m){const n=this.root.querySelector('.mm');if(n)n.textContent=[m.comprimento,m.largura,m.altura].map(v=>String(v).replace(/(\d)(\d{3})$/,'$1 $2')).join(' × ')+' mm'}
  trocaCarro(passo){
    const i=CARROS.findIndex(c=>c.id===this.vendo.carro),c=CARROS[(i+passo+CARROS.length)%CARROS.length]
    this.vendo={carro:c.id,cor:this.guardado.d.cores[c.id]??0}
    this.app.audio.cue('tap');this.app.audio.toque(c.id);this.build()
  }
  trocaCor(passo){
    const n=achaCarro(this.vendo.carro).cores.length
    this.vendo.cor=(this.vendo.cor+passo+n)%n
    this.app.audio.cue('tap');this.build()
  }
  // Arrastar gira o carro. Puxão rápido para o lado troca de carro.
  gestos(r){
    let g=null
    r.addEventListener('pointerdown',e=>{
      if(e.target.closest('button,a,textarea'))return
      if(this.page==='garagem'||this.page==='mapas')g={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()}
    })
    addEventListener('pointermove',e=>{
      if(!g||e.pointerId!==g.id)return
      if(this.page==='garagem')this.estudio?.arrasta(e.clientX-g.x,e.clientY-g.y)
      g.x=e.clientX;g.y=e.clientY
    },{passive:true})
    const solta=e=>{
      if(!g||e.pointerId!==g.id)return
      const dx=e.clientX-g.x0,dy=e.clientY-g.y0,dt=performance.now()-g.t;g=null
      if(e.type==='pointerup'&&dt<260&&Math.abs(dx)>56&&Math.abs(dx)>2*Math.abs(dy)){if(this.page==='garagem')this.trocaCarro(dx<0?1:-1);if(this.page==='mapas')this.trocaMapa(dx<0?1:-1)}
    }
    addEventListener('pointerup',solta);addEventListener('pointercancel',solta)
  }
  // Chamado a cada quadro pelo jogo. Devolve true quando a casa cuida da tela e a serra não precisa ser desenhada.
  palco(agora){
    if(this.page==='mapas')return true
    if(this.page!=='garagem'||!this.estudio)return false
    const w=innerWidth,h=innerHeight,deitado=w>h*1.15
    this.estudio.desvio=deitado?.115:0;this.estudio.sobe=deitado?.045:.02
    this.estudio.desenha(agora)
    return true
  }
  // ---- mapas
  telaMapas(){
    const g=this.guardado,m=achaMapa(this.vendoMapa),i=MAPAS.indexOf(m),aberto=g.aberto(m.id),f=g.fugas(m.id)
    this.root.innerHTML=`${MAPAS.map(k=>`<img class="fundo ${k===m?'on':''}" alt="" src="${asset('./arte/cartao_'+k.arte+'.webp')}">`).join('')}
      <div class="ident"><h2>${m.nome}</h2><p class="lugar">${m.lugar}</p><p>${m.linha}</p>
      <dl class="barras"><div><dt>Dificuldade</dt><dd class="regua cinco" style="--v:${(i+1)*20}%"><i></i></dd></div></dl>
      <p class="casa">${aberto?(f?`Melhor tempo <b>${dec(g.melhor(m.id))}</b>`:'Você ainda não escapou daqui.'):`${cadeado}Escape de <b>${MAPAS[i-1].nome}</b> pra abrir.`}</p>
      <nav>${aberto?'<button class="forte" data-a="correr">Fugir aqui</button>':''}<button class="${aberto?'':'forte'}" data-a="treinar">Treinar</button></nav></div>
      <div class="cartoes">${MAPAS.map((k,n)=>`<button data-fora tabindex="-1" data-a="mapa=${k.id}" class="${k===m?'on':''} ${g.aberto(k.id)?'':'preso'}" style="background-image:url(${asset('./arte/cartao_'+k.arte+'_em_pe.webp')})"><b><i>${n+1}</i>${k.nome}</b>${g.aberto(k.id)?'':cadeado}</button>`).join('')}</div>
      ${this.pe(['navega','Mapa'],['confirma',aberto?'Fugir':'Treinar',aberto?'correr':'treinar'],...(aberto?[['treino','Treinar','treinar']]:[]),['volta','Voltar','volta'])}`
  }
  trocaMapa(passo){
    const i=MAPAS.findIndex(m=>m.id===this.vendoMapa),k=clamp(i+passo,0,MAPAS.length-1)
    if(k===i)return
    this.vendoMapa=MAPAS[k].id;this.app.audio.cue('tap');this.build()
  }
  // ---- ensinar um controle desconhecido
  telaEnsina(){
    const [,nome,extra]=LICOES[this.licao.i]||['','','']
    this.root.innerHTML=`<section class="larga"><h1 class="menor">Ensinar os botões</h1><p>Aperte no controle o que você quer usar para:</p><div class="licao"><b>${nome}</b>${extra?`<span>${extra}</span>`:''}</div>
      <div class="passos">${LICOES.map((_,i)=>`<i class="${i<this.licao.i?'foi':i===this.licao.i?'on':''}"></i>`).join('')}</div>
      <nav><button data-a="pula">Pular este</button><button data-a="volta">Cancelar</button></nav></section>${this.pe()}`
  }
  avancaLicao(){if(this.licao.fim){this.aviso('Controle pronto');this.app.input.controle.passo();this.volta()}else this.build()}
  // ---- comandos: teclado, controle e ponteiro chegam todos aqui
  key(code){
    const seta={ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]}[code]
    if(seta)return this.mover(...seta)
    if(code==='Enter'||code==='NumpadEnter'||code==='Space')this.ativa()
    if(code==='Escape'||code==='Backspace')this.volta()
    if(code==='KeyR'&&(this.page==='pause'||this.page==='fim'))this.act('denovo')
    if(code==='KeyT'&&this.page==='mapas')this.act('treinar')
    if(code==='KeyM')this.act('som')
  }
  controle(c,agora){
    if(this.page==='ensina'){if(this.licao.ouve())this.avancaLicao();return}
    const sim=B[botaoDe('confirma',c.marca)],nao=B[botaoDe('volta',c.marca)]
    const d=c.passo(agora)
    if(d)this.mover(d===2?1:d===4?-1:0,d===3?1:d===1?-1:0)
    if(this.page==='garagem')this.estudio?.empurra(c.e[2],c.e[3],.016)
    for(const i of c.novos){
      const pagina=this.page
      if(i===sim)this.ativa()
      else if(i===nao)this.volta()
      else if(i===B.start){if(pagina==='pause')this.close();else if(pagina==='inicio')this.act('fugir');else if(pagina==='fim')this.act('denovo')}
      else if(i===B.x&&pagina==='mapas')this.act('treinar')
      else if(pagina==='garagem'&&(i===B.lb||i===B.rb))this.trocaCarro(i===B.rb?1:-1)
      else if(pagina==='mapas'&&(i===B.lb||i===B.rb))this.trocaMapa(i===B.rb?1:-1)
      if(this.page!==pagina)break
    }
  }
  // Enter e o botão de confirmar valem para o que está em foco, seja o que for.
  ativa(){
    const n=document.activeElement,meu=n&&this.root.contains(n)&&n.matches('button,a')?n:this.root.querySelector('.foco')||this.root.querySelector('.forte')
    meu?.click()
  }
  mover(x,y){
    if(this.page==='garagem')return x?this.trocaCarro(x):this.trocaCor(y)
    if(this.page==='mapas'&&x)return this.trocaMapa(x)
    if(this.page==='ensina')return
    const todos=[...this.root.querySelectorAll('[data-a]:not([data-fora]),section a')].filter(n=>n.offsetParent!==null)
    const eu=todos.find(n=>n===document.activeElement)||todos.find(n=>n.classList.contains('foco'))
    if(!eu)return this.foca(this.root.querySelector('.forte')||todos[0])
    if(x&&'opcao' in eu.dataset)return this.act(eu.dataset.a,eu,x)
    const a=eu.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2
    let melhor=null,nota=1e9
    for(const n of todos){
      if(n===eu)continue
      const b=n.getBoundingClientRect(),dx=b.left+b.width/2-ax,dy=b.top+b.height/2-ay
      const frente=x?dx*x:dy*y,lado=x?Math.abs(dy):Math.max(0,Math.abs(dx)-(a.width+b.width)/2)
      if(frente<(x?a.width*.3:a.height*.4))continue
      if(frente+lado*2.5<nota){nota=frente+lado*2.5;melhor=n}
    }
    // Lista dá a volta: do último para o primeiro.
    if(!melhor&&y)melhor=y>0?todos[0]:todos[todos.length-1]
    if(melhor&&melhor!==eu){this.foca(melhor);this.app.audio.cue('tap')}
  }
  async larga(){
    const {app}=this,g=this.guardado
    if(this.ocupado)return
    this.ocupado=true
    this.cheia()
    this.root.classList.add('carregando')
    try{
      try{app.audio.start()}catch(e){console.warn(e)} // sem som também se foge
      await app.aoEscolher(g.d.mapa,g.d.carro)
      app.state.treino=g.d.treino
      app.state.dupla={carro:g.carro.nome,mapa:g.mapa.nome} // o placar pode ser lido depois de mexer na garagem
      g.d.corridas++;g.salva()
      app.restart()
    }catch(e){console.warn(e);this.aviso('Não deu pra carregar a corrida. Confira a internet e tente de novo.',5)}
    finally{this.ocupado=false;this.root.classList.remove('carregando')}
  }
  async act(a,botao,passo=1){
    const {app}=this,p=app.prefs,g=this.guardado
    if(!a)return
    if(a.startsWith('carro:'))return this.trocaCarro(+a.slice(6))
    if(a.startsWith('carro=')){const id=a.slice(6);if(id!==this.vendo.carro){this.vendo={carro:id,cor:g.d.cores[id]??0};app.audio.toque(id);this.build()}return}
    if(a.startsWith('cor:')){this.vendo.cor=+a.slice(4);return this.build()}
    if(a.startsWith('mapa=')){this.vendoMapa=a.slice(5);return this.build()}
    if(a==='fugir'||a==='denovo')this.larga()
    if(a==='continuar')this.close()
    if(a==='volta')this.volta()
    if(['garagem','mapas','ajustes','como','ensina'].includes(a))this.show(a)
    if(a==='inicio')app.restart(true)
    if(a==='escolhe'){
      const {carro,cor}=this.vendo
      if(this.root.classList.contains('carregando')||this.estudio.id!==carro&&!this.estudio.troca)return
      g.d.carro=carro;g.d.cores[carro]=cor;g.salva()
      app.audio.cue('confirm');app.audio.toque(carro)
      try{await app.veste()}catch(e){console.warn(e);this.aviso('Não deu pra carregar este carro.')}
      if(this.page==='garagem')this.volta()
    }
    if(a==='correr'||a==='treinar'){
      const livre=g.aberto(this.vendoMapa)
      if(a==='correr'&&!livre)return
      g.d.mapa=this.vendoMapa;g.d.treino=a==='treinar';g.salva();this.larga()
    }
    if(a==='proximo'&&this.feito?.abriu){g.d.mapa=this.feito.abriu.id;g.d.treino=false;g.salva();this.larga()}
    if(a==='som'){p.muted=!p.muted;app.applyPrefs();if(this.page==='ajustes')this.build(true);else this.aviso(p.muted?'Som desligado':'Som ligado',1.4)}
    if(a==='vibra'){p.vibra=!p.vibra;app.applyPrefs();this.build(true)}
    if(a==='qualidade'){p.quality=(p.quality+passo+profiles.length)%profiles.length;app.applyPrefs();app.game.force=true;this.build(true)}
    if(a==='pula'){this.licao.pula();this.avancaLicao()}
    if(a==='esquece'){esquece(app.input.controle);this.aviso('Botões de fábrica');this.build()}
    if(a==='desafiar')this.desafia(botao)
  }
  // Compartilhar de verdade quando o aparelho deixa; senão copia; senão mostra o texto para a pessoa copiar.
  async desafia(botao){
    const c=this.app.state.chase,texto=desafio({escapou:c.ending==='fuga',tempo:dec(c.time),finos:c.near,km:(this.app.state.d/1000).toFixed(1).replace('.',','),...this.app.state.dupla})
    const deu=await compartilha(texto)
    const b=botao?.isConnected?botao:this.root.querySelector('[data-a=desafiar]')
    if(deu==='copiou'&&b)b.textContent='Copiado, é só colar'
    if(deu==='mostra'){
      const n=this.root.querySelector('.copia');if(!n)return
      n.hidden=false;n.innerHTML='<label>Segure no texto e copie:<textarea readonly rows="3"></textarea></label>'
      const t=n.querySelector('textarea');t.value=texto;t.select()
    }
  }
  // No celular o jogo pede a tela toda, deitada. Onde o navegador não deixa, segue normal.
  async cheia(){
    if(!matchMedia('(pointer:coarse)').matches||document.fullscreenElement)return
    try{await document.documentElement.requestFullscreen?.({navigationUI:'hide'});await screen.orientation?.lock?.('landscape')}catch{}
  }
  // ---- corrida
  begin(){
    this.last={};this.feito=null;this.sayUntil=0;this.ui.say.classList.remove('in');this.siren?.quiet();clearTimeout(this.wait)
    this.ui.dicas.classList.remove('in')
    // Tamanho da fuga e bloqueios vêm da corrida, não daqui: cada mapa tem os seus.
    const c=this.app.state.chase
    this.ui.marcas.innerHTML=c.blocks.map(b=>`<u style="left:${(b.d/(c.goal||GOAL)*100).toFixed(1)}%"></u>`).join('')
    if(this.guardado.d.corridas<=3)this.ensinaTeclas(9)
  }
  say(text,small='',tone='',time=1.35){
    const n=this.ui.say
    n.className='say in '+tone
    n.innerHTML=text+(small?`<small>${small}</small>`:'')
    this.sayUntil=performance.now()+time*1000
  }
  event(data){
    const t=data.type,sente=this.app.input.feedback
    if(t==='sirene')this.say('Polícia','Não deixa encostar','mau',2)
    if(t==='estrela')this.say(['','','Chegou reforço','Estão batendo','Vão te fechar','Fecharam o cerco'][data.estrelas]||'Reforço','','mau',1.9)
    if(t==='bloqueio')this.say('Bloqueio à frente',data.lado<0?'Passa pela direita':'Passa pela esquerda','mau',2.8)
    if(t==='derrubou'){this.say('Viatura fora','+35% de turbo','bom',1.7);sente.toque(.5)}
    if(t==='turbo')sente.toque(.34)
    if(t==='fino'){this.say(data.contra?'Raspou na contramão':'Raspou',(data.combo>1?data.combo+' seguidos, ':'')+'+'+Math.round(data.ganho*100)+'% de turbo','bom',1.05);sente.toque(.26)}
  }
  finish(s){
    const c=s.chase
    this.feito=c.ending==='fuga'&&!s.treino?this.guardado.escapou(this.guardado.d.mapa,c.time):null
    this.siren?.quiet()
    clearTimeout(this.wait)
    this.say(finais[c.ending][0],'',c.ending==='fuga'?'bom':'mau',2)
    this.wait=setTimeout(()=>{if(s.finished&&!this.page)this.show('fim')},c.ending==='destruido'?900:1300)
  }
  update(s,now){
    const c=s.chase,u=this.ui,l=this.last
    if(!c)return
    const set=(k,v,f)=>{if(l[k]!==v){l[k]=v;f(v)}}
    set('time',mmss(Math.ceil(c.left)),v=>u.time.textContent=v)
    set('late',c.left<30,v=>u.clock.classList.toggle('late',v))
    const meta=c.goal||GOAL,f=clamp(s.d/meta,0,1)
    u.road.style.width=u.dot.style.left=(f*100).toFixed(2)+'%'
    set('left',((meta-s.d)/1000).toFixed(1).replace('.',',')+' km',v=>u.left.textContent=v)
    set('treino',s.treino?'treino':mapaAtual.textos.saida,v=>u.saida.textContent=v)
    set('stars',c.stars,v=>u.stars.forEach((n,i)=>n.classList.toggle('on',i<v)))
    u.fuel.style.transform='scaleX('+c.turbo.toFixed(3)+')'
    u.hp.style.transform='scaleX('+(c.hp/100).toFixed(3)+')'
    set('on',c.boosting,v=>u.turbo.classList.toggle('on',v))
    set('low',c.hp<35,v=>u.vida.classList.toggle('low',v))
    set('empty',c.turbo<.04,v=>this.nitro?.classList.toggle('vazio',v))
    set('cerco',c.caught>.35,v=>u.cerco.classList.toggle('in',v))
    if(c.caught>.35)set('count',Math.max(.1,3-c.caught).toFixed(1).replace('.',','),v=>u.count.textContent=v)
    if(this.sayUntil&&now>this.sayUntil){u.say.classList.remove('in');this.sayUntil=0}
    if(this.dicasFim&&now>this.dicasFim){u.dicas.classList.remove('in');this.dicasFim=0}
    // Giroflex de quem está logo atrás entra pela borda da tela.
    let red=0,blue=0,near=99
    for(const t of c.cops){
      if(!t.active||t.wrecked)continue
      const gap=s.d-t.d;near=Math.min(near,Math.abs(gap))
      if(gap>1.5&&gap<34){const k=(1-gap/34)*.62,q=wave(s.time);red=Math.max(red,k*q.red);blue=Math.max(blue,k*q.blue)}
    }
    u.l.style.opacity=red.toFixed(2);u.r.style.opacity=blue.toFixed(2)
    this.wail(s,near)
  }
  wail(s,near){
    const a=this.app.audio
    if(!a.ac)return
    this.siren??=new Sirene(a.ac,a.fx)
    this.siren.set(s,near)
  }
}
