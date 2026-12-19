import {readFileSync} from 'node:fs'
const {elements}=JSON.parse(readFileSync('qa/guiyang.osm.json','utf8')),ns=new Map(elements.filter(e=>e.type==='node').map(e=>[e.id,e]))
const ways=elements.filter(e=>e.type==='way')
const C=ways.find(e=>e.id===1058249912).nodes.slice(1).map(id=>ns.get(id))
const lon=C.reduce((s,n)=>s+n.lon,0)/C.length,lat=C.reduce((s,n)=>s+n.lat,0)/C.length
const xy=n=>{const e=(n.lon-lon)*99612,g=(n.lat-lat)*110800;return [e*.438-g*.899,-e*.899-g*.438].map(v=>Math.round(v))}
const path=e=>e.nodes.map(id=>xy(ns.get(id)))
console.log(lon,lat)
for(const e of ways){
 const p=path(e),m=p.reduce((a,x)=>a+x[0],0)/p.length,n=p.reduce((a,x)=>a+x[1],0)/p.length
 if(e.tags?.building||e.tags?.highway&&['pedestrian','footway','steps'].includes(e.tags.highway)&&Math.hypot(m,n)<153||
 ['甲秀广场','翠微园','西湖路','翠微巷','在水一方','南明河','南明堂小区','大南门','南明桥','甲秀楼','涵碧亭','贵阳市甲秀小学（一校区）','新秀城','大南门广场','观水兰庭'].includes(e.tags?.name)||e.tags?.natural==='water'||e.tags?.bridge&&Math.hypot(m,n)<350){
   let P=p
   if(e.tags?.name==='南明河')P=p.filter(v=>Math.hypot(...v)<520)
   console.log(e.id,e.tags.name??'-',e.tags.building??e.tags.highway??e.tags.waterway??'',P.flatMap(k=>k.join(',')).join(' '))
 }
}
for(const n of ns.values())if(n.tags?.name&&Math.hypot(...xy(n))<300)console.log(n.tags.name,xy(n))
