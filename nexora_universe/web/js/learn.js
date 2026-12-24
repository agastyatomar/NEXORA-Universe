/* NEXORA Universe — full concept lesson player (video, levels, live lab, research, quiz) */
(() => {
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const caps = s => String(s||'').replace(/\b\w/g, c=>c.toUpperCase());
  const state = { pack: null, tab: 'video', levelNum: 1, typeFilter: 'all', quizAnswers: {} };

  async function loadConcept(id){
    const res = await fetch('./data/concepts/' + encodeURIComponent(id) + '.json');
    if(!res.ok) throw new Error('Concept content not found');
    return res.json();
  }

  function progressInfo(){
    try {
      const app = window.NexoraApp;
      return app ? app.getState() : null;
    } catch(e){ return null; }
  }

  function render(id, root){
    window.NexoraDiagrams?.stop?.();
    state.root = root;
    root.innerHTML = `<div class="container section"><div class="note-box">Loading concept…</div></div>`;
    loadConcept(id).then(pack => {
      state.pack = pack; state.tab = 'video'; state.levelNum = 1; state.quizAnswers = {};
      paint(root);
    }).catch(() => {
      root.innerHTML = `<div class="container section"><div class="note-box">
        <strong>Concept not installed.</strong> Run <code>nexora install ${esc(id)}</code> in the CLI, then reload.
      </div></div>`;
    });
  }

  function paint(root){
    const p = state.pack;
    const app = window.NexoraApp;
    const prog = app ? app.getState().progress : {installed:[],completed:[],levelsDone:{},xp:0};
    const installed = prog.installed.includes(p.id), completed = prog.completed.includes(p.id);
    const doneLevels = (prog.levelsDone && prog.levelsDone[p.id]) || [];
    document.title = `${p.name} — Lesson • NEXORA Universe`;
    const accent = (p.videoTheory && p.videoTheory.colour) || (app?.getState().catalog?.tracks.find(x=>x.id===p.id)?.color) || '#0f766e';
    root.style.setProperty('--concept-accent', accent);
    root.classList.add('concept-page');
    root.innerHTML = `
    <section class="page-head"><div class="container">
      <a class="back-link" href="#/ladder">← Back to my ladder</a>
      <div class="nx-hero-brand">
        <img class="nx-logo-hero" src="./logos/${encodeURIComponent(p.id)}.svg" alt="${esc(p.name)} logo" />
        <div>
          <div class="eyebrow" style="margin-top:0">Concept #${p.seq} · Phase ${p.phase} · ${esc(p.category)}</div>
          <h1>${esc(p.name)}</h1>
          <div class="nx-logo-caption">${(app?.getState().catalog?.tracks.find(x=>x.id===p.id)?.logoType === 'brand' || app?.getState().catalog?.tracks.find(x=>x.id===p.id)?.logoType === 'custom') ? 'Official brand mark' : 'Concept emblem'} · <span>${esc(p.tagline || p.summary)}</span></div>
        </div>
      </div>
      <p class="lead">${esc(p.summary)}</p>
      <div class="track-hero-meta">
        <span class="meta-chip"><strong>${p.levels.length}</strong> levels</span>
        <span class="meta-chip"><strong>25s</strong> lesson video</span>
        <span class="meta-chip"><strong>📊</strong> live diagram</span>
        <span class="meta-chip"><strong>${doneLevels.length}</strong>/${p.levels.length} levels done</span>
        <span class="meta-chip">${completed ? '✔ completed' : (installed ? '◉ installed' : 'locked')}</span>
      </div>
      <div class="lesson-tabs" id="lessonTabs">
        ${[['video','🎬 Video lesson'],['diagram','📊 Live diagram'],['levels',`🗂️ Levels (${p.levels.length})`],['lab','⚡ Live lab'],['research','📚 Research'],['quiz','✅ Checkpoint']]
          .map(([k,label])=>`<button class="lesson-tab ${state.tab===k?'active':''}" data-tab="${k}">${label}</button>`).join('')}
      </div>
    </div></section>
    <section class="section-tight"><div class="container" id="lessonBody"></div></section>`;
    $$('.lesson-tab', root).forEach(b=>b.addEventListener('click',()=>{
      window.NexoraDiagrams?.stop?.();
      state.tab = b.dataset.tab;
      paint(root);
    }));
    const body = $('#lessonBody', root);
    if(state.tab === 'video') renderVideo(body, p);
    else if(state.tab === 'diagram') window.NexoraDiagrams?.render(p, body);
    else if(state.tab === 'levels') renderLevels(body, p, prog);
    else if(state.tab === 'lab') renderLab(body, p);
    else if(state.tab === 'research') renderResearch(body, p);
    else renderQuiz(body, p, prog);
  }

  function renderVideo(body, p){
    const v = p.video;
    const y = p.youtube || {};
    const theory = p.videoTheory || {};
    const vids = [y.primary, y.alternate].filter(Boolean);
    let activeVid = 0;
    body.innerHTML = `
    <div class="split">
      <div>
        ${vids.length ? `
        <div class="yt-stage" id="ytStage">
          <div class="yt-badge">▶ FULL CONCEPT VIDEO · ${esc(y.primary.scope || 'Complete Course')} · YouTube</div>
          <div class="yt-facade" id="ytFacade">
            <img src="${esc(vids[0].thumbnail)}" alt="${esc(vids[0].title)}" loading="lazy" />
            <div class="yt-play">▶</div>
            <div class="yt-facade-meta"><strong>${esc(vids[0].title)}</strong><span>${esc(vids[0].channel)} · ${esc(vids[0].durationLabel || 'full video')} · ${esc(vids[0].language || 'English')}</span></div>
          </div>
          <div id="ytFrame" class="yt-frame hidden"></div>
          <div class="video-bar">
            <div id="ytInfo"><strong>${esc(vids[0].title)}</strong> <span class="muted">· ${esc(vids[0].channel)} · ${esc(vids[0].durationLabel || 'full course')}</span></div>
            <div class="btn-row" style="gap:6px">
              ${vids.length > 1 ? `<select id="ytPick" class="input select small-select" aria-label="Choose video">
                <option value="0">Primary lesson</option><option value="1">Alternate lesson</option>
              </select>` : ''}
              <a id="ytOpen" class="btn btn-outline btn-small" href="${esc(vids[0].url)}" target="_blank" rel="noopener">YouTube ↗</a>
            </div>
          </div>
        </div>` : ''}
        ${(y.primary && y.primary.summary) ? `
        <div class="video-theory-card" style="margin-top:16px">
          <div class="about-card-head">📹 About this full course</div>
          <p style="margin:8px 0 0;line-height:1.75;font-size:14px">${esc(y.primary.summary)}</p>
          ${(y.primary.topics || []).length ? `<div class="video-topic-chips">${y.primary.topics.map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div>` : ''}
        </div>` : ''}

        <h3 style="margin:24px 0 12px">${vids.length ? 'Offline 25-second quick lesson' : 'Lesson video'}</h3>
        <div class="video-card">
          <video id="lessonVideo" controls playsinline preload="metadata" poster="${esc(v.poster)}" src="${esc(v.file)}">
            <track kind="captions" src="${esc(v.captions)}" srclang="en" label="English" default />
            Your browser does not support HTML5 video. <a href="${esc(v.file)}">Download lesson video</a>.
          </video>
          <div class="video-bar">
            <div><strong>Lesson video</strong> <span class="muted">· 25 sec · 5 chapters · captions included · works offline</span></div>
            <div>
              <button class="btn btn-outline btn-small" id="voiceBtn">🔊 Listen (voice)</button>
              <a class="btn btn-ghost btn-small" href="${esc(v.file)}" download>Download MP4</a>
            </div>
          </div>
        </div>
        <h3 style="margin:24px 0 12px">Chapter timeline</h3>
        <div class="chapter-list">
          ${v.slides.map((s,i)=>`<button class="chapter-row" data-seek="${i*5}">
            <span class="chapter-t">0:${String(i*5).padStart(2,'0')}</span>
            <span><strong>${esc(s.title)}</strong><span class="muted chapter-sub"> · ${esc(s.eyebrow)}</span></span>
          </button>`).join('')}
        </div>
        <div id="notesMount" style="margin-top:22px"></div>
        <h3 style="margin:24px 0 10px">Narration script</h3>
        <div class="note-box" style="background:var(--surface);border-color:var(--line)">${esc(v.script)}</div>
      </div>
      <div>
        <div class="about-card">
          <div class="about-card-head">Why ${esc(p.name)} matters</div>
          <p style="margin:0 0 14px;line-height:1.8">${esc(p.whyItMatters)}</p>
          <div class="about-card-head" style="margin-top:18px">Key idea</div>
          <pre class="mini-code">${esc(p.codeExample)}</pre>
          <div class="about-card-head" style="margin-top:18px">What you'll learn</div>
          <ul class="checklist" style="margin-top:8px;gap:8px">
            ${p.topics.slice(0,8).map(x=>`<li><span class="check">✓</span><span>${esc(x)}</span></li>`).join('')}
          </ul>
          ${y.primary ? `<div class="about-card-head" style="margin-top:18px">Full video</div>
          <p class="muted" style="font-size:13px;line-height:1.65;margin:6px 0 0">${esc(y.primary.channel)} · ${esc(y.primary.durationLabel || 'full course')} · ${esc(y.primary.language || 'English')}</p>` : ''}
          ${p.nextName ? `<div class="next-cmd-box" style="margin-top:20px"><div><div class="next-cmd-label">Next concept after this</div><code>nexora install ${p.nextId}</code><div class="muted" style="font-size:12px;margin-top:4px">${esc(p.nextName)}</div></div></div>` : ''}
          <div class="btn-row" style="margin-top:18px"><button class="btn btn-primary btn-small" id="goLevelsBtn">Start levels →</button>
          <button class="btn btn-outline btn-small" id="shareConceptBtn">📤 Share card</button></div>
        </div>
      </div>
    </div>`;
    const video = $('#lessonVideo', body);
    $$('.chapter-row', body).forEach(b=>b.addEventListener('click',()=>{ video.currentTime = Number(b.dataset.seek); video.play().catch(()=>{}); }));
    $('#goLevelsBtn', body).addEventListener('click',()=>{ state.tab='levels'; paint(state.root); });
    $('#shareConceptBtn', body).addEventListener('click',()=>window.NexoraUI?.shareConceptCard(p));
    window.NexoraUI?.renderNotes(p.id, $('#notesMount', body));
    $('#voiceBtn', body).addEventListener('click',()=>{
      if(!('speechSynthesis' in window)){ window.NexoraApp?.toast?.('Voice narration not supported in this browser — read the script below.'); return; }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(p.video.script);
      u.rate = 1.0;
      speechSynthesis.speak(u);
      video.play().catch(()=>{});
    });
    if(vids.length){
      const facade = $('#ytFacade', body), frame = $('#ytFrame', body), info = $('#ytInfo', body), open = $('#ytOpen', body), pick = $('#ytPick', body);
      const playVid = () => {
        const cur = vids[activeVid];
        frame.innerHTML = `<iframe src="${esc(cur.embed)}?autoplay=1&rel=0" title="${esc(cur.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
        frame.classList.remove('hidden'); facade.classList.add('hidden');
      };
      facade?.addEventListener('click', playVid);
      pick?.addEventListener('change', e => {
        activeVid = Number(e.target.value); const cur = vids[activeVid];
        info.innerHTML = `<strong>${esc(cur.title)}</strong> <span class="muted">· ${esc(cur.channel)} · ${esc(cur.durationLabel || 'full course')}</span>`;
        open.href = cur.url;
        facade.querySelector('img').src = cur.thumbnail;
        facade.querySelector('.yt-facade-meta').innerHTML = `<strong>${esc(cur.title)}</strong><span>${esc(cur.channel)} · ${esc(cur.durationLabel || 'full video')}</span>`;
        frame.classList.add('hidden'); facade.classList.remove('hidden');
      });
    }
  }

  function renderLevels(body, p, prog){
    const done = new Set((prog.levelsDone && prog.levelsDone[p.id]) || []);
    const types = ['all', ...new Set(p.levels.map(l=>l.type))];
    const lv = p.levels.find(l=>l.num===state.levelNum) || p.levels[0];
    const isDone = done.has(lv.num);
    const chosen = lv.check.answer;
    body.innerHTML = `
    <div class="levels-layout">
      <div class="levels-sidebar">
        <div class="levels-head">Levels <span class="muted">${done.size}/${p.levels.length} done</span></div>
        <div class="progress-track" style="margin:10px 0"><div class="progress-fill" style="width:${Math.round(done.size/p.levels.length*100)}%"></div></div>
        <div class="level-filters">${types.map(t=>`<button class="mini-pill ${state.typeFilter===t?'active':''}" data-ltype="${esc(t)}">${t==='all'?'All':esc(caps(t))}</button>`).join('')}</div>
        <div class="level-scroll">
          ${p.levels.filter(l=>state.typeFilter==='all'||l.type===state.typeFilter).map(l=>`
            <button class="level-item ${l.num===lv.num?'active':''} ${done.has(l.num)?'done':''}" data-lnum="${l.num}">
              <span class="level-item-n">${done.has(l.num)?'✔':l.num}</span>
              <span class="level-item-t">${esc(l.title)}<small>${esc(l.type)} · ${l.minutes} min</small></span>
            </button>`).join('')}
        </div>
      </div>
      <div class="level-detail">
        <div class="eyebrow">Level ${lv.num} · ${esc(caps(lv.type))} · ${esc(lv.topic)}</div>
        <h2 style="font-size:30px">${esc(lv.title)}</h2>
        <p class="muted" style="line-height:1.8">${esc(lv.explanation)}</p>
        <div class="level-meta"><span>🎯 ${esc(lv.objective)}</span><span>⚡ +${lv.xp} XP</span></div>
        <div class="level-code-head"><span>Live example</span><button class="btn btn-ghost btn-small" id="tryInPgBtn">Open in Playground →</button></div>
        <pre class="mini-code">${esc(lv.example.code)}</pre>
        <div class="level-task"><strong>Your task</strong><p>${esc(lv.task)}</p></div>
        <div class="check-card">
          <div class="check-q"><strong>Quick check:</strong> ${esc(lv.check.question)}</div>
          <div class="check-opts">
            ${lv.check.options.map((o,i)=>`<button class="check-opt" data-ans="${i}"><span class="opt-letter">${'ABCD'[i]}</span> ${esc(o)}</button>`).join('')}
          </div>
          <div id="checkResult" class="check-result"></div>
        </div>
        <div class="level-footer">
          <button class="btn btn-outline btn-small" id="hintBtn">💡 Hint</button>
          <button class="btn ${isDone?'btn-outline':'btn-primary'} btn-small" id="levelDoneBtn">${isDone?'✔ Level completed':'Mark level done ✓'}</button>
          ${lv.num < p.levels.length ? `<button class="btn btn-ghost btn-small" id="nextLevelBtn">Next level →</button>` : ''}
        </div>
        <div id="hintBox" class="note-box hidden" style="margin-top:12px;background:var(--surface);border-color:var(--line)">${esc(lv.hint)}<div class="muted" style="margin-top:8px">Solution: ${esc(lv.solution)}</div></div>
      </div>
    </div>`;
    $$('[data-ltype]', body).forEach(b=>b.addEventListener('click',()=>{ state.typeFilter=b.dataset.ltype; renderLevels(body,p,prog); }));
    $$('[data-lnum]', body).forEach(b=>b.addEventListener('click',()=>{ state.levelNum=Number(b.dataset.lnum); renderLevels(body,p,prog); }));
    $$('.check-opt', body).forEach(b=>b.addEventListener('click',()=>{
      const ans = Number(b.dataset.ans);
      $$('.check-opt', body).forEach(x=>x.classList.remove('selected','right','wrong'));
      b.classList.add('selected', ans===chosen?'right':'wrong');
      $('#checkResult', body).innerHTML = ans===chosen
        ? `<span style="color:var(--ok);font-weight:700">✓ Correct!</span> ${esc(lv.check.why)}`
        : `<span style="color:var(--danger);font-weight:700">✗ Try again.</span> Hint: ${esc(lv.hint)}`;
    }));
    $('#tryInPgBtn', body).addEventListener('click',()=>{
      try { localStorage.setItem('nexora-pg-code', lv.example.code); } catch(e){}
      location.hash = '#/playground';
    });
    $('#hintBtn', body).addEventListener('click',()=>$('#hintBox', body).classList.toggle('hidden'));
    $('#levelDoneBtn', body).addEventListener('click', async () => {
      const app = window.NexoraApp;
      const res = await app.progressAction('level-done', {id:p.id, num:lv.num, xp:lv.xp});
      if(res){ window.NexoraApp.toast(`Level ${lv.num} done · +${lv.xp} XP`); renderLevels(body,p,app.getState().progress); }
    });
    const nb = $('#nextLevelBtn', body);
    if(nb) nb.addEventListener('click',()=>{ state.levelNum++; renderLevels(body,p,prog); });
  }

  function renderLab(body, p){
    const sim = p.simulation.type;
    body.innerHTML = `
    <div class="eyebrow">Interactive concept lab</div>
    <h2 style="font-size:30px;margin-bottom:8px">${esc(p.simulation.title)}</h2>
    <p class="muted" style="margin-bottom:20px;max-width:780px">Experiment with ${esc(p.name)} hands-on. Everything runs locally in your browser — no installs, no internet needed.</p>
    <div id="simMount"></div>
    <div class="note-box" style="margin-top:24px">
      <strong>Related topics:</strong> ${p.topics.slice(0,8).map(esc).join(' · ')}
    </div>`;
    mountSim($('#simMount', body), sim, p);
  }

  function mountSim(m, type, p){
    if(type === 'network' || type === 'containers' || type === 'pipeline'){
      m.innerHTML = networkSimHtml();
      bindNetworkSim();
    } else if(type === 'sort'){
      m.innerHTML = sortSimHtml();
      bindSortSim();
    } else if(type === 'bits'){
      m.innerHTML = bitsSimHtml();
      bindBitsSim();
    } else if(type === 'logic'){
      m.innerHTML = logicSimHtml();
      bindLogicSim();
    } else if(type === 'sql'){
      m.innerHTML = sqlSimHtml();
      bindSqlSim();
    } else if(type === 'regex'){
      m.innerHTML = regexSimHtml();
      bindRegexSim();
    } else if(type === 'chart'){
      m.innerHTML = chartSimHtml();
      bindChartSim();
    } else if(type === 'dom' || type === 'css' || type === 'js' || type === 'debug' || type === 'data'){
      m.innerHTML = codeSimHtml(type, p);
      bindCodeSim(type);
    } else if(type === 'memory' || type === 'security' || type === 'git' || type === 'terminal' || type === 'mobile'){
      m.innerHTML = stepSimHtml(type, p);
      bindStepSim(type);
    } else {
      m.innerHTML = flowSimHtml(p);
    }
  }

  function networkSimHtml(){
    return `<div class="sim-card">
      <div class="sim-flow">
        <div class="sim-node" id="s-browser"><div class="sim-icon">🖥️</div><div class="sim-label">Client</div><div class="sim-sub">browser / app</div></div>
        <div class="sim-wire"><div class="sim-packet" id="s-p1"></div></div>
        <div class="sim-node" id="s-dns"><div class="sim-icon">📒</div><div class="sim-label">DNS / Router</div><div class="sim-sub">resolve + route</div></div>
        <div class="sim-wire"><div class="sim-packet" id="s-p2"></div></div>
        <div class="sim-node" id="s-server"><div class="sim-icon">🗄️</div><div class="sim-label">Server</div><div class="sim-sub">200 OK</div></div>
      </div>
      <div class="sim-controls"><button id="s-send" class="btn btn-primary btn-small">Send request ▶</button><span id="s-log" class="sim-log muted">Press Send request to watch the flow.</span></div>
      <div class="note-box" style="margin-top:18px;background:var(--surface);border-color:var(--line)">
        <strong>Try this:</strong> change the request path in the console or inspect the Network tab in DevTools to see real headers, status codes, and timing.
      </div>
    </div>`;
  }
  function bindNetworkSim(){
    $('#s-send').addEventListener('click',()=>{
      const nodes=['s-browser','s-dns','s-server'].map(id=>$('#'+id));
      const p1=$('#s-p1'), p2=$('#s-p2'), log=$('#s-log');
      nodes.forEach(n=>n.classList.remove('active')); p1.style.opacity=0; p2.style.opacity=0;
      const steps=[
        [0,'Client builds GET /index.html and asks DNS for the IP…',null,null],
        [1,'DNS resolves nexora.dev → 93.184.216.34; packet routes through TCP.',p1,'100%'],
        [2,'Server accepts connection, processes request → 200 OK + HTML.',p2,'100%'],
        [0,'Client receives bytes and renders the page ✅',p2,'0%']
      ];
      steps.forEach(([n,msg,pkt,pos],i)=>setTimeout(()=>{
        nodes.forEach(x=>x.classList.remove('active')); nodes[n].classList.add('active');
        log.textContent=msg;
        if(pkt){ pkt.style.opacity=1; pkt.style.left=pos; }
      }, i*800));
    });
  }

  function sortSimHtml(){
    return `<div class="sim-card">
      <div class="bars" id="sortBars"></div>
      <div class="sim-controls" style="margin-top:16px">
        <button class="btn btn-primary btn-small" id="sortRun">Run bubble sort ▶</button>
        <button class="btn btn-outline btn-small" id="sortShuffle">Shuffle</button>
        <span id="sortLog" class="sim-log muted">Watch comparisons and swaps.</span>
      </div>
    </div>`;
  }
  function bindSortSim(){
    let arr=[38,12,45,7,29,18,4], timer=null;
    const bars=$('#sortBars'), log=$('#sortLog');
    function draw(a,hi=[]){
      const max=Math.max(...a);
      bars.innerHTML=a.map((v,i)=>`<div class="bar-wrap"><div class="bar ${hi.includes(i)?'bar-hi':''}" style="height:${Math.max(10,(v/max)*160)}px"></div><span class="bar-v">${v}</span></div>`).join('');
    }
    draw(arr);
    $('#sortShuffle').addEventListener('click',()=>{ clearInterval(timer); arr=arr.sort(()=>Math.random()-.5); draw(arr); log.textContent='Shuffled — press Run.'; });
    $('#sortRun').addEventListener('click',()=>{
      clearInterval(timer); const a=arr.slice(), steps=[];
      for(let i=0;i<a.length;i++) for(let j=0;j<a.length-i-1;j++){
        steps.push({a:a.slice(),hi:[j,j+1],msg:`Compare ${a[j]} and ${a[j+1]}`});
        if(a[j]>a[j+1]){ [a[j],a[j+1]]=[a[j+1],a[j]]; steps.push({a:a.slice(),hi:[j,j+1],msg:`Swap → ${a[j]} before ${a[j+1]}`}); }
      }
      steps.push({a:a.slice(),hi:[],msg:'Sorted ✅'});
      let k=0; draw(steps[0].a,steps[0].hi); log.textContent=steps[0].msg;
      timer=setInterval(()=>{ k++; if(k>=steps.length){ clearInterval(timer); arr=steps[steps.length-1].a; return; }
        draw(steps[k].a,steps[k].hi); log.textContent=steps[k].msg; },320);
    });
  }

  function bitsSimHtml(){
    return `<div class="sim-card">
      <div class="bits-row" id="bitsRow">${Array.from({length:8},(_,i)=>`<button class="bit-btn" data-bit="${7-i}">0<small>2^${7-i}</small></button>`).join('')}</div>
      <div class="bits-readout" id="bitsReadout"></div>
      <p class="muted" style="margin-top:12px">Toggle bits to see how 8 bits form a byte (decimal 0–255, hex 0x00–0xFF).</p>
    </div>`;
  }
  function bindBitsSim(){
    const row=$('#bitsRow'); let bits=Array(8).fill(0);
    function paint(){
      $$('.bit-btn',row).forEach((b,i)=>{ b.textContent=bits[i]; b.innerHTML=`${bits[i]}<small>2^${7-i}</small>`; b.classList.toggle('on',!!bits[i]); });
      const val=bits.reduce((s,b,i)=>s+b*(2**(7-i)),0);
      $('#bitsReadout').innerHTML=`Binary <code>0b${bits.join('')}</code> &nbsp;·&nbsp; Decimal <strong>${val}</strong> &nbsp;·&nbsp; Hex <code>0x${val.toString(16).toUpperCase().padStart(2,'0')}</code>`;
    }
    $$('.bit-btn',row).forEach(b=>b.addEventListener('click',()=>{ bits[Number(b.dataset.bit)]^=1; paint(); }));
    paint();
  }

  function logicSimHtml(){
    return `<div class="sim-card">
      <div class="sim-controls" style="margin-bottom:18px">
        <label><input type="checkbox" id="lgA" checked> A = true</label>
        <label><input type="checkbox" id="lgB"> B = false</label>
        <select id="lgOp" class="input select small-select"><option value="AND">AND (&&)</option><option value="OR">OR (||)</option><option value="XOR">XOR (^)</option><option value="NOT">NOT A (!)</option></select>
      </div>
      <div class="bits-readout" id="lgOut"></div>
      <table class="truth-table"><thead><tr><th>A</th><th>B</th><th>AND</th><th>OR</th><th>XOR</th></tr></thead><tbody>
        <tr><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
        <tr><td>0</td><td>1</td><td>0</td><td>1</td><td>1</td></tr>
        <tr><td>1</td><td>0</td><td>0</td><td>1</td><td>1</td></tr>
        <tr><td>1</td><td>1</td><td>1</td><td>1</td><td>0</td></tr>
      </tbody></table>
    </div>`;
  }
  function bindLogicSim(){
    const upd=()=>{
      const a=$('#lgA').checked, b=$('#lgB').checked, op=$('#lgOp').value;
      const r = op==='AND'?(a&&b):op==='OR'?(a||b):op==='XOR'?(a!==b):!a;
      $('#lgOut').innerHTML=`${op}(A=${a}, B=${b}) → <strong style="color:${r?'var(--ok)':'var(--danger)'}">${r}</strong>`;
    };
    ['#lgA','#lgB','#lgOp'].forEach(s=>$(s).addEventListener('change',upd)); upd();
  }

  function sqlSimHtml(){
    return `<div class="sim-card">
      <p class="muted">Toy table <code>users(id, name, track, xp)</code> — edit the query and press Run.</p>
      <textarea id="sqlIn" class="code-input" style="min-height:120px">SELECT name, xp FROM users WHERE xp > 500 ORDER BY xp DESC;</textarea>
      <div class="sim-controls" style="margin-top:12px"><button id="sqlRun" class="btn btn-primary btn-small">Run query ▶</button></div>
      <div id="sqlOut" class="code-output" style="min-height:120px;margin-top:12px;border:1px solid var(--line);border-radius:10px"></div>
    </div>`;
  }
  function bindSqlSim(){
    const rows=[
      {id:1,name:'Aadi',track:'web',xp:1200},{id:2,name:'Maya',track:'python',xp:850},
      {id:3,name:'Ravi',track:'networking',xp:420},{id:4,name:'Sara',track:'sql',xp:2100},
      {id:5,name:'Leo',track:'css',xp:300}
    ];
    $('#sqlRun').addEventListener('click',()=>{
      const q=$('#sqlIn').value.trim().toLowerCase();
      let out=rows.slice();
      const where=q.match(/where\s+xp\s*([><=]+)\s*(\d+)/);
      if(where){ const n=Number(where[2]); out=out.filter(r=> where[1]==='>'?r.xp>n : where[1]==='<'?r.xp<n : r.xp===n); }
      const tr=q.match(/where\s+track\s*=\s*'?(\w+)'?/);
      if(tr) out=out.filter(r=>r.track===tr[1]);
      if(q.includes('order by xp desc')) out.sort((a,b)=>b.xp-a.xp);
      if(q.includes('order by xp asc')) out.sort((a,b)=>a.xp-b.xp);
      if(q.includes('count(')){ $('#sqlOut').innerHTML=`count → ${out.length} row(s)`; return; }
      const cols = q.includes('select name, xp') ? ['name','xp'] : ['id','name','track','xp'];
      const limit = (q.match(/limit\s+(\d+)/)||[])[1];
      if(limit) out=out.slice(0,Number(limit));
      $('#sqlOut').innerHTML = out.length
        ? `<div class="muted">${out.length} row(s)</div><pre>${esc(cols.join(' | '))}\n${esc('─'.repeat(30))}\n${out.map(r=>cols.map(c=>r[c]).join(' | ')).join('\n')}</pre>`
        : '<span class="muted">(0 rows — try WHERE xp > 300)</span>';
    });
    $('#sqlRun').click();
  }

  function regexSimHtml(){
    return `<div class="sim-card">
      <div class="filters"><input id="rxPat" class="input" value="[A-Z][a-z]+" placeholder="Regex pattern"><input id="rxFlags" class="input select" style="max-width:110px" value="g"></div>
      <textarea id="rxText" class="code-input" style="min-height:100px">NEXORA teaches HTML, CSS, JavaScript, Python and SQL. Aadi builds apps.</textarea>
      <div id="rxOut" class="code-output" style="min-height:90px;margin-top:12px;border:1px solid var(--line);border-radius:10px"></div>
    </div>`;
  }
  function bindRegexSim(){
    const upd=()=>{
      try {
        const re=new RegExp($('#rxPat').value, $('#rxFlags').value.replace(/[^gimsu]/g,''));
        const txt=$('#rxText').value; const matches=[...txt.matchAll(re)].map(m=>m[0]);
        $('#rxOut').innerHTML=matches.length
          ? `<span style="color:var(--ok);font-weight:700">${matches.length} match(es):</span> ${esc(matches.join(', '))}`
          : '<span class="muted">No matches — try another pattern.</span>';
      } catch(e){ $('#rxOut').innerHTML=`<span style="color:var(--danger)">${esc(e.message)}</span>`; }
    };
    ['#rxPat','#rxFlags','#rxText'].forEach(s=>$(s).addEventListener('input',upd)); upd();
  }

  function chartSimHtml(){
    return `<div class="sim-card">
      <div class="sim-controls"><label>Input size n: <input type="range" id="chN" min="10" max="100" value="40"> <strong id="chNv">40</strong></label></div>
      <div class="bars" id="chBars" style="margin-top:18px"></div>
      <p class="muted" style="font-size:13px">Relative operations for O(1), O(log n), O(n), O(n log n), O(n²) — why algorithm choice matters.</p>
    </div>`;
  }
  function bindChartSim(){
    const upd=()=>{
      const n=Number($('#chN').value); $('#chNv').textContent=n;
      const data=[['O(1)',1],['O(log n)',Math.log2(n)],['O(n)',n],['O(n log n)',n*Math.log2(n)],['O(n²)',n*n]];
      const max=data[4][1];
      $('#chBars').innerHTML=data.map(([lab,v])=>`<div class="bar-wrap"><span class="bar-v">${Math.round(v)}</span><div class="bar" style="height:${Math.max(8,(v/max)*150)}px"></div><span class="bar-v">${lab}</span></div>`).join('');
    };
    $('#chN').addEventListener('input',upd); upd();
  }

  function codeSimHtml(type, p){
    let code = p.codeExample;
    let lang = 'code';
    if(type==='dom'){ code = p.codeExample.includes('<') ? p.codeExample : '<h2>Hello from ' + p.name + '</h2>\n<p>Edit this HTML and run it.</p>'; lang='HTML'; }
    else if(type==='js'){ code = p.codeExample.includes('console') || p.codeExample.includes('const') || p.codeExample.includes('def') ? p.codeExample : 'const topic = ' + JSON.stringify(p.topics[0]) + ';\nconsole.log("Learning " + topic);'; }
    else if(type==='css'){ code = '<style>\n  .card { padding: 20px; background: #0f766e; color: white; border-radius: 12px; }\n</style>\n<div class="card">' + esc(p.name) + ' live style preview</div>'; lang='HTML'; }
    else if(type==='debug'){ code = '// Reproduce the error, read the stack trace, then fix it\nfunction total(items) {\n  return items.reduce((s, x) => s + x.price, 0);\n}\nconsole.log(total([{ price: 10 }, {}])); // undefined → NaN'; }
    else if(type==='data'){ code = JSON.stringify({concept:p.name, levels:p.plannedLevels, topics:p.topics.slice(0,5)},null,2); lang='JSON'; }
    return `<div class="sim-card">
      <div class="pg-head" style="margin:-28px -28px 18px"><span>${esc(lang)} sandbox</span><button id="simRunCode" class="btn btn-primary btn-small">Run ▶</button></div>
      <textarea id="simCode" class="code-input" style="min-height:180px">${esc(code)}</textarea>
      <div id="simCodeOut" class="code-output" style="min-height:110px;margin-top:12px;border:1px solid var(--line);border-radius:10px"><span class="muted">Press Run to see output.</span></div>
    </div>`;
  }
  function bindCodeSim(type){
    $('#simRunCode').addEventListener('click',()=>{
      const src=$('#simCode').value, out=$('#simCodeOut');
      if(type==='dom' || type==='css'){
        const fr=document.createElement('iframe'); fr.setAttribute('sandbox','allow-scripts'); fr.srcdoc=src;
        fr.style.cssText='width:100%;height:210px;border:1px solid var(--line);border-radius:8px;background:#fff';
        out.innerHTML=''; out.appendChild(fr);
        return;
      }
      if(type==='data'){
        try { out.innerHTML='<pre>'+esc(JSON.stringify(JSON.parse(src),null,2))+'</pre>'; }
        catch(e){ out.innerHTML='<span style="color:var(--danger)">'+esc(e.message)+'</span>'; }
        return;
      }
      const logs=[]; const fake={log:(...a)=>logs.push(a.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' ')),error:(...a)=>logs.push('Error: '+a.join(' '))};
      try { new Function('console',src)(fake); out.innerHTML=logs.map(l=>'<div class="out-line">'+esc(l)+'</div>').join('') || '<span class="muted">(no output)</span>'; }
      catch(e){ out.innerHTML='<div class="out-line err">'+esc(e.message)+'</div>'; }
    });
  }

  function stepSimHtml(type, p){
    const steps = {
      memory: ['Allocate local variable on the stack (fast, automatic)','Allocate object on the heap (dynamic lifetime)','Store a pointer/reference to the heap object','Garbage collector frees unreachable objects'],
      security: ['Receive untrusted input from user','Validate type, length, and allowed characters','Use parameterized query / escape output','Apply least-privilege permissions and log safely'],
      git: ['git init → create .git repository','git add . → stage changes','git commit -m "..." → snapshot with hash','git branch feature → independent line of work','git merge feature → combine histories'],
      terminal: ['pwd → see where you are','ls -la → list files & permissions','cd folder → move directory','grep -R "text" . → search files','chmod +x script.sh → make executable'],
      mobile: ['Choose layout for screen size','Place primary actions in thumb zone','Ensure 44px+ tap targets','Test with keyboard + screen reader','Verify on slow network and offline']
    }[type] || ['Understand the concept','Explore an example','Practice hands-on','Verify and reflect'];
    return `<div class="sim-card">
      <div class="step-flow" id="stepFlow">${steps.map((s,i)=>`<div class="step-node" data-step="${i}"><span class="step-dot">${i+1}</span><span>${esc(s)}</span></div>`).join('')}</div>
      <div class="sim-controls" style="margin-top:18px"><button id="stepPlay" class="btn btn-primary btn-small">Play walkthrough ▶</button><span id="stepLog" class="sim-log muted">Step through the process.</span></div>
    </div>`;
  }
  function bindStepSim(){
    let timer=null;
    $('#stepPlay').addEventListener('click',()=>{
      clearInterval(timer); const nodes=$$('.step-node'); let i=0;
      const tick=()=>{ nodes.forEach(n=>n.classList.remove('active')); if(i>=nodes.length){ $('#stepLog').textContent='Done ✅'; clearInterval(timer); return; }
        nodes[i].classList.add('active'); $('#stepLog').textContent=nodes[i].textContent; i++; };
      tick(); timer=setInterval(tick,900);
    });
  }

  function flowSimHtml(p){
    return `<div class="sim-card">
      <div class="eyebrow">Concept flow</div>
      <h3 style="margin-bottom:18px">${esc(p.name)}: from idea to working code</h3>
      <div class="step-flow">${p.topics.slice(0,6).map((t,i)=>`<div class="step-node ${i===0?'active':''}"><span class="step-dot">${i+1}</span><span>${esc(t)}</span></div>`).join('')}</div>
      <div class="note-box" style="margin-top:18px;background:var(--surface);border-color:var(--line)">
        <strong>Live practice:</strong> Use the <a href="#/playground">Live Playground</a> to run and edit code, or open any numbered level in the Levels tab.
      </div>
    </div>`;
  }

  function renderResearch(body, p){
    body.innerHTML = `
    <div class="split">
      <div>
        <div class="eyebrow">Research & authoritative sources</div>
        <h2 style="font-size:30px;margin-bottom:10px">Go deeper with primary references</h2>
        <p class="muted" style="line-height:1.8">Every NEXORA concept links to official documentation, standards, or free courses. Learn from the source, not summaries.</p>
        <div class="research-list" style="margin-top:22px">
          ${p.research.map(r=>`<a class="research-card" href="${esc(r.url)}" target="_blank" rel="noopener">
            <div><strong>${esc(r.title)}</strong><div class="muted" style="font-size:13px;margin-top:4px">${esc(r.note)}</div></div>
            <span class="arrow">↗</span>
          </a>`).join('')}
        </div>
        <div class="note-box" style="margin-top:20px">
          <strong>How to research any topic like an engineer:</strong> read the official docs → run the smallest example → break it on purpose → check the error message → build something real with it.
        </div>
      </div>
      <div class="about-card">
        <div class="about-card-head">Concept dossier</div>
        <div class="about-row"><span class="muted">Concept</span><strong>#${p.seq} ${esc(p.name)}</strong></div>
        <div class="about-row"><span class="muted">Phase</span><strong>${p.phase} · ${esc({1:'Basic',2:'Intermediate',3:'Advanced',4:'Professional'}[p.phase])}</strong></div>
        <div class="about-row"><span class="muted">Levels</span><strong>${p.levels.length}</strong></div>
        <div class="about-row"><span class="muted">Topics</span><strong>${p.topics.length}</strong></div>
        <div class="about-row"><span class="muted">Simulation</span><strong>${esc(p.simulation.title)}</strong></div>
        <div class="about-card-head" style="margin-top:18px">All topics covered</div>
        <ul class="checklist" style="margin-top:8px;gap:8px">${p.topics.map(t=>`<li><span class="check">✓</span><span>${esc(t)}</span></li>`).join('')}</ul>
      </div>
    </div>`;
  }

  function renderQuiz(body, p, prog){
    const qs = (p.quiz || []).slice(0,5);
    let correct = 0;
    body.innerHTML = `
    <div class="eyebrow">Checkpoint</div>
    <h2 style="font-size:30px;margin-bottom:8px">Confirm you understand ${esc(p.name)}</h2>
    <p class="muted" style="margin-bottom:20px">Answer the checks below, then mark the concept complete to unlock the next install command.</p>
    <div class="quiz-list">
      ${qs.map((q,qi)=>`<div class="check-card" data-q="${qi}">
        <div class="check-q"><strong>${qi+1}.</strong> ${esc(q.question)}</div>
        <div class="check-opts">${q.options.map((o,oi)=>`<button class="check-opt" data-qi="${qi}" data-oi="${oi}"><span class="opt-letter">${'ABCD'[oi]}</span> ${esc(o)}</button>`).join('')}</div>
        <div class="check-result" id="qres-${qi}"></div>
      </div>`).join('')}
    </div>
    <div class="next-cmd-box" style="margin-top:24px;max-width:820px">
      <div><div class="next-cmd-label">When you're done, complete this concept to get the next command</div><code>${esc(prog.completed.includes(p.id) ? (p.nextId ? 'nexora install '+p.nextId : 'nexora status') : 'nexora complete '+p.id)}</code></div>
      <div class="next-cmd-actions">
        <button class="btn btn-primary btn-small" id="finishConceptBtn">${prog.completed.includes(p.id)?'✔ Completed':'Mark concept complete ✓'}</button>
        ${p.nextId ? `<a class="btn btn-outline btn-small" href="#/learn/${p.nextId}">Peek next →</a>` : ''}
      </div>
    </div>`;
    $$('.check-opt', body).forEach(b=>b.addEventListener('click',()=>{
      const qi=Number(b.dataset.qi), oi=Number(b.dataset.oi), q=qs[qi];
      $$(`[data-qi="${qi}"]`, body).forEach(x=>x.classList.remove('selected','right','wrong'));
      b.classList.add('selected', oi===q.answer?'right':'wrong');
      $('#qres-'+qi, body).innerHTML = oi===q.answer
        ? '<span style="color:var(--ok);font-weight:700">✓ Correct.</span> '+esc(q.why)
        : '<span style="color:var(--danger);font-weight:700">✗ Not quite.</span> '+esc(q.why);
    }));
    $('#finishConceptBtn', body).addEventListener('click', async ()=>{
      const app=window.NexoraApp;
      await app.progressAction('complete', p.id);
      app.toast('Concept complete! Next: '+app.getState().progress.installCommand);
      paint(rootFor(body));
    });
  }

  function rootFor(el){ return el.closest('main') || document.querySelector('#app'); }

  window.NexoraLearn = { render, loadConcept };
})();
