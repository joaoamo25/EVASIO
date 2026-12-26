// o jogo dentro de um quadro sem permissão nenhuma (sem memória, sem controle, sem tela cheia, sem compartilhar)
const {pagina}=require('./comum.js'),assert=require('assert/strict'),http=require('http'),fs=require('fs'),path=require('path')
;(async()=>{
  const jogo=path.resolve(__dirname,'../baixar/EVASIO.html')
  const s=http.createServer((q,r)=>{r.setHeader('Content-Type','text/html; charset=utf-8');if(q.url.startsWith('/jogo'))fs.createReadStream(jogo).pipe(r);else r.end('<body style="margin:0"><iframe id="q" sandbox="allow-scripts" allow="gamepad \'none\'; fullscreen \'none\'; web-share \'none\'; clipboard-write \'none\'; autoplay \'none\'" src="/jogo?diagnostics=1" style="border:0;width:640px;height:360px"></iframe>')})
  await new Promise(r=>s.listen(5309,'127.0.0.1',r))
  const {b,p,erros}=await pagina({largura:640,altura:360}),T=Date.now(),t=()=>((Date.now()-T)/1000).toFixed(0)+'s'
  try{
    await p.goto('http://127.0.0.1:5309/');const f=await (await p.waitForSelector('#q')).contentFrame()
    await f.waitForFunction(()=>window.ready&&document.querySelector('#painel:not([hidden])'),null,{timeout:100000});console.log('abriu no quadro',t())
    console.log(JSON.stringify(await f.evaluate(()=>{let mem='ok',pad='ok';try{localStorage.length}catch(e){mem=e.name}try{navigator.getGamepads()}catch(e){pad=e.name}return {mem,pad,tela:document.fullscreenEnabled}})))
    await f.evaluate(()=>{game.draw=()=>{};game.refine=()=>{}})
    await f.click('[data-a=garagem]',{force:true});await f.waitForFunction(()=>app.menu.page==='garagem');await p.keyboard.press('Escape');await f.waitForFunction(()=>app.menu.page==='inicio')
    await f.click('.forte',{force:true});await f.waitForFunction(()=>!app.menu.page,null,{timeout:20000});await p.keyboard.down('KeyW');await f.waitForFunction(()=>state.kmh>30,null,{timeout:20000});await p.keyboard.up('KeyW');console.log('correu',t())
    await f.evaluate(()=>{state.d=5345;state.vel=30;state.l=1.6;state.traffic.forEach(t=>{if(!t.cop)t.active=false})});await p.keyboard.down('KeyW');await f.waitForFunction(()=>app.menu.page==='fim',null,{timeout:20000});await p.keyboard.up('KeyW')
    await f.click('[data-a=desafiar]',{force:true});await f.waitForFunction(()=>/Copiado/.test(document.querySelector('[data-a=desafiar]').textContent)||!document.querySelector('.copia').hidden,null,{timeout:9000})
    console.log('desafio:',await f.evaluate(()=>document.querySelector('.copia').hidden?'copiou':'mostrou o texto: '+document.querySelector('.copia textarea').value),t())
    // força o pior caso: nem o jeito antigo de copiar funciona
    await f.evaluate(()=>{document.execCommand=()=>false;app.fuga.build()});await f.click('[data-a=desafiar]',{force:true});await f.waitForFunction(()=>!document.querySelector('.copia').hidden,null,{timeout:9000});console.log('sem copiar:',await f.evaluate(()=>document.querySelector('.copia textarea').value))
    assert.equal(erros.length,0);console.log('sem erro')
  }finally{await b.close();s.close()}
})().catch(e=>{console.log('FALHOU',e.stack.slice(0,700));process.exit(1)})
