import * as M from './state.js'
const {s,now,save,age,block,outcomes,plan,sync}=M
const $=x=>document.querySelector(x),main=$('main'),dialog=$('dialog'),nav=$('#planets'),canvas=$('canvas')
let scene,panel='',back,edit,notice='',timed,launch,entryPointer=null
const motion=matchMedia('(prefers-reduced-motion:reduce)')
const accent=['#e3f2fa','#ffe6be','#dcf4df','#ffdbc8','#ceefff','#ffe4cf']
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const symbols={next:'M4 12h16m-7-7 7 7-7 7',prev:'M20 12H4m7-7-7 7 7 7',close:'M6 6l12 12M6 18 18 6',spaces:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',phone:'M7 2h10q1 0 1 2v16q0 2-1 2H7q-1 0-1-2V4q0-2 1-2ZM11 18h2',settings:'M3 7h5m5 0h8M3 17h9m5 0h4M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',edit:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4',folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11'}
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[n]+'"/></svg>'
const btn=(a,t,c='',i='',disabled=false)=>'<button data-act="'+a+'" class="'+c+'" '+(disabled?'disabled':'')+'>'+(i?icon(i):'')+t+'</button>'
const tool=(a,t,i,hide=false)=>'<button data-act="'+a+'" aria-label="'+esc(t)+'" title="'+esc(t)+'">'+icon(i)+(hide?'':'<span class="label">'+esc(t)+'</span>')+'</button>'
const primary=(a,t,dis=false)=>btn(a,t+icon('next'),'primary','',dis)
const row=(a,t,h='',i='')=>btn(a,t+'<small>'+h+'</small>','line',i)
const actions=(...x)=>'<div class="actions">'+x.join('')+'</div>'
const meta=t=>'<div class="meta">'+t+'</div>'
const para=t=>'<p>'+t+'</p>'
const status=t=>'<div class="status">'+t+'</div>'
const head=(k,h,t='')=>(k?'<div class="kicker">'+esc(k)+'</div>':'')+'<h1 tabindex="-1" class="'+(h.length>11?'long':'')+'">'+esc(h)+'</h1>'+(t?'<p class="task">'+esc(t)+'</p>':'')
const input=(label,id,val='',limit=60)=>'<label>'+label+'<input id="'+id+'" maxlength="'+limit+'" value="'+esc(val)+'"></label>'
const toggle=(t,id,checked)=>'<label class="toggle"><input type="checkbox" data-toggle="'+id+'" '+(checked?'checked':'')+'>'+t+'</label>'
const choice=(label,id,values,current)=>'<label>'+label+'<select id="'+id+'">'+values.map(x=>'<option '+(x===current?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
const local=()=>s.spaces[current()]
const hasPlan=()=>s.ack&&s.blocks&&!s.empty&&now()<s.expiry
const first=()=>hasPlan()&&current()===s.blocks[0].i
let browsing=null
const current=()=>browsing??s.index
const browsingRun=()=>!!s.run&&browsing!==null
const inRun=()=>!!s.run&&!browsingRun()
const canBrowse=()=>!s.run||['focus','break'].includes(s.mode)
const subject=i=>s.spaces[i]
const materialTools=()=>btn('resources','Course materials','plain materials','folder')
const planetButton=()=>'<button data-act="edit" class="kicker planetEdit" aria-label="Edit '+M.planets[current()]+' space">'+M.planets[current()]+icon('edit')+'</button>'
const phoneText=()=>M.protection()+(s.run?.phone==='Pending'&&now()<s.run.confirmUntil?' · Confirm on phone':'')
const online=()=>s.online?'Online':'Offline'
const pairName=()=>s.paired?s.phone+' · '+online():'Not paired'
const syncTime=()=>s.lastSync?'Last synced '+new Date(s.lastSync).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'No routine synced'
const stamp=()=>s.run.id+'-'+s.run.at
const format=ms=>{let n=Math.max(0,Math.ceil(ms/1000));return [Math.floor(n/60),n%60].map(k=>String(k).padStart(2,'0')).join(':')}
const expired=()=>s.run&&now()>=s.run.deadline
const reduced=()=>s.motion||motion.matches
const surface=()=>!browsingRun()&&s.mode!=='orbit'
function toast(t){clearTimeout(timed);$('#toast').textContent=t;timed=setTimeout(()=>$('#toast').textContent='',4700)}
function prefs(){
 document.documentElement.classList.toggle('large',s.large)
 document.body.classList.toggle('contrast',s.contrast)
 document.body.classList.toggle('reduce',reduced())
 document.documentElement.style.setProperty('--ice',accent[current()])
 document.body.classList.toggle('surface',surface())
 const sp=edit||local()
 scene?.set(current(),surface(),inRun()&&['focus','break','complete'].includes(s.mode),reduced(),sp.light,sp.air)
 if(canvas.hidden)$('#sky').style.backgroundImage='url(shots/'+(surface()?'land':'world')+current()+'.jpg), radial-gradient(ellipse at 68% 40%, #183456, #071529 55%, #040c18)'
}
function planets(){
 nav.inert=surface()||s.page!=='home'
 nav.dataset.hero=current()
 scene?.hover(-1)
 nav.innerHTML=M.planets.map((n,i)=>{
  const selected=current()===i, label=subject(i).name||n
  const action=selected?(s.run?'Return to session':subject(i).name?'Edit space':'Create Space'):label
  return '<button aria-pressed="'+selected+'" data-act="go:'+i+'" aria-label="'+esc(!selected&&!subject(i).name?'Select '+n:action+' on '+n)+'"><span>'+(selected?icon(s.run?'prev':'edit')+' ':'')+esc(action)+(selected||!subject(i).name?'':'<small>'+n+'</small>')+'</span></button>'
 }).join('')
}
function hit(i,x,y,r){
 const b=nav.children[i];if(!b)return
 b.hidden=!r
 if(!r)return
 b.classList.toggle('hero',current()===i)
 const d=Math.max(44,r*2),below=i===current()||y-d/2<(x>innerWidth*.56?innerHeight*.22:115)
 b.style.cssText='width:'+d+'px;--radius:'+r+'px;left:'+x+'px;top:'+y+'px;--edge:'+Math.min(Math.max(0,innerWidth*.11-x),innerWidth*.89-x)+'px'
 b.classList.toggle('below',below)
 b.classList.toggle('lowerSlot',i!==current()&&y>innerHeight*.71&&x<innerWidth*.5)
}
function runContent(){
 const r=s.run,b=block(),pos='Block '+(r.at+1)+' of '+r.blocks.length
 const lines=outcomes().map((o,i)=>'<div class="launchLine"><span class="grow">'+esc(o.title)+'</span><small>'+(o.status==='Opened'?'Ready':o.status)+'</small>'+(['Unknown','Failed'].includes(o.status)?btn('fix:'+i,'Review','ghost'):'')+'</div>').join('')
 if(s.mode==='launch'||s.mode==='opening'){
  const count=outcomes().filter(o=>o.status==='Opened').length
  return head(b.name+' · '+pos,s.mode==='opening'?'Checking materials':(outcomes().length?count+' of '+outcomes().length+' materials ready':'Ready to study'),b.task)+lines+actions(primary('continue',r.start?'Continue':'Start focus',s.mode==='opening'),r.start?btn('exit','End early'):btn('cancelPrep','Back'))+(r.preparing?'':meta(M.protection()))+materialTools()
 }
 if(s.mode==='complete')return head('Study complete','Nicely done.',b.name)+noteBox('Where should you start next time?','Write your next step.')+actions(primary('finish','Save and finish'),btn('skip','Skip'))+meta(s.cleanup?'iPhone limits may still be on':'Browser limits off')
 const stopped=expired(),next=r.blocks[r.at+1]
 const label=next?(next.i<0?'Start break':'Next session'):'Finish'
 return '<div class="kicker">'+esc(b.name)+' · '+pos+'</div><h1 class="timer" tabindex="-1" role="timer">'+format(r.deadline-now())+'</h1><p class="task">'+esc(b.task||'Step away for a few minutes.')+'</p>'+
 (stopped?actions(primary('advance:'+stamp(),label),next?meta(esc(next.name)+' · '+next.minutes+' min'):''):'')+
 status(btn('protection',M.protection()+(r.phone==='Pending'?' · Confirm on phone':''),'plain','phone')+'<span class="meta" id="browser">'+esc(M.browserStatus())+'</span>')+
 actions(b.i<0?'':materialTools(),btn('exit','End early','ghost'))
}
function noteBox(label,placeholder){return '<label class="note">'+label+'<textarea id="note" maxlength="350" placeholder="'+esc(placeholder)+'">'+esc(local().note)+'</textarea></label>'}
function content(){
 if(s.page==='welcome')return head('Lunlo for Windows','Your study space, ready.','Use the same account as your phone.')+actions(primary('signin','Continue as Alex'))+meta('Demo account · No password required')
 if(s.page==='approval')return head('Connect your devices','Approve this PC','Open Devices in Lunlo on your '+s.phone+' and approve '+s.pc+'.')+meta('Waiting for approval · '+online())+actions(btn('approve','Simulate phone approval','ghost','phone'),btn('rename','Rename PC'))
 if(inRun())return runContent()
 const i=current(),space=local(),routine=first(),task=subject(i),assigned=!!task.name
 const heading=!assigned?head('',M.planets[i],s.run?'':'Choose a subject and a first task.'):
  s.run?head(M.planets[i],task.name,task.task):planetButton()+head('',task.name,task.task)
 const note=space.note?meta('Resume · '+esc(space.note)):''
 const notices=(s.cleanup?btn('protection','iPhone limits may still be on','plain','phone'):'')+(notice?'<span role="status" class="notice">'+esc(notice)+'</span>':'')
 const summary=assigned?'<div class="summary"><span>'+icon('clock')+task.minutes+' min</span>'+(s.run?'':materialTools())+'</div>':''
 const routineButton=hasPlan()?btn('routine','Today’s routine','plain listAction','list'):''
 if(browsingRun())return heading+summary+actions(primary('resume','Return to session'))+
   meta(esc(block().name)+' · <span id="remaining">'+format(s.run.deadline-now())+'</span> left')
 const start=!assigned?primary('edit','Create Space'):!surface()?primary('enter','Enter space'):primary(routine&&!space.custom?'ready':'solo','Ready')
 return heading+summary+actions(start,assigned?routineButton:'')+notices+(surface()?note:'')
}
function draw(){
 if(!s.run)browsing=null
 document.body.classList.toggle('preview',s.page==='home'&&!surface())
 document.body.classList.toggle('complete',s.mode==='complete')
 save();planets();prefs()
 const home=s.page==='home',run=s.run,orbit=home&&!surface()
 main.innerHTML='<header><div class="brand">lunlo.</div>'+
 (surface()&&canBrowse()?tool('back','Orbit','prev'):'')+'<div class="grow"></div>'+
 (home?(!s.online||!s.paired?tool('devices',pairName(),'phone'):'')+tool('settings','Settings','settings',true):'')+
 '</header><section class="content" aria-label="Study space">'+content()+'</section><footer>'+
 (orbit?tool('previous','Previous','prev',true)+tool('next','Next','next',true)+'<span class="position">0'+(current()+1)+'<i><b style="width:'+((current()+1)*100/6)+'%"></b></i>06</span>':'')+'</footer>'
 main.querySelectorAll('footer button').forEach(b=>b.className='nav')
 if(s.mode==='opening'&&run){
  clearTimeout(launch);launch=setTimeout(()=>{if(s.mode==='opening'){M.settle();draw()}},1000)
 }
}
function close(){
 if(dialog.open)dialog.close()
 panel='';edit=null;prefs()
 const restore=back;back='';if(restore)document.querySelector('[data-act="'+restore+'"]')?.focus({preventScroll:true})
}
function present(name,title,body){
 if(!dialog.open)back=document.activeElement?.dataset.act
 panel=name
 dialog.innerHTML='<div class="row"><h2 id="title">'+title+'</h2>'+tool('close','Close','close',true)+'</div>'+body+'<div class="notice" id="feedback" role="status"></div>'
 if(!dialog.open)dialog.showModal()
 const target=dialog.querySelector('input:not([type=checkbox]),textarea,button:not([data-act=close])')||dialog.querySelector('button')
 target?.focus({preventScroll:true});dialog.scrollTop=0
}
const feedback=t=>$('#feedback').textContent=t
function show(name){
 const r=s.run,sp=local()
 let body=''
 switch(name){
 case 'single':return present(name,'Study on this PC?',para('Phone protection is off. Start a desktop-only session?')+actions(primary('desktop','Use desktop only'),btn('close','Cancel')))
 case 'waiting':return present(name,'Confirm on iPhone',para('Open Lunlo on your iPhone to start focus. Phone protection is pending.')+actions(primary('confirm','Simulate confirmation'),btn('desktop','Use desktop only','ghost')))
 case 'demo':
  body=meta('F2 · Local simulation only')+
  (s.page==='welcome'?row('phoneType','Phone',s.phone):s.page==='approval'?row('approve','Approve '+esc(s.pc),s.phone):row('remote','Ready on phone','Current plan')+row('update','Newer phone revision','Send edit')+row('sync','Acknowledge plan','Sync')+row('empty','Clear today’s plan','Phone')+
  row('confirm','Confirm phone protection','Applied + expiry armed')+row('deny','Fail confirmation','Phone')+row('clean','Acknowledge cleanup','Cleared')+
  row('expired','Expired Ready','Simulate')+row('replay','Replay last request')+row('race','Ready on both devices')+
  row('advanceTime','Reach block boundary')+row('age','Advance 6 minutes')+row('lost','Interrupt opening','Unknown')+row('fail','Worksheet missing','Next attempt')+
  row('phoneType','Phone',s.phone))+
  row('online','Connectivity',online())+row('extension','Browser extension',s.ext?'Available':'Unavailable')+
  row('restartApp','Reload prototype')+row('reset','Reset fictional data')+meta('H hides controls for scene inspection.')
  return present(name,'Demo controls',body)
 case 'switch':
  return present(name,'Study spaces',M.planets.map((n,i)=>row('pick:'+i,esc(subject(i).name||'Create Space'),n+(i===current()?' · Selected':''))).join('')+meta('Use ↑ ↓ and Enter. Press Esc to close.'))
 case 'routine':
  return present(name,'Today’s routine',meta(s.blocks.reduce((sum,b)=>sum+b.minutes,0)+' min of study')+s.blocks.map(b=>'<div class="line"><div class="grow">'+esc(b.name)+'<br><small>'+esc(b.task)+'</small></div>'+b.minutes+' min</div>').join('')+para(syncTime()+'. Change order and reminders on your phone.')+actions(surface()&&first()?primary('planned','Use phone routine'):primary('pick:'+s.blocks[0].i,'Preview '+esc(s.blocks[0].name)),btn('sync','Refresh')))
 case 'devices':
  return present(name,'Devices',para(esc(s.pc)+' · This PC')+row('rename','Rename PC')+para(s.phone+' · Paired · '+online())+meta(syncTime())+actions(btn('remove','Remove pairing','ghost')))
 case 'settings':
  return present(name,'Settings',row('devices','Devices',pairName(),'phone')+row('profile','Browser profile',s.profile)+row('protection','Protection',M.protection())+
   
   '<h3>Accessibility</h3>'+toggle('Reduce motion','motion',s.motion)+toggle('Higher contrast','contrast',s.contrast)+toggle('Larger text','large',s.large)+meta('Ctrl + K · Spaces     /     F2 · Demo controls'))
 case 'profile':
  return present(name,'Browser profile',para('Only this supported profile can pause Instagram Reels. Other browsing and messages remain available.')+
   ['Edge · Study','Chrome · Study'].map(x=>row('profileSet:'+x,x,s.profile===x?'Selected':'')).join('')+
   meta(s.ext?'Extension available':'Extension unavailable')+toggle('Pause Reels during focus','web',s.web))
 case 'protection':
  return present(name,'Protection',para(s.phone==='Android'?'Android app pauses are unavailable. Use desktop-only focus.':'Choose apps on iPhone. Calls and essential communication stay available.')+
   (r?para(M.protection())+(r.until?meta('Fixed expiry · '+new Date(r.until).toLocaleTimeString()):'')+para(M.browserStatus())+
    (r.phone==='Pending'?para('Confirm on your phone to start focus.'):'')+
    actions(btn('desktop','Use desktop only','ghost')):toggle('Request phone protection at focus start','protect',s.protect)+para(s.cleanup?'Open Lunlo on your iPhone to check whether app limits have ended.':''))+row('profile','Browser limits',s.profile))
 case 'remove':return present(name,'Remove pairing?',para('Pending requests will be discarded. Any active session will end on this PC. Your local spaces stay saved.')+actions(btn('close','Cancel'),primary('unpair','Remove pairing')))
 case 'rename':return present(name,'Name this PC',input('PC name','pc',s.pc,36)+actions(primary('savePC','Save')))
 case 'memo':return present(name,'Resume note',noteBox('Where should you start next time?','Continue from question 12.')+actions(primary('saveNote','Save note')))
 case 'restart':return present(name,'Start again?',para('A new run will open the approved materials again.')+actions(btn('close','Cancel'),primary('again','Start again')))
 case 'exit':return present(name,'End early?',para('Your PC session will end. If you used iPhone limits, check Lunlo on your phone to make sure they ended.')+choice('Reason (optional)','why',['Prefer not to say','Finished early','Need a break','Other'],'Prefer not to say')+actions(btn('close','Keep studying'),primary('end','End early')))
 
 case 'edit':
  edit=structuredClone(sp)
  return present(name,sp.name?'Edit space':'Create Space',input('Subject','subject',sp.name,32)+input('First task','task',sp.task,92)+
   '<label>Focus minutes<input type="number" id="minutes" min="15" max="120" value="'+sp.minutes+'"></label>'+
   ['light','air'].map((k,i)=>'<label>'+(i?'Atmosphere':'Lighting')+'<input type="range" min="0" max="100" id="'+k+'" value="'+sp[k]*100+'"></label>').join('')+
   meta('Saved on this PC.')+actions(primary('saveSpace',sp.name?'Save space':'Create Space'),btn('close','Cancel')))
 case 'resources':{
  const list=sp.resources.map((item,i)=>{
   const needsFile=item.type==='File'&&!files.has(item.id)
   const label=item.type==='App'?'Details':needsFile?'Reconnect':s.local[item.id]===false?'Repair':'Open'
   const kind=item.type==='Link'?safeLink(item.url)?.hostname||'Link':item.type
   return '<div class="materialRow">'+row('open:'+i,'<span class="grow">'+esc(item.title)+'<small class="kind">'+esc(kind)+'</small></span>',label)+
    tool('map:'+i,'Edit '+item.title,'edit',true)+'</div>'
  }).join('')
  return present(name,'Course materials',meta(esc(sp.name))+
   (list||para('Add a course link or file to get started.'))+
   actions(btn('add','Add material','ghost')))
 }
 case 'add':
  return present(name,'Add material',choice('Type','kind',['HTTPS link','File'],'HTTPS link')+input('Name','label','',54)+
   '<div id="address">'+input('HTTPS address','url','',1024)+'</div><div id="upload" hidden>'+fileField()+'</div>'+
   actions(primary('register','Save material'),btn('resources','Cancel')))
 }
}
const files=M.attachedFiles
const fileField=()=>'<label>Choose a PDF, image or text file<input id="file" type="file" accept=".pdf,.png,.jpg,.jpeg,.txt"></label>'+meta('Files stay on this PC. Choose the file again after reloading.')
function safeLink(value){
 try{
  const url=new URL(value)
  if(url.protocol==='https:'&&!url.username&&!url.password)return url
 }catch{}
}
function attach(item){
 const file=$('#file').files[0]
 if(!file||!['application/pdf','image/png','image/jpeg','text/plain'].includes(file.type))return false
 files.set(item.id,file)
 return true
}
function changed(){
 local().custom=true
 if(s.mode==='launch'&&s.run&&!s.run.start){
  s.run=null;s.mode='study';notice='Materials changed. Choose Ready to check again.'
 }
 save();draw();show('resources')
}
function openMaterial(i){
 const item=local().resources[i]
 if(!item)return
 if(s.local[item.id]===false)return handle('remap:'+i)
 const sample={
  '0-0':['Chemical bonds','Ionic bonds form through attraction between oppositely charged ions. Covalent bonds involve shared electron pairs.','Sketch NaCl and H₂O. Where do the electrons go in each case?'],
  '0-1':['Bond review','Which bond type would you expect in MgO? Explain your answer using the ions formed.','Why does water have polar bonds?'],
  '0-2':['Practice worksheet','1. Draw a Lewis structure for CO₂.','2. Compare the melting points of salt and methane. Explain the difference.'],
  '1-0':['Integration by parts','∫ u dv = uv − ∫ v du','Try ∫ x cos(x) dx with u = x.'],
  '2-0':['Opening chapter','Start with the narrator’s first impression. Find one detail that changes its meaning.'],
  '3-0':['Momentum','p = mv. Keep the direction of each velocity in your calculation.','Find the momentum of a 2 kg cart moving west at 3 m/s.']
 }[item.id]
 if(sample&&(!item.url||item.url==='https://learn.example.org/chemistry'))
  return present('reader',esc(item.title),meta('Sample material')+'<h3>'+sample[0]+'</h3>'+sample.slice(1).map(para).join('')+actions(btn('resources','Back to materials','ghost','prev')))
 if(item.type==='App')return present('app',esc(item.title),para('Opening installed apps requires the Windows companion.')+btn('resources','Back to materials'))
 if(item.type==='Link'){
  const url=safeLink(item.url)
  if(!url)return feedback('Edit this link to use a valid HTTPS address.')
  window.open(url.href,'_blank','noopener,noreferrer')
  return
 }
 const file=files.get(item.id)
 if(!file)return handle('map:'+i)
 const url=URL.createObjectURL(file)
 window.open(url,'_blank','noopener,noreferrer')
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
let pending,fix,again
function picker(item,target){
 pending=item
 const options=item.type==='App'?['Calculator','OneNote','Reader']:['Practice worksheet','Course notes','Essay draft']
 present('picker','Choose '+item.type.toLowerCase(),para('Registered on '+esc(s.pc)+' · simulated picker')+options.map(x=>row('chosen:'+target+':'+x,x)).join(''))
}
function attempt(routine,origin='windows',extra=''){
 if(s.restart&&extra!=='again'&&!s.run&&!['replay','expired'].includes(extra)){again={routine,origin};show('restart');return}
 close()
 notice=M.request(origin,routine,extra==='expired',extra==='replay')
 toast(notice&&!first()?notice:'')
 draw()
}
function handle(a){
 toast('')
 const [act,arg,val]=a.split(':'),r=s.run,sp=local()
 const get=id=>$('#'+id).value.trim()
 if(['settings','demo','routine','devices','rename','remove','profile','protection','memo','edit','resources','exit','switch','add','results'].includes(act))return show(act)
 let msg=''
 switch(act){
 case 'noop':return
 case 'close':return close()
 case 'signin':s.page='approval';break
 case 'approve':if(!s.online)return toast('Reconnect first.');M.pair();break
 case 'savePC':if(!get('pc'))return feedback('Enter a PC name.');s.pc=get('pc');break
 case 'unpair':M.unpair();notice='';break
 case 'skipTravel':scene?.skip?.();$('main h1')?.focus({preventScroll:true});return
 case 'resume':browsing=null;break
 case 'back':
  if(!canBrowse())return
  if(r)browsing=s.index
  else s.mode='orbit'
  break
 case 'previous':case 'next':case 'go':case 'pick':case 'enter':
  if(inRun()||s.page!=='home')return
  if(act==='enter'){
   if(r||surface())return
   s.mode='study'
  }else{
   const selected=arg!==undefined?Number(arg):(current()+(act==='next'?1:5))%6
   if(act==='go'&&selected===current())return r?handle('resume'):show('edit')
   if(r)browsing=selected
   else {s.index=selected;s.mode='orbit'}
  }
  notice=''
  break
 case 'saveSpace':
  if(!get('subject')||!get('task'))return feedback('Enter a subject and first task.')
  if(!Number.isInteger(+get('minutes'))||+get('minutes')<15||+get('minutes')>120)return feedback('Choose 15 to 120 minutes.')
  s.spaces[s.index]={...edit,custom:true,name:get('subject'),task:get('task'),minutes:+get('minutes')}
  msg='Space saved.';break
 case 'profileSet':s.profile=arg;msg='Profile saved for the next session.';break
 case 'open':return openMaterial(+arg)
 case 'register':{
   const item={id:'registered-'+(++s.sequence),title:get('label'),type:get('kind')==='File'?'File':'Link'}
   if(!item.title)return feedback('Enter a name.')
   if(item.type==='Link'){
    const url=safeLink(get('url'))
    if(!url)return feedback('Use an HTTPS address without credentials.')
    item.url=url.href
   }else if(!attach(item))return feedback('Choose a PDF, PNG, JPEG or text file.')
   sp.resources.push(item)
   return changed()
 }
 case 'map':{
   const item=sp.resources[arg]
   return present('map','Edit material',input('Name','label',item.title,54)+
    (item.type==='Link'?input('HTTPS address','url',item.url,1024):item.type==='File'?fileField():row('remap:'+arg,'Choose replacement','Demo'))+
    actions(primary('updateItem:'+arg,'Save'),btn('resources','Cancel'))+row('forget:'+arg,'Remove from space'))
 }
 case 'updateItem':{
   const item=sp.resources[arg]
   if(!get('label'))return feedback('Enter a name.')
   if(item.type==='Link'){
    const url=safeLink(get('url'))
    if(!url)return feedback('Use an HTTPS address without credentials.')
    item.url=url.href
   }
   if(item.type==='File'&&($('#file').files.length||!files.has(item.id))&&!attach(item))return feedback('Choose a PDF, PNG, JPEG or text file.')
   item.title=get('label')
   return changed()
 }
 case 'forget':return present('forget','Remove material?',para(esc(sp.resources[arg].title)+' will be removed from this space. Your original stays where it is.')+actions(btn('resources','Cancel'),btn('deleteItem:'+arg,'Remove','ghost')))
 case 'deleteItem':files.delete(sp.resources[arg].id);sp.resources.splice(+arg,1);return changed()
 case 'remap':return picker(sp.resources[arg],'edit')
 case 'chosen':
  s.local[pending.id]=val
  if(arg==='new')sp.resources.push(pending)
  save()
  if(arg==='fix')return handle('fix:'+fix)
  if(r){const match=outcomes().find(o=>o.id===pending.id);if(match)M.retry(match);draw()}
  return show('resources')
 case 'fix':{
  fix=+arg
  const o=outcomes()[fix]
  if(o.type==='File'){
   const i=sp.resources.findIndex(x=>x.id===o.id)
   if(i!==-1)return handle('map:'+i)
  }
  return present('fix',esc(o.title),para(o.status==='Unknown'?'Opening was interrupted. Check the window before retrying.':o.type==='Link'?'Reconnect and retry this page.':s.local[o.id]===false?'This target is no longer available on this PC.':'Replacement selected. Retry when ready.')+
  (o.type==='Link'?'':row('replace','Choose local file or app',esc(s.local[o.id]||'Missing')))+actions(primary('retry','Retry',s.local[o.id]===false),btn('omit','Skip')))
 }
 case 'replace':return picker(outcomes()[fix],'fix')
 case 'retry':M.retry(outcomes()[fix]);msg=outcomes()[fix].status;break
 case 'omit':outcomes()[fix].status='Skipped';break
 case 'cancelPrep':
  if(r&&!r.start){s.run=null;s.mode='study'}
  break
 case 'ready':return attempt(!sp.custom)
 case 'planned':return attempt(true)
 case 'solo':return attempt(false)
 case 'again':return attempt(again.routine,again.origin,'again')
 case 'remote':return attempt(true,'phone')
 case 'race':attempt(true);if(s.run)attempt(true,'phone');return
 case 'replay':return attempt(true,'phone','replay')
 case 'expired':return attempt(true,'phone','expired')
 case 'update':if(!plan())return feedback('Create a space first.');msg=s.online?'New phone revision available.':'Saved on phone. Reconnect to sync.';break
 case 'sync':msg=sync()?'Routine synced.':'No connection or pending routine.';break
 case 'empty':s.empty=true;s.blocks=null;s.remote=null;s.ack=0;break
 case 'continue':
  if(s.mode!=='launch')return
  if(!r.start&&!r.preparing&&r.phone!=='Pending')return show('single')
  if(r.preparing||r.phone==='Pending'){
   if(r.preparing)M.startFocus()
   save();draw();return show(r.phone==='Pending'?'waiting':'single')
  }
  s.mode='focus';break
 case 'age':s.offset+=360000;break
 case 'advanceTime':if(r)s.offset+=Math.max(0,r.deadline-now());break
 case 'advance':M.next(arg);break
 case 'confirm':if(M.confirm()){if(s.mode==='launch')s.mode='focus';msg='Simulated phone confirmation.'}else msg='Confirmation unavailable.';break
 case 'deny':if(r&&r.phone==='Pending')r.phone='Failed';break
 case 'clean':if(!s.online)return feedback('Reconnect for acknowledgment.');s.cleanup=false;if(r)r.phone='Cleared';msg='Phone cleanup confirmed.';break
 case 'desktop':if(r){if(r.preparing)M.startFocus();if(['Pending','Applied','Unknown'].includes(r.phone))s.cleanup=true;r.phone='Off';M.activate();if(s.mode==='launch')s.mode='focus'}break
 case 'online':s.online=!s.online;msg=online();break
 case 'phoneType':if(r)return feedback('Finish this run before changing the test phone.');s.phone=s.phone==='Android'?'iPhone':'Android';break
 case 'extension':s.ext=!s.ext;break
 case 'lost':s.interrupt=true;msg='Next launch will report unknown results.';break
 case 'fail':s.local['0-2']=false;msg='Practice worksheet unavailable.';break
 case 'saveNote':sp.note=get('note');break
 case 'end':s.reason=get('why');M.end();notice='Session ended. Browser limits cleared.';break
 case 'finish':case 'skip':
  if(act==='finish')sp.note=get('note')
  M.end();notice=act==='finish'?'Resume note saved to '+sp.name+'.':'Session finished.';break
 case 'restartApp':location.reload();return
 case 'reset':return present('reset','Reset this demo?',para('Clear the fictional plan, spaces and pairing in this preview.')+actions(btn('close','Cancel'),primary('resetNow','Reset')))
 case 'resetNow':localStorage.removeItem(M.storage);location.reload();return
 }
 const restore=back||document.activeElement?.dataset.act
 close();draw()
 if(msg)toast(msg)
 if(['go','pick','previous','next'].includes(act))scene?.hover(-1)
 const focusTarget=act==='pick'?main.querySelector('[data-act=enter],[data-act=resume],[data-act=edit]'):['next','previous'].includes(act)?document.querySelector('[data-act="'+act+'"]'):restore&&document.querySelector('[data-act="'+restore+'"]')
 ;(focusTarget||$('main h1'))?.focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b||b.disabled)return
 const a=b.dataset.act
 if(e.detail&&entryPointer&&['ready','solo','enter'].includes(a)&&performance.now()-entryPointer.t<420&&Math.hypot(e.clientX-entryPointer.x,e.clientY-entryPointer.y)<12)return
 entryPointer=e.detail&&(a==='enter'||a.startsWith('go:'))?{x:e.clientX,y:e.clientY,t:performance.now()}:null
 if(/^(ready|planned|solo|remote|again|race|replay|expired|advance:)/.test(a)&&navigator.locks){
  navigator.locks.request(M.storage,()=>{
   const previous=JSON.parse(localStorage.getItem(M.storage))
   if(previous)Object.assign(s,previous)
   handle(a)
  })
 }else handle(a)
})
dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
dialog.addEventListener('input',e=>{
 if(e.target.id==='kind'){
  $('#address').hidden=e.target.value==='File'
  $('#upload').hidden=!$('#address').hidden
 }
 if(edit&&['light','air'].includes(e.target.id)){edit[e.target.id]=+e.target.value/100;prefs()}
 if(e.target.dataset.toggle){s[e.target.dataset.toggle]=e.target.checked;save();prefs()}
})
addEventListener('keydown',e=>{
 if(e.key==='F2'){document.body.classList.remove('bare');e.preventDefault();show('demo');return}
 if(dialog.open){
  if(panel==='switch'&&['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();const list=Array.from(dialog.querySelectorAll('.line'))
   list[(list.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:5))%6].focus()
  }
  return
 }
 if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return
 if(e.key==='h'&&!e.ctrlKey){document.body.classList.toggle('bare');scene?.hover(-1);return}
 if(e.key==='Escape'&&document.body.classList.contains('bare')){document.body.classList.remove('bare');return}
 if(s.page!=='home'||document.body.classList.contains('bare'))return
 if(e.repeat&&e.key==='Enter'){e.preventDefault();return}
 if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();if(!inRun())show('switch');return}
 if(e.key==='Escape'){if(browsingRun())handle('resume');else if(s.run&&!s.run.start)handle('cancelPrep');else if(s.run&&s.mode!=='complete')show('exit');else if(surface())handle('back');else if(current())handle('go:0');else document.activeElement?.blur()}
 if(!surface()&&['ArrowLeft','ArrowRight'].includes(e.key))handle(e.key==='ArrowRight'?'next':'previous')
})
nav.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))scene?.hover(+e.target.dataset.act.slice(3))})
nav.addEventListener('focusout',()=>scene?.hover(-1))
nav.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b)scene?.hover(+b.dataset.act.slice(3))})
nav.addEventListener('pointerout',()=>scene?.hover(-1))
let lastWheel=0
addEventListener('wheel',e=>{if(s.page==='home'&&!dialog.open&&!surface()&&!document.body.classList.contains('bare')&&!e.ctrlKey&&!e.target.closest('.content')&&Math.abs(e.deltaY)>12&&performance.now()-lastWheel>790){lastWheel=performance.now();handle(e.deltaY>0?'next':'previous')}})
motion.onchange=prefs
addEventListener('storage',e=>{
 if(e.key===M.storage&&e.newValue&&e.newValue===localStorage.getItem(M.storage)){
  Object.assign(s,JSON.parse(e.newValue));close();draw()
 }
})
setInterval(()=>{
 if(!s.run||!['focus','break'].includes(s.mode))return
 if(browsingRun()){
  const remaining=$('#remaining')
  if(remaining)remaining.textContent=format(s.run.deadline-now())
  return
 }
 const timer=$('.timer')
 if(timer)timer.textContent=format(s.run.deadline-now())
 if(expired()&&!main.querySelector('[data-act^="advance:"]'))draw()
 const b=main.querySelector('[data-act=protection]')
 if(b&&b.textContent!==phoneText())b.innerHTML=icon('phone')+phoneText()
 if(panel==='protection'&&dialog.querySelector('p:nth-of-type(2)'))dialog.querySelector('p:nth-of-type(2)').textContent=M.protection()
 if($('#browser'))$('#browser').textContent=M.browserStatus()
},500)
draw()
addEventListener('coasts-missing',()=>{scene=null;canvas.hidden=true;nav.hidden=true;document.body.classList.remove('travel');prefs()})
import('./scene.js').then(({stage})=>{
 scene=stage(canvas,hit)
 prefs()
 canvas.addEventListener('webglcontextlost',()=>{scene=null;canvas.hidden=true;nav.hidden=true;document.body.classList.remove('travel');prefs()})
}).catch(err=>{console.warn(err);canvas.hidden=true;nav.hidden=true;prefs()})
window.pose=f=>scene?.pose(f)


