import {ShapeUtils,Vector2} from 'three'
import {sin,cos,abs,mix,tint,rng,clamp,PI,TAU,max,min} from './geometry.js'
import {axis,deck,riverLeft,riverRight,north,south,bankX} from './layout.js'
import {lantern,pavilion,balustrade,standard,roof as tiledRoof} from './architecture.js'

const granite=0x87807a,cream=0xd8cfb5,concrete=0xc0b6a2,iron=0x41434b,roof=0x314448
const halfTurn=PI/2
const rand=rng(1949),park=rng(3691)
const high=deck+.62,lo=1.211

// Follow the bend with a joined offset strip. Bisect the adjacent tangents
// at each node so the promenade and the two retaining walls share corners.
export function profile(line) {
  const segments=line.slice(1).map(([x,z],i)=>{
    const dx=x-line[i][0],dz=z-line[i][1],l=Math.hypot(dx,dz)
    return [dx/l,dz/l,l]
  })
  const pts=line.map(([x,z],i)=>{
    const [a,c]=segments[max(i-1,0)],[d,e]=segments[min(segments.length-1,i)]
    const k=1/(1+a*d+c*e)
    return [x,z,-(c+e)*k,(a+d)*k]
  })
  return segments.map(([a,c,length],i)=>{
    const point=(u,d,y=0)=>{
      const [x,z,f,g]=pts[i],[X,Z,F,G]=pts[i+1]
      return [mix(x+f*d,X+F*d,u),y,mix(z+g*d,Z+G*d,u)]
    }
    return {length,point,angle:-Math.atan2(c,a)}
  })
}
function cover(b,line,y,c,f=0){
  const outline=line.map(([x,z])=>new Vector2(x,z))
  const tri=ShapeUtils.triangulateShape(outline,[])
  for(const face of tri)b.tri(...face.map(i=>[outline[i].x,y,outline[i].y]),c,f)
}
function strip(b,P,d1,h1,d2,h2,color,f=0,u=0,v=1){
  b.quad(P(u,d1,h1),P(v,d1,h1),P(v,d2,h2),P(u,d2,h2),color,f)
}
function coping(b,P,d,y,w,h,c,f=10){
  strip(b,P,d-w,y,d-w,y+h,c,f)
  strip(b,P,d+w,y,d+w,y+h,c,f)
  strip(b,P,d-w,y+h,d+w,y+h,c,f)
  strip(b,P,d-w,y,d+w,y,c,f)
}
function closeRail(b,P,angle,length,d,y,chiseled){
  const n=Math.ceil(length/2.157)
  coping(b,P,d,y,.149,.156,0xa89f8f)
  coping(b,P,d,y+.881,.092,.115,0xe6ddcb)
  coping(b,P,d,y+.606,.066,.071,concrete)
  coping(b,P,d,y+.305,.077,.067,cream)
  for(let j=0;j<n;j++){
    b.at(...P(j/n,d,y),angle,1,()=>{
      b.box(0,.56,0,.201,1.121,.197,concrete,10)
      b.box(0,1.096,0,.298,.122,.293,cream,10)
    })
    if(chiseled){
      for(let k=0;k<5;k++){
        const x=(j+k/5+.015)/n,X=x+.17/n
        b.beam(P(x,d,y+.333),P(X,d,y+.636),.075,.071,cream,10)
        b.beam(P(x,d,y+.64),P(X,d,y+.337),.075,.071,cream,10)
      }
    }
  }
}

