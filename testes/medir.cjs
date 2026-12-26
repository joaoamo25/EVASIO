// Mede peso e custo do jogo pronto (dist servido por "vite preview"), sem placa de vídeo.
// node testes/medir.cjs [cel|pc] [qualidade 0..5] [pontos em metros, por vírgula]
// Tudo que é desenho vira conta: as chamadas de desenho não chegam à GPU (o processador é medido limpo),
// e cada buffer, textura e alvo criado entra na soma de memória.
const {chromium}=require(process.env.NODE_PATH&&require('fs').existsSync(process.env.NODE_PATH+'/playwright')?process.env.NODE_PATH+'/playwright':'playwright')
const cel=process.argv[2]!=='pc',Q=+(process.argv[3]||0),pontos=(process.argv[4]||'60,900,2200,3400,4800').split(',').map(Number)
const gancho=()=>{
  const G=WebGL2RenderingContext.prototype,mem=window.__mem={buf:0,tex:0,alvo:0,geo:0},c=window.__c={calls:0,tris:0,links:0,linkT:[],up:0,upTex:0,seco:false}
  const bound=new Map(),size=new WeakMap(),unit={n:0},tb=new Map(),kind=new WeakMap()
  const wrap=(n,f)=>{const o=G[n];G[n]=function(...a){return f.call(this,o,a)}}
  wrap('bindBuffer',function(o,a){bound.set(a[0],a[1]);return o.apply(this,a)})
  wrap('bufferData',function(o,a){const b=bound.get(a[0]),n=typeof a[1]==='number'?a[1]:a[1]?.byteLength||0;if(b){mem.buf+=n-(size.get(b)||0);size.set(b,n)}c.up+=n;return o.apply(this,a)})
  wrap('bufferSubData',function(o,a){const d=a[2];c.up+=a[4]?a[4]*(d.BYTES_PER_ELEMENT||1):d.byteLength;return o.apply(this,a)})
  wrap('deleteBuffer',function(o,a){if(a[0]&&size.has(a[0])){mem.buf-=size.get(a[0]);size.delete(a[0])}return o.apply(this,a)})
  wrap('activeTexture',function(o,a){unit.n=a[0];return o.apply(this,a)})
  wrap('bindTexture',function(o,a){tb.set(unit.n+'/'+a[0],a[1]);return o.apply(this,a)})
  const bpp={0x8058:4,0x8C43:4,0x1908:4,0x81A5:2,0x81A6:4,0x8CAC:4,0x88F0:4,0x8229:1,0x822B:2,0x881A:8,0x8814:16,0x8051:4,0x8D62:2}
  const reg=(t,n,alvo)=>{if(!t)return;const k=alvo?'alvo':'tex';if(size.has(t))mem[kind.get(t)]-=size.get(t);size.set(t,n);kind.set(t,k);mem[k]+=n;(window.__tex??=[]).push([Math.round(n/1e4)/100,k])}
  wrap('texStorage2D',function(o,a){const [t,l,f,w,h]=a;let n=0;for(let i=0;i<l;i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i)*(bpp[f]||4);if(t===0x8513)n*=6;reg(tb.get(unit.n+'/'+t),n,window.__alvo);return o.apply(this,a)})
  wrap('texStorage3D',function(o,a){const [t,l,f,w,h,d]=a;let n=0;for(let i=0;i<l;i++)n+=Math.max(1,w>>i)*Math.max(1,h>>i)*d*(bpp[f]||4);reg(tb.get(unit.n+'/'+t),n);return o.apply(this,a)})
  wrap('texImage2D',function(o,a){if(a.length>=9){const n=a[3]*a[4]*(bpp[a[2]]||4),t=tb.get(unit.n+'/'+(a[0]>=0x8515&&a[0]<=0x851A?0x8513:a[0]));if(a[1]===0)reg(t,n*(a[0]===0x0DE1?1:6),a[8]===null)}return o.apply(this,a)})
  wrap('texSubImage2D',function(o,a){const s=a[a.length-1];c.upTex+=s?.width?s.width*s.height*4:s?.byteLength||0;return c.seco&&0?undefined:o.apply(this,a)})
  wrap('deleteTexture',function(o,a){const t=a[0];if(t&&size.has(t)){mem[kind.get(t)]-=size.get(t);size.delete(t)}return o.apply(this,a)})
  let rb;wrap('bindRenderbuffer',function(o,a){rb=a[1];return o.apply(this,a)})
  wrap('renderbufferStorage',function(o,a){reg(rb,a[2]*a[3]*(bpp[a[1]]||4),true);return o.apply(this,a)})
  const nome=new WeakMap(),pedaco=new WeakMap()
  wrap('shaderSource',function(o,a){pedaco.set(a[0],(/SHADER_NAME ([^\n]*)/.exec(a[1])?.[1]||'?')+(/#define USE_INSTANCING /.test(a[1])?' instancias':'')+(/ORTHO|PerspectiveMatrix/.test(a[1])?'':'')+' '+(/void main\(\)\s*\{([^}]{0,60})/.exec(a[1])?.[1]||'').replace(/\s+/g,' ').slice(0,50));return o.apply(this,a)})
  wrap('attachShader',function(o,a){nome.set(a[0],(nome.get(a[0])||'')+'|'+pedaco.get(a[1]));return o.apply(this,a)})
  wrap('linkProgram',function(o,a){c.links++;(c.quais??=[]).push(nome.get(a[0]));c.linkT.push(Math.round(performance.now()));return o.apply(this,a)})
  const d=(n,f)=>wrap(n,function(o,a){c.calls++;c.tris+=f(a);if(!c.seco)return o.apply(this,a)})
  const tri=(m,n)=>m===4?n/3:m===5||m===6?n-2:0
  d('drawElements',a=>tri(a[0],a[1]));d('drawArrays',a=>tri(a[0],a[2]))
  d('drawElementsInstanced',a=>tri(a[0],a[1])*a[4]);d('drawArraysInstanced',a=>tri(a[0],a[2])*a[3])
  for(const n of ['clear'])wrap(n,function(o,a){if(!c.seco)return o.apply(this,a)})
}
;(async()=>{
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--expose-gc','--enable-precise-memory-info']})
  const ctx=await b.newContext(cel?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:960,height:540}})
  await ctx.addInitScript(gancho);await ctx.addInitScript(q=>{localStorage.setItem('fuga-2',JSON.stringify({quality:q}));localStorage.setItem('fuga-garagem',JSON.stringify({carro:'s'}))},Q)
  const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERRO',(e.stack||e.message).slice(0,500)))
  const R=[];p.on('response',async r=>{const u=new URL(r.url());if(u.protocol==='http:')R.push([+(await r.headerValue('content-length'))||await r.body().then(b=>b.length).catch(()=>0),u.pathname])})
  const t0=performance.now()
  await p.goto('http://127.0.0.1:'+(process.env.PORTA||5305)+(process.env.RAIZ||'')+'/?diagnostics=1&mapa='+(process.env.MAPA||'campo'),{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.ready&&document.querySelector('#painel:not([hidden])'),null,{timeout:80000})
  const abre=await p.evaluate(()=>({pronto:Math.round(performance.now()),links:__c.links,mem:Object.fromEntries(Object.entries(__mem).map(([k,v])=>[k,+(v/1e6).toFixed(1)])),heap:+(performance.memory.usedJSHeapSize/1e6).toFixed(1),arraybuf:0}))
  await p.waitForTimeout(500);const n0=R.length,b0=R.reduce((a,r)=>a+r[0],0)
  console.log(JSON.stringify({modo:cel?'cel':'pc',Q,arquivos:n0,MB:+(b0/1e6).toFixed(2),...abre}))
  if(process.env.LISTA)for(const r of R.sort((a,b)=>b[0]-a[0]))console.log((r[0]/1e6).toFixed(2),r[1])
  await p.evaluate(()=>{__c.seco=true;window.__ate=__c.quais.length;return Promise.race([app.completo,new Promise(r=>setTimeout(r,20000))])})
  await p.addScriptTag({path:__dirname+'/piloto.js'})
  await p.evaluate(()=>{app.saving=true;try{app.menu.close()}catch{};app.still=false;app.quality();state.seed=1111;state.reset(0,'chase');app.fuga.begin();game.draw(state,0,null,false)})
  if(process.env.LISTA)console.log('texturas MB',await p.evaluate(()=>__tex.filter(t=>t[0]>1).map(t=>t[0]+(t[1]==='alvo'?'a':'')).join(' ')))
  const cdp=await ctx.newCDPSession(p)
  if(process.env.PERFIL)await cdp.send('Profiler.enable')
  for(const d of pontos){
    const r=await p.evaluate(d=>{
      const s=state,g=game,c=__c,dr=g.draw,seg=1/60;g.draw=()=>{};fotografa({segue:1,ate:d-12});g.draw=dr
      const links=c.links
      // aquece caches antes de medir
      for(let i=0;i<8;i++)fotografa({segue:1,seg,filme:1})
      c.calls=c.tris=c.up=0;const N=60,tick=[],draw=[];let k=0
      for(let i=0;i<N;i++){
        g.draw=()=>{};let a=performance.now();fotografa({segue:1,seg,filme:1});tick.push(performance.now()-a);g.draw=dr
        a=performance.now();g.draw(s,s.time,null,false);draw.push(performance.now()-a)
      }
      gc();const h0=performance.memory.usedJSHeapSize;for(let i=0;i<20;i++)g.draw(s,s.time+i*1e-4,null,false);const lixo=(performance.memory.usedJSHeapSize-h0)/20
      const q=(a,f)=>+a.slice().sort((x,y)=>x-y)[Math.floor(a.length*f)].toFixed(2)
      return {d:Math.round(s.d),viat:s.chase.cops.length,calls:Math.round(c.calls/(N+20)),ktris:Math.round(c.tris/(N+20)/1e3),upKB:Math.round(c.up/(N+20)/1e3),tick:[q(tick,.5),q(tick,.95)],draw:[q(draw,.5),q(draw,.95),q(draw,.999)],lixoKB:Math.round(lixo/1e3),novosShaders:c.links-links,res:[g.mainTarget.width,g.mainTarget.height,g.canvas.width,g.canvas.height],geos:g.r.info.memory.geometries,tex:g.r.info.memory.textures}
    },d)
    console.log(JSON.stringify(r))
  }
  if(process.env.TRIS)console.log('triângulos por quadro (milhares) e chamadas, média de 24 quadros em cada ponto\n'+await p.evaluate(pontos=>{
    const g=game,s=state,r=g.r,real=r.renderBufferDirect,out=[];let q=null
    r.renderBufferDirect=function(cam,sc,geo,mat,o,grp){
      const a=r.info.render.triangles,x=real.call(r,cam,sc,geo,mat,o,grp),n=r.info.render.triangles-a
      if(q){const t=r.getRenderTarget(),onde=t===g.mainTarget?'cena':t===g.mirrorTex?'espelho':g.cubos.includes(t)?'sonda':t===g.shadowTex?'sombra':!t||!t.depthBuffer?'pos':'lago',nome=onde+' / '+(o.name||o.parent?.name||mat.name||'?').replace(/ [\d]+( . [\d]+)?$/,'');const i=q[nome]??=[0,0];i[0]+=n;i[1]++;const j=q['= '+onde]??=[0,0];j[0]+=n;j[1]++}
      return x
    }
    for(const d of pontos){
      const dr=g.draw;g.draw=()=>{};if(s.d>d)s.reset(0,'chase');fotografa({segue:1,ate:d-6});g.draw=dr
      for(let i=0;i<6;i++)fotografa({segue:1,seg:1/60,filme:1});q={}
      for(let i=0;i<24;i++)fotografa({segue:1,seg:1/60,filme:1})
      out.push(Math.round(s.d)+' m: '+Object.entries(q).sort((a,b)=>b[1][0]-a[1][0]).slice(0,22).map(([k,v])=>k+' '+(v[0]/24e3).toFixed(0)+'k/'+(v[1]/24).toFixed(1)).join(' | '));q=null
    }
    r.renderBufferDirect=real;return out.join('\n')
  },pontos))
  if(process.env.ALOCA){
    await cdp.send('HeapProfiler.enable')
    await p.evaluate(()=>{if(state.d>300)state.reset(0,'chase');const dr=game.draw;game.draw=()=>{};fotografa({segue:1,ate:900});game.draw=dr;for(let i=0;i<60;i++)fotografa({segue:1,seg:1/60,filme:1})})
    await cdp.send('HeapProfiler.startSampling',{samplingInterval:512,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
    await p.evaluate(()=>{for(let i=0;i<600;i++)fotografa({segue:1,seg:1/60,filme:1})})
    const {profile}=await cdp.send('HeapProfiler.stopSampling'),soma=new Map();let tot=0
    const anda=(n,pai)=>{const f=n.callFrame,k=(f.functionName||'(sem nome)')+' '+f.url.split('/').pop().slice(0,14)+':'+f.lineNumber+':'+f.columnNumber+' <- '+pai;if(n.selfSize){soma.set(k,(soma.get(k)||0)+n.selfSize);tot+=n.selfSize}for(const c of n.children)anda(c,f.functionName)}
    anda(profile.head,'')
    console.log('lixo por quadro KB',(tot/600/1e3).toFixed(1));for(const [k,v] of [...soma].sort((a,b)=>b[1]-a[1]).slice(0,28))console.log((v/600/1e3).toFixed(2),k)
  }
  if(process.env.ENGASGO){
    // Dirige 2,6 km a 160 km/h e aponta os quadros mais caros do processador, com o que rodou em cada um.
    console.log('engasgos\n'+await p.evaluate(async()=>{
      const g=game,s=state,m=g.mundo||g,custo={},dentro=[]
      const mede=(o,nome,f)=>{if(!o||typeof o[f]!=='function')return;const real=o[f];o[f]=function(...a){const t=performance.now(),i=dentro.length;dentro.push(0);try{return real.apply(this,a)}finally{const dt=performance.now()-t,filho=dentro[i];dentro.length=i;if(i)dentro[i-1]+=dt;custo[nome]=(custo[nome]||0)+dt-filho}}}
      for(const f of ['stream','updateTraffic','shadow','mirror','reflections','updateCar','positionCamera'])mede(g,f,f)
      for(const [n,o] of Object.entries({...m,...g}))if(o&&typeof o==='object'&&!['r','scene','rig','camera'].includes(n)){mede(o,n+'.update','update');mede(o,n+'.populate','populate');mede(o,n+'.apply','apply');mede(o,n+'.sync','sync');mede(o,n+'.finish','finish');mede(o,n+'.get','get')}
      mede(g.r,'render','render')
      const L=m.landscape||g.landscape,q=[],dr=g.draw;if(s.d>100)s.reset(0,'chase');fotografa({segue:1,seg:.01,ate:140})
      while(s.d<2740){
        g.draw=()=>{};fotografa({segue:1,seg:1/60,filme:1});g.draw=dr
        await new Promise(r=>setTimeout(r));while(L?.busy)await new Promise(r=>setTimeout(r,2))
        for(const k in custo)delete custo[k];const t=performance.now(),up=__c.up,l=__c.links;g.draw(s,s.time,null,false)
        q.push([performance.now()-t,Math.round(s.d),__c.up-up,__c.links-l,{...custo}])
      }
      const soma={};for(const x of q)for(const k in x[4])soma[k]=(soma[k]||0)+x[4][k]
      const o=q.map(x=>x[0]).sort((a,b)=>a-b),pc=f=>o[Math.floor(o.length*f)].toFixed(1)
      q.sort((a,b)=>b[0]-a[0])
      return q.length+' quadros ms: metade '+pc(.5)+' 95% '+pc(.95)+' 99% '+pc(.99)+' pior '+q[0][0].toFixed(1)+', acima de 8 ms: '+q.filter(x=>x[0]>8).length+'\n'+
        'por quadro: '+Object.entries(soma).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+(v/q.length).toFixed(2)).join('  ')+'\n'+
        q.slice(0,14).map(x=>x[0].toFixed(1)+' ms em '+x[1]+' m, sobe '+Math.round(x[2]/1e3)+' KB'+(x[3]?', '+x[3]+' shader':'')+': '+Object.entries(x[4]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>k+' '+v.toFixed(1)).join(', ')).join('\n')
    }))
  }
  if(process.env.PERFIL){
    await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start')
    await p.evaluate(()=>{for(let i=0;i<240;i++)fotografa({segue:1,seg:1/60,filme:1})})
    const {profile}=await cdp.send('Profiler.stop'),self=new Map(),dt=profile.timeDeltas,id=new Map(profile.nodes.map(n=>[n.id,n]));let tot=0
    profile.samples.forEach((s,i)=>{const n=id.get(s),k=n.callFrame.functionName+' '+n.callFrame.url.split('/').pop()+':'+n.callFrame.lineNumber+':'+n.callFrame.columnNumber;self.set(k,(self.get(k)||0)+dt[i]);tot+=dt[i]})
    console.log('perfil ms/quadro',(tot/240/1e3).toFixed(2));for(const [k,v] of [...self].sort((a,b)=>b[1]-a[1]).slice(0,40))console.log((v/240/1e3).toFixed(3),k)
  }
  console.log(JSON.stringify(await p.evaluate(()=>({fim:Object.fromEntries(Object.entries(__mem).map(([k,v])=>[k,+(v/1e6).toFixed(1)])),links:__c.links,tarde:__c.quais.slice(window.__ate||0),heap:+(performance.memory.usedJSHeapSize/1e6).toFixed(1)}))),'baixado depois',((R.reduce((a,r)=>a+r[0],0)-b0)/1e6).toFixed(2))
  await b.close()
})()
