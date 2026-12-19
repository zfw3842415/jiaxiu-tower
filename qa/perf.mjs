import {chromium} from 'playwright-core'
import {pathToFileURL} from 'url'
import {resolve} from 'path'
let b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
let p=await b.newPage({viewport:{width:1440,height:900}})
p.on('console',msg=>console.log(msg.type(),msg.text().slice(0,650)))
await p.addInitScript(()=>{
  let draw=WebGL2RenderingContext.prototype.drawElements
  let total=0,calls=0
  WebGL2RenderingContext.prototype.drawElements=function(...a){total+=a[1]/3;calls++;return draw.apply(this,a)}
  let last=performance.now(), first=true
  function track(){
    const now=performance.now()
    if(first&&calls){console.log('first render (ms)',now.toFixed(),total,calls);first=false}
    if(calls>0){
      window.stats??=[]
      window.stats.push([now-last,total,calls])
    }
    last=now;total=0;calls=0
    requestAnimationFrame(track)
  }
  requestAnimationFrame(track)
})
await p.goto(pathToFileURL(resolve('index.html')).href)
for(const key of ['x','4','2']){
 await p.keyboard.press(key)
 await p.waitForTimeout(2400)
 await p.evaluate(()=>{window.stats=[]})
 await p.waitForTimeout(3000)
 console.log(key,await p.evaluate(()=>[window.stats.length/3,window.stats.slice(-5),performance.memory.usedJSHeapSize]))
}
}finally{await b.close()}
