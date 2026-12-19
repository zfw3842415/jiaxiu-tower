import {PI,TAU,sin,cos} from './geometry.js'

// Painted timber panels. Repeated elements share the same high-resolution canvas.
export function paintedPanel(c,style,w,h){
  const gold='#eab766',milk='#f5dda5',ink='#132c36',red='#b94322',teal='#207274'
  function polygon(list,fill,stroke=null,lineWidth=3){
    c.beginPath()
    list.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    c.closePath()
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=lineWidth;c.strokeStyle=stroke;c.stroke()}
  }
  function disk(x,y,r,fill,stroke,lineWidth){
    c.beginPath();c.arc(x,y,r,0,TAU)
    c.fillStyle=fill;c.fill()
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lineWidth;c.stroke()}
  }
  function lotus(x,y,r,palette){
    c.save();c.translate(x,y);c.scale(r/100,r/100)
    disk(0,0,99,ink,gold,4)
    for(let i=0;i<12;i++){
      c.rotate(PI/6)
      c.beginPath()
      c.moveTo(0,-18);c.bezierCurveTo(-23,-36,-26,-62,0,-93)
      c.bezierCurveTo(26,-62,23,-36,0,-18)
      c.fillStyle=palette[i%2];c.fill();c.strokeStyle=gold;c.lineWidth=2;c.stroke()
      c.beginPath();c.moveTo(0,-68);c.lineTo(0,-31);c.strokeStyle=milk;c.lineWidth=3;c.stroke()
    }
    disk(0,0,34,palette[1],gold,4)
    for(let i=0;i<8;i++){
      c.rotate(PI/4);disk(19,0,5.7,milk)
    }
    disk(0,0,10,gold);c.restore()
  }
  function fret(x,y,s,n){
    c.save();c.translate(x,y);c.scale(s,s)
    for(let i=0;i<n;i++){
      c.beginPath();c.moveTo(0,18);c.lineTo(0,0);c.lineTo(30,0);c.lineTo(30,18);c.lineTo(8,18)
      c.lineTo(8,7);c.lineTo(23,7);c.lineTo(23,12);c.lineTo(15,12)
      c.strokeStyle=gold;c.lineWidth=2.61;c.stroke()
      c.translate(37,0)
    }
    c.restore()
  }
  c.fillStyle=style==='panel'?'#651924':ink;c.fillRect(0,0,w,h)
  for(const [a,color,d] of [[3,'#672729',7],[10,gold,4],[16,teal,5],[23,milk,2]]){
    c.strokeStyle=color;c.lineWidth=d;c.strokeRect(a,a,w-2*a,h-2*a)
  }
  if(style==='panel'){
    lotus(w/2,h/2,h*.35,['#8e3921','#cf8856'])
    for(const s of [-1,1])for(const n of [-1,1]){
      c.save();c.translate(w*.5,h*.5);c.scale(s,n)
      c.beginPath()
      c.moveTo(0,-h*.374);c.lineTo(w*.294,-h*.374);c.lineTo(w*.425,-h*.254)
      c.lineTo(w*.425,0);c.lineTo(w*.31,0);c.lineTo(w*.31,-h*.135)
      c.lineTo(w*.373,-h*.135);c.lineTo(w*.373,-h*.073)
      c.strokeStyle='#c2814e';c.lineWidth=6;c.stroke()
      c.restore()
    }
  }else if(style==='coffer'){
    lotus(w/2,h/2,h*.364,[teal,red])
    for(let i=0;i<4;i++){
      c.save();c.translate(w/2,h/2);c.rotate(i*PI/2)
      lotus(w*.337,h*.337,h*.095,[red,'#2a8691'])
      fret(-w*.287,-h*.445,.857,9)
      c.restore()
    }
  }else{
    c.save();c.scale(w/1280,h/256)
    polygon([[33,46],[271,46],[381,128],[271,210],[33,210]],teal,gold,5)
    polygon([[1247,46],[1009,46],[899,128],[1009,210],[1247,210]],teal,gold,5)
    for(const d of [-1,1]){
      c.save();c.translate(640,128);c.scale(d,1)
      for(const sy of [-1,1]){
        c.save();c.scale(1,sy)
        c.beginPath();c.moveTo(0,86);c.lineTo(201,86);c.lineTo(307,0)
        c.strokeStyle=gold;c.lineWidth=5;c.stroke()
        c.beginPath();c.moveTo(82,38);c.bezierCurveTo(150,104,347,-9,202,-17)
        c.bezierCurveTo(137,-24,155,47,194,30);c.bezierCurveTo(245,11,178,-13,186,17)
        c.strokeStyle=teal;c.lineWidth=19;c.stroke()
        c.strokeStyle=milk;c.lineWidth=4;c.stroke()
        c.beginPath();c.moveTo(361,47);c.bezierCurveTo(483,95,432,-46,528,-1);c.bezierCurveTo(584,36,527,69,505,47)
        c.strokeStyle=gold;c.lineWidth=7;c.stroke()
        c.restore()
      }
      lotus(379,0,56,[red,teal]);c.restore()
    }
    lotus(640,128,103,[red,'#218887'])
    for(const i of [0,1])fret(44,29+189*i,.571,56)
    c.restore()
  }
}
