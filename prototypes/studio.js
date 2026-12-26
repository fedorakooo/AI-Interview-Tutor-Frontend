const ember=document.body.className==='ember'
const paths={
 arrow:'M4 12h16m-7-7 7 7-7 7',play:'M6 4v16l13-8Z',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3',
 chart:'M4 20v-6m5 6V7m5 13V4m5 16v-9', layers:'m2 7 10-5 10 5-10 5Z M2 12l10 5 10-5M2 17l10 5 10-5',
 check:'m4 12 5 5L20 6', code:'m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18', clock:'M12 3a9 9 0 1 1-.01 0M12 7v5l3 2'
}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const link=(p,t,c='')=>'<a class="'+c+'" href="#'+p+'">'+t+'</a>'
const cta=(p,t)=>link(p,t+icon('arrow'),'btn')
const title=(k,t)=>'<small>'+k+'</small><h1>'+t+'</h1>'
const art='<canvas width="1000" height="920" aria-hidden="true"></canvas>'
let timer,step=0,seconds=0,paused=false,done=new Set(),answers=[]
const questions=['What happens when two requests try to update the same database record at once?','How would you prevent a lost update in PostgreSQL?','When would you choose optimistic locking over a row lock?']
const topics=['Database transactions','Async Python','API design']
const drills=['Write a transaction that transfers funds between two accounts. How would you handle a rollback?','Explain how a blocking call affects the event loop. Give one way to avoid it.','Design an idempotent endpoint for retrying a payment request.']
function draw(){
 const canvas=document.querySelector('canvas')
 if(!canvas)return
 const c=canvas.getContext('2d')
 let seed=123
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 if(ember){
  c.fillStyle='#ff5722';c.beginPath();c.arc(500,465,440,0,7);c.fill()
  c.clip()
  for(let i=0;i<8;i++){
   c.fillStyle='rgb('+(175-23*i)+','+(60-7*i)+','+(22-i)+')'
   c.beginPath();c.moveTo(0,930)
   for(let x=0;x<=1000;x++)c.lineTo(x,440+i*54+90*Math.sin(x/190+i*.88)+22*Math.cos(x/53+i)+9*Math.sin(x/17)+random()*9)
   c.lineTo(1000,930);c.fill()
  }
  for(let i=0;i<180000;i++){c.fillStyle=random()>.5?'#ffcd9826':'#0002';c.fillRect(random()*1000,random()*920,2,2)}
  return
 }
 // Sweep a dotted tube along a trefoil, then project its surface.
 const {sin,cos,hypot}=Math
 function spine(t){return [sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-sin(3*t)]}
 for(let i=0;i<540;i++){
  const t=i*Math.PI/270,[x,y,z]=spine(t),[a,b,d]=spine(t+.001).map((v,j)=>v-[x,y,z][j])
  const h=hypot(a,b),l=hypot(h,d)
  for(let j=0;j<110;j++){
   const u=j*Math.PI/55+t*.8,r=.79*cos(u),s=.79*sin(u)
   const X=x+(r*b+s*a*d/l)/h,Y=y+(-r*a+s*b*d/l)/h,Z=z-s*h/l
   const size=1.62+.49*Z
   c.fillStyle='rgba(255,255,255,'+(.47+.21*Z)+')'
   c.beginPath();c.arc(500+128*(X*.94-Y*.34),486+128*(Y*.94+X*.34),size,0,7);c.fill()
  }
 }
}
function landing(){
 const features=[['mic','Mock interviews','Talk through real engineering problems with an AI interviewer.'],['chart','Personal feedback','See where your answers were strong and what you missed.'],['layers','Targeted practice','Turn gaps in your last interview into focused exercises.']]
 return '<div class="hero"><article>'+title(ember?'01 / Interview training':'AI interview coach',ember?'Get better<br>at <em>interviews.</em>':'Practice for<br>the real thing.')+'<p>Rehearse technical interviews, get specific feedback, and build confidence one answer at a time.</p><div class="actions">'+cta('interview','Start an interview')+link('dashboard',icon('play')+'View dashboard','ghost')+'</div></article>'+art+'</div><div class="features">'+features.map(([k,t,s],i)=>link(['interview','report','practice'][i],'<span>'+icon(k)+t+'</span><p>'+s+'</p>')).join('')+'</div>'
}
function rows(){
 return topics.map((t,i)=>'<div class="row">'+icon(['layers','code','chart'][i])+'<strong>'+t+'</strong><span>'+[62,79,93][i]+'%</span><meter min="0" max="100" value="'+[62,79,93][i]+'"></meter></div>').join('')
}
function dashboard(){
 return title('Personal workspace / Python Backend Engineer','Welcome back, Alex.')+'<div class="grid"><section class="focus"><small>Recommended next</small><h2>Database transactions</h2><p>Practice handling concurrent updates before your next interview.</p>'+cta('practice','Continue practice')+art+'</section><section><small>Last interview</small><h2>78 / 100</h2><p>Python Backend Engineer · 3 questions</p>'+link('report','Read report '+icon('arrow'))+'</section></div><h2>Topic breakdown</h2>'+rows()+cta('interview','New interview')
}
function interview(){
 return '<div class="room"><div class="status"><small>Python Backend Engineer · '+(step+1)+' / 3</small><button id="pause">'+icon('clock')+'<time></time>'+(paused?'Resume':'Pause')+'</button></div>'+art+'<h2>'+(paused?'Interview paused':questions[step])+'</h2><textarea aria-label="Your answer" placeholder="Type your answer…" '+(paused?'disabled':'')+'></textarea><div class="actions"><button class="btn" id="next" '+(paused?'disabled':'')+'>'+(step===2?'Finish interview':'Next question')+icon('arrow')+'</button>'+link('report','End interview')+'</div></div>'
}
function report(){
 return title('Python Backend Engineer / Sample report','Interview report')+'<div class="grid"><section><small>Overall score</small><h2>78 / 100</h2><p>Strong API design. Revisit how concurrent writes interact.</p>'+cta('practice','Practice weak areas')+'</section><section><small>By topic</small>'+rows()+'</section></div><h2>Answer review</h2>'+questions.map((q,i)=>'<details><summary>'+q+'</summary><blockquote></blockquote><p>'+['Explain how the second write can overwrite the first.','Show how SELECT FOR UPDATE holds a row lock until commit.','Compare the cost of retries with the cost of waiting for locks.'][i]+'</p></details>').join('')
}
function practice(){
 return title('Your roadmap / '+done.size+' of 3 completed','Practice hub')+'<p>Python Backend Engineer · 30 minutes</p>'+topics.map((t,i)=>'<details '+(i===topics.findIndex((_,j)=>!done.has(j))?'open':'')+'><summary>'+(done.has(i)?'✓ ':'0'+(i+1)+' / ')+t+'</summary><p>'+drills[i]+'</p><button class="btn" data-i="'+i+'">'+(done.has(i)?'Reopen exercise':'Mark complete')+icon('check')+'</button></details>').join('')+cta('interview','Test yourself')
}
function bindInterview(){
  const field=document.querySelector('textarea')
  field.value=answers[step]||''
  field.oninput=()=>answers[step]=field.value
  const tick=()=>document.querySelector('time').textContent=new Date(seconds*1000).toISOString().slice(14,19)
  tick();if(!paused)timer=setInterval(()=>{seconds++;tick()},1000)
  document.querySelector('#pause').onclick=()=>{paused=!paused;render()}
  document.querySelector('#next').onclick=()=>{if(++step===3){step=seconds=0;location.hash='report'}else render()}
 }
