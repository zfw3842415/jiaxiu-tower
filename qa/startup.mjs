import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
const [path='index.html',rate='1',runs='3']=process.argv.slice(2)
const html=await readFile(path)
console.log(path,'bytes',html.length,'gzip',gzipSync(html).length)
for(let i=0;i<Number(runs);i++){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
 try{
  const errors=[]
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,offline:true})
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(rate)})
  const trace=process.argv.includes('--trace')
  if(trace){
    await cdp.send('Profiler.enable')
    await cdp.send('Profiler.start')
  }
  p.on('pageerror',e=>errors.push(e.stack))
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,512))})
  await p.addInitScript(profile=>{
    const timings={}
    window.times=timings
    const log=k=>timings[k]=Math.round(performance.now())
    const obs=new MutationObserver(()=>{
      if(document.body?.classList.contains('ready')){
        log('ready');obs.disconnect()
        requestAnimationFrame(()=>requestAnimationFrame(()=>log('frame')))
      }
    })
    obs.observe(document,{attributes:true,subtree:true,attributeFilter:['class']})
    let count=0
    const proto=WebGL2RenderingContext.prototype
    if(profile)for(const name of ['shaderSource','compileShader','linkProgram','getProgramInfoLog','getProgramParameter','getAttribLocation','getUniformLocation','useProgram','createProgram','drawElements','drawArrays','drawElementsInstanced','texSubImage2D','texImage2D','generateMipmap','bufferData','getError','getShaderParameter','getShaderInfoLog']){
      const method=proto[name]
      proto[name]=function(...args){
        const start=performance.now()
        const result=method.apply(this,args)
        const end=performance.now()
        if(name==='linkProgram'&&!timings.ready)performance.mark('linked '+this.getAttachedShaders(args[0]).map(s=>this.getShaderSource(s).length))
        if(!timings.ready&&end-start>22)performance.mark(name+' '+Math.round(end-start)+(name==='getProgramInfoLog'?' len '+this.getAttachedShaders(args[0]).map(s=>this.getShaderSource(s).length):''))
        return result
      }
    }
    const draw=proto.drawElements
    proto.drawElements=function(...a){
      if(!count++)log('shadow')
      return draw.apply(this,a)
    }
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(...a){
      if(a[0]==='webgl2')log('webgl')
      return get.apply(this,a)
    }
  },path.includes('profile'))
  await p.goto(pathToFileURL(resolve(path)).href,{waitUntil:'load',timeout:60000})
  await p.waitForFunction(()=>window.times.frame,undefined,{timeout:60000})
  if(errors.length)throw Error(errors.join('\n'))
  if(trace){
    const {profile}=await cdp.send('Profiler.stop')
    const s=profile.nodes.filter(n=>n.hitCount>0).sort((a,b)=>b.hitCount-a.hitCount).slice(0,12)
    const snippet=n=>{
      const {lineNumber:l,columnNumber:c,functionName:f}=n.callFrame
      const line=html.toString('utf8').split('\n')[l]
      return [n.hitCount,f,l,c,l<0?'':line?.slice(c,c+81)]
    }
    console.table(s.map(snippet))
  }
  console.log(await p.evaluate(()=>({device:document.body.dataset.device,assembly:document.body.dataset.assembly,...times,heapMB:Math.round(performance.memory.usedJSHeapSize/1048576),marks:performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)])})))
 }finally{await browser.close()}
}
