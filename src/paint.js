import {rng} from './random.js'

// Facade RGBA: wall = 0, unlit glazing = .12–.23, lit rooms > .27 in
// alpha. The same blinds, transoms and furniture mask both day and night.
export const styles=[
 // bays, storeys, cladding, light trim, spandrel, family
 [8, 8,'#cac9bf','#e7e7df','#84939b','balcony'],
 [8, 7,'#e0e0d9','#eeeeea','#64827f','terrace'],
 [9,15,'#d5dadd','#f2f0e9','#8398a9','office'],
 [10,24,'#c5aa91','#e2d7cb','#8e8687','residence'],
 [10,24,'#bc8972','#dcc8bb','#966963','brick'],
 [9,23,'#ebe7d9','#f5f3ea','#bdb5a5','residence'],
 [12,26,'#48677a','#91a8b3','#425a6e','glass'],
 [10,22,'#b28c78','#e6dbcb','#817779','bay'],
 [12,9,'#a29d91','#dcd9cf','#746d61','ribbon'],
 [8, 9,'#e6e3d7','#f6f3ee','#9da6af','arcade'],
 [13,27,'#c7d1d9','#d3d6df','#738497','silver'],
 [10,13,'#ccb093','#eadac8','#ac9080','brick'],
 [12, 6,'#305764','#bdd2cf','#1e373e','green'],
 [9, 6,'#ddcdb8','#fff4dd','#908f86','shop'],
 [11,22,'#4271a0','#9ab8cc','#41668c','glass'],
 [10,18,'#e5e2d9','#f6efe1','#98a8b1','bay']
]
export function paintFacades(phone){
  const canvas=()=>typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas')
  const R=rng(784331),S=phone?512:768,W=S*4
  const sheet=canvas()
  sheet.width=sheet.height=W
  const c=sheet.getContext('2d',{willReadFrequently:true})
  const lights=canvas()
  lights.width=lights.height=W
  const e=lights.getContext('2d',{willReadFrequently:true})
  e.fillStyle='white'
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const choose=items=>items[Math.floor(R(0,items.length))]
  const curtains=['#ccc4af','#b1b7ae','#887765','#b9bcbd','#a3847b','#737b86']
  // Recesses are shared across the width of each room. Drawing the
  // silhouettes once per room keeps the number of canvas calls bounded.
  function interior(x,y,w,h,office,occupied){
    const detail=w>=31&&h>=17,blind=R()
    e.globalCompositeOperation='destination-out'
    const mask=(u,v,a,b,col,dim)=>{
      const X=x+u*w,Y=y+v*h,A=a*w,B=b*h
      rect(X,Y,A,B,col)
      e.globalAlpha=dim
      e.fillRect(X,Y,A,B)
    }
    if(office&&blind<.31){
      const d=R(.28,.79)
      mask(0,0,1,d,'#c2d2d555',.48)
      rect(x,y+d*h-.8,w,.8,'#26334499')
      if(detail)for(let k=3;k<d*h;k+=3)rect(x,y+k,w,.65,'#40526166')
    }else if(!office&&blind<.57){
      const fabric=choose(curtains),left=R(.046,.361),right=R(.068,.312)
      for(const [u,a] of [[0,left],[1-right,right]]){
        mask(u,0,a,1,fabric,.53)
        rect(x+u*w,y,Math.max(1,a*w*.29),h,'#33344640')
        if(detail)rect(x+(u+a*.59)*w,y,Math.max(.66,a*w*.14),h,'#fff6de55')
      }
    }
    if(detail||occupied){
      const origin=R(.07,.69)
      mask(origin,.734,.24,.266,'#17283897',.83)
      if(detail){
        mask(.035,.893,.93,.107,'#19283966',.65)
        if(office)mask(origin+.031,.587,.157,.137,'#243444b5',.78)
        else if(occupied)rect(x+(origin+.04)*w,y+h*.139,w*.123,1.25,'#fff3ce9f')
      }
    }
    e.globalCompositeOperation='source-over'
  }
  for(let i=0;i<styles.length;i++){
    const [nx,ny,wall,trim,shadow,type]=styles[i]
    const dx=S/nx,dy=S/ny
    c.save();e.save()
    for(const p of [c,e]){
      p.translate(i%4*S,Math.floor(i/4)*S)
      p.beginPath();p.rect(0,0,S,S);p.clip()
    }
    rect(0,0,S,S,wall)
    const glass=['#434f5d','#546678','#647583','#889fae','#7190a1','#687781','#40505a','#7f888d','#abc1c8']
    const frames=['#afb7b9','#cecac1','#aeb4b6','#70797b','#e1e3de']
    const office=type==='office'||type==='glass'||type==='green'||type==='silver'||type==='arcade'
    const palette=type==='green'?['#304c53','#29545d','#1f4348','#456e75']:['#24415b','#365369','#50748c','#446580','#163755']
    const windows=(x,y,w,h,count=3,fr=trim,style=0)=>{
      const group=style?palette:glass,dark=choose(group)
      const edge=Math.min(2.3,w*.036)
      rect(x-edge,y+edge*1.2,w+edge*2,h+edge*1.5,'#1d25312f')
      rect(x-edge,y-edge,w+edge*2,h+edge*2,'#565860')
      const tw=w/count,bar=Math.max(.79,edge*.714),transom=Math.max(.68,edge*.67)
      const occupied=R()>.626,emission=occupied?R(.47,1):R(.136,.228)
      for(let k=0;k<count;k++){
        const X=x+k*tw
        const color=R()>.38?dark:choose(group)
        rect(X,y,tw+.36,h,color)
        e.globalAlpha=emission*R(.862,1)
        e.fillRect(X+bar,y+.51,tw-bar-.52,h-1)
      }
      interior(x,y,w,h,office,occupied)
      rect(x,y,w,h*.166,'#101a2f44')
      rect(x,y+h*.743,w,h*.257,'#d2e8f423')
      for(let k=0;k<count;k++)rect(x+k*tw,y,bar,h,fr)
      rect(x,y+h*.295,w,transom,fr)
      e.clearRect(x,y+h*.295,w,transom)
      rect(x,y+h,w,edge*.957,trim)
    }
    function conditioner(x,y,w,h){
      rect(x+.074*w,y+.253*h,w,h,'#2f32368a')
      rect(x,y,w,h,choose(['#d7d7cf','#f3f3e8','#bdc6c5']))
      rect(x+w*.66,y+h*.15,w*.28,h*.67,'#adb0a8')
      c.fillStyle='#858983';c.beginPath();c.arc(x+.326*w,y+.519*h,h*.384,0,Math.PI*2);c.fill()
      rect(x+.212*w,y+h*.446,w*.23,h*.108,'#bec0b6')
    }
    if(type==='arcade'){
      for(let k=0;k<nx;k++){
        const x=k*dx
        rect(x+dx*.095,.05*S,dx*.787,.142*S,shadow)
        windows(x+dx*.12,.06*S,dx*.733,.116*S,3,'#c4cfd4',1)
        c.save();e.save()
        for(const p of [c,e]){
          p.beginPath()
          p.moveTo(x+dx*.142,.92*S);p.lineTo(x+dx*.142,.293*S)
          p.arc(x+dx*.5,.293*S,dx*.358,Math.PI,2*Math.PI)
          p.lineTo(x+dx*.858,.918*S);p.closePath();p.clip()
        }
        for(let j=0;j<6;j++){
          const y=.224*S+j*.117*S
          windows(x+dx*.14,y,dx*.72,.119*S,2,'#29435d',1)
          rect(x+.14*dx,y,dx*.72,dy*.09,'#3e5665')
        }
        c.restore();e.restore()
        rect(x+.052*dx,0,.033*dx,S,'#f8f8ed')
        rect(x+.075*dx,.932*S,.85*dx,.046*S,'#4b6268')
      }
      rect(0,.206*S,S,dy*.05,shadow)
      rect(0,.212*S,S,dy*.072,trim)
      c.restore();e.restore()
      continue
    }
    for(let j=0;j<ny;j++){
      const y=j*dy
      rect(0,y,S,dy*.12,'#26354822')
      if(type==='ribbon'||type==='balcony'||type==='terrace'||type==='shop'){
        rect(0,y,S,dy*.053,trim)
        rect(0,y+dy*.05,S,dy*.058,'#17273e35')
        rect(0,y+dy*.825,S,dy*.158,shadow)
      }
      for(let k=0;k<nx;k++){
        const x=k*dx,old=type==='balcony'||type==='terrace'||type==='shop'
        if(old||type==='ribbon'){
          let inset=(type==='ribbon'?.039:k%4===1?.118:.037)*dx
          const y0=y+dy*R(.101,.129),h=dy*(old?R(.515,.694):.545)
          if(j===ny-1&&type==='shop'){
            windows(x+.052*dx,y+.293*dy,.91*dx,.67*dy,4,'#324148',1)
            rect(x,y+.04*dy,dx,.259*dy,choose(['#89412e','#216679','#764646','#d3cfba','#584e47','#972934']))
            for(let a=0;a<6;a++)rect(x+(.09+.139*a)*dx,y+.117*dy,.082*dx,.093*dy,'#ebd7ac')
            continue
          }
          windows(x+inset,y0,dx-2*inset,h,k%3===0?5:4,choose(frames))
          if(R()>.613){
            rect(x+.03*dx,y+dy*.692,dx*.94,dy*.071,'#7d8485')
            for(let r=0;r<11;r++)rect(x+.062*dx+r*.084*dx,y+.494*dy,1,.215*dy,'#898e8d')
            rect(x+.03*dx,y+dy*.492,dx*.94,1.8,'#dedfdc')
          }
          if(R()>.28)conditioner(x+dx*R(.119,.684),y+.697*dy,.251*dx,.162*dy)
          if(R()>.819){
            for(let a=0;a<7;a++)rect(x+R(.08,.76)*dx,y+.68*dy,dx*.079,dy*R(.052,.123),choose(['#3f5130','#687d40','#968e51','#586d36']))
          }
          if(k%3===1)rect(x+dx*.956,y,dx*.033,dy,trim)
          if(type==='terrace'&&k%3===2)rect(x,y+.743*dy,dx,.18*dy,'#749e9288')
        }else if(['glass','green','silver'].includes(type)){
          const shade=type==='green'?2:1
          windows(x+.013*dx,y+.023*dy,dx*.961,dy*.839,2,shadow,shade)
          rect(x,y,dx,dy*.11,wall)
          rect(x,y+dy*.891,dx,dy*.086,type==='silver'?trim:shadow)
          rect(x,y,dx*.04,dy,trim)
        }else{
          const bay=type==='bay'||type==='residence'||type==='office'
          const deep=bay&&(k%5===1||k%5===2)
          const w=dx*(deep?.931:type==='office'?.786:k%3===1?.566:.689)
          const h=dy*(deep?.709:.562)
          if(deep)rect(x,y,dx,dy,shadow)
          windows(x+(dx-w)*.5,y+dy*.162,w,h,deep?4:2,trim)
          if(deep){
            rect(x,y+.773*dy,dx,dy*.095,trim)
            rect(x,y+.486*dy,dx,dy*.039,'#ece7db')
            rect(x,y+.602*dy,dx,dy*.135,'#d3d6d555')
            for(let l=0;l<6;l++)rect(x+l*dx/6,y+dy*.49,.74,dy*.319,trim)
          }else if(R()>.76)conditioner(x+dx*.621,y+dy*.723,dx*.258,dy*.163)
          if(k%5===3)rect(x,y,dx*.052,dy,trim)
          if(type==='brick')rect(x,y+dy*.94,dx,.045*dy,shadow)
          if(type==='office')rect(x,y+dy*.823,dx,dy*.133,shadow)
        }
      }
    }
    c.restore();e.restore()
  }
  const pixels=c.getImageData(0,0,W,W).data,light=e.getImageData(0,0,W,W).data
  for(let k=3;k<pixels.length;k+=4)pixels[k]=light[k]
  sheet.width=lights.width=1
  return {pixels,W}
}
