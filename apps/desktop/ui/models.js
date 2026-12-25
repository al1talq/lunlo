import * as T from './three.module.min.js'
import {continents} from './earth.js'
const V=T.Vector3
const bowls=[
 [-.438,.357,.242,.068],[.19,.41,.169,.051],[.52,.41,.11,.036],[.305,-.29,.212,.069],
 [-.84,.034,.065,.02],[-.79,-.076,.041,.011],[-.52,-.69,.103,.029],[.06,.89,.087,.022],
 [.79,-.1,.069,.014],[-.08,-.895,.087,.023],[-.128,.235,.035,.006],[-.163,.156,.017,.0035],
 [.068,-.47,.036,.01],[.141,-.526,.021,.004],[.55,-.63,.056,.013],[-.57,.665,.05,.015]
]
const pits=bowls.map(([x,y,r,d],i)=>({n:new V(x,y,Math.sqrt(1-x*x-y*y)),r,d,i}))
for(let i=0;i<10;i++)pits.push({n:new V(Math.cos(i*2.4),Math.sin(i*2.4),-.38-i*.21).normalize(),r:.11+.095*Math.sin(i+1)**2,d:.035,i})
const peak=t=>Math.exp(-t*t)
function sculpt(mars){
 const W=mars?352:464,H=W/2
 const g=new T.SphereGeometry(1,W,H),p=g.attributes.position,v=new V(),ao=[]
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).normalize()
  const {x,y,z}=v
  let h=.002*Math.sin(7*x+2*y)*Math.cos(6*y-2*z),a=1
  h+=.00094*Math.cos(17*x-5*y+4*z)*Math.sin(27*y+6*x)+.00145*Math.cos(18*z+6*x)*Math.sin(14*y+2*z)
  for(const c of pits){
   if(mars&&[0,1,3,10,11,12,13].includes(c.i))continue
   const r2=2-2*v.dot(c.n)
   if(r2>c.r*c.r*2.45)continue
   const u=Math.sqrt(Math.max(0,r2))/c.r*(1+.023*Math.sin(12*x+16*y+c.i)+.018*Math.cos(18*z+c.i)+.012*Math.cos(25*z-24*x))
   const width=.088+.029*Math.min(1,.055/c.r)
   const lip=peak((u-.968)/width)
   const floor=1/(1+(u/.746)**6)
   h+=c.d*(.246*lip-.84*floor+.078*peak((u-1.055)/.207)+.044*peak(u/.22))
   a+=.045*lip-.105*floor-.072*peak((u-.60)/.21)-.051*peak((u-1.136)/.135)
  }
  if(mars){
   const canyon=y+.088-.085*Math.sin(5*x+z)-.03*Math.cos(11*x-4*z)-.009*Math.sin(38*x)
   const t=Math.abs(canyon)*(.8+2.9*x*x)
   const extent=Math.exp(-9*(x+.084)**4),spur=y+.194+.36*x-.026*Math.cos(23*x-4*z)
   h+=extent*(.01*peak((t-.066)/.022)-.033*peak(t/.046)-.013*peak(t/.019))+.007*Math.sin(14*y+4*x)*Math.cos(12*z)
   h-=.017*peak(spur/.022)*peak((x-.019)/.21)
   a-=.21*peak(t/.042)*extent
  }
  p.setXYZ(i,x*(1+h),y*(1+h),z*(1+h));ao.push(a)
 }
 g.setAttribute('ao',new T.Float32BufferAttribute(ao,1))
 g.computeVertexNormals()
 const n=g.attributes.normal
 for(let j=0;j<=H;j++){
  const i=j*(W+1)
  v.fromBufferAttribute(n,i).add(new V().fromBufferAttribute(n,i+W)).normalize()
  for(const k of [i,i+W])n.setXYZ(k,v.x,v.y,v.z)
 }
 for(let j=0;j<=W;j++){n.setXYZ(j,0,1,0);n.setXYZ(j+H*(W+1),0,-1,0)}
 return g
}
const vertex=`
attribute float ao;
varying vec3 N,P,D,B,H;
varying float A;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 N=normalize(mat3(modelMatrix)*normal);
 B=normalize(mat3(modelMatrix)*vec3(0,1,0));
 H=mat3(modelMatrix)*position/length(modelMatrix[0].xyz);
 D=cameraPosition-w.xyz;P=position;
 A=ao;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const common=`
