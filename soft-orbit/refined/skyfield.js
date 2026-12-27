import * as T from './three.module.min.js'

// Light grazes the limb, with a much broader and fainter band of distant dust.
export function skyfield(scene){
 const uniforms={aspect:{value:1},sun:{value:new T.Vector2()},pan:{value:new T.Vector2()},amount:{value:0}}
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,depthTest:false,uniforms,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
  fragmentShader:`varying vec2 v;uniform vec2 sun,pan;uniform float aspect,amount;
  float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float noise(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
   return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
  void main(){
   vec2 uv=(v-.5)*vec2(aspect,1.);
   vec2 p=uv+pan;
   float band=p.y-.39*p.x+.027;
   vec2 q=vec2(p.x,band*2.1)*5.;
   float dust=.49*noise(q)+.25*noise(q*2.76)+.15*noise(q*7.)+.075*noise(q*17.)+.03*noise(q*45.);
   float grain=hash(floor(p*1350.));
   float plume=exp(-16.*abs(band+.085*(dust-.5)))*smoothstep(.18,.82,dust)*(.75+.48*grain);
   vec3 c=mix(vec3(.038,.095,.178),vec3(.006,.015,.038),v.y);
   c+=vec3(.072,.126,.21)*plume+vec3(.017,.028,.046)*dust;
   c+=vec3(.37,.48,.58)*smoothstep(.997,1.,grain)*(.22+plume);
   vec2 l=uv-sun;
   float r=length(l);
   c+=amount*(vec3(.52,.56,.65)*exp(-6.6*r)+vec3(.96,.65,.37)*exp(-30.*r)+vec3(1.,.91,.77)*exp(-112.*r));
   gl_FragColor=vec4(c,1.);
  }`
 }))
 sky.frustumCulled=false;sky.renderOrder=-900;scene.add(sky)
 const local=new T.Vector3()
 const belt=new T.Group();scene.add(belt)
 let seed=2304
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const rock=new T.IcosahedronGeometry(1,2)
 const pos=rock.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const r=.85+.095*Math.sin(4*x+6*y)*Math.cos(5*z+x)+.07*Math.sin(8*z+3*y)
  pos.setXYZ(i,x*r,y*r*.81,z*r*.72)
 }
 rock.computeVertexNormals()
 const rockMat=new T.ShaderMaterial({transparent:true,uniforms:{alpha:{value:1}},
 vertexShader:`varying vec3 N;void main(){N=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 N;uniform float alpha;void main(){float d=max(0.,dot(normalize(N),normalize(vec3(-.68,.79,.15))));gl_FragColor=vec4(mix(vec3(.065,.104,.165),vec3(.77,.8,.83),pow(d,1.8)),alpha);}`})
 const rocks=new T.InstancedMesh(rock,rockMat,122)
 const o=new T.Object3D()
 for(let i=0;i<122;i++){
  const f=rand(),spread=.03+.09*f
  const x=-.31+.635*f,y=-.18-.235*f-.039*Math.sin(f*3.8)
  const z=1.14-f*.84+rand()*.08
  o.position.set((x+(rand()-.5)*spread)*z*3.35-.84*(1-z),(y+(rand()-.5)*spread)*z*3.35,(1-z)*4)
  o.rotation.set(rand()*6,rand()*6,rand()*6)
  o.scale.setScalar((.0023+Math.pow(rand(),4)*.021)*z*(i%17===0?2:1))
  o.updateMatrix();rocks.setMatrixAt(i,o.matrix)
 }
 belt.add(rocks)
 return {update(camera,body,level,t){
  const u=uniforms,aspect=camera.aspect
  u.aspect.value=aspect;u.pan.value.set(camera.position.x*.011,camera.position.y*.008)
  local.copy(body.position).applyMatrix4(camera.matrixWorldInverse)
  const depth=Math.max(.1,-local.z),r=body.scale.x/depth
  const shift=1/Math.max(.1,1-r*r)
  u.sun.value.set(1.207*(local.x/depth*shift-.858*r*Math.sqrt(shift)),1.207*(local.y/depth*shift+.487*r*Math.sqrt(shift)))
  u.amount.value=level
  belt.visible=level>.002&&aspect>1.1
  belt.position.copy(body.position);belt.scale.setScalar(body.scale.x)
  belt.rotation.z=.038*Math.sin(t*.07)+.056
  rockMat.uniforms.alpha.value=.89*level
 }}
}

