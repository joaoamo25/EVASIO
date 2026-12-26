// Confere a escolha automática de nível no jogo de verdade, com o laço normal rodando.
// lento: esta máquina sem placa de vídeo faz o papel de aparelho fraco. rapido: os desenhos viram nada, sobra quadro.
// node testes/nivel.cjs   (PORTA, RAIZ, MAPA iguais aos do medir.cjs)
const {chromium}=require(process.env.NODE_PATH&&require('fs').existsSync(process.env.NODE_PATH+'/playwright')?process.env.NODE_PATH+'/playwright':'playwright')
;(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
  for(const caso of (process.argv[2]||'rapido,lento').split(',')){
    const ctx=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}),p=await ctx.newPage()
    p.on('pageerror',e=>console.log('ERRO',(e.stack||e.message).slice(0,500)))
    if(caso==='rapido')await ctx.addInitScript(()=>{const G=WebGL2RenderingContext.prototype;for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])G[n]=()=>{}})
    await ctx.addInitScript(()=>{Object.defineProperty(navigator,'deviceMemory',{value:4});Object.defineProperty(navigator,'hardwareConcurrency',{value:8})})
    await p.goto('http://127.0.0.1:'+(process.env.PORTA||5305)+(process.env.RAIZ||'')+'/?diagnostics=1&mapa='+(process.env.MAPA||'campo'),{waitUntil:'domcontentloaded'})
    await p.waitForFunction(()=>window.ready,null,{timeout:80000})
    const tela=()=>p.evaluate(()=>({perfil:app.nivel.perfil,certo:app.nivel.certo,lento:app.nivel.lento,escala:app.autoScale,chao:app.plan.floor,fps:+app.fps.toFixed(1),pontos:Math.round(game.mainTarget.width*game.mainTarget.height/1e3)+' mil',vista:game.view.label,guardado:localStorage.getItem('fuga-nivel')}))
    await p.waitForTimeout(6000);console.log(caso,'na abertura',JSON.stringify(await tela()))
    // Larga e mede cada quadro apresentado, com o acelerador preso.
    await p.evaluate(()=>{app.restart();window._q=[];window._m=[];const d=game.draw;let a=performance.now();game.draw=function(...x){const t=performance.now();_q.push(Math.round(t-a));a=t;return d.apply(this,x)};const n=app.nivel,m=n.muda;n.muda=function(...x){_m.push([_q.length,Math.round(_q.reduce((s,v)=>s+v,0)),...x]);return m.apply(this,x)}})
    await p.keyboard.down('KeyW')
    await p.waitForTimeout(caso==='lento'?14000:12500)
    console.log(caso,'dirigindo',JSON.stringify(await tela()),'mudou [quadro, ms, nível, vale]',JSON.stringify(await p.evaluate(()=>_m)))
    console.log('  ms entre quadros:',(await p.evaluate(()=>_q.slice(0,40))).join(' '),'| andou',await p.evaluate(()=>Math.round(state.d)),'m')
    if(process.env.FOTO)await p.screenshot({path:process.env.FOTO+'-'+caso+'.png',timeout:60000})
    await ctx.close()
  }
  await b.close()
})()
