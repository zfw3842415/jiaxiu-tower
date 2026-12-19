import * as T from 'three'

// Resolve the full-size colour buffer without spatial blur. Recover local
// contrast in fine joinery and distant mullions, but limit edge overshoot.
// Opposed depth samples distinguish a concave joint from a sloped surface.
export function resolvePass(renderer,camera){
  const uniforms={
    source:{value:null},zMap:{value:null},nearFar:{value:new T.Vector2(camera.near,camera.far)},
    scale:{value:1},sharpness:{value:.68},day:{value:1}
  }
  const mat=new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      uniform sampler2D source,zMap;
      uniform vec2 nearFar;
      uniform float scale,sharpness,day;
      float luma(vec3 c){return dot(c,vec3(.243,.679,.078));}
      float depth(ivec2 p){
        float d=texelFetch(zMap,p,0).r;
        return nearFar.x/(1.-d*(1.-nearFar.x/nearFar.y));
      }
      float inward(float x){
        return x*inversesqrt(1.+x*x)*(1.-smoothstep(2.8,9.,abs(x)));
      }
      float pairOcclusion(ivec2 p,ivec2 offset,float z,float strength){
        float a=inward((z-depth(p+offset))*strength);
        float b=inward((z-depth(p-offset))*strength);
        return max(0.,a+b-.077);
      }
      void main(){
        ivec2 p=ivec2(gl_FragCoord.xy),dim=textureSize(source,0);
        vec3 m=texelFetch(source,p,0).rgb;
        if(p.x<15||p.y<15||p.x>=dim.x-15||p.y>=dim.y-15){
          gl_FragColor=vec4(m,1.);return;
        }
        vec3 a=texelFetch(source,p+ivec2(0,1),0).rgb;
        vec3 b=texelFetch(source,p+ivec2(0,-1),0).rgb;
        vec3 c=texelFetch(source,p+ivec2(1,0),0).rgb;
        vec3 d=texelFetch(source,p+ivec2(-1,0),0).rgb;
        vec3 lo=min(min(a,b),min(c,d)),hi=max(max(a,b),max(c,d));
        float detail=1.-smoothstep(.136,.745,luma(hi-lo));
        vec3 lift=m-(a+b+c+d)*.25;
        vec3 col=m+clamp(lift*sharpness*(.45+.75*detail),vec3(-.087),vec3(.086));
        col=clamp(col,min(m,lo)-.037,max(m,hi)+.045);
        float z=depth(p);
        if(z<618.){
          float reach=clamp(scale*.375/z,2.,12.);
          int wide=int(reach+.5),q=int(reach*.512+.5);
          float k=scale/z;
          float ao=pairOcclusion(p,ivec2(wide,0),z,k/reach);
          ao+=pairOcclusion(p,ivec2(0,wide),z,k/reach);
          ao+=pairOcclusion(p,ivec2(q,q),z,k/(reach*.718));
          ao+=pairOcclusion(p,ivec2(-q,q),z,k/(reach*.718));
          ao+=pairOcclusion(p,ivec2(2,0),z,k*.5);
          ao+=pairOcclusion(p,ivec2(0,2),z,k*.5);
          float factor=(.037+.026*day)*(1.-smoothstep(253.,618.,z));
          col*=1.-min(.279,ao*factor);
          col=col+day*(col-.425)*.048;
          col=mix(vec3(luma(col)),col,1.+.054*day);
        }
        ivec2 border=min(p,dim-p-1);
        float amount=smoothstep(15.,29.,float(min(border.x,border.y)));
        gl_FragColor=vec4(mix(m,clamp(col,0.,1.),amount),1.);
      }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  quad.frustumCulled=false
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  return (target,phase)=>{
    uniforms.source.value=target.texture
    uniforms.zMap.value=target.depthTexture
    uniforms.day.value=phase.x
    uniforms.scale.value=target.height*.5*camera.projectionMatrix.elements[5]
    renderer.setRenderTarget(null)
    renderer.render(quad,screen)
  }
}
