// Propagate a digest from each local module to its importers. Without this,
// separate HTTP cache lifetimes can pair yesterday's data with today's UI.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {reading,meta} from './reading.mjs'
const url='https://soyelshyngys.github.io/'
const checking=process.argv.includes('--check')
const root=new URL('../docs/',import.meta.url)
const hashes=new Map()
function version(name){
 if(hashes.has(name))return hashes.get(name)
 const file=new URL(name,root)
 let body=readFileSync(file)
 if(name.endsWith('.js')||name==='index.html'){
   const before=body.toString()
   const source=name==='index.html'?before
     .replace(/<!-- profile -->[\s\S]*?<!-- end profile -->/,'<!-- profile -->\n'+meta(url)+'\n<!-- end profile -->')
     .replace(/<!-- reading -->[\s\S]*?<!-- end reading -->/,'<!-- reading -->\n'+reading+'\n<!-- end reading -->'):before
   body=source.replace(/(['"])\.\/([\w-]+\.js|(?:site|race)\.css|assets\/(?:desk-light\.webp|ground\.webp|stride\.svg|soyelshyngys\.png|racer-side\.webp|chassis\.bin|studio\.bin|watch\.bin|kilim\.webp|astana-(?:day|dusk)\.webp))(?:\?v=[\da-f]+)?\1/g,
     (_,quote,source)=>quote+'./'+source+'?v='+version(source)+quote)
   if(body!==before){
     if(checking)throw Error(name+' has outdated asset references. Run node tools/version.mjs')
     writeFileSync(file,body)
   }
 }
 const id=createHash('sha256').update(body).digest('hex').slice(0,12)
 hashes.set(name,id)
 return id
}
console.log('Room asset revision',version('index.html'))
