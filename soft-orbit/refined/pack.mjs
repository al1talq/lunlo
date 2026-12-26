import {rolldown} from 'rolldown'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const bin=(name,kind)=>'data:'+kind+';base64,'+fs.readFileSync(name).toString('base64')
const read=n=>fs.readFileSync(n,'utf8')
const shots={}
for(let i=0;i<6;i++)for(let k of ['world','land'])shots[k+i]=bin('shots/'+k+i+'.jpg','image/jpeg')
const bundle=await rolldown({input:'app.js',plugins:[{name:'embed-local-files',transform(code,id){
 if(id.endsWith('earth.js'))return code.replace("fetch('./land-110m.json')","fetch('"+bin('land-110m.json','application/json')+"')")
 if(id.endsWith('app.js'))return 'const skies='+JSON.stringify(shots)+';\n'+code.replace("url(shots/'+(surface()?'land':'world')+current()+'.jpg)","url('+skies[(surface()?'land':'world')+current()]+')")
}}]})
const {output}=await bundle.generate({format:'iife',inlineDynamicImports:true})
if(output.length!==1)throw Error('Expected one bundle')
const css=read('ui.css').replace('instrument-sans-latin.woff2',bin('instrument-sans-latin.woff2','font/woff2'))
let html=read('index.html').replace('<link rel="stylesheet" href="ui.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="app.js"></script>',()=>'<script>'+output[0].code.replaceAll('</script','<\\/script')+'</script>')
fs.writeFileSync('Lunlo.html',html+'\n<!--\n'+read('./THREE-LICENSE')+'\n'+read('./land-110m.LICENSE.txt')+'\n-->')
await bundle.close()


