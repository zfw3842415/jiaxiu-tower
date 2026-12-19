import { build } from 'esbuild'
import {pageTemplate,mapPaths} from './src/template.js'
import {readFile,writeFile} from 'node:fs/promises'
const offline=process.argv.includes('--offline')
const result=await build({
  define:await mapPaths(offline),
  loader:{'.png':'dataurl','.webp':'dataurl'},
  entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2020',
  minify:true,legalComments:'none',charset:'utf8',write:false
})
const template=await pageTemplate()
const license=await readFile('node_modules/three/LICENSE','utf8')
const script=result.outputFiles[0].text.replaceAll('</script','<\\/script')
const out=template.replace('<!-- bundle -->',()=>'<script>\n/* '+license+' */\n'+script+'\n</script>')
await writeFile(offline?'甲秀楼-离线超清.html':'index.html',out,'utf8')
console.log((offline?'Full offline':'Progressive')+' bundle: '+Math.round(Buffer.byteLength(out)/1024)+' KiB')