function waterfront(b,side,{tree,bush}){
  const path=profile(side<0?north:south),rim=side<0?deck:high
  const lower=side>0?4.946:3.69
  const edge=path.map(({point:P})=>{const [x,,z]=P(0,side*lower);return [x,z]})
  const [ex,,ez]=path.at(-1).point(1,side*lower)
  edge.push([ex,ez])
  cover(b,edge.concat(side<0?[[771,64],[771,-806],[-860,-806],[-860,741],[-601,807]]:[[730,443],[758,1124],[-691,1124]]),rim,side>0?0x858270:0x888785)
  for(const {point:P,length,angle} of path){
    const [x,,z]=P(.5,0),distance=Math.hypot(x,z)
    const mouth=side<0?x<-61&&x>-66&&z>-5&&z<7:abs(x-25.016)<.522&&z<-5.41&&z>-11.55
    const q=(u,d,y)=>P(u,d*side,y)
    strip(b,q,0,-.611,0,lo,0x8a8170,12)
    strip(b,q,0,lo,lower,lo,0xaca597,10)
    coping(b,q,.058,lo-.143,.156,.148,cream)
    coping(b,q,.011,.354,.146,.137,granite)
    const edgeOnWater=side<0&&mouth
    if(edgeOnWater){
      strip(b,q,0,lo,0,rim,0x908b7d,12)
      strip(b,q,0,rim,lower,rim,0xb1aca0,10)
    }
    if(mouth&&side>0){
      // A side vault carries the entrance to Cuiwei Garden across the towpath.
      const entrance=axis(riverRight)
      const a=(t,d=.0,z=entrance-3.508)=>[25.021+lower*.5+(lower*.485+d)*cos(t*PI),lo+.414+(2.157+d)*sin(t*PI),z]
      const z0=entrance-3.53,z1=entrance+3.577
      b.grid(27,1,(u,v)=>a(u,0,mix(z0,z1,v)),0x5c5348,12)
      for(const z2 of [z0,z1]){
        b.grid(27,1,(u,v)=>{const p=a(u,0,z2);p[1]=mix(p[1],rim,v);return p},0xbab19e,12)
        for(let i=0;i<23;i++)b.grid(1,1,(u,v)=>a((i+.015+.97*u)/23,v*.306,z2+(z2<entrance?-.033:.033)),tint(cream,rand(.742,.937)),10)
        b.at(25.04,0,z2,0,1,()=>balustrade(b,0,lower,0,rim))
      }
      b.box(27.411,rim-.207,entrance,5.32,.411,7.215,0xc9beac,10)
      b.box(25.038,2.27,entrance,.36,5.07,7.153,0xafa999,12)
    }
    strip(b,q,lower,lo,lower,rim,0x9f9788,12)
    if(!mouth)strip(b,q,lower,rim+.01,lower+2.72,rim+.01,0xb7afa1,10)
    if(!mouth){
      coping(b,q,lower-.035,rim-.21,.21,.217,cream)
      coping(b,q,lower-.134,rim-.331,.162,.061,0xffd18e,1)
      closeRail(b,P,angle,length,side*.096,lo,distance<90)
      closeRail(b,P,angle,length,side*lower,rim,distance<76)
    }
    if(distance>351)continue
    const dense=side<0&&(z< -10||z>39)
    const n=Math.ceil(length/(dense?4.86:7.55))
    for(let j=0;j<n;j++){
      const u=(j+park(.251,.751))/n
      const [X,,Z]=q(u,0)
      const front=side>0&&X<44&&Z<20&&Z>-27
      const open=side<0&&abs(Z-axis(riverLeft))<27.782&&Z>-12.411&&X<-48
      if(open||mouth)continue
      if(j%2===0&&distance<182){
        const [px,py,pz]=q(u,.558,lo)
        standard(b,px,py,pz,angle,.689,false)
      }
      if(front||abs(Z-302)<18&&X<36)continue
      const depth=lower+rand(2.19,4.51)
      const [px,,pz]=q(u,depth,rim)
      const willow=(j+Math.floor(distance))%6===0&&distance<136
      tree(b,px,pz,rand(dense?1.621:1.227,dense?2.547:2.071),rim,willow)
      if(dense&&distance<166&&j%2===0){
        const [x1,,z1]=q(u+.127/n,lower+rand(4.81,6.917))
        tree(b,x1,z1,rand(1.816,2.676),rim)
      }
      if(distance<172){
        bush(b,px,rim+.694,pz,rand(1.082,1.705),0x456e2b,4)
        if(j%3===0){
          const [cx,cy,cz]=q(u,lower+.71,rim)
          lamp(b,cx,cy,cz,4.258)
        }
      }
    }
  }
}
function highway(b,points,height=deck,width=11.48){
  for(const {point:P,length,angle} of profile(points)){
    const w=width/2,y=height+.086
    strip(b,P,-w,y,w,y,0x545762)
    for(const d of [-1,1]){
      strip(b,P,d*.121,y+.013,d*.196,y+.013,0xe6c17b)
      strip(b,P,d*(w-.313),y+.013,d*(w-.217),y+.013,cream)
      strip(b,P,d*(w+.047),y+.023,d*(w+1.46),y+.023,0xb1a79a,10)
      const n=Math.round(length/7.89)
      for(let i=0;i<n;i++){
        const x=d*w*.5
        strip(b,P,x,y+.014,x+.098,y+.014,0xd4ccbb,0,i/n,(i+.511)/n)
        if(i%2===0&&rand()>.275){
          b.at(...P((i+.414)/n,d*(w*.248+3.009*(i%4===0)),y),angle,1,()=>car(b,0,0,0,d===1))
        }
      }
    }
  }
}
function courtyardWall(b,w){
  b.box(0,1.602,0,w,3.204,.42,0xe6ddca)
  b.box(0,.351,0,w,.698,.61,granite,10)
  b.box(0,3.198,0,w+.228,.184,.684,roof)
  for(const s of [-1,1])b.beam([-w/2,3.322,s*.111],[w/2,3.322,s*.111],.517,.152,roof)
  b.box(0,3.504,0,w+.268,.133,.194,0x556565)
  const n=Math.round(w/5.14)
  for(let j=0;j<n;j++){
    const x=(j+.5)*w/n-w/2
    b.box(x,1.851,.22,1.102,1.199,.083,0x6a6f6c)
    b.box(x,1.851,.263,.921,1.015,.068,0x363f44)
    for(const a of [-1,0,1]){
      b.box(x+.24*a,1.851,.299,.04,.987,.036,0xe2d9c4)
      b.box(x,1.851+a*.272,.293,.928,.04,.042,0xd1c6b1)
    }
  }
}

