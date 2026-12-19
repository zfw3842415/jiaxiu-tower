import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const base=process.argv[2]||'https://localhost/jiaxiu-tower/'
const live=!!process.argv[2]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const index=await readFile('index.html'),recipe=JSON.parse(await readFile('materials/recipe.json','utf8'))
const map=await readFile('materials/jiaxiu.webp')
const sky=await readFile('materials/clouds.webp')
Object.assign(recipe.sha256,JSON.parse(await readFile('materials/carvings.json','utf8')).sha256)
Object.assign(recipe.sha256,JSON.parse(await readFile('materials/visibility.json','utf8')).sha256)
Object.assign(recipe.sha256,JSON.parse(await readFile('materials/flora.json','utf8')).sha256)
for(const [name,hex] of Object.entries(recipe.sha256)){
  assert.equal(createHash('sha256').update(await readFile('materials/'+name)).digest('hex'),hex)
}
try{
  for(const phone of [false,true]){
    const errors=[]
    const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},
      isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?3:1})
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,640))})
    if(phone&&!live)await p.addInitScript(()=>{
      Object.defineProperty(navigator,'gpu',{value:undefined})
      Object.defineProperty(window,'OffscreenCanvas',{value:undefined})
      Object.defineProperty(window,'Worker',{value:undefined})
    })
    if(!live)await p.route('**/*',async route=>{
      if(route.request().url()===base)return route.fulfill({body:index,contentType:'text/html'})
      const name=new URL(route.request().url()).pathname.split('/').at(-1)
      if(name==='flora.json')return route.fulfill({body:await readFile('materials/flora.json'),contentType:'application/json'})
      if(['balconies.webp','carvings.webp','visibility.webp','patina.webp','riverside.webp','westbank.webp','summer.webp'].includes(name))
        return route.fulfill({body:await readFile('materials/'+name),contentType:'image/webp'})
      if(route.request().url().includes('materials/clouds.webp'))return route.fulfill({body:sky,contentType:'image/webp'})
      if(route.request().url().includes('materials/jiaxiu.webp')){
        await new Promise(r=>setTimeout(r,1400))
        return route.fulfill({body:map,contentType:'image/webp'})
      }
      return route.abort()
    })
    const name='qa/'+(live?'online-':'surface-')+(phone?'phone':'desktop')
    const resp=await p.goto(base,{timeout:60000})
    assert.equal(resp.status(),200)
    assert(index.equals(await resp.body()))
    await p.waitForSelector('body.ready')
    const state=()=>p.evaluate(()=>({...document.body.dataset,gpu:!!navigator.gpu,width:document.querySelector('canvas').width}))
    console.log(name,'first frame',await state())
    assert.equal((await state()).facade,phone&&!live?'main':'worker')
    assert.equal((await state()).assembly,phone&&!live?'main':'worker')
    await p.waitForSelector('body[data-maps="full"][data-sky="volume"][data-flora="full"][data-balconies="full"][data-leaves="models"][data-carvings="full"][data-visibility="full"][data-patina=full][data-riverside=full][data-westbank=full][data-summer=full]',{timeout:60000})
    await p.waitForTimeout(900)
    console.log('after refinement',await state())
    await p.screenshot({path:name+'.png'})
    const click=async label=>{
      await p.locator('#resolution').click()
      if(label==='极致')await p.screenshot({path:name+'-menu.png'})
      await p.locator('#quality button').filter({hasText:label}).click()
      assert(await p.locator('#quality').isHidden())
    }
    for(const label of ['极致','流畅','高清','超清','自动']){
      await click(label)
      assert.equal(await p.locator('#quality button[aria-pressed=true]').textContent(),label)
      console.log(label,(await state()).width)
    }
    if(!phone){
      await p.keyboard.press('2')
      await p.getByText('飞檐彩绘',{exact:true}).click()
      await p.waitForTimeout(3250)
      await p.screenshot({path:name+'-roof.png'})
      await p.getByText('桥拱石砌',{exact:true}).click()
      await p.waitForTimeout(3450)
      await p.screenshot({path:name+'-stone.png'})
      await p.keyboard.press('1')
      await p.waitForTimeout(3400)
    }
    await p.keyboard.press('t')
    await p.keyboard.press('t')
    await p.waitForTimeout(3200)
    await p.screenshot({path:name+'-night.png'})
    if(!live&&phone)assert.equal((await state()).light,'analytic')
    assert.deepEqual(errors,[])
    await p.close()
  }
}finally{await browser.close()}
