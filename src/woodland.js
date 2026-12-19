import * as T from 'three'
import {rng,TAU,sin,cos} from './geometry.js'

// A crown atlas is built locally, with a shaded interior, uneven boughs
// and a light-facing outer layer. The silhouettes sit on the solid hills.
const trees=[]
export function canopy(p,r,c){
  trees.push([...p,r,...c])
}
function atlas(){
  const c=document.createElement('canvas'),S=256
  c.width=c.height=S*2
  const g=c.getContext('2d'),r=rng(59122)
  function patch(x,y,d,a,t,v){
    const n=Math.floor(255*Math.max(.06,Math.min(.998,v)))
    g.beginPath();g.ellipse(x,y,d,d*t,a,0,TAU)
    g.fillStyle='rgb('+n+','+n+','+n+')';g.fill()
  }
  for(let k=0;k<4;k++){
    g.save()
    g.translate((k%2+.5)*S,(Math.floor(k/2)+.5)*S)
    const points=[]
    for(let j=0;j<39;j++){
      const a=j*2.43,rad=Math.sqrt(r(0,.965))*84
      const x=rad*cos(a),y=rad*sin(a)
      points.push({x,y,size:r(22,39),power:r(.56,1.112)})
    }
    points.sort((a,b)=>b.y-a.y)
    for(const {x,y,size,power} of points){
      const m=power*(.711-.0037*x-.0029*y)
      patch(x,y,size,0,.86,m*.43)
      for(let j=0;j<61;j++){
        const a=r(0,TAU),v=r(.07,1.)
        const u=cos(a)*v*size,t=sin(a)*v*size*.84
        const light=m*r(.65,1.17)*(.88-.0104*u-.0067*t)
        patch(x+u,y+t,r(2.2,8.4),a,.836,light)
        for(let l=0;l<4;l++)patch(x+u+r(-4,4),y+t+r(-4,4),r(1.04,3.45),a+r(-.7,.7),.666,light*r(.697,1.39))
      }
    }
    g.restore()
  }
  const map=new T.CanvasTexture(c);map.needsUpdate=true
  return map
}

export function woodland(world){
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  geo.setAttribute('tree',new T.InstancedBufferAttribute(new Float32Array(trees.flatMap(v=>v.slice(0,4))),4))
  geo.setAttribute('leafTint',new T.InstancedBufferAttribute(new Float32Array(trees.flatMap(v=>v.slice(4))),3))
  geo.instanceCount=trees.length;trees.length=0
  const mat=new T.ShaderMaterial({
    uniforms:{phase:world.uni.phase,grove:{value:atlas()}},
    vertexShader:`
      attribute vec4 tree;attribute vec3 leafTint;
      varying vec2 uvV;varying vec3 col;varying float fog;
      uniform vec3 phase;
      void main(){
        vec4 p=viewMatrix*vec4(tree.xyz,1.);
        float f=cos(tree.x*32.+tree.z)*.357;
        vec2 q=mat2(cos(f),sin(f),-sin(f),cos(f))*position.xy;
        p.xy+=q*tree.w;
        float id=float(gl_InstanceID%4);
        uvV=(vec2(mod(id,2.),floor(id*.5))+.5+.495*position.xy)*.5;
        float d=length(cameraPosition-tree.xyz);
        fog=.307*smoothstep(155.,1090.,d);
        col=leafTint*(phase.x*vec3(1.011,.993,.877)+phase.y*vec3(.828,.673,.617)+phase.z*vec3(.261,.352,.585));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 uvV;varying vec3 col;varying float fog;
      uniform sampler2D grove;uniform vec3 phase;
      void main(){
        vec4 tuft=texture2D(grove,uvV,-.35);
        if(tuft.a<.487)discard;
        vec3 haze=vec3(.679,.8,.855)*phase.x+vec3(.856,.615,.643)*phase.y+vec3(.157,.243,.432)*phase.z;
        gl_FragColor=vec4(mix(col*(.423+.991*tuft.r),haze,fog),1.);
      }`
  })
  const obj=new T.Mesh(geo,mat)
  obj.layers.set(1);obj.frustumCulled=false;obj.name='山林'
  world.scene.add(obj)
}
