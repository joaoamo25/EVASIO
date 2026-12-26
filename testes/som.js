// Som no navegador, sem abrir o jogo: a troca de carro, os trechos gravados, o toque da garagem, o caminho reserva
// (sem AudioWorklet) e o custo no processador.   PORTA=5315 node testes/som.js
const {porta,pagina}=require('./comum')
;(async()=>{
  const {b,p,erros}=await pagina({args:['--autoplay-policy=no-user-gesture-required']})
  const pedidos=[];p.on('response',r=>{if(r.url().includes('/som/'))pedidos.push(r.url().split('/').pop()+' '+r.status())})
  await p.goto(`http://127.0.0.1:${porta}/testes/som.html`)
  const r=await p.evaluate(async()=>{
    const {AudioDirector}=await import('/src/audio.js'),{usaFicha,garagem}=await import('/src/fichas.js'),{motorDe}=await import('/src/motores.js'),{engineBank,MotorSynth}=await import('/src/engine.js')
    const dorme=ms=>new Promise(ok=>setTimeout(ok,ms)),saida={}
    async function percorre(nome,semWorklet){
      const guarda=window.AudioWorkletNode;if(semWorklet)window.AudioWorkletNode=undefined
      const a=new AudioDirector({muted:false,sfx:1,music:0,camera:0,track:0})
      usaFicha('s');a.start();await a.instalado
      window.AudioWorkletNode=guarda
      const an=a.ac.createAnalyser();an.fftSize=4096;a.mix.connect(an)
      const buf=new Float32Array(4096),nivel=()=>{an.getFloatTimeDomainData(buf);return Math.sqrt(buf.reduce((s,x)=>s+x*x,0)/4096)}
      const pico=async ms=>{let m=0;const t=performance.now();while(performance.now()-t<ms){m=Math.max(m,nivel());await dorme(20)}return +m.toFixed(3)}
      const linha={via:a.motor?'worklet':a.simple?'reserva':'nada',erro:a.motorError||null,carros:{}}
      // corrida: o pacote que o jogo manda, com o pé embaixo
      const packet=a.sonic.packet.slice();packet[0]=5200;packet[1]=packet[2]=1;packet[3]=.5;packet[82]=3
      for(const id of garagem){
        usaFicha(id);await dorme(120)
        packet[111]=motorDe(id)
        for(let i=0;i<8;i++){a.motor?.port.postMessage(packet);a.simple?.set(packet);await dorme(30)}
        linha.carros[id]={corrida:await pico(200),trechos:!!a.takes}
      }
      a.paused(true);await dorme(400);linha.pausado=await pico(150)
      for(const id of ['shibuya','sedan_rali']){a.toque(id);linha.carros[id].toque=await pico(1100);await dorme(1500);linha.carros[id].depois=await pico(100)}
      a.prefs.muted=true;a.apply();await dorme(300);a.toque('perua');linha.mudo=await pico(900)
      await a.ac.close();saida[nome]=linha
    }
    await percorre('normal',false);await percorre('semWorklet',true)
    // custo: segundos de processador por segundo de som, no mesmo navegador
    const t0=performance.now(),bank=engineBank(48000);saida.bancoMs=+(performance.now()-t0).toFixed(1);saida.custo={}
    for(const [nome,m] of [['original',0],...garagem.map(i=>[i,motorDe(i)])]){
      const s=new MotorSynth(48000,bank),q=new Float32Array(112),L=new Float32Array(128),R=new Float32Array(128)
      q[10]=q[19]=q[44]=1;q[1]=q[2]=1;q[3]=.6;q[82]=3;q[111]=m
      if(m)s.set({takes:await new AudioDirector({}).baixaTrechos(nome)})
      let melhor=1e9
      for(let k=0;k<5;k++){const a=performance.now();for(let i=0;i<750;i++){q[0]=3000+(i%400)*9;if(i%6===0)s.set(q);s.process(L,R)}melhor=Math.min(melhor,performance.now()-a)}
      saida.custo[nome]=+(melhor/20).toFixed(2)
    }
    return saida
  })
  console.log(JSON.stringify(r,null,1).replace(/\n\s{3,}/g,' '));console.log('arquivos',[...new Set(pedidos)].join(', '));console.log('erros',erros.length)
  await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
