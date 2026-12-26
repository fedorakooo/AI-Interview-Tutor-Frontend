const groups=[
 ['Explore',{landing:'Home',pricing:'Pricing',login:'Sign in',signup:'Create account',reset:'Reset password',onboarding:'Onboarding'}],
 ['Workspace',{dashboard:'Dashboard',profile:'Profile',team:'Team settings',match:'Job match'}],
 ['Interview',{interview:'Mock interview',coding:'Coding interview',design:'System design'}],
 ['Session history',{sessions:'Sessions',session:'Session overview',transcript:'Transcript',report:'Interview report'}],
 ['Learning',{curriculum:'Curriculum',practice:'Practice hub',newplan:'Create plan',plan:'Practice plan',exercise:'Exercise'}],
 ['Administration',{users:'Users',ops:'Operations'}]
]
const labels=Object.assign({},...groups.map(g=>g[1]))
function escapeHTML(s){
 const el=document.createElement('div')
 el.textContent=String(s)
 return el.innerHTML.replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
let toastTimer
function notify(text){
 const el=document.querySelector('output')
 el.textContent=text;el.hidden=false;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>el.hidden=true,3200)
}
const directory=document.getElementById('directory')
function openPages(){
 let n=0
 directory.innerHTML='<div class="between"><h2>All pages</h2><button class="outline" onclick="directory.close()">Close ×</button></div><div class="directory">'+groups.map(([group,items])=>'<div><small>'+group+'</small>'+Object.entries(items).map(([id,label])=>link(id,'<span class="index">'+String(++n).padStart(2,'0')+'</span>'+label,location.hash==='#'+id?'active':'')).join('')+'</div>').join('')+'</div>'
 directory.showModal()
 directory.scrollTop=0
}
directory.onclick=e=>{if(e.target.closest('a'))directory.close()}
const sessionsData=[
 ['Database transactions','18 Dec','78',questions,['The later write may overwrite the first.','Lock the row inside the transaction.','If conflicts are rare, retrying is cheaper.']],
 ['Async Python','14 Dec','74',['How does asyncio schedule tasks?','What blocks the event loop?','How do you cancel a task?'],['Tasks yield at await points.','Synchronous I/O can block other tasks.','Call cancel and handle cancellation.']],
 ['API design','09 Dec','69',['How do you retry a payment?','What should a duplicate request return?','Where would you store the response?'],['Send an idempotency key.','Return the original result.','Use a shared durable store.']]
]
let currentSession=0
function sessionLinks(){
 return sessionsData.map(([topic,date,score],i)=>'<a class="listitem" href="#session" onclick="currentSession='+i+'"><span class="muted">'+date+'</span><strong>'+topic+'</strong><em>'+score+'/100</em>'+icon('arrow')+'</a>').join('')
}
function homeDashboard(){
 return title('Personal / Python Backend Engineer','Welcome back, <em>Alex.</em>')+
 '<section class="focus"><small>Recommended next</small><h2>Database transactions</h2><p>Practice handling concurrent updates before your next interview.</p><div class="actions">'+cta('practice','Continue practice')+link('interview','Start interview','outline')+'</div>'+art+'</section>'+
 '<div class="split"><div><div class="between"><h3>Recent sessions</h3>'+link('sessions','View all →','textlink')+'</div>'+sessionLinks()+'</div><div class="panel"><small>Topic breakdown</small>'+rows()+'</div></div>'+
 '<div class="actions">'+link('curriculum','Browse curriculum','outline')+link('match','Match a job description','outline')+'</div>'
}
function sessionPage(p){
 const [topic,date,score,qs,samples]=sessionsData[currentSession]
 const response=i=>escapeHTML((currentSession===0&&answers[i])||samples[i])
 const review=['Explain how the second write can overwrite the first. Show the database statements in order.','Use a short example to show how a blocking call delays other coroutines.','Explain how a unique key prevents a second payment when two retries arrive together.'][currentSession]
 if(p==='sessions')return title('Personal / History','Interview sessions')+'<div class="between"><p>Your last three Python Backend Engineer interviews.</p>'+cta('interview','New interview')+'</div>'+sessionLinks()
 if(p==='session')return title('Session / '+date,topic)+'<div class="split"><div class="panel stack"><small>Sample score</small><div class="display">'+score+' / 100</div>'+cta('report','Read feedback')+'</div><div class="panel stack"><small>Transcript preview</small><h3>'+qs[0]+'</h3><p>'+response(0)+'</p>'+link('transcript','Full conversation →','textlink')+'</div></div>'+cta('interview','Try another interview')
 if(p==='transcript')return title('Transcript / '+date,topic)+'<div>'+qs.map((q,i)=>'<div class="dialogue"><small>Interviewer / 0'+(i+1)+'</small><h3>'+q+'</h3></div><div class="dialogue"><small>Alex Morgan</small><p>'+response(i)+'</p></div>').join('')+'</div><br>'+cta('report','Read feedback')
 if(!currentSession)return report()+'<br>'+link('transcript','View transcript →','textlink')
 return title('Sample report / '+date,topic)+'<div class="split"><div class="panel stack"><small>Overall score</small><div class="display">'+score+' / 100</div></div><div class="panel"><small>Coach feedback</small><p>'+review+'</p>'+cta('practice','Open practice')+'</div></div>'+qs.map((q,i)=>'<details><summary>'+q+'</summary><p>'+response(i)+'</p></details>').join('')+link('transcript','View transcript →','textlink')
}
function adminPage(p){
 if(p==='ops')return title('Administration / Demo data','Operations')+'<div class="split">'+[['Health summary','Interview service','Practice service','User management'],['Feature flags','Voice interviews','Code editor','Team workspaces']].map(([t,...items],j)=>'<div class="panel"><small>'+t+'</small>'+items.map((s,i)=>'<div class="row">'+s+'<span>'+(j?(i?'Enabled':'Disabled'):'Healthy')+'</span></div>').join('')+'</div>').join('')+'</div>'+cta('users','View users')
 return title('Administration / Demo data','User management')+'<label>Search users<input type="search" placeholder="Name or email" oninput="filterUsers(this.value)"></label>'+['Alex Morgan','Maya Lee','Theo Baker','Lina Ortiz'].map((name,i)=>'<details class="person"><summary>'+name+'</summary><p>'+name.toLowerCase().replace(' ','.')+'@example.com · '+(i?'Member':'Admin')+'</p><small>Active / Python Backend Engineer</small></details>').join('')+'<p id="empty" hidden>No matching users.</p>'+cta('ops','View operations')
}
function filterUsers(value){
 const people=[...document.querySelectorAll('.person')]
 people.forEach(el=>el.hidden=!el.textContent.toLowerCase().includes(value.toLowerCase()))
 document.querySelector('#empty').hidden=people.some(el=>!el.hidden)
}
function renderFull(){
 clearInterval(timer)
 const hash=location.hash.slice(1)
 const p=Object.hasOwn(labels,hash)?hash:'landing'
 if(p==='interview')currentSession=0
 const screens={landing,dashboard:homeDashboard,interview,...accountPages,...trainingPages}
 const content=Object.hasOwn(screens,p)?screens[p]():['ops','users'].includes(p)?adminPage(p):sessionPage(p)
 const group=groups.findIndex(([,items])=>Object.hasOwn(items,p))
 const primary=group===0?['pricing','dashboard','login','signup']:['dashboard','interview','practice','sessions']
 const active=[p,'dashboard','interview','sessions','practice',p][group]
 const sub=group===0?[]:Object.keys(groups[group][1])
 const links=(keys,selected)=>keys.map(k=>link(k,labels[k],selected===k?'active':'')).join('')
 document.title=labels[p]+' · Interview Tutor'
 document.querySelector('main').innerHTML=`
 <header>${link('landing','<i></i>Interview Tutor','logo')}<nav>${links(primary,active)}</nav><button class="outline" onclick="openPages()">All pages</button></header>
 <div class="content ${p}">${sub.length?'<div class="subnav">'+links(sub,p)+'</div>':''}${content}</div>
 <footer><button onclick="openPages()">All pages · 24</button><div class="actions">${links(['profile','team','users'],p)}</div><span>Ember / Interactive preview</span></footer>`
 draw()
 if(p==='interview')bindInterview()
 if(p==='report'&&!currentSession)document.querySelectorAll('blockquote').forEach((el,i)=>el.textContent=answers[i]||sessionsData[0][4][i])
}
renderFull()
