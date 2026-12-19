// Architecture-only camera checks. Keep a record of the actual WebGL output
// without moving the normal user's camera or adding test hooks to production.
import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [tag='model',ids='ftszaeg',quality='1']=process.argv.slice(2)
assert.match(tag,/^[a-z0-9-]+$/)
const views={
  f:[.41,6.47,18.6,0,15.77,0,53.18],
  t:[-22.7,4.56,23.89,0,13.38,0,44.389],
  s:[-24.9,5.764,-4.55,0,13.712,.91,54.77],
  z:[7.783,17.71,14.689,.12,16.911,.49,48.177],
  a:[-79.04,6.01,.108,-64.28,8.34,.09,35.491],
  e:[-73.59,5.68,.023,-64.33,9.466,-.045,37.641],
  g:[-73.375,6.644,6.588,-64.24,8.06,.05,48.67],
  d:[.73,6.49,11.29,0,8.37,4.639,55.33],
  p:[-25.81,6.15,-8.95,-48.42,7.09,-1.11,23.8],
  l:[-21.44,2.88,29.727,-1.19,12.282,0,45.87],
  n:[-16.58,7.276,26.54,-.02,12.674,.795,49.68],
  b:[-.429,12.033,8.32,0,13.151,4.217,45.812],
  h:[2.96,20.16,8.386,.134,19.85,2.38,43.6],
  k:[-67.56,6.568,-.83,-64.42,8.93,-.67,50.07],
  x:[-65.715,5.834,2.339,-64.35,5.949,1.952,48.715],
  y:[-80.89,5.952,-.15,-64.763,7.133,-.047,43.09],
  w:[-76.282,5.573,.19,-64.717,9.991,-.05,38.67],
  v:[.026,6.96,21.923,0,16.304,0,46.51],
  u:[-28.55,5.848,-3.563,.015,12.48,.666,47.189],
  c:[-46.33,4.463,51.49,.114,13.644,.204,22.147],
  r:[-9.13,13.732,13.17,-1.66,15.131,2.544,37.613]
}
const {page,browser}=await studio(1280,900),errors=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,440))})
try{
  // The prominent plaques are geometry. Confirm that the two sets of
  // gilt vertices made it through the worker and still have depth.
  const glyphs=await page.evaluate(()=>{
    const seen=new Set(),marks=[new Set(),new Set()]
    stage.traverse(m=>{
      const a=m.geometry?.attributes
      if(!a?.kind||seen.has(a.kind))return
      seen.add(a.kind)
      for(let i=0;i<a.kind.count;i++)if(a.kind.getX(i)===129){
        const x=a.position.getX(i),z=a.position.getZ(i)
        const gate=x < -50
        marks[Number(gate)].add(Math.round(Math.abs(gate?x:z)*10000))
      }
    })
    return marks.map(set=>[...set].sort((a,b)=>a-b))
  })
  for(const [i,depths] of glyphs.entries()){
    assert(depths.length>=3&&depths.at(-1)-depths[0]>(i?150:300),'Missing front, bevel or return on sign '+i)
  }
  for(const id of ids){
    const config=views[id]
    assert(config)
    const [data,info]=await page.evaluate(([pos,id,q])=>{
      const info=shot(3.42,pos,id==='n'?[0,0,1]:id==='c'?[.381,.064,.555,1]:id==='t'?[0,1,0]:[1,0,0])
      const cn=document.createElement('canvas'),c=cn.getContext('2d')
      cn.width=1280*q;cn.height=900*q
      c.imageSmoothingQuality='high'
      c.drawImage(document.querySelector('#view'),0,0,cn.width,cn.height)
      return [cn.toDataURL('image/png').split(',')[1],info]
    },[config,id,Number(quality)])
    console.log(id,info.slice(1,3))
    await writeFile('qa/'+tag+'-'+id+'.png',Buffer.from(data,'base64'))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
