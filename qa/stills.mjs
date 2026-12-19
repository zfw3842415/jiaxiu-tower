import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
const {page,browser}=await studio(1920,1080)
try{
  const angles=await page.evaluate(()=>window.views)
  const list=[
    ['临水观楼',2.83,[-18.692,6.818,61.376,-4.988,10.304,0,38.14]],
    ['河湾全景',2,angles[1]],
    ['飞檐细节',5,[12.41,17.677,17.37,0,17.324,2.119,51.963]],
    ['灯映浮玉',1.8,angles[0],[0,0,1]]
  ]
  for(const [name,t,v,light] of list){
    const jpg=await page.evaluate(([t,v,light])=>{
      const src=document.getElementById('view')
      shot(t,v,light)
      if(src.width!==3840||src.height!==2160)throw Error('Expected a 4K render')
      const cn=document.createElement('canvas')
      cn.width=src.width;cn.height=src.height
      const ctx=cn.getContext('2d',{alpha:false})
      ctx.drawImage(src,0,0)
      ctx.textAlign='right'
      ctx.font='26px Arial,"Microsoft YaHei",sans-serif'
      ctx.shadowColor='#101d2c';ctx.shadowBlur=5;ctx.shadowOffsetY=2
      ctx.fillStyle='rgba(255,253,247,.93)'
      ctx.fillText('© OpenStreetMap 贡献者   ·   openstreetmap.org/copyright',cn.width-45,cn.height-38)
      return cn.toDataURL('image/jpeg',.974).split(',')[1]
    },[t,v,light])
    const file='甲秀楼·'+name+'.jpg'
    await writeFile(file,Buffer.from(jpg,'base64'))
    console.log(file)
  }
}finally{await browser.close()}
