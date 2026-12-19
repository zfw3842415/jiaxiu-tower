// Exercise public entry links on the actual release bundle, with no renderer
// instrumentation. Pass a URL to check a deployment instead of the archive.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {heritage} from '../src/vantages.js'

const [base=pathToFileURL(resolve('甲秀楼-离线超清.html')).href,profile='both',views='all',name='focus']=process.argv.slice(2)
assert.match(name,/^[a-z0-9-]+$/)
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
  for(const mobile of [true,false]){
    const device=mobile?'phone':'desktop'
    if(profile!=='both'&&profile!==device)continue
    const p=await browser.newPage({viewport:mobile?{width:Number(process.argv[6]||390),height:Number(process.argv[7]||844)}:{width:1440,height:900},
      deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,400))})
    for(const v of [...heritage,{slug:'aerial',label:'河湾全景'}]){
      if(views!=='all'&&!views.split(',').includes(v.slug))continue
      const url=new URL(base)
      url.searchParams.set('view',v.slug)
      await p.goto(url.href,{timeout:65000})
      await p.waitForSelector('body.ready[data-flora=full][data-carvings=full][data-balconies=full][data-leaves=models][data-maps=full][data-sky=volume][data-visibility=full][data-patina=full][data-riverside=full][data-westbank=full][data-summer=full]',{timeout:60000})
      assert.equal(await p.getAttribute('body','data-device'),device)
      assert.equal(await p.locator('#daylight .label').textContent(),v.blue?'初灯':'晴昼')
      assert(await p.locator('#details').isHidden())
      assert(await p.locator('#locations').isHidden())
      const panel=v.slug==='aerial'?'#locations':'#details'
      assert.equal(await p.locator(panel+' [aria-pressed=true]').textContent(),v.label)
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
      await p.screenshot({path:'qa/'+name+'-'+device+'-'+v.slug+'.png'})
      console.log(device,v.label,await p.evaluate(()=>document.querySelector('canvas').width))
      assert.deepEqual(errors,[])
    }
    await p.close()
  }
}finally{await browser.close()}
