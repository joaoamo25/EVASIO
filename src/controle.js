// Controle de videogame: descobre qual é, traduz tudo para a mesma ordem de botões e sabe desenhar cada tecla na tela.
// Ordem padrão (a do navegador): 0 baixo, 1 direita, 2 esquerda, 3 cima, 4/5 ombros, 6/7 gatilhos, 8 voltar, 9 iniciar,
// 10/11 analógicos, 12 a 15 direcional (cima, baixo, esquerda, direita). Nada aqui mexe no jogo nem na página.
export const BOTOES={a:0,b:1,x:2,y:3,lb:4,rb:5,lt:6,rt:7,select:8,start:9,ls:10,rs:11,cima:12,baixo:13,esquerda:14,direita:15}
const lim=(x,a,b)=>Math.min(b,Math.max(a,x))
const morta=x=>Math.sign(x)*lim((Math.abs(x)-.12)/.88,0,1)

// ---- que controle é este
export function marcaDe(id='',padrao=true){
  const s=id.toLowerCase()
  if(/054c|playstation|dualshock|dualsense|\bps[345]\b|^wireless controller/.test(s))return 'play'
  if(/057e|nintendo|switch|pro controller|joy-?con/.test(s))return 'switch'
  if(/045e|xbox|x-box|xinput/.test(s))return 'xbox'
  return padrao?'xbox':'generico'
}

// ---- o que cada ação aperta. No Switch as letras A e B trocam de lugar: confirma quem está escrito A.
const ACOES={acelera:'rt',freia:'lt',turbo:'x',mao:'a',atras:'rb',camera:'y',pausa:'start',conserta:'b',confirma:'a',volta:'b',treino:'x',anterior:'lb',proximo:'rb',vira:'ls',gira:'rs',navega:'lados',lista:'altos'}
export const botaoDe=(acao,marca)=>marca==='switch'&&acao==='confirma'?'b':marca==='switch'&&acao==='volta'?'a':ACOES[acao]
const TECLAS={acelera:'W',freia:'S',vira:['A','D'],turbo:'Shift',mao:'Espaço',atras:'B',camera:'C',pausa:'Esc',conserta:'R',confirma:'Enter',volta:'Esc',treino:'T',navega:['←','→'],lista:['↑','↓']}
const NOMES={
  xbox:{a:'A',b:'B',x:'X',y:'Y',lb:'LB',rb:'RB',lt:'LT',rt:'RT',start:'≡'},
  play:{lb:'L1',rb:'R1',lt:'L2',rt:'R2',start:'≡'},
  switch:{a:'B',b:'A',x:'Y',y:'X',lb:'L',rb:'R',lt:'ZL',rt:'ZR',start:'+'},
  generico:{lb:'L1',rb:'R1',lt:'L2',rt:'R2',start:'START'}
}
const FORMAS={a:'<path d="m7 7 10 10M17 7 7 17"/>',b:'<circle cx="12" cy="12" r="5.6"/>',x:'<path d="M7 7h10v10H7z"/>',y:'<path d="M12 6.4 18 16.6H6z"/>'}
const CASAS={a:[12,17.4],b:[17.4,12],x:[6.6,12],y:[12,6.6]}
const desenho=(miolo,cls='')=>`<i class="bt ${cls}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${miolo}</svg></i>`
// Devolve o desenho da tecla certa para quem está jogando agora: teclado, ou o controle que está ligado.
export function glifo(acao,modo,marca='xbox'){
  if(modo==='toque')return ''
  if(modo!=='controle')return [TECLAS[acao]||[]].flat().map(t=>`<kbd${/[←→↑↓]/.test(t)?' class="seta"':''}>${t}</kbd>`).join('')
  const q=botaoDe(acao,marca)
  if(q==='ls'||q==='rs')return desenho('<circle cx="12" cy="12" r="4.6" fill="currentColor" stroke="none"/><path d="M4.6 9.4 2.6 12l2 2.6M19.4 9.4l2 2.6-2 2.6"/>','roda')
  if(q==='lados'||q==='altos')return desenho('<path stroke-width="1.7" d="M9.2 3h5.6v6.2H21v5.6h-6.2V21H9.2v-6.2H3V9.2h6.2z"/><path fill="currentColor" stroke="none" d="'+(q==='lados'?'M4.4 12 8 9.6v4.8zM19.6 12 16 9.6v4.8z':'M12 4.4 9.6 8h4.8zM12 19.6 9.6 16h4.8z')+'"/>','roda')
  const forma='abxy'.includes(q)&&q.length===1
  if(forma&&marca==='play')return desenho(FORMAS[q])
  if(forma&&marca==='generico')return desenho(Object.entries(CASAS).map(([k,[x,y]])=>`<circle cx="${x}" cy="${y}" r="${k===q?3.1:2}" ${k===q?'fill="currentColor"':'stroke-width="1.4" opacity=".55"'}/>`).join(''))
  return `<i class="bt ${forma||q==='start'?'':'ombro'}">${NOMES[marca][q]}</i>`
}

