import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const url=pathToFileURL(resolve('index.html')).href
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  for(const [w,h,dpr,mobile] of [[1920,1080,1,false],[1536,864,2,false],[390,844,3,true],[320,640,2,true]]){
    const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,offline:true,hasTouch:mobile,isMobile:mobile})
    const p=await ctx.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(String(e)))
    await p.addInitScript(()=>{
      window.inkRegions=new Set()
      const original=CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(image.naturalWidth===1024&&image.naturalHeight===3128)
          window.inkRegions.add(args.slice(0,4).join(','))
        return original.call(this,image,...args)
      }
    })
    await p.goto(url)
    await p.waitForSelector('body.ready')
    assert.equal(await p.evaluate(()=>window.inkRegions.size),9,'All plaques and the title use embedded artwork')
    assert.equal(await p.locator('h1 .inked canvas').count(),2)
    if(mobile)await p.screenshot({path:'qa/lettering-'+w+'.png'})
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
