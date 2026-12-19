import {sin,cos,PI,clamp,abs,max,min,mix} from './geometry.js'

// The origin is the centre of the tower. X follows the transverse bridge
// towards Cuiwei Garden, +Z points upstream. See SOURCES.md for the survey basis.
export const deck=4.23,bridgeZ=-9.299
export const supports=[-63,-56.01,-48.336,-39.668,-30.632,-20.462,-9.113,8.262,25.016]
export const riverLeft=supports[0],riverRight=supports.at(-1),tingX=-49.268
export const smooth=t=>clamp(t)**2*(3-2*clamp(t))
export function axis(x){
  return bridgeZ+8.63*smooth((-x-10)/44)+2.035*smooth((x-8)/20)+.626*smooth((-x-51)/12)
}
export function heading(x){return -Math.atan2(axis(x+.034)-axis(x-.034),.068)}
export function bridgeRise(x){
  const k=clamp((x-8.262)/(25.016-8.262))
  return 2.014*sin(k*PI)**2+.62*smooth((x-8.53)/17.016)
}
export function bridgeFloor(x){
  return deck+bridgeRise(x)+.194*smooth((3.138-abs(x-tingX))/.711)
}
// At Jiaxiu Tower the river curves around the Cuiwei peninsula and turns
// south. The two polylines are in local metres, starting upstream.
export const north=[
  [-515,808],[-402,801],[-355,788],[-299,729],[-219,663],[-109,615],[-79,581],[-64,545],[-63,493],[-63,444],[-62,394],[-62,337],[-60,279],[-58,194],[-57.3,128],[-56.77,57],[-57.14,16],
  [-60.94,11],[-63.01,7],[-63,-5],[-62.45,-18],[-59,-32],[-52,-43],[-42,-52],[-24,-62],[-4,-73],
  [18,-83.28],[36,-88],[55,-89],[99,-87],[152,-84],[199,-75],[253,-55],[343,-19],[438,36]
]
export const south=[
  [-390,910],[-318,887],[-266,822],[-173,754],[-57,704],[-4,658],[27,603],[45,550],[37,495],[31,444],[27.3,360],[22.72,273],[24.03,184],[24.91,69],[24.31,37],[24.752,13],
  [25.016,1],[25.016,-5.41],[25.016,-11.55],[28.31,-16.5],[34.679,-22.76],[45.6,-29.066],
  [67,-33.442],[90,-32.971],[112,-30.083],[157,-24.88],[208,-9.74],[260,13],[323,46],[382,93]
]
export function bankX(side,z){
  const bank=side<0?north:south
  let i=1
  while(i<bank.length-1&&z<bank[i][1])i++
  const [x0,z0]=bank[i-1],[x1,z1]=bank[i]
  return mix(x0,x1,clamp((z-z0)/(z1-z0)))
}
// Signed horizontal distance to the nearest riverbank. Use the actual
// segments at the bend, where X is no longer a single-valued function of Z.
export function riverDistance(x,z){
  let D=Infinity,dir=1
  for(const path of [north,south]){
    for(let i=1;i<path.length;i++){
      const [x0,z0]=path[i-1],[x1,z1]=path[i]
      const a=x1-x0,c=z1-z0,u=x-x0,v=z-z0
      const t=clamp((a*u+c*v)/(a*a+c*c))
      const d=(u-t*a)**2+(v-t*c)**2
      if(d<D){D=d;dir=Math.sign(v*a-u*c)*(path===north?-1:1)}
    }
  }
  return Math.sqrt(D)*dir
}
