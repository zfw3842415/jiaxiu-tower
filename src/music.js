import {caption} from './menu.js'
import {rng,PI,TAU,clamp} from './geometry.js'

// 《南明晚渡》. Degrees are indexed into the pentatonic scale D E F# A B.
// Each bar is a list of [beat, degree, duration in beats, optional upward bend].
const phrases=[
  [[0,3,1.4],[1.5,4,.48],[2,5,1.83]],
  [[0,4,.96],[1,3,.71],[1.75,2,.26],[2,1,1.55],[3.53,2,.38]],
  [[0,3,1.44],[1.5,1,.49],[2,0,1.58]],
  [[0,-1,1.43],[1.5,0,.46],[2,1,.62],[3,3,.98,1]],
  [[0,2,1.38],[1.5,1,.5],[2,0,1.85]],
  [[0,-2,.87],[1,-1,.48],[1.5,0,1.4],[3,1,.53],[3.5,2,.46]],
  [[0,1,1.39],[1.5,0,.46],[2,-1,.97],[3,-2,.88]],
  [[0,0,3.23]],
  [[0,3,.75],[.75,4,.24],[1,5,.96],[2,6,.96,1],[3,5,.92]],
  [[0,4,1.5],[1.5,3,.44],[2,2,.9],[3,3,.79]],
  [[0,5,1.58],[1.75,4,.21],[2,3,1.6]],
  [[0,1,1.31],[1.5,2,.39],[2,3,.9],[3,4,.45],[3.5,5,.45]],
  [[0,4,.93],[1,3,.44],[1.5,2,.47],[2,1,1.6]],
  [[0,0,1.38],[1.5,1,.45],[2,3,1.44],[3.5,2,.48]],
  [[0,1,1.03],[1,0,.81],[2,-2,1.86]],
  [[0,0,2.82],[3,1,.44],[3.5,3,.41]],
  [[0,4,.92],[1,5,.49],[1.5,6,.48],[2,7,1.7]],
  [[0,6,1.09],[1.25,5,.48],[1.75,4,.24],[2,3,1.81]],
  [[0,4,1.46],[1.5,5,.46],[2,6,.99],[3,5,.44],[3.5,4,.45]],
  [[0,3,.83],[1,1,.9],[2,2,1.6,1]],
  [[0,3,1.44],[1.5,4,.48],[2,5,.9],[3,6,.92,1]],
  [[0,5,.95],[1,4,.39],[1.5,3,.44],[2,1,1.41],[3.5,0,.41]],
  [[0,-1,.9],[1,1,.84],[2,3,.93],[3,4,.82]],
  [[0,3,2.62],[3,2,.45],[3.5,1,.45]],
  [[0,0,1.4],[1.5,1,.44],[2,3,1.65]],
  [[0,5,.92],[1,4,.9],[2,3,1.68]],
  [[0,2,.94],[1,1,.5],[1.5,0,.5],[2,1,1.55,1]],
  [[0,-1,.69],[.75,0,.23],[1,1,.74],[2,3,1.68]],
  [[0,2,1.43],[1.5,1,.45],[2,0,1.84]],
  [[0,-2,.89],[1,-1,.9],[2,0,.88],[3,3,.86]],
  [[0,1,1.52],[1.5,0,.44],[2,-1,.88],[3,-2,.94]],
  [[0,0,3.64]]
]
const bass=[-5,-6,-7,-9,-10,-7,-6,-10,-5,-6,-7,-9,-6,-7,-9,-10,-6,-7,-6,-8,-5,-6,-9,-7,-10,-7,-9,-6,-10,-7,-9,-10]
const freq=d=>293.66477*2**(Math.floor(d/5)+[0,2,4,7,9][(d%5+5)%5]/12)
const rate=32000,beat=60/76
export const duration=beat*phrases.length*4