function lamp(b,x,y,z,h=4.8){
  b.pillar(x,y,z,.112,h,iron,7,0,.057)
  b.pillar(x,y,z,.212,.39,0x686862,8,0,.154)
  for(const s of [-1,1]){
    const head=[x+s*.876,y+h+.206,z]
    b.beam([x,y+h-.316,z],head,.065,.084,iron)
    b.box(head[0],head[1],z,.554,.104,.269,iron)
    b.box(head[0],head[1]-.068,z,.446,.043,.223,0xffdc99,1)
  }
  b.glow(x,y+h,z,2.416,0xffbb65)
}
// A street-level shopfront and pale concrete apartment floors with glazed bays,
// air-conditioning units, roof parapets and rooftop service rooms.
function streetBlock(b,w,floors,style,north=true){
  const h=floors*2.99,d=rand(9.8,14.9),wall=[0xd2c6a8,0x9d937f,0xb9b7af,0xb78065,0xc6b593][style]
  const columns=Math.max(4,Math.round(w/2.979)),dx=w/columns
  const z=d/2,base=0x675f59
  b.box(0,h/2,0,w,h,d,tint(wall,.796))
  b.box(0,h+.21,0,w+.35,.52,d+.38,cream)
  b.box(0,h+.37,0,w*.925,.276,d*.92,0x686664)
  b.box(.108*w,h+1.132,0,w*.39,2.1,d*.46,tint(wall,.936))
  b.box(.108*w,h+2.156,0,w*.41,.17,d*.488,concrete)
  for(let i=0;i<columns;i++){
    const x=(i+.5)*dx-w*.5
    b.box(x,h/2,z+.078,dx-.043,h,.231,wall)
    const awning=[0xa9462d,0x27605b,0x854137,0x3d4452,0xe2c89a][(i+style)%5]
    b.box(x,1.347,z+.222,dx-.151,2.513,.128,base)
    b.box(x,1.278,z+.31,dx-.391,2.212,.074,tint(0xf4bc6a,rand(.52,.91)),2)
    b.box(x,1.299,z+.362,.077,2.3,.093,iron)
    b.box(x,2.74,z+.38,dx,.73,.388,north?awning:base)
    b.box(x,2.454,z+.612,dx,.061,.099,0xffcb74,1)
    b.box(x,3.159,z+.447,dx,.128,1.124,concrete)
    for(let j=1;j<floors;j++){
      const y=j*2.99
      const glass=rand()>.59?tint(0xffd494,rand(.47,.989)):tint(0x526071,rand(.62,1.134))
      const bay=(i+style)%3===1
      const Z=z+(bay?.811:.264),win=dx*(bay?.861:.737)
      if(bay){
        b.box(x,y+1.391,z+.468,dx-.203,2.78,.621,tint(wall,.898))
        b.box(x,y+.16,z+.518,dx+.148,.187,.942,cream)
        b.box(x,y+.591,z+.803,dx-.249,.487,.161,tint(wall,.731))
      }
      b.box(x,y+1.66,Z,win,1.674,.092,iron)
      const k=glass[0]>.486?2:0
      const lo=Z+.058
      b.quad([x-win*.47,y+.921,lo],[x+win*.47,y+.921,lo],[x+win*.47,y+2.401,lo],[x-win*.47,y+2.401,lo],glass,k,tint(glass,.751))
      for(const a of [-1,1])b.box(x+a*win*.157,y+1.647,Z+.065,.055,1.591,.051,0xada99c)
      b.box(x,y+2.023,Z+.089,win,.052,.048,concrete)
      if(!bay&&rand()>.439){
        const ax=x+dx*.247
        b.box(ax,y+.58,Z+.154,.799,.441,.274,concrete)
        b.box(ax-.056,y+.58,Z+.305,.501,.319,.03,granite)
      }
    }
    if(i%2===0)b.box(x,h+.864,1.113,1.376,1.338,.786,granite)
  }
  for(const s of [-1,1]){
    b.box(s*w*.5,h*.5,0,.15,h,d,wall,7)
    b.box(s*(w*.5-.19),h*.5,z+.237,.096,h,.09,0xbdbab1)
  }
}
function car(b,x,y,z,reverse){
  const c=[0xd3cdc8,0xdfe2db,0x374453,0x477073,0x655d5b,0xa03a32][Math.floor(rand(0,6))]
  b.at(x,y,z,reverse?PI:0,1,()=>{
    b.box(0,.59,0,3.971,.659,1.657,c)
    b.box(0,1.054,0,2.476,.592,1.521,0x3a424c)
    b.box(-.091,1.398,0,2.261,.118,1.54,c)
    b.box(0,1.037,0,.108,.657,1.55,c)
    for(const s of [-1,1]){
      b.box(1.996,.612,s*.552,.099,.191,.42,0xffedbc,1)
      b.box(-1.996,.681,s*.471,.082,.152,.573,0xe24330,1)
      b.rod([1.21,.329,s*.692],[1.21,.329,s*.862],.33,.329,0x26242b,10,0,true)
      b.rod([-1.21,.329,s*.692],[-1.21,.329,s*.862],.33,.329,0x26242b,10,0,true)
    }
  })
}
function northBank(b,{tree,bush,house}){
  highway(b,[[-136,284],[-148,257],[-170,163],[-171,132],[-159,103],[-130,56],[-98,2],[-78,-27],[-65,-46],[-46,-62],[-4,-84],[21,-96],[48,-102],[97,-106],[173,-101],[199,-91],[262,-69],[345,-35]])
  // Xihu Road opens into the paved forecourt at the north end of Fuyu Bridge.
  const square=[[-97,10],[-84,-12],[-66,-9],[-63,-5],[-63,7],[-66,12],[-91,12]]
  cover(b,square,deck+.043,0xbdbab3,10)
  for(let k=-4;k<=4;k++){
    const x=-79+k*2.925
    b.box(x,deck+.051,1.428,.064,.009,14.73,0x897e74)
  }
  for(const z of [-7.14,-5.62,6.411,8.11]){
    b.box(-76.273,deck+.063,z,22.584,.022,.284,0x978e7e)
    b.box(-76.273,deck+.061,z+.29,22.42,.021,.065,0x887768)
  }
  for(const i of [-1,1]){
    for(const x of [-84.03,-76.278,-69.012]){
      const z=i*8.51+.371
      b.box(x,deck+.266,z,5.58,.416,1.91,concrete,10)
      tree(b,x,z,1.13,deck+.382)
      bush(b,x-1.233,deck+.832,z,.883,0x526823,4)
      bush(b,x+1.233,deck+.832,z,.811,0x5f822c,4)
    }
    standard(b,-68.13,deck,i*4.92,0,1.08)
  }
  // A street with shops on the far side of the plaza and gardens upstream.
  for(const [x,z,w,n,c] of [[-89,-44,19,6,2],[-103,-23,28,7,3],[-116,-1,21,6,0],[-129,20,24,7,2],[-144,44,25,6,4],[-157,67,24,7,0]]){
    b.at(x,deck,z,1.02,1,()=>streetBlock(b,w,n,c))
  }
  for(const [x,z,a] of [[-75,31,PI/2],[-73,46,PI/2],[-69,63,PI/2],[-72,77,PI/2],[-70,125,PI/2],[-68,147,PI/2]]){
    b.at(x,deck,z,a,1,()=>{
      b.box(0,.218,0,14.579,.431,4.721,0xb2a590,10)
      b.box(0,.465,0,14.022,.131,4.253,0x678040)
      for(const s of [-1,1]){
        tree(b,s*3.76,0,z<37?.833:1.436,.41)
        bush(b,s*5.727,.669,0,1.24,0x557133,5)
      }
      b.box(0,.48,2.643,4.516,.211,.793,0x8f6546)
      for(const x of [-1.82,1.82])b.box(x,.231,2.64,.154,.451,.517,iron)
    })
  }
  b.at(-75,deck,91,PI/2,1,()=>house(b,13.31,4.29,7.273,true))
  b.at(-86,deck,53,1.2,1,()=>house(b,16.18,4.21,8.971))
  for(let k=0;k<36;k++){
    const x=rand(-98,-78),z=rand(75,247)
    tree(b,x,z,rand(1.18,2.028),deck)
  }
  for(let j=0;j<11;j++){
    const [x,y,z]=[-88+j*.747,deck+.177,1.81+(j-5)*.503]
    b.at(x-7,y,z+5,1.032,1,()=>b.box(0,0,0,.41,.015,11.837,cream))
  }
}

