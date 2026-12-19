import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
const {page,browser}=await studio(1280,800)
try{
  const shots=await page.evaluate(()=>{
    const cn=document.createElement('canvas'),ctx=cn.getContext('2d')
    cn.width=1280;cn.height=800
    ctx.imageSmoothingQuality='high'
    const out={}
    for(const [name,t,v] of [
      ['plinth',4,[6.431,2.713,20.641,2.41,2.935,11,39]],
      ['stone',3,[-31.38,2.572,9.181,-25.561,3.051,-4.71,37.236]],
      ['roof',5,[12.41,17.677,17.37,0,17.324,2.119,51.963]],
      ['prow',35.12,'movie'],
      ['landing',3,[-18.692,6.818,61.376,-4.988,10.304,0,38.14]],
      ['arch',1,[16.4,2.416,8.254,17.112,2.829,-8.913,37.85]]
    ]){
      shot(t,v)
      ctx.drawImage(document.getElementById('view'),0,0,1280,800)
      out[name]=cn.toDataURL('image/png').split(',')[1]
    }
    return out
  })
  for(const [name,data] of Object.entries(shots))await writeFile('qa/'+name+'.png',Buffer.from(data,'base64'))
}finally{await browser.close()}
