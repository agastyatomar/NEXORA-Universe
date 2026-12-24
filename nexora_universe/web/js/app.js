/* NEXORA Universe - front-end app (no framework, works offline/PWA) */
(() => {
  const state = {
    catalog: null,
    progress: null,
    route: location.hash || '#/',
    filter: { q: '', cat: 'All', prio: 'All', phase: 'All' },
    theme: localStorage.getItem('nexora-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  };

  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const app = $('#app');

  function setTheme(t) {
    state.theme = t;
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('nexora-theme', t);
    $('#themeIcon').textContent = t === 'dark' ? '☀' : '☾';
    $('meta[name="theme-color"]').setAttribute('content', t === 'dark' ? '#0c1418' : '#0f766e');
  }

  async function loadCatalog() {
    const res = await fetch('./data/catalog.json');
    state.catalog = await res.json();
  }

  function localProgress(){
    let lp = {};
    try { lp = JSON.parse(localStorage.getItem('nexora-local-state') || '{}'); } catch(e){}
    const first = state.catalog.tracks.slice().sort((a,b)=>a.seq-b.seq)[0];
    const installed = Array.isArray(lp.installed) ? lp.installed : [first.id];
    const completed = Array.isArray(lp.completed) ? lp.completed : [];
    return buildProgress(installed, completed, true);
  }

  function buildProgress(installed, completed, isLocal, serverState){
    const j = {
      levelsDone: () => (serverState && serverState.levelsDone) || {},
      xp: (serverState && serverState.xp) || 0,
    };
    const tracks = state.catalog.tracks.slice().sort((a,b)=>a.seq-b.seq);
    const ids = tracks.map(t=>t.id);
    const inst = installed.filter(i=>ids.includes(i));
    const comp = completed.filter(i=>ids.includes(i));
    const currentId = inst.find(i=>!comp.includes(i)) || null;
    const next = tracks.find(t=>!comp.includes(t.id)) || null;
    const ld = (j.levelsDone && j.levelsDone()) || {};
    return {
      total: tracks.length,
      installed: inst,
      completed: comp,
      installedCount: inst.length,
      completedCount: comp.length,
      currentId,
      current: tracks.find(t=>t.id===currentId) || null,
      nextId: next ? next.id : null,
      next,
      installCommand: next ? `nexora install ${next.id}` : 'nexora status  # all 120 concepts complete 🎉',
      levelsDone: ld,
      xp: j.xp || 0,
      local: !!isLocal,
    };
  }

  async function loadProgress(){
    try {
      const r = await fetch('./data/state.json', {cache:'no-store'});
      if(!r.ok) throw new Error('no server state');
      const j = await r.json();
      state.progress = buildProgress(j.installed || [], j.completed || [], false, j);
    } catch(e){
      state.progress = localProgress();
    }
  }

  async function progressAction(kind, payload){
    const id = typeof payload === 'string' ? payload : (payload && payload.id);
    if(state.progress && !state.progress.local){
      try {
        const r = await fetch('/api/'+kind, {
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body: JSON.stringify(payload && typeof payload==='object' ? payload : (id ? {id} : {}))
        });
        const j = await r.json();
        if(!j.ok) throw new Error(j.error || 'request failed');
        state.progress = buildProgress(j.state.installed, j.state.completed, false, j.state);
        return true;
      } catch(e){
        alert('Local server action failed: '+e.message+'\nUse the CLI command shown instead.');
        return false;
      }
    }
    // static/PWA fallback
    const lp = state.progress;
    let inst = lp.installed.slice(), comp = lp.completed.slice();
    const ld = Object.assign({}, lp.levelsDone || {}), cur = lp.currentId || (lp.next && lp.next.id);
    let xp = lp.xp || 0;
    if(kind==='complete' && (id || cur)){
      const cid = id || cur;
      if(!inst.includes(cid)) inst.push(cid);
      if(!comp.includes(cid)) comp.push(cid);
    } else if(kind==='install-next' && lp.next){
      if(!inst.includes(lp.next.id)) inst.push(lp.next.id);
    } else if(kind==='install' && id){
      if(!inst.includes(id)) inst.push(id);
    } else if(kind==='setup-phase' && payload && payload.phase){
      (state.catalog.tracks || []).filter(t=>Number(t.phase)===Number(payload.phase))
        .forEach(t=>{ if(!inst.includes(t.id)) inst.push(t.id); });
    } else if(kind==='level-done' && payload && payload.num){
      const arr = ld[payload.id] || [];
      if(!arr.includes(payload.num)){ arr.push(payload.num); arr.sort((a,b)=>a-b); ld[payload.id]=arr; xp += (payload.xp || 10); }
    }
    localStorage.setItem('nexora-local-state', JSON.stringify({installed:inst, completed:comp, levelsDone:ld, xp}));
    const localStub = {levelsDone:()=>ld, xp};
    state.progress = Object.assign(buildProgress(inst, comp, true, localStub), {levelsDone:ld, xp});
    return true;
  }

  function navActive() {
    $$('.nav-link').forEach(a => a.classList.toggle('active', state.route.startsWith(a.getAttribute('href'))));
  }

  function route() {
    state.route = location.hash || '#/';
    navActive();
    $('#mobileNav').classList.add('hidden');
    const r = state.route.replace(/^#/, '');
    if (r === '/' || r === '') return renderHome();
    if (r.startsWith('/learn/')) { window.NexoraLearn.render(decodeURIComponent(r.split('/')[2] || ''), app); return; }
    if (r.startsWith('/ladder')) return renderLadder();
    if (r.startsWith('/catalog')) return renderCatalog();
    if (r.startsWith('/track/')) return renderTrack(decodeURIComponent(r.split('/')[2] || ''));
    if (r.startsWith('/paths')) return renderPaths();
    if (r.startsWith('/playground')) return renderPlayground();
    if (r.startsWith('/install')) return renderInstall();
    if (r.startsWith('/about')) return renderAbout();
    return renderHome();
  }

  function formatNum(n){ return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function hero() {
    const c = state.catalog;
    return `
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <div class="eyebrow">The learning universe for builders</div>
          <h1>Learn every computer concept.<br><span class="serif">From first line to pro.</span></h1>
          <p class="lead">NEXORA Universe is a 1000+ level coding platform with <strong>real full-concept YouTube video courses</strong>, offline quick lessons, live examples, and real simulations — so you don't just read concepts, you <em>see</em> them work. Built for everyone: absolute beginners, students, and professional developers.</p>
          <div class="btn-row">
            <a class="btn btn-primary" href="#/catalog">Explore the catalog →</a>
            <a class="btn btn-outline" href="#/playground">Try live playground</a>
            <a class="btn btn-ghost" href="#/install">Install / run locally</a>
          </div>
          <div class="hero-stats">
            <div class="stat"><div class="stat-value">${c.stats.tracks}<span>+</span></div><div class="stat-label">Languages & concepts</div></div>
            <div class="stat"><div class="stat-value">${formatNum(c.stats.plannedLevels)}<span>+</span></div><div class="stat-label">Planned levels</div></div>
            <div class="stat"><div class="stat-value">1<span> cmd</span></div><div class="stat-label">Install on any device</div></div>
          </div>
        </div>
        <div class="hero-panel">
          <div class="panel-label"><span>Live example</span><span class="live">runnable</span></div>
          <div class="mini-code"><span class="tok-c">// your first program — runs right here</span>
<span class="tok-k">function</span> <span class="tok-f">greet</span>(name) {
  <span class="tok-k">return</span> <span class="tok-s">"Hello, "</span> + name + <span class="tok-s">" 👋"</span>;
}

<span class="tok-f">console</span>.<span class="tok-f">log</span>(<span class="tok-f">greet</span>(<span class="tok-s">"NEXORA"</span>));</div>
          <div class="mini-output"><span class="ok">→</span> Hello, NEXORA 👋 <span class="muted">  (see it live in the Playground)</span></div>
          <div style="margin-top:14px; display:flex; gap:8px; flex-wrap:wrap">
            <span class="tag">video lesson</span><span class="tag">live example</span><span class="tag">simulation</span><span class="tag">quiz</span>
          </div>
        </div>
      </div>
    </section>`;
  }

  function trustBar(){
    const items = ['Mac','Windows','Linux','Android','iOS','Web (PWA)','Works offline','Beginner → Pro','Free & local'];
    return `<div class="trust-bar"><div class="container trust-inner">${items.map(i=>`<span class="trust-item"><span class="trust-dot"></span>${esc(i)}</span>`).join('')}</div></div>`;
  }
  function ladderBanner(){
    const p = state.progress;
    const cur = p.current;
    const pct = Math.round((p.completedCount / p.total) * 100);
    return `
    <section class="section" style="padding-bottom:24px">
      <div class="container">
        <div class="ladder-card">
          <div class="ladder-head">
            <div>
              <div class="eyebrow">One concept at a time</div>
              <h2 style="font-size:28px">Your learning ladder</h2>
              <p class="muted" style="margin:8px 0 0;font-size:14px">Install one concept → learn & complete it → get the exact command for the next one. No overwhelm.</p>
            </div>
            <div class="ladder-count"><strong>${p.completedCount}</strong><span>/ ${p.total} completed</span></div>
          </div>
          <div class="nx-gam-row" style="padding:14px 0 10px">
            <div><span class="nx-gam-num">⚡ ${window.NexoraUI?.gamification().xp ?? p.xp}</span><small>Total XP</small></div>
            <div><span class="nx-gam-num">🔥 ${window.NexoraUI?.gamification().streak ?? 0}</span><small>Day streak</small></div>
            <div><span class="nx-gam-num">Lv ${window.NexoraUI?.gamification().level ?? 1}</span><small>${window.NexoraUI?.gamification().pct ?? 0}% to next</small></div>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          ${cur ? `
          <div class="active-concept">
            <div class="active-info">
              <span class="active-tag">◉ Currently installed · #${cur.seq} · Phase ${cur.phase}</span>
              <h3>${esc(cur.name)}</h3>
              <p class="muted" style="margin:6px 0 0;font-size:14px">${esc(cur.concepts)}</p>
              <div class="active-formats">${cur.formats.map(f=>`<span class="tag">${esc(f)}</span>`).join('')}</div>
            </div>
            <div class="active-actions">
              <a class="btn btn-primary btn-small" href="#/learn/${encodeURIComponent(cur.id)}">▶ Open lesson (video + ${cur.plannedLevels} levels)</a>
              <button class="btn btn-outline btn-small" id="completeCurBtn">Mark concept complete ✓</button>
            </div>
          </div>` : `<div class="active-concept"><h3>🎉 Every concept completed!</h3></div>`}
          <div class="next-cmd-box">
            <div>
              <div class="next-cmd-label">${p.completedCount >= p.total ? 'All done' : 'After you complete this concept, install the next one with:'}</div>
              <code id="nextCmd">${esc(p.installCommand)}</code>
              ${p.next ? `<div class="muted" style="font-size:13px;margin-top:6px">Next up: <strong>#${p.next.seq} ${esc(p.next.name)}</strong> (Phase ${p.next.phase})</div>` : ''}
            </div>
            <div class="next-cmd-actions">
              <button class="btn btn-ghost btn-small" id="copyCmdBtn">Copy command</button>
              <button class="btn btn-outline btn-small" id="shareLadderBtn">📤 Share card</button>
              <button class="btn btn-primary btn-small" id="installNextBtn">${p.next ? 'Install next now →' : 'View status'}</button>
            </div>
          </div>
          <div style="margin-top:14px;text-align:right"><a href="#/ladder" style="font-size:13px;font-weight:700">View full 120-concept ladder →</a></div>
        </div>
      </div>
    </section>`;
  }

  function bindLadderActions(){
    const p = state.progress;
    const cb = $('#completeCurBtn');
    if(cb) cb.addEventListener('click', async () => {
      await progressAction('complete', p.currentId);
      window.NexoraUI?.celebrate?.();
      toast(`Concept complete! Next command: ${state.progress.installCommand} · click Share card to post 🎉`);
      route();
    });
    const ib = $('#installNextBtn');
    if(ib) ib.addEventListener('click', async () => {
      if(!state.progress.next){ location.hash='#/ladder'; return; }
      await progressAction('install-next');
      toast(`Installed #${state.progress.current.seq} ${state.progress.current.name}`);
      route();
    });
    const cp = $('#copyCmdBtn');
    if(cp) cp.addEventListener('click', () => {
      const cmd = $('#nextCmd').textContent;
      navigator.clipboard?.writeText(cmd).then(()=>toast('Command copied: '+cmd)).catch(()=>toast('Copy manually: '+cmd));
    });
    const sp = $('#shareLadderBtn');
    if(sp) sp.addEventListener('click', () => window.NexoraUI?.shareProgress?.());
  }

  let toastTimer = null;
  function toast(msg){
    let el = $('#nexoraToast');
    if(!el){ el=document.createElement('div'); el.id='nexoraToast'; el.className='toast'; document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(()=>el.classList.remove('show'), 3500);
  }

  function homeSections(){
    const cats = [...new Set(state.catalog.tracks.map(t=>t.category))];
    const featured = state.catalog.tracks.filter(t=>t.phase===1).slice(0,8);
    const phases = state.catalog.phases || [];
    return `
    ${trustBar()}
    ${ladderBanner()}

    <section class="section" id="phases">
      <div class="container">
        <div class="section-head row">
          <div>
            <div class="eyebrow">Phased learning (no overwhelm)</div>
            <h2>Install by phase. Grow to pro.</h2>
            <p class="lead">Don't install everything at once. Start with <strong>Phase 1 (Basic)</strong>, then add phases as you level up — all the way to <strong>Professional</strong>.</p>
          </div>
          <a class="btn btn-outline" href="#/install">Install options →</a>
        </div>
        <div class="phases-grid">
          ${phases.map(phaseCard).join('')}
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="section-head">
          <div>
            <div class="eyebrow">How you learn</div>
            <h2>Not just text. <span style="color:var(--brand)">See it work.</span></h2>
            <p class="lead">Every concept is taught the way engineers actually understand it — with visuals, motion, and hands-on practice.</p>
          </div>
        </div>
        <div class="features-grid">
          ${feature('🎬','Short video lessons','Focused concept videos (EN/ES friendly) that explain the “why”, not just the syntax.')}
          ${feature('⚡','Live code examples','Run and edit real code in the browser. Change it, break it, learn it.')}
          ${feature('🧠','Real simulations','Watch packets flow, algorithms sort, memory move, and systems work step by step.')}
          ${feature('📊','Charts & visualizers','Complexity graphs, data charts, and interactive diagrams that make the invisible visible.')}
          ${feature('🎯','Practice missions','Quizzes, bug hunts, drag-drop, and code missions that lock in understanding.')}
          ${feature('🗺️','Clear learning paths','From absolute beginner to professional — know exactly what to learn next.')}
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="section-head row">
          <div>
            <div class="eyebrow">Every concept, its own identity</div>
            <h2>120 real logos & live diagrams.</h2>
            <p class="lead">Official brand marks for HTML5, CSS, Python, React, Docker, Kubernetes and more — plus a live animated diagram for every single concept. Click any logo to open its lesson.</p>
          </div>
          <a class="btn btn-outline" href="#/catalog">Explore all 120 →</a>
        </div>
        <div class="nx-logo-wall">
          ${state.catalog.tracks.slice().sort((a,b)=>a.seq-b.seq).map(t=>
            `<a class="nx-logo-cell" href="#/learn/${encodeURIComponent(t.id)}" title="#${t.seq} ${esc(t.name)}">
               <img src="${esc(t.logo || './logos/'+t.id+'.svg')}" alt="${esc(t.name)} logo" loading="lazy" />
               <span>${esc(t.name)}</span>
             </a>`).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head row">
          <div>
            <div class="eyebrow">The catalog</div>
            <h2>100+ languages & concepts.</h2>
            <p class="lead">Web, backend, mobile, databases, CS fundamentals, networking, DevOps, AI/data, security — all in one place.</p>
          </div>
          <a class="btn btn-outline" href="#/catalog">Browse full catalog →</a>
        </div>
        <div class="cat-pills">
          ${cats.map(c=>`<button class="pill" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
        <div class="track-grid">
          ${featured.map(trackCard).join('')}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container split">
        <div>
          <div class="eyebrow">For every device</div>
          <h2>Runs where you do.</h2>
          <p class="lead">One platform, every device. Use it on the web, install it as a PWA, or run it locally with a single command. Mac, Windows, Linux, Android, iOS.</p>
          <ul class="checklist">
            <li><span class="check">✓</span><span><strong>PWA</strong> — install to home screen / desktop, works offline-ready</span></li>
            <li><span class="check">✓</span><span><strong>Local</strong> — runs on your machine, your data stays yours</span></li>
            <li><span class="check">✓</span><span><strong>Cross-platform</strong> — Mac, Windows, Linux, Android (Termux), iOS</span></li>
            <li><span class="check">✓</span><span><strong>For everyone</strong> — first-time learners to professional developers</span></li>
          </ul>
          <div class="btn-row"><a class="btn btn-primary" href="#/install">See install options →</a></div>
        </div>
        <div class="code-card">
          <div class="code-card-head"><span>Install in one command</span><span class="muted">pick any</span></div>
          <div class="cmd-block"><div class="cmd-label">pip (all platforms)</div><pre><code>pip install git+https://github.com/agastyatomar/NEXORA-Universe.git
nexora</code></pre></div>
          <div class="cmd-block"><div class="cmd-label">git clone</div><pre><code>git clone https://github.com/agastyatomar/NEXORA-Universe.git
cd NEXORA-Universe
python -m nexora_universe</code></pre></div>
          <div class="cmd-block"><div class="cmd-label">curl (quick run)</div><pre><code>curl -fsSL https://raw.githubusercontent.com/agastyatomar/NEXORA-Universe/main/scripts/install.sh | bash</code></pre></div>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container">
        <div class="cta-banner">
          <div>
            <h2>Start learning for real.</h2>
            <p class="lead" style="margin-top:10px">1000+ levels. 100+ languages & concepts. One universe.</p>
          </div>
          <div class="btn-row" style="margin-top:0">
            <a class="btn btn-primary" href="#/catalog">Open catalog</a>
            <a class="btn btn-outline" href="#/playground">Try playground</a>
          </div>
        </div>
      </div>
    </section>`;
  }

  function feature(icon, title, desc){
    return `<div class="feature-card"><div class="feature-icon">${icon}</div><h3>${esc(title)}</h3><p>${esc(desc)}</p></div>`;
  }

  function trackCard(t){
    const phaseLabel = {1:'Basic',2:'Intermediate',3:'Advanced',4:'Professional'}[t.phase] || 'All';
    const p = state.progress || {installed:[],completed:[],nextId:null};
    const st = p.completed.includes(t.id) ? 'done' : (p.installed.includes(t.id) ? 'inst' : (p.nextId===t.id ? 'next' : 'lock'));
    const stText = {done:'✔ completed',inst:'◉ installed',next:'→ next',lock:'locked'}[st];
    return `<a class="track-card" href="#/learn/${encodeURIComponent(t.id)}">
      <div class="track-top">
        <div class="track-id-wrap"><img class="nx-logo" src="${esc(t.logo || './logos/'+t.id+'.svg')}" alt="${esc(t.name)} logo" loading="lazy" />
          <span class="track-cat" style="--c:${esc(t.color)}">#${t.seq} · ${esc(t.category)}</span></div>
        <span class="track-prio phase-pill p${esc(String(t.phase||1))}">Phase ${esc(String(t.phase||1))} · ${esc(phaseLabel)}</span>
      </div>
      <div class="track-name">${esc(t.name)}</div>
      <p class="track-desc">${esc(t.concepts)}</p>
      <div class="track-meta">
        <span>${t.plannedLevels} levels</span>
        <span class="muted">•</span>
        <span class="l-badge ${st}">${stText}</span>
        <span class="arrow">→</span>
      </div>
    </a>`;
  }

  function renderHome(){
    document.title = 'NEXORA Universe — Learn to Code, From First Line to Pro';
    app.innerHTML = hero() + homeSections();
    bindLadderActions();
    $$('.pill[data-cat]').forEach(p => p.addEventListener('click', () => {
      state.filter.cat = p.dataset.cat; state.filter.q=''; state.filter.prio='All'; state.filter.phase='All'; location.hash = '#/catalog';
    }));
    $$('[data-phase]').forEach(a => a.addEventListener('click', (e) => {
      const ph = a.getAttribute('data-phase');
      if(ph){ state.filter.phase = ph; state.filter.cat='All'; state.filter.q=''; state.filter.prio='All'; }
    }));
  }
  function renderLadder(){
    document.title = 'My Ladder — NEXORA Universe';
    const p = state.progress;
    const tracks = state.catalog.tracks.slice().sort((a,b)=>a.seq-b.seq);
    const inst = new Set(p.installed), comp = new Set(p.completed);
    const pct = Math.round((p.completedCount / p.total) * 100);
    app.innerHTML = `
    <section class="page-head"><div class="container">
      <div class="eyebrow">Your one-by-one path</div>
      <h1>120 concepts. One step at a time.</h1>
      <p class="lead">Start with #1 (Basic). Complete a concept, then run the command to install the next — from first line to professional.</p>
    </div></section>
    <section class="section-tight"><div class="container">
      ${ladderBanner()}
      ${[1,2,3,4].map(ph=>{
        const pts = tracks.filter(t=>t.phase===ph);
        const done = pts.filter(t=>comp.has(t.id)).length;
        return `<div class="ladder-phase">
          <div class="ladder-phase-head"><h3>Phase ${ph} — ${esc((state.catalog.phases||[]).find(x=>x.phase===ph)?.name.replace(/^Phase \d+ — /,'') || '')}</h3><span class="muted">${done}/${pts.length} completed</span></div>
          <div class="ladder-list">
            ${pts.map(t=>{
              const isComp = comp.has(t.id), isInst = inst.has(t.id), isNext = p.nextId===t.id;
              const badge = isComp ? '<span class="l-badge done">✔ completed</span>' : (isInst ? '<span class="l-badge inst">◉ installed</span>' : (isNext ? '<span class="l-badge next">→ next</span>' : '<span class="l-badge lock">locked</span>'));
              return `<div class="ladder-row ${isInst?'is-inst':''}">
                <span class="ladder-seq">#${t.seq}</span>
                <img class="nx-logo-sm" src="${esc(t.logo || './logos/'+t.id+'.svg')}" alt="" loading="lazy" />
                <a class="ladder-name" href="#/learn/${encodeURIComponent(t.id)}">${esc(t.name)}</a>
                <span class="ladder-cat muted">${esc(t.category)}</span>
                ${badge}
                <code class="ladder-cmd">nexora install ${t.id}</code>
              </div>`;
            }).join('')}
          </div>
        </div>`;
      }).join('')}
    </div></section>`;
    bindLadderActions();
  }

  function renderCatalog(){
    const c = state.catalog;
    document.title = 'Catalog — NEXORA Universe';
    const cats = ['All', ...new Set(c.tracks.map(t=>t.category))];
    const prios = ['All','P1','P2','P3'];
    const phases = ['All','1','2','3','4'];
    const phaseNames = {All:'All phases', '1':'Phase 1 — Basic', '2':'Phase 2 — Intermediate', '3':'Phase 3 — Advanced', '4':'Phase 4 — Professional'};
    const filtered = c.tracks.filter(t => {
      const q = state.filter.q.toLowerCase();
      const matchQ = !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || t.concepts.toLowerCase().includes(q);
      const matchC = state.filter.cat === 'All' || t.category === state.filter.cat;
      const matchP = state.filter.prio === 'All' || t.priority === state.filter.prio;
      const matchPhase = state.filter.phase === 'All' || String(t.phase) === String(state.filter.phase);
      return matchQ && matchC && matchP && matchPhase;
    });
    const totalLevels = filtered.reduce((s,t)=>s+t.plannedLevels,0);
    app.innerHTML = `
    <section class="page-head">
      <div class="container">
        <div class="eyebrow">Full catalog</div>
        <h1>Every language. Every concept.</h1>
        <p class="lead">${c.stats.tracks} tracks · ${formatNum(c.stats.plannedLevels)}+ planned levels · videos, live examples, simulations, and practice for each.</p>
      </div>
    </section>
    <section class="section-tight">
      <div class="container">
        <div class="phase-tabs">
          ${phases.map(p=>`<button class="phase-tab ${String(state.filter.phase)===String(p)?'active':''}" data-ptab="${p}">${esc(phaseNames[p])}</button>`).join('')}
        </div>
        <div class="filters">
          <input id="q" class="input" type="search" placeholder="Search language or concept (e.g. Python, networking, SQL)..." value="${esc(state.filter.q)}" />
          <select id="cat" class="input select">
            ${cats.map(x=>`<option ${x===state.filter.cat?'selected':''}>${esc(x)}</option>`).join('')}
          </select>
          <select id="prio" class="input select">
            ${prios.map(x=>`<option value="${x}" ${x===state.filter.prio?'selected':''}>${x==='All'?'All priorities':'Priority '+x}</option>`).join('')}
          </select>
        </div>
        <div class="results-bar">
          <span><strong>${filtered.length}</strong> tracks</span>
          <span class="muted">·</span>
          <span><strong>${formatNum(totalLevels)}</strong> planned levels</span>
          <span class="muted" style="margin-left:auto;font-size:13px">One-by-one: <code>nexora install</code> → complete → next command shown</span>
        </div>
        <div class="track-grid">
          ${filtered.map(trackCard).join('') || `<div class="empty">No tracks match "${esc(state.filter.q)}". Try another search.</div>`}
        </div>
      </div>
    </section>`;
    $('#q').addEventListener('input', e => { state.filter.q = e.target.value; renderCatalog(); $('#q').focus(); });
    $('#cat').addEventListener('change', e => { state.filter.cat = e.target.value; renderCatalog(); });
    $('#prio').addEventListener('change', e => { state.filter.prio = e.target.value; renderCatalog(); });
    $$('.phase-tab[data-ptab]').forEach(b => b.addEventListener('click', () => { state.filter.phase = b.dataset.ptab; renderCatalog(); }));
  }

  function renderTrack(id){
    const t = state.catalog.tracks.find(x=>x.id===id);
    if(!t){ location.hash = '#/catalog'; return; }
    document.title = `${t.name} — NEXORA Universe`;
    const levels = makeSampleLevels(t);
    const p = state.progress || {installed:[],completed:[]};
    const installed = p.installed.includes(t.id), completed = p.completed.includes(t.id);
    const stLabel = completed ? '✔ completed' : (installed ? '◉ installed' : 'locked (install when it is your turn)');
    app.innerHTML = `
    <section class="page-head">
      <div class="container">
        <a class="back-link" href="#/ladder">← Back to my ladder</a>
        <div class="eyebrow" style="margin-top:14px">Concept #${t.seq} · Phase ${t.phase} · ${esc(t.category)}</div>
        <h1>${esc(t.name)}</h1>
        <p class="lead">${esc(t.concepts)}</p>
        <div class="track-hero-meta">
          <span class="meta-chip"><strong>${t.plannedLevels}</strong> planned levels</span>
          <span class="meta-chip">Your status: <strong>${stLabel}</strong></span>
          <span class="meta-chip"><code>nexora install ${t.id}</code></span>
        </div>
        <div class="next-cmd-box" style="margin-top:18px;max-width:820px">
          <div>
            <div class="next-cmd-label">One-by-one install</div>
            <code>${completed ? 'nexora status  # this concept is complete' : (installed ? 'nexora complete '+t.id+'  # then install the next one' : 'nexora install '+t.id)}</code>
          </div>
          <div class="next-cmd-actions">
            ${installed && !completed ? `<button class="btn btn-primary btn-small" id="detailCompleteBtn">Complete ✓</button>` : ''}
            <a class="btn btn-outline btn-small" href="#/ladder">My ladder</a>
          </div>
        </div>
      </div>
    </section>
    <section class="section-tight">
      <div class="container split">
        <div>
          <h3 style="margin-bottom:14px">How you'll learn ${esc(t.name)}</h3>
          <div class="format-list">
            ${t.formats.map((f,i)=>`<div class="format-item"><span class="format-n">${i+1}</span><div><strong>${esc(cap(f))}</strong><div class="muted" style="font-size:13px">${formatDesc(f)}</div></div></div>`).join('')}
          </div>
          <div class="note-box" style="margin-top:20px">
            <strong>Roadmap status:</strong> This track is part of the approved 1000+ level NEXORA Universe plan. Levels are being built in phases (P1 first). You can use the <a href="#/playground">Live Playground</a> now for hands-on practice.
          </div>
        </div>
        <div>
          <h3 style="margin-bottom:14px">Level roadmap (preview)</h3>
          <div class="level-list">
            ${levels.map(l=>`<div class="level-row">
              <span class="level-num">${esc(l.code)}</span>
              <div class="level-info"><div class="level-name">${esc(l.title)}</div><div class="level-sub">${esc(l.kind)}</div></div>
              <span class="level-badge">${esc(l.status)}</span>
            </div>`).join('')}
            <div class="level-row muted-row"><span class="level-num">…</span><div class="level-info"><div class="level-name">+ ${t.plannedLevels - levels.length} more levels</div><div class="level-sub">Progressing from beginner → advanced → projects</div></div></div>
          </div>
        </div>
      </div>
    </section>`;
    const dcb = $('#detailCompleteBtn');
    if(dcb) dcb.addEventListener('click', async () => {
      await progressAction('complete', t.id);
      toast('Concept complete! Next command: '+state.progress.installCommand);
      route();
    });
  }

  function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
  function formatDesc(f){
    const m = {
      'video lesson':'Short, focused explanation of the concept (the why + the how).',
      'live example':'Editable, runnable code you can change and explore.',
      'simulation/visualizer':'See the concept in motion (memory, packets, algorithms, flows).',
      'practice mission':'Hands-on challenge to lock it in.',
      'quiz/checkpoint':'Quick check to confirm understanding.'
    }; return m[f] || 'Hands-on learning.';
  }
  function makeSampleLevels(t){
    const base = [
      ['01','Introduction to '+t.name,'video lesson + live example'],
      ['02','Core concepts & mental model','visualizer / simulation'],
      ['03','Hands-on: your first '+t.name+' exercise','practice mission'],
      ['04','Common mistakes & debugging','bug hunt'],
      ['05','Real-world example','live project example'],
      ['06','Checkpoint quiz','quiz/checkpoint'],
    ];
    return base.map(([n,title,kind])=>({code: t.id.toUpperCase().slice(0,4)+'-'+n, title, kind, status:'planned'}));
  }
  function renderPaths(){
    document.title = 'Learning Paths — NEXORA Universe';
    const paths = [
      {name:'Absolute Beginner', who:'Never coded before', color:'#16a34a', steps:['Computer Basics','How the Internet Works','HTML','CSS','JavaScript','Build Real Projects']},
      {name:'Web Developer', who:'Build websites & web apps', color:'#7c6cff', steps:['HTML','CSS','JavaScript','TypeScript','React','Node.js / APIs','SQL','Git & GitHub']},
      {name:'CS Foundations', who:'Understand how computers work', color:'#0f766e', steps:['Binary & Logic','C / Memory','Data Structures','Algorithms','Operating Systems','Networking']},
      {name:'Backend / APIs', who:'Build servers & systems', color:'#d97706', steps:['Python or Java','SQL & DB Design','Node.js / Express','HTTP & APIs','Auth & Security','Docker']},
      {name:'Pro / Interview', who:'Level up as a developer', color:'#dc2626', steps:['Data Structures','Algorithms','System Design','Design Patterns','Testing','Interview Prep']},
    ];
    app.innerHTML = `
    <section class="page-head"><div class="container">
      <div class="eyebrow">Learning paths</div>
      <h1>Know exactly what to learn next.</h1>
      <p class="lead">Structured paths from first-time beginner to professional developer. Pick a goal — follow the path.</p>
    </div></section>
    <section class="section-tight"><div class="container">
      <div class="paths-grid">
        ${paths.map(p=>`<div class="path-card">
          <div class="path-top" style="--pc:${p.color}"><div class="path-name">${esc(p.name)}</div><div class="path-who">${esc(p.who)}</div></div>
          <ol class="path-steps">${p.steps.map((s,i)=>`<li><span class="step-n">${i+1}</span><span>${esc(s)}</span></li>`).join('')}</ol>
        </div>`).join('')}
      </div>
    </div></section>`;
  }

  let installTimer = null;
  function osHint(){
    const ua = (navigator.userAgent || '').toLowerCase();
    if(/android/.test(ua)) return {name:'Android / Termux', id:'pip'};
    if(/windows/.test(ua)) return {name:'Windows', id:'pip'};
    if(/iphone|ipad|ipod/.test(ua)) return {name:'iOS / iPadOS', id:'pwa'};
    if(/macintosh|mac os/.test(ua)) return {name:'macOS', id:'curl'};
    return {name:'Linux', id:'curl'};
  }
  function cmdBlock(label, code, rec){
    return `<div class="cmd-block ${rec?'nx-cmd-rec':''}">
      <div class="cmd-label">${esc(label)} ${rec?'<span class="nx-rec-tag">★ best for your device</span>':''}
        <button class="nx-copy" data-copy="${esc(code)}">Copy</button></div>
      <pre><code>${esc(code)}</code></pre></div>`;
  }
  function termLine(cmd, out, ok=true){
    const el = $('#installTerminal'); if(!el) return;
    const div = document.createElement('div');
    div.className = 'nx-term-line';
    div.innerHTML = `<div class="nx-term-cmd"><span>$</span> ${esc(cmd)}</div><div class="nx-term-out ${ok?'':'err'}">${esc(out)}</div>`;
    el.appendChild(div); el.scrollTop = el.scrollHeight;
  }
  async function runLiveCommand(raw){
    const cmd = String(raw || '').trim();
    if(!cmd) return;
    if(cmd === 'clear'){ const el=$('#installTerminal'); if(el) el.innerHTML=''; return; }
    const parts = cmd.split(/\s+/);
    const sub = (parts[0] === 'nexora' || parts[0] === 'nexora-universe') ? (parts[1] || 'status') : parts[0];
    try {
      let out = '';
      if(sub === 'status' || sub === 'phases'){
        const st = state.progress;
        out = `NEXORA Universe ${state.catalog.version} · ${st.completedCount}/${st.total} completed · ${st.installedCount} installed · ${st.xp} XP\nCurrent: ${st.current ? '#'+st.current.seq+' '+st.current.name : 'all done'}\n${st.installCommand}`;
      } else if(sub === 'catalog'){
        out = state.catalog.tracks.slice().sort((a,b)=>a.seq-b.seq).map(t=>`#${String(t.seq).padStart(3,'0')} ${t.name} (${t.id})`).join('\n');
      } else if(sub === 'install'){
        const id = parts[2] || state.progress.nextId;
        if(!id) throw new Error('nothing left to install');
        const ok = await progressAction('install', {id});
        out = ok ? `Installed ${id} · now: ${state.progress.installCommand}` : 'install failed';
      } else if(sub === 'complete'){
        const ok = await progressAction('complete', parts[2] || state.progress.currentId);
        out = ok ? `Completed · next: ${state.progress.installCommand}` : 'complete failed';
      } else if(sub === 'next'){
        const ok = await progressAction('install-next', {});
        out = ok ? `Completed + installed #${state.progress.current.seq} ${state.progress.current.name}\nNext: ${state.progress.installCommand}` : 'next failed';
      } else if(sub === 'setup' && parts[2] === '--phase'){
        const ph = Number(parts[3] || 1);
        const ok = await progressAction('setup-phase', {phase: ph});
        out = ok ? `Phase ${ph} installed · ${state.progress.installedCount} installed · ladder head: ${state.progress.installCommand}` : 'setup failed';
      } else if(sub === 'doctor'){
        const h = await (await fetch('./api/health', {cache:'no-store'}).catch(()=>null))?.json?.();
        out = h ? `OK · version ${h.version} · live local server · config ${h.config}` : 'Static / PWA mode (open via `nexora serve` for live installs)';
      } else if(sub === 'help'){
        out = 'Live commands: status | catalog | phases | install [id] | complete [id] | next | setup --phase N | doctor | clear';
      } else if(/^https?:\/\//.test(cmd)){
        out = 'Copy this install command and run it in your terminal (browser cannot install packages).';
      } else {
        throw new Error('unknown command — try "help"');
      }
      termLine(cmd, out, true);
      if(/install|complete|next|setup/.test(sub)){
        window.NexoraUI?.renderHUD?.();
        refreshInstallLive();
        if(sub === 'complete' || sub === 'next') window.NexoraUI?.celebrate?.();
      }
    } catch(e){
      termLine(cmd, 'Error: ' + e.message, false);
    }
  }
  async function refreshInstallLive(){
    const progEl = $('#ilProg'); if(!progEl) return;
    const p = state.progress;
    progEl.textContent = `${p.completedCount}/${p.total}`;
    $('#ilInst').textContent = String(p.installedCount);
    $('#ilXp').textContent = String(p.xp || 0);
    $('#ilCmd').textContent = p.installCommand;
    $('#ilNextName').textContent = p.next ? `#${p.next.seq} ${p.next.name} · Phase ${p.next.phase}` : 'All 120 concepts complete 🎉';
    const health = $('#installHealth');
    try {
      const r = await fetch('./api/health', {cache:'no-store'});
      const h = await r.json();
      health.innerHTML = `<span class="nx-live-dot"></span> LIVE · v${esc(h.version)} · loopback`;
      health.className = 'nx-live-ok';
    } catch(e){
      health.innerHTML = `<span class="nx-live-off"></span> Public / PWA mode`;
      health.className = 'nx-live-offline';
    }
  }
  function phaseCard(p){
    const num = p.phase;
    const names = {1:'Basic',2:'Intermediate',3:'Advanced',4:'Professional'};
    const icons = {1:'🌱',2:'🔧',3:'🚀',4:'🏆'};
    const installed = state.progress.installed || [];
    const completed = state.progress.completed || [];
    const tids = (state.catalog.tracks || []).filter(t=>t.phase===num).map(t=>t.id);
    const inst = tids.filter(x=>installed.includes(x)).length;
    const done = tids.filter(x=>completed.includes(x)).length;
    const pct = tids.length ? Math.round(done/tids.length*100) : 0;
    return `<div class="phase-card phase-${num}">
      <div class="phase-top">
        <span class="phase-badge">Phase ${num}</span>
        <span class="phase-icon">${icons[num]||'•'}</span>
      </div>
      <div class="phase-name">${esc((p.name||names[num]||'').replace(/^Phase \d+ — /,''))}</div>
      <p class="phase-desc">${esc(p.desc)}</p>
      <div class="phase-meta">
        <span><strong>${p.tracks}</strong> tracks</span>
        <span class="muted">·</span>
        <span><strong>${formatNum(p.plannedLevels)}</strong> levels</span>
        <span class="muted">·</span>
        <span><strong>${done}</strong>/${p.tracks} done</span>
      </div>
      <div class="progress-track" style="margin:10px 0"><div class="progress-fill" style="width:${pct}%"></div></div>
      <div class="phase-actions">
        <button class="btn btn-small ${num===1?'btn-primary':'btn-outline'}" data-phase-install="${num}">▶ Install phase ${num}</button>
        <a class="btn btn-small btn-ghost" href="#/catalog" data-phase="${num}">Explore</a>
      </div>
    </div>`;
  }

  function renderInstall(){
    document.title = 'Install — NEXORA Universe';
    const phases = (state.catalog && state.catalog.phases) || [];
    const os = osHint();
    const p = state.progress;
    app.innerHTML = `
    <section class="page-head"><div class="container">
      <div class="eyebrow">Install & run · live console</div>
      <h1>One command. Every device.</h1>
      <p class="lead">Detected <strong>${esc(os.name)}</strong> — recommended path marked <span class="nx-rec-tag">★</span>. Run real install/complete commands right here in the live console, or copy the one-liner for your terminal.</p>
    </div></section>
    <section class="section-tight"><div class="container">

      <div class="install-live" id="installLive">
        <div class="install-live-head">
          <strong>🟢 LIVE INSTALL CONSOLE</strong>
          <span id="installHealth" class="nx-live-ok">checking…</span>
          <button class="btn btn-ghost btn-small" id="installRefresh">↻ Refresh</button>
        </div>
        <div class="nx-gam-row" style="padding:14px 0 10px">
          <div><span class="nx-gam-num" id="ilProg">${p.completedCount}/${p.total}</span><small>Concepts completed</small></div>
          <div><span class="nx-gam-num" id="ilInst">${p.installedCount}</span><small>Installed packs</small></div>
          <div><span class="nx-gam-num" id="ilXp">${p.xp||0}</span><small>XP earned</small></div>
          <div><span class="nx-gam-num">v${esc(state.catalog.version)}</span><small>Version</small></div>
        </div>
        <div class="next-cmd-box">
          <div>
            <div class="next-cmd-label">Exact next command</div>
            <code id="ilCmd">${esc(p.installCommand)}</code>
            <div class="muted" style="font-size:13px;margin-top:6px" id="ilNextName">${p.next ? '#'+p.next.seq+' '+esc(p.next.name)+' · Phase '+p.next.phase : 'All 120 concepts complete 🎉'}</div>
          </div>
          <div class="next-cmd-actions">
            <button class="btn btn-ghost btn-small" data-live="complete">✓ Complete current</button>
            <button class="btn btn-outline btn-small" data-live="install-next">▶ Install next</button>
            <button class="btn btn-primary btn-small" data-live="copy-next">Copy command</button>
          </div>
        </div>
      </div>

      <div class="nx-term">
        <div class="nx-term-head"><span>⌨️ LIVE TERMINAL — try <code>nexora status</code>, <code>nexora install html</code>, <code>nexora setup --phase 1</code></span><button class="nx-copy" data-copy="nexora status">Copy</button></div>
        <div class="nx-term-body" id="installTerminal">
          <div class="nx-term-line"><div class="nx-term-cmd"><span>$</span> nexora doctor</div><div class="nx-term-out">Ready. Type a command or click any Install/Complete button above.</div></div>
        </div>
        <div class="nx-term-input"><span>$</span><input id="nxTermCmd" autocomplete="off" spellcheck="false" placeholder="nexora status" /><button id="nxTermRun" class="btn btn-primary btn-small">Run ▶</button></div>
      </div>

      <div class="install-card" style="margin-top:18px">
        <div class="install-head"><span class="install-icon">🧭</span><h3>One concept at a time (default)</h3></div>
        <p class="muted">Install one concept → learn & complete it → get the exact command for the next one. Or bulk-install a whole phase below.</p>
        <div class="phases-grid" style="margin-top:16px">${phases.map(phaseCard).join('')}</div>
        ${cmdBlock('One-by-one ladder commands', 'nexora                      # start (installs concept #1)\nnexora status               # see the full 120-concept ladder\nnexora complete             # complete current → prints next command\nnexora install              # install the next concept in your ladder\nnexora install html         # install a specific concept (or #num / name)\nnexora next                 # complete current + install next in one step\nnexora setup --phase 1      # optional: bulk-install a whole phase')}
      </div>

      <div class="install-grid">
        <div class="install-card ${os.id==='pip'?'nx-card-rec':''}">
          <div class="install-head"><span class="install-icon">📦</span><h3>pip install (recommended)</h3></div>
          <p class="muted">Works on Mac, Windows, Linux, Android (Termux). Needs Python 3.9+.</p>
          ${cmdBlock('Install', 'pip install git+https://github.com/agastyatomar/NEXORA-Universe.git', os.id==='pip')}
          ${cmdBlock('Run', 'nexora\n# or: nexora serve --port 8777')}
          <p class="muted" style="font-size:13px">Then open <code>http://127.0.0.1:8777</code> (opens automatically).</p>
        </div>
        <div class="install-card">
          <div class="install-head"><span class="install-icon">🧰</span><h3>Git clone (developers)</h3></div>
          <p class="muted">Clone the repo and run locally. No dependencies needed.</p>
          ${cmdBlock('Clone & run', 'git clone https://github.com/agastyatomar/NEXORA-Universe.git\ncd NEXORA-Universe\npython -m nexora_universe setup --phase 1\npython -m nexora_universe serve')}
          ${cmdBlock('Or serve the web folder directly', 'python -m http.server 8777 -d nexora_universe/web')}
        </div>
        <div class="install-card ${os.id==='curl'?'nx-card-rec':''}">
          <div class="install-head"><span class="install-icon">⚡</span><h3>curl / wget quick install</h3></div>
          <p class="muted">One-liner for Mac / Linux / Termux (installs from GitHub and runs).</p>
          ${cmdBlock('curl', 'curl -fsSL https://raw.githubusercontent.com/agastyatomar/NEXORA-Universe/main/scripts/install.sh | bash', os.id==='curl')}
          ${cmdBlock('wget', 'wget -qO- https://raw.githubusercontent.com/agastyatomar/NEXORA-Universe/main/scripts/install.sh | bash')}
        </div>
        <div class="install-card ${os.id==='pwa'?'nx-card-rec':''}">
          <div class="install-head"><span class="install-icon">📱</span><h3>Install as App (PWA)</h3></div>
          <p class="muted">Install NEXORA Universe like a native app — on desktop or phone.</p>
          <ul class="checklist" style="margin-top:10px">
            <li><span class="check">✓</span><span><strong>Desktop (Chrome/Edge):</strong> click the install icon in the address bar, or "Install App" button</span></li>
            <li><span class="check">✓</span><span><strong>Android (Chrome):</strong> menu → "Add to Home screen" / "Install app"</span></li>
            <li><span class="check">✓</span><span><strong>iPhone/iPad (Safari):</strong> Share → "Add to Home Screen"</span></li>
            <li><span class="check">✓</span><span><strong>Mac (Safari/Chrome):</strong> Add to Dock / Install</span></li>
          </ul>
          <div class="btn-row"><button id="installBtn2" class="btn btn-primary btn-small">Install App</button> <span id="installMsg" class="muted" style="font-size:13px"></span></div>
        </div>
      </div>

      <div class="install-card" style="margin-top:18px">
        <div class="install-head"><span class="install-icon">📄</span><h3>120 concepts — video links + summary + what to learn (TXT)</h3></div>
        <p class="muted">One master text file with every concept's verified full-course YouTube link, real video summary, all topics and objectives to learn, hands-on levels, key example, and next CLI command. Send a new YouTube link for any concept number and it gets updated in this same file.</p>
        <div class="btn-row" style="margin-top:12px">
          <a class="btn btn-primary btn-small" href="./NEXORA-120-concepts-video-list.txt" download>⬇ Download 120-concept TXT</a>
          <a class="btn btn-outline btn-small" href="./NEXORA-120-concepts-video-list.txt" target="_blank" rel="noopener">Open in browser ↗</a>
        </div>
      </div>

      <div class="note-box" style="margin-top:24px">
        <strong>Public web app (no install):</strong> <a href="https://agastyatomar.github.io/NEXORA-Universe/" target="_blank" rel="noopener">agastyatomar.github.io/NEXORA-Universe</a> — works in any browser as an offline PWA.<br />
        <strong>LAN / all devices on your network:</strong> run <code>nexora serve --host 0.0.0.0 --port 8777</code> then open <code>http://YOUR-IP:8777</code> from any phone/tablet/computer on the same Wi-Fi.
      </div>
    </div></section>`;

    clearInterval(installTimer);
    installTimer = setInterval(() => { if(state.route.startsWith('#/install')) refreshInstallLive(); else clearInterval(installTimer); }, 4000);
    refreshInstallLive();

    $$('[data-phase]').forEach(a => a.addEventListener('click', () => {
      state.filter.phase = a.getAttribute('data-phase');
      state.filter.cat='All'; state.filter.q=''; state.filter.prio='All';
    }));
    $$('[data-copy]').forEach(b => b.addEventListener('click', () => {
      const t = b.dataset.copy;
      navigator.clipboard?.writeText(t).then(()=>toast('Copied to clipboard ✓')).catch(()=>toast('Select & copy manually'));
    }));
    $$('[data-phase-install]').forEach(b => b.addEventListener('click', () => {
      const ph = b.dataset.phaseInstall;
      runLiveCommand(`nexora setup --phase ${ph}`);
    }));
    $$('[data-live]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.live;
      if(k === 'copy-next'){ const cmd = $('#ilCmd').textContent; navigator.clipboard?.writeText(cmd).then(()=>toast('Copied: '+cmd)); }
      else runLiveCommand('nexora ' + k);
    }));
    $('#installRefresh')?.addEventListener('click', () => { refreshInstallLive(); toast('Live state refreshed'); });
    $('#nxTermRun')?.addEventListener('click', () => {
      const inp = $('#nxTermCmd'); runLiveCommand(inp.value); inp.value='';
    });
    $('#nxTermCmd')?.addEventListener('keydown', e => {
      if(e.key === 'Enter'){ e.preventDefault(); $('#nxTermRun').click(); }
    });
    const btn = $('#installBtn2');
    btn.addEventListener('click', async () => {
      if (window._deferredPrompt) {
        window._deferredPrompt.prompt();
        const r = await window._deferredPrompt.userChoice;
        $('#installMsg').textContent = r.outcome === 'accepted' ? 'Installed!' : 'Install dismissed.';
        window._deferredPrompt = null;
      } else {
        $('#installMsg').textContent = 'Use your browser menu: "Install app" / "Add to Home Screen".';
      }
    });
  }
  function renderPlayground(){
    document.title = 'Live Playground — NEXORA Universe';
    app.innerHTML = `
    <section class="page-head"><div class="container">
      <div class="eyebrow">Live playground</div>
      <h1>Don't just read it. Run it.</h1>
      <p class="lead">A real, runnable example — right in your browser. Edit the code and hit Run. This is how every NEXORA lesson feels.</p>
    </div></section>
    <section class="section-tight"><div class="container">
      <div class="playground">
        <div class="pg-editor">
          <div class="pg-head"><span>editor.js</span><div class="pg-actions">
            <select id="pgSample" class="input select small-select">
              <option value="js">JavaScript: Hello</option>
              <option value="loop">JavaScript: Loop</option>
              <option value="dom">HTML: Live page</option>
              <option value="algo">Algorithm: Bubble sort (visual)</option>
            </select>
            <button id="runBtn" class="btn btn-primary btn-small">Run ▶</button>
          </div></div>
          <textarea id="codeIn" class="code-input" spellcheck="false"></textarea>
        </div>
        <div class="pg-output">
          <div class="pg-head"><span>output</span><span class="muted" id="pgStatus">ready</span></div>
          <div id="codeOut" class="code-output"></div>
          <div id="viz" class="viz hidden"></div>
        </div>
      </div>

      <div class="sim-section">
        <h3 style="margin-bottom:8px">Real simulation: how a web request travels</h3>
        <p class="muted" style="margin-bottom:16px;max-width:760px">This is the kind of live simulation NEXORA uses to explain concepts. Press "Send request" to watch a packet travel from Browser → DNS → Server → back.</p>
        <div class="sim-card">
          <div class="sim-flow">
            <div class="sim-node" id="n-browser"><div class="sim-icon">🖥️</div><div class="sim-label">Browser</div><div class="sim-sub">you</div></div>
            <div class="sim-wire"><div class="sim-packet" id="pkt1"></div></div>
            <div class="sim-node" id="n-dns"><div class="sim-icon">📒</div><div class="sim-label">DNS</div><div class="sim-sub">find address</div></div>
            <div class="sim-wire"><div class="sim-packet" id="pkt2"></div></div>
            <div class="sim-node" id="n-server"><div class="sim-icon">🗄️</div><div class="sim-label">Server</div><div class="sim-sub">nexora.dev</div></div>
          </div>
          <div class="sim-controls">
            <button id="simBtn" class="btn btn-primary btn-small">Send request ▶</button>
            <span id="simLog" class="sim-log muted">Click "Send request" to start the simulation.</span>
          </div>
        </div>
      </div>
    </div></section>`;

    const samples = {
      js: `// JavaScript — your first program\nconst name = "NEXORA learner";\nconst levels = 1000;\n\nfunction welcome(user, total) {\n  return \`Hello, \${user}! \${total}+ levels are waiting for you.\`;\n}\n\nconsole.log(welcome(name, levels));\nconsole.log("2 + 3 =", 2 + 3);\nconsole.log("You are ready to build.");`,
      loop: `// See a loop work step by step\nconst fruits = ["apple", "banana", "mango"];\n\nfor (let i = 0; i < fruits.length; i++) {\n  console.log(\`Item \${i}: \${fruits[i]}\`);\n}\n\nconsole.log("Total:", fruits.length);`,
      dom: `<!-- HTML — live preview -->\n<div style="font-family:system-ui;padding:16px">\n  <h2 style="color:#0f766e;margin:0 0 8px">Hello, Web!</h2>\n  <p>This HTML renders live. Change it and hit Run.</p>\n  <button onclick="this.textContent='You clicked me!'"\n    style="padding:10px 16px;border:0;border-radius:8px;background:#0f766e;color:#fff;font-weight:700;cursor:pointer">\n    Click me\n  </button>\n</div>`,
      algo: `// Algorithm visualizer: Bubble Sort\n// Watch the bars sort step by step\nconst arr = [38, 12, 45, 7, 29, 18, 4];\nvisualizeSort(arr);`
    };
    const codeIn = $('#codeIn');
    const codeOut = $('#codeOut');
    const viz = $('#viz');
    const status = $('#pgStatus');

    function loadSample(k){
      codeIn.value = samples[k] || samples.js;
      codeOut.innerHTML = '<span class="muted">Press Run to see output.</span>';
      viz.innerHTML=''; viz.classList.add('hidden');
    }
    $('#pgSample').addEventListener('change', e => loadSample(e.target.value));
    loadSample('js');

    $('#runBtn').addEventListener('click', () => {
      const mode = $('#pgSample').value;
      codeOut.innerHTML = ''; viz.innerHTML=''; viz.classList.add('hidden');
      status.textContent = 'running...';
      try {
        if (mode === 'dom') {
          codeOut.innerHTML = `<iframe id="preview" sandbox="allow-scripts" style="width:100%;height:260px;border:1px solid var(--line);border-radius:10px;background:#fff"></iframe>`;
          $('#preview').srcdoc = codeIn.value;
          status.textContent = 'rendered';
          return;
        }
        if (mode === 'algo') {
          runSortVisualizer();
          status.textContent = 'visualized';
          return;
        }
        const logs = [];
        const fakeConsole = { log: (...a) => logs.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')), error: (...a)=>logs.push('Error: '+a.join(' ')) };
        const fn = new Function('console','visualizeSort', codeIn.value);
        fn(fakeConsole, (arr)=>window._vizSort=arr);
        codeOut.innerHTML = logs.length ? logs.map(l=>`<div class="out-line">${esc(l)}</div>`).join('') : '<span class="muted">(no output)</span>';
        status.textContent = 'done';
      } catch (e) {
        codeOut.innerHTML = `<div class="out-line err">${esc(e.message)}</div>`;
        status.textContent = 'error';
      }
    });

    function runSortVisualizer(){
      let arr;
      try {
        const fn = new Function('visualizeSort', codeIn.value);
        fn((a)=>{ arr = a.slice(); });
      } catch(e){ arr = [38,12,45,7,29,18,4]; }
      if(!arr) arr = [38,12,45,7,29,18,4];
      viz.classList.remove('hidden');
      const max = Math.max(...arr);
      const render = (a, hi=[]) => {
        viz.innerHTML = `<div class="bars">${a.map((v,i)=>`<div class="bar-wrap"><div class="bar ${hi.includes(i)?'bar-hi':''}" style="height:${Math.max(10,(v/max)*160)}px"></div><span class="bar-v">${v}</span></div>`).join('')}</div><div class="muted" style="font-size:12px;margin-top:8px">Bubble sort — comparing/swapping adjacent values until sorted.</div>`;
      };
      const steps = [];
      const a = arr.slice();
      for(let i=0;i<a.length;i++){
        for(let j=0;j<a.length-i-1;j++){
          steps.push({a:a.slice(), hi:[j,j+1]});
          if(a[j]>a[j+1]){ [a[j],a[j+1]]=[a[j+1],a[j]]; steps.push({a:a.slice(), hi:[j,j+1]}); }
        }
      }
      steps.push({a:a.slice(), hi:[]});
      let k=0; render(steps[0].a, steps[0].hi);
      const timer = setInterval(()=>{
        k++; if(k>=steps.length){ clearInterval(timer); render(steps[steps.length-1].a,[]); return; }
        render(steps[k].a, steps[k].hi);
      }, 450);
    }

    // simulation
    $('#simBtn').addEventListener('click', runSim);
  }

  function runSim(){
    const log = $('#simLog');
    const pkt1 = $('#pkt1'), pkt2 = $('#pkt2');
    const nodes = ['n-browser','n-dns','n-server'].map(id=>$('#'+id));
    nodes.forEach(n=>n.classList.remove('active'));
    pkt1.style.left='0%'; pkt1.style.opacity='0'; pkt2.style.left='0%'; pkt2.style.opacity='0';
    const steps = [
      {t:0, msg:'Browser: "I need nexora.dev" — creating a request...', node:0, p:null},
      {t:700, msg:'DNS: looking up nexora.dev → 93.184.216.34', node:1, p:1, pos:'100%'},
      {t:1600, msg:'Server: received request, preparing response (200 OK)...', node:2, p:2, pos:'100%'},
      {t:2600, msg:'Browser: response received! Rendering the page. ✅', node:0, p:2, pos:'0%'},
    ];
    log.textContent = 'Starting...';
    steps.forEach(s => setTimeout(()=>{
      log.textContent = s.msg;
      nodes.forEach(n=>n.classList.remove('active'));
      nodes[s.node].classList.add('active');
      if(s.p===1){ pkt1.style.opacity='1'; pkt1.style.left=s.pos; }
      if(s.p===2){ pkt2.style.opacity='1'; pkt2.style.left=s.pos; }
    }, s.t));
  }
  function renderAbout(){
    document.title = 'About — NEXORA Universe';
    const c = state.catalog;
    app.innerHTML = `
    <section class="page-head"><div class="container">
      <div class="eyebrow">About</div>
      <h1>Built to make learning feel real.</h1>
      <p class="lead">NEXORA Universe is an open, local-first learning platform for every computer concept — designed so a first-time learner and a professional developer both feel at home.</p>
    </div></section>
    <section class="section-tight"><div class="container split">
      <div>
        <h3 style="margin-bottom:10px">The mission</h3>
        <p class="muted" style="line-height:1.85">Most learning resources make you read walls of text and hope it clicks. NEXORA Universe teaches the way concepts actually stick: short videos, live runnable examples, and real simulations that show what’s happening under the hood — packets moving, memory changing, algorithms sorting, requests flowing.</p>
        <p class="muted" style="line-height:1.85;margin-top:12px">The goal is ambitious: <strong style="color:var(--ink)">${c.stats.tracks}+ tracks</strong> and <strong style="color:var(--ink)">${formatNum(c.stats.plannedLevels)}+ planned levels</strong> covering web, programming languages, CS fundamentals, networking, DevOps, databases, security, AI/data, and more. It ships in phases, with quality over filler.</p>
        <h3 style="margin:24px 0 10px">What makes it different</h3>
        <ul class="checklist">
          <li><span class="check">✓</span><span><strong>See concepts work</strong> — simulations, visualizers, charts, not just text</span></li>
          <li><span class="check">✓</span><span><strong>Runs everywhere</strong> — Mac, Windows, Linux, Android, iOS, web (PWA)</span></li>
          <li><span class="check">✓</span><span><strong>Local-first</strong> — one command to run on your own machine</span></li>
          <li><span class="check">✓</span><span><strong>For every level</strong> — first-time dev to professional / IDE power user</span></li>
          <li><span class="check">✓</span><span><strong>Hand-crafted UI</strong> — clear, calm, and built for focus</span></li>
        </ul>
      </div>
      <div class="about-card">
        <div class="about-card-head">Project</div>
        <div class="about-row"><span class="muted">Name</span><strong>NEXORA Universe</strong></div>
        <div class="about-row"><span class="muted">Version</span><strong>${esc(c.version)}</strong></div>
        <div class="about-row"><span class="muted">Tracks</span><strong>${c.stats.tracks}+ languages & concepts</strong></div>
        <div class="about-row"><span class="muted">Planned levels</span><strong>${formatNum(c.stats.plannedLevels)}+</strong></div>
        <div class="about-row"><span class="muted">License</span><strong>MIT</strong></div>
        <div class="about-row"><span class="muted">Developer</span><strong>Aadi · <a href="https://github.com/agastyatomar" target="_blank" rel="noopener">@agastyatomar</a></strong></div>
        <div class="about-row"><span class="muted">GitHub</span><strong><a href="https://github.com/agastyatomar/NEXORA-Universe" target="_blank" rel="noopener">agastyatomar/NEXORA-Universe</a></strong></div>
        <div style="margin-top:18px; display:flex; gap:10px; flex-wrap:wrap">
          <a class="btn btn-primary btn-small" href="#/catalog">Explore catalog</a>
          <a class="btn btn-outline btn-small" href="https://github.com/agastyatomar/NEXORA-Universe" target="_blank" rel="noopener">View on GitHub</a>
        </div>
      </div>
    </div></section>`;
  }

  // PWA install
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window._deferredPrompt = e;
    $('#installBtn').classList.remove('hidden');
  });
  $('#installBtn').addEventListener('click', async () => {
    if (!window._deferredPrompt) return;
    window._deferredPrompt.prompt();
    await window._deferredPrompt.userChoice;
    window._deferredPrompt = null;
    $('#installBtn').classList.add('hidden');
  });

  function bindUI(){
    setTheme(state.theme);
    $('#themeToggle').addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'));
    $('#menuBtn').addEventListener('click', () => $('#mobileNav').classList.toggle('hidden'));
    window.addEventListener('hashchange', route);
  }

  async function registerSW(){
    if ('serviceWorker' in navigator) {
      try { await navigator.serviceWorker.register('./sw.js'); } catch(e) { /* local/file context ok */ }
    }
  }

  window.NexoraApp = {
    getState: () => state,
    progressAction,
    toast,
  };

  async function init(){
    bindUI();
    try {
      await loadCatalog();
      await loadProgress();
    } catch(e) {
      app.innerHTML = `<div class="container section"><div class="note-box">Could not load catalog. If you opened this file directly, run <code>nexora</code> or <code>python -m http.server</code> in the web folder.</div></div>`;
      return;
    }
    route();
    window.NexoraUI?.renderHUD?.();
    registerSW();
  }

  init();
})();
