// Generate after "node qa/landmarks.mjs publish". Each image shows the
// complete output from one scene camera. No photographic backplate.
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const scenes=[
  ['仰望楼匾',1260,'贴金字与木格扇'],
  ['寿纹花窗',1260,'圆窗与石栏'],
  ['临水初灯',1120,'檐灯与桥影'],
  ['城南胜迹',1120,'牌坊与涵碧亭'],
  ['卷脊石雕',1260,'卷草脊饰与透雕横枋'],
  ['瓦当近看',1260,'筒瓦与滴水']
]
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage()
 await p.evaluate(()=>{
   window.canvas=document.createElement('canvas')
   canvas.width=3840;canvas.height=3000
   window.ctx=canvas.getContext('2d',{alpha:false})
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
   const sand='#fff1d5',gold='#d9a660',pale='#bfcecb'
   ctx.fillStyle='#101e26';ctx.fillRect(0,0,3840,3000)
   function txt(s,x,y,px,color=sand,style='ui',align='left'){
     ctx.fillStyle=color;ctx.textAlign=align
     ctx.font=px+'px '+(style==='ink'?'"STXingkai",KaiTi,serif':style==='number'?'Georgia,serif':'"Microsoft YaHei",sans-serif')
     ctx.fillText(s,x,y)
   }
   txt('甲秀楼',68,133,115,sand,'ink')
   ctx.fillStyle='#b44030';ctx.fillRect(428,42,55,94)
   txt('贵',455,82,38,sand,'ink','center');txt('阳',455,124,38,sand,'ink','center')
   txt('古 建 近 景',3758,97,52,sand,'ui','right')
   txt('南明河畔   /   三维场景实机渲染',3758,143,29,pale,'ui','right')
   window.captionFrame=(i,w,title,note,image)=>{
     const h=i<3?1680:840
     const y=i<3?188:1984
     const x=[70,1360,2650,70,1220,2510][i]
     if(image.width*h!==image.height*w)throw Error('Unexpected aspect ratio for '+title)
     ctx.drawImage(image,x,y,w,h)
     txt('0'+(i+1),x,y+h+63,36,gold,'number')
     txt(title,x+83,y+h+66,43)
     txt(note,x+w-3,y+h+62,30,pale,'ui','right')
   }
   ctx.fillStyle='#526063';ctx.fillRect(70,2934,3700,1)
   txt('地图数据 © OpenStreetMap 贡献者   ·   openstreetmap.org/copyright',3770,2976,23,pale,'ui','right')
 })
 for(const [i,[title,w,note]] of scenes.entries()){
   const data=await readFile('甲秀楼·'+title+'.jpg','base64')
   await p.evaluate(async ([i,w,title,note,data])=>{
     const image=new Image()
     image.src='data:image/jpeg;base64,'+data
     await image.decode()
     window.captionFrame(i,w,title,note,image)
   },[i,w,title,note,data])
 }
 const jpeg=await p.evaluate(()=>canvas.toDataURL('image/jpeg',.961).split(',')[1])
 const bytes=Buffer.from(jpeg,'base64')
 assert(bytes.length>500000)
 const path='甲秀楼·古建近景.jpg'
 await writeFile(path,bytes)
 console.log(path,3840,3000,bytes.length)
}finally{await browser.close()}
