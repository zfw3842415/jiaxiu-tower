// Integrate the view-dependent part of a GGX environment BRDF once.
// The WebGL renderer only needs a small table, never a GPU readback per frame.
const source=`
@group(0) @binding(0) var<storage, read_write> result: array<u32>;
fn mask(c: f32, k: f32) -> f32 {
  return c / max(0.00001, c * (1.0-k) + k);
}
@compute @workgroup_size(8,8)
fn integrate(@builtin(global_invocation_id) pix: vec3<u32>) {
  let nv = (f32(pix.x)+0.5)/128.0;
  let rough = (f32(pix.y)+0.5)/128.0;
  let alpha = rough*rough;
  let v = vec3<f32>(sqrt(1.0-nv*nv),0.0,nv);
  var weights = vec2<f32>(0.0);
  for(var i=0u; i<256u; i++){
    let a = 6.2831853*f32(i)/256.0;
    let u = f32(reverseBits(i))*2.32830644e-10;
    let nh = sqrt((1.0-u)/(1.0+(alpha*alpha-1.0)*u));
    let r = sqrt(max(0.0,1.0-nh*nh));
    let h = vec3<f32>(r*cos(a),r*sin(a),nh);
    let vh = max(0.0,dot(v,h));
    let nl = 2.0*vh*nh-nv;
    if(nl>0.0){
      let g = mask(nl,alpha*0.5)*mask(nv,alpha*0.5)*vh/max(0.00001,nh*nv);
      let fc = pow(max(0.0,1.0-vh),5.0);
      weights += vec2<f32>(1.0-fc,fc)*g;
    }
  }
  result[pix.y*128u+pix.x] = pack4x8unorm(vec4<f32>(weights/256.0,0.0,1.0));
}`

export async function integrateSpecular(){
  const adapter=await navigator.gpu?.requestAdapter({powerPreference:'low-power'})
  if(!adapter)return null
  const gpu=await adapter.requestDevice()
  try{
    const size=128*128*4
    const table=gpu.createBuffer({size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC})
    const read=gpu.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
    const pipeline=await gpu.createComputePipelineAsync({
      layout:'auto',compute:{module:gpu.createShaderModule({code:source}),entryPoint:'integrate'}
    })
    const block=gpu.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:table}}]})
    const commands=gpu.createCommandEncoder(),pass=commands.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0,block)
    pass.dispatchWorkgroups(16,16)
    pass.end()
    commands.copyBufferToBuffer(table,0,read,0,size)
    gpu.queue.submit([commands.finish()])
    await read.mapAsync(GPUMapMode.READ)
    const bytes=new Uint8Array(read.getMappedRange()).slice()
    read.unmap()
    if(bytes[127*4]<230||bytes[1]<135)throw Error('Invalid reflectance integral')
    return bytes
  }finally{gpu.destroy()}
}
