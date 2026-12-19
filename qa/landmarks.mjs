// Full-frame inspection and publication renders, from the real scene.
import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {heritage} from '../src/vantages.js'

const [tag='inspect',which='gtwbrp']=process.argv.slice(2)
assert.match(tag,/^[a-z0-9-]+$/)
const publish=tag==='publish'
const blue=[.381,.064,.555,1],day=[1,0,0]
const cameras={
  g:['城南胜迹',1920,1440,[-82.47,5.93,-.15,-64.763,7.51,-.047,48.004]],
  r:['卷脊石雕',1920,1280,[-76.69,5.573,.19,-64.717,10.05,-.05,40.225]],
  t:['仰望楼匾',1440,1920,[.331,6.993,20.12,0,20.93,0,55.67]],
  w:['寿纹花窗',1440,1920,[-24.137,5.945,-7.01,0,11.459,.803,66.497]],
  b:['临水初灯',1248,1872,[-35.417,2.156,38.998,.065,1.113,.091,58.614],blue],
  p:['瓦当近看',1920,1280,heritage.find(v=>v.slug==='tiles').wide],
  m:['临水竖屏',888,1920,heritage.find(v=>v.slug==='blue').tall,blue],
  s:['临水横屏',1920,1200,heritage.find(v=>v.slug==='blue').wide,blue]
}
const {page,browser}=await studio(1280,800)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
try{
  for(const id of which){
    const [title,w,h,pos,light=day]=cameras[id]
    const width=publish?w:w/2,height=publish?h:h/2
    const data=await page.evaluate(([pos,light,publish,width,height])=>{
      window.setPrintSize(width,height)
      shot(light[3]?13.275:3.42,pos,light)
      const src=document.querySelector('#view')
      if(src.width!==width||src.height!==height)throw Error('Export dimensions changed')
      const canvas=document.createElement('canvas')
      canvas.width=src.width;canvas.height=src.height
      const c=canvas.getContext('2d',{alpha:false})
      c.drawImage(src,0,0)
      if(!publish)return canvas.toDataURL('image/png').split(',')[1]
      c.textAlign='right';c.font='24px Arial,"Microsoft YaHei",sans-serif'
      c.shadowColor='#101d2c';c.shadowBlur=5;c.shadowOffsetY=2
      c.fillStyle='rgba(255,253,247,.93)'
      c.fillText('© OpenStreetMap 贡献者   ·   openstreetmap.org/copyright',canvas.width-41,canvas.height-38)
      return canvas.toDataURL('image/jpeg',.979).split(',')[1]
    },[pos,light,publish,width*2,height*2])
    const target=publish?'甲秀楼·'+title+'.jpg':'qa/'+tag+'-'+id+'.png'
    await writeFile(target,Buffer.from(data,'base64'))
    console.log(target,2*width,2*height)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
