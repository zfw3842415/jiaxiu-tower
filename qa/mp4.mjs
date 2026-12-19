import {writeFile} from 'node:fs/promises'
const cat=(...b)=>Buffer.concat(b),str=s=>Buffer.from(s,'ascii'),blank=Buffer.alloc
function u32(...x){const b=blank(4*x.length);x.forEach((v,i)=>b.writeUInt32BE(v,i*4));return b}
function u16(...x){const b=blank(2*x.length);x.forEach((v,i)=>b.writeUInt16BE(v,i*2));return b}
const u8=(...v)=>Buffer.from(v)
function box(tag,...parts){
  const body=cat(...parts)
  return cat(u32(body.length+8),str(tag),body)
}
const atom=(name,flags,...rest)=>box(name,u32(flags),...rest)
const matrix=u32(0x10000,0,0,0,0x10000,0,0,0,0x40000000)
function desc(tag,...b){
  const q=cat(...b)
  if(q.length>127)throw Error('descriptor')
  return cat(u8(tag,q.length),q)
}
function track(t,base){
  const {id,kind,conf,samples,delta,scale,width:w,height:h}=t
  const vid=kind==='v',d=samples.length*delta,len=Math.round(d*1000/scale)
  const tkhd=atom('tkhd',7,u32(0,0,id,0,len,0,0),u16(0,0,vid?0:256,0),matrix,u32(w*65536,h*65536))
  const mdhd=atom('mdhd',0,u32(0,0,scale,d),u16(0x55c4,0))
  const hdlr=atom('hdlr',0,u32(0),str(vid?'vide':'soun'),blank(12),str((vid?'AVC Video':'AAC Sound')+'\0'))
  const minHeader=vid?atom('vmhd',1,blank(8)):atom('smhd',0,blank(4))
  const dinf=box('dinf',atom('dref',0,u32(1),atom('url ',1)))
  let entry
  if(vid){
    entry=box('avc1',blank(6),u16(1),blank(16),u16(w,h),u32(0x480000,0x480000,0),u16(1),blank(32),u16(24,65535),box('avcC',conf))
  }else{
    const cfg=desc(4,u8(0x40,0x15,0,8,0),u32(192000,160000),desc(5,conf))
    entry=box('mp4a',blank(6),u16(1),blank(8),u16(2,16,0,0,scale,0),atom('esds',0,desc(3,u16(2),u8(0),cfg,desc(6,u8(2)))))
  }
  const stsd=atom('stsd',0,u32(1),entry)
  const stts=atom('stts',0,u32(1,samples.length,delta))
  const keys=samples.map((s,j)=>s.key?j+1:0).filter(Boolean)
  const stss=vid?atom('stss',0,u32(keys.length,...keys)):blank(0)
  const stsc=atom('stsc',0,u32(1,1,1,1))
  const stsz=atom('stsz',0,u32(0,samples.length,...samples.map(s=>s.bytes.length)))
  const stco=atom('stco',0,u32(samples.length,...samples.map(s=>s.offset+base)))
  return box('trak',tkhd,box('mdia',mdhd,hdlr,box('minf',minHeader,dinf,box('stbl',stsd,stts,stss,stsc,stsz,stco))))
}
export async function writeMp4(tracks,path){
  const start=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41'))
  let dur=0,offset=0
  for(const t of tracks){
    dur=Math.max(dur,Math.round(1000*t.samples.length*t.delta/t.scale))
    if(!t.conf)throw Error('Missing codec config')
    console.log(t.kind,t.samples.length,t.conf.subarray(0,26),t.samples.slice(0,3).map(s=>s.timestamp))
    for(let j=1;j<t.samples.length;j++){
      if(t.samples[j].timestamp<t.samples[j-1].timestamp)throw Error('Reordered stream')
    }
  }
  const bytes=tracks.flatMap(t=>t.samples).sort((a,b)=>a.timestamp-b.timestamp).map(s=>{
    s.offset=offset;offset+=s.bytes.length;return s.bytes
  })
  const mvhd=atom('mvhd',0,u32(0,0,1000,dur,0x10000),u16(256),blank(10),matrix,blank(24),u32(tracks.length+1))
  const moov=pos=>box('moov',mvhd,...tracks.map(t=>track(t,pos)))
  const meta=moov(start.length+moov(0).length+8)
  await writeFile(path,cat(start,meta,box('mdat',...bytes)))
}
