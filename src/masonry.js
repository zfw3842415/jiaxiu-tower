import {relief} from './ornaments.js'
import {sin,cos,PI,TAU,abs,mix,blend,tint,rng,max,min,pow} from './geometry.js'
const random=rng(1798)
const cut=10,grey=0x989183,buff=0xd6c9b2,cream=0xe6dbc4,iron=0x625a54
// Stone faces have an inset arris, including the block edges on the intrados.
function bevel(b,p,depth,col,amount=.074){
  const q=p.map(([x,y,z])=>[x,y,z-depth])
  const mid=p.reduce((a,v)=>a.map((w,i)=>w+v[i]*.25),[0,0,0])
  const top=p.map(([x,y,z])=>[mix(x,mid[0],amount),mix(y,mid[1],amount),z])
  b.quad(...top,col,cut)
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    b.quad(q[j],q[k],top[k],top[j],tint(col,.819),cut,col)
  }
}
// Uneven exposed face of a hand-dressed block. Adjacent stones meet on the
// same undulating bed. A narrow, recessed chamfer catches grazing sunlight.
const dressing=rng(32751)
export function revetment(b,x,y,w,h,depth,color,dir,k){
  const bed=(u,row)=>.032*sin(1.824*u+row*1.35)+.012*cos(5.42*u+row)+.006*sin(9.18*u-row*3.1)
  const X=x+.006,W=w-.012
  const cut=(a,b)=>dressing(a,b)
  const d=depth*.621
  const corners=[[0,cut(.018,.083)],[cut(.011,.061),0],[W*cut(.32,.67),cut(-.003,.008)],
    [W-cut(.021,.085),0],[W,cut(.016,.078)],[W-cut(-.002,.014),h*cut(.37,.63)],
    [W,h-cut(.016,.068)],[W-cut(.019,.097),h],[W*cut(.34,.68),h-cut(-.003,.011)],
    [cut(.012,.065),h],[0,h-cut(.021,.097)],[cut(-.002,.015),h*cut(.38,.62)]]
  const face=(u,v,l)=>{
    // A shared rake keeps both sides of a perpend aligned, even as the row leans.
    const U=X+u,rake=.022*sin(2.469*U+1.64*k)*(v/h-.5)
    return [U+rake,y+v+.008-.016*v/h+mix(bed(U,k),bed(U,k+1),v/h),dir*l]
  }
  const outer=corners.map(([u,v])=>face(u,v,.001))
  const inner=corners.map(([u,v])=>face(mix(u,W*.5,cut(.019,.067)),mix(v,h*.5,cut(.032,.113)),d*cut(.73,1.145)))
  const middle=face(W*cut(.39,.61),h*cut(.39,.61),d*cut(.947,1.185))
  for(let i=0;i<corners.length;i++){
    const j=(i+1)%corners.length
    b.tri(inner[i],inner[j],middle,color,10)
    b.quad(outer[i],outer[j],inner[j],inner[i],tint(color,.716),10,color)
  }
}
function roundel(b,x,y,z,r,petals=8){
  b.rod([x,y,z],[x,y,z+.025],r,r*.894,grey,14,cut,true)
  b.rod([x,y,z+.026],[x,y,z+.048],r*.79,r*.714,cream,14,cut,true)
  const p=(i,k,d)=>[x+r*k*sin(i*TAU/petals),y+r*k*cos(i*TAU/petals),z+d]
  for(let j=0;j<petals;j++){
    const center=p(j,.411,.087)
    const edge=[p(j-.407,.32,.048),p(j,.7,.048),p(j+.407,.32,.048),p(j,.119,.048)]
    for(let i=0;i<4;i++)b.tri(edge[i],edge[(i+1)%4],center,i<2?cream:buff,cut)
  }
  b.rod([x,y,z+.056],[x,y,z+.095],r*.191,r*.129,0xe3c99d,8,cut,true)
}
export function archStone(b,arch,z,deck){
  const jn=31
  // Through-stones on the vault run across its depth, with alternate joints.
  b.grid(62,1,(u,v)=>arch(u,.037,(v-.5)*z*2),0x40393a,cut)
  for(let j=0;j<jn;j++){
    const start=(j+.023)/jn,end=(j+.977)/jn
    for(let n=0;n<=6;n++){
      const a=max(0,(n-(j%2)*.5)/6),d=min(1,(n+1-(j%2)*.5)/6)
      if(d<=a)continue
      const col=tint(0xb6997c,random(.81,1.11)*(.561+.52*pow(abs(a+d-1),1.8)))
      const sample=(u,v)=>arch(mix(start,end,u),-.006,(mix(a,d,v)*2-1)*z)
      const row=[sample(0,.013),sample(1,.013),sample(1,.987),sample(0,.987)]
      b.quad(...row,col,cut)
      b.quad(row[0],row[1],arch(end,.026,(a*2-1)*z),arch(start,.026,(a*2-1)*z),grey,cut)
      b.quad(row[0],row[3],arch(j/jn,.031,(d*2-1)*z),arch(j/jn,.031,(a*2-1)*z),iron,cut)
    }
  }
  for(const dir of [0,PI])b.at(0,0,0,dir,1,()=>{
    const point=(x,y)=>Math.sqrt(max(0,1-pow(max(0,y-.24)/3.377,2)))*4.561*x
    for(let j=0;j<10;j++){
      const y=.009+j*.375,h=y+.363
      for(let k=-5;k<=5;k++){
        const x=k+.5*(j%2)
        const offset=t=>abs(t)>4.96?0:.126*sin(t*2.755+j*3.16)
        const a=max(-4.998,x-.491+offset(x-.5)),c=min(4.998,x+.491+offset(x+.5))
        if(c<=a)continue
        for(const s of [-1,1]){
          if(s*c<0&&s*a<0)continue
          const limit=t=>max(0,point(1,t))
          const l=s>0?max(a,limit(y)):a,r=s>0?c:min(c,-limit(y))
          const topL=s>0?max(a,limit(h)):a,topR=s>0?c:min(c,-limit(h))
          if(topR<=topL)continue
          const face=z+random(.031,.053)
          const color=tint(0xafa493,random(.781,1.059)*(.61+.102*y))
          bevel(b,[[min(l,r),y,face],[max(l,r),y,face],[topR,h,face],[topL,h,face]],.029,color,.057)
        }
      }
    }
    for(let i=0;i<jn;i++){
      const key=i===15
      const a=(i+.009)/jn,d=(i+.991)/jn,inner=key?-.094:-.016,outer=key?.495:.371
      const depth=key?.228:random(.123,.157)
      const stone=tint(0xe1caa8,key?1.064:random(.749,1.009))
      const points=[arch(a,inner,z+depth),arch(a,outer,z+depth),arch(d,outer,z+depth),arch(d,inner,z+depth)]
      bevel(b,points,.036,stone,.116)
      for(const f of [[a,inner,a,outer],[a,outer,d,outer],[d,outer,d,inner],[d,inner,a,inner]]){
        const [h,k,m,n]=f
        b.quad(arch(h,k,z-.001),arch(m,n,z-.001),arch(m,n,z+depth-.035),arch(h,k,z+depth-.035),tint(stone,.841),cut)
      }
      if(key){
        roundel(b,0,3.462,z+.226,.165)
      }else{
        b.quad(arch(a,.058,z+depth+.001),arch(d,.058,z+depth+.001),arch(d,.081,z+depth+.001),arch(a,.081,z+depth+.001),0x947650,cut)
      }
      b.quad(arch(a,-.025,z-.055),arch(a,-.025,z+.062),arch(d,-.025,z+.062),arch(d,-.025,z-.055),0xffb44e,1)
      b.quad(arch(a,.001,z+depth+.003),arch(d,.001,z+depth+.003),arch(d,.029,z+depth+.003),arch(a,.029,z+depth+.003),0xffb35d,1)
    }
    for(let i=1;i<=9;i++)b.glow(...arch(i/10,0,z+.169),.93,0xe57b25)
    for(let k=0;k<24;k++){
      const x=(k-11.5)*10/24
      b.box(x,deck-.26,z,10/24+.001,.143,.231,grey,cut)
      b.box(x,deck-.352,z,10/24+.001,.045,.242,0xf0ad52,1)
    }
    for(let i=0;i<12;i++){
      const x=(i-5.5)*10/12
      b.box(x,deck-.142,z+.062,.826,.176,.197,tint(buff,random(.881,1.06)),cut)
      b.box(x,deck-.172,z+.16,.811,.026,.045,grey,cut)
    }
  })
}

