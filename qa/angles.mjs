import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
const angles={
 h:[.34,15.44,10.25,-17.02,13.29,204,40.9],
 j:[.15,11.167,-17.87,55.11,4.89,-61.831,51.756],
 k:[-14,123.18,.22,-14,0,-.15,45.918],
 m:[-33.561,5.873,-3.74,-49.27,7.899,-.681,42.463],
 n:[-12,6.03,-8.4,-19,5.2,-8.21,42],
 o:[-18.692,6.818,61.376,-4.988,10.304,0,38.14]
}
const [name='v',ids='becdfgh',w='1100',h='740',t='1.2',sky='0',custom]=process.argv.slice(2)

const {page,browser}=await studio(+w,+h)
try{
 const views=await page.evaluate(()=>window.views)
 views.forEach((v,k)=>angles['abcdefg'[k]]=v)
 if(custom)Object.assign(angles,JSON.parse(custom))
 for(const id of ids){
  const phase=id==='a'?[0,0,1]:[0,1,2].map(n=>n===Number(sky)?1:0)
  const [data,info]=await page.evaluate(([t,c,d])=>{const out=shot(t,c,d);return [document.getElementById('view').toDataURL('image/png').split(',')[1],out]},[+t,angles[id],phase])
  console.log(id,info)
  await writeFile('qa/'+name+id+'.png',Buffer.from(data,'base64'))
 }
}finally{await browser.close()}
