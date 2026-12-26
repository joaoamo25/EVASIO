// abre a versão de um arquivo só direto do disco, com a rede cortada, e vai do menu ao fim de uma corrida
const {pagina}=require('./comum.js'),assert=require('assert/strict'),path=require('path')
;(async()=>{
  const {b,ctx,p,erros}=await pagina({largura:640,altura:360}),T=Date.now(),t=()=>((Date.now()-T)/1000).toFixed(0)+'s'
  await ctx.setOffline(true);let fora=[];p.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))fora.push(r.url())})
  await p.goto('file://'+path.resolve(__dirname,'../baixar/EVASIO.html')+'?diagnostics=1',{waitUntil:'commit',timeout:60000})
  await p.waitForFunction(()=>window.ready&&document.querySelector('#painel:not([hidden])'),null,{timeout:100000});console.log('abriu do disco',t())
  await p.waitForTimeout(1200);await p.screenshot({path:__dirname+'/a-inicio.png',timeout:60000})
  await p.evaluate(()=>{window.__d=game.draw.bind(game);game.draw=()=>{}}) // sem placa de vídeo: desenha só na hora da foto
  await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');await p.waitForFunction(()=>app.menu.page==='garagem'&&app.fuga.estudio.id==='s',null,{timeout:30000})
  await p.keyboard.press('ArrowRight');await p.waitForFunction(()=>app.fuga.estudio.id==='shibuya'&&!app.fuga.root.classList.contains('carregando'),null,{timeout:40000});await p.waitForTimeout(600)
  await p.screenshot({path:__dirname+'/a-garagem.png',timeout:60000});await p.keyboard.press('Enter');await p.waitForFunction(()=>app.menu.page==='inicio'&&game.vestido==='shibuya',null,{timeout:30000});console.log('trocou de carro sem rede',t())
  await p.keyboard.press('ArrowUp');await p.keyboard.press('ArrowUp');await p.evaluate(()=>app.fuga.foca(document.querySelector('.forte')));await p.keyboard.press('Enter');await p.waitForFunction(()=>!app.menu.page,null,{timeout:30000});console.log('largou',t())
  await p.addScriptTag({path:__dirname+'/piloto.js'})
  const r=await p.evaluate(()=>{app.saving=true;const g=app.game;fotografa({segue:1,ate:700});__d(state,state.time,null,true);app.fuga.update(state,performance.now());return {d:state.d,v:state.kmh,est:state.chase.stars}});console.log(JSON.stringify(r),t())
  await p.screenshot({path:__dirname+'/a-corrida.png',timeout:60000})
  await p.evaluate(()=>{fotografa({segue:1,ate:5400});game.draw=__d;app.saving=false});await p.waitForFunction(()=>app.menu.page==='fim',null,{timeout:40000});await p.waitForTimeout(2500);await p.screenshot({path:__dirname+'/a-fim.png',timeout:60000})
  console.log(JSON.stringify(await p.evaluate(()=>({fim:state.chase.ending,tempo:state.chase.time,som:!!app.audio.ac,motor:app.audio.motorError||'worklet',endereco:document.querySelector('.p-fim h1').textContent,guardou:!!localStorage.getItem('fuga-garagem')}))),t())
  assert.deepEqual(fora,[]);assert.equal(erros.length,0);console.log('nenhum pedido para fora, nenhum erro');await b.close()
})().catch(e=>{console.log('FALHOU',e.stack.slice(0,700));process.exit(1)})