export function paving(b,x,y,z,w,d,c){
  const a=w/2,h=d/2,k=.012
  const border=[[-a,-h],[-a,h],[a,h],[a,-h]]
  const top=border.map(([l,m])=>[x+l-Math.sign(l)*k,y,z+m-Math.sign(m)*k])
  b.quad(...top,c,cut)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const pt=([l,m])=>[x+l,y-k,z+m]
    b.quad(pt(border[i]),pt(border[j]),top[j],top[i],tint(c,.71),cut,c)
  }
}
// The cutwater consists of a broad low V-shaped shoe and a smaller masonry
// wedge. The courses step back independently of the spandrel of the arch.
export function pierNose(b,width=1.42,depth=3.29){
  const outline=[[-1,-.10],[-1,.145],[-.055,.987],[.055,.987],[1,.145],[1,-.10]]
  function course(y,h,lo,hi,c,finish=false){
    const p=(j,u)=>[outline[j][0]*width*mix(lo,hi,u),y+h*u,outline[j][1]*depth*mix(lo,hi,u)]
    for(let i=0;i<5;i++){
      const col=tint(c,random(.9,1.08))
      b.quad(p(i,0),p(i+1,0),p(i+1,1),p(i,1),finish?col:tint(col,.558),cut)
      if(!finish){
        const [a,,z]=p(i,0),[l,,r]=p(i+1,0),dx=l-a,dz=r-z
        const len=Math.hypot(dx,dz),nrows=Math.round(h/.343)
        const pt=(s,t,d)=>{
          const l=p(i,t),r=p(i+1,t)
          return [mix(l[0],r[0],s)-dz*d/len,l[1],mix(l[2],r[2],s)+dx*d/len]
        }
        for(let row=0;row<nrows;row++){
          let s=0
          while(s<1){
            const w=dressing(.642,1.027)*(s===0&&row%2?.634:1)/len
            const end=(1-s-w)*len<.28?1:s+w,g=.006/len
            const bottom=row/nrows+.007/h,top=(row+1)/nrows-.007/h
            const depth=dressing(.023,.054),tone=tint(col,dressing(.839,1.116))
            const back=[[s+g,bottom],[end-g,bottom],[end-g,top],[s+g,top]]
            const front=back.map(([u,v])=>pt(mix(u,(s+end)*.5,.047),mix(v,(bottom+top)*.5,.104),depth*dressing(.85,1.12)))
            b.quad(...front,tone,cut)
            for(let j=0;j<4;j++){
              const k=(j+1)%4
              b.quad(pt(...back[j],0),pt(...back[k],0),front[k],front[j],tint(tone,.637),cut,tone)
            }
            s=end
          }
        }
      }
      b.tri(p(i,1),p(i+1,1),[0,y+h,0],col,cut)
    }
  }
  course(-.62,.77,1.12,1.12,0x807568)
  course(.15,.173,1.116,1.095,0xb3a89a,true)
  course(.323,.153,1.095,1.014,0xc8b79b,true)
  course(.476,.111,.977,.92,0x998675,true)
  course(.58,1.12,.798,.756,0x999284)
  course(1.7,.105,.807,.828,0xbfb29c,true)
  course(1.805,.125,.828,.799,0xd4c8b2,true)
  course(1.93,.136,.796,.619,0xbdb4a3,true)
}

