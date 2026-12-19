import * as T from 'three'

const vertexShader='void main(){gl_Position=vec4(position.xy,0.,1.);}'

// Integrate every input pixel once. Small lamps would flicker if the
// quarter-size buffer simply took one sample from each 4x4 block.
function lampGlow(){
  const buffer=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const a=buffer(),b=buffer()
  const source={value:null},axis={value:new T.Vector2()}
  const extract=new T.ShaderMaterial({
    uniforms:{source},vertexShader,depthTest:false,depthWrite:false,
    fragmentShader:`
      uniform sampler2D source;
      void main(){
        ivec2 start=ivec2(gl_FragCoord.xy)*4,end=textureSize(source,0)-1;
        vec3 light=vec3(0.);
        for(int i=0;i<4;i++)for(int j=0;j<4;j++){
          vec3 c=texelFetch(source,min(start+ivec2(i,j),end),0).rgb;
          float power=dot(c,vec3(.38,.49,.13));
          light+=c*smoothstep(.53,.91,power);
        }
        gl_FragColor=vec4(light*.0625,1.);
      }`
  })
  const blur=new T.ShaderMaterial({
    uniforms:{source,axis},vertexShader,depthTest:false,depthWrite:false,
    fragmentShader:`
      uniform sampler2D source;
      uniform vec2 axis;
      void main(){
        vec2 dim=vec2(textureSize(source,0));
        vec2 uv=gl_FragCoord.xy/dim,stepUV=axis/dim;
        vec3 c=texture2D(source,uv).rgb*.227027;
        c+=(texture2D(source,uv+stepUV*1.384615).rgb+texture2D(source,uv-stepUV*1.384615).rgb)*.316216;
        c+=(texture2D(source,uv+stepUV*3.230769).rgb+texture2D(source,uv-stepUV*3.230769).rgb)*.070270;
        gl_FragColor=vec4(c,1.);
      }`
  })
  return (target,pass)=>{
    const w=Math.ceil(target.width/4),h=Math.ceil(target.height/4)
    a.setSize(w,h)
    b.setSize(w,h)
    source.value=target.texture
    pass(extract,a)
    source.value=a.texture
    axis.value.set(1,0)
    pass(blur,b)
    source.value=b.texture
    axis.value.set(0,1)
    pass(blur,a)
    return a.texture
  }
}

