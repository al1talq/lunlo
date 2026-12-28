import * as T from './three.module.min.js'
import {planet} from './models.js'
import {skyfield} from './skyfield.js'
import {world} from './terrain.js'
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
export const worlds=['Moon','Saturn','Earth','Mars','Neptune','Jupiter']
export function stage(canvas,hit){
 // Use the bundled planet images when a software renderer would stall input.
 const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true})
 const gl=r.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
 if(info&&/SwiftShader|Microsoft Basic Render|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))){
  r.dispose()
  throw new Error('Using static planet artwork on software graphics.')
 }
 const s=new T.Scene(),camera=new T.PerspectiveCamera(45,1.6,.03,165)
 const nodes=worlds.map(name=>{const n=planet(name);s.add(n);return n})
 const seed=[[.68,.48,.297,8],[.334,.168,.061,17],[.418,.78,.069,12],[.855,.179,.034,19],[.225,.835,.036,16],[.93,.704,.044,17]]
 const lift=new Float32Array(6)
 const sky=skyfield(s)
 let stars=[],q=77
 const rand=()=>((q=q*16807%2147483647)/2147483647)
 for(let i=0;i<8000;i++)stars.push(rand()*104-52,rand()*58-29,-8-rand()*80)
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 const tints=[]
 for(let i=0;i<stars.length;i+=3){
  const k=.32+.67*rand()**2
  tints.push(k*(.56+rand()*.44),k*.84,k)
 }
 sg.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 s.add(new T.Points(sg,new T.PointsMaterial({size:.026,opacity:.69,vertexColors:true,transparent:true})))
 const trace=[]
 for(let i=0;i<3;i++){
  const a=new T.EllipseCurve(0,0,9+i*3.5,1.6+i*.55).getPoints(300)
  const mesh=new T.LineLoop(new T.BufferGeometry().setFromPoints(a),new T.LineBasicMaterial({color:0x8aabdf,transparent:true,opacity:.105}))
  mesh.position.set(2,.74,-15);mesh.rotation.z=.36;s.add(mesh);trace.push(mesh)
 }
 const lands=[],stations=nodes.map(()=>new T.Vector3()),origin=new T.Vector3(),center=new T.Vector3()
 let index=-1,segment=1,p=0,goal=0,last=0,time=0,freeze=false,reduced=false,dirty=true,hover=-1,stillFrames=0
 let light=.55,air=.4,departure=0,sign=1,pathHeight=0,duration=1.28
 const pt=new T.Vector2(),pointer=pt.clone(),project=new T.Vector3(),offset=new T.Vector3()
 // The Moon is the wide establishing view. Every destination has a fixed world position.
 function compose(){
  const aspect=camera.aspect,portrait=aspect<=.92||innerWidth<=660
  const fit=Math.min(1,aspect/1.56),heroX=portrait?.55:.68,heroY=portrait?.312:.48
  nodes.forEach((o,i)=>{
   let [x,y,a,z]=seed[i]
   if(i===1)a*=.78
   if(portrait){
    ;[x,y]=[[.55,.312],[.18,.175],[.196,.436],[.84,.137],[.089,.304],[.904,.407]][i]
    a*=i?.74:.94
   }else if(aspect<1.48&&i===4){x=.286;y=.813}
   const size=.828427*z,rad=a*size*fit
   o.position.set((x-.5)*aspect*size,(.5-y)*size,-z)
   o.userData.radius=rad
   const fraction=(i===1?.168:i===2?.28:.297)*fit*(portrait?.94:1)
   const dist=rad/(.828427*fraction)
   stations[i].set(o.position.x-(heroX-.5)*aspect*.828427*dist,o.position.y-(.5-heroY)*.828427*dist,-z+dist)
   if(i===1)o.rotation.x=.345
  })
 }
 function layout(next,instant){
  origin.copy(center)
  departure=index<0?next:index
  const distance=origin.distanceTo(stations[next])
  sign=stations[next].x>=origin.x?1:-1
  pathHeight=departure===0||next===0?Math.min(5.2,distance*.36):Math.min(15,distance*.8)
  duration=Math.min(1.43,.94+distance*.033)
  segment=instant?1:0;index=next;dirty=true
  if(instant)center.copy(stations[index])
 }
 let displayScale
 function resize(){
  displayScale=devicePixelRatio
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  r.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(8294400/(innerWidth*innerHeight)),r.capabilities.maxTextureSize/Math.max(innerWidth,innerHeight)))
  r.setSize(innerWidth,innerHeight,false)
  compose()
  layout(Math.max(0,index),true)
 }
 resize();addEventListener('resize',resize)
 addEventListener('coasts-ready',()=>{dirty=true})
 function watchScale(){
  matchMedia('(resolution: '+devicePixelRatio+'dppx)').addEventListener('change',()=>{resize();watchScale()},{once:true})
 }
 watchScale()
 const distant=new T.WebGLRenderTarget(1,1),surface=distant.clone()
 distant.samples=surface.samples=Math.min(r.capabilities.maxSamples,2)
 const blend=new T.Scene(),flat=new T.Camera()
 const uniforms={a:{value:distant.texture},b:{value:surface.texture},f:{value:0},tint:{value:new T.Color()}}
 blend.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
 varying vec2 v;uniform sampler2D a,b;uniform vec3 tint;uniform float f;
 void main(){
 vec4 x=texture2D(a,v);vec3 y=texture2D(b,v).rgb;
 vec3 sky=mix(vec3(.042,.114,.218),vec3(.005,.012,.033),v.y);
 float h=f*2.34-.51-v.y-.84*pow(abs(v.x-.57),2.)+.032*sin(v.x*13.+4.*f);
 float w=smoothstep(-.23,.23,h);
 vec3 c=mix(mix(sky,x.rgb,x.a),y,w);
 gl_FragColor=vec4(mix(c,tint,.96*exp(-14.*h*h)*sin(f*3.14159)),1.);
 }`})))
 function frame(now){
  if(canvas.hidden)return
  requestAnimationFrame(frame)
  if(displayScale!==devicePixelRatio)resize()
  const moving=p!==goal||segment<1||lift.some((v,i)=>Math.abs(v-Number(i===hover))>.002)
  if((document.hidden&&stillFrames)||(!dirty&&!moving&&(freeze||reduced||p===1)))return
  if(!dirty&&!moving&&now-last<32&&pt.distanceTo(pointer)<.002)return
  const dt=Math.min(.10,(now-last)/1000);last=now;dirty=false
  if(!reduced&&!freeze)time+=dt
  segment=reduced?1:clamp(segment+dt/duration)
  if(p!==goal)p=reduced?goal:clamp(p+dt*(goal?1/1.59:-1/.99))
  const d=ease(p),travel=ease(d/.85),k=Math.max(ease(segment),ease(p/.32))
  const aspect=camera.aspect
  pt.lerp(pointer,1-Math.exp(-6*dt))
  if(reduced)pt.set(0,0)
  if(d<.82){
   const arc=4*k*(1-k)
   center.lerpVectors(origin,stations[index],k)
   center.y+=arc*pathHeight*(departure===0||index===0?.36:.135)
   center.z+=arc*pathHeight
   nodes.forEach((obj,i)=>{
    const hovering=i===hover&&!goal&&segment===1
    lift[i]=reduced?Number(hovering):clamp(lift[i]+(hovering?1:-1)*dt/.18)
    const h=ease(lift[i])
    obj.scale.setScalar(obj.userData.radius*(1+(reduced?0:h*.028)))
    obj.userData.tick(time,h)
    if(i===1)obj.rotation.x=.32+.41*clamp((obj.position.y-center.y)/4)
   })
   const hero=nodes[index],v=hero.position,rad=hero.scale.x
   const swing=Math.sin(travel*Math.PI),dist=v.z-center.z
   const depth=Math.max(.1,-dist)
   const local=depth/8
   offset.set(pt.x*.125*local,-pt.y*.09*local,0).multiplyScalar(1-travel)
   camera.position.set(center.x+(v.x-center.x)*travel-.45*rad*swing,
    center.y+(v.y-center.y+.85*rad)*travel+.18*rad*swing,
    center.z+depth*(1-Math.pow(1.08*rad/depth,travel))).add(offset)
   camera.rotation.z=.062*swing+.042*sign*arc;camera.updateMatrixWorld()
   sky.update(camera,nodes[k<.5?departure:index],(1-ease(arc*1.4))*(1-ease(travel*2.1)),time)
   for(const t of trace)t.material.opacity=.065*(1-travel)
   nodes.forEach((o,i)=>{
    const z=camera.position.z-o.position.z
    o.visible=i===index||z>o.scale.x*1.08
    if(p)return
    project.copy(o.position).project(camera)
    const factor=o.scale.x/Math.max(z,.01)
    const shift=1/Math.max(.05,1-factor*factor)
    const x=(1+project.x*shift)*innerWidth/2,y=(1-project.y*shift)*innerHeight/2
    const radius=innerHeight*1.207*factor*Math.sqrt(shift)
    const active=o.visible&&x>=0&&x<=innerWidth&&y>=0&&y<=innerHeight&&radius>9
    hit(i,x,y,active?radius:0)
   })
   document.body.classList.toggle('switching',segment<1)
  }
  const ground=lands[index]
  if(d>.52&&ground){
   ground.frame(aspect,ease((d-.54)/.46),air)
   if(d>=.82)r.render(ground.scene,ground.camera)
   else{
    const w=canvas.width,h=canvas.height
    distant.setSize(w,h);surface.setSize(w,h)
    uniforms.f.value=(d-.52)/.3
    uniforms.tint.value.setHex([0xaac9e0,0xffce94,0xa3d7df,0xe09d77,0x6aa9e1,0xf6c595][index]).convertLinearToSRGB()
    r.setRenderTarget(distant);r.render(s,camera)
    r.setRenderTarget(surface);r.render(ground.scene,ground.camera)
    r.setRenderTarget(null);r.render(blend,flat)
   }
  }else r.render(s,camera)
  if(++stillFrames===1)canvas.classList.add('lit')
  canvas.dataset.progress=p.toFixed(3)
  document.body.classList.toggle('travel',p>0&&p<1)
 }
 // A canvas embedded outside Pen's visible viewport may wait indefinitely for its first RAF.
 queueMicrotask(()=>frame(performance.now()))
 addEventListener('pointermove',e=>{if(!goal&&!reduced){pointer.set(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1);dirty=true}})
 const prepare=n=>{if(!lands[n])lands[n]=world(n)}
 setTimeout(()=>{prepare(0);dirty=true},460)
 return {
  set(n,inside,quiet,instant,l,a){
   reduced=instant;freeze=quiet;light=l;air=a;dirty=true
   if(n!==index){layout(n,instant||inside||p>0||!stillFrames);if(p>0&&!inside)p=0}
   if(inside){prepare(n);hover=-1;lift.fill(0)}
   goal=Number(inside)
   if(!stillFrames)p=goal
   canvas.style.filter=light===.55?'none':'brightness('+(.74+.47*light)+')'
  },
  skip(){p=goal;segment=1;dirty=true},
  hover(i){hover=i;dirty=true},pose(f){goal=p=f;prepare(index);dirty=true}
 }
}