export function parapet(b,x,spacing){
  const a=x+spacing/2,w=spacing-.193
  // Pierced limestone panels. The openings continue through both faces.
  b.box(a,.25,0,w,.135,.142,buff,cut)
  b.box(a,.331,0,w,.047,.175,cream,cut)
  b.box(a,.748,0,w,.05,.173,cream,cut)
  for(const d of [-1,1]){
    b.box(a+d*(w*.5-.046),.534,0,.092,.448,.136,buff,cut)
    b.box(a,.795,d*.07,w,.032,.039,buff,cut)
    b.box(a,.277,d*.079,w-.092,.023,.029,cream,cut)
  }
  const inside=w-.175
  if((Math.round(x/spacing)%3)===1){
    relief(b,'coins',a,.535,0,inside+.043,.419,'rail',1.022)
    for(const d of [-1,1])relief(b,'coins',a,.535,d*.039,inside+.043,.419,'rail',1.015)
  }else{
    // Two interlocking lozenges, with a smaller square in the centre.
    const segment=(l,bottom,r,top,depth=.096)=>b.beam([a+l*inside,bottom,0],[a+r*inside,top,0],depth,.057,0xe2dbce,cut)
    for(const d of [-1,1]){
      segment(-.362,.532,-.132,.532+d*.195)
      segment(-.132,.532+d*.195,.131,.532)
      segment(.362,.532,.132,.532+d*.195)
      segment(.132,.532+d*.195,-.131,.532)
      for(const k of [-1,1])segment(k*.503,.532,k*.281,.532+d*.192)
    }
  }
}
export function postHead(b,x){
  // Low, flat multi-step caps seen beside the tower and on the bridge.
  b.box(x,.939,0,.219,.083,.217,cream,cut)
  b.box(x,.994,0,.18,.047,.176,buff,cut)
  b.box(x,1.037,0,.217,.056,.216,cream,cut)
  b.box(x,1.081,0,.198,.042,.195,cream,cut)
  b.box(x,.288,0,.224,.033,.226,buff,cut)
}
