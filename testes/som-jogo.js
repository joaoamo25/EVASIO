// O som dentro do jogo de verdade: escolhe cada carro na garagem, larga e confere motor, trechos e viatura no pacote.
const {pagina,porta}=require('./comum.js');(async()=>{
  const {b,p,erros}=await pagina({args:['--autoplay-policy=no-user-gesture-required']})
  await p.goto('http://127.0.0.1:'+porta+'/?diagnostics=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.ready&&document.querySelector('#painel:not([hidden])'),null,{timeout:80000})
  const r=await p.evaluate(async()=>{
    game.draw=()=>{};game.refine=()=>{} // sem placa de vídeo: aqui só interessa o som
    const dorme=ms=>new Promise(ok=>setTimeout(ok,ms)),out=[],a=app.audio
    a.start();await a.instalado
    const an=a.ac.createAnalyser();an.fftSize=4096;a.mix.connect(an);const buf=new Float32Array(4096)
    const pico=async ms=>{let m=0;const t=performance.now();while(performance.now()-t<ms){an.getFloatTimeDomainData(buf);m=Math.max(m,Math.sqrt(buf.reduce((s,x)=>s+x*x,0)/4096));await dorme(25)}return +m.toFixed(3)}
    app.menu.show('garagem');await dorme(300)
    app.fuga.trocaCarro(1);out.push(['passou o carro na garagem: '+app.fuga.vendo.carro,'toque',await pico(4500)])
    app.menu.close?.()
    for(const id of ['shibuya','perua','central']){
      app.fuga.guardado.d.carro=id;await app.fuga.larga();await dorme(250)
      for(let i=0;i<960;i++){state.tick({throttle:1,brake:0,hand:0,turn:0,boost:0},1/120);if(i%8===0)a.update(state)}
      a.update(state);await dorme(200)
      const q=a.sonic.packet
      out.push([id,'motor',q[111],'giro',Math.round(q[0]),'trechos',a.takes?.id??null,'nível',await pico(300),'viaturas',state.chase.cops.map(c=>Math.round(c.d-state.d)+'m').join(),'vozes',[...new Set([62,66,70,74,78].map((k,i)=>q[i<2?21+i*4:50+(i-2)*4]>0?q[k]:-1))].filter(v=>v>=0).join()])
    }
    return {out,erro:a.motorError||null,via:a.motor?'worklet':'reserva'}
  })
  for(const l of r.out)console.log(l.join(' '));console.log(r.via,r.erro,'erros',erros.length);await b.close()
})().catch(e=>{console.log('FALHOU',e.stack.slice(0,900));process.exit(1)})
