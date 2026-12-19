import {studio} from './studio.mjs'
import {writeFile} from 'node:fs/promises'
const {page,browser}=await studio(1556,1000)
try{
  const outputs=await page.evaluate(()=>{
    const src=document.getElementById('view')
    const cn=document.createElement('canvas'),ctx=cn.getContext('2d',{alpha:false})
    const images={}
    function save(name){images[name]=cn.toDataURL('image/jpeg',.956).split(',')[1]}
    function text(copy,x,y,size,font='normal',ink='#f2e8d4',align='left'){
      ctx.fillStyle=ink
      ctx.textAlign=align
      ctx.font=font+' '+size+'px '+(font==='500'?'"STXingkai",KaiTi,serif':'"Microsoft YaHei","PingFang SC",sans-serif')
      ctx.fillText(copy,x,y)
    }
    function pageTitle(w,h,title,subtitle){
      cn.width=w;cn.height=h
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
      ctx.fillStyle='#101e29';ctx.fillRect(0,0,w,h)
      text('甲秀楼',45,99,76,'500','#ffefcf')
      ctx.fillStyle='#ab3726';ctx.fillRect(281,38,39,65)
      text('贵',300,66,24,'500','#fff2d7','center');text('阳',300,94,24,'500','#fff2d7','center')
      text(title,w-48,70,36,'normal','#f3d59d','right')
      text(subtitle,w-48,111,22,'normal','#bcc8c9','right')
    }
    const names=['灯映浮玉','河湾全景','隔河望楼','远望南明桥','涵碧亭上空','回望北岸','临水塔影','航拍俯视']
    const W=1556,H=1000,gap=22,w=W*2+gap+88,h=143+4*(H+92)+44
    pageTitle(w,h,'南明河畔  ·  八个机位','前七幅对应实景照片顺序，末幅为垂直俯视。画面来自本地三维场景。')
    const list=views.concat([[-14,123.18,.22,-14,0,-.15,45.918]])
    for(let i=0;i<8;i++){
      const x=i%2*(W+gap)+44,y=Math.floor(i/2)*(H+92)+143
      shot([1.8,2,5,8.3,12.1,15.3,14,11][i],list[i],i===0?[0,0,1]:[1,0,0])
      ctx.drawImage(src,x,y,W,H)
      text('0'+(i+1),x+4,y+H+49,26,'normal','#dcb071')
      text(names[i],x+64,y+H+50,29)
    }
    text('地图数据 © OpenStreetMap 贡献者   ·   openstreetmap.org/copyright',w-44,h-34,20,'normal','#abb8bd','right')
    save('甲秀楼·机位对照.jpg')
    return images
  })
  for(const [name,encoded] of Object.entries(outputs)){
    await writeFile(name,Buffer.from(encoded,'base64'))
    console.log(name)
  }
}finally{await browser.close()}
