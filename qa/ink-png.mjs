import {crc32,deflateSync} from 'node:zlib'
import {writeFile} from 'node:fs/promises'

// All ink on each card has one colour. A palette stores opacity once per
// pixel, including fully transparent margins, and preserves smooth edges.
export function saveInk(name,{width,height,alpha,ink}){
  const byte=Buffer.from(alpha,'base64')
  if(byte.length!==(width+1)*height)throw Error('Invalid scanlines for '+name)
  const uint=n=>{const field=Buffer.alloc(4);field.writeUInt32BE(n);return field}
  function chunk(type,data){
    const body=Buffer.concat([Buffer.from(type),data])
    return Buffer.concat([uint(data.length),body,uint(crc32(body))])
  }
  const palette=Buffer.alloc(768)
  for(let i=0;i<256;i++)palette.set(ink,i*3)
  const png=Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([uint(width),uint(height),Buffer.from([8,3,0,0,0])])),
    chunk('PLTE',palette),chunk('tRNS',Buffer.from(Array.from({length:256},(_,i)=>i))),
    chunk('IDAT',deflateSync(byte,{level:9})),chunk('IEND',Buffer.alloc(0))
  ])
  return writeFile('src/'+name+'.png',png)
}