// ---- controles que o navegador não reconhece: ordens cruas mais comuns. s, b, x, y = botão de baixo, direita, esquerda, cima.
const cru=(botoes,eixos,extra={})=>({botoes,eixos,...extra})
const CRUS={
  // Linux, Xbox: gatilhos nos eixos 2 e 5, direcional nos eixos 6 e 7
  xpad:cru([0,1,2,3,4,5,-1,-1,6,7,9,10],[0,1,3,4],{gatilhos:[2,5],cruz:[6,7]}),
  // Linux, PlayStation
  hidplay:cru([0,1,3,2,4,5,6,7,8,9,11,12],[0,1,3,4],{cruz:[6,7]}),
  // PlayStation direto do USB (Windows e Mac sem driver)
  usbplay:cru([1,2,0,3,4,5,6,7,8,9,10,11],[0,1,2,5],{chapeu:9}),
  // Linux, Switch Pro
  hidswitch:cru([0,1,3,2,5,6,7,8,9,10,12,13],[0,1,2,3],{cruz:[4,5]}),
  // Controle genérico de USB: no Linux o direcional vem nos eixos 4 e 5, no resto vem num eixo só
  linux:cru([2,1,3,0,4,5,6,7,8,9,10,11],[0,1,2,3],{cruz:[4,5]}),
  generico:cru([2,1,3,0,4,5,6,7,8,9,10,11],[0,1,2,5],{chapeu:9})
}
export function cruDe(p){
  const m=marcaDe(p.id,false),e=p.axes.length,b=p.buttons.length
  if(m==='xbox')return e>=8?'xpad':'generico'
  if(m==='play')return e>=8&&b>=13&&!/vendor: *054c/i.test(p.id)?'hidplay':'usbplay'
  if(m==='switch')return 'hidswitch'
  return e===8&&b===11?'xpad':e===6?'linux':'generico'
}
// Direcional que vem num eixo só: oito posições de -1 a 1, solto fica fora disso.
function chapeu(v,b){
  if(!(v>=-1.01&&v<=1.01))return
  const k=Math.round((v+1)*3.5)%8
  if(k===7||k<=1)b[12]=1
  if(k>=1&&k<=3)b[15]=1
  if(k>=3&&k<=5)b[13]=1
  if(k>=5)b[14]=1
}
const GUARDA='fuga-controle'
const guardados=()=>{try{return JSON.parse(localStorage.getItem(GUARDA))||{}}catch{return {}}}

