import {readFile} from 'node:fs/promises'

// Keep the loading screen self-contained ahead of the Three.js bundle.
export async function pageTemplate(){
  let html=await readFile('src/index.html','utf8')
  for(const file of ['title.png','seal.png','loading.png']){
    const data=await readFile('src/'+file,'base64')
    html=html.replace('src="./'+file+'"','src="data:image/png;base64,'+data+'"')
  }
  return html
}
