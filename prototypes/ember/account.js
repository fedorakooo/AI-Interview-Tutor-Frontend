// Local demo data. Never send account information or read file contents.
const emberAccount = {
  plan: 'Free', name: 'Alex Morgan', email: 'alex@example.com', goal: '3',
  org: 'Northstar Engineering', invites: [], reset: false,
  vacancy: 'Python Backend Engineer with experience in PostgreSQL, REST APIs, Docker and Redis.',
  result: false,
  save(form) {
    for (const [k,v] of new FormData(form)) this[k] = v.trim()
    render()
    notify('Preferences saved for this preview.')
  },
  invite(form) {
    const email = form.elements.invite.value.toLowerCase()
    if (this.invites.includes(email)) return notify('Already invited.')
    this.invites.push(email)
    render()
    notify('Invitation preview added. No email was sent.')
  }
}
function accountField(label, key, type='text') {
  const value = escapeHTML(emberAccount[key]).replaceAll('"','&quot;')
  return `<label>${label}<input type="${type}" name="${key}" value="${value}" required maxlength="70"></label>`
}
function accountAuth(mode) {
  const signup = mode==='signup', reset = mode==='reset'
  const heading = signup ? 'Create your <em>account.</em>' : reset ? 'Reset your <em>password.</em>' : 'Welcome <em>back.</em>'
  const action = signup ? 'Create demo account' : reset ? 'Preview reset email' : 'Sign in'
  const next = signup ? 'onboarding' : 'dashboard'
  return `<div class="split" style="align-items:center">
    <article>${title('Interview Tutor / Personal access', heading)}
    <div style="width:min(65%,320px);margin:auto">${art}</div></article>
    ${reset && emberAccount.reset ? `<section><small>Email preview</small><h2>Reset link ready</h2>
      <p>In the live app, a link would go to alex@example.com. No email was sent.</p>
      ${cta('login','Return to sign in')}</section>` :
    `<form class="panel stack" autocomplete="off" onsubmit="event.preventDefault();${reset ? 'emberAccount.reset=true;render()' : "location.hash='"+next+"'"}">
      <small>${signup ? emberAccount.plan+' plan' : reset ? 'Account recovery' : 'Sign in'}</small>
      <p>Preview with the sample account. No real credentials required.</p>
      ${signup ? '<label>Full name<input value="Alex Morgan" readonly></label>' : ''}
      <label>Email<input type="email" value="alex@example.com" readonly></label>
      ${reset ? '' : '<label>Password<input type="password" value="sample-demo" readonly></label>'}
      <div class="actions"><button class="btn">${action} ${icon('arrow')}</button>
      ${reset || signup ? link('login','Back to sign in') : link('reset','Forgot password?')}</div>
      ${reset ? '' : signup ? link('pricing','Compare plans') : link('signup','Create an account '+icon('arrow'))}
    </form>`}
  </div>`
}
function accountMatchResult(){
  const skills = ['Python','PostgreSQL','REST','Docker','Redis','SQL','FastAPI','Django','Kubernetes','AWS','Git','Kafka']
  const terms = emberAccount.vacancy.toLowerCase().split(/[^a-z]+/)
  const required = skills.filter(skill=>terms.includes(skill.toLowerCase()))
  const found = required.filter(skill=>['Python','REST','PostgreSQL','SQL','FastAPI','Git'].includes(skill))
  const missing = required.filter(skill=>!found.includes(skill))
  return `<small>Keyword overlap / Sample CV</small>
    <h2>${required.length ? Math.round(100*found.length/required.length)+'% match' : 'No keywords found'}</h2>
    <p>${required.length ? 'In your CV · '+(found.join(', ') || 'No matches') : 'Try a role that mentions Python, Docker or SQL.'}</p>
    ${missing.length ? '<p>Review before applying · '+missing.join(', ')+'</p>' : ''}
    ${cta('practice','Open practice hub')}`
}
const accountPages = {
  pricing: () => title('Membership / Pricing','Choose your <em>pace.</em>')+`
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:20px;margin:36px 0">
    ${[
      ['Free','$0','Explore a mock interview and review your first report.'],
      ['Pro','$29 / mo','Build a daily routine with personalized practice plans.'],
      ['Team','$79 / seat','Coordinate practice across a cohort or engineering team.']
    ].map(([plan,price,description],i)=>`<section style="display:flex;flex-direction:column;${i===1?'border-color:var(--accent);background:#ff602a0c':''}">
      <small>0${i+1} / ${plan}</small><h2>${price}</h2><p>${description}</p>
      <button style="margin-top:auto;align-self:start" class="${i===1?'btn':'outline'}" onclick="emberAccount.plan='${plan}';location.hash='signup'">Choose ${plan} ${icon('arrow')}</button>
    </section>`).join('')}</div>
    ${link('login','Already a member? Sign in '+icon('arrow'))}`,
  login: () => accountAuth('login'),
  signup: () => accountAuth('signup'),
  reset: () => accountAuth('reset'),
  onboarding: () => title('Onboarding / Python Backend Engineer','Start with your <em>CV.</em>')+`
    <div class="split">
      <section style="border-style:dashed"><small>01 / Select a document</small><h2>Bring your experience</h2>
        <p>Choose a PDF to preview the upload step. Only the file name is shown.</p>
        <label>CV file<input type="file" accept=".pdf" onchange="document.getElementById('cvNext').hidden=!this.files.length"></label>
        <div id="cvNext" hidden><p>Document selected. This demo uses a sample profile.</p>${cta('dashboard','Continue')}</div>
      </section>
      <section><small>02 / Quick start</small><h2>Alex Morgan</h2><p>Sample CV · Python, PostgreSQL, REST, FastAPI and Git.</p>
        <div class="actions">${cta('dashboard','Use sample CV')}${link('match','Match a job')}</div>
      </section>
    </div>`,
  profile: () => title('Personal / Settings','Your <em>profile.</em>')+`
    <div class="split">
    <form class="panel stack" onsubmit="event.preventDefault();emberAccount.save(this)">
      <small>Account</small>${accountField('Full name','name')}${accountField('Email','email','email')}
      <label>Weekly interview goal<select name="goal">${[1,2,3,5,7].map(n=>`<option value="${n}" ${+emberAccount.goal===n?'selected':''}>${n} per week</option>`).join('')}</select></label>
      <div class="actions"><button class="btn">Save changes</button>${link('reset','Reset password')}</div>
    </form>
    <section><small>Workspace / ${emberAccount.plan}</small><h2>Python Backend Engineer</h2>
      <p>Prepare for ${emberAccount.goal} mock interviews each week.</p>
      <div class="stack">${link('onboarding','Update CV '+icon('arrow'))}${link('team','Team settings '+icon('arrow'))}${link('pricing','Change plan '+icon('arrow'))}${link('login','Sign out')}</div>
    </section></div>`,
  team: () => title('Organization / Settings','Your <em>team.</em>')+`
    <div class="split">
      <div class="stack">
        <form class="panel stack" onsubmit="event.preventDefault();emberAccount.save(this)">
          ${accountField('Organization name','org')}<div><button class="outline">Save name</button></div>
        </form>
        <form class="panel stack" onsubmit="event.preventDefault();emberAccount.invite(this)">
          <label>Invite a colleague<input name="invite" type="email" required placeholder="colleague@example.com"></label>
          <div><button class="btn">Preview invitation ${icon('arrow')}</button></div>
        </form>
      </div>
      <section style="overflow-wrap:anywhere"><small>Seats / ${1+emberAccount.invites.length} reserved</small>
        <h2>${escapeHTML(emberAccount.org)}</h2><p>${escapeHTML(emberAccount.name)} · Owner</p>
        ${emberAccount.invites.map((v,i)=>`<p>${escapeHTML(v)} · Pending <button class="outline" onclick="emberAccount.invites.splice(${i},1);render()">Cancel</button></p>`).join('')}
        ${link('pricing','Review plans '+icon('arrow'))}
      </section>
    </div>`,
  match: () => title('Tools / Job description matcher','Check your <em>fit.</em>')+`
    <div class="split">
      <form class="panel stack" onsubmit="event.preventDefault();emberAccount.result=true;render()">
      <label>Job description<textarea required rows="7" oninput="emberAccount.vacancy=this.value">${escapeHTML(emberAccount.vacancy)}</textarea></label>
      <div class="actions"><button class="btn">Compare with CV ${icon('arrow')}</button>${link('onboarding','Update CV')}</div>
      </form>
      <section>${emberAccount.result ? accountMatchResult() : '<small>Sample CV / Alex Morgan</small><h2>Skills on file</h2><p>Python, PostgreSQL, SQL, REST, FastAPI and Git.</p><p>Compare the job description with your CV to find shared keywords and skills to review.</p>'}</section>
    </div>`
}
