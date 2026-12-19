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
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,offline:true})
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(rate)})
  p.on('pageerror',e=>console.error(e))
  await p.addInitScript(()=>{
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
  })
  await p.goto(pathToFileURL(resolve(path)).href,{waitUntil:'load',timeout:60000})
  await p.waitForFunction(()=>window.times.frame,undefined,{timeout:60000})
  console.log(await p.evaluate(()=>({device:document.body.dataset.device,...times,heapMB:Math.round(performance.memory.usedJSHeapSize/1048576),marks:performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)])})))
 }finally{await browser.close()}
}