export class Controle{
  constructor(){
    this.b=new Float32Array(16);this.e=[0,0,0,0]
    this.antes=new Float32Array(16);this.novos=[]
    this.presos=new Set()
    this.permitido=true
    this.pad=null;this.marca='xbox';this.nome=''
    this.meus=guardados()
    this.mexeu=new Map()
    this.ultimo=new Map()
    this.dir=0;this.prox=0
  }
  // Lê todos os controles ligados e fica com o último que alguém mexeu.
  ler(agora=performance.now()){
    this.novos.length=0
    let lista=null
    // Dentro de um quadro sem permissão o navegador nega: o teclado e o toque continuam.
    if(this.permitido)try{lista=navigator.getGamepads?.()}catch{this.permitido=false}
    let melhor=null,quando=-1
    for(const p of lista||[]){
      if(!p||!p.connected)continue
      if(p.mapping!=='standard'&&p.buttons.length<6&&!this.meus[p.id])continue
      let ativo=p.buttons.some(q=>q.pressed||q.value>.4)
      const v=this.ultimo.get(p.index)
      if(!ativo&&v&&v.eixos.length===p.axes.length)ativo=p.axes.some((a,i)=>Math.abs(a-v.eixos[i])>.35)
      if(ativo||!v)this.ultimo.set(p.index,{t:ativo?agora:0,eixos:[...p.axes]})
      const t=this.ultimo.get(p.index).t
      if(t>quando||t===quando&&p===this.pad){quando=t;melhor=p}
    }
    const trocou=(melhor?melhor.index+melhor.id:'')!==this.nome
    this.pad=melhor
    if(!melhor){
      if(trocou){this.nome='';this.b.fill(0);this.antes.fill(0);this.e.fill(0);this.presos.clear();this.ultimo.clear();this.mexeu.clear()}
      return null
    }
    if(trocou){
      this.nome=melhor.index+melhor.id
      this.padrao=melhor.mapping==='standard'
      this.marca=marcaDe(melhor.id,this.padrao)
      this.antes.fill(0)
    }
    this.traduz(melhor)
    for(let i=0;i<16;i++){
      if(this.presos.has(i)){if(this.b[i]<.3)this.presos.delete(i);else{this.b[i]=0;this.antes[i]=1;continue}}
      if(this.b[i]>.52&&this.antes[i]<=.52)this.novos.push(i)
      this.antes[i]=this.b[i]
    }
    return melhor
  }
  get ativo(){return this.b.some(v=>v>.3)||this.e.some(v=>Math.abs(v)>.3)}
  // Botão que já vinha apertado do menu só volta a valer depois de solto.
  // Gatilho e direcional ficam livres: quem segura o acelerador na largada sai acelerando.
  trava(){for(const i of [0,1,2,3,8,9])if(this.antes[i]>.3)this.presos.add(i)}
  traduz(p){
    const b=this.b.fill(0),e=this.e,bt=i=>p.buttons[i]?p.buttons[i].value||(p.buttons[i].pressed?1:0):0,ei=i=>Number.isFinite(p.axes[i])?p.axes[i]:0
    const meu=this.meus[p.id]
    if(meu&&!(this.padrao&&!meu.sempre)){
      const le=q=>!q?0:q.b!=null?bt(q.b):lim((ei(q.e)-q.z)*q.s/Math.max(.2,q.s>0?1-q.z:1+q.z),0,1)
      for(const k in BOTOES)b[BOTOES[k]]=le(meu[k])
      e[0]=b[15]-b[14];e[1]=b[13]-b[12];e[2]=e[3]=0
      if(meu.direita?.e!=null)b[14]=b[15]=0
      if(meu.baixo?.e!=null)b[12]=b[13]=0
      return
    }
    if(this.padrao){
      for(let i=0;i<16;i++)b[i]=bt(i)
      for(let i=0;i<4;i++)e[i]=morta(ei(i))
      return
    }
    const c=CRUS[cruDe(p)]
    c.botoes.forEach((q,i)=>{if(q>=0)b[i]=bt(q)})
    c.eixos.forEach((q,i)=>e[i]=morta(ei(q)))
    // Gatilho que vem em eixo descansa em -1, mas o navegador diz 0 até alguém encostar nele.
    c.gatilhos?.forEach((q,i)=>{
      const v=ei(q),k=p.index+':'+q
      if(v!==0)this.mexeu.set(k,1)
      b[6+i]=this.mexeu.has(k)?lim((v+1)/2,0,1):0
      if(b[6+i]<.04)b[6+i]=0
    })
    if(c.cruz){const [x,y]=c.cruz.map(ei);if(x<-.5)b[14]=1;if(x>.5)b[15]=1;if(y<-.5)b[12]=1;if(y>.5)b[13]=1}
    if(c.chapeu!=null&&p.axes.length>c.chapeu&&ei(c.chapeu)!==0)chapeu(ei(c.chapeu),b)
    for(let i=12;i<16;i++)if(p.buttons.length>=16)b[i]=Math.max(b[i],bt(i))
  }
  // Direção de menu com repetição: um passo na hora, depois de segurar repete.
  passo(agora=performance.now()){
    const {b,e}=this,x=b[15]-b[14]||e[0],y=b[13]-b[12]||e[1],lim1=this.dir?.36:.58
    let d=0
    if(Math.max(Math.abs(x),Math.abs(y))>lim1)d=Math.abs(x)>=Math.abs(y)?(x>0?2:4):(y>0?3:1)
    if(!d){this.dir=0;return 0}
    if(d!==this.dir){this.dir=d;this.prox=agora+380;return d}
    if(agora>=this.prox){this.prox=agora+125;return d}
    return 0
  }
}

