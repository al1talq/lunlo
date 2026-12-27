import * as T from './three.module.min.js'
import {planet} from './models.js'
const palettes=[
 ['#030817','#315780','#e0eafa','#7c9bc2'],
 ['#633e3a','#ffd69d','#ffe8bc','#c37157'],
 ['#356ca8','#ffecc5','#a4bd53','#336649'],
 ['#47293a','#ffc795','#ec9560','#9d3c2c'],
 ['#020e35','#82caf1','#68a4cc','#142a65'],
 ['#612e28','#ffe4c5','#ffdfa6','#a13f2c']
]
export function world(i){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1.6,.1,250)
 const [zenith,mist,ground,deep]=palettes[i]
 scene.fog=new T.Fog(mist,10,66)
 const sky=new T.Mesh(new T.SphereGeometry(160,60,40),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{topC:{value:new T.Color(zenith).convertLinearToSRGB()},lowC:{value:new T.Color(mist).convertLinearToSRGB()}},
  defines:{WORLD:i},vertexShader:`varying vec3 beam;void main(){beam=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 beam;uniform vec3 topC,lowC;
  void main(){vec3 r=normalize(beam);vec2 uv=r.xy/max(.1,-r.z);float h=max(0.,r.y);
  vec3 col=mix(topC,lowC,exp(-h*5.));
  #if WORLD==0
   vec2 grid=uv*140.;float pin=fract(sin(dot(floor(grid),vec2(13.2,3.421)))*41341.);
   col+=pow(pin,45.)*exp(-43.*dot(fract(grid)-.5,fract(grid)-.5));
  #else
   float a=distance(uv,vec2(.10,.197));
   col+=vec3(1.,.78,.41)*(.35*exp(-a*4.)+.45*exp(-a*21.));
   #if WORLD==4
   col=mix(col,vec3(.42,.82,1.),.5*exp(-a*6.));
   col+=vec3(.28,.42,.55)*exp(-a*25.);
   col+=.025*pow(.5+.5*sin(uv.x*18.+uv.y*103.+sin(uv.x*13.)),7.)*smoothstep(.0,.17,uv.y);
   #endif
   #if WORLD==3 || WORLD==2
   col=mix(min(col,vec3(.965,.88,.71)),vec3(1.,.99,.91),1.-smoothstep(.03,.032,a));
   #endif
  #endif
  #if WORLD==1
   float b=.385+.43*uv.x+.32*uv.x*uv.x+uv.y;
   float density=smoothstep(.704,.708,b)*(1.-smoothstep(.965,.969,b))*smoothstep(.006,.008,abs(b-.894));
   col*=vec3(.79,.66,.61);
   col+=vec3(.48,.41,.31)*density*(.68+.17*sin(b*47.)+.11*sin(b*247.)+.065*cos(b*713.)+.043*sin(1195.*b)+.03*cos(1670.*b));
   col+=vec3(.36,.29,.18)*exp(-a*8.);
  #endif
  gl_FragColor=vec4(col,1.);}`}))
 scene.add(sky)
 const {sin,cos,exp,hypot,PI,min,max,pow}=Math, tau=2*PI
 const peak=x=>exp(-x*x),sat=x=>min(1,max(0,x)),smooth=(n,a,b)=>T.MathUtils.smoothstep(n,a,b)
 let seed=313
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const cold=i===0||i===4
 scene.add(new T.HemisphereLight(cold?0xb9daff:0xfff6ef,cold?0x374f8a:0x8f6160,1.15))
 const sun=new T.DirectionalLight(cold?0xe8f7ff:0xffebc9,i===0?4.15:i===5?2.89:3.35)
 sun.position.set(-7,i===0?3.35:5,-2.6);scene.add(sun)

 // Merge opaque, static pieces by finish. This keeps pebble and leaf detail inexpensive.
 const batches=new Map()
 function part(g,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,finish='chalk'){
  if(!batches.has(finish))batches.set(finish,{p:[],n:[],c:[],f:[]})
  const dst=batches.get(finish),start=dst.p.length/3,co=new T.Color(c)
  const mat=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(sx,sy,sz))
  const normal=new T.Matrix3().getNormalMatrix(mat),v=new T.Vector3(),a=g.attributes
  for(let k=0;k<a.position.count;k++){
   v.fromBufferAttribute(a.position,k).applyMatrix4(mat);dst.p.push(v.x,v.y,v.z)
   v.fromBufferAttribute(a.normal,k).applyNormalMatrix(normal);dst.n.push(v.x,v.y,v.z)
   const m=a.shade?.getX(k)??1
   dst.c.push(co.r*m,co.g*m,co.b*m)
  }
  if(g.index){for(const idx of g.index.array)dst.f.push(start+idx)}
  else for(let k=0;k<a.position.count;k++)dst.f.push(start+k)
 }
 function shade(g,arr){g.setAttribute('shade',new T.Float32BufferAttribute(arr,1));return g}
 function bake(){
  for(const [finish,{p,n,c,f}] of batches){
   const g=new T.BufferGeometry()
   for(const [a,val] of [['position',p],['normal',n],['color',c]])g.setAttribute(a,new T.Float32BufferAttribute(val,3))
   g.setIndex(f)
   const opt={vertexColors:true,roughness:.9}
   if(finish==='alloy')Object.assign(opt,{roughness:.29,metalness:.31})
   if(finish==='wisp'){
    opt.emissive=new T.Color(i===4?'#174a87':'#b26e48')
    opt.emissiveIntensity=.39
   }
   if(finish==='grass')opt.side=T.DoubleSide
   scene.add(new T.Mesh(g,finish==='lit'?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial(opt)))
  }
  batches.clear()
 }
 const pits=[[4.4,-6.5,3.85,1.08],[-4.6,-9.5,3.4,.9],[-.13,-1.5,.81,.78],[1.55,-15,2.08,.9],[12,-22,5.2,1],[-10,-22,6.6,1],[.78,-1.09,.31,.5]]
 function storm(x,z){
  const a=.69*(x-6.9),b=z+13,r=hypot(a,b),theta=Math.atan2(b,a)
  const u=r+smooth(r,.82,3.4)*(.23*sin(theta*3+r*.52)+.137*cos(1.3*r+theta))
  const phi=theta*2+u*1.24+.72*sin(u*.62+theta)
  return {r,u,phi}
 }
 function height(x,z){
  const back=max(0,-z-8),wave=.24*sin(x*.53+z*.25)+.31*cos(z*.47-x*.17)+.097*sin(1.1*x+.9*z)
  if(i===0){
   let h=wave*.50+.043*cos(1.5*x+2.4*z)+.008*sin(5*x-2*z)
   for(let k=0;k<pits.length;k++){
    const pit=pits[k],dx=x-pit[0],dz=z-pit[1],r=pit[2]
    if(dx*dx+dz*dz>3*r*r)continue
    const t=hypot(dx,dz*.96)/r*(1+.025*sin(1.6*x+z)+.015*sin(x-2*z))
    h+=pit[3]*r*(.123*peak((t-.96)/.157)+.047*peak((t-1.1)/.29)-.36*(1-smooth(t,.21,.96)))
   }
   const folds=.42*sin(.327*x+.23*z)+.31*sin(.73*x-.28*z)+.11*cos(x+z)
   return h+.064*back*(1+folds)+2.35*peak((z+29+.23*x)/5.1)*(.72+.52*folds)
  }
  if(i===2)return back*.174*(.78+.28*sin(.24*x)+.14*sin(.39*x+.2*z))+
   1.1*cos(.28*x+z*.13)+.51*cos(.59*z+x*.09)-2.35*peak((x-4.3)/3.5)*peak((z+1)/5)+wave*.41
  if(i===3){
   const edge=Math.abs(x-.6-2.3*sin(.21*z))+.63*sin(.85*z)
   return wave*.62+.1*sin(2*z+.63*x)+.03*sin(4*z+x)+smooth(edge,7,10.4)*(1.19+sin(z*.38+x*.18)+.5*wave)+.074*back
  }
  if(i===5){
   const {r,u,phi}=storm(x,z),flow=.5+.5*cos(phi)
   return -2+.24*wave+.038*back-2.3*peak(r/3.3)+(.57*flow+.082*sin(2*phi+.47*x)+.031*sin(3*u+phi))*smooth(r,1.2,5)*(.13+.87*peak(u/14))+.28*sin(u*.85)
  }
  if(i===4)return -3.55+1.35*wave+.59*sin(.41*x+.22*z)+.06*back+.49*sin(x*.27+z*.82)
  return -3.45+wave*1.7+.55*sin(x*.22-z*.28)+.51*sin(x*.29+z*.51)+.36*cos(.87*z+.26*x)+back*.056
 }

 // Perspective-weighted vertices concentrate relief on near crater lips.
 const cols=i===0||i===5?462:352,rows=i===0||i===5?372:288,g=new T.PlaneGeometry(1,1,cols,rows)
 const a=g.attributes.position,colors=[],base=new T.Color(ground),shadow=new T.Color(deep),ink=new T.Color()
 for(let k=0;k<a.count;k++){
  const t=1-Math.floor(k/(cols+1))/rows,d=3+t*10+92*t**2.9
  const z=9-d,x=(k%(cols+1)/cols*2-1)*(4+d*1.1),y=height(x,z)
  a.setXYZ(k,x,y,z);g.attributes.uv.setXY(k,.5+x/32,(8-z)/32)
  let tone=.31-.14*y+.14*sin(.34*x+.28*z)
  if(i===0)tone+=.048*cos(7*x+2*z)+.056*sin(3.3*x-4*z)+.027*sin(11*x+19*z)
  if(i===3)tone=.21+.19*cos(y*7+z*.18)+.06*sin(y*19)+.14*cos(z*3.2+x*.54)
  if(i===5){
   const {r,u,phi}=storm(x,z)
   tone=.9*peak(u/5.7)+smooth(r,.8,3.5)*(.41*(.46-.5*cos(phi))+.133*cos(2*phi)+.092*sin(3*phi))
  }
  ink.copy(base).lerp(shadow,sat(tone))
  if(i===0||i===3){
   const cast=height(x-1.25,z-.46)-y
   ink.multiplyScalar(1-.53*smooth(cast,.4,.98))
  }
  colors.push(ink.r,ink.g,ink.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.94})
 // Resolve the fine, wind-sheared ribbons in world space, independently of mesh density.
 if(i===5)surface.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 stormPlane;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n stormPlane=vec2(.69*(position.x-6.9),position.z+13.);')
  shader.fragmentShader='varying vec2 stormPlane;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float rad=length(stormPlane), theta=atan(stormPlane.y,stormPlane.x);
   float u=rad+smoothstep(.82,3.4,rad)*(.23*sin(theta*3.+rad*.52)+.137*cos(1.3*rad+theta));
   float phase=theta*2.+u*1.24+.72*sin(u*.62+theta);
   float wind=phase+.038*sin(phase*4.+theta*5.)+.015*sin(phase*6.-theta*9.);
   float body=sin(wind+.18*cos(2.*wind));
   float wisps=.5+.5*sin(wind*8.+.7*sin(wind*5.+theta*3.));
   float fine=pow(wisps,6.)*(1.-smoothstep(.04,.26,fwidth(phase)));
   float eye=smoothstep(.23,1.9,rad)*(1.-smoothstep(7.,18.,rad));
   vec3 plume=mix(vec3(.46,.125,.064),vec3(1.,.696,.367),smoothstep(-.78,.54,body));
   plume+=vec3(.14,.139,.098)*fine+.08*cos(3.*wind)+.033*sin(14.*wind+theta);
   diffuseColor.rgb=mix(diffuseColor.rgb,plume,.67*eye);
  `)
 }
 scene.add(new T.Mesh(g,surface))

 // A local irradiance atlas anchors small forms without a shadow-map pass every frame.
 let ctx
 if([0,2,3].includes(i)){
  const map=document.createElement('canvas');map.width=map.height=1536;ctx=map.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,1536,1536);ctx.setTransform(48,0,0,48,768,1152)
  surface.map=new T.CanvasTexture(map);surface.map.anisotropy=4
 }
 function cast(x,z,r,h,tint='rgba(23,46,86,.78)'){
  if(z< -22||x>13||x< -13)return
  const l=h*7/sun.position.y
  ctx.save();ctx.translate(x,z);ctx.rotate(.355)
  ctx.fillStyle=tint;ctx.beginPath();ctx.ellipse(l*.52,0,l*.6+r*.83,r,0,0,tau);ctx.fill()
  ctx.scale(r*1.55,r*1.27)
  const glow=ctx.createRadialGradient(0,0,.1,0,0,1)
  glow.addColorStop(0,'rgba(9,15,31,.9)');glow.addColorStop(1,'rgba(10,20,49,0)')
  ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }

 // Stone shapes are soft intersections of angled cut planes. The power sum
 // gives each plane a narrow rounded edge and a continuous analytic normal.
 function sculpt(j,fine){
  const mesh=new T.SphereGeometry(1,fine?32:12,fine?20:9),p=mesh.attributes.position,n=mesh.attributes.normal
  const planes=[[.15*cos(j),1,.24*sin(j),.82],[0,-1,0,.87]],depth=[]
  for(let l=0;l<8;l++){const phi=l*tau/8+.12*sin(j+l);planes.push([cos(phi),.16*cos(j*l)+.06,sin(phi),.7+.28*rnd()])}
  for(let l=0;l<5;l++){const phi=l*tau/5+j;planes.push([cos(phi),.85+rnd()*.18,sin(phi),.97+.26*rnd()])}
  const v=new T.Vector3(),nm=new T.Vector3()
  for(let k=0;k<p.count;k++){
   v.fromBufferAttribute(p,k);nm.set(0,0,0)
   let total=0
   for(const [x,y,z,d] of planes){
    const h=(x*v.x+y*v.y+z*v.z)/d
    if(h<=0)continue
    const w=pow(h,23)
    total+=w*h;nm.x+=w*x/d;nm.y+=w*y/d;nm.z+=w*z/d
   }
   v.multiplyScalar(pow(total,-1/24));nm.normalize()
   p.setXYZ(k,v.x,v.y,v.z);n.setXYZ(k,nm.x,nm.y,nm.z)
   depth.push(.46+.55*smooth(v.y,-.27,.38)+.046*cos(v.x*19+v.z*8))
  }
  return shade(mesh,depth)
 }
 if(ctx){
  const shapes=Array.from({length:8},(_,j)=>sculpt(j,j<4))
  const palette=[['#93a9c8','#bbcee4','#778daf','#94aacc'],[],['#767870','#6a7265','#8b8471'],['#bc5838','#dc7a41','#9b4932','#e5965a']][i]
  const groups=[
   [[3.27,.25,.64,13],[1.6,.25,.22,7],[-3.4,-1.9,.46,8],[5.1,-11,.57,14],[8.4,-10,.48,6],[-.6,-16,.4,7],[9,-18,.85,9],[.86,-6,.18,7]],
   [],[[1.3,1,.37,8],[5.65,-6,.58,7],[-3.3,-.79,.36,7]],
   [[3.9,.3,.72,12],[1.5,-2,.38,8],[4.9,-4,.78,10],[-5,-3,1.25,9],[-1.5,-10,.42,6],[7,-12,1.3,10],[2,-20,.94,8]]
  ][i]
  for(const [cx,cz,size,num] of groups)for(let k=0;k<num;k++){
   const x=cx+(k?(rnd()-.52)*size*5:0),z=cz+(k?(rnd()-.58)*size*3:0)
   const r=size*(k===0?1:k===1?.54:.055+.32*rnd()**2),y=height(x,z),h=r*(.48+.57*rnd())
   if((i===2&&y<-.4)||(i===3&&y>.68))continue
   const rock=shapes[Math.floor(rnd()*4)+(r>.23?0:4)]
   part(rock,palette[Math.floor(rnd()*palette.length)],x,y+.13*h,z,r,h,r*.85,.1*sin(k),rnd()*tau,.16*cos(k))
   cast(x,z,.7*r,h*.92,i===0?undefined:'rgba(56,27,23,.66)')
  }
 }
 if(i===0){
  const earth=planet('Earth');earth.position.set(15,11,-39);earth.scale.setScalar(2.9);earth.userData.tick(0,0);scene.add(earth)
 }

 if(i===3){
  // Tapered sandstone mesas. Recessed seams break the silhouette as well as the pigment.
  const ledges=[[0,1.42],[.24,1.12],[.28,1.08],[.30,1.07],[.315,.99],[.355,.98],[.38,1.02],[.59,.96],[.62,.91],[.64,.905],[.66,.86],[.72,.85],[.744,.905],[.875,.87],[.88,.84],[.9,.86],[.966,.81],[.989,.765],[1,.67],[1,.36],[1,0]]
  const pigment=[.64,.76,.65,1,.5,.47,.92,.76,1,.86,.6,.48,.86,.94,.68,.94,1,1,.99,.96,.9]
  function mesa(x,z,w,d,h,key){
   if(z>-21){
    ctx.save();ctx.translate(x,z);ctx.rotate(.36);ctx.fillStyle='rgba(50,23,8,.43)'
    ctx.beginPath();ctx.moveTo(0,-d*.87);ctx.lineTo(h*.99,-d*.86);ctx.lineTo(h*1.05,-d*.67)
    ctx.lineTo(h*1.05,d*.47);ctx.lineTo(h*.94,d*.66);ctx.lineTo(h*.84,d*.68)
    ctx.lineTo(h*.77,d*.84);ctx.lineTo(0,d*1.08);ctx.fill();ctx.restore()
   }
   const sides=76,geo=new T.PlaneGeometry(1,1,sides,ledges.length-1)
   const p=geo.attributes.position,at=[]
   for(let k=0;k<p.count;k++){
    const m=Math.floor(k/(sides+1)),t=tau*(k%(sides+1))/sides,[y,r]=ledges[m]
    const split=1-.084*pow(.5+.5*cos(t*7+key+y*.46),6)-.045*pow(.5+.5*cos(t*13+key+y*.6),5)
    const off=(.03*sin(3*t+key)+.037*cos(2*t-.6*key)+.02*sin(t*5+y))*r
    const a=cos(t),b=sin(t),dist=r*split/pow(a**6+b**6,1/6)
    p.setXYZ(k,w*(dist*a+.047*y*cos(key)),h*(y+off),d*(dist*b+.042*y))
    at.push(pigment[m]*(.86+.13*split+.08*sin(13*t+key))*smooth(y,-.2,.45))
   }
   geo.computeVertexNormals()
   part(shade(geo,at),key%2?'#d36c44':'#bc5234',x,-.56,z,1,1,1,0,key*.117)
  }
  for(const args of [[10,-8,4,5,6,2],[8.9,-14,2.5,2.8,7.1,1],[6.7,-11,1.64,1.85,3.78,3],[5.05,-9.7,.9,1.6,2.6,4],[6,-20,2,4,5.3,5],[13,-27,5,5,7.85,1],[-10,-14,5.3,4,7.4,3],[-6,-12,1.75,3,4.96,5],[-14,-25,6,4,8,4],[-2,-34,2.1,2.8,4.99,6],[4,-35,1.02,1.92,6.31,5],[6,-34,.9,1.2,5,1],[6.7,-2,2.49,2.23,2,2]])mesa(...args)
 }

 if(i===2){
  const lake=new T.Mesh(new T.PlaneGeometry(154,114).rotateX(-PI/2),new T.MeshStandardMaterial({color:'#58a6b4',roughness:.38}))
  lake.position.set(0,-.4,-37);scene.add(lake)
  const glint=new T.SphereGeometry(1,8,5)
  for(let k=0;k<130;k++){
   const x=rnd()*14-7,z=-rnd()*13+2
   if(height(x,z)<-.46)part(glint,k%4?'#96d2d0':'#e4e8c9',x,-.394,z,.08+.34*rnd(),.005,.019,0,rnd()*.06,0,'lit')
  }
  const bark=new T.CylinderGeometry(.032,.091,1,8)
  const canopies=[]
  for(let j=0;j<4;j++){
   const geo=new T.SphereGeometry(1,14,10),p=geo.attributes.position,at=[]
   for(let k=0;k<p.count;k++){
    const x=p.getX(k),y=p.getY(k),z=p.getZ(k),h=1+.067*cos(4*x+3*z)*cos(5*y+j)+.043*sin(7*z+y)
    p.setXYZ(k,x*h,y*h,z*h);at.push(.45+.66*smooth(y,-.6,.62))
   }
   canopies.push(shade(geo,at))
  }
  function oak(x,z,size,key){
   const y=height(x,z)
   if(y<-.35)return
   cast(x,z,.58*size,1.35*size,'rgba(12,40,31,.56)')
   part(bark,'#503a2c',x,y+size*.44,z,size,size,size,0,0,.075)
   for(let l of [-1,1])part(bark,'#634433',x+l*.18*size,y+.65*size,z,size*.55,size*.56,size*.55,0,0,-l*.84)
   const colors=key%2?['#42804a','#6e9f43','#65953c','#347345']:['#71913d','#92b444','#588445','#568640']
   const pieces=[[0,1.3,0,.55,.67],[-.39,1.08,0,.34,.42],[.32,.99,.14,.39,.45],[-.14,.94,.29,.26,.35]]
   for(const [l,[a,b,c,r,h]] of pieces.entries())part(canopies[l],colors[l],x+a*size,y+b*size,z+c*size,size*r,size*h,size*r,0,key,-.28*a)
  }
  for(const [j,args] of [[5.52,-6.9,1.65],[7.75,-6.6,.89],[8.36,-8.7,1.24],[9.84,-8.3,.79],[-4.93,-4,1.2],[-7,-6,.89],[-6.21,-6,.6]].entries())oak(...args,j+1)
  for(let k=0;k<42;k++){
   const x=(k%2?1:-1)*(2+rnd()*15),z=-11-rnd()*10
   oak(x,z,.25+rnd()*.74,k)
  }
  // Slender curved blades in swaying groups with occasional seed heads.
  const blade=new T.PlaneGeometry(1,1,1,2)
  for(let n=0;n<6;n++){
   const y=1-Math.floor(n/2)*.5
   blade.attributes.position.setXYZ(n,(n%2-.5)*(.15-.148*y)+.33*y*y,y,0)
   blade.attributes.normal.setXYZ(n,-.26,.93,-.23)
  }
  shade(blade,[1.15,1.15,.92,.92,.42,.42])
  for(let k=0;k<4910;k++){
   const x=rnd()*12-6,z=3-rnd()*6.5
   const y=height(x,z),bend=sin(1.74*x+z*.76)
   if(y<-.36||bend+.42*sin(x*6-z*4)<-.42)continue
   const h=.05+rnd()*.124
   const co=['#7eaa42','#97be50','#56824e','#b2ca55'][k%4]
   part(blade,co,x,y-.024,z,h,h,h,0,rnd()*1.3,-.21*bend)
   if(k%47===0)part(glint,'#ffefc1',x+h*.27,y+h,z,.025,.019,.024,0,0,0,'lit')
  }
 }

 // Wind-sculpted banks have one continuous silhouette with lobes cut into their crests.
 if([1,4,5].includes(i)){
  function bank(x,y,z,w,h,d,index,tilt=0){
   const geo=new T.SphereGeometry(1,72,36),p=geo.attributes.position,at=[]
   for(let k=0;k<p.count;k++){
    const a=p.getX(k),b=p.getY(k),c=p.getZ(k)
    const t=a*6.55+b*.71+c*2.7+index
    const lobes=.5+.5*cos(t+.31*cos(t*.59+c*2.16))
    const tufts=.73+.34*Math.sqrt(.018+lobes)+.084*cos(4.5*c-1.3*a)+.061*sin(t*1.87+c*2.66)
    const lip=1+.055*sin(b*9+index+a*6)+.039*cos(t*.86+b*5)
    const sweep=.27*b+.04*c+.05*sin(index+b*5+c)
    p.setXYZ(k,(a+sweep)*lip,b*tufts+.048*a+.045*c+.035*cos(a*13+c*6),c*lip)
    at.push((.61+.48*smooth(b,-.52,.8))*(.57+.43*tufts))
   }
   geo.computeVertexNormals()
   // Average the duplicated meridian and poles of the parameterized cloud.
   const n=geo.attributes.normal,v=new T.Vector3(),u=new T.Vector3()
   for(let l=0;l<=36;l++){
    const start=l*73,step=(l===0||l===36)?1:72
    v.set(0,0,0)
    for(let k=0;k<=72;k+=step)v.add(u.fromBufferAttribute(n,start+k))
    v.normalize()
    for(let k=0;k<=72;k+=step)n.setXYZ(start+k,v.x,v.y,v.z)
   }
   const palette=i===4?['#497fc7','#81c6e6','#b7edff','#324f92']:i===1?['#f8c093','#ffdda1','#fff1c8','#e2a280']:['#e88857','#ffcf8f','#ffe2b0','#df8a5b']
   part(shade(geo,at),palette[index%4],x,y,z,w,h,d,0,tilt,0,'wisp')
  }
  for(let k=0;k<16;k++){
   const x=-51+7*k,z=-42-rnd()*15
   bank(x,(i===5?-.1:1.6)+rnd()*1.3,z,8+rnd()*6,1.4+rnd()*1.95,5,k,.18*sin(k))
  }
  if(i===4){
   for(const args of [[12,2.8,-24,10,4.5,7,1],[17,3.6,-20,7,4.8,6,2],[10,2,-15,6,3.9,4,0],[11,1.34,-11,5,2.51,4.8,1],[15,4.3,-16,6,4,5,1],[7.7,.1,-10,5.8,2.74,4.65,0],[8,-.3,-7,4,1.3,3,3],[-12,-1.5,-19,9,4.2,6,0],[-5,-.81,-25,8,2.56,6,1],[.4,1.62,-32,7,2.47,5,2],[-2,-3.4,-6,8,3.6,4,3],[4.4,-2.4,-4,4,2.34,2.5,0],[8.3,-1.68,-5,4,2.1,3,3]])bank(...args)
  }else if(i===1){
   for(const args of [[13,1,-27,9,3.17,8,1],[21,1.5,-24,11,4.66,7,2],[3,.68,-30,8,1.85,6,1],[-9,.38,-21,10,3.3,6,2],[0,-1.45,-16,6,2.95,5,1],[9,-2.2,-13,6,1.7,5,0],[6,-3.55,-11,6,2.32,5,1],[12,-1,-11,5,2.3,5,1],[8,-1.7,-4,5,1.6,4,3],[-6,-1.82,-8,6,2.3,5,0],[2,-2.73,-3,4,1.48,4,1],[5,-1.36,-.4,3,1.4,2,0]])bank(...args)
  }else{
   for(const args of [[11,-1.3,-34,12,2.18,6,1],[-5,-1.2,-35,11,2.42,6,2],[23,.42,-24,7,2,5,3],[18,.2,-19,5,2.47,5,1],[16,-1.5,-12,4,1.55,7,0],[-15,-2.1,-17,8,2.5,7,3],[0,-1.5,-3,4,1.39,3,1],[6,-1.67,-3,5,1.3,3,2],[11,-.64,-4,6,2,4,1]])bank(...args)
  }
 }

 if(i===1){
  const pearl='#fff0d3',bronze='#9e542b',brass='#e1a050',night='#352839',walnut='#643927',glow='#ffd57a'
  const ox=5.81,oz=-10.8
  function disc(top,base,h,y,c,finish='chalk'){
   part(new T.CylinderGeometry(top,base,h,88),c,ox,y,oz,1,1,1,0,0,0,finish)
  }
  function rail(r,t,y,c,finish='alloy'){
   part(new T.TorusGeometry(r,t,8,92),c,ox,y,oz,1,1,1,PI/2,0,0,finish)
  }
  const post=new T.CylinderGeometry(1,1,1,9),box=new T.BoxGeometry(),tip=new T.SphereGeometry(1,9,7)
  function radial(obj,count,r,y,w,h,d,c,ang=0,finish='chalk',offset=0){
   for(let k=0;k<count;k++){
    const t=k*tau/count+offset
    part(obj,c,ox+r*sin(t),y,oz+r*cos(t),w,h,d,ang,t,0,finish)
   }
  }
  // Inverted truss under the bell, with three luminous navigation bands.
  disc(.79,.22,.38,-.02,walnut);disc(.9,.87,.24,.25,night)
  rail(.89,.031,.23,glow,'lit')
  disc(1.76,.86,.42,.52,bronze,'alloy');disc(2.92,1.71,.48,.95,walnut)
  radial(box,18,2.13,.89,.14,1.87,.17,brass,1.17,'alloy')
  disc(3.54,2.81,.24,1.28,bronze,'alloy');disc(3.64,3.53,.23,1.5,pearl)
  rail(3.57,.067,1.41,walnut);rail(3.65,.042,1.61,brass)
  disc(3.6,3.62,.06,1.64,'#b98155')
  for(const r of [2.51,2.96,3.36])rail(r,.019,1.67,walnut)
  radial(post,36,3.47,1.92,.024,.5,.024,bronze)
  rail(3.47,.028,2.16,brass);rail(3.47,.012,1.96,bronze)
  radial(tip,9,3.47,2.21,.05,.07,.05,glow,0,'lit')
  // Recessed lantern gallery around the drum
  disc(2.02,2.45,.22,1.78,night);disc(1.94,2.13,.34,2.04,pearl)
  rail(2.06,.051,2.12,bronze)
  disc(1.91,1.91,.81,2.59,night)
  radial(box,28,1.903,2.57,.244,.47,.056,'#ffbd56',0,'lit')
  radial(box,28,1.939,2.57,.021,.56,.061,walnut)
  radial(box,28,1.942,2.57,.089,.73,.107,brass,0,'alloy',PI/28)
  rail(1.94,.028,2.7,walnut);rail(1.949,.036,2.3,bronze)
  disc(2.07,2.04,.14,2.97,bronze);rail(2.07,.07,3.04,pearl)
  // Ribbed rotating copper-framed dome with a central shutter slot
  const arc=2.96
  for(const start of [-arc/2+PI/2,-arc/2-PI/2]){
   part(new T.SphereGeometry(1,40,26,start,arc,0,PI/2),pearl,ox,3.03,oz,1.99,1.86,1.99)
  }
  part(new T.SphereGeometry(1,44,22,0,tau,0,PI/2),night,ox,3.035,oz,1.908,1.8,1.908)
  for(let k=0;k<12;k++){
   const angle=k*PI/6+.091
   part(new T.TorusGeometry(1,.011,7,28,PI/2),k%3?'#dca66d':bronze,ox,3.05,oz,1.99,1.86,1.99,0,-angle,0,'alloy')
  }
  rail(1.989,.052,3.19,brass)
  // Barrel, eyepiece, sunshade, and coated lens
  function scope(offset,top,bottom,h,c,finish='alloy'){
   const axis=.60
   part(new T.CylinderGeometry(top,bottom,h,48),c,ox+sin(axis)*offset,3.16+cos(axis)*offset,oz+.21,1,1,1,0,0,-axis,finish)
  }
  scope(2.02,.414,.52,.86,walnut);scope(2.4,.42,.46,.13,brass)
  scope(2.89,.294,.37,.94,pearl);scope(2.65,.352,.364,.07,bronze);scope(3.19,.342,.313,.11,bronze)
  scope(3.53,.41,.315,.59,night);scope(3.8,.433,.424,.124,brass)
  scope(3.866,.346,.359,.027,night);scope(3.885,.252,.252,.022,'#4d897e')
 }
 bake()
 return {scene,camera,frame(aspect,f,air){
  scene.fog.far=[73,55,57,62,54,65][i]/(.74+.65*air)
  camera.aspect=aspect;camera.updateProjectionMatrix()
  const up=(1-f)**2,pan=sat((1.42-aspect)/.84)
  camera.position.set(3*up,[2.8,4.25,3.25,2.51,5.25,10][i]+16*up,8+8*up)
  camera.rotation.set(-.39*up+[.022,-.035,-.076,-.012,-.15,-.412][i]-.012*pan,.04*up-.303*pan,-.078*up,'YXZ')
  sky.position.copy(camera.position)
 }}
}

