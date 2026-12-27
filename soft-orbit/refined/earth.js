import * as T from './three.module.min.js'
let tex
export function continents(){
 if(tex)return tex
 const c=document.createElement('canvas');c.width=2048;c.height=1024
 const g=c.getContext('2d')
 g.fillStyle='#000';g.fillRect(0,0,c.width,c.height)
 tex=new T.CanvasTexture(c)
 tex.wrapS=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.anisotropy=4
 fetch('./land-110m.json').then(r=>r.json()).then(data=>{
  const {scale,translate}=data.transform
  const arcs=data.arcs.map(a=>{let x=0,y=0;return a.map(([u,v])=>[(180+translate[0]+(x+=u)*scale[0])*2048/360,(90-translate[1]-(y+=v)*scale[1])*1024/180])})
  g.fillStyle='white'
  for(const poly of data.objects.land.geometries[0].arcs){
   g.beginPath()
   for(const ring of poly){
    const pts=ring.flatMap(i=>i<0?arcs[~i].slice().reverse():arcs[i])
    // Unwrap islands crossing the date line before filling their contours.
    let last=pts[0][0]
    for(let i=1;i<pts.length;i++){
     let [x,y]=pts[i]
     x+=Math.round((last-x)/c.width)*c.width
     pts[i]=[x,y];last=x
    }
    if(Math.abs(last-pts[0][0])>c.width*.5)continue
    if(pts.some(([x])=>x<0||x>c.width)){
     const offset=pts.some(([x])=>x<0)?c.width:-c.width
     g.moveTo(pts[0][0]+offset,pts[0][1])
     pts.slice(1).forEach(([x,y])=>g.lineTo(x+offset,y));g.closePath()
    }
    g.moveTo(...pts[0]);pts.slice(1).forEach(([x,y])=>g.lineTo(x,y));g.closePath()
   }g.fill('evenodd')
  }tex.needsUpdate=true
  window.dispatchEvent(new Event('coasts-ready'))
 }).catch(()=>window.dispatchEvent(new Event('coasts-missing')))
 return tex
}
