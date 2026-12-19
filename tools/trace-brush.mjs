// Recover brushstroke outlines as dimensionless model coordinates. Supply
// the full-resolution frontal tower and gate photographs, in that order.
// No photographic colour or background is stored in the resulting mesh.
import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const [front,entrance]=process.argv.slice(2)
assert(front&&entrance,'Expected the front and entrance reference paths')
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage()
  const paths={}
  for(const [name,path] of [['hall',front],['gate',entrance]]){
    const bytes=await readFile(path,'base64')
    paths[name]=await page.evaluate(async({bytes,name})=>{
      const hall=name==='hall'
      const source=new Image()
      source.src='data:image/jpeg;base64,'+bytes
      await source.decode()
      if(source.width!==(hall?2048:2784)||source.height!==(hall?2680:2048))throw Error('Wrong reference size')
      const c=document.createElement('canvas')
      c.width=source.width;c.height=source.height
      const ctx=c.getContext('2d',{willReadFrequently:true})
      ctx.drawImage(source,0,0)
      const W=hall?470:440,H=hall?198:214
      const {data}=ctx.getImageData(hall?799:1220,hall?1386:1160,W,H)
      // Visible stroke ends give a pair of tangents on either side of
      // each occluding tile cap. Join them with short tapered sweeps.
      const fill=[
        [[35,131,5.3],[46,130,5.8],[58,125,4.2]],
        [[72,129,5],[83,126,4.7],[108,107,5.3]],
        [[112,110,4.1],[99,124,5.1],[87,140,5.9],[90,144,3.3]],
        [[98,128,5.1],[111,137,6.4],[121,148,4.8]],
        [[117,94,4.7],[135,100,5.2]],
        [[121,118,4.3],[113,137,4.8],[101,146,4.1],[83,151,1.9]],
        [[110,116,3.7],[135,115,4.5]],
        [[213,129,7.1],[208,142,5.6],[207,149,2.4]],
        [[246,126,6.4],[258,139,7.1],[259,150,6.2],[254,154,5.1],[242,150,2.4]],
        [[357,65,9.2],[358,80,10.3],[365,153,10.3],[368,158,6.3]],
        [[342,59,7.6],[395,58,8.7],[401,68,8.7],[398,111,9.5],[386,114,5.8]]
      ]
      const gap=[
        [[33,146,5],[63,140,4.7],[76,136,5.6]],
        [[70,93,2.1],[66,112,3.5],[63,119,2.9]],
        [[92,59,2.8],[80,66,2.2],[73,70,1.6]],
        [[120,124,1.6],[137,129,4.9]],
        [[69,144,3.1],[77,135,3.2],[83,130,3.1],[91,122,1.9]],
        [[95,139,1.9],[102,134,2.7],[109,129,1.6]],
        [[113,104,1.6],[119,107,3.4],[137,108,3.3]],
        [[134,137,3.6],[129,134,3.6],[126,130,2.1]],
        [[90,77,1.7],[80,79,1.3],[74,84,3.2]],
        [[184,127,3.2],[192,119,2.7],[210,109,1.8]],
        [[219,116,1.4],[230,112,1.8],[237,111,2.4]],
        [[227,144,3.1],[236,120,2.6],[243,118,1.8]],
        [[216,149,2.4],[222,138,3.6]],
        [[323,58,3.4],[326,67,3.1],[333,80,2.9]],
        [[330,73,3.5],[337,69,3.6],[347,69,3.1]],
        [[336,74,3.6],[337,79,3.1]],
        [[337,93,2.91],[346,93,3.1]],
        [[373,96,3.3],[385,96,3.3]],
        [[374,69,3.1],[384,69,3.6],[389,77,3.6]],
        [[389,77,3.6],[389,91,2.6]]
      ]
      function contains(segments,x,y){
        for(const chain of segments)for(let i=1;i<chain.length;i++){
          const [a,b,r]=chain[i-1],[u,v,s]=chain[i]
          const k=Math.max(0,Math.min(1,((x-a)*(u-a)+(y-b)*(v-b))/((u-a)**2+(v-b)**2)))
          if((x-a-(u-a)*k)**2+(y-b-(v-b)*k)**2<(r+(s-r)*k)**2)return true
        }
        return false
      }
      const grade=(x,y)=>{
        if(hall){
          if(x<23||x>417||y<28||y>166)return -1
          if(contains(gap,x,y))return -1
          if(contains(fill,x,y))return 1
          if(y>142+.03*x)return -1
        }else if(x<23||x>398||y<45||y>145)return -1
        const i=(x+y*W)*4,r=data[i],g=data[i+1],b=data[i+2]
        const score=hall?Math.min((r-(x>306?178:202))/23,(r-b-7)/13,(g-(x>306?134:163))/24):Math.min((r-128)/33,(r-b+3)/31)
        return Math.max(-1,Math.min(1,score))
      }
      const level=new Float32Array(W*H)
      for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
        let val=0
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)
          val+=(i?1:2)*(j?1:2)*grade(x+i,y+j)
        level[x+y*W]=val/16-.00001
      }
      // March the level set using the grid edge as a unique vertex key.
      const points=new Map(),adj=new Map()
      function segment(a,b){
        for(const [u,v] of [[a,b],[b,a]]){
          if(!adj.has(u))adj.set(u,[])
          adj.get(u).push(v)
        }
      }
      for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){
        const k=x+y*W
        const corners=[k,k+1,k+1+W,k+W]
        const edges=[]
        for(let i=0;i<4;i++){
          const a=corners[i],b=corners[(i+1)%4],A=level[a],B=level[b]
          if((A>0)===(B>0))continue
          const v=Math.min(a,b)*2+(Math.abs(a-b)===1?0:1)
          const t=A/(A-B)
          points.set(v,[(a%W)*(1-t)+(b%W)*t,Math.floor(a/W)*(1-t)+Math.floor(b/W)*t])
          edges.push(v)
        }
        if(edges.length===4){
          if((corners.reduce((sum,key)=>sum+level[key],0)>0)!==(level[k]>0))edges.unshift(edges.pop())
          segment(edges[2],edges[3])
        }
        if(edges.length)segment(edges[0],edges[1])
      }
      function reduce(line,epsilon){
        const [x,y]=line[0],[u,v]=line.at(-1),dx=u-x,dy=v-y
        let far=epsilon,k=0
        for(let i=1;i<line.length-1;i++){
          const px=line[i][0]-x,py=line[i][1]-y
          const t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)))
          const dist=Math.hypot(px-dx*t,py-dy*t)
          if(dist>far){far=dist;k=i}
        }
        return k?[...reduce(line.slice(0,k+1),epsilon),...reduce(line.slice(k),epsilon)]:[line[0]]
      }
      const loops=[]
      for(const start of adj.keys()){
        let p=start,prev=-1,line=[]
        do{
          const next=adj.get(p)
          if(next.length!==2)throw Error('Invalid boundary at '+p)
          adj.delete(p);line.push(points.get(p))
          const q=next[0]===prev?next[1]:next[0]
          prev=p;p=q
        }while(p!==start)
        if(line.length<9)continue
        for(let n=0;n<3;n++)line=line.map(([x,y],i)=>{
          const [a,b]=line.at(i-1),[u,v]=line[(i+1)%line.length]
          return [x*.5+.25*(a+u),y*.5+.25*(b+v)]
        })
        line=reduce([...line,line[0]],hall?.39:.293)
        const area=line.reduce((a,[x,y],i)=>a+y*line.at(i-1)[0]-x*line.at(i-1)[1],0)/2
        if(Math.abs(area)<(hall?15:4))continue
        // Invert the slope of each rail. The near verticals of the gate
        // converge by 4%, and the tower's panel is pitched back by 7%.
        loops.push(line.flatMap(([x,y])=>{
          let u,v
          if(hall){
            v=(y-13-.055*x)/(152-.029*x)
            u=(x-22+12*v)/(400+29*v)
          }else{
            v=(y-18-.003*x)/156
            u=(x-18+2*v)/(377+16*v)
          }
          return [Math.round(4096*u),Math.round(4096*(1-v))]
        }))
      }
      return loops
    },{name,bytes})
    console.log(name,paths[name].length,'contours',paths[name].reduce((s,a)=>s+a.length/2,0),'points')
  }
  await writeFile('materials/gilding.json',JSON.stringify(paths)+'\n')
}finally{await browser.close()}
