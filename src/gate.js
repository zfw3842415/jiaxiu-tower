import {abs,PI,clamp,tint} from './geometry.js'
import {sweep} from './atelier.js'
import {relief,carving} from './ornaments.js'
import {tileFace} from './roofcraft.js'
import {deck} from './layout.js'
import {plaque} from './gilding.js'

const marble=0xe1dfd7,granite=0xbfbdb5,cloud=0xd5d3c8,offwhite=0xede9de,
      black=0x181518,oak=0x302125,umber=0x3d2926,bark=0x46302a,
      ochre=0xa76134,rust=0x874325,clay=0xbb7137,lead=0x433938

// Four stone uprights on stepped plinths, each guarded by a projecting
// cloud scroll and a small carved mask on the front and back.
function cutBlock(b,x,y,s,h,depth,col){
  const a=s*.5,d=depth*.5,c=Math.min(h*.146,.018)
  const outline=[[-a+c,d],[a-c,d],[a,d-c],[a,-d+c],[a-c,-d],[-a+c,-d],[-a,-d+c],[-a,d-c]]
  const pt=(j,level,k=0)=>{
    const [u,v]=outline[j]
    return [x+u*(1-k/a),y+level,v*(1-k/d)]
  }
  const m=h*.5
  for(let j=0;j<8;j++){
    const k=(j+1)%8
    b.quad(pt(j,-m+c),pt(k,-m+c),pt(k,m-c),pt(j,m-c),col,10)
    b.quad(pt(j,m-c),pt(k,m-c),pt(k,m,c),pt(j,m,c),tint(col,1.032),10)
    b.quad(pt(j,-m,c),pt(k,-m,c),pt(k,-m+c),pt(j,-m+c),tint(col,.858),10)
    b.tri([x,y+m,0],pt(j,m,c),pt(k,m,c),col,10)
    b.tri([x,y-m,0],pt(k,-m,c),pt(j,-m,c),col,10)
  }
}
function pier(b,x,height,inside){
  const w=inside?.412:.355
  cutBlock(b,x,height/2,w,height,w,marble)
  for(const [y,h,s,depth,col] of [[.057,.119,1.02,1.357,granite],[.15,.108,1.057,1.381,cloud],
    [.298,.216,.929,1.26,cloud],[.548,.419,.873,1.197,granite],
    [.763,.089,.952,1.298,offwhite],[.848,.108,.997,1.344,cloud],[.931,.064,1.024,1.394,marble],
    [1.023,.139,.66,.93,marble],[1.126,.082,.626,.84,offwhite],[1.214,.138,.556,.806,cloud]]){
    cutBlock(b,x,y,s,h,depth,col)
  }
  for(const dir of [-1,1])b.at(x,0,0,dir>0?0:PI,1,()=>{
    relief(b,'knots',0,.546,.601,.847,.363,'stone',.939)
    b.at(.439,.541,0,PI/2,1,()=>{
      relief(b,'emblems',0,0,.001,1.187,.372,'stone',.92)
    })
    // Deeply turned leaf at the base of the post, widening into the
    // cylindrical scroll with a relief cap and an animal head below.
    const brace=[[0,1.272,.267],[0,1.419,.332],[0,1.667,.279],[0,1.892,.279],[0,2.069,.209],[0,2.352,.165]]
    sweep(b,brace,t=>.217-.084*t,marble,10,12,20)
    for(const d of [-1,1]){
      const pt=[ [d*.152,1.293,.226],[d*.174,1.491,.431],[d*.173,1.698,.294],[d*.168,1.912,.24],[d*.139,2.067,.281],[d*.144,2.211,.173]]
      sweep(b,pt,.052,offwhite,10,7,18)
      b.rod([0,1.919,.305],[d*.186,1.919,.305],.183,.166,marble,18,10,true)
      b.at(d*.188,1.919,.305,d*PI/2,1,()=>{
        relief(b,'drip',0,0,.001,.305,.305,'stone',1.051)
      })
    }
    carving(b,'lion',0,1.631,.443,.403,.412,.207,marble)
    for(const h of [1.296,2.265])b.box(0,h,w/2+.002,w+.006,.014,.007,granite,10)
    for(const h of [.801,.865]){
      for(let i=-6;i<=6;i++)b.box(i*.071,h,.675,.009,.065,.008,granite,10)
      for(let i=-8;i<=8;i++)b.box(.5,h,i*.077,.007,.065,.007,granite,10)
    }
  })
}