// Model a plucked string as two slightly detuned, dispersive sets of decaying modes.
function stringSample(ctx,hz,rand){
  const buf=ctx.createBuffer(1,rate*5,rate),data=buf.getChannelData(0)
  const decay=1.42*Math.pow(240/hz,.31)
  for(let n=1;n<=17&&hz*n<13500;n++){
    const p=TAU*hz*n*Math.sqrt(1+.000075*n*n)/rate
    const A=.844*Math.sin(.215*Math.PI*n)/Math.pow(n,1.16)
    const dk=Math.exp(-Math.pow(n,.82)/(decay*rate)),phi=rand(-.29,.29)
    for(const f of [p,p*.99847]){
      // Damped sinusoidal recurrence, avoiding trigonometry per sample.
      const co=2*Math.cos(f)*dk,ks=dk*dk
      let a=Math.sin(phi)*A*.5,b=Math.sin(phi-f)*A*.5/dk
      const stop=Math.min(data.length,Math.ceil(-9/Math.log(dk)))
      for(let i=0;i<stop;i++){
        data[i]+=a
        const next=a*co-b*ks;b=a;a=next
      }
    }
  }
  let prev=0
  for(let i=0;i<data.length;i++){
    prev=.54*prev+rand(-.071,.071)
    data[i]=(data[i]+prev*Math.exp(-i*.00121))*Math.min(i/66,1)*Math.min(1,(data.length-i)/2000)
  }
  return buf
}
function gain(ctx,bus,v){
  const g=ctx.createGain();g.gain.value=v;g.connect(bus);return g
}