function southBank(b,{tree,bush,house}){
  const ghost=0xe1ddcf
  const wall=[[43,-24],[33,-13],[32,-8],[34,10],[31,29],[38,46],[50,54],[68,34],[69,31],[99,-1],[105,-6],[95,-20],[83,-30],[51,-27],[43,-24]]
  cover(b,wall.slice(0,-1),high+.035,0xa3a297,10)
  for(const {point:P,length,angle} of profile(wall)){
    b.at(...P(.5,0,high),angle,1,()=>courtyardWall(b,length+.089))
  }
  // Four courtyards in Cuiwei Garden follow the real angled plan. The gate
  // pavilion has two roofs and is prominent across the large arch.
  const hall=(x,z,w,h,d,a,floors=1,layer=false)=>{
    b.at(x,high+.031,z,a,1,()=>{
      b.box(0,.573,0,w+1.706,1.14,d+1.795,granite,12)
      b.box(0,1.182,0,w+1.927,.106,d+2.018,ghost,10)
      for(let i=0;i<7;i++)b.box(0,.082+i*.166,d/2+3.174-i*.357,4.16,.169,.36,concrete,10)
      for(let j=0;j<floors;j++){
        const W=w-j*2.219,D=d-1.4*j
        const level=1.244+j*(h+.737)
        if(layer){
          b.box(0,level+h/2,0,W-.82,h,D-.815,0x583331)
          for(let k=0;k<4;k++)b.at(0,level,0,k*PI/2,1,()=>{
            const wide=k%2?D:W,front=(k%2?W:D)/2
            for(let i=-2;i<=2;i++){
              const X=wide*.181*i
              b.box(X,h*.537,front-.379,wide*.143,h*.626,.069,0x231f24)
              b.box(X,h*.537,front-.328,wide*.126,h*.55,.067,0x996147,2)
              for(let t=-2;t<=2;t++)b.box(X+wide*t*.023,h*.537,front-.273,.053,h*.58,.065,0x483232)
              for(let t=-1;t<=1;t++)b.box(X,h*.532+t*h*.193,front-.218,wide*.143,.058,.063,0x492e2b)
            }
            for(const t of [-1,-.416,.416])b.pillar(t*wide*.483,0,front*.964,.141,h,0x653b2c,9)
            b.box(0,h-.12,front,wide,.251,.364,0x402e2e)
          })
          tiledRoof(b,level+h,W/2+1.067,j===floors-1?.079:W*.378,j===floors-1?2.927:1.479,1.04,{simple:true,lights:false,tile:0x414c4f})
        }else b.at(0,level,0,0,1,()=>house(b,W,h,D))
      }
    })
  }
  hall(43.514,-14.091,8.975,3.411,8.975,-.831,2,true)
  hall(65,5.3,12.228,4.272,12.228,-.814,2,true)
  hall(45.401,27.43,12.739,6.628,8.373,-.82)
  hall(80.041,-18.645,17.477,4.214,9.155,-.823,2)
  hall(56.617,32.861,11.818,3.789,7.593,2.334)
  hall(46.328,4.275,10.674,4.214,6.19,-1.402)
  hall(67,-17.941,8.44,4.115,6.271,2.441)
  for(const [x,z,a] of [[37.26,-5.93,-.857],[49.884,-21.318,-.846],[61.214,-25.213,-.269],[34.69,16.709,-1.688],[87.74,-7.91,-.774]]){
    b.at(x,high,z,a,1,()=>{
      for(let i=-2;i<=2;i++){
        for(const d of [-1,1])b.pillar(i*2.134,0,d*1.024,.089,3.614,0x673532,8)
      }
      for(const d of [-1,1]){
        b.grid(12,5,(u,v)=>[(u-.5)*10.314,3.536+.819*v+.43*(2*u-1)**6,d*1.681*(1-v)],0x384040,11)
        b.box(0,3.456,d*1.531,10.393,.196,.289,0x443133)
      }
    })
  }
  for(const [x,z,s] of [[34,-17,1.122],[34,6,1.166],[30,23,1.182],[35,32,1.816],[38,42,2.184],[42,18,1.435],[51,12,2.073],[57,-5,2.111],[60,-13,2.105],[53,-22,1.116],[73,-26,1.133],[68,17,1.803],[79,1,2.116],[84,-5,1.83],[93,-13,2.26],[95,7,1.88]]){
    tree(b,x,z,s,high)
    bush(b,x,high+.737,z,1.76,0x4f653b,4)
  }
  for(let j=0;j<17;j++){
    const x=rand(49,95),z=rand(41,106)
    tree(b,x,z,rand(1.27,2.267),high,j%5===1)
  }
  for(const z of [26.5,41.788,86,120,142,183,212]){
    const x=bankX(1,z)+16.272
    if(z>70)b.at(x,high,z,-PI/2,1,()=>house(b,rand(12,17.92),6.884,9.33,true))
  }
  for(const [x,z] of [[33,38],[32,4.36],[56,-22.37],[101,-15.31]])pavilion(b,x,z,high,.91)
  for(let i=0;i<8;i++){
    const z=-8.591+i*.323
    b.box(32.181,high+.148,z,.614,.296,.32,0xdcd5c3)
  }
  highway(b,[[58,310],[56,246],[44,119],[41,77],[39,62],[34,49]],high,6.21)
}

