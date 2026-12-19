import {chromium} from "playwright-core"
import {resolve} from "node:path"
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,downloadsPath:resolve("qa")})
try{
for (const offline of [false,true]){
 const c=await browser.newContext({acceptDownloads:true,offline})
 const p=await c.newPage()
 await p.goto(pathToFileURL(resolve('index.html')).href)
 await p.waitForSelector("body.ready")
 for(const method of ["data","blob"]){
   const [dl]=await Promise.all([p.waitForEvent('download',{timeout:18000}),p.evaluate(k=>{
   const a=document.createElement('a'),canvas=document.createElement('canvas')
   canvas.width=480;canvas.height=320
   const f=canvas.getContext('2d')
   const rgba=f.createImageData(480,320)
   for(let i=0;i<rgba.data.length;i++)rgba.data[i]=Math.random()*256
   f.putImageData(rgba,0,0)
   a.download="甲秀楼·测试.png"
   document.body.append(a)
   if(k==="data"){a.href=canvas.toDataURL("image/png");a.click()}
   else canvas.toBlob(b=>{a.href=URL.createObjectURL(b);a.click()})
   },method)])
   console.log({method,offline,failure:await dl.failure()})
 }
 await c.close()
}
}finally{await browser.close()}