export function resolvePass(renderer,camera){
  const uniforms={
    source:{value:null},zMap:{value:null},nearFar:{value:new T.Vector2(camera.near,camera.far)},
    scale:{value:1},day:{value:1},quality:{value:2},glow:{value:null},glowStrength:{value:0}
  }
  const mat=new T.ShaderMaterial({
    uniforms,vertexShader,depthWrite:false,depthTest:false,
    fragmentShader:`
      uniform sampler2D source,zMap,glow;
      uniform vec2 nearFar;
      uniform float scale,day,quality,glowStrength;
      float luma(vec3 c){return dot(c,vec3(.243,.679,.078));}
      vec3 sampleRGB(ivec2 p){return texelFetch(source,p,0).rgb;}
      float depth(ivec2 p){
        float d=texelFetch(zMap,p,0).r;
        return nearFar.x/(1.-d*(1.-nearFar.x/nearFar.y));
      }
      float inward(float x){
        return x*inversesqrt(1.+x*x)*(1.-smoothstep(2.8,9.,abs(x)));
      }
      // Opposite samples cancel the slope of a continuous wall or roof.
      // Keep only nearby surfaces which rise above the receiver.
      float contact(ivec2 p,ivec2 delta,float z,float strength){
        float a=inward((z-depth(p+delta))*strength);
        float b=inward((z-depth(p-delta))*strength);
        return max(0.,a+b-.083);
      }
      float bounce(ivec2 p,ivec2 delta,float z,float strength,inout vec3 light){
        float a=inward((z-depth(p+delta))*strength);
        float b=inward((z-depth(p-delta))*strength);
        float occlusion=max(0.,a+b-.083);
        if(occlusion>0.&&quality>=2.){
          vec3 neighbour=sampleRGB(p+delta)*max(0.,a)+sampleRGB(p-delta)*max(0.,b);
          light+=neighbour*min(occlusion,1.);
        }
        return occlusion;
      }
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy),dim=textureSize(source,0);
        ivec2 border=min(p,dim-p-1);
        int room=min(border.x,border.y);
        vec3 m=sampleRGB(p);
        vec3 col=m;
        if(room>0){
          vec3 a=sampleRGB(p+ivec2(0,1)),b=sampleRGB(p-ivec2(0,1));
          vec3 c=sampleRGB(p+ivec2(1,0)),d=sampleRGB(p-ivec2(1,0));
          vec3 lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));
          // Follow the edge tangent. Curvature distinguishes one-pixel
          // rails from flat areas even when the opposite taps are equal.
          vec2 v=vec2(luma(a),luma(b)),h=vec2(luma(c),luma(d));
          vec2 curvature=abs(vec2(v.x+v.y,h.x+h.y)*.5-luma(m));
          vec2 slope=max(abs(vec2(v.x-v.y,h.x-h.y)),curvature);
          vec2 w=slope*slope+.00001;
          vec3 tangent=((a+b)*w.y+(c+d)*w.x)*(.5/(w.x+w.y));
          float edge=smoothstep(.12,.43,luma(hi-lo));
          vec3 lift=m-(a+b+c+d)*.25;
          col+=clamp(lift*.58,vec3(-.046),vec3(.046))*(1.-edge);
          col=clamp(col,lo-.022,hi+.024);
          col=mix(col,tangent,edge*(quality==0. ? .41 : .31));
        }
        float z=depth(p);
        if(z<618.){
          if(quality>0.&&room>=2){
            float k=scale/z;
            int r=min(room,int(clamp(k*.375,2.,12.)+.5));
            int q=int(float(r)*.51+.5);
            vec3 indirect=vec3(0.);
            float ao=bounce(p,ivec2(r,0),z,k/float(r),indirect);
            ao+=bounce(p,ivec2(0,r),z,k/float(r),indirect);
            ao+=contact(p,ivec2(q,q),z,k*.707/float(q));
            ao+=contact(p,ivec2(-q,q),z,k*.707/float(q));
            if(quality>=2.){
              ao+=contact(p,ivec2(2,0),z,k*.5);
              ao+=contact(p,ivec2(0,2),z,k*.5);
            }
            if(quality>=3.){
              float s=k*inversesqrt(float(r*r+q*q));
              ao+=.5*(contact(p,ivec2(q,r),z,s)+contact(p,ivec2(r,-q),z,s)
                     +contact(p,ivec2(-q,r),z,s)+contact(p,ivec2(r,q),z,s));
            }
            float fade=(1.-smoothstep(253.,618.,z))*smoothstep(1.,11.,float(room));
            float norm=quality<2.?1.35:(quality<3.?1.:.75);
            col*=1.-fade*min(.26,ao*norm*(.038+.025*day));
            col+=indirect*(1.-col)*(.035*fade);
          }
          col+=day*(col-.425)*.046;
          col=mix(vec3(luma(col)),col,1.+.049*day);
        }
        if(glowStrength>0.){
          vec2 extent=vec2(textureSize(glow,0))*4.;
          col+=texture2D(glow,gl_FragCoord.xy/extent).rgb*glowStrength*(1.-col);
        }
        gl_FragColor=vec4(clamp(col,0.,1.),1.);
      }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  quad.frustumCulled=false
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  // Use the canvas colour space, before the offscreen passes are queued.
  renderer.compile(quad,screen)
  let glow
  function pass(material,target){
    quad.material=material
    renderer.setRenderTarget(target)
    renderer.render(quad,screen)
  }
  return (target,phase,quality=2)=>{
    const intensity=quality>0?(.087*phase.y+.196*phase.z):0
    if(intensity>.001){
      glow??=lampGlow()
      uniforms.glow.value=glow(target,pass)
    }
    uniforms.glowStrength.value=intensity>.001?intensity:0
    uniforms.quality.value=quality
    uniforms.source.value=target.texture
    uniforms.zMap.value=target.depthTexture
    uniforms.day.value=phase.x
    uniforms.scale.value=target.height*.5*camera.projectionMatrix.elements[5]
    pass(mat,null)
  }
}