function nanmingBridge(b){
  const z=301.48,x0=bankX(-1,z),x1=bankX(1,z),span=(x1-x0)/5,depth=12.841
  for(let i=0;i<5;i++){
    const x=x0+(i+.5)*span
    const P=(t,h,d)=>[x+span*.447*cos(PI*t),mix(.742+5.744*sin(PI*t),7.561,h),z+d]
    b.grid(25,1,(u,v)=>P(u,0,(2*v-1)*depth),0x75645b,12)
    b.box(x-span*.5,3.539,z,span*.109,8.017,depth*2+.977,0xab9780,12)
    for(const d of [-1,1]){
      b.grid(25,1,(u,v)=>P(u,v,d*depth),0xdbbea1,12)
      b.line(Array.from({length:26},(_,k)=>P(k/25,0,d*depth)),.197,0xe3c289,6,1)
      b.box(x,7.554,z+d*depth,span,.231,.581,0xffd690,1)
      b.box(x,8.149,z+d*depth,span,.833,.28,0xb3503c)
      b.box(x,8.622,z+d*depth,span,.162,.419,0xe68f67,1)
      for(let j=0;j<6;j++)b.box(x+span*(j-3)/6,8.099,z+d*depth,.229,1.198,.463,concrete,10)
      lamp(b,x,7.763,z+d*(depth-.7),6.559)
      car(b,x,7.858,z+d*(depth-3.572),d>0)
    }
  }
  b.box(x1,3.539,z,span*.132,8.02,depth*2+.972,0xb29f8a,12)
  b.box((x0+x1)*.5,7.539,z,x1-x0+25,.52,depth*2,0x737277)
  // Low weir in the pool above Jiaxiu. Only a thin crest and separated piers
  // are visible in the upstream view.
  const at=103.6,x2=bankX(-1,at),x3=bankX(1,at),w=x3-x2
  b.box((x2+x3)/2,.095,at,w,.19,.513,0x696962)
  b.box((x2+x3)/2,.832,at,w,.091,.526,0x908f83)
  for(let i=0;i<23;i++){
    const x=x2+w*(i+.5)/23
    b.box(x,.257,at,.423,1.153,.781,0x555753,10)
    if(i>=7&&i<16)b.box(x,.408,at,w/23-.016,.671,.643,0x504d47)
  }
}
export function riverfront(b,specimens){
  waterfront(b,-1,specimens);waterfront(b,1,specimens)
  northBank(b,specimens);southBank(b,specimens)
  nanmingBridge(b)
  // Shaded borders around the open paved entrance on the north bank.
  for(const [x,z,width,length] of [[-82,21.1,12.3,14.41],[-78,38,10.43,15.216],[-89,70.83,17.68,14.14],[-87,105.26,14.27,16.06],[-97.764,47.671,6.17,17.35],[-72.453,-15.773,9.721,7.478]]){
    b.box(x,deck+.204,z,width,.39,length,0xb8afa1,10)
    b.box(x,deck+.422,z,width-.494,.112,length-.516,0x677a35,3)
    for(let i=0;i<8;i++){
      const X=x+park(-.414,.414)*width,Z=z+park(-.414,.414)*length
      if(i%2===0)specimens.tree(b,X,Z,park(1.24,2.147),deck+.434)
      specimens.bush(b,X,deck+.964,Z,park(.62,1.35),0x607b2d,4)
    }
  }
}
