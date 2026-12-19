import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {inscriptions} from '../src/inscriptions.js'
const ink=Object.values(inscriptions)
const sheetSize=[0,1].map(i=>Math.max(...ink.map(region=>region[i]+region[2+i])))
const url=pathToFileURL(resolve('index.html')).href
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  for(const [w,h,dpr,mobile] of [[426,778,3,true],[320,640,2,true],[390,844,3,true],[1920,1080,1,false],[1536,864,2,false]]){
    const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,offline:true,hasTouch:mobile,isMobile:mobile})
    const p=await ctx.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(String(e)))
    await p.addInitScript(([width,height])=>{
      // Hold Three.js at its first frame to check the loading screen in isolation.
      const raf=window.requestAnimationFrame.bind(window),pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.startScene=()=>{window.requestAnimationFrame=raf;pending.forEach(fn=>raf(fn))}
      window.inkRegions=new Set()
      const original=CanvasRenderingContext2D.prototype.drawImage
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(image.naturalWidth===width&&image.naturalHeight===height)
          window.inkRegions.add(args.slice(0,4).join(','))
        return original.call(this,image,...args)
      }
    },sheetSize)
    await p.goto(url)
    assert.equal(await p.getAttribute('body','data-device'),mobile?'phone':'desktop')
    assert.equal(await p.locator('button .caption').count(),32)
    assert(await p.locator('.caption').evaluateAll(nodes=>nodes.every(n=>
      getComputedStyle(n,'::before').maskImage.startsWith('url("data:image/png'))))
    const initial=await p.evaluate(()=>Array.from(document.querySelectorAll('h1 img,#loader img'),i=>
      [i.alt,i.src.startsWith('data:image/png;base64,'),i.complete,i.naturalWidth,i.offsetWidth>0]))
    assert.deepEqual(initial,[['甲秀楼',true,true,900,true],['贵阳',true,true,100,true],['正在绘制甲秀楼…',true,true,1120,true]])
    assert.equal(await p.evaluate(()=>window.inkRegions.size),0)
    const titleBox=await p.locator('h1').boundingBox()
    if(mobile)await p.screenshot({path:'qa/loading-'+w+'.png'})
    await p.evaluate(()=>window.startScene())
    await p.waitForSelector('body.ready')
    assert.deepEqual(await p.evaluate(()=>[...window.inkRegions].sort()),ink.map(r=>r.join(',')).sort(),
      'The pavilion name and four couplet strips must use the exact embedded artwork regions')
    assert.deepEqual(await p.locator('h1').boundingBox(),titleBox)
    assert(await p.locator('#loader').isHidden())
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
    if(mobile){
      for(const [i,group] of [[1,'details'],[2,'locations']]){
        await p.locator('[data-view="'+i+'"]').tap()
        await p.waitForSelector('#'+group)
        assert(await p.locator('#'+group+' .caption,nav .caption').evaluateAll(labels=>labels.every(el=>{
          const box=el.getBoundingClientRect(),parent=el.parentNode.getBoundingClientRect()
          return box.left>=parent.left-1&&box.right<=parent.right+1&&box.left>=0&&box.right<=innerWidth
        })),group+' labels must fit on '+w)
        if(w===426)await p.screenshot({path:'qa/menu-'+group+'.png'})
      }
      await p.setViewportSize({width:h,height:w})
      assert.equal(await p.getAttribute('body','data-device'),'phone')
      assert(await p.locator('.tools .label').first().isHidden())
      assert(await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        return rect('#locations').bottom<rect('nav').top&&rect('.tools').left>rect('header').right
      }))
    }
    assert.deepEqual(errors,[])
    await ctx.close()
  }
}finally{await browser.close()}
