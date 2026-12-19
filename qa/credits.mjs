import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const target=process.argv[2]||'index.html'
const live=target.startsWith('https://')
const input=live?target:pathToFileURL(resolve(target)).href
const project='https://github.com/zfw3842415/jiaxiu-tower'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  for(const mobile of [false,true]){
    const sizes=mobile?[[390,844],[844,390],[320,640],[568,320],[690,360],[700,393],[932,430]]:
                       [[1440,900],[1024,768],[791,630],[620,668],[1920,1080]]
    const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,offline:!live,
      deviceScaleFactor:mobile?2:1,viewport:{width:sizes[0][0],height:sizes[0][1]}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,450))})
    const result=await p.goto(input,{timeout:60000})
    if(live){
      assert.equal(result.status(),200)
      assert((await result.body()).equals(await readFile('index.html')),'Published HTML differs')
    }
    await p.waitForSelector('body.ready',{timeout:60000})
    assert.equal(await p.locator('footer b').innerText(),'George')
    const urls=await p.locator('footer a').evaluateAll(nodes=>nodes.map(a=>[a.href,a.target,a.relList.contains('noopener')]))
    assert.deepEqual(urls,[project.slice(0,project.lastIndexOf('/')),project,'https://www.openstreetmap.org/copyright'].map(x=>[x,'_blank',true]))
    for(const [width,height] of sizes){
      await p.setViewportSize({width,height})
      await p.waitForFunction(w=>innerWidth===w,width)
      const fit=await p.evaluate(()=>{
        const blocks=Array.from(document.querySelectorAll('nav,#still,#tips'),el=>el.getBoundingClientRect())
        return Array.from(document.querySelectorAll('footer a'),a=>{
          const r=a.getBoundingClientRect()
          return r.height>=24&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
            blocks.every(b=>b.top>=r.bottom||b.bottom<=r.top||b.right<=r.left||b.left>=r.right)&&
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('a')===a
        })
      })
      assert(fit.length===3&&fit.every(Boolean),width+'x'+height+' footer overlap or blocked link '+fit)
      if(width===1440||width===390||width===320||width===844)
        await p.screenshot({path:'qa/'+(live?'live-':'')+'credits-'+width+'.png'})
    }
    await p.keyboard.press('h')
    assert(await p.locator('footer').isHidden())
    await p.keyboard.press('h')
    assert(await p.locator('footer').isVisible())
    assert.deepEqual(errors,[])
    console.log(mobile?'phone':'desktop',sizes.length,'sizes, all three links available')
    await p.close()
  }
}finally{await browser.close()}
