// fotografa todas as telas para docs/telas.jpg: node testes/telas.js pc | cel
const {pagina,porta}=require('./comum.js');(async()=>{
  const cel=process.argv[2]==='cel',marca=process.argv[3]||'xbox',{b,p,erros}=await pagina({...(cel?{largura:844,altura:390,cel}:{largura:1280,altura:720}),antes:()=>{window.__pad=null;navigator.getGamepads=()=>[window.__pad]}}),T=Date.now()
  await p.goto('http://127.0.0.1:'+porta+'/?diagnostics=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.ready&&document.querySelector('#painel:not([hidden])'),null,{timeout:80000})
  await p.addScriptTag({path:__dirname+'/piloto.js'})
  // Desenha só na hora da foto: aqui não há placa de vídeo.
  await p.evaluate(()=>{window.D=game.draw.bind(game);window.R=game.refine.bind(game);game.draw=()=>{};game.refine=()=>{};window.monta=n=>{game.force=true;D(state,state.time,app.menu.orbit,true);for(let i=1;i<n;i++)R(state,i)}})
  const foto=async n=>{await p.waitForTimeout(250);await p.screenshot({path:`${__dirname}/t-${cel?'cel':'pc'}-${n}.png`,timeout:60000});console.log(n,((Date.now()-T)/1000).toFixed(0)+'s')}
  if(!cel)await p.evaluate(m=>{__pad={id:m==='play'?'DualSense Wireless Controller':'Xbox',mapping:'standard',index:0,connected:true,buttons:Array.from({length:17},()=>({value:0,pressed:false})),axes:[0,0,0,0]};__pad.buttons[16]={value:1,pressed:true}},marca)
  await p.waitForTimeout(3600);await p.evaluate(()=>app.input.troca(matchMedia('(pointer:coarse)').matches?'toque':'controle'))
  await p.evaluate(()=>{state.chase.clock=.18;clearInterval(app.fuga.blink);monta(5)});await foto('abertura')
  await p.evaluate(()=>app.menu.show('garagem'));await p.waitForFunction(()=>app.fuga.estudio.motor,null,{timeout:20000})
  const carros=process.argv[4]?process.argv[4].split(','):['s','touge','rali80']
  for(const id of carros){await p.evaluate(id=>{const f=app.fuga;f.vendo={carro:id,cor:0};f.build()},id);await p.waitForFunction(id=>{const e=app.fuga.estudio;return e.id===id||e.troca},id,{timeout:30000});await p.evaluate(()=>{const f=app.fuga,e=f.estudio;if(e.troca)e.entra();e.escreve();f.palco=()=>true;e.luz=1;e.angulo=2.52;e.alto=.15;e.parado=0;e.impulso=0;e.antes=0;const w=innerWidth>innerHeight*1.15;e.desvio=w?.115:0;e.sobe=w?.045:.02;f.root.classList.remove('carregando');e.desenha(0)});await foto('garagem-'+id);await p.evaluate(()=>{delete app.fuga.palco})}
  await p.evaluate(()=>{app.fuga.vendo={carro:'touge',cor:0};app.fuga.guardado.d.carro='touge';app.menu.show('mapas')});await p.waitForTimeout(700);await foto('mapas')
  await p.evaluate(()=>app.fuga.trocaMapa(4));await p.waitForTimeout(700);await foto('mapas-toquio')
  await p.evaluate(()=>app.menu.show('ajustes'));await p.waitForTimeout(100);await p.evaluate(()=>monta(3));await foto('ajustes');await p.evaluate(()=>app.menu.show('como'));await foto('como')
  await p.evaluate(()=>{app.fuga.guardado.d.mapa='praia';app.fuga.guardado.d.corridas=0;return app.fuga.larga()})
  await p.evaluate(()=>{app.saving=true;state.seed=4242;state.reset(0,'chase');app.fuga.begin();const g=game.draw;fotografa({segue:1,ate:1330});for(let i=0;i<40&&!state.chase.cops.some(c=>Math.abs(state.d-c.d)<16);i++)fotografa({segue:1,seg:.25});game.force=true;D(state,state.time,null,true);for(let i=1;i<4;i++)R(state,i);app.fuga.ensinaTeclas(99);app.fuga.ui.say.classList.remove('in');app.fuga.update(state,performance.now());app.hud.update(state,performance.now(),0)});await foto('corrida')
  await p.evaluate(()=>{app.saving=false;app.menu.show('pause')});await p.waitForTimeout(100);await p.evaluate(()=>monta(4));await foto('pausa')
  await p.evaluate(()=>{app.menu.close();app.saving=true;for(let i=0;i<120*14&&!state.finished;i++)state.tick({throttle:0,brake:state.vel>2?1:0,hand:0,turn:0,boost:0},1/120);app.saving=false});await p.waitForFunction(()=>app.menu.page==='fim',null,{timeout:20000})
  await p.evaluate(()=>{clearInterval(app.fuga.blink);state.chase.clock=.18;monta(5)});await foto('fim');console.log(await p.evaluate(()=>state.chase.ending),'erros',erros.length);await b.close()
})().catch(e=>{console.log('FALHOU',e.stack.slice(0,900));process.exit(1)})
