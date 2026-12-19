import {shotCount,shotLength} from './sequence.mjs'
import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
const {browser,page}=await studio(1280,720)
try{
 for(const row of ['movie','tour']){
 const out=await page.evaluate(({row,shotCount,shotLength})=>{
  const num=row==='movie'?shotCount*4:16
  const cn=document.createElement('canvas')
  cn.width=1536;cn.height=216*(num/4)
  const ctx=cn.getContext('2d'),src=document.querySelector('canvas')
  for(let i=0;i<num;i++){
    const t=row==='movie'?(Math.floor(i/4)+(i%4)*.332)*shotLength:i/num*Math.PI*2
    const pos=window.shot(t,row)
    const x=i%4*384,y=Math.floor(i/4)*216
    ctx.drawImage(src,x,y,384,216)
    ctx.fillStyle='white'
    ctx.fillText(i+'  '+pos[0].map(v=>v.toFixed()).join(', '),x+6,y+16)
  }
  return cn.toDataURL().split(',')[1]
 },{row,shotCount,shotLength})
 await writeFile('qa/'+row+'.png',Buffer.from(out,'base64'))
 }
}finally{await browser.close()}
