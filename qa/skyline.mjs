// Recreate the aspect ratios of the seven reference frames. No photo files
// or browser network access are needed. High-resolution output is 2x.
import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const [tag='city',ids='bcdefoagkl']=process.argv.slice(2)
assert.match(tag,/^[a-zA-Z0-9-]+$/)
const dimensions=[[678,452],[1024,702],[1200,983],[1200,826],[1024,711],[1024,753],[739,447]]
const {page,browser}=await studio(1024,702)
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
try{
  const presets=await page.evaluate(()=>views)
  const angles={
    o:[-18.692,6.818,61.376,-4.988,10.304,0,38.14],
    k:[-65,74,-129,-95,12,25,49],
    l:[-84,16,-22,-105,5,14,47],
    r:[6,13,21,0,17,0,49],
    n:[22,9.4,48,-15,12.6,-124,39],
    s:[-22.45,14.68,63.06,-2.9,6.766,-2.58,39],
    m:[-27,17,-42,-63,12,-68,53],
    w:[-21,12,-10,-23,8,103,57],
    y:[20,27,97,-25,21,-180,28]
  }
  for(const id of ids){
    const i='abcdefg'.indexOf(id)
    const pos=presets[i]||angles[id]
    assert(pos)
    const [width,height]=dimensions[i]||[1280,800]
    await page.setViewportSize({width,height})
    await page.waitForFunction(w=>document.querySelector('#view').width===2*w,width)
    const [data,info]=await page.evaluate(([pos,id])=>{
      const info=shot(2.83,pos,id==='a'?[0,0,1]:[1,0,0])
      return [document.getElementById('view').toDataURL('image/png').split(',')[1],info]
    },[pos,id])
    console.log(id,info.slice(1,3))
    await writeFile('qa/'+tag+'-'+id+'.png',Buffer.from(data,'base64'))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
