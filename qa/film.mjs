import {shotLength as wideLength,detailLength,shotCount} from './sequence.mjs'
import {studio} from './studio.mjs'
import {writeMp4} from './mp4.mjs'
const test=process.argv.includes('--test'),hd=process.argv.includes('--hd'),width=hd?1920:3840,height=hd?1080:2160
const details=process.argv.includes('--details'),shotLength=details?detailLength:wideLength
const fps=30,secs=test?2.5:shotCount*shotLength,frameCount=Math.round(fps*secs)
const target=test?'qa/clip.mp4':details?'甲秀楼·古建近景.mp4':'甲秀楼·南明晚渡.mp4'
const tracks={
  v:{id:1,kind:'v',scale:90000,delta:90000/fps,width,height,samples:[]},
  a:{id:2,kind:'a',scale:48000,delta:1024,width:0,height:0,samples:[]}
}
const {browser,page}=await studio(1920,1080)
try{
  await page.exposeFunction('sendMedia',async (kind,samples,conf)=>{
    const t=tracks[kind]
    if(conf)t.conf=Buffer.from(conf,'base64')
    for(const s of samples){
      t.samples.push({timestamp:s[0],key:s[1],bytes:Buffer.from(s[2],'base64')})
    }
    if(kind==='v'&&t.samples.length%120===0)console.log('Frame',t.samples.length)
  })
  await page.evaluate(async({width,height,frameCount,fps,shotLength,details})=>{
    const toString=b=>{
      let s=''
      for(let j=0;j<b.length;j+=16384)s+=String.fromCharCode(...b.subarray(j,j+16384))
      return btoa(s)
    }
    let parts=[],cfg=null,err=null
    const encoderConfig={
      output:(chunk,meta)=>{
        const b=new Uint8Array(chunk.byteLength)
        chunk.copyTo(b)
        if(meta?.decoderConfig?.description)cfg=toString(new Uint8Array(meta.decoderConfig.description))
        parts.push([chunk.timestamp,chunk.type==='key',toString(b)])
      },
      error:e=>{err=e;console.error(e.toString())}
    }
    const send=async k=>{
      if(err)throw err
      await window.sendMedia(k,parts,cfg);parts=[];cfg=null
    }
    const total=frameCount/fps
    const track=await window.getAudio()
    const sampleRate=48000,off=new OfflineAudioContext(2,Math.round(total*sampleRate),sampleRate)
    const song=off.createBufferSource(),gain=off.createGain()
    song.buffer=track;song.connect(gain);gain.connect(off.destination)
    gain.gain.setValueAtTime(.96,0);gain.gain.setValueAtTime(.96,total-1.35)
    gain.gain.linearRampToValueAtTime(0,total-.05)
    song.start()
    const buf=await off.startRendering()
    const enc=new AudioEncoder(encoderConfig)
    enc.configure({codec:'mp4a.40.2',sampleRate,numberOfChannels:2,bitrate:160000})
    const size=1024
    for(let j=0;j<buf.length;j+=size){
      const data=new Float32Array(size*2)
      for(let ch=0;ch<2;ch++)data.set(buf.getChannelData(ch).subarray(j,j+size),ch*size)
      const a=new AudioData({format:'f32-planar',sampleRate,numberOfFrames:size,numberOfChannels:2,timestamp:Math.round(j*1e6/sampleRate),data})
      enc.encode(a);a.close()
      if(enc.encodeQueueSize>60)await new Promise(r=>setTimeout(r,3))
    }
    await enc.flush();enc.close();await send('a')
    const src=document.querySelector('canvas'),dest=document.createElement('canvas')
    dest.width=width;dest.height=height
    const ctx=dest.getContext('2d',{alpha:false})
    if(src.width!==3840||src.height!==2160)throw Error('Capture should be 3840 × 2160')
    ctx.imageSmoothingQuality='high'
    const edge=ctx.createRadialGradient(width*.5,height*.461,height*.28,width*.5,height*.46,width*.621)
    edge.addColorStop(0,'rgba(2,9,26,0)');edge.addColorStop(1,'rgba(2,9,26,.28)')
    const ve=new VideoEncoder(encoderConfig)
    const config={codec:width===3840?'avc1.640033':'avc1.640028',width,height,framerate:fps,
      bitrate:width===3840?44800000:16500000,latencyMode:'realtime',avc:{format:'avc'}}
    if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('No encoder for '+config.codec)
    ve.configure(config)
    let last=-1
    const titleEnd=details?shotLength-.11:5.7
    for(let i=0;i<frameCount;i++){
      const t=i/fps,j=Math.floor(t/shotLength)
      if(details)window.detailShot(t)
      else window.shot(t,'movie')
      ctx.drawImage(src,0,0,width,height)
      ctx.fillStyle=edge;ctx.fillRect(0,0,width,height)
      if(t>.18&&t<titleEnd){
        ctx.save()
        ctx.globalAlpha=Math.min(Math.min(1,(t-.18)/.92),Math.max(0,(titleEnd-t)/.79))
        ctx.translate(width*.0611,height*.774)
        ctx.scale(height/1080,height/1080)
        ctx.shadowColor='rgba(7,18,29,.96)';ctx.shadowBlur=14;ctx.shadowOffsetY=2
        ctx.fillStyle='#fff2d4';ctx.font='86px STXingkai,KaiTi,serif'
        ctx.fillText('甲秀楼',-3,0)
        ctx.fillStyle='#ffdfa1';ctx.font='24px KaiTi,serif'
        ctx.fillText(details?'贵 阳   ·   古 建 近 景':'贵 阳   ·   南 明 晚 渡',10,47)
        ctx.restore()
      }
      if(total-t<(details?shotLength:5.9)){
        ctx.save()
        ctx.textAlign='right';ctx.shadowColor='#0b1426';ctx.shadowBlur=5
        ctx.fillStyle='rgba(246,244,234,.937)'
        ctx.font=Math.round(height/58)+'px Arial,"Microsoft Yahei",sans-serif'
        ctx.fillText('© OpenStreetMap 贡献者  ·  openstreetmap.org/copyright',width*.973,height*.949)
        ctx.restore()
      }
      if(total-t<.9){
        ctx.fillStyle='rgba(5,11,23,'+(1-(total-t)/.9)+')';ctx.fillRect(0,0,width,height)
      }
      const frame=new VideoFrame(dest,{timestamp:Math.round(t*1e6),duration:Math.round(1e6/fps)})
      ve.encode(frame,{keyFrame:j!==last||i%60===0});frame.close()
      last=j
      if(err)throw err
      if(i%30===29){
        await ve.flush()
        await send('v')
      }
    }
    await ve.flush();ve.close();await send('v')
  },{width,height,frameCount,fps,shotLength,details})
  if(tracks.v.samples.length!==frameCount)throw Error('Missing frames')
  await writeMp4(Object.values(tracks),target)
  console.log('Saved',target)
}finally{await browser.close()}