varying vec3 N,P,D,B,H;
varying float A;
uniform float hover,clock;
vec3 key=normalize(vec3(-.97,.71,.13));
float rings(float r){
 float aa=min(.035,fwidth(r)*.63)+.001;
 float inner=smoothstep(1.152,1.23,r)*(1.-smoothstep(1.305,1.32,r))*.28;
 float mid=smoothstep(1.325-aa,1.33+aa,r)*(1.-smoothstep(1.791-aa,1.795+aa,r));
 float outer=smoothstep(1.84-aa,1.845+aa,r)*(1.-smoothstep(2.116-aa,2.12+aa,r));
 float edge=smoothstep(2.145-aa,2.15+aa,r)*(1.-smoothstep(2.163-aa,2.18+aa,r));
 float density=inner+mid*(.86-.08*sin(r*14.)+.061*cos(r*58.))+outer*(.63+.105*cos(r*41.))+edge*.47;
 float footprint=fwidth(r);
 float fine=.06*sin(168.*r)*(1.-smoothstep(.009,.018,footprint))
           +.045*cos(377.*r)*(1.-smoothstep(.003,.008,footprint))
           +.029*sin(581.*r)*(1.-smoothstep(.002,.005,footprint));
 float gaps=smoothstep(.006-aa,.011+aa,abs(r-1.97))*(.56+.44*smoothstep(.001-aa,.007+aa,abs(r-1.473)));
 return clamp(density*(1.+fine)*gaps,0.,.99);
}
`
const shader=common+`
uniform sampler2D coast;
uniform mat4 modelMatrix;
#ifdef Moon
uniform vec4 pit[16];
uniform float depth[16];
float bell(float x){return exp(-x*x);}
void wall(vec3 p,inout vec3 n,inout float ao){
 for(int i=0;i<16;i++){
  vec4 c=pit[i];vec3 delta=p-c.xyz;float dist2=dot(delta,delta);
  if(dist2>c.w*c.w*1.80)continue;
  float r=sqrt(dist2),id=float(i);
  float f=1.+.023*sin(12.*p.x+16.*p.y+id)+.018*cos(18.*p.z+id)+.012*cos(25.*p.z-24.*p.x);
  float u=r/c.w*f,width=.088+.029*min(1.,.055/c.w);
  float lip=bell((u-.968)/width),hollow=1./(1.+pow(u/.746,6.));
  float slope=-.492*(u-.968)/(width*width)*lip+5.04*hollow*(1.-hollow)/max(.001,u)-.156*(u-1.055)/.04285*bell((u-1.055)/.207)-.088*u/.0484*bell(u/.22);
  vec3 t=normalize(delta-p*dot(delta,p));
  float mask=1.-smoothstep(1.16,1.34,u);
  vec3 smoothNormal=normalize(p-t*(depth[i]/c.w)*slope*f);
  n=normalize(mix(n,normalize(mat3(modelMatrix)*smoothNormal),mask));
  ao=mix(ao,1.+.069*lip+.052*bell((u-.964)/.038)-.105*hollow-.072*bell((u-.6)/.21)-.051*bell((u-1.136)/.135),mask);
 }
}
#endif

