/* NEXORA Universe — UI 2.0 layer: command palette, XP/streak, badges,
   celebration, shareable completion card, notes, focus timer, shortcuts. */
(() => {
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => Array.from(r.querySelectorAll(s));
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KEY = 'nexora-ui-v3';
  const REPO = 'https://github.com/agastyatomar/NEXORA-Universe';

  let catalog = null;
  let ui = {};
  try { ui = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch(e){ ui = {}; }

  function save(){ try { localStorage.setItem(KEY, JSON.stringify(ui)); } catch(e){} }

  function today(){ return new Date().toISOString().slice(0,10); }
  function yesterday(){
    const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().slice(0,10);
  }

  function gamification(){
    const p = window.NexoraApp ? window.NexoraApp.getState().progress : null;
    const xp = (p && p.xp) || ui.xp || 0;
    let streak = Number(ui.streak || 0);
    if(ui.lastDay && ui.lastDay !== today() && ui.lastDay !== yesterday()) streak = 0;
    const level = Math.floor(Math.sqrt(xp / 60)) + 1;
    const inLevel = xp - 60 * (level - 1) ** 2;
    const need = 60 * (level ** 2 - (level - 1) ** 2);
    return {
      xp, streak, level, inLevel, need,
      pct: Math.min(100, Math.round((inLevel / need) * 100)),
      completed: p ? p.completedCount : (ui.completed || 0),
      total: p ? p.total : 120,
      lastDay: ui.lastDay,
    };
  }

  function touchDay(){
    const t = today();
    if(ui.lastDay === t) return;
    ui.streak = (ui.lastDay === yesterday()) ? Number(ui.streak || 0) + 1 : 1;
    ui.lastDay = t;
    save();
  }

  function badges(){
    const g = gamification();
    const defs = [
      ['🌱','First Step', g.completed >= 1],
      ['🔥','3-Day Streak', g.streak >= 3],
      ['⚡','100 XP', g.xp >= 100],
      ['🧱','Phase 1 Builder', g.completed >= 13],
      ['🎯','Level Grinder', Object.values((window.NexoraApp?.getState().progress?.levelsDone) || {}).reduce((n,a)=>n+a.length,0) >= 25],
      ['🚀','Halfway Hero', g.completed >= 60],
      ['👑','Universe Master', g.completed >= 120],
    ];
    return defs.map(([icon,name,earned]) => ({icon,name,earned}));
  }

  function toast(msg){
    if(window.NexoraApp?.toast) return window.NexoraApp.toast(msg);
    let el = $('#nexoraToast');
    if(!el){ el=document.createElement('div'); el.id='nexoraToast'; el.className='toast'; document.body.appendChild(el); }
    el.textContent = msg; el.classList.add('show');
    clearTimeout(window._nxToastT); window._nxToastT = setTimeout(()=>el.classList.remove('show'), 3500);
  }

  function overlay(html, cls='nx-overlay'){
    closeOverlay();
    const el = document.createElement('div');
    el.className = cls;
    el.id = 'nxOverlay';
    el.innerHTML = html;
    document.body.appendChild(el);
    el.addEventListener('click', e => { if(e.target === el) closeOverlay(); });
    return el;
  }
  function closeOverlay(){ const el = $('#nxOverlay'); if(el) el.remove(); }

  /* ---------- Command palette (Ctrl/Cmd+K or /) ---------- */
  const QUICK = [
    ['#/ladder','🏗️','My learning ladder'],
    ['#/catalog','🗂️','Browse all 120 concepts'],
    ['#/paths','🛤️','Learning paths / phases'],
    ['#/playground','⌨️','Live code playground'],
    ['#/install','📦','Install commands'],
    ['#/about','ℹ️','About NEXORA Universe'],
    ['__theme','☀','Toggle dark / light theme'],
    ['__focus','⏱️','Start 25-min focus timer'],
    ['__share','📤','Share my progress card'],
    ['__help','⌨️','Keyboard shortcuts'],
  ];

  function openPalette(){
    if(!catalog){
      fetch('./data/catalog.json').then(r=>r.json()).then(d=>{ catalog=d; openPalette(); }).catch(()=>{});
      return;
    }
    const tracks = catalog.tracks.slice().sort((a,b)=>a.seq-b.seq);
    const el = overlay(`
      <div class="nx-modal nx-palette" role="dialog" aria-label="Command palette">
        <div class="nx-pal-input-wrap">
          <span class="nx-pal-icon">⌕</span>
          <input id="nxPalQ" class="nx-pal-input" type="search" autocomplete="off" placeholder="Search 120 concepts, commands, or install…" />
          <kbd>ESC</kbd>
        </div>
        <div id="nxPalList" class="nx-pal-list"></div>
        <div class="nx-pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span>⌘K / Ctrl+K anytime</span></div>
      </div>`);
    const input = $('#nxPalQ', el), list = $('#nxPalList', el);
    let items = [], sel = 0;

    function compute(q){
      const s = q.trim().toLowerCase();
      const rows = [];
      for(const t of tracks){
        const hay = `${t.name} ${t.id} ${t.category} ${t.concepts} #${t.seq}`.toLowerCase();
        if(!s || hay.includes(s)){
          rows.push({ label: `<strong>${esc(t.name)}</strong> <span class="nx-pal-sub">#${t.seq} · ${esc(t.category)}</span>`,
            sub: `nexora install ${t.id}`, icon: '◈', run: () => { location.hash = '#/learn/' + encodeURIComponent(t.id); } });
        }
      }
      for(const [href,icon,label] of QUICK){
        if(!s || label.toLowerCase().includes(s) || href.includes(s)){
          rows.push({ label: esc(label), sub: href.startsWith('#') ? href : 'command', icon,
            run: () => {
              if(href === '__theme'){ const b=$('#themeToggle'); if(b) b.click(); }
              else if(href === '__focus'){ focusToggle(); }
              else if(href === '__share'){ shareProgress(); }
              else if(href === '__help'){ shortcutsHelp(); }
              else location.hash = href;
            } });
        }
      }
      return rows.slice(0, 40);
    }
    function paint(){
      items = compute(input.value); sel = Math.min(sel, Math.max(0, items.length-1));
      list.innerHTML = items.map((it,i)=>`<button class="nx-pal-row ${i===sel?'active':''}" data-i="${i}">
        <span class="nx-pal-ico">${it.icon}</span><span class="nx-pal-main"><span>${it.label}</span><small>${esc(it.sub)}</small></span>
      </button>`).join('') || '<div class="nx-pal-empty">No matches. Try "python", "docker", "install"…</div>';
      $$('.nx-pal-row', list).forEach(b=>b.addEventListener('click',()=>{ const it=items[Number(b.dataset.i)]; closeOverlay(); it.run(); }));
    }
    input.addEventListener('input',()=>{ sel=0; paint(); });
    input.addEventListener('keydown', e => {
      if(e.key === 'ArrowDown'){ e.preventDefault(); sel=(sel+1)%Math.max(1,items.length); paint(); }
      else if(e.key === 'ArrowUp'){ e.preventDefault(); sel=(sel-1+items.length)%Math.max(1,items.length); paint(); }
      else if(e.key === 'Enter'){ e.preventDefault(); const it=items[sel]; if(it){ closeOverlay(); it.run(); } }
    });
    paint();
    try { input.focus(); } catch(e){}
  }

  function shortcutsHelp(){
    overlay(`<div class="nx-modal nx-help" role="dialog" aria-label="Keyboard shortcuts">
      <div class="nx-modal-head"><h3>⌨️ Keyboard shortcuts</h3><button class="icon-btn" data-close>✕</button></div>
      <div class="nx-help-grid">
        <div><kbd>Ctrl/⌘ K</kbd><span>Command palette — jump to any concept</span></div>
        <div><kbd>/</kbd><span>Quick search</span></div>
        <div><kbd>?</kbd><span>Show this help</span></div>
        <div><kbd>Esc</kbd><span>Close any overlay</span></div>
        <div><kbd>G</kbd> then <kbd>L</kbd><span>Go to My Ladder</span></div>
        <div><kbd>G</kbd> then <kbd>P</kbd><span>Go to Live Playground</span></div>
      </div>
      <p class="muted" style="margin:18px 0 0;font-size:13px">Tip: press <kbd>⌘K</kbd> then type <code>nexora install</code> to find your next command instantly.</p>
    </div>`);
    $('[data-close]')?.addEventListener('click', closeOverlay);
  }

  /* ---------- Celebration confetti ---------- */
  function celebrate(){
    try {
      const c = document.createElement('canvas');
      c.className = 'nx-confetti';
      document.body.appendChild(c);
      const ctx = c.getContext('2d');
      if(!ctx){ c.remove(); return; }
      const W = c.width = innerWidth, H = c.height = innerHeight;
      const colors = ['#0f766e','#2dd4bf','#f59e0b','#7c6cff','#16a34a','#f43f5e'];
      const parts = Array.from({length: 110}, () => ({
        x: W/2 + (Math.random()-.5)*180, y: H*.35,
        vx: (Math.random()-.5)*13, vy: -Math.random()*11 - 4,
        w: 5+Math.random()*7, h: 4+Math.random()*6,
        r: Math.random()*Math.PI, vr: (Math.random()-.5)*.25,
        color: colors[Math.floor(Math.random()*colors.length)], life: 160,
      }));
      let frame = 0;
      const tick = () => {
        frame++;
        ctx.clearRect(0,0,W,H);
        let alive = false;
        for(const p of parts){
          if(p.life <= 0) continue;
          alive = true;
          p.x += p.vx; p.y += p.vy; p.vy += .28; p.vx *= .99; p.r += p.vr; p.life--;
          ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.r);
          ctx.globalAlpha = Math.min(1, p.life/45); ctx.fillStyle = p.color;
          ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h); ctx.restore();
        }
        if(alive && frame < 200) requestAnimationFrame(tick);
        else c.remove();
      };
      requestAnimationFrame(tick);
    } catch(e){}
  }

  /* ---------- Shareable completion / progress card (pure Canvas) ---------- */
  function makeCard({title='NEXORA Universe', subtitle='', stat='', badge='CONCEPT COMPLETE', concept=''}){
    const c = document.createElement('canvas'); c.width = 1200; c.height = 675;
    const ctx = c.getContext('2d');
    if(!ctx) return null;
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    const grd = ctx.createLinearGradient(0,0,1200,675);
    grd.addColorStop(0, dark ? '#0b1720' : '#0d3b3a');
    grd.addColorStop(.55, dark ? '#122a33' : '#0f766e');
    grd.addColorStop(1, '#4b3fb5');
    ctx.fillStyle = grd; ctx.fillRect(0,0,1200,675);
    // grid
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1;
    for(let x=0;x<1200;x+=48){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,675); ctx.stroke(); }
    for(let y=0;y<675;y+=48){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(1200,y); ctx.stroke(); }
    // glow orbs
    for(const [x,y,r,col] of [[1030,120,190,'rgba(45,212,191,.28)'],[140,590,170,'rgba(251,191,36,.16)']]){
      const g = ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
    }
    ctx.fillStyle = '#e7fff9'; ctx.font = '800 30px sans-serif';
    ctx.fillText('✦  NEXORA UNIVERSE', 72, 88);
    ctx.fillStyle = '#2dd4fb'; ctx.font = '700 18px monospace';
    ctx.fillText(badge, 72, 142);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 62px sans-serif';
    wrap(ctx, title, 72, 240, 1020, 70);
    if(concept){ ctx.fillStyle = 'rgba(231,255,249,.85)'; ctx.font = '500 24px sans-serif'; ctx.fillText(concept, 72, 390); }
    if(subtitle){ ctx.fillStyle = 'rgba(231,255,249,.8)'; ctx.font = '500 22px sans-serif'; ctx.fillText(subtitle, 72, 438); }
    if(stat){
      ctx.fillStyle = 'rgba(255,255,255,.12)'; roundRect(ctx, 72, 486, 470, 62, 14); ctx.fill();
      ctx.fillStyle = '#fbbf24'; ctx.font = '700 26px monospace'; ctx.fillText(stat, 96, 527);
    }
    ctx.fillStyle = 'rgba(231,255,249,.7)'; ctx.font = '500 20px monospace';
    ctx.fillText('pip install git+https://github.com/agastyatomar/NEXORA-Universe.git', 72, 622);
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(231,255,249,.85)'; ctx.font = '700 20px sans-serif';
    ctx.fillText('Aadi · @agastyatomar', 1128, 622);
    return c;
  }
  function wrap(ctx, text, x, y, maxW, lh){
    let line = '', yy = y;
    for(const word of String(text).split(' ')){
      const t = line ? line + ' ' + word : word;
      if(ctx.measureText(t).width > maxW && line){ ctx.fillText(line,x,yy); line = word; yy += lh; }
      else line = t;
    }
    if(line) ctx.fillText(line,x,yy);
  }
  function roundRect(ctx,x,y,w,h,r){
    ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
  }
  function downloadCard(canvas, filename){
    if(!canvas) return false;
    try {
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png'); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      return true;
    } catch(e){ return false; }
  }
  function shareConceptCard(concept){
    const g = gamification();
    const p = concept || (window.NexoraApp?.getState().progress?.current) || {};
    const title = p.name || 'Learning every computer concept';
    const caption = `I just completed #${p.seq || '?'} ${title} on NEXORA Universe 🚀 ${g.completed}/120 concepts · ${g.xp} XP · ${g.streak}-day streak\n${REPO}`;
    const canvas = makeCard({
      badge: 'CONCEPT COMPLETE ✓', title, concept: p.seq ? `Concept #${p.seq} · Phase ${p.phase || 1} · ${p.plannedLevels || p.levels?.length || 0} levels` : '',
      subtitle: `${g.completed}/120 concepts · Level ${g.level} · ${g.streak}-day streak`,
      stat: `⚡ ${g.xp} XP earned`,
    });
    if(navigator.share && canvas){
      canvas.toBlob(blob => {
        if(!blob) return;
        const file = new File([blob], 'nexora-card.png', {type:'image/png'});
        navigator.share({title:'NEXORA Universe', text:caption, files:[file]}).catch(()=>{});
      }, 'image/png');
      return;
    }
    if(downloadCard(canvas, `nexora-concept-${p.id || 'progress'}.png`)) toast('Share card PNG downloaded! 📤');
    navigator.clipboard?.writeText(caption).catch(()=>{});
  }
  function shareProgress(){
    const g = gamification();
    const canvas = makeCard({
      badge: 'MY LEARNING PROGRESS', title: `${g.completed} of ${g.total} concepts complete`,
      subtitle: `Level ${g.level} · ${g.streak}-day streak · One concept at a time`,
      stat: `⚡ ${g.xp} XP · ${g.pct}% to next level`,
    });
    const caption = `My NEXORA Universe progress: ${g.completed}/120 concepts · ${g.xp} XP · ${g.streak}-day streak 🔥 ${REPO}`;
    if(downloadCard(canvas, 'nexora-progress.png')) toast('Progress card PNG downloaded! 📤');
    navigator.clipboard?.writeText(caption).catch(()=>{});
  }

  /* ---------- Notes per concept ---------- */
  function getNotes(id){ try { return (JSON.parse(localStorage.getItem('nexora-notes') || '{}'))[id] || ''; } catch(e){ return ''; } }
  function setNotes(id, text){
    try { const all = JSON.parse(localStorage.getItem('nexora-notes') || '{}'); all[id] = text; localStorage.setItem('nexora-notes', JSON.stringify(all)); } catch(e){}
  }
  function renderNotes(id, mount){
    if(!mount) return;
    mount.innerHTML = `<div class="nx-notes-box">
      <div class="nx-notes-head"><strong>📝 My notes</strong><span class="muted">Auto-saved on this device</span></div>
      <textarea id="nxNotesIn" class="nx-notes-input" placeholder="Write what clicked… e.g. key idea, a bug you hit, something to build next."></textarea>
    </div>`;
    const ta = $('#nxNotesIn', mount);
    ta.value = getNotes(id);
    ta.addEventListener('input', () => setNotes(id, ta.value));
  }

  /* ---------- Focus timer ---------- */
  let timer = null, seconds = 25*60, running = false;
  function fmt(s){ return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`; }
  function timerEl(){
    let el = $('#nxFocus');
    if(!el){
      el = document.createElement('div'); el.id = 'nxFocus'; el.className = 'nx-focus hidden';
      el.innerHTML = `<span class="nx-focus-dot"></span><strong id="nxFocusTime">25:00</strong>
        <button id="nxFocusToggle" title="Start/pause">▶</button><button id="nxFocusClose" title="Hide">✕</button>`;
      document.body.appendChild(el);
      $('#nxFocusToggle').addEventListener('click', focusToggle);
      $('#nxFocusClose').addEventListener('click', focusStop);
    }
    return el;
  }
  function focusToggle(){
    const el = timerEl(); el.classList.remove('hidden');
    if(running){ clearInterval(timer); running=false; $('#nxFocusToggle').textContent='▶'; return; }
    running = true; $('#nxFocusToggle').textContent='⏸';
    timer = setInterval(()=>{
      seconds--; $('#nxFocusTime').textContent = fmt(seconds);
      if(seconds <= 0){ clearInterval(timer); running=false; seconds=25*60; $('#nxFocusToggle').textContent='▶'; celebrate(); toast('Focus session complete! Take a 5-min break 🌿'); }
    }, 1000);
  }
  function focusStop(){ clearInterval(timer); running=false; seconds=25*60; timerEl().classList.add('hidden'); }

  /* ---------- Header HUD ---------- */
  function renderHUD(){
    const host = $('#nxHud'); if(!host) return;
    const g = gamification();
    host.innerHTML = `<button class="nx-hud-chip" id="nxPaletteBtn" title="Command palette (Ctrl+K)"><span>⌕</span> Search <kbd>⌘K</kbd></button>
      <button class="nx-hud-chip nx-hud-xp" id="nxHudXp" title="XP & streak">⚡ ${g.xp} XP <span class="nx-hud-sep"></span> 🔥 ${g.streak}d</button>`;
    $('#nxPaletteBtn').addEventListener('click', openPalette);
    $('#nxHudXp').addEventListener('click', () => {
      const earned = badges().filter(b=>b.earned);
      overlay(`<div class="nx-modal nx-badges" role="dialog" aria-label="Achievements">
        <div class="nx-modal-head"><h3>🏆 Your progress</h3><button class="icon-btn" data-close>✕</button></div>
        <div class="nx-gam-row"><div><span class="nx-gam-num">⚡ ${g.xp}</span><small>Total XP</small></div>
          <div><span class="nx-gam-num">🔥 ${g.streak}</span><small>Day streak</small></div>
          <div><span class="nx-gam-num">Lv ${g.level}</span><small>${g.pct}% to next</small></div></div>
        <div class="progress-track"><div class="progress-fill" style="width:${g.pct}%"></div></div>
        <h4 style="margin:20px 0 12px">Badges <span class="muted">${earned.length}/${badges().length}</span></h4>
        <div class="nx-badge-grid">${badges().map(b=>`<div class="nx-badge ${b.earned?'earned':''}"><span>${b.icon}</span><strong>${esc(b.name)}</strong></div>`).join('')}</div>
        <div class="btn-row" style="margin-top:20px"><button class="btn btn-primary btn-small" id="nxShareProg">📤 Share progress card</button></div>
      </div>`);
      $('[data-close]')?.addEventListener('click', closeOverlay);
      $('#nxShareProg')?.addEventListener('click', () => { closeOverlay(); shareProgress(); });
    });
  }

  /* ---------- Global bindings ---------- */
  let gPending = false;
  function bindGlobal(){
    document.addEventListener('keydown', e => {
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;
      if((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'){ e.preventDefault(); openPalette(); return; }
      if(e.key === 'Escape'){ closeOverlay(); return; }
      if(typing) return;
      if(e.key === '/'){ e.preventDefault(); openPalette(); }
      else if(e.key === '?'){ e.preventDefault(); shortcutsHelp(); }
      else if(e.key.toLowerCase() === 'g'){ gPending = true; setTimeout(()=>{ gPending=false; }, 1200); }
      else if(gPending && e.key.toLowerCase() === 'l'){ gPending=false; location.hash='#/ladder'; }
      else if(gPending && e.key.toLowerCase() === 'p'){ gPending=false; location.hash='#/playground'; }
    });
    document.addEventListener('click', e => {
      const a = e.target.closest?.('a[href^="#/"]');
      if(a) touchDay();
    });
    window.addEventListener('hashchange', () => { renderHUD(); closeOverlay(); });
  }

  function init(){
    touchDay();
    bindGlobal();
    renderHUD();
    fetch('./data/catalog.json').then(r=>r.json()).then(d=>{ catalog=d; }).catch(()=>{});
  }

  window.NexoraUI = { init, openPalette, celebrate, shareConceptCard, shareProgress,
    gamification, badges, renderHUD, renderNotes, getNotes, setNotes, focusToggle, shortcutsHelp, toast };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
