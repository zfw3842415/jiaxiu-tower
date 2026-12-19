// Optional artwork regeneration on a machine with the original typefaces.
// Normal builds and the deployed page use the checked-in, pre-rendered sheet.
import {saveInk} from './ink-png.mjs'
import {labels,columns} from '../src/menu.js'
import {chromium} from 'playwright-core'
import {inscriptions} from '../src/inscriptions.js'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage()
  const art=await page.evaluate(({layout,labels,columns})=>{
    function png(card,ink=[255,255,255],steps=255){
      const {width,height}=card,data=card.getContext('2d').getImageData(0,0,width,height).data
      const bytes=new Uint8Array((width+1)*height)
      for(let y=0,j=3;y<height;y++)for(let i=0;i<width;i++,j+=4)
        bytes[y*(width+1)+i+1]=Math.round(Math.round(data[j]*steps/255)*255/steps)
      let raw=''
      for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384))
      return {width,height,ink,alpha:btoa(raw)}
    }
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
      // The gold leaf is applied to individual reliefs on the board. Use
      // the ink bounds of each character, independent of its type advance.
      const hall=text==='樓秀甲',gate=text==='蹟勝南城'
      if(hall||gate){
        if(hall)c.font='bold 297px KaiTi'
        c.lineJoin='round';c.strokeStyle='white'
        c.lineWidth=hall?10:1.5
        ;[...text].forEach((ch,i)=>{
          const m=c.measureText(ch)
          const width=m.actualBoundingBoxLeft+m.actualBoundingBoxRight
          const height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
          c.save()
          c.translate(step*(i+.5),h*.507)
          c.scale((hall?(ch==='甲'?.715:.797):.821)*step/width,(hall?.792:.659)*h/height)
          const dx=(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2
          const dy=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
          c.strokeText(ch,dx,dy);c.fillText(ch,dx,dy)
          c.restore()
        })
        c.restore()
        return
      }
      const bounds=c.measureText(text)
      const center=title?h/2+(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)/2:h*.552
      ;[...text].forEach((ch,i)=>c.fillText(ch,vertical?w/2:step*(i+.5),vertical?step*(i+.5):center,title?296:seal?99:vertical?125:Math.min(288,step*.795)))
      c.restore()
    }
    for(const [text,rect] of Object.entries(layout))render(c,text,...rect)
    output.lettering=png(sheet,undefined,31)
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
      output[name]=png(card,{title:[255,243,214],seal:[255,241,201],loading:[255,222,158]}[name])
    }
    const menu=document.createElement('canvas')
    const step=60,line=72
    menu.width=step*columns;menu.height=line*labels.length
    const pen=menu.getContext('2d')
    pen.fillStyle='white'
    pen.font='58px STXingkai'
    pen.textAlign='center';pen.textBaseline='middle'
    labels.forEach((text,row)=>{
      const m=pen.measureText(text)
      const y=(row+.5)*line+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
      let x=0
      for(const ch of text){
        const w=ch===' '?step*.25:ch==='·'?step*.5:step
        pen.fillText(ch,x+w/2,y,w*.97)
        x+=w
      }
    })
    output.menu=png(menu,undefined,31)
    return output
  },{layout:inscriptions,labels,columns})
  for(const [name,data] of Object.entries(art))await saveInk(name,data)
}finally{await browser.close()}