function lintel(b,x,w,y,center,left){
  const a=center?.461:.411,t=.315,h=.377
  b.box(x,y+a/2,0,w,a,.278,marble,10)
  b.box(x,y+a+t+h/2,0,w,h,.276,marble,10)
  for(const base of [y,y+a,y+a+t,y+a+t+h]){
    b.box(x,base,0,w,.049,.309,cloud,10)
    b.box(x,base+.016,0,w,.017,.322,offwhite,10)
  }
  relief(b,'clouds',x,y+a+t*.5,0,w+.02,t+.06,'pierced')
  for(const d of [-1,1])b.at(x,y,0,d===1?0:PI,1,()=>{
    relief(b,center?'phoenix':left?'emblems':'knots',0,a*.494,.142,w,a*.99,'stone')
    relief(b,center?'peony':left?'knots':'emblems',0,a+t+h*.5,.142,w,.369,'stone')
    for(const sign of [-1,1]){
      for(let i=0;i<3;i++){
        const span=.623-i*.148
        b.box(sign*(w-span)/2,-.058-i*.089,0,span,.1,.228,cloud,10)
      }
      relief(b,'fret',sign*(w-.42)/2,-.11,.118,.409,.197,'stone',.971)
    }
  })
  b.box(x,y+a+t+h+.075,0,w+.391,.114,.479,black)
  b.box(x,y+a+t+h+.151,0,w+.412,.056,.556,umber)
}

// Stacked brackets with two tiers of visible rafter ends, tucked in shadow.
function brackets(b,w,depth,y,n,profile){
  b.box(0,y-.408,0,w*1.354,.222,depth*1.192,black)
  b.box(0,y-.539,0,w*1.331,.082,depth*1.207,oak)
  b.box(0,y-.612,0,w*1.254,.079,depth*1.086,black)
  for(const d of [0,PI])b.at(0,0,0,d,1,()=>{
    // Fit the raised end of each rafter to the underside of this roof.
    // On the outermost wing the pitch rises in one direction only.
    const lift=x=>profile(d?-x:x,0)[1]-y
    b.grid(22,1,(u,t)=>{
      const x=(u*2-1)*w*.714
      return [x,y-.396+(.325+lift(x))*t,depth*(.536+.231*t)]
    },black)
    for(let j=0;j<=n;j++){
      const x=(j/n*2-1)*w*.674
      for(let k=0;k<2;k++){
        const end=depth*(.697+k*.149)
        const X=x*(1+.058*k)
        const h=y-.454+k*.148+lift(X)*(.52+.391*k)
        b.beam([x,y-.328+.156*k,.325],[X,h,end],.079,.085,k?umber:oak)
        b.rod([X,h,end-.015],[X,h,end+.052],.045,.038,k?0x493426:0x362521,7,0,true)
      }
    }
    for(const x of [-w*.55,0,w*.55])for(let i=0;i<3;i++){
      b.box(x,y-.538+i*.112,.339+i*.126,.227+i*.159,.089,.37,umber)
      b.box(x,y-.545+i*.112,.385+i*.136,.112,.106,.528,oak)
    }
  })
}

