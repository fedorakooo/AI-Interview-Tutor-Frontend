// Practice plans and interview workspaces live only for this browser session.
const workshop = {
  source: 'def first_unique(text: str) -> int:\n    # Return the index or -1\n    pass',
  architecture: 'Clients → API gateway → URL service → PostgreSQL',
  notes: ['Cache popular short links.', 'What happens when a link expires?'],
  modules: [
    ['Database transactions', 'Move money between accounts. How do you keep both balances correct if one update fails?', 'Describe a single transaction with a rollback. Lock rows in a consistent order.'],
    ['Async Python', 'A blocking HTTP call freezes the event loop. How would you change the caller?', 'Use an async client or move the blocking work to a worker thread.'],
    ['API design', 'A payment request times out. How can the client retry it without charging the customer twice?', 'Persist an idempotency key and the original response together with the payment.']
  ],
  plans: [
    {name:'Backend fundamentals', level:'Intermediate', tasks:[0,1,2], answers:{}, completed:[]},
    {name:'Reliable services', level:'Advanced', tasks:[2,0], answers:{}, completed:[2]}
  ],
  current:0, task:0,
  get plan(){return this.plans[this.current]},
  open(index, task){
    this.current=index
    this.task=task ?? this.plan.tasks[0]
    location.hash=task===undefined?'plan':'exercise'
  },
  create(form){
    const fields=new FormData(form)
    const name=fields.get('name').trim()
    if(!name)return notify('Give your plan a name.')
    const tasks=fields.get('topic')==='all'?[0,1,2]:[Number(fields.get('topic'))]
    this.plans.push({name,level:fields.get('level'),tasks,answers:{},completed:[]})
    this.open(this.plans.length-1)
  },
  complete(){
    if(!this.plan.completed.includes(this.task))this.plan.completed.push(this.task)
    location.hash='plan'
  },
  addNote(field){
    if(!field.value.trim())return notify('Enter a note first.')
    this.notes.push(field.value.trim())
    render()
  }
}
const trainingPages = {
  coding:()=>`
    ${title('Interview / Code editor','Coding interview')}
    <div class="split">
      <section><small>01 / Strings</small><h2>First unique character</h2>
        <p>Find the index of the first character that occurs only once. Return −1 if every character repeats.</p>
        <div class="row"><code>"ember"</code><span>1</span></div>
        <div class="row"><code>"noon"</code><span>−1</span></div>
        <details><summary>Hint</summary><p>Count characters first, then scan in the original order.</p></details>
      </section>
      <section><small>Python 3</small>
        <textarea style="font:15px/1.7 monospace;min-height:230px" spellcheck="false" aria-label="Python solution" oninput="workshop.source=this.value">${escapeHTML(workshop.source)}</textarea>
        <div class="actions"><button class="btn" onclick="document.getElementById('sampleOutput').hidden=false">${icon('play')} Preview run</button>${link('report','Finish & review','outline')}</div>
        <p id="sampleOutput" hidden role="status">Sample output · 1, −1. This preview does not execute your code.</p>
      </section>
    </div><p>${link('design','Next workspace · System design '+icon('arrow'))}</p>`,
  design:()=>`
    ${title('Interview / Whiteboard','System design')}
    <div class="split">
      <section><small>02 / Architecture</small><h2>Design a URL shortener</h2>
        <p>Support 10 million redirects a day. Explain how you store links, resolve collisions and handle traffic spikes.</p>
        <label>Architecture notes<textarea oninput="workshop.architecture=this.value">${escapeHTML(workshop.architecture)}</textarea></label>
        ${cta('report','Finish & review')}
      </section>
      <section style="background:radial-gradient(#574030 1px, transparent 1px) 0 0/18px 18px">
        <small>Sticky notes / ${workshop.notes.length}</small>
        <form class="stack" style="margin:22px 0" onsubmit="event.preventDefault();workshop.addNote(this.elements.note)">
          <input name="note" aria-label="New note" placeholder="Add an idea…" maxlength="150" required>
          <button class="outline">+ Add note</button>
        </form>
        <div class="stack">${workshop.notes.map((note,i)=>`<div style="background:${i%2?'#ff965e':'#ffdcac'};color:#251509;padding:16px;display:flex;justify-content:space-between;gap:14px;overflow-wrap:anywhere;transform:rotate(${i%2?1:-1}deg)"><strong>${escapeHTML(note)}</strong><button aria-label="Delete note ${i+1}" onclick="workshop.notes.splice(${i},1);render()">×</button></div>`).join('')}</div>
      </section>
    </div><p>${link('coding','Back to coding')}</p>`,
  curriculum:()=>`
    ${title('Learning / Python Backend Engineer','Curriculum')}
    <div class="split">
      <section><small>01 / Foundations</small><h2>Backend essentials</h2>
        <p>Work through the three core topics or start with one you find difficult.</p>
        ${workshop.modules.map(([name],i)=>`<button class="row" style="width:100%" onclick="workshop.open(0,${i})">0${i+1} · ${name}<span>${workshop.plans[0].completed.includes(i)?icon('check'):icon('arrow')}</span></button>`).join('')}
      </section>
      <section><small>02 / Apply your knowledge</small><h2>Interview workshops</h2>
        <p>Write a Python solution, sketch a service architecture or talk through a technical problem.</p>
        <div class="stack">${link('coding',icon('code')+' Coding interview','outline')}${link('design',icon('layers')+' System design','outline')}${link('interview',icon('mic')+' Mock interview','outline')}</div>
      </section>
    </div>`,
  practice:()=>`
    ${title('Learning / '+workshop.plans.length+' plans','Practice hub')}
    <div class="actions" style="margin-bottom:28px">${cta('newplan','Create plan')}${link('curriculum','Browse curriculum','outline')}</div>
    <div class="split">${workshop.plans.map((p,i)=>`
      <section style="overflow-wrap:anywhere"><small>${p.level}</small><h2>${escapeHTML(p.name)}</h2>
        <p>${p.completed.length} of ${p.tasks.length} completed · ${p.tasks.length*10} min</p>
        <div style="background:var(--line);margin-bottom:24px"><div style="height:4px;background:var(--accent);width:${100*p.completed.length/p.tasks.length}%"></div></div>
        <button class="outline" onclick="workshop.open(${i})">Open plan ${icon('arrow')}</button>
      </section>`).join('')}</div>`,
  plan:()=>{
    const p=workshop.plan
    const next=p.tasks.find(i=>!p.completed.includes(i))
    return `
      ${title(p.level+' / Practice plan',escapeHTML(p.name))}
      <section><small>${p.completed.length} of ${p.tasks.length} complete</small>
        ${p.tasks.map((i,j)=>`<button class="row" style="width:100%;text-align:left" onclick="workshop.open(workshop.current,${i})">${p.completed.includes(i)?icon('check'):'0'+(j+1)} ${workshop.modules[i][0]}<span>10 min ${icon('arrow')}</span></button>`).join('')}
      </section>
      <div class="actions" style="margin-top:24px">${next===undefined?cta('interview','Test yourself'):`<button class="btn" onclick="workshop.open(workshop.current,${next})">Continue practice ${icon('arrow')}</button>`}${link('practice','All plans','outline')}</div>`
  },
  newplan:()=>`
    ${title('Practice / Plan settings','Create practice plan')}
    <div class="split">
      <form class="panel stack" onsubmit="event.preventDefault();workshop.create(this)">
        <label>Plan name<input name="name" required maxlength="45" placeholder="My interview preparation"></label>
        <label>Difficulty<select name="level"><option>Beginner</option><option selected>Intermediate</option><option>Advanced</option></select></label>
        <label>Focus area<select name="topic"><option value="all">All topics</option>${workshop.modules.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
        <div class="actions"><button class="btn">Create plan ${icon('arrow')}</button>${link('practice','Cancel')}</div>
      </form>
      <section><small>Study guide</small><h2>One topic at a time.</h2><p>Each topic includes a ten-minute written exercise and a sample approach. Choose all three for a half-hour review.</p>${link('curriculum','Explore curriculum '+icon('arrow'))}</section>
    </div>`,
  exercise:()=>{
    const {plan,task,modules}=workshop
    const [name,prompt,hint]=modules[task]
    return `
      ${title('Exercise '+(plan.tasks.indexOf(task)+1)+' / '+plan.tasks.length+' · 10 min',name)}
      <div class="split"><section><small>Prompt</small><h2>${prompt}</h2><details><summary>Show sample approach</summary><p>${hint}</p></details></section>
      <section><label>Your answer<textarea style="min-height:185px" placeholder="Explain your approach…" oninput="workshop.plan.answers[workshop.task]=this.value">${escapeHTML(plan.answers[task]||'')}</textarea></label>
        <div class="actions"><button class="btn" onclick="workshop.complete()">${plan.completed.includes(task)?'Save review':'Mark complete'} ${icon('check')}</button>${link('plan','Back to plan')}</div>
      </section></div>`
  }
}