export async function score(){
  const count=Math.round(duration*rate)
  const ctx=new OfflineAudioContext(2,count+rate*8,rate),r=rng(427)
  const dry=gain(ctx,ctx.destination,.78)
  const stage=ctx.createGain();stage.connect(dry)
  const hall=ctx.createConvolver()
  const impulse=ctx.createBuffer(2,rate*2.67,rate)
  for(let i=0;i<2;i++){
    const ch=impulse.getChannelData(i)
    let low=0
    for(let j=850;j<ch.length;j++){
      low=low*.72+r(-.57,.57)
      ch[j]=low*Math.exp(-j/(rate*.428))
    }
  }
  hall.buffer=impulse
  hall.connect(gain(ctx,dry,.32));stage.connect(hall)
  const delay=ctx.createDelay(1)
  delay.delayTime.value=beat*.754
  const echo=ctx.createBiquadFilter()
  echo.type='lowpass';echo.frequency.value=3270
  delay.connect(echo);echo.connect(gain(ctx,dry,.14));echo.connect(gain(ctx,delay,.189));stage.connect(delay)
  const bank=new Map()
  const routes=[-.29,.23,-.06,.51].map(pan=>{
    const p=ctx.createStereoPanner();p.pan.value=pan;p.connect(stage);return p
  })
  function pluck(at,degree,velocity,hold=2,bend=false,route=0){
    if(!bank.has(degree))bank.set(degree,stringSample(ctx,freq(degree),r))
    const src=ctx.createBufferSource(),level=gain(ctx,routes[route],velocity)
    src.buffer=bank.get(degree);src.connect(level)
    const hz=src.detune
    hz.setValueAtTime(r(7,13),at);hz.exponentialRampToValueAtTime(1,at+.067)
    if(bend){
      hz.linearRampToValueAtTime(9,at+.14)
      hz.linearRampToValueAtTime(93,at+.31)
      hz.linearRampToValueAtTime(24,at+.52)
      hz.linearRampToValueAtTime(-4,at+.78)
    }else if(hold>1){
      for(let i=0;i<14;i++)hz.linearRampToValueAtTime((i%2?1:-1)*r(3,8),at+.325+i*.094)
    }
    level.gain.setValueAtTime(velocity,at+hold)
    level.gain.exponentialRampToValueAtTime(.0001,at+hold+1.5)
    src.start(at);src.stop(at+hold+1.58)
  }
  const air=ctx.createBuffer(1,rate*4,rate),airData=air.getChannelData(0)
  for(let i=0;i<airData.length;i++)airData[i]=r(-1,1)
  const pipe=ctx.createPeriodicWave(new Float32Array(7),new Float32Array([0,1,.225,.124,.054,.019,.022]))
  function xiao(at,duration,degree,v,bend){
    const hz=freq(degree),voice=ctx.createOscillator(),amp=gain(ctx,routes[1],0)
    const breath=ctx.createBufferSource(),band=ctx.createBiquadFilter()
    band.type='bandpass';band.frequency.value=hz*3.08;band.Q.value=1.2
    breath.buffer=air;breath.connect(band);band.connect(gain(ctx,amp,.124))
    voice.setPeriodicWave(pipe);voice.frequency.value=hz
    voice.detune.setValueAtTime(bend?-137:-39,at)
    voice.detune.linearRampToValueAtTime(3,at+(bend?.135:.062))
    for(let j=1;j*.086<duration;j++){
      voice.detune.linearRampToValueAtTime((j%2?1:-1)*r(9,18)*clamp(j*.18),at+.075+j*.086)
    }
    voice.detune.linearRampToValueAtTime(-28,at+duration+.10)
    amp.gain.setValueAtTime(0,at)
    amp.gain.linearRampToValueAtTime(v,at+Math.min(.112,duration*.33))
    amp.gain.linearRampToValueAtTime(v*.82,at+duration*.73)
    amp.gain.linearRampToValueAtTime(0,at+duration+.095)
    voice.connect(amp);voice.start(at);breath.start(at,r(0,.52))
    voice.stop(at+duration+.121);breath.stop(at+duration+.121)
  }
  for(let i=0;i<phrases.length;i++){
    const t=i*4*beat+.061,root=bass[i]
    const flute=i>=4&&i<8||i>=12&&i<24||i===28||i===29
    pluck(t,root,.27,3.07,false,2)
    if(i%4!==3||i===15){
      pluck(t+.54*beat,root+3,.126,2.3,false,2)
      pluck(t+beat*1.04,root+5,.107,1.7,false,2)
      pluck(t+beat*2.53,root+3,.118,2.03,false,2)
      if(i>=8&&i<24){
        pluck(t+beat*2,root+1,.127,1.6,false,3)
        pluck(t+beat*3.43,root+5,.098,1.37,false,2)
      }
    }
    for(const [k,d,len,bend] of phrases[i]){
      const at=t+k*beat+r(-.012,.013)
      if(flute)xiao(at+.022,len*beat*.95,d,.136*r(.83,1.04),bend)
      if(!flute||Number.isInteger(k)||len>1){
        pluck(at,d,(flute?.139:.279)*r(.86,1.03),len*beat+.309,bend)
      }
      if(k===0&&i%4===0)pluck(at+.035,d+5,.095,1.98,false,3)
    }
    if([3,7,11,15,19,23,27].includes(i)){
      const run=i===7||i===15?[-2,-1,0,1,2,3,4]:[5,4,3,2,1]
      run.forEach((d,j)=>pluck(t+beat*3.24+.495*j/run.length,d,.064+j*.006,.71,false,3))
    }
  }
  const tail=await ctx.startRendering()
  // Fold ringing strings and the reverberation tail across the loop boundary.
  const out=ctx.createBuffer(2,count,rate)
  for(let c=0;c<2;c++){
    const sig=tail.getChannelData(c),dest=out.getChannelData(c)
    for(let i=0;i<count;i++)dest[i]=Math.tanh((sig[i]+(sig[i+count]||0))*1.47)
  }
  return out
}
export function music(button,notify){
  let context,rendered,player,volume,wanted=false,timer,version=0
  const label=button.querySelector('.label')
  function paint(){
    button.setAttribute('aria-pressed',String(wanted))
    button.title=wanted?'暂停《南明晚渡》（M）':'播放《南明晚渡》（M）'
    button.setAttribute('aria-label',button.title)
    caption(label,wanted?'南明晚渡':'古风音乐')
  }
  button.onclick=async()=>{
    clearTimeout(timer)
    const token=++version
    wanted=!wanted;paint()
    try{
      if(!context){
        context=new AudioContext()
        volume=gain(context,context.destination,0)
      }
      const ramp=(v,t)=>{
        volume.gain.cancelScheduledValues(context.currentTime)
        volume.gain.setValueAtTime(volume.gain.value,context.currentTime)
        volume.gain.linearRampToValueAtTime(v,context.currentTime+t)
      }
      if(!wanted){
        ramp(0,.19)
        timer=setTimeout(()=>{if(!wanted)context.suspend()},236)
        return
      }
      const resume=context.resume()
      if(!player){
        caption(label,'调弦中…')
        rendered??=score()
        const buffer=await rendered
        if(version!==token)return
        player=context.createBufferSource()
        player.buffer=buffer;player.loop=true;player.connect(volume)
        player.start();paint()
      }
      await resume
      if(version===token)ramp(.69,.29)
    }catch(e){
      wanted=false;paint();rendered=null
      notify('音乐未能播放，请检查浏览器的声音设置')
      console.error(e)
    }
  }
  paint()
}
