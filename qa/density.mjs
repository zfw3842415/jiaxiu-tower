import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const url=pathToFileURL(resolve('index.html')).href
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  for(const [w,h,dpr,mobile] of [[1920,1080,1,false],[1536,864,2,false],[390,844,3,true]]){
    const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,offline:true,hasTouch:mobile,isMobile:mobile})
    const p=await ctx.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(String(e)))
    await p.goto(url)
    await p.waitForSelector('body.ready')
    const result=await p.evaluate(()=>{
      const v=document.querySelector('canvas'),gl=v.getContext('webgl2')
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      return {buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],window:[innerWidth,innerHeight],
        rect:[rect('#view').width,rect('#view').height],uiSpace:rect('.tools').left-rect('header').right}
    })
    console.log(w,h,dpr,result)
    assert.deepEqual(result.window,[w,h])
    assert.deepEqual(result.rect,[w,h])
    assert.deepEqual(result.buffer,[w*Math.max(2,dpr),h*Math.max(2,dpr)])
    assert(result.uiSpace>0,'The title and controls must not overlap')
    assert.deepEqual(errors,[])
    await ctx.close()
  }
}finally{await browser.close()}
