// Follow the public route from the roof tiles out to the tree-lined bend,
// using the actual pointer and wheel handlers in the shipped page.
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const file=process.argv[2]||'甲秀楼-离线超清.html'
const live=file.startsWith('https://')
const url=live?new URL(file):pathToFileURL(resolve(file))
url.searchParams.set('view','tiles')
const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1152,height:902},offline:!live})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  const library=live?p.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/flora.json'),{timeout:75000}):null
  const doc=await p.goto(url.href,{timeout:75000})
  if(live){
    assert((await doc.body()).equals(await readFile('index.html')),'Stale published HTML')
    assert((await (await library).body()).equals(await readFile('materials/flora.json')),'Stale shoot data')
  }
  await p.waitForSelector('body.ready[data-leaves=models][data-flora=full]',{timeout:60000})
  await p.keyboard.press('h')
  const frames=n=>p.evaluate(count=>new Promise(done=>{
    const step=()=>--count>0?requestAnimationFrame(step):done()
    requestAnimationFrame(step)
  }),n)
  await p.mouse.move(576,451)
  await p.mouse.down()
  await p.mouse.move(530,464,{steps:3})
  await p.mouse.up()
  const save=async name=>{
    const png=await p.screenshot({path:'qa/'+(live?'live-':'')+'retreat-'+name+'.png'})
    const seen=await p.evaluate(async src=>{
      const img=new Image()
      img.src='data:image/png;base64,'+src
      await img.decode()
      const out=document.createElement('canvas')
      out.width=72;out.height=56
      const ctx=out.getContext('2d')
      ctx.drawImage(img,0,0,72,56)
      const a=ctx.getImageData(25,17,22,22).data
      let foliage=0,low=255,high=0
      for(let i=0;i<a.length;i+=4){
        if(a[i+1]>a[i]*1.04&&a[i+1]>1.24*a[i+2])foliage++
        low=Math.min(low,a[i+1])
        high=Math.max(high,a[i+1])
      }
      return [foliage/484,high-low]
    },png.toString('base64'))
    assert(seen[0]<.64&&seen[1]>64,'Centre of the view is blank or hidden by leaves')
    console.log(name,'centre green %',Math.round(seen[0]*100),'contrast',seen[1])
  }
  for(let i=0;i<6;i++){
    await p.mouse.wheel(0,352)
    await frames(i===5?25:4)
    if(i===3)await save('middle')
  }
  await save('bank')
  await p.mouse.down()
  await p.mouse.move(564,464)
  await p.mouse.up()
  await p.mouse.wheel(0,-290)
  await frames(19)
  await save('closer')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
