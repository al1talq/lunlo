export const planets=['Moon','Saturn','Earth','Mars','Neptune','Jupiter']
export const storage='lunlo-soft-orbit-refined'
if(!localStorage.getItem(storage+'-initialized')){
 if(!localStorage.getItem(storage)&&localStorage.getItem('lunlo-soft-orbit-1'))localStorage.setItem(storage,localStorage.getItem('lunlo-soft-orbit-1'))
 localStorage.setItem(storage+'-initialized','1')
}
const blankSpace=()=>({name:'',task:'',resources:[],note:'',minutes:25,light:.55,air:.4})
export function initial(){
 return {page:'welcome',pc:'Study PC',phone:'iPhone',online:true,paired:false,pairId:0,ext:true,profile:'Edge · Study',web:true,protect:true,cleanup:false,offset:0,
 spaces:planets.map(blankSpace),spaceVersion:2,
 local:{},mode:'orbit',index:0,rev:0,ack:0,lastSync:0,empty:true,expiry:0,sequence:0,run:null,events:{},motion:false,contrast:false,large:false}
}
export const s=JSON.parse(localStorage.getItem(storage)||'null')||initial()
// Upgrade untouched fixtures once. Leave edited spaces and active runs intact.
function clearExamples(){
 if(s.spaceVersion===2||s.run)return
 const fixtures=[
  ['Chemistry','Review chemical bonds',['Chemistry notes','Bond review','Practice worksheet']],
  ['Calculus','Practice integration by parts',['Calculus notes','Graphing calculator']],
  ['English','Outline the opening chapter',['Essay draft']],
  ['Physics','Solve the momentum exercises',['Physics notes']],
  ['Computer Science','Implement binary search',['Code editor']]
 ]
 s.spaces=s.spaces.map((sp,i)=>{
  if(!fixtures[i]||sp.custom||sp.note)return sp
  const [name,task,labels]=fixtures[i]
  if(sp.name!==name||sp.task!==task||sp.minutes!==[25,30,20,25,25][i]||sp.light!==.55||sp.air!==.4)return sp
  const unchanged=sp.resources.length===labels.length&&sp.resources.every((o,j)=>
   o.id===i+'-'+j&&!s.local[o.id]&&(o.title===labels[j]||(i===0&&j===1&&o.title==='Learning portal'&&o.url==='https://learn.example.org/chemistry')))
  return unchanged?blankSpace():sp
 })
 if(!s.spaces.some(sp=>sp.name)){s.index=0;s.mode='orbit';s.restart=false}
 if(s.blocks?.some(b=>b.i>=0&&!s.spaces[b.i].name)||s.remote?.some(b=>b.i>=0&&!s.spaces[b.i].name)){
  Object.assign(s,{remote:null,blocks:null,empty:true,ack:0,rev:0,lastSync:0,expiry:0})
 }
 s.spaceVersion=2
}
clearExamples()
export const save=()=>localStorage.setItem(storage,JSON.stringify(s))
export const now=()=>Date.now()+s.offset
export const age=t=>Math.max(0,Math.floor((now()-t)/60000))
export function plan(){
 const date=new Date(now());date.setHours(24,0,0,0)
 if(!s.expiry||s.expiry<=now())s.expiry=+date
 const selected=s.spaces.flatMap((sp,i)=>sp.name?[{...structuredClone(sp),i}]:[])
 if(!selected.length)return false
 s.rev++;s.empty=false
 s.remote=selected
 return true
}
export function sync(){
 if(!s.paired||!s.online||!s.remote)return false
 s.blocks=structuredClone(s.remote);s.ack=s.rev;s.lastSync=now();return true
}
export function pair(){
 if(s.page!=='approval'||!s.online)return
 s.paired=true;s.pairId++;s.page='home';s.mode='orbit';s.index=0
 s.empty=true
}
export function unpair(){
 if(s.run)end()
 Object.assign(s,{paired:false,remote:null,blocks:null,rev:0,ack:0,expiry:0,lastSync:0,queued:null,empty:true,page:'approval',mode:'orbit',replay:null,restart:false})
}
function result(item){
 if(s.interrupt)return 'Unknown'
 if(s.local[item.id]===false||item.type==='File'&&!attachedFiles.has(item.id))return 'Failed'
 if(item.type==='Link'&&!s.online)return 'Failed'
 return 'Opened'
}
export function request(origin,routine=true,expired=false,replay=false){
 const op=replay?s.replay:{id:s.pairId+'-'+(++s.sequence),pair:s.pairId,expires:now()+(expired?-1:60000)}
 if(!op||op.pair!==s.pairId||!s.paired)return 'Pair this PC first.'
 if(s.events[op.id])return 'Already handled. Nothing reopened.'
 s.replay=op
 if(s.run){s.events[op.id]=s.run.id;return 'Already studying. Nothing reopened.'}
 if(expired||now()>op.expires){s.events[op.id]='expired';return 'Request expired. Choose Ready again.'}
 if(routine){
  s.events[op.id]='declined'
  if(!s.online)return 'Offline. Reconnect and choose Ready again.'
  if(!s.remote||s.empty||s.expiry<=now())return 'No current routine. Plan on your phone.'
  if(s.ack!==s.rev){sync();s.events[op.id]='stale';return 'Plan updated. Review the task and choose Ready again.'}
 }
 const blocks=routine?structuredClone(s.blocks):[{...structuredClone(s.spaces[s.index]),i:s.index}]
 
 
 s.events[op.id]=op.id;s.restart=false
 s.run={id:op.id,pair:s.pairId,blocks,at:0,origin,routine,preparing:true,phone:'Off',browser:false,profile:s.profile,log:[]}
 begin()
 return ''
}
export function startFocus(){
 const r=s.run
 if(!r?.preparing)return
 r.preparing=false
 r.phone=s.protect&&s.phone==='iPhone'&&s.online&&!s.cleanup?'Pending':s.protect?'Unavailable':'Off'
 r.confirmUntil=now()+120000
 
}
export function activate(){
 const r=s.run
 if(r.start)return
 r.start=now()
 r.until=r.start+r.blocks.reduce((sum,b)=>sum+b.minutes,0)*60000
 r.deadline=r.start+block().minutes*60000
 r.browser=s.web
}
export const block=()=>s.run?.blocks[s.run.at]
export function begin(){
 const b=block(),r=s.run
 if(!b||r.log[r.at])return
 if(b.i>=0)s.index=b.i
 if(!r.preparing)r.deadline=now()+b.minutes*60000
 r.log[r.at]=b.resources.map(a=>({...a,status:'Opening'}))
 s.mode=b.i<0?'break':b.resources.length?'opening':r.preparing?'launch':'focus'
 save()
}
export const attachedFiles=new Map()
export function settle(){
 if(!s.run||s.mode!=='opening')return
 for(const item of outcomes())if(item.status==='Opening')item.status=result(item)
 s.interrupt=false;s.mode='launch'
}
export function retry(item){
 if(!['Failed','Unknown'].includes(item.status))return
 item.status=result(item)
}
export const outcomes=()=>s.run?.log[s.run.at]||[]
export function next(token){
 const r=s.run
 if(!r||token!==r.id+'-'+r.at||now()<r.deadline)return
 if(r.at===r.blocks.length-1){s.mode='complete';release();return}
 r.at++;begin()
}
export function confirm(){
 const r=s.run
 if(!s.online||!r||r.phone!=='Pending'||now()>r.confirmUntil||now()>=r.until||!s.paired||s.phone!=='iPhone')return false
 activate();r.phone='Applied';r.stamp=now();r.armed=true;return true
}
export function protection(){
 const r=s.run
 if(!r)return s.cleanup?'iPhone limits may still be on':'No active session'
 if(r.preparing)return 'Focus has not started'
 if(r.phone==='Off')return 'Desktop only'
 if(r.phone==='Cleared')return 'Phone protection cleared'
 if(now()>=r.until)return 'Deadline elapsed · cleanup unconfirmed'
 if(r.phone==='Pending')return now()>r.confirmUntil?'Phone protection unknown':'Phone protection pending'
 if(r.phone==='Applied'&&r.armed){
  const m=age(r.stamp)
  if(!s.online||m>=5)return 'Last confirmed '+(m?m+' min ago':'just now')+' · status unknown'
  return 'Phone protection · Simulated'
 }
 return 'Phone protection '+r.phone.toLowerCase()
}
export function browserStatus(){
 if(!s.run?.browser||now()>=s.run.until||s.mode==='complete')return 'Browser limits off'
 return s.ext?s.run.profile+' · Simulated limits':'Extension unavailable'
}
export function release(){
 if(!s.run)return
 if(['Pending','Applied','Unknown'].includes(s.run.phone))s.cleanup=true
 s.run.browser=false
}
export function end(){
 release();s.run=null;s.mode='orbit';s.restart=true;clearExamples()
}
if(s.mode==='opening'&&s.run){
 for(const item of outcomes())if(item.status==='Opening')item.status='Unknown'
 s.mode='launch';s.interrupt=false;save()
}
