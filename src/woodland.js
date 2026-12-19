import * as T from 'three'

// The hill mesh carries the deep shade of the forest floor. These clumps
// only break up the canopy line and catch the light above it.
const trees=[]
export function canopy(p,r,c){
  trees.push([...p,r,...c])
}

export function woodland(world){
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  geo.setAttribute('tree',new T.InstancedBufferAttribute(new Float32Array(trees.flatMap(v=>v.slice(0,4))),4))
  geo.setAttribute('leafTint',new T.InstancedBufferAttribute(new Float32Array(trees.flatMap(v=>v.slice(4))),3))
  geo.instanceCount=trees.length;trees.length=0
  const mat=new T.ShaderMaterial({
    uniforms:{phase:world.uni.phase,key:world.uni.key,grove:world.uni.boughs},
    vertexShader:`
      attribute vec4 tree;attribute vec3 leafTint;
      varying vec2 uvV;varying vec3 col;varying float fog,lightSide;
      uniform vec3 phase,key;
      void main(){
        vec4 p=viewMatrix*vec4(tree.xyz,1.);
        float seed=fract(sin(dot(tree.xz,vec2(7.613,3.43)))*3712.);
        float f=(seed-.5)*.85;
        vec2 q=mat2(cos(f),sin(f),-sin(f),cos(f))*position.xy;
        p.xy+=q*tree.w*vec2(1.09+.359*seed,1.03-.196*seed);
        float id=floor(4.*fract(seed*13.));
        lightSide=dot(q,(mat3(viewMatrix)*key).xy);
        uvV=(vec2(mod(id,2.),floor(id*.5))+.5+.492*position.xy*vec2(seed>.5?1.:-1.,-1.))*.5;
        float d=length(cameraPosition-tree.xyz);
        fog=.381*smoothstep(94.,1084.,d);
        col=leafTint*mix(vec3(.852,.91,1.144),vec3(1.009,1.023,.915),seed)
          *(phase.x*vec3(1.011,.993,.877)+phase.y*vec3(.828,.673,.617)+phase.z*vec3(.261,.352,.585));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 uvV;varying vec3 col;varying float fog,lightSide;
      uniform sampler2D grove;uniform vec3 phase;
      void main(){
        vec4 tuft=texture2D(grove,uvV,-.18);
        if(tuft.a<.44)discard;
        vec3 haze=vec3(.416,.608,.884)*phase.x+vec3(.856,.615,.643)*phase.y+vec3(.157,.243,.432)*phase.z;
        float luma=dot(tuft.rgb,vec3(.29,.61,.1));
        float glow=smoothstep(.29,.811,luma);
        vec3 leaves=col*(.592+.61*luma+.18*glow);
        float light=clamp(lightSide,-1.,1.);
        leaves*=1.+light*(.172+.22*glow);
        leaves+=max(0.,light)*glow*(phase.x*vec3(.047,.038,.002)+phase.y*vec3(.126,.052,.024));
        gl_FragColor=vec4(mix(leaves,haze,fog),1.);
      }`
  })
  const obj=new T.Mesh(geo,mat)
  obj.layers.set(1);obj.frustumCulled=false;obj.name='山林'
  world.scene.add(obj)
}