float dust(vec3 p){
 vec3 ij=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 vec4 uv=dot(ij,vec3(1.,57.,113.))+vec4(0.,1.,57.,58.);
 vec4 m=mix(fract(sin(uv)*4317.31),fract(sin(uv+113.)*4317.31),t.z);
 return mix(mix(m.x,m.y,t.x),mix(m.z,m.w,t.x),t.y)-.5;
}
float cloud(vec3 p){
 float flow=14.*p.y+1.4*sin(p.z*6.+p.x*2.)+.68*sin(5.*p.x+8.*p.y);
 float field=sin(flow)+.64*cos(8.*p.x+6.*p.z)+.4*sin(2.45*flow+10.*p.x)+.24*cos(35.*p.z-17.*p.y);
 float bank=field+.91*dust(p*18.)+.69*dust(p*39.)+.43*dust(p*77.)+.23*dust(p*171.);
 return smoothstep(1.02,1.29,bank)*.54+.46*smoothstep(.38,1.5,bank);
}
void main(){
 vec3 p=normalize(P),n=normalize(N),v=normalize(D);
 float y=p.y,x=p.x,z=p.z;
 vec3 base=vec3(.87,.92,.95);
 float occlusion=1.;
 #ifdef Moon
 occlusion=A;
 wall(p,n,occlusion);
 float grit=dust(p*191.)*.027+dust(p*62.)*.027+dust(p*23.)*.031+dust(p*10.)*.033;
 float stone=dust(p*6.)+.44*dust(p*19.)+.23*dust(p*41.);
 base+=grit-.081*smoothstep(.04,.48,stone);
 #endif
 #ifdef Saturn
 key=normalize(vec3(-.91,.175,.36));
 float q=y+.013*sin(4.*z+5.*y)+.009*cos(7.*x+3.*y)+.003*sin(14.*x+8.*z);
 float mottling=.012*dust(54.*p)+.036*dust(21.*p);
 q+=.0023*dust(p*19.)+.0009*sin(18.*x+31.*y);
 float layer=mottling+.561+.15*sin(q*9.)+.132*cos(q*32.)+.163*sin(q*16.+1.);
 layer+=.10*tanh(3.8*sin(29.*q+z))+.05*sin(87.*q+.2*sin(12.*x))+.046*cos(q*132.)+.011*cos(236.*q);
 base=mix(vec3(.76,.4,.216),vec3(1.,.949,.789),layer);
 float h=dot(H,B),s=dot(key,B);
 occlusion-=.11*exp(-13.*abs(h));
 if(h*s<0.)occlusion-=.58*rings(length(H-key*h/s));
 #endif
 #ifdef Earth
 vec2 uv=vec2(.514+atan(x,z)/6.283185,.5+asin(clamp(y,-1.,1.))/3.14159);
 float land=texture2D(coast,uv).r;
 float low=texture2D(coast,uv+vec2(-.002,.005)).r, high=texture2D(coast,uv+vec2(.001,-.003)).r;
 float ridge=.36+.18*y+.15*sin(12.*x+13.*y)+.35*dust(8.*p)+.22*dust(25.*p);
 vec3 green=mix(vec3(.20,.52,.34),vec3(.77,.845,.47),ridge);
 vec3 sea=mix(vec3(.048,.254,.525),vec3(.146,.55,.81),.7-.23*y+.28*dust(p*4.));
 base=mix(sea,green,land)+.22*(high-low)+.15*vec3(.18,.85,1.)*low*(1.-land);
 base=mix(base,vec3(.96,.98,1.),smoothstep(.865,.911,abs(y)+.103*dust(p*22.)));
 float a=clock*.013;
 vec3 drift=vec3(cos(a)*x+sin(a)*z,y,z*cos(a)-x*sin(a));
 base*=1.-.148*cloud(drift+vec3(-.013,.017,0.));
 base=mix(base,vec3(.96,.99,1.),.91*cloud(drift));
 base+=vec3(.12,.23,.24)*pow(1.-max(0.,dot(n,v)),4.);
 #endif
 #ifdef Mars
 float rock=dust(p*8.)+.45*dust(p*18.)+.23*dust(p*49.);
 float rust=sin(6.*x+2.*z)+.45*sin(15.*y+4.*x)+cos(7.*z+8.*y)+rock*.76;
 float canyon=y+.088-.085*sin(5.*x+z)-.03*cos(11.*x-4.*z)-.009*sin(38.*x);
 float t=abs(canyon)*(.8+2.9*x*x);
 base=mix(vec3(.66,.237,.128),vec3(1.,.655,.423),smoothstep(-1.6,1.63,rust))+.068*rock;
 base+=.023*smoothstep(.36,.69,sin(18.*rust+9.*rock));
 float extent=exp(-9.*pow(abs(x+.084),4.));
 base*=1.-.38*(1.-smoothstep(.016,.054,t+.013*rock))*extent;
 base+=extent*.069*exp(-pow(abs(t-.072)*65.,2.));
 occlusion=A;
 #endif
 #ifdef Neptune
 vec2 a=vec2(.54*(x-.19),y+.206);
 float r=length(a),j=3.73*exp(-r*r*68.)*smoothstep(0.,.6,z);
 float q=y+.057*sin(3.*x+2.*z)+.013*cos(13.*z+9.*x)+.007*dust(p*13.)+dot(a,vec2(sin(j),cos(j)-1.));
 float current=.44+.16*sin(q*17.)+.15*cos(31.*q+6.*z)+.18*sin(q*6.+x)+.055*cos(70.*q+cos(x*11.));
 current+=.060*tanh(7.*sin(q*42.+x*2.))+.03*sin(172.*q+x*6.)+.018*sin(q*273.+z*4.);
 base=mix(vec3(.037,.10,.377),vec3(.35,.73,.988),current);
 base=mix(base,vec3(.05,.18,.418)+.067*sin(atan(a.y,a.x)*2.+r*119.),(1.-smoothstep(.036,.098,r))*smoothstep(.2,.63,z));
 base+=vec3(.16,.32,.32)*exp(-pow(abs(r-.091+.012*sin(atan(a.y,a.x)+r*33.))*89.,2.))*max(z,0.);
 #endif
 #ifdef Jupiter
 vec2 d=vec2((x-.13)*.54,y+.23);
 float r=length(d),angle=atan(d.y,d.x);
 float t=3.*exp(-r*r*23.)*smoothstep(0.,.6,z);
 float q=y+.044*sin(5.*x+2.*z)+.013*cos(12.*x+14.*y)+dot(vec2(sin(t),cos(t)-1.),d);
 vec2 a=vec2(.74*(x+.34),y-.28);
 float whirl=2.9*exp(-dot(a,a)*74.)*smoothstep(.2,.7,z);
 q+=dot(a,vec2(sin(whirl),cos(whirl)-1.))+.009*dust(19.*p)+.004*dust(44.*p);
 float bands=.6+.18*sin(14.*q)+.17*cos(32.*q+3.*x)+.085*sin(q*71.+2.*z)+.035*cos(114.*q)+.06*tanh(5.*sin(27.*q-1.))+.022*sin(223.*q);
 base=mix(vec3(.593,.224,.14),vec3(1.,.949,.802),bands);
 float spiral=angle*2.+r*102.+.44*sin(angle*3.+r*64.)+.24*dust(p*34.);
 vec3 spot=vec3(.81,.33,.19)+.069*sin(spiral)+.029*sin(spiral*3.)+.08*cos(r*77.-angle)-.193*exp(-r*r*870.);
 base=mix(base,spot,(1.-smoothstep(.115,.151,r))*smoothstep(.2,.63,z));
 base+=vec3(.08,.11,.09)*exp(-pow(abs(r-.153)*92.,2.))*max(0.,z);
 #endif
 #if defined(Jupiter)||defined(Mars)
 base+=.014*dust(p*117.);
 #endif
 float raw=dot(key,n);
 float soft=smoothstep(-.98,1.22,raw);
 vec3 diffuse=mix(vec3(.235,.355,.494),vec3(1.075,1.042,1.008),pow(soft,.76));
 float edge=pow(1.-max(0.,dot(n,v)),3.);
 vec3 bounce=vec3(.015,.239,.275)*pow(max(0.,dot(n,normalize(vec3(1.,-.35,-.12)))),2.);
 float sheen=.048*pow(max(0.,dot(normalize(v+key),n)),16.);
 #ifdef Moon
 diffuse=mix(vec3(.127,.252,.41),vec3(1.09,1.046,1.01),pow(smoothstep(-.76,1.145,raw),.74));
 bounce*=1.08;
 bounce+=vec3(.052,.079,.066)*pow(max(0.,dot(normalize(H),normalize(vec3(.92,-.26,.21)))),19.);
 diffuse+=vec3(.026,.048,.048)*(1.-soft);
 sheen+=.015*pow(max(0.,dot(normalize(v+key),n)),9.)*(1.+grit*14.);
 #endif
 #ifdef Saturn
 bounce*=.41;
 diffuse=mix(vec3(.33,.29,.31),vec3(1.095,1.037,1.014),smoothstep(-.61,1.09,raw));
 #endif
 #if defined(Mars)||defined(Jupiter)
 bounce*=.26;
 diffuse=mix(vec3(.34,.27,.34),vec3(1.12,1.047,1.02),smoothstep(-.78,1.05,raw));
 #endif
 #ifdef Neptune
 diffuse*=.6+.46*smoothstep(-.65,.78,raw);
 bounce*=.49;
 bounce+=vec3(.22,.45,.48)*pow(1.-clamp(dot(n,v),0.,1.),1.6)*smoothstep(.05,.56,raw);
 #endif
 float incidence=dot(normalize(H),key);
 float night=1.-smoothstep(-.38,.42,incidence);
 diffuse*=mix(vec3(1.03),vec3(.42,.53,.67),night);
 bounce*=.68;
 float rim=pow(clamp(1.-dot(n,v),0.,1.),2.7);
 vec3 c=(base*diffuse+bounce+sheen)*occlusion+edge*vec3(.044,.078,.128);
 c+=rim*smoothstep(.16,.93,incidence)*vec3(.38,.425,.49);
 c+=.07*hover*(.42+edge);
 c=min(c,vec3(.84))+.15*(1.-exp(-max(vec3(0),c-.84)/.15));
 gl_FragColor=vec4(c,1.);
}`
export function planet(name){
 const group=new T.Group(),u={clock:{value:0},hover:{value:0}}
 const geo=['Moon','Mars'].includes(name)?sculpt(name==='Mars'):new T.SphereGeometry(1,144,96)
 if(name==='Moon'){
  u.pit={value:pits.slice(0,16).map(c=>new T.Vector4(c.n.x,c.n.y,c.n.z,c.r))}
  u.depth={value:bowls.map(c=>c[3])}
 }
 if(name==='Earth')u.coast={value:continents()}
 const ball=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,defines:{[name]:1},vertexShader:vertex,fragmentShader:shader}))
 group.add(ball)
 if(name==='Mars')group.rotation.z=.39
 if(name==='Saturn'){
  group.rotation.order='ZXY';group.rotation.z=.31;group.rotation.x=.285
  const ring=new T.Mesh(new T.RingGeometry(1.151,2.21,512).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:u,vertexShader:vertex,side:T.DoubleSide,transparent:true,depthWrite:false,fragmentShader:common+`
  void main(){
   key=normalize(vec3(-.91,.175,.36));
   float r=length(H),a=rings(r);
   float rim=exp(-pow(abs(r-1.782)*172.,2.))+.62*exp(-pow(abs(r-2.104)*115.,2.));
   float shadow=mix(.24,1.,smoothstep(.87,1.09,length(cross(H,key)))+step(0.,dot(H,key))*.04);
   if(dot(H,key)>0.)shadow=1.;
   gl_FragColor=vec4(shadow*(.90+.13*rim+.09*cos(17.*r)+.06*cos(68.*r))*mix(vec3(.70,.45,.24),vec3(1.,.925,.76),a),a);
  }`}))
  group.add(ring)
 }
 group.userData.tick=(time,hover)=>{u.clock.value=time;u.hover.value=hover;ball.rotation.y=time*.008+(name==='Earth'?.22:0)}
 return group
}