// ---- ensinar um controle que ninguém conhece: aperte o que pede, na ordem.
export const LICOES=[
  ['direita','Vire para a direita','analógico ou direcional'],['esquerda','Vire para a esquerda',''],['baixo','Empurre para baixo',''],['cima','Empurre para cima',''],
  ['rt','Acelerar',''],['lt','Frear e dar ré',''],['x','Turbo',''],['a','Freio de mão','e confirmar nos menus'],['b','Consertar','e voltar nos menus'],['rb','Olhar para trás',''],['y','Trocar a câmera',''],['start','Pausar','']
]
export class Licao{
  constructor(controle){this.c=controle;this.i=0;this.mapa={sempre:true};this.livre=false;this.base=null}
  // Chame a cada quadro. Devolve true quando avançou um passo.
  ouve(){
    const p=this.c.pad
    if(!p||this.i>=LICOES.length)return false
    const aperta=p.buttons.findIndex(q=>q.pressed||q.value>.6)
    if(!this.base){if(aperta<0)this.base=[...p.axes];return false}
    let eixo=-1
    p.axes.forEach((v,k)=>{if(Math.abs(v-this.base[k])>.6&&(eixo<0||Math.abs(v-this.base[k])>Math.abs(p.axes[eixo]-this.base[eixo])))eixo=k})
    if(aperta<0&&eixo<0){this.livre=true;return false}
    if(!this.livre)return false
    this.livre=false
    const q=aperta>=0?{b:aperta}:{e:eixo,s:p.axes[eixo]>this.base[eixo]?1:-1,z:this.base[eixo]}
    if(Object.values(this.mapa).some(v=>v&&v.b===q.b&&v.e===q.e&&v.s===q.s&&typeof v==='object'))return false
    this.mapa[LICOES[this.i++][0]]=q
    if(this.i>=LICOES.length)this.guarda()
    return true
  }
  pula(){this.i++;if(this.i>=LICOES.length)this.guarda()}
  get fim(){return this.i>=LICOES.length}
  guarda(){
    const p=this.c.pad;if(!p)return
    this.c.meus[p.id]=this.mapa
    this.c.trava()
    try{localStorage.setItem(GUARDA,JSON.stringify(this.c.meus))}catch{}
  }
}
export function esquece(controle){
  if(!controle.pad)return
  delete controle.meus[controle.pad.id]
  try{localStorage.setItem(GUARDA,JSON.stringify(controle.meus))}catch{}
}
