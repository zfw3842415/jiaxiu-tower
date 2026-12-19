// Optional artwork regeneration on a machine with the original typefaces.
// Normal builds and the deployed page use the checked-in, pre-rendered sheet.
import {crc32,deflateSync,inflateSync} from 'node:zlib'
import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import {inscriptions} from '../src/inscriptions.js'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage()
  const art=await page.evaluate(layout=>{
    const sheet=document.createElement('canvas')
    sheet.width=1024;sheet.height=2828
    const c=sheet.getContext('2d')
    for(const family of ['STXingkai','KaiTi']){
      c.font='120px monospace'
      const width=c.measureText('甲秀楼贵阳').width
      c.font='120px '+family+',monospace'
      const a=c.measureText('甲秀楼贵阳')
      c.font='120px monospace'
      if(width===a.width&&c.measureText('甲秀楼贵阳').actualBoundingBoxAscent===a.actualBoundingBoxAscent)throw Error('Missing '+family)
    }
    const output={}
    function render(c,text,x,y,w,h){
      const title=text==='甲秀楼',seal=text==='贵阳',vertical=h>w
      c.save()
      c.translate(x,y)
      c.beginPath();c.rect(0,0,w,h);c.clip()
      c.font=title?'292px STXingkai':seal?'98px KaiTi':'bold '+(vertical?121:277)+'px STXingkai,KaiTi,serif'
      c.textAlign='center'
      c.textBaseline='middle'
      c.fillStyle=title?'#fff3d6':seal?'#fff1c9':'white'
      const step=(vertical?h:w)/text.length
      const bounds=c.measureText(text)
      const center=title?h/2+(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)/2:h*.552
      ;[...text].forEach((ch,i)=>c.fillText(ch,vertical?w/2:step*(i+.5),vertical?step*(i+.5):center,title?296:seal?99:vertical?125:Math.min(288,step*.795)))
      c.restore()
    }
    for(const [text,rect] of Object.entries(layout))render(c,text,...rect)
    output.lettering=sheet.toDataURL().split(',')[1]
    for(const [name,text,w,h] of [['title','甲秀楼',900,300],['seal','贵阳',100,216],['loading','正在绘制甲秀楼…',1120,156]]){
      const card=document.createElement('canvas')
      card.width=w;card.height=h
      const pen=card.getContext('2d')
      if(name==='loading'){
        pen.font='122px STXingkai'
        pen.textAlign='center';pen.textBaseline='middle'
        pen.fillStyle='#ffde9e'
        const m=pen.measureText(text)
        const y=(h+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
        Array.from(text).forEach((ch,i)=>pen.fillText(ch,w*(i+.5)/text.length,y))
      }else render(pen,text,0,0,w,h)
      output[name]=card.toDataURL().split(',')[1]
    }
    return output
  },inscriptions)
  for(const [name,png] of Object.entries(art)){
    // Recompress the canvas encoder's fast PNG stream without changing pixels.
    const file=Buffer.from(png,'base64'),chunks=[],data=[]
    for(let p=8;p<file.length;){
      const size=file.readUInt32BE(p)+12
      if(file.toString('ascii',p+4,p+8)==='IDAT')data.push(file.subarray(p+8,p+size-4))
      else chunks.push(file.subarray(p,p+size))
      p+=size
    }
    const compressed=deflateSync(inflateSync(Buffer.concat(data)),{level:9})
    const body=Buffer.concat([Buffer.from('IDAT'),compressed])
    const uint=n=>{const field=Buffer.alloc(4);field.writeUInt32BE(n);return field}
    const end=chunks.pop()
    await writeFile('src/'+name+'.png',Buffer.concat([file.subarray(0,8),...chunks,uint(compressed.length),body,uint(crc32(body)),end]))
  }
}finally{await browser.close()}