function render(){
 if(document.body.hasAttribute("data-full"))return renderFull()
 clearInterval(timer)
 const screens={landing,dashboard,interview,report,practice}
 const p=Object.hasOwn(screens,location.hash.slice(1))?location.hash.slice(1):'landing'
 parent.postMessage(p,'*')
 const nav=(ember?['dashboard','practice','interview','report']:['dashboard','interview','report','practice']).map(k=>link(k,k[0].toUpperCase()+k.slice(1),p===k?'active':'')).join('')
 document.querySelector('main').innerHTML='<header>'+link('landing','<i></i>Interview Tutor','logo')+'<nav>'+nav+'</nav>'+link(p==='landing'?'dashboard':'landing',p==='landing'?'Get started '+icon('arrow'):'Home','outline')+'</header><div class="content '+p+'">'+screens[p]()+'</div>'
 draw()
 if(p==='interview')bindInterview()
 document.querySelectorAll('blockquote').forEach((el,i)=>el.textContent=answers[i]||'')
 document.querySelectorAll('[data-i]').forEach(el=>el.onclick=()=>{
  const i=+el.dataset.i
  if(done.has(i))done.delete(i);else done.add(i)
  render()
 })
}
onhashchange=()=>{window.scrollTo(0,0);render()}
if(!document.body.hasAttribute("data-full"))render()
