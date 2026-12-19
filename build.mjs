import { build } from 'esbuild'
import {pageTemplate} from './src/template.js'
import {readFile,writeFile} from 'node:fs/promises'
const result=await build({
  loader:{'.png':'dataurl'},
  entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2020',
  minify:true,legalComments:'none',charset:'utf8',write:false
})
const template=await pageTemplate()
const license=await readFile('node_modules/three/LICENSE','utf8')
const script=result.outputFiles[0].text.replaceAll('</script','<\\/script')
const out=template.replace('<!-- bundle -->',()=>'<script>\n/* '+license+' */\n'+script+'\n</script>')
await writeFile('index.html',out,'utf8')
console.log('Offline bundle: '+Math.round(Buffer.byteLength(out)/1024)+' KiB')
