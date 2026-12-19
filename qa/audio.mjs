import {chromium} from 'playwright-core'
import {pathToFileURL} from 'url'
import {resolve} from 'path'
import {writeFile} from 'fs/promises'
import {strict as assert} from 'assert'
let b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:860,height:540}})
p.on('console',msg=>console.log(msg.type(),msg.text().slice(0,500)))
p.on('pageerror',e=>console.error(e))
await p.addInitScript(()=>{
 const proto=AudioBufferSourceNode.prototype,start=proto.start
 proto.start=function(...args){
    if(this.loop){window.player=this;window.began=performance.now()}
    return start.apply(this,args)
 }
})
await p.goto(pathToFileURL(resolve('index.html')).href)
await p.locator('#music').click()
await p.waitForFunction(()=>window.player&&player.context.state==='running')
await p.waitForTimeout(650)
const metrics=await p.evaluate(()=>{
  let {sampleRate,numberOfChannels,duration,length}=player.buffer
  let streams=[]
  for(let c=0;c<2;c++){
    const a=player.buffer.getChannelData(c)
    let peak=0,energy=0,minPower=1
    for(let i=0;i<a.length;i+=sampleRate){
      let s=0
      for(let j=i;j<Math.min(i+sampleRate,a.length);j++){
        const x=a[j];s+=x*x;peak=Math.max(peak,Math.abs(x))
      }
      energy+=s;minPower=Math.min(minPower,Math.sqrt(s/sampleRate))
    }
    streams.push({peak,rms:Math.sqrt(energy/length),minPower,jump:Math.abs(a[0]-a.at(-1))})
  }
  return {streams,sampleRate,numberOfChannels,duration,length,began}
})
console.log(metrics)
assert(metrics.streams.every(s=>s.rms>.012&&s.peak<.995&&s.jump<.01))
await p.keyboard.press('m');await p.waitForTimeout(580)
assert(await p.evaluate(()=>player.context.state==='suspended'))
await p.keyboard.press('m');await p.waitForTimeout(550)
assert(await p.evaluate(()=>player.context.state==='running'))
let header=Buffer.alloc(44),size=metrics.length*4
header.write('RIFF');header.writeUInt32LE(size+36,4);header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);header.writeUInt16LE(1,20)
header.writeUInt16LE(2,22);header.writeUInt32LE(metrics.sampleRate,24);header.writeUInt32LE(metrics.sampleRate*4,28);header.writeUInt16LE(4,32)
header.writeUInt16LE(16,34);header.write('data',36);header.writeUInt32LE(size,40)
let blocks=[header]
for(let i=0;i<metrics.length;i+=256000){
  let str=await p.evaluate(i=>{
    const a=player.buffer.getChannelData(0),b=player.buffer.getChannelData(1),data=new Int16Array(Math.min(256000,a.length-i)*2)
    for(let j=0;j<data.length/2;j++){
      data[2*j]=a[i+j]*32767;data[2*j+1]=b[i+j]*32767
    }
    const bytes=new Uint8Array(data.buffer)
    let temp=''
    for(let j=0;j<bytes.length;j+=20000)temp+=String.fromCharCode(...bytes.subarray(j,j+20000))
    return btoa(temp)
  },i)
  blocks.push(Buffer.from(str,'base64'))
}
await writeFile('qa/music.wav',Buffer.concat(blocks))
console.log('Pause and resume OK')
}finally{await b.close()}