function smallRoof(b,x,y,r,depth,rise,lift,layer,turn=0){
  b.at(x,0,0,turn,1,()=>{
    const wing=layer===2,insert=layer===3
    const profile=(x,v)=>{
      const u=x/r
      const high=wing?clamp((u+.43)/1.43):abs(u)
      const up=lift*(.149*high**2.3+.851*high**4.65)
      return [x*(1-.057*v),y+rise*(.37*v+.63*v*v)+up*(1-.25*v),depth*(1-v)]
    }
    const p=(u,v,h=0,z=0)=>{
      const q=profile((u*2-1)*r,v)
      return [q[0],q[1]+h,q[2]+z]
    }
    for(const a of [0,PI])b.at(0,0,0,a,1,()=>{
      const point=(x,v)=>{
        const q=profile(a?-x:x,v)
        if(a)q[0]*=-1
        return q
      }
      const S=(u,v,h=0,z=0)=>{
        const q=point((2*u-1)*r,v)
        return [q[0],q[1]+h,q[2]+z]
      }
      b.grid(24,6,(u,v)=>S(u,v,-.048),0x38433b,11)
      b.grid(24,6,(u,v)=>S(u,v,-.204),black)
      tileFace(b,{r,point,cut:()=>1,run:depth,kind:'gate'})
      for(const [h,s,color] of [[-.192,.138,black],[-.236,.052,umber],[-.203,.022,bark]])
        b.grid(31,1,(u,v)=>S(u,0,h+s*v,-.041+(h===-.203?.021:0)),color)
      for(const t of [0,1])b.grid(8,1,(u,v)=>S(t,u,-.213+.187*v),oak)
      if(!insert)for(let j=1;j<17;j++){
        b.beam(S(j/17,0,-.249,-.054),S(j/17,.781,-.195),.067,.074,oak)
      }
    })
    brackets(b,r,depth,y,Math.round(2*r/.16),profile)
    const ridge=(t,h,z=0)=>p(t,1,h,z)
    b.grid(36,1,(u,v)=>ridge(u,.167,-.079+v*.158),rust)
    for(const d of [1,-1]){
      b.grid(36,1,(u,v)=>ridge(u,-.052+.222*v,d*.088),ochre)
      for(const [h,col] of [[.039,clay],[.168,rust],[.188,ochre]])
        sweep(b,t=>ridge(t,h,d*.087),.017,col,0,5,34)
    }
    if(!insert){
      for(const d of wing?[1]:[-1,1]){
        for(const [at,s] of [[.922,1],[.568,.642]]){
          if(wing&&at<.7)continue
          const v=.5+d*.5*at
          const [px,py]=ridge(v,.053)
          carving(b,'scroll',px-d*.019,py+.301*s,0,.469*s*d,.566*s,.163*s,ochre)
        }
      }
      const wire=t=>{
        const u=t*2-1
        const dist=wing?u:abs(u)
        const h=.292+.476*Math.exp(-((dist-.958)**2)/.019)+.263*Math.exp(-((dist-.55)**2)/.011)
        return ridge(t,h)
      }
      sweep(b,wire,.006,lead,0,4,57)
      for(let j=0;j<=6;j++)b.rod(ridge(j/6,.179),wire(j/6),.008,.006,lead,4)
    }
  })
}

export function gate(b,x,z){
  // The outer face looks toward the square, down the bridge centreline.
  b.at(x-.32,deck+.044,z,-PI*.5,1.027,()=>{
    const inner=1.926,outer=5.074
    for(const d of [-1,1]){
      pier(b,d*inner,4.961,true)
      pier(b,d*outer,4.514,false)
      lintel(b,d*(inner+outer)*.5,outer-inner-.37,3.344,false,d<0)
    }
    lintel(b,0,2*inner-.401,3.742,true,true)
    b.box(0,5.591,0,2.364,1.324,.416,black)
    for(const d of [-1,1])b.at(0,0,0,d===1?0:PI,1,()=>{
      b.box(0,5.586,.231,2.131,1.106,.103,oak)
      b.box(0,5.62,.281,1.971,.944,.062,0x183361)
      plaque(b,'gate',0,5.61,.317,1.911,.819)
    })
    for(const d of [-1,1]){
      b.box(d*1.139,5.718,0,.297,1.461,.57,oak)
      b.box(d*1.139,6.37,0,.374,.18,.717,black)
      b.box(d*3.523,4.702,0,1.993,.178,.462,oak)
      for(const k of [-1,1])b.box(d*3.523+.765*k,5.051,0,.277,.959,.483,oak)
      b.box(d*3.523,5.441,0,1.937,.183,.463,black)
      relief(b,'vine',d*3.523,5.065,0,1.346,.607,'wood',.714)
      b.box(d*2.031,5.085,0,1.589,.274,.41,oak)
      b.box(d*4.673,4.736,0,1.26,.208,.423,black)
      smallRoof(b,d*1.826,5.572,.761,.758,.34,.049,3)
      smallRoof(b,d*5.157,5.273,1.122,.836,.399,.424,2,d<0?PI:0)
      smallRoof(b,d*3.548,6.089,1.73,1.024,.49,.451,1)
    }
    b.box(0,6.362,0,2.603,.277,.725,black)
    b.box(0,6.221,0,2.55,.103,.641,umber)
    smallRoof(b,0,6.985,2.012,1.057,.54,.47,0)
  })
}
