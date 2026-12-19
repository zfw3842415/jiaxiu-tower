import {chromium} from 'playwright-core'
import {stat,writeFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
const path=process.argv[2]||'甲秀楼·南明晚渡.mp4'
const bytes=await stat(path)
const b=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required']})
try{
  const page=await b.newPage()
  page.on('console',m=>console.log(m.text()))
  await page.setContent('<input type="file"><video preload="auto" muted></video>')
  await page.locator('input').setInputFiles(path)
  await page.evaluate(()=>{
    window.blob=document.querySelector('input').files[0]
    document.querySelector('video').src=URL.createObjectURL(window.blob)
  })
  await page.waitForFunction(()=>document.querySelector('video').readyState>=2||document.querySelector('video').error)
  const {metrics,strip}=await page.evaluate(async()=>{
    const video=document.querySelector('video')
    if(video.error)throw new Error(video.error.message)
    const metrics={duration:video.duration,width:video.videoWidth,height:video.videoHeight}
    video.pause()
    const track=await new AudioContext({sampleRate:48000}).decodeAudioData(await window.blob.arrayBuffer())
    metrics.audioLength=track.duration
    metrics.channels=track.numberOfChannels
    const d=track.getChannelData(0)
    metrics.audioRMS=Math.sqrt(d.reduce((s,k)=>s+k*k,0)/d.length)
    const right=track.getChannelData(1)
    metrics.rightRMS=Math.sqrt(right.reduce((s,k)=>s+k*k,0)/right.length)
    const c=document.createElement('canvas'),ctx=c.getContext('2d')
    c.width=1536;c.height=432
    for(let i=0;i<8;i++){
      const ok=new Promise(res=>video.onseeked=res)
      video.currentTime=video.duration*(i+.41)/8
      await ok
      await new Promise(r=>setTimeout(r,111))
      console.log('time',video.currentTime,video.seekable.end(0),video.webkitDecodedFrameCount,video.webkitAudioDecodedByteCount,video.readyState)
      ctx.drawImage(video,(i%4)*384,216*Math.floor(i/4),384,216)
    }
    video.muted=true
    video.currentTime=0
    await video.play();await new Promise(r=>setTimeout(r,380))
    metrics.playing=!video.paused&&video.currentTime>.065
    video.pause()
    return {metrics,strip:c.toDataURL().split(',')[1]}
  })
  console.log(path,bytes.size,metrics)
  assert(metrics.playing&&metrics.audioRMS>.02&&metrics.rightRMS>.02&&metrics.channels===2&&Math.abs(metrics.audioLength-metrics.duration)<.12)
  await writeFile('qa/decoded.png',Buffer.from(strip,'base64'))
  if(process.argv.includes('--full')){
    const report=await page.evaluate(async()=>{
      const v=document.querySelector('video')
      const surface=document.createElement('canvas')
      surface.width=80;surface.height=45
      const g=surface.getContext('2d',{willReadFrequently:true})
      const stats=v.getVideoPlaybackQuality()
      v.currentTime=0
      await new Promise(resolve=>v.onseeked=resolve)
      let elapsed=0,blank=0,frames=0,maxGap=0
      const check=(now,meta)=>{
        maxGap=Math.max(maxGap,meta.mediaTime-elapsed)
        elapsed=meta.mediaTime
        if(++frames%12===0&&elapsed<v.duration-.97){
          g.drawImage(v,0,0,80,45)
          const px=g.getImageData(0,0,80,45).data
          let lo=255,hi=0
          for(let i=1;i<px.length;i+=4){
            lo=Math.min(lo,px[i]);hi=Math.max(hi,px[i])
          }
          if(hi-lo<22)blank++
        }
        if(!v.ended)v.requestVideoFrameCallback(check)
      }
      v.requestVideoFrameCallback(check)
      const done=new Promise((resolve,reject)=>{
        v.onended=resolve
        v.onerror=()=>reject(new Error(v.error.message))
        setTimeout(()=>reject(new Error('Playback exceeded expected duration')),v.duration*1500)
      })
      await v.play();await done
      const end=v.getVideoPlaybackQuality()
      return {end:v.currentTime,frames,blank,maxGap,total:end.totalVideoFrames-stats.totalVideoFrames,dropped:end.droppedVideoFrames-stats.droppedVideoFrames}
    })
    console.log('Playback',report)
    assert(report.frames>metrics.duration*20&&report.blank===0&&report.end>metrics.duration-.05)
  }
}finally{await b.close()}
