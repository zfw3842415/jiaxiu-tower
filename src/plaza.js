import * as T from 'three'
import {deck} from './layout.js'
import {phone} from './device.js'

export const square=[[-97,10],[-84,-12],[-66,-9],[-63,-5],[-63,7],[-66,12],[-91,12]]

// Rain-darkened granite follows the exact plaza outline. Reflect the scene
// above the paving plane only when the camera is close to the gate.
export function plaza(renderer,scene,uni,common){
  const y=deck+.043
  const geometry=new T.ShapeGeometry(new T.Shape(square.map(([x,z])=>new T.Vector2(x,-z))))
  const camera=new T.PerspectiveCamera(),target=new T.Vector3()
  const buffer=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
  const map={value:buffer.texture},wetness={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{...uni,pavement:map,wetness},
    vertexShader:`varying vec3 wp; varying vec4 projected;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        wp=world.xyz;
        gl_Position=projected=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:common+`
      uniform sampler2D pavement;
      uniform float wetness;
      varying vec3 wp;varying vec4 projected;
      void main(){
        vec2 st=wp.xz;
        vec2 grid=st*vec2(1.085,1.813);
        grid.x+=mod(floor(grid.y),2.)*.5;
        vec2 edge=abs(fract(grid+.5)-.5);
        vec2 id=floor(grid);
        float seed=hash(id);
        float width=min(edge.x*.922,edge.y*.552);
        float aa=clamp(.74*fwidth(width),.001,.016);
        float seam=1.-smoothstep(.005-aa,.005+aa,width);
        float polish=noise2(st*vec2(7.3,3.42)+seed*18.);
        float grain=texture2D(noiseMap,st*.53).g;
        float puddle=smoothstep(.17,.776,fbm(st*.641)+.083*(polish-.5));
        float detail=.816+.222*seed+.083*polish+.095*grain;
        vec3 base=vec3(.406,.406,.403)*detail;
        float sun=streetSun(wp+vec3(0.,.12,0.));
        base*=palette(vec3(.672,.697,.724),vec3(.541,.445,.486),vec3(.223,.276,.377))+
            sun*palette(vec3(.51,.49,.442),vec3(.538,.314,.127),vec3(.126,.142,.23));
        if(wetness>.001){
          vec2 uv=projected.xy/projected.w*vec2(.5,-.5)+.5;
          vec2 noise=texture2D(noiseMap,st*.11).rg-.5;
          vec2 blur=(texture2D(noiseMap,st*.015+seed).gb-.5)*.0038+noise*.0043;
          vec3 ray=normalize(cameraPosition-wp);
          float sheen=pow(1.-clamp(ray.y,0.,1.),2.3);
          vec3 refl=textureLod(pavement,uv+blur*vec2(.68,1.9)+vec2(.0,(seed-.5)*.012),
            .45+1.13*(1.-polish)+1.27*(1.-puddle)+.64*(1.-sheen)).rgb;
          float wet=wetness*(.284+.69*puddle)*(.231+.718*sheen);
          base=mix(base*(1.-.384*wetness),refl,wet);
        }
        vec3 mortar=vec3(.426,.412,.38)*(.66+.28*sun)*(.58+.42*phase.x);
        float lip=smoothstep(.003,.008,width)-smoothstep(.008,.014,width);
        base=mix(base,mortar,seam)+lip*.069*(.34+.66*polish);
        gl_FragColor=vec4(mix(base,mist(),smoothstep(20.,295.,distance(cameraPosition,wp))*.42),1.);
      }`
  })
  const mesh=new T.Mesh(geometry,mat)
  mesh.rotation.x=-Math.PI/2;mesh.position.y=y;mesh.layers.set(1)
  mesh.name='石坊前雨后青石'
  scene.add(mesh)
  const normal=new T.Vector3(0,1,0)
  const cut=new T.Plane(),plane=new T.Vector4(),corner=new T.Vector4()
  const center=new T.Vector3(-73,5,0),size=new T.Vector2()
  return (eye,interactive)=>{
    const d=eye.position.distanceTo(center)
    wetness.value=(1-T.MathUtils.smoothstep(d,17,39))*T.MathUtils.smoothstep(eye.position.y,y,y+.69)
    if(uni.quality.value===0)wetness.value=0
    if(!wetness.value)return
    renderer.getDrawingBufferSize(size)
    const scale=Math.min(.58,(interactive||phone?512:1024)/Math.max(size.x,size.y))
    buffer.setSize(Math.max(128,Math.round(size.x*scale)),Math.max(128,Math.round(size.y*scale)))
    camera.position.copy(eye.position);camera.position.y=2*y-eye.position.y
    eye.getWorldDirection(target);target.y*=-1
    camera.lookAt(target.add(camera.position));camera.updateMatrixWorld()
    camera.layers.enable(1)
    camera.projectionMatrix.copy(eye.projectionMatrix)
    const e=camera.projectionMatrix.elements
    e[9]*=-1
    // Map the physical floor to the near plane of the reflected frustum.
    cut.set(normal,-y-.018).applyMatrix4(camera.matrixWorldInverse)
    plane.set(cut.normal.x,cut.normal.y,cut.normal.z,cut.constant)
    corner.set((Math.sign(plane.x)+e[8])/e[0],(Math.sign(plane.y)+e[9])/e[5],-1,(1+e[10])/e[14])
    const denom=plane.dot(corner)
    if(denom<.00001){wetness.value=0;return}
    plane.multiplyScalar(2/denom)
    e[2]=plane.x;e[6]=plane.y;e[10]=plane.z+1;e[14]=plane.w
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    mesh.visible=false
    renderer.setRenderTarget(buffer)
    renderer.render(scene,camera)
    mesh.visible=true
  }
}
