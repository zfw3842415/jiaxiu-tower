import * as T from 'three'
import {rng,TAU,sin,cos} from './geometry.js'
import {phone} from './device.js'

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
  // RGB stores dappled light, exposed boughs and sunlit leaf edges.
  // Reuse this small palette instead of parsing a colour for every leaf.
  const shades=Array.from({length:3},(_,layer)=>Array.from({length:64},(_,i)=>
    'rgb('+i*4+','+[6,114,194][layer]+','+(layer===2?i*4:0)+')'))
  function patch(x,y,d,a,t,v,layer){
    g.beginPath();g.ellipse(x,y,d,d*t,a,0,TAU)
    g.fillStyle=shades[layer][Math.floor(64*Math.max(.06,Math.min(.998,v)))];g.fill()
  }
  for(let k=0;k<4;k++){
    g.save()
    g.translate((k%2+.5)*S,(Math.floor(k/2)+.5)*S)
    g.beginPath();g.rect(-123,-123,246,246);g.clip()
    const points=[]
    const spread=[.97,.78,1.09,.89][k],height=[1,1.12,.79,1.03][k]
    for(let j=0;j<36;j++){
      const a=j*2.43,rad=Math.sqrt(r(0,.965))*81
      const x=rad*cos(a)*spread,y=rad*sin(a)*height
      points.push({x,y,size:r(23,38),power:r(.66,1.13)})
    }
    points.sort((a,b)=>b.y-a.y)
    for(const {x,y,size,power} of points){
      const m=power*(.748-.0035*y)
      patch(x,y,size,0,.86,m*.38,0)
      for(let j=0;j<(phone?33:46);j++){
        const a=j*2.4+r(-.19,.19),v=Math.sqrt(r(.01,1.))
        const u=cos(a)*v*size,t=sin(a)*v*size*.84
        const light=m*r(.66,1.19)*(.96-.33*v-.0091*t)
        const d=r(3.1,8.3)
        patch(x+u,y+t,d,a,.81,light,1)
        for(const s of [-1,1]){
          const angle=a+s*r(.39,.92)
          patch(x+u+d*.73*cos(angle),y+t+d*.73*sin(angle),
            r(1.5,4.15),angle,.46,light*r(1.04,1.63),2)
        }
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
    uniforms:{phase:world.uni.phase,key:world.uni.key,grove:{value:atlas()}},
    vertexShader:`
      attribute vec4 tree;attribute vec3 leafTint;
      varying vec2 uvV;varying vec3 col;varying float fog,lightSide;
      uniform vec3 phase,key;
      void main(){
        vec4 p=viewMatrix*vec4(tree.xyz,1.);
        float seed=fract(sin(dot(tree.xz,vec2(7.613,3.43)))*3712.);
        float f=(seed-.5)*.85;
        vec2 q=mat2(cos(f),sin(f),-sin(f),cos(f))*position.xy;
        p.xy+=q*tree.w*vec2(.98+.12*seed,1.09-.19*seed);
        float id=floor(4.*fract(seed*13.));
        lightSide=dot(q,(mat3(viewMatrix)*key).xy);
        uvV=(vec2(mod(id,2.),floor(id*.5))+.5+.495*position.xy)*.5;
        float d=length(cameraPosition-tree.xyz);
        fog=.307*smoothstep(155.,1090.,d);
        col=leafTint*mix(vec3(.899,.95,1.07),vec3(1.12,1.034,.838),seed)
          *(phase.x*vec3(1.011,.993,.877)+phase.y*vec3(.828,.673,.617)+phase.z*vec3(.261,.352,.585));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 uvV;varying vec3 col;varying float fog,lightSide;
      uniform sampler2D grove;uniform vec3 phase;
      void main(){
        vec4 tuft=texture2D(grove,uvV,-.18);
        if(tuft.a<.44)discard;
        vec3 haze=vec3(.679,.8,.855)*phase.x+vec3(.856,.615,.643)*phase.y+vec3(.157,.243,.432)*phase.z;
        vec3 leaves=col*(.434+.84*tuft.r+.204*tuft.g);
        float light=clamp(lightSide,-1.,1.);
        leaves*=1.+light*(.14+.19*tuft.g);
        leaves+=tuft.b*max(0.,light)*(phase.x*vec3(.125,.119,.034)+phase.y*vec3(.18,.075,.022));
        gl_FragColor=vec4(mix(leaves,haze,fog),1.);
      }`
  })
  const obj=new T.Mesh(geo,mat)
  obj.layers.set(1);obj.frustumCulled=false;obj.name='山林'
  world.scene.add(obj)
}
