import {ShapeUtils,Vector2} from 'three'
import strokes from '../materials/gilding.json'

// Geometry measured on the two lacquered signs. Store the contours once,
// and give the gilt surface, its bevel and the dark returns separate normals.
function contains(loop,p){
  let inside=false
  for(let j=0;j<loop.length;j++){
    const a=loop.at(j-1),b=loop[j]
    if((a.y>p.y)!==(b.y>p.y)&&p.x<a.x+(b.x-a.x)*(p.y-a.y)/(b.y-a.y))inside=!inside
  }
  return inside
}
const saved={}
function panels(name,w,h){
  if(saved[name])return saved[name]
  const paths=strokes[name].map(points=>{
    const path=[]
    for(let j=0;j<points.length;j+=2)path.push(new Vector2((points[j]/4096-.5)*w,(points[j+1]/4096-.5)*h))
    return {path,holes:[],size:Math.abs(ShapeUtils.area(path))}
  }).sort((a,b)=>b.size-a.size)
  const result=[]
  for(const loop of paths){
    const parent=result.slice().reverse().find(c=>contains(c.path,loop.path[0])&&!c.holes.some(h=>contains(h,loop.path[0])))
    if(parent)parent.holes.push(loop.path)
    else result.push(loop)
  }
  for(const c of result){
    const rings=[c.path,...c.holes]
    rings.forEach((ring,i)=>{
      if(ShapeUtils.isClockWise(ring)!==(i>0))ring.reverse()
    })
    c.tri=ShapeUtils.triangulateShape(c.path,c.holes)
    c.face=rings.flat()
  }
  return saved[name]=result
}
export function plaque(b,name,x,y,z,w,h){
  const hall=name==='hall',depth=hall?.04:.023
  const at=(p,d)=>[x+p.x,y+p.y,z+d]
  // Three planks and two recessed joints can be seen on the tower.
  const boards=hall?3:1
  for(let i=0;i<boards;i++){
    const left=x-w*.5+i*w/boards,right=left+w/boards-(i<boards-1?.011:0)
    b.quad([left,y-h*.5,z],[right,y-h*.5,z],[right,y+h*.5,z],[left,y+h*.5,z],
      hall?0x39323a:0x2878c3,128,hall?0x181620:0x103c79)
  }
  for(const c of panels(name,w,h)){
    const start=b.count
    for(const p of c.face)b.vertex(at(p,depth),0xffca64,129)
    for(const [a,d,e] of c.tri)b.indices(start+a,start+d,start+e)
    for(const path of [c.path,...c.holes]){
      const foot=path.map((p,i)=>{
        const prev=path.at(i-1),next=path[(i+1)%path.length]
        const tangent=next.clone().sub(prev).normalize()
        const width=Math.min(depth*.253,p.distanceTo(prev)*.32,p.distanceTo(next)*.32)
        return p.clone().addScaledVector(new Vector2(tangent.y,-tangent.x),width)
      })
      for(let i=0;i<path.length;i++){
        const j=(i+1)%path.length
        const a=at(foot[i],.731*depth),d=at(foot[j],.731*depth)
        b.quad(at(foot[i],-.001),at(foot[j],-.001),d,a,0x754222,129,0xb57939)
        b.quad(a,d,at(path[j],depth),at(path[i],depth),0xdfa13e,129,0xffde8c)
      }
    }
  }
}
