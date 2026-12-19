import * as T from 'three'

// A fixed, irregular crown at every sample. Both its outline and the
// direction of the sun stay attached to the hill when the camera orbits.
const groves=new Map()
export function canopy(p,r,c){
  const key=Math.floor(p[0]/137)*64+Math.floor(p[2]/137)
  let g=groves.get(key)
  if(!g){
    g={trees:[],tint:[],box:new T.Box3()}
    groves.set(key,g)
  }
  g.trees.push(...p,r)
  g.tint.push(...c)
  g.box.expandByPoint(new T.Vector3(...p))
}

export function woodland(world){
  const shell=new T.IcosahedronGeometry(1,0)
  const mat=new T.ShaderMaterial({
    uniforms:world.uni,
    vertexShader:`
      attribute vec4 tree;attribute vec3 leafTint;
      uniform vec3 phase,key;
      uniform float blueHour;
      varying vec3 colorV;
      varying float haze;
      varying vec3 crown;
      varying vec3 worldPoint;
      void main(){
        float seed=fract(tree.w*27.723+tree.z*.46);
        float f=seed*6.2832;
        vec3 q=position;
        float rough=1.+.189*sin(dot(q,vec3(7.,15.,9.))+f);
        q.xz=mat2(cos(f),sin(f),-sin(f),cos(f))*q.xz;
        vec3 p=tree.xyz+q*rough*tree.w*vec3(1.28+.43*seed,.83+.38*seed,1.39);
        crown=q;
        worldPoint=p;
        float d=length(cameraPosition-p);
        haze=.591*(1.-exp(-pow(max(d-24.,0.)*.00143,1.18)));
        haze+=.179*blueHour;
        float l=clamp(.39+.31*q.y+.475*dot(q,key),.0,1.);
        vec3 shade=leafTint*vec3(.89,.91,1.09);
        vec3 sun=vec3(.153,.161,.046)*(.65+.56*seed);
        colorV=(shade*(.56+.66*l)+sun*l)*(phase.x+phase.y*vec3(.86,.672,.618)+phase.z*vec3(.19,.34,.63));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 colorV;
      varying float haze;
      varying vec3 crown;
      varying vec3 worldPoint;
      uniform sampler2D noiseMap;
      uniform vec3 phase;
      void main(){
        // World-space clumps on every side of the crown, including vertical
        // faces that would stretch a top-down texture into long streaks.
        vec2 st=worldPoint.xz+worldPoint.y*vec2(.62,-.907);
        vec3 fleck=texture2D(noiseMap,st*.0158).rgb-.5;
        vec3 cluster=texture2D(noiseMap,(worldPoint.xy+worldPoint.z*vec2(-.93,.719))*.0047).rgb-.5;
        vec3 grain=texture2D(noiseMap,st*.048).rgb-.5;
        float clump=.71*cluster.g+.56*fleck.b+.56*grain.x;
        float edge=length(cross(crown,normalize(cameraPosition-worldPoint)));
        if(edge>.777+.536*clump+.094*fleck.x)discard;
        float v=.898+.482*cluster.x+.38*fleck.r+.473*grain.g+.296*smoothstep(.031,.24,clump);
        vec3 fog=vec3(.586,.738,.883)*phase.x+vec3(.82,.633,.608)*phase.y+vec3(.157,.243,.432)*phase.z;
        gl_FragColor=vec4(mix(colorV*v,fog,haze),1.);
      }`
  })
  for(const {trees,tint,box} of groves.values()){
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',shell.attributes.position)
    geo.setAttribute('tree',new T.InstancedBufferAttribute(new Float32Array(trees),4))
    geo.setAttribute('leafTint',new T.InstancedBufferAttribute(new Float32Array(tint),3))
    geo.instanceCount=trees.length/4
    geo.boundingSphere=box.expandByScalar(11).getBoundingSphere(new T.Sphere())
    const obj=new T.Mesh(geo,mat)
    obj.layers.set(1);obj.name='山林'
    world.scene.add(obj)
  }
  groves.clear()
}
