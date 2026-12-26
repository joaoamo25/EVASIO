// Escolha automática do nível de imagem: 0 é o Automático de sempre, 1 é o Leve, 3 é a Alta. Só vale com a imagem em "Automática".
// Palpite pelo aparelho antes de baixar, medida no primeiro segundo dirigindo, e o resultado fica guardado
// pra próxima vez já abrir certo. Sem tela no caminho: dá pra testar no Node.
// A chave mudou de nome porque a anterior guardou "celular fraco" em aparelho bom com a tela travada em 30 quadros.
const CHAVE='evasio-nivel'
// Abaixo disto o jogo está lento de verdade. De 24 pra cima vale mais a imagem boa do que correr atrás de 60.
const LENTO=24
const mediana=(a,n)=>a.subarray(0,n).sort()[n>>1]
// Quantos quadros por segundo a TELA entrega. O iPhone com pouca energia trava qualquer página em 30, e página dentro de
// outro aplicativo também pode travar. Sem saber disso, o jogo acha que o aparelho é fraco e destrói a imagem à toa.
export class Teto{
  constructor(){this.hz=60;this.dt=new Float32Array(9);this.n=0;this.falta=12;this.alta=null;this.vezes=0}
  // Toda vez que um menu abre, a cena para por uns doze quadros (menos de meio segundo, e ninguém vê) e o jogo mede o ritmo
  // da tela sem nenhum desenho no meio. Os três primeiros não contam: ainda carregam o trabalho de antes.
  comeca(){this.falta=12;this.n=0}
  medindo(dt){
    if(!this.falta)return false
    if(--this.falta<9&&dt>.004&&dt<.12)this.dt[this.n++]=dt
    if(!this.falta&&this.n>5){
      const m=mediana(this.dt,this.n)
      this.hz=m>.0275&&m<.042?30:60
    }
    return this.falta>0
  }
  // Dirigindo, uma vez por janela: a imagem encolheu bastante e os quadros não vieram? Então o limite não é a imagem.
  // Devolve a escala pra restaurar, ou 0.
  janela(escala,fps){
    if(!(fps>0))return 0
    if(this.hz===30&&fps>37)this.hz=60       // saiu do modo de pouca energia
    if(!this.alta||escala>=this.alta.escala-.01){this.alta={escala,fps};this.vezes=0;return 0}
    if(escala>this.alta.escala*.86){this.vezes=0;return 0}
    if(++this.vezes<2)return 0
    const {escala:volta,fps:antes}=this.alta
    if(fps>=antes*1.15){this.vezes=0;return 0} // ajudou: a imagem pesava mesmo
    if(fps>26&&fps<34)this.hz=30
    this.alta=null
    return volta
  }
}
export function palpite({toque=false,memoria=8,nucleos=8}={}){
  return toque&&(memoria<=2||memoria<=4&&nucleos<=4)?1:0
}
export class Nivel{
  constructor(aparelho=meuAparelho(),guarda=caixa()){
    this.guarda=guarda
    let v=null
    try{v=JSON.parse(guarda?.getItem(CHAVE))}catch{}
    this.certo=v?.n===0||v?.n===1||v?.n===3          // já foi medido neste aparelho
    this.perfil=this.certo?v.n:palpite(aparelho)
    this.dt=new Float32Array(90)
    this.voltou=false
    this.largada()
    this.menu=0;this.lento=false
    this.teto=new Teto()
    this.sobra=0;this.tentouAlta=v?.alta===0 // já tentou a Alta neste aparelho e não deu
  }
  largada(){this.janelas=this.ruins=this.folgas=0;this.zera();this.pula=.4}
  zera(){this.n=0;this.soma=0}
  // Um intervalo entre quadros mostrados, em segundos. As duas primeiras janelas são curtas: em um segundo está decidido pra quem é lento mesmo.
  // Vale a mediana, pra um tropeço da largada não condenar aparelho bom. noChao e noTopo falam da resolução dinâmica.
  // Devolve '' ou a ordem: 'leve', 'normal', 'chao' ou 'topo' (resolução mínima ou máxima do nível, já).
  quadro(dt,meta,noChao,noTopo){
    if(!(dt>0)||dt>5)return ''
    if(this.pula>0){this.pula-=dt;return ''} // a largada sempre engasga um pouco: não conta
    this.dt[this.n++]=dt;this.soma+=dt
    const curta=this.janelas<2
    if(this.n<90&&!(this.soma>=(curta?.45:1.1)&&this.n>=4)&&this.soma<1.2)return ''
    const fps=1/this.dt.subarray(0,this.n).sort()[this.n>>1]
    this.zera()
    return this.avalia(fps,meta,noChao,noTopo)
  }
  avalia(fps,meta,noChao,noTopo){
    const n=this.janelas++
    if(this.perfil===3){
      // Subiu pra Alta e perdeu quadro mesmo com a resolução no chão dela: volta pro normal e não insiste.
      this.ruins=fps<meta*.8&&noChao?this.ruins+1:0
      if(this.ruins>2){this.tentouAlta=true;this.salva(0,0);return this.muda(0,'normal')}
      if(n===8)this.salva(3)
    }else if(this.perfil===0){
      // Lento de verdade: primeiro a resolução vai pro chão do nível normal; se nem assim, cai pro Leve.
      // Quem já provou que aguenta espera uns cinco segundos ruins: pode ser outro programa ocupando a máquina.
      const pouco=Math.min(LENTO,meta*.8)
      this.ruins=fps<pouco?this.ruins+1:0
      if(this.ruins&&!noChao&&n<2)return 'chao'
      if(noChao&&this.ruins>(this.certo?4:2)){if(!this.certo)this.salva(1);return this.muda(1,'leve')}
      if(n>=8&&!this.certo&&fps>=pouco)this.salva(0)   // dez segundos bem: fica no normal
    }else{
      this.folgas=fps>meta*.93?this.folgas+1:0
      // Sobrou quadro no Leve: experimenta a resolução máxima e, se continuar sobrando, volta ao normal. Uma vez só.
      if(!this.certo&&!this.voltou&&this.folgas>1){
        if(noTopo){this.voltou=true;return this.muda(0,'normal')}
        this.folgas=0
        if(!this.provou){this.provou=true;return 'topo'}
      }
      if(n>=8&&!this.certo&&fps<LENTO+6)this.salva(1)
    }
    return fps<Math.min(LENTO,meta*.4)&&!noChao?'chao':''
  }
  muda(n,ordem){this.perfil=n;this.ruins=this.folgas=0;this.janelas=2;return ordem}
  salva(n,alta){this.certo=true;try{this.guarda?.setItem(CHAVE,JSON.stringify(alta===undefined?{n}:{n,alta}))}catch{}}
  // Uma vez por janela, dirigindo: a imagem está no máximo do Automático e os quadros continuam cheios?
  folgado(cheia,fps,meta){if(this.perfil===0)this.sobra=cheia&&fps>=meta*.95?this.sobra+1:Math.max(0,this.sobra-2)}
  // Num menu, onde ninguém sente a troca: com uns doze segundos de folga acumulada, sobe pra Alta. Uma tentativa por aparelho.
  sobe(){
    if(this.perfil!==0||this.tentouAlta||this.sobra<10)return false
    this.perfil=3;this.tentouAlta=true;this.ruins=0;this.janelas=0
    return true
  }
  // Tela inicial: o carro parado também é desenhado. Se cada quadro demora, ela desce a resolução.
  parado(dt){
    if(this.lento||!(dt>.1)||dt>5)return false
    this.menu+=dt
    return this.lento=this.menu>=.8&&this.menu>dt
  }
}
function meuAparelho(){
  const n=globalThis.navigator??{}
  return {toque:!!globalThis.matchMedia?.('(pointer:coarse)').matches,memoria:n.deviceMemory??8,nucleos:n.hardwareConcurrency??8}
}
function caixa(){try{return globalThis.localStorage}catch{return null}}
