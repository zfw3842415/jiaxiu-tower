import {installMenus,caption} from './menu.js'
import menuInk from './menu.png'
import {device,phone} from './device.js'
import {prepareLettering} from './lettering.js'
import {woodland} from './woodland.js'
import {canopyHeight} from './branches.js'
import * as T from 'three'
import {PI,clamp,max,min,Batch,tiles,cos,sin,mix,abs} from './geometry.js'
import {makeWorld,halos} from './world.js'
import {buildSigns,deck,bridgeZ} from './architecture.js'
import {workshop,architecture,unpack} from './assembly.js'
import {background,banks,island,foliage,garden} from './scenery.js'
import {axis,riverDistance,bridgeRise,riverLeft,riverRight,tingX} from './layout.js'
import {city} from './city.js'
import {music} from './music.js'
import {ferry,floatingLeaves,swallows} from './river.js'
import {traffic} from './traffic.js'
import {facadeTexture} from './facades.js'
import {heritage} from './vantages.js'

if(typeof document==='undefined') workshop()
else start(document.currentScript?.textContent)

function start(script){
const el=id=>document.getElementById(id)
const canvas=el('view')
installMenus(menuInk)
function fail(msg){
  el('loader').hidden=true;el('ui').hidden=true
  el('err').textContent=msg;el('err').hidden=false
}
requestAnimationFrame(async()=>{
  const models=architecture(script)
  script=null
  try{await prepareLettering()}catch(error){console.warn('Using system lettering',error)}
  try{await init(models)}catch(e){
    console.error(e)
    fail('场景未能初始化，请使用支持 WebGL 2 的新版浏览器并开启硬件加速。')
  }
})
async function init(models){
let dirty=true
const atlas=facadeTexture()
const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
renderer.info.autoReset=false
const world=makeWorld(renderer,()=>{dirty=true}), {camera,scene,uni,phase,solid}=world
const sets=[]
// Capacity estimates avoid expanding and recopying millions of vertices.
function collect(name,build,cell,vertices,indices){
  const b=new Batch(vertices,indices)
  build(b)
  const m=b.mesh(solid);m.name=name;sets.push(...tiles(m,cell))
  if(b.halos.length)scene.add(halos(b.halos,uni))
  if(b.signs.length)scene.add(buildSigns(b,uni))
}
collect('鳌矶',island,0,57000,145000)
collect('庭树与柳',garden,0,85000,155000)
collect('西湖路、翠微园与南明桥',banks,66,phone?879000:926000,phone?2001000:2050000)
const buildings=new Batch(474000,860000)
city(buildings)
const district=buildings.mesh(solid)
district.name='南明河街区'
sets.push(...tiles(district,117))
for(const part of await models){
  sets.push(...unpack(part,solid))
  if(part.halos.length)scene.add(halos(part.halos,uni))
  if(part.signs.length)scene.add(buildSigns(part,uni))
}
models=null
await world.districtReady
let finishShadows=world.bake(sets,foliage(world),phone)
uni.atlas.value=await atlas
woodland(world)
const mountains=new Batch(phone?39000:70100,phone?212000:381000)
background(mountains)
scene.add(...tiles(mountains.mesh(solid),416))
scene.traverse(obj=>{
  if(obj.isMesh&&obj.material!==undefined&&(obj.material===solid||obj.material.uniforms?.board))
    obj.layers.set(1)
})
const boat=ferry(world),birds=swallows(world),drive=traffic(world)
floatingLeaves(world)
const aim=new T.Vector3()
function view(x,y,z,tx,ty,tz,fov){
  const d=Math.hypot(x-tx,z-tz)
  return {az:Math.atan2(x-tx,z-tz),alt:Math.atan2(y-ty,d),r:Math.hypot(y-ty,d),x:tx,y:ty,z:tz,fov}
}
let bridgeSpot=0,refSpot=1
// The seven views follow the order of the photographs. Intrinsics were
// estimated from shared landmarks, then adjusted for clear sightlines.
const photoPoses=[
  [-31.236,3.53,-55.872,1.002,4.621,-2.2,51.287],
  [-27.23,59.38,152.4,.7,29.76,-.03,40.73],
  [23.68,8.21,199.31,-3.94,22.33,.53,16.337],
  [4.8,27.67,-67,-16,4.06,-3.72,43],
  [-74.56,30.12,52.88,-15.83,10.31,-11.262,42.384],
  [23.91,30.411,-49.2,-12.06,4.317,-6.778,54.23],
  [-50.25,2.015,56.474,-2.077,5.721,.351,35.435]
]
function presets(){
  const p=clamp((1.331-camera.aspect)/.913)
  const fit=([x,y,z,tx,ty,tz,F],amount=.64)=>{
    const scale=amount===0?min(1,36/Math.hypot(tx-x,ty-y,tz-z)):1
    return view(x,y,z,mix(x,tx*(1-p*amount),scale),mix(y,ty,scale),mix(z,tz*(1-p*amount*.61),scale),F*(1+p*.354))
  }
  const detail=[
    [-18.804,6.213,-10.795,-.832,12.27,-2.117,63.582],
    [-33.561,5.873,-3.74,-49.27,7.899,-.681,42.463],
    [-31.38,2.572,9.181,-25.561,3.051,-4.71,37.236],
    [12.41,17.677,17.37,0,17.324,2.119,51.963],
    [.34,15.44,10.25,-17.02,13.29,204,40.9],
    [.15,11.167,-17.87,55.11,4.89,-61.831,51.756]
  ]
  const close=heritage[bridgeSpot-detail.length]
  const portrait=clamp((1.341-camera.aspect)/.889)
  const framed=close?.wide.map((val,i)=>mix(val,close.tall[i],portrait))
  if(framed&&camera.aspect<.46){
    // Retain the left and right eaves on very tall phone displays.
    framed[6]=Math.min(106,2*Math.atan(Math.tan(framed[6]*PI/360)*.46/camera.aspect)*180/PI)
  }
  return [
    view(-18.692-p*.81,6.818+p*2.298,61.376+p*16.914,-4.988+p*4.769,10.304,0,38.14+p*9.217),
    framed?view(...framed):fit(detail[bridgeSpot],0),
    refSpot===7?view(-14,123.18+p*93,.22,-14,0,-.15,45.918+p*18.5):fit(photoPoses[refSpot],refSpot===1?.071:.936)
  ]
}
let current=0,pose,dest,move=null,tour=false,turn=0,isHome=true
let selected=0, skyTarget=new T.Vector3(1,0,0)
const touch=device!=='desktop'
const gl=renderer.getContext(),maxSide=min(6144,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),renderer.capabilities.maxTextureSize)
const resolution=el('resolution'),qualityPanel=el('quality')
const modes=['流畅','高清','超清','极致'],codes=['SD','HD','HQ','U+']
const options=[...qualityPanel.querySelectorAll('button')]
const memory=navigator.deviceMemory||8,threads=navigator.hardwareConcurrency||8
const normal=memory<=2||threads<=2||maxSide<2048?0:memory<=4&&touch||threads<=4||maxSide<4096?1:2
let automatic=true,quality=normal
function showQuality(on){
  qualityPanel.hidden=!on
  resolution.setAttribute('aria-expanded',String(on))
}
resolution.onclick=()=>showQuality(qualityPanel.hidden)
window.addEventListener('pointerdown',e=>{
  if(!resolution.contains(e.target)&&!qualityPanel.contains(e.target))showQuality(false)
})
qualityPanel.addEventListener('focusout',e=>{
  if(!qualityPanel.contains(e.relatedTarget)&&e.relatedTarget!==resolution)showQuality(false)
})
function chooseQuality(k){
  automatic=k<0
  showQuality(false)
  reshape(automatic?normal:k)
  world.refine(quality)
  notify((automatic?'自动 · ':'')+modes[quality]+' · '+canvas.width+' × '+canvas.height)
}
options.forEach((button,i)=>button.onclick=()=>chooseQuality(i-1))
const buttons=[...document.querySelectorAll('[data-view]')]
function reshape(next=quality){
  quality=next
  uni.quality.value=quality
  const w=innerWidth,h=innerHeight
  const budget=(touch?[1440000,2840000,4480000,5200000]:[2176000,4300000,8847360,10500000])[quality]
  const preferred=[min(1.25,devicePixelRatio),min(2,max(1.42,devicePixelRatio)),max(2,devicePixelRatio),max(2.48,devicePixelRatio)][quality]
  const ratio=min(preferred,maxSide/max(w,h),Math.sqrt(budget/(w*h)))
  renderer.setDrawingBufferSize(w,h,ratio)
  world.resize(canvas.width,canvas.height)
  caption(resolution.querySelector('.label'),modes[quality])
  resolution.querySelector('b').textContent=codes[quality]
  resolution.title=(automatic?'自动 · ':'')+modes[quality]+' · '+canvas.width+' × '+canvas.height+'，选择画质（Q）'
  resolution.setAttribute('aria-label',resolution.title)
  document.body.dataset.quality=quality
  options.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===(automatic?0:quality+1))))
  if(isHome&&!move){pose=presets()[current];dest={...pose}}
  dirty=true
}
window.addEventListener('resize',()=>reshape())
reshape()
function mark(k){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)))
}
// A direct link to the road from the plaza, without changing the default
// riverside camera or adding another button to the phone toolbar.
if(new URLSearchParams(location.search).get('view')==='xihu'){
  isHome=false
  pose=view(-63,49,-72,-106,6.4,21,46)
  dest={...pose}
  mark(-1)
}
const details=el('details')
const spots=[...details.querySelectorAll('button')]
spots.forEach((b,i)=>b.onclick=()=>select(1,i))
const locations=el('locations'),refButtons=[...locations.querySelectorAll('button')]
refButtons.forEach((b,i)=>b.onclick=()=>select(2,i))
function select(k,spot=k===2?1:0){
  if(k===1){
    bridgeSpot=spot
    const close=heritage[spot-(spots.length-heritage.length)]
    if(close)chooseSky(close.blue?3:0)
  }
  document.body.classList.toggle('aerial',k===2&&[1,7].includes(spot))
  if(k===2){
    refSpot=spot
    if(refSpot===0)chooseSky(2)
    else chooseSky(0)
    refButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===refSpot)))
  }
  details.hidden=k!==1
  locations.hidden=k!==2
  spots.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===bridgeSpot)))
  if(k===3&&tour){stop();return}
  tour=k===3;current=tour?0:k
  const to=presets()[current],from={...pose}
  if(tour){to.az=pose.az;to.r=54+clamp(1-camera.aspect)*16;to.alt=.33;to.x=-5.11;to.y=8.64;to.z=-1.76;to.fov=46+clamp(1-camera.aspect)*8;turn=0}
  to.az=from.az+Math.atan2(sin(to.az-from.az),cos(to.az-from.az))
  move={from,to,age:0,sec:1.67};isHome=!tour;mark(k);dirty=true
}
function stop(){
  if(tour||move){dest={...pose};move=null;tour=false}
  if(isHome||buttons.some(b=>b.getAttribute('aria-pressed')==='true'))mark(-1)
  isHome=false
}
buttons.forEach((b,i)=>b.onclick=()=>select(i))
function orbit(dx,dy){
  stop()
  dest.az-=dx*4.23/innerHeight
  dest.alt=clamp(dest.alt+dy*2.93/innerHeight,Math.asin(clamp((2.1-dest.y)/dest.r,-.86,.9)),1.568)
}
function zoom(k){
  stop()
  dest.r=clamp(dest.r*k,current===1?5.41:13.26,226)
}
// A temporary telephoto view renders the chosen part of the frustum at
// full canvas resolution. No bitmap is enlarged and the orbit stays intact.
let inspecting=false,pressTimer,pressStart
const focus={x:.5,y:.5}
function pointAt(e){
  focus.x=clamp(e.clientX/innerWidth)
  focus.y=clamp(e.clientY/innerHeight)
  if(inspecting)dirty=true
}
function inspect(active){
  clearTimeout(pressTimer)
  if(inspecting===active)return
  inspecting=active
  if(!active)camera.clearViewOffset()
  canvas.classList.toggle('inspecting',active)
  dirty=true
}
function focusLens(){
  const zoom=2.8,side=1/zoom
  const crop=v=>clamp(v-side*.5,0,1-side)
  camera.setViewOffset(camera.aspect,1,camera.aspect*crop(focus.x),crop(focus.y),camera.aspect*side,side)
}
window.addEventListener('blur',()=>inspect(false))
window.addEventListener('keyup',e=>{if(e.key.toLowerCase()==='z')inspect(false)})
const pointers=new Map()
const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,e)
  if(tour)stop()
  pointAt(e)
  if(pointers.size>1)inspect(false)
  else if(e.pointerType==='touch'){
    pressStart={x:e.clientX,y:e.clientY}
    pressTimer=setTimeout(()=>inspect(true),455)
  }
}
canvas.onpointermove=e=>{
  pointAt(e)
  if(!pointers.has(e.pointerId))return
  if(inspecting){pointers.set(e.pointerId,e);return}
  if(pressStart&&Math.hypot(e.clientX-pressStart.x,e.clientY-pressStart.y)>6)clearTimeout(pressTimer)
  const prev=pointers.get(e.pointerId)
  if(pointers.size===1)orbit(e.x-prev.x,e.y-prev.y)
  else if(pointers.size===2){
    const d=distance()
    pointers.set(e.pointerId,e)
    zoom(d/max(1,distance()))
  }
  pointers.set(e.pointerId,e)
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
  pointers.delete(e.pointerId)
  clearTimeout(pressTimer);pressStart=null
  if(e.pointerType==='touch')inspect(false)
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode===1?.033:.0012),-.41,.41)))}
canvas.ondblclick=()=>select(0)
const names=['晴昼','暮色','月夜','初灯']
const icons=['<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',el('daylight').querySelector('svg').innerHTML,'<path d="M20 15a9 9 0 0 1-11-11A9 9 0 1 0 20 15ZM18 3v6m-3-3h6"/>']
icons.push('<path d="M3 19h18M5 16h14m-3 0a4 4 0 0 0-8 0m9-12v6m-3-3h6M6 6v4M4 8h4"/>')
function chooseSky(k){
  selected=k
  if(k===3)skyTarget.set(.381,.064,.555)
  else skyTarget.set(0,0,0).setComponent(selected,1)
  const b=el('daylight')
  b.querySelector('svg').innerHTML=icons[selected]
  caption(b.querySelector('.label'),names[selected])
  b.title='切换至'+names[(selected+1)%names.length]+'（T）'
  b.setAttribute('aria-label',names[selected]+'，'+b.title)
}
chooseSky(0)
el('daylight').onclick=()=>chooseSky((selected+1)%names.length)
const incoming=new URLSearchParams(location.search).get('view')
const start=heritage.findIndex(v=>v.slug===incoming)
if(start>=0||incoming==='aerial'){
  if(incoming==='aerial')select(2,1)
  else select(1,spots.length-heritage.length+start)
  pose=presets()[current];dest={...pose};move=null
  phase.copy(skyTarget)
  uni.blueHour.value=Number(selected===3)
  details.hidden=locations.hidden=true
}
let toastTime
function notify(t){
  clearTimeout(toastTime)
  el('toast').textContent=t;el('toast').className='show'
  toastTime=setTimeout(()=>el('toast').className='',2050)
}
const full=el('fullscreen')
music(el('music'),notify)
full.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{notify('当前浏览器不支持全屏，可使用 F11')}
}
document.onfullscreenchange=()=>{
  const active=!!document.fullscreenElement
  full.title=active?'退出全屏（F）':'全屏（F）'
  full.setAttribute('aria-label',full.title)
  full.querySelector('path').setAttribute('d',active?'M9 4v5H4M15 4v5h5M4 15h5v5M20 15h-5v5':'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5')
}
let elapsed=0
el('still').onclick=()=>{
  const w=canvas.width,h=canvas.height
  const up=max(1,min(min(3840,maxSide)/max(w,h),Math.sqrt((touch?5700000:9437184)/(w*h))))
  const a=document.createElement('a')
  try{
    if(up>1.001){
      renderer.setDrawingBufferSize(Math.round(w*up),Math.round(h*up),1)
      world.resize(canvas.width,canvas.height)
    }
    world.draw(elapsed)
    a.href=canvas.toDataURL('image/png')
    a.download='甲秀楼·'+names[selected]+'-'+Date.now()+'.png'
    document.body.append(a);a.click();a.remove()
    notify('照片已保存 · '+canvas.width+' × '+canvas.height)
  }catch{notify('保存失败，请重试')}
  finally{if(up>1.001)reshape()}
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const k=e.key.toLowerCase()
  if(k==='1'||k==='4')select(+k-1)
  if(k==='2')select(1,details.hidden?0:(bridgeSpot+1)%spots.length)
  if(k==='3')select(2,locations.hidden?1:(refSpot+1)%photoPoses.length)
  if(k==='6')select(1,4)
  if(k==='7')select(1,5)
  if(k==='9')select(2,7)
  if(k==='escape'){showQuality(false);inspect(false);details.hidden=true;locations.hidden=true}
  if(k==='z'&&!e.repeat)inspect(true)
  if(k==='arrowright'||k==='arrowleft')orbit(k==='arrowright'?22:-22,0)
  if(k==='arrowup'||k==='arrowdown')orbit(0,k==='arrowup'?20:-20)
  if(k==='+'||k==='=')zoom(.9)
  if(k==='-')zoom(1.1)
  if(k==='t')el('daylight').click()
  if(k==='q'&&!e.repeat)chooseQuality(quality===0?2:0)
  if(k==='m')el('music').click()
  if(k==='f')full.click()
  if(k==='p')el('still').click()
  if(k==='h'){
    el('ui').hidden=!el('ui').hidden;el('shade').hidden=el('ui').hidden
  }
})
function cameraFloor(cx,cz,range){
  const ease=v=>clamp(v)**2*(3-2*clamp(v))
  const normal=riverDistance(cx,cz)
  const bank=19.274*ease((normal+2.9)/12.766)+22.116*ease((normal-9.866)/17.242)+65.488*ease((normal-52)/44.511)
  const onBridge=ease((4.81-abs(cz-axis(cx)))/1.56)*ease((29-cx)/3.47)*ease((cx+74)/6.29)
  const nearTing=ease((6.242-Math.hypot(cx-tingX,cz-axis(tingX)))/1.878)
  const nearTower=26.656*ease((11.774-Math.hypot(cx,cz))/3.871)
  const platform=12.384*ease((9.242-abs(cx))/2.151)*ease((12.733-abs(cz+10.951))/3.149)
  const plaza=ease((cx+90.4)/6.3)*ease((-cx-57.831)/5.4)*ease((15.22-abs(cz))/6.44)
  const crowns=range>26?canopyHeight(cx,cz)*ease((range-26)/24):0
  return max(1.923,mix(bank,5.421,plaza),1.838+(4.112+bridgeRise(cx))*onBridge,13.41*nearTing,nearTower,platform,crowns)
}
function updateCamera(dt){
  if(move){
    move.age+=dt
    const a=min(move.age/move.sec,1),v=a*a*(3-2*a)
    for(const k in pose)pose[k]=mix(move.from[k],move.to[k],v)
    pose.alt+=.165*sin(v*PI)*clamp((1.57-pose.alt)/.36)
    if(a>=1){dest={...pose};move=null}
    dirty=true
  }else if(tour){
    turn+=dt;pose.az+=dt*.083;pose.alt=.33+.219*sin(turn*.174)+.16*(1-cos(turn*.107))
    dirty=true
  }else{
    for(const k in pose){
      if(absDiff(pose[k],dest[k])>1e-5){
        pose[k]=mix(pose[k],dest[k],1-Math.exp(-dt*13));dirty=true
      }
    }
  }
  const {az,alt,r,x,y,z,fov}=pose
  const dist=r*cos(alt),cx=x+sin(az)*dist,cz=z+cos(az)*dist
  const natural=y+sin(alt)*r
  const floor=cameraFloor(cx,cz,r)
  const safety=move?Math.min(1,Math.sin(PI*move.age/move.sec)*4):1
  const height=isHome&&!move?natural:mix(natural,max(natural,floor),clamp(safety))
  camera.position.set(cx,max(1.05,height),cz)
  aim.set(x,y,z);camera.lookAt(aim)
  camera.fov=fov
  if(inspecting)focusLens()
  else camera.updateProjectionMatrix()
}
const absDiff=(a,b)=>Math.abs(a-b)
// Reduce cost only during sustained, slow camera movement. Restore still
// detail after the gesture settles. Manual selections stay fixed.
let prev=0,frame=0,slow=0,rest=0
function adapt(now){
  if(!automatic||document.hidden){slow=rest=0;return}
  if(dirty&&!inspecting){
    rest=0
    slow=now-prev>39?slow+1:Math.max(0,slow-2)
    if(slow>=23&&quality>0){slow=0;reshape(quality-1)}
  }else{
    slow=0
    if(!rest)rest=now
    if(quality<normal&&now-rest>650)reshape(normal)
  }
}
function step(now){
  const dt=prev?min(.058,(now-prev)*.001):0
  elapsed+=dt
  boat(elapsed);birds(elapsed);drive(elapsed)
  const blue=Number(selected===3)
  if(phase.distanceTo(skyTarget)>.001||absDiff(uni.blueHour.value,blue)>.001){
    const weight=1-Math.exp(-dt*4.3)
    phase.lerp(skyTarget,weight)
    uni.blueHour.value=mix(uni.blueHour.value,blue,weight)
    dirty=true
  }else{phase.copy(skyTarget);uni.blueHour.value=blue}
  updateCamera(dt)
  adapt(now);prev=now
  renderer.info.reset()
  world.draw(elapsed,dirty||frame%3===0,dirty,true)
  if(frame===0){
    el('loader').hidden=true
    document.body.classList.add('ready')
    requestAnimationFrame(()=>{
      world.refine(uni.quality.value)
      finishShadows?.()
      finishShadows=null
    })
  }
  dirty=false;frame++
  requestAnimationFrame(step)
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('显卡连接暂时中断，正在等待恢复…')})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
requestAnimationFrame(step)
}
}
