import {PI,TAU,sin,cos,abs,mix,tint,pow,blend} from './geometry.js'
import {sweep} from './atelier.js'

const gilt=0xefbb65,metal=0x9d6131,copper=0xbd824b,soapstone=0x20404a,jade=0x387077
// The hip ornaments are built along the local diagonal from the eave corner.
export function eavesCorner(b,tip){
  b.at(...tip,PI/4,1,()=>{
    const lift=(x,y,z)=>[x,y,z]
    const curve=(pts,r,c,n=6,m=pts.length*2,f=0)=>sweep(b,pts,r,c,f,n,m)
    // Open, swept-back throat and a cap shaped like a fish tail.
    const backbone=[[0,.078,-.924],[0,.168,-.427],[0,.349,-.146],[0,.549,.123],[0,.63,.322],[0,.534,.439]]
    curve(backbone,t=>.036+.101*pow(sin(PI*t),.721),jade,11,21)
    curve(backbone.map(([x,h,z])=>[x,h+.109,z]),t=>.019+.021*sin(t*PI),gilt,7,23)
    for(const s of [-1,1]){
      const Pt=(x,y,z)=>lift(s*x,y,z)
      for(let j=0;j<4;j++){
        const y=.177+j*.094,z=-.6+j*.116
        curve([Pt(.047,y,z-.226),Pt(.132,y,z-.053),Pt(.11,y-.085,z+.086),Pt(.052,y-.079,z+.11)],.021,j%2?metal:copper,5,9)
      }
      curve([Pt(.03,.419,-.06),Pt(.126,.601,-.123),Pt(.132,.76,-.278),Pt(.079,.789,-.359)],t=>.045*(1-t)+.004,gilt,6,13)
      curve([Pt(.131,.667,-.157),Pt(.182,.773,-.133),Pt(.182,.886,-.178)],t=>.023*(1-t)+.004,metal)
      b.ball(s*.1,.563,.163,.072,.069,.077,copper,9,5)
      b.ball(s*.152,.564,.177,.031,.033,.035,soapstone,9,5)
      b.ball(s*.171,.577,.196,.014,.016,.016,gilt,7,4)
      curve([Pt(.059,.504,.276),Pt(.162,.458,.276),Pt(.182,.469,.133),Pt(.136,.518,.118)],t=>.017+.012*sin(t*PI),metal)
      curve([Pt(.016,.504,.312),Pt(.109,.454,.446),Pt(.18,.384,.411),Pt(.223,.436,.33),Pt(.189,.494,.28)],t=>.014*(1-t)+.004,gilt)
    }
    b.ball(0,.51,.371,.113,.078,.119,copper,9,6)
    b.ball(0,.429,.329,.102,.058,.097,soapstone,9,6)
    b.ball(0,.378,.342,.111,.039,.121,metal,9,5)
    curve([[0,.676,.409],[0,.786,.449],[0,.917,.446],[0,1.032,.414]],t=>.087*(1-t)+.005,gilt,8)
    for(const s of [-1,1])curve([[s*.042,.65,.416],[s*.107,.774,.411],[s*.113,.84,.374],[s*.048,.884,.33]],t=>.027*(1-t)+.003,copper)
    // Bell, pendulum and thin lozenge-shaped wind vane.
    b.at(0,-.356,-.052,0,1,()=>{
      b.pillar(0,-.34,0,.011,.37,metal,7)
      curve(t=>[.041*cos(TAU*t),-.356+.055*sin(TAU*t),0],.009,gilt,5,16)
      const edge=(u,t)=>{
        const r=.051+.038*t+.054*t**5
        return [r*sin(TAU*u),-.396-.211*t-.013*t*t*cos(TAU*u*6),r*cos(TAU*u)]
      }
      b.grid(24,8,edge,(u,v)=>tint(copper,.88+.158*cos(TAU*u*6)))
      for(const t of [.21,.82,.958])b.grid(24,1,(u,v)=>{
        const [x,y,z]=edge(u,t+v*.04)
        return [x*1.08,y,z*1.08]
      },gilt)
      b.pillar(0,-.736,0,.009,.331,metal,6)
      b.ball(0,-.631,0,.041,.051,.041,gilt,8,5)
      const vane=[[0,-.687,0],[.051,-.764,0],[0,-.904,0],[-.051,-.764,0]]
      for(let i=0;i<4;i++)b.tri(vane[i],vane[(i+1)%4],[0,-.768,.025],i%2?copper:gilt)
    })
  })
}
export function ridgeRosette(b,x,y,z){
  b.rod([x,y-.007,z],[x,y-.035,z+.107],.066,.079,jade,10,0,true)
  b.rod([x,y-.035,z+.106],[x,y-.035,z+.118],.063,.061,soapstone,10,0,true)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    const p=(r,h,k)=>[x+r*sin(a+h),y-.035+r*cos(a+h),z+k]
    b.quad(p(.013,0,.124),p(.033,-.414,.121),p(.055,0,.122),p(.033,.414,.121),copper)
  }
  b.rod([x,y-.035,z+.119],[x,y-.035,z+.134],.019,.015,gilt,6,0,true)
}
export function crown(b,t){
  b.pillar(0,t-.059,0,.446,.124,jade,16,0,.431)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    b.at(0,t,0,a,1,()=>{
      const p=(u,v)=>[(u-.5)*.172*(.11+sin(PI*v)),.181+.311*v,.18+.158*(1-v)+.052*sin(PI*v)+.022*cos(u*TAU)]
      b.grid(5,4,p,(u,v)=>blend(metal,gilt,u))
      b.rod(p(.5,.195),p(.5,.798),.013,.006,metal,4)
    })
  }
  for(const h of [.387,.466,.829,.911,1.041])b.pillar(0,t+h,0,h<.5?.193:h>1?.086:.118,.041,h>.856?gilt:metal,14)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    b.at(0,t,0,a,1,()=>{
      sweep(b,[[0,.468,.166],[0,.568,.243],[0,.731,.217],[0,.853,.12]],.014,gilt,0,5,11)
    })
  }
}
