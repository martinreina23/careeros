/* =========================================================
   CareerOS · app.js  (every page in /app/)
   1 Helpers · 2 Session · 3 Data · 4 Applications · 5 Shell
   6 Today · 7 Applications board · 8 Check a job · 9 Interview
   10 My proof · 11 Settings · 12 Project dialog · 13 Start

   Rules we follow:
   - The app only opens with a session (guard.js), and the server
     is asked who you are before any data is shown.
   - Text from the user always goes in with textContent, never
     innerHTML: nobody can sneak a script into a page (XSS).
   - Every change is saved to your account and the top bar says
     so: "Saving…" then "Saved" (heuristic 1, system status).
   ========================================================= */
(function () {
  'use strict';
  const C = window.CareerCore;
  const cloud = window.CareerCloud;
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);
  const view = document.getElementById('view');

  /* 1. HELPERS ---------------------------------------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // h('a', { href: 'x', class: 'y' }, 'text', child): builds DOM safely.
  function h(tag, attrs) {
    const el = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style') el.style.cssText = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    Array.prototype.slice.call(arguments, 2).flat(Infinity).forEach(k => {
      if (k === null || k === undefined || k === false) return;
      el.append(k.nodeType ? k : document.createTextNode(String(k)));
    });
    return el;
  }
  function svg(id, cls) {
    const ns = 'http://www.w3.org/2000/svg';
    const s = document.createElementNS(ns, 'svg');
    s.setAttribute('class', cls || 'icon');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    const u = document.createElementNS(ns, 'use');
    u.setAttribute('href', '#i-' + id);
    s.append(u);
    return s;
  }
  const hidden = t => h('span', { class: 'visually-hidden', text: ' ' + t });

  window.dataLayer = window.dataLayer || [];
  function track(event, p) {
    const d = Object.assign({ event: event }, p || {});
    window.dataLayer.push(d);
    console.info('[CareerOS event]', d);
  }

  let toastTimer = 0;
  function toast(text) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2600);
  }
  let stateTimer = 0;
  function saveState(state, text) {
    const s = $('#save-state');
    clearTimeout(stateTimer);
    s.dataset.state = state;
    s.textContent = text || ({ saving: 'Saving…', saved: 'Saved', error: 'Not saved' })[state] || '';
    if (state === 'saved') stateTimer = setTimeout(() => { s.textContent = ''; }, 2400);
  }

  // A real "Are you sure?" with a way out (heuristics 3 and 5).
  function confirmBox(text, yes) {
    const d = $('#confirm-dialog');
    $('#cd-text').textContent = text;
    $('#cd-yes').textContent = yes || 'Delete';
    d.returnValue = '';
    d.showModal();
    return new Promise(resolve => d.addEventListener('close', () => resolve(d.returnValue === 'yes'), { once: true }));
  }

  function download(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], { type: type }));
    const a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // A one-day event in iCalendar format (RFC 5545): Google, Outlook and Apple open it.
  function calendarEvent(iso, title, details) {
    const esc = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const fold = line => line.match(/.{1,60}/g).join('\r\n ');
    const next = C.fromDay(iso); next.setDate(next.getDate() + 1);
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CareerOS//Student project//EN', 'BEGIN:VEVENT',
      'UID:' + cloud.newId() + '@careeros', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + iso.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + C.toDay(next).replace(/-/g, ''),
      fold('SUMMARY:' + esc(title)), fold('DESCRIPTION:' + esc(details)), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }

  const isUrl = v => /^https?:\/\/[^\s]+\.[^\s]+/i.test(v || '');


  /* 2. SESSION ----------------------------------------------- */
  function toLogin(expired) {
    const here = 'app/' + (location.pathname.split('/').pop() || 'index.html') + location.search;
    location.replace('../login.html?' + (expired ? 'expired=1&' : '') + 'next=' + encodeURIComponent(here));
  }
  const isAuthError = e => e && (e.status === 401 || e.code === 'session_expired' || e.code === 'not_logged_in');

  function fillUser(u) {
    if (!u) return;
    const name = u.firstName || u.email.split('@')[0];
    const initials = (u.firstName ? u.firstName.slice(0, 1) : u.email.slice(0, 1)) + (u.firstName ? '' : u.email.split('@')[0].slice(1, 2));
    $$('[data-user="name"]').forEach(el => { el.textContent = name; });
    $$('[data-user="email"]').forEach(el => { el.textContent = u.email; });
    $$('[data-user="initials"]').forEach(el => { el.textContent = initials; });
  }
  const firstName = () => { const u = cloud.user(); return u ? u.firstName : ''; };


  /* 3. DATA: always the user's account (Supabase) ----------- */
  const db = { projects: [], checks: [] };

  async function run(job) {
    saveState('saving');
    try {
      const r = await job();
      saveState('saved');
      return r;
    } catch (e) {
      saveState('error', e.message);
      if (isAuthError(e)) toLogin(true);
      throw e;
    }
  }
  const data = {
    async load() {
      const both = await Promise.all([cloud.listProjects(), cloud.listChecks()]);
      db.projects = both[0];
      db.checks = both[1];
    },
    async saveProjects(list) {
      if (!list.length) return;
      await run(() => cloud.saveProjects(list));
      list.forEach(p => { const i = db.projects.findIndex(x => x.id === p.id); if (i >= 0) db.projects[i] = p; else db.projects.push(p); });
      counts();
    },
    async deleteProject(id) {
      await run(() => cloud.deleteProject(id));
      db.projects = db.projects.filter(p => p.id !== id);
      counts();
    },
    async saveCheck(c) {
      await run(() => cloud.saveChecks([c]));
      const i = db.checks.findIndex(x => x.id === c.id);
      if (i >= 0) db.checks[i] = c; else db.checks.unshift(c);
      counts();
    },
    async deleteCheck(id) {
      await run(() => cloud.deleteCheck(id));
      db.checks = db.checks.filter(c => c.id !== id);
      counts();
    }
  };

  // Example applications get a history that ends in their stage.
  function exampleHistory(stage) {
    const order = ['preparing', 'applied', 'interview'];
    const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString(); };
    return order.slice(0, order.indexOf(stage) + 1).map((st, i, arr) => ({ stage: st, at: ago((arr.length - i) * 4) }));
  }
  // Lucía's example projects and three example applications,
  // to see a full account in one click.
  async function loadExamples() {
    const names = db.projects.map(p => p.name.toLowerCase());
    const add = C.EXAMPLE_PROJECTS.filter(ex => names.indexOf(ex.name.toLowerCase()) < 0)
      .map(ex => Object.assign({}, ex, { id: cloud.newId(), skills: ex.skills.slice() }));
    await data.saveProjects(add);
    const plan = { marketing: ['preparing', 4], brand: ['applied', 9], data: ['interview', 2] };
    const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return C.toDay(d); };
    for (const s of C.SAMPLES) {
      const title = C.titleOf(s.text);
      if (db.checks.some(c => c.title === title)) continue;
      const reqs = C.detectSkills(s.text).map(r => ({ skill: r.id, optional: r.optional, projectId: C.autoLink(r.id, db.projects) }));
      await data.saveCheck({ id: cloud.newId(), title: title, text: s.text, reqs: reqs, savedAt: new Date().toISOString(),
        meta: { company: C.companyOf(s.text), status: plan[s.id][0], deadline: day(plan[s.id][1]), url: '', notes: '', practiced: [], planned: '', history: exampleHistory(plan[s.id][0]) } });
    }
    track('examples_loaded');
    toast('Example data loaded');
  }


  /* 4. APPLICATIONS: each saved check is one application ----- */
  function metaOf(c) {
    const m = (c && c.meta) || {};
    return {
      company: typeof m.company === 'string' ? m.company : C.companyOf(c && c.text),
      status: C.STAGES.some(x => x.id === m.status) ? m.status : 'preparing',
      deadline: C.isDay(m.deadline) ? m.deadline : '',
      url: typeof m.url === 'string' ? m.url : '',
      notes: typeof m.notes === 'string' ? m.notes : '',
      practiced: Array.isArray(m.practiced) ? m.practiced.filter(x => C.SKILL[x]) : [],
      planned: C.isDay(m.planned) ? m.planned : '',
      // Each change of stage, with its date: the application's history.
      history: Array.isArray(m.history) ? m.history.filter(x => x && C.STAGES.some(st => st.id === x.stage) && typeof x.at === 'string').slice(-40) : []
    };
  }
  const isActive = c => ['offer', 'closed'].indexOf(metaOf(c).status) < 0;
  const rowsOf = c => C.buildRows(c.reqs || [], db.projects);
  async function saveMeta(check, changes) {
    const before = metaOf(check);
    const meta = Object.assign(before, changes);
    if (changes.status && changes.status !== metaOf(check).status) {
      meta.history = before.history.concat([{ stage: changes.status, at: new Date().toISOString() }]);
    }
    const updated = Object.assign({}, check, { meta: meta });
    await data.saveCheck(updated);
    return updated;
  }
  function sortApps(list) {
    return list.slice().sort((a, b) => {
      const ma = metaOf(a), mb = metaOf(b);
      const act = Number(isActive(b)) - Number(isActive(a));
      if (act) return act;
      if (ma.deadline && mb.deadline && ma.deadline !== mb.deadline) return ma.deadline < mb.deadline ? -1 : 1;
      if (ma.deadline !== mb.deadline) return ma.deadline ? -1 : 1;
      return String(b.savedAt || '').localeCompare(String(a.savedAt || ''));
    });
  }

  // The step for one application depends on its stage.
  function stepFor(check) {
    const m = metaOf(check);
    const rows = rowsOf(check);
    const n = rows.length ? C.nextStep(rows) : null;
    const id = encodeURIComponent(check.id);
    if (m.status === 'interview') {
      const done = m.practiced.filter(sk => rows.some(r => r.skill === sk)).length;
      if (done < rows.length) return { type: 'practise', title: 'Practise your interview answers (' + done + ' of ' + rows.length + ' done).', time: 'About 20 minutes', href: 'interview.html?id=' + id, action: 'Practise' };
      return { type: 'ready', title: 'Read your interview sheet once more before the interview.', time: '5 minutes', href: 'interview.html?id=' + id, action: 'Open sheet' };
    }
    if (m.status === 'offer') return { type: 'offer', title: 'You have an offer. Read it calmly and ask what you need.', time: '', href: 'check.html?id=' + id, action: 'Open' };
    if (!n) return { type: 'empty', title: 'Add the requirements of this offer.', time: '', href: 'check.html?id=' + id, action: 'Open' };
    if (n.type === 'ready' && m.status === 'preparing') return { type: 'apply', title: 'Send your application: every required skill is proven.', time: '15 minutes', href: isUrl(m.url) ? m.url : 'check.html?id=' + id, action: isUrl(m.url) ? 'Open the offer' : 'Open', external: isUrl(m.url) };
    if (n.type === 'ready') return { type: 'ready', title: 'Prepare your interview with your proof.', time: 'About 20 minutes', href: 'interview.html?id=' + id, action: 'Prepare' };
    return { type: n.type, title: n.title, time: n.time, href: 'check.html?id=' + id, action: n.type === 'result' ? 'Add result' : 'Do it' };
  }

  // "Do this next": the first thing on every screen. One sentence, one yellow button.
  function upNext(kicker, title, meta, button) {
    return h('section', { class: 'ui-item up-next', 'aria-label': 'Do this next' },
      h('section', null, h('p', { class: 'un-k', text: kicker }), h('h2', { text: title }), meta ? h('p', { text: meta }) : null),
      h('div', null, button));
  }
  function appNext(c, kicker) {
    const s = stepFor(c), m = metaOf(c);
    return upNext(kicker || 'Do this next', s.title, [c.title + (m.company ? ' · ' + m.company : ''), s.time].filter(Boolean).join(' · '),
      h('a', Object.assign({ class: 'btn btn-primary', href: s.href }, s.external ? { target: '_blank', rel: 'noopener noreferrer' } : {}), s.action, svg('arrow')));
  }
  // The same button twice on one screen makes you think: with an empty screen, only the big one stays.
  function headButton(sel, showIt) { const b = $('.page-head ' + sel); if (b) b.hidden = !showIt; }

  function coLogo(name) {
    const t = String(name || '?').trim();
    let n = 0; for (let i = 0; i < t.length; i++) n = (n + t.charCodeAt(i)) % 5;
    return h('span', { class: 'co-logo', dataset: { tone: String(n) }, 'aria-hidden': 'true', text: t.slice(0, 1) || '?' });
  }
  function stageEl(id) { return h('span', { class: 'stage', dataset: { stage: id }, text: C.stageLabel(id) }); }
  function dueEl(iso) {
    if (!iso) return null;
    const n = C.daysUntil(iso);
    return h('span', { class: 'due' + (n >= 0 && n <= 3 ? ' is-soon' : '') }, svg('clock'), (n < 0 ? 'Passed ' : 'Due ') + C.whenText(iso));
  }
  function proofBar(c) {
    const bar = h('span', { class: 'proofbar', 'aria-hidden': 'true' });
    [['proven', c.proven], ['partly', c.partly], ['missing', c.missing]].forEach(([k, n]) => { if (n) bar.append(h('span', { class: 'pb-' + k, style: 'flex-grow:' + n })); });
    if (!c.total) bar.append(h('span', { class: 'pb-missing', style: 'flex-grow:1' }));
    return bar;
  }
  function statusEl(kind) {
    const words = { proven: 'Proven', partly: 'Partly proven', missing: 'Missing' };
    return h('span', { class: 'status', dataset: { status: kind } }, svg(kind), words[kind]);
  }


  /* 5. SHELL -------------------------------------------------- */
  function counts() {
    const a = $('[data-count="apps"]'); if (a) a.textContent = db.checks.filter(isActive).length || '';
    const p = $('[data-count="proof"]'); if (p) p.textContent = db.projects.length || '';
  }
  function initShell() {
    const side = $('#side'), scrim = $('.scrim'), btn = $('[data-action="open-menu"]');
    const open = on => {
      side.classList.toggle('is-open', on); scrim.classList.toggle('is-open', on);
      btn.setAttribute('aria-expanded', String(on));
      if (on) $('.side-link', side).focus(); else btn.focus();
    };
    btn.addEventListener('click', () => open(true));
    $$('[data-action="close-menu"]').forEach(el => el.addEventListener('click', () => open(false)));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && side.classList.contains('is-open')) open(false);
      const typing = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
      if (e.key === '/' && !typing) { e.preventDefault(); $('#q').focus(); }
    });
    $('#q').value = params.get('q') || '';
    $$('[data-action="logout"]').forEach(b => b.addEventListener('click', async () => {
      await cloud.signOut();
      track('logout');
      location.replace('../login.html?loggedout=1');
    }));
  }


  /* 5a. CLIP AN OFFER FROM LINKEDIN OR INFOJOBS ----------------
     A bookmarklet: a bookmark that runs a few lines on the page the
     student is looking at, only when they click it. It takes the
     title, the company and the description (or the text they
     selected) and opens CareerOS with it after "#", so nothing goes
     to any server. Huntr and Teal do the same with a Chrome extension. */
  function bookmarklet() {
    const code = "(function(){var d=document,q=function(s,r){var e=(r||d).querySelector(s);return e?e.innerText.trim():''};" +
      "var h=location.hostname,t=q('h1'),c='',x='',u=location.href.split('?')[0];" +
      "if(/linkedin\\./.test(h)){var bx=d.querySelector('[data-testid=expandable-text-box]'),pn=(bx&&bx.closest('[data-testid=lazy-column]'))||d," +
      "jl=pn.querySelector('a[href*=\"/jobs/view/\"]'),cl=pn.querySelector('a[href*=\"/company/\"]');" +
      "if(jl){t=jl.innerText.trim();u=jl.href.split('?')[0]}if(cl)c=cl.innerText.trim().split('\\n')[0];x=bx?bx.innerText.trim():'';" +
      "if(!x){c=c||q('.topcard__org-name-link')||q('.job-details-jobs-unified-top-card__company-name');x=q('.show-more-less-html__markup')||q('.description__text')||q('#job-details')}}" +
      "else if(/infojobs\\./.test(h)){c=q('.ij-OfferDetailHeader-companyLogo-companyName')||q('[data-testid=company-name]');" +
      "x=q('.ij-OfferDetailPage-mainContent')||q('.ij-OfferDetailDescription-Paragarph')||q('[data-testid=offer-description]')}" +
      "var s=String(getSelection());if(s.length>80)x=s;if(!x)x=q('main')||d.body.innerText;" +
      "var p=JSON.stringify({t:t,c:c,u:u,s:h.replace(/^www\\./,''),x:x.slice(0,15000)});" +
      "var b=btoa(unescape(encodeURIComponent(p))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');" +
      "window.open('" + cloud.root + "app/check.html#clip='+b,'_blank')})()";
    return 'javascript:' + encodeURIComponent(code);
  }
  function readClip() {
    let raw = '';
    if (/^#clip=/.test(location.hash)) raw = location.hash.slice(6);
    else { try { raw = sessionStorage.getItem('careeros.clip') || ''; } catch (e) { /* fine */ } }
    if (!raw) return null;
    try { sessionStorage.removeItem('careeros.clip'); } catch (e) { /* fine */ }
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const b = raw.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b + '='.repeat((4 - b.length % 4) % 4));
      const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0))));
      const site = /linkedin/i.test(p.s || '') ? 'LinkedIn' : /infojobs/i.test(p.s || '') ? 'InfoJobs' : String(p.s || '').slice(0, 40);
      return { title: String(p.t || '').slice(0, 200), company: String(p.c || '').split('\n')[0].slice(0, 80), url: String(p.u || '').slice(0, 500), site: site, text: String(p.x || '').slice(0, 20000) };
    } catch (e) { return null; }
  }


  /* 5b. JUMP TO (Ctrl K / Cmd K) ------------------------------
     One box to reach any page, application, project or skills
     guide with the keyboard, like Linear or GitHub. Arrows move,
     Enter opens, Esc closes. ARIA combobox + listbox pattern. */
  // A border that lights up under the pointer (adapted from Magic UI's Magic Card, MIT).
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.spot');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
  function initPalette() {
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
    $$('[data-action="open-cmdk"] kbd').forEach(k => { k.textContent = mac ? '⌘K' : 'Ctrl K'; });
    const input = h('input', { class: 'cmdk-input', id: 'cmdk-q', type: 'text', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cmdk-list', 'aria-autocomplete': 'list', autocomplete: 'off', spellcheck: 'false', placeholder: 'Jump to a page, an application or a skill…', 'aria-label': 'Jump to' });
    const list = h('ul', { class: 'cmdk-list', id: 'cmdk-list', role: 'listbox', 'aria-label': 'Results' });
    const dlg = h('dialog', { class: 'dialog cmdk', 'aria-label': 'Jump to' },
      h('div', { class: 'cmdk-head' }, svg('search'), input, h('kbd', { text: 'Esc' })),
      list,
      h('p', { class: 'cmdk-foot' }, h('span', null, h('kbd', { text: '↑' }), h('kbd', { text: '↓' }), ' move'), h('span', null, h('kbd', { text: 'Enter' }), ' open'), h('span', null, h('kbd', { text: 'Esc' }), ' close')));
    document.body.append(dlg);
    const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const PAGES = [['Today', 'index.html', 'today'], ['Applications', 'applications.html', 'board'], ['Check an offer', 'check.html', 'scan'], ['Interview prep', 'interview.html', 'interview'], ['My proof', 'proof.html', 'folder'], ['Settings', 'settings.html', 'settings']];
    function source() {
      const out = PAGES.map(([t, href, ic]) => ({ group: 'Pages', title: t, href: href, ic: ic }));
      out.push({ group: 'Actions', title: 'Check a new job offer', href: 'check.html', ic: 'plus' });
      out.push({ group: 'Actions', title: 'Add a project to My proof', ic: 'plus', run: () => openProject({ onSaved: () => { if (page === 'proof') renderProof(); } }) });
      sortApps(db.checks).forEach(c => { const m = metaOf(c); out.push({ group: 'Applications', title: c.title, sub: (m.company ? m.company + ' · ' : '') + C.stageLabel(m.status), href: 'check.html?id=' + encodeURIComponent(c.id), ic: 'board' }); });
      db.projects.forEach(p => out.push({ group: 'My proof', title: p.name, sub: p.result ? p.result : 'No result yet', ic: 'folder', run: () => openProject({ project: p, onSaved: () => { if (page === 'proof') renderProof(); } }) }));
      C.SKILLS.forEach(sk => out.push({ group: 'Skills guides', title: 'How to prove ' + sk.label, href: '../skills/' + sk.id + '.html', ic: 'list', key: sk.label }));
      return out;
    }
    let items = [], active = 0;
    function paintList() {
      const q = norm(input.value.trim());
      const words = q.split(/\s+/).filter(Boolean);
      const src = source();
      items = q
        ? src.filter(it => { const hay = norm(it.title + ' ' + (it.sub || '') + ' ' + it.group); return words.every(w => hay.includes(w)); }).slice(0, 14)
        : src.filter(it => it.group === 'Pages' || it.group === 'Actions').concat(src.filter(it => it.group === 'Applications').slice(0, 4));
      if (q) items.push({ group: 'Search', title: 'Search applications for “' + input.value.trim() + '”', href: 'applications.html?q=' + encodeURIComponent(input.value.trim()), ic: 'search' });
      active = Math.min(active, items.length - 1); if (active < 0) active = 0;
      const nodes = []; let last = '';
      items.forEach((it, i) => {
        if (it.group !== last) { nodes.push(h('li', { class: 'cmdk-group', role: 'presentation', text: it.group })); last = it.group; }
        nodes.push(h('li', { class: 'cmdk-item', id: 'cmdk-o-' + i, role: 'option', 'aria-selected': String(i === active), dataset: { i: String(i) },
          onclick: () => go(it), onmousemove: () => { if (active !== i) { active = i; mark(); } } },
          svg(it.ic), h('span', { class: 'cmdk-text' }, h('b', { text: it.title }), it.sub ? h('small', { text: it.sub }) : null),
          h('span', { class: 'cmdk-enter', 'aria-hidden': 'true', text: '↵' })));
      });
      list.replaceChildren(...nodes);
      mark();
    }
    function mark() {
      $$('.cmdk-item', list).forEach(li => li.setAttribute('aria-selected', String(Number(li.dataset.i) === active)));
      const el = $('#cmdk-o-' + active);
      if (el) { input.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
    }
    function go(it) {
      track('jump_to', { group: it.group });
      dlg.close();
      if (it.run) it.run(); else location.href = it.href;
    }
    function open() {
      if (dlg.open) return;
      input.value = ''; active = 0; paintList();
      dlg.showModal(); input.focus();
    }
    input.addEventListener('input', () => { active = 0; paintList(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (items[active]) go(items[active]); }
    });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if (dlg.open) dlg.close(); else open(); }
    });
    $$('[data-action="open-cmdk"]').forEach(b => b.addEventListener('click', open));
    // On a phone there is no Ctrl K: tapping the search box opens Jump to, which also finds
    // applications and shows results while you type.
    const q = $('#q');
    if (q && matchMedia('(pointer: coarse)').matches) {
      q.readOnly = true;
      q.setAttribute('aria-haspopup', 'dialog');
      q.addEventListener('click', e => { e.preventDefault(); open(); });
      q.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    }
  }


  /* 6. TODAY ------------------------------------------------- */
  function renderToday() {
    const now = new Date();
    $('#today-date').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const hour = now.getHours();
    const greet = hour < 12 ? 'Good morning' : hour < 20 ? 'Good afternoon' : 'Good evening';
    $('#hello').textContent = greet + (firstName() ? ', ' + firstName() : '');
    const active = sortApps(db.checks.filter(isActive));
    headButton('a[href="check.html"]', db.checks.length > 0);
    $('#hello-sub').textContent = active.length
      ? 'You have ' + active.length + ' application' + (active.length > 1 ? 's' : '') + ' in progress. Here is one step for each.'
      : 'Start with one real offer: your first next step comes in under 10 minutes.';

    const out = [];
    // Getting started: real progress, 4 steps (goal-gradient effect, Kivetz 2006)
    const steps = [
      { done: db.checks.length > 0, text: 'Check your first job offer', href: 'check.html' },
      { done: db.projects.length >= 2, text: 'Add two projects you are proud of', href: 'proof.html' },
      { done: db.projects.some(p => p.result && p.result.trim()), text: 'Give one project a result', href: 'proof.html' },
      { done: db.checks.some(c => metaOf(c).practiced.length > 0), text: 'Practise one interview answer', href: 'interview.html' }
    ];
    const doneN = steps.filter(s => s.done).length;
    let hideOnboard = false;
    try { hideOnboard = localStorage.getItem('careeros.onboard.hidden') === '1'; } catch (e) { /* blocked storage */ }
    const hideIt = () => { try { localStorage.setItem('careeros.onboard.hidden', '1'); } catch (e) { /* fine */ } renderToday(); };
    const nextSetup = steps.find(s => !s.done);
    let setupLine = null;   // it goes under this week's work: first what to do, then the set-up
    if (db.checks.length && doneN < 4 && !hideOnboard) {
      // Set up is under way: it shrinks to one line, so this week comes first.
      setupLine = (h('section', { class: 'onboard-line', 'aria-label': 'Set up your job search' },
        h('div', { class: 'segments', 'aria-hidden': 'true' }, steps.map(st => h('span', { class: st.done ? 'on' : '' }))),
        h('p', null, h('b', { text: 'Set up: ' + doneN + ' of 4 done.' }), ' Next: ', h('a', { href: nextSetup.href, text: nextSetup.text })),
        h('button', { class: 'link-btn', type: 'button', onclick: hideIt }, 'Hide')));
    } else if (doneN < 4 && !hideOnboard) {
      out.push(h('section', { class: 'onboard', 'aria-labelledby': 'ob-title' },
        h('img', { class: 'onboard-art', src: '../img/obj-note.webp', alt: '', width: '498', height: '450', loading: 'lazy' }),
        h('div', null,
          h('h2', { id: 'ob-title', text: params.get('welcome') ? 'Welcome to CareerOS' + (firstName() ? ', ' + firstName() : '') + '.' : 'Set up your job search' }),
          h('p', { text: doneN + ' of 4 done. Each step makes your next offer easier.' }),
          h('div', { class: 'segments', 'aria-hidden': 'true' }, steps.map(s => h('span', { class: s.done ? 'on' : '' }))),
          h('ol', null, steps.map((s, i) => h('li', { class: s.done ? 'done' : '' },
            s.done ? h('span', null, h('span', { class: 'n', text: '✓' }), s.text, hidden('(done)'))
              : h('a', { href: s.href }, h('span', { class: 'n', text: String(i + 1) }), s.text, svg('arrow', 'icon arrow'))))),
          h('div', { class: 'head-actions on-dark', style: 'margin-top:var(--s5)' },
            db.checks.length ? null : h('button', { class: 'btn btn-secondary', type: 'button', onclick: async e => { e.target.disabled = true; try { await loadExamples(); renderToday(); } catch (err) { e.target.disabled = false; } } }, 'Load example data'),
            h('button', { class: 'btn btn-secondary', type: 'button', onclick: hideIt }, 'Hide for now')))));
    }

    // Four numbers that answer "how is my search going?"
    const all = active.map(rowsOf).flat();
    const totals = C.countStatus(all);
    const soon = active.filter(c => { const d = metaOf(c).deadline; return d && C.daysUntil(d) >= 0 && C.daysUntil(d) <= 7; });
    const byStage = id => active.filter(c => metaOf(c).status === id).length;
    const stats = (h('div', { class: 'stats' },
      h('div', { class: 'stat' }, h('p', { class: 'stat-label' }, svg('board'), 'Active applications'), h('p', { class: 'stat-num', text: String(active.length) }),
        h('div', { class: 'dots', 'aria-hidden': 'true' }, ['preparing', 'applied', 'interview'].map(id => h('span', { class: byStage(id) ? 'on' : '' })))),
      h('div', { class: 'stat' }, h('p', { class: 'stat-label' }, svg('interview'), 'Interviews'), h('p', { class: 'stat-num', text: String(byStage('interview')) })),
      h('div', { class: 'stat' }, h('p', { class: 'stat-label' }, svg('calendar'), 'Due in 7 days'), h('p', { class: 'stat-num', text: String(soon.length) })),
      h('div', { class: 'stat' }, h('p', { class: 'stat-label' }, svg('check'), 'Requirements proven'),
        h('p', { class: 'stat-num' }, String(totals.proven), h('small', { text: ' of ' + totals.total })), proofBar(totals))));
    // A new user sees one thing to do: the welcome. Cards appear when they have something to say.
    if (!db.checks.length && out.length) { view.replaceChildren(...out); return; }

    // This week: one step per active application
    const week = h('section', { class: 'card', 'aria-labelledby': 'wk' },
      h('div', { class: 'card-head' }, h('h2', { id: 'wk', text: 'This week' }), h('a', { class: 'link', href: 'applications.html', text: 'All applications' })));
    if (!active.length) {
      week.append(h('div', { class: 'empty' }, h('img', { src: '../img/obj-marker.webp', alt: '', width: '200', height: '214', loading: 'lazy' }),
        h('h3', { text: 'Nothing to do yet' }), h('p', { text: 'Check one offer you really want. CareerOS lists what it asks for and gives you one step.' }),
        h('div', { class: 'head-actions' }, h('a', { class: 'btn btn-primary', href: 'check.html' }, svg('plus'), 'Check an offer'))));
    } else {
      const list = h('div', { class: 'steps-list' });
      active.forEach((c, i) => {
        const s = stepFor(c), m = metaOf(c);
        list.append(h('div', { class: 'step-row' + (i === 0 ? ' is-first' : '') },
          coLogo(m.company || c.title),
          h('div', null, h('h3', { text: s.title }),
            h('p', { class: 'meta' }, h('span', { text: c.title + (m.company ? ' · ' + m.company : '') }), stageEl(m.status), s.time ? h('span', { class: 'due' }, svg('clock'), s.time) : null, dueEl(m.deadline))),
          h('a', Object.assign({ class: 'btn btn-s ' + (i === 0 ? 'btn-primary' : 'btn-outline'), href: s.href }, s.external ? { target: '_blank', rel: 'noopener noreferrer' } : {}), s.action, hidden('· ' + c.title))));
      });
      week.append(list);
    }

    // Deadlines, closest first
    const withDate = active.filter(c => metaOf(c).deadline && C.daysUntil(metaOf(c).deadline) >= -1).sort((a, b) => metaOf(a).deadline < metaOf(b).deadline ? -1 : 1).slice(0, 5);
    const dl = h('section', { class: 'card', 'aria-labelledby': 'dl' }, h('div', { class: 'card-head' }, h('h2', { id: 'dl', text: 'Deadlines' })));
    if (withDate.length) {
      dl.append(h('div', { class: 'card-body' }, h('ul', { class: 'deadlines', role: 'list' }, withDate.map(c => {
        const d = C.fromDay(metaOf(c).deadline), n = C.daysUntil(metaOf(c).deadline);
        return h('li', null,
          h('span', { class: 'cal' + (n <= 3 ? ' is-soon' : ''), 'aria-hidden': 'true' }, h('small', { text: d.toLocaleDateString('en-GB', { month: 'short' }) }), h('b', { text: String(d.getDate()) })),
          h('div', null, h('a', { href: 'check.html?id=' + encodeURIComponent(c.id), text: c.title }), h('p', { class: 'muted', text: C.dayText(metaOf(c).deadline) + ' · ' + C.whenText(metaOf(c).deadline) })));
      }))));
    } else dl.append(h('div', { class: 'card-body' }, h('p', { class: 'muted', text: 'No deadlines yet. Add one in each application: it shows here and goes to your calendar.' })));

    // What you cannot prove yet, across all active applications
    const gapCount = {};
    active.forEach(c => rowsOf(c).filter(r => !r.optional && r.status !== 'proven').forEach(r => { gapCount[r.skill] = (gapCount[r.skill] || 0) + 1; }));
    const gaps = Object.entries(gapCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const max = gaps.length ? gaps[0][1] : 1;
    const gp = h('section', { class: 'card', 'aria-labelledby': 'gp' }, h('div', { class: 'card-head' }, h('h2', { id: 'gp', text: 'What you can’t prove yet' }), h('a', { class: 'link', href: 'proof.html', text: 'My proof' })));
    gp.append(h('div', { class: 'card-body' }, gaps.length
      ? h('ul', { class: 'gaps', role: 'list' }, gaps.map(([sk, n]) => h('li', null,
        h('div', { class: 'row' }, h('span', { text: C.label(sk) }), h('span', { text: 'asked in ' + n + ' application' + (n > 1 ? 's' : '') })),
        h('div', { class: 'gap-bar', 'aria-hidden': 'true' }, h('span', { style: 'width:' + Math.round(n / max * 100) + '%' })))))
      : h('p', { class: 'muted', text: active.length ? 'Every required skill of your active applications is proven.' : 'When you save an application, the skills you still miss show here.' })));

    // The pipeline: how many applications reached each stage. A rate only
    // shows with 3 or more sent applications: with fewer it means nothing.
    const order = ['preparing', 'applied', 'interview', 'offer'];
    const reached = st => db.checks.filter(c => {
      const mm = metaOf(c), i = order.indexOf(st);
      return order.indexOf(mm.status) >= i || mm.history.some(x => order.indexOf(x.stage) >= i);
    }).length;
    const funnel = order.map(st => ({ id: st, n: reached(st) }));
    const top = Math.max(1, funnel[0].n);
    const sent = funnel[1].n, inter = funnel[2].n;
    const fn = h('section', { class: 'card', 'aria-labelledby': 'fn' },
      h('div', { class: 'card-head' }, h('h2', { id: 'fn', text: 'Your pipeline' }), h('span', { class: 'small muted', text: 'All applications, open and closed' })),
      h('div', { class: 'card-body' },
        h('ul', { class: 'funnel', role: 'list' }, funnel.map(f => h('li', null,
          h('span', { class: 'fn-label', text: C.stageLabel(f.id) }),
          h('span', { class: 'fn-bar', 'aria-hidden': 'true' }, h('span', { dataset: { stage: f.id }, style: 'width:' + Math.max(f.n ? 6 : 0, Math.round(f.n / top * 100)) + '%' })),
          h('b', { class: 'fn-num', text: String(f.n) })))),
        h('p', { class: 'fn-rate small' }, sent >= 3
          ? [h('b', { text: Math.round(inter / sent * 100) + '%' }), ' of the applications you sent got an interview (' + inter + ' of ' + sent + ').']
          : 'Send 3 applications to see how many get an interview. With fewer, a rate means nothing.')));
    // Each gap links to its guide: what counts as proof and a first task.
    $$('.gaps li', gp).forEach((li, i) => {
      const sk = gaps[i][0];
      li.append(h('a', { class: 'gap-guide', href: '../skills/' + sk + '.html' }, 'How to prove it', hidden(C.label(sk)), svg('arrow')));
    });
    if (!db.checks.length) { out.push(week); view.replaceChildren(...out); return; }
    out.push(h('div', { class: 'grid-2' }, week, h('div', { class: 'stack' }, dl, gp, fn)), ...(setupLine ? [setupLine] : []), stats);
    view.replaceChildren(...out);
  }


  /* 7. APPLICATIONS BOARD -------------------------------------- */
  let boardMode = 'board';
  let showClosed = false;
  try { boardMode = localStorage.getItem('careeros.view') === 'list' ? 'list' : 'board'; } catch (e) { /* fine */ }

  // A finger, not a mouse: texts and controls that assume a keyboard or dragging change.
  const touch = () => matchMedia('(pointer: coarse)').matches;

  function renderApplications() {
    const q = (params.get('q') || '').trim().toLowerCase();
    const match = c => !q || (c.title + ' ' + metaOf(c).company).toLowerCase().indexOf(q) >= 0;
    const list = sortApps(db.checks).filter(match);
    $('#apps-sub').textContent = db.checks.length
      ? db.checks.filter(isActive).length + ' active · ' + db.checks.filter(c => metaOf(c).status === 'interview').length + ' in interview. ' + (touch() ? 'Use the menu on each card to change its stage.' : 'Drag a card or use its menu to change the stage.')
      : 'Every offer you checked, with its stage, deadline and next step.';

    headButton('a[href="check.html"]', db.checks.length > 0);
    if (!db.checks.length) {
      view.replaceChildren(h('div', { class: 'card empty' },
        h('img', { src: '../img/obj-note.webp', alt: '', width: '200', height: '181' }),
        h('h2', { text: 'No applications yet' }),
        h('p', { text: 'Each offer you check becomes an application here, with its stage, deadline and next step.' }),
        h('div', { class: 'head-actions' }, h('a', { class: 'btn btn-primary', href: 'check.html' }, svg('plus'), 'Check your first offer'),
          h('button', { class: 'btn btn-secondary', type: 'button', onclick: async () => { await loadExamples(); renderApplications(); } }, 'Load example data'))));
      return;
    }

    const toolbar = h('div', { class: 'toolbar' },
      h('div', { class: 'seg', role: 'group', 'aria-label': 'View' },
        h('button', { type: 'button', 'aria-pressed': String(boardMode === 'board'), onclick: () => setMode('board') }, svg('board'), 'Board'),
        h('button', { type: 'button', 'aria-pressed': String(boardMode === 'list'), onclick: () => setMode('list') }, svg('list'), 'List')),
      q ? h('a', { class: 'tag', href: 'applications.html' }, 'Search: “' + q + '”', svg('x'), hidden('clear search')) : null,
      h('label', { class: 'check-row' }, h('input', { type: 'checkbox', checked: showClosed, onchange: e => { showClosed = e.target.checked; renderApplications(); } }), 'Show closed'));

    const stages = C.STAGES.filter(s => showClosed || s.id !== 'closed');
    let body;
    if (boardMode === 'board') {
      body = h('div', { class: 'board' }, stages.map(s => {
        const cards = list.filter(c => metaOf(c).status === s.id);
        const col = h('section', { class: 'col', dataset: { stage: s.id }, 'aria-labelledby': 'col-' + s.id },
          h('h2', { class: 'col-head', id: 'col-' + s.id }, stageEl(s.id), h('span', { class: 'count', text: String(cards.length) })),
          cards.length ? cards.map(appCard) : h('p', { class: 'col-empty', text: s.id === 'preparing' ? 'Check an offer to start' : 'Drop an application here' }));
        col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('is-over'); });
        col.addEventListener('dragleave', () => col.classList.remove('is-over'));
        col.addEventListener('drop', async e => {
          e.preventDefault(); col.classList.remove('is-over');
          const c = db.checks.find(x => x.id === e.dataTransfer.getData('text/plain'));
          if (c && metaOf(c).status !== s.id) { await saveMeta(c, { status: s.id }); track('stage_changed', { stage: s.id, how: 'drag' }); toast('Moved to ' + C.stageLabel(s.id)); renderApplications(); }
        });
        return col;
      }));
    } else {
      body = h('div', { class: 'card table-wrap' }, h('table', { class: 'table apps-table' },
        h('thead', null, h('tr', null, ['Role', 'Stage', 'Deadline', 'Proof', 'Next step'].map(t => h('th', { scope: 'col', text: t })))),
        h('tbody', null, list.filter(c => showClosed || metaOf(c).status !== 'closed').map(c => {
          const m = metaOf(c), cnt = C.countStatus(rowsOf(c));
          return h('tr', null,
            h('td', null, h('div', { class: 'role' }, coLogo(m.company || c.title), h('div', null, h('a', { href: 'check.html?id=' + encodeURIComponent(c.id), text: c.title }), h('div', { class: 'muted small', text: m.company })))),
            h('td', null, stageEl(m.status)),
            h('td', null, dueEl(m.deadline) || h('span', { class: 'muted', text: '—' })),
            h('td', { 'data-label': 'Proven' }, h('span', { text: cnt.proven + ' of ' + cnt.total })),
            h('td', { class: 'next-cell', 'data-label': 'Next step' }, stepFor(c).title));
        }))));
    }
    // On a phone the board shows one stage at a time: chips jump to it, and follow your swipe.
    let jump = null;
    if (boardMode === 'board') {
      const cols = $$('.col', body);
      jump = h('nav', { class: 'stage-jump', 'aria-label': 'Stages' }, stages.map((st, i) => h('button', { type: 'button', 'aria-current': String(i === 0), onclick: () => {
        body.scrollTo({ left: cols[i].offsetLeft - body.offsetLeft - 16, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      } }, C.stageLabel(st.id), h('span', { class: 'count', text: String(list.filter(c => metaOf(c).status === st.id).length) }))));
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(es => es.forEach(e => {
          if (e.isIntersecting && e.intersectionRatio > .6) { const i = cols.indexOf(e.target); $$('button', jump).forEach((bt, k) => bt.setAttribute('aria-current', String(k === i))); }
        }), { root: body, threshold: [.6] });
        cols.forEach(c => io.observe(c));
      }
    }
    const first = q ? null : sortApps(db.checks.filter(isActive))[0];
    view.replaceChildren(...(first ? [appNext(first)] : []), toolbar, ...(jump ? [jump] : []), body);
  }
  function setMode(m) { boardMode = m; try { localStorage.setItem('careeros.view', m); } catch (e) { /* fine */ } renderApplications(); }

  function appCard(c) {
    const m = metaOf(c), cnt = C.countStatus(rowsOf(c));
    const sel = h('select', { class: 'select', 'aria-label': 'Stage of ' + c.title, onchange: async e => {
      await saveMeta(c, { status: e.target.value }); track('stage_changed', { stage: e.target.value, how: 'menu' }); toast('Moved to ' + C.stageLabel(e.target.value)); renderApplications();
    } }, C.STAGES.map(s => h('option', { value: s.id, selected: s.id === m.status, text: s.label })));
    const card = h('article', { class: 'app-card', draggable: 'true' },
      h('div', { class: 'app-card-top' }, coLogo(m.company || c.title),
        h('div', null, h('h3', null, h('a', { href: 'check.html?id=' + encodeURIComponent(c.id), text: c.title })), m.company ? h('p', { class: 'company', text: m.company }) : null)),
      h('div', null, proofBar(cnt), h('p', { class: 'summary', style: 'margin-top:6px', text: cnt.proven + ' of ' + cnt.total + ' proven · ' + cnt.missing + ' missing' })),
      h('div', { class: 'app-card-foot' }, dueEl(m.deadline) || h('span', { class: 'due', text: 'No deadline' }), h('span', { class: 'move' }, sel)));
    card.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', c.id); e.dataTransfer.effectAllowed = 'move'; card.classList.add('is-dragging'); });
    card.addEventListener('dragend', () => card.classList.remove('is-dragging'));
    return card;
  }


  /* 8. CHECK A JOB -------------------------------------------- */
  // What the home page guide left in this tab. It is only text from this browser, but we
  // still rebuild it field by field: nothing unexpected reaches the account.
  function readPlan() {
    try {
      const d = JSON.parse(sessionStorage.getItem('careeros.demo') || 'null');
      if (!d || !d.text || !Array.isArray(d.projects) || !d.map) return null;
      const known = C.SKILLS.map(s => s.id), str = (v, n) => String(v || '').slice(0, n);
      const ids = {};
      const projects = d.projects.slice(0, 20).map(p => { const id = cloud.newId(); ids[p.id] = id; return { id: id, name: str(p.name, 120), what: str(p.what, 600), result: str(p.result, 300), link: '', skills: (Array.isArray(p.skills) ? p.skills : []).filter(s => known.indexOf(s) >= 0) }; }).filter(p => p.name);
      const text = str(d.text, 20000);
      const reqs = C.detectSkills(text).map(r => ({ skill: r.id, optional: r.optional, projectId: ids[d.map[r.id]] || C.autoLink(r.id, db.projects) }));
      return reqs.length ? { text: text, projects: projects, reqs: reqs } : null;
    } catch (e) { return null; }
  }
  async function savePlan(plan) {
    try {
      if (plan.projects.length) await data.saveProjects(plan.projects);
      const now = new Date().toISOString();
      const c = { id: cloud.newId(), title: C.titleOf(plan.text), text: plan.text, reqs: plan.reqs, savedAt: now, meta: { company: (C.companyOf(plan.text) || '').slice(0, 80), status: 'preparing', deadline: '', url: '', notes: '', practiced: [], planned: '', history: [{ stage: 'preparing', at: now }] } };
      await data.saveCheck(c);
      try { sessionStorage.removeItem('careeros.demo'); } catch (err) { /* fine */ }
      track('check_saved', { requirements: c.reqs.length, from: 'home_guide' });
      location.replace('check.html?id=' + encodeURIComponent(c.id) + '&saved=1');
    } catch (e) {
      view.replaceChildren(h('div', { class: 'card empty' }, h('h2', { text: 'We could not save your plan' }), h('p', { text: 'Your answers are still in this tab. Check the connection and try again.' }),
        h('div', { class: 'head-actions' }, h('button', { class: 'btn btn-primary', type: 'button', onclick: () => location.reload() }, 'Try again'))));
    }
  }

  // The offer with the words CareerOS found marked by the highlighter.
  function renderCheck() {
    const id = params.get('id');
    let check = id ? db.checks.find(c => c.id === id) : null;
    if (id && !check) {
      view.replaceChildren(h('div', { class: 'card empty' }, h('h2', { text: 'This application is not in your account' }),
        h('p', { text: 'It may have been deleted. Your other applications are safe.' }),
        h('div', { class: 'head-actions' }, h('a', { class: 'btn btn-primary', href: 'applications.html', text: 'See my applications' }))));
      return;
    }
    // A new check lives here until you save it.
    let draft = check ? null : { text: '', reqs: [] };
    if (!check && params.get('demo')) {
      try { const d = JSON.parse(sessionStorage.getItem('careeros.demo') || 'null'); if (d && d.text) draft.text = String(d.text).slice(0, 20000); } catch (e) { /* fine */ }
      // The guided check done on the home page: it comes with the projects and the answers, so save it all.
      const plan = readPlan();
      if (plan) { savePlan(plan); view.replaceChildren(h('p', { class: 'muted', role: 'status', text: 'Saving your plan…' })); return; }
      // The offer from the home page demo is read again here, with your own projects.
      draft.reqs = C.detectSkills(draft.text).map(r => ({ skill: r.id, optional: r.optional, projectId: C.autoLink(r.id, db.projects) }));
      if (draft.reqs.length) track('demo_offer_imported', { requirements: draft.reqs.length });
    }
    // An offer clipped with the "Clip to CareerOS" button comes after "#clip=".
    const clip = !check ? readClip() : null;
    if (clip && clip.text) {
      const text = [clip.title, clip.company].filter(Boolean).join('\n') + '\n\n' + clip.text;
      draft = { text: text.slice(0, 20000), url: isUrl(clip.url) ? clip.url : '', company: clip.company, reqs: [] };
      draft.reqs = C.detectSkills(draft.text).map(r => ({ skill: r.id, optional: r.optional, projectId: C.autoLink(r.id, db.projects) }));
      track('offer_clipped', { site: clip.site, requirements: draft.reqs.length });
      setTimeout(() => toast('Offer clipped from ' + (clip.site || 'the web')), 300);
    }
    let editing = !check && !draft.text;
    let timer = 0;
    // Paste anywhere on the page (Ctrl+V / Cmd+V): the offer is read at once.
    if (!check) {
      const onPaste = e => {
        if (!editing || page !== 'check') return;
        const tgt = e.target;
        if (tgt && (/input|select/i.test(tgt.tagName) || (tgt.tagName === 'TEXTAREA' && tgt.id !== 'offer') || tgt.isContentEditable)) return;
        const t = (e.clipboardData && e.clipboardData.getData('text')) || '';
        if (!t.trim()) return;
        e.preventDefault();
        tryRead(t, 'paste');
      };
      document.addEventListener('paste', onPaste);
    }

    const current = () => check || draft;
    function autosave() {
      if (!check) return;
      clearTimeout(timer);
      saveState('saving');
      timer = setTimeout(() => data.saveCheck(check).catch(() => {}), 500);
    }
    function setReqs(reqs) {
      if (check) { check = Object.assign({}, check, { reqs: reqs }); autosave(); } else draft.reqs = reqs;
      paint();
    }
    function read(text) {
      const t = text.trim();
      if (!t) return false;
      const reqs = C.detectSkills(t).map(r => ({ skill: r.id, optional: r.optional, projectId: C.autoLink(r.id, db.projects) }));
      draft = { text: t, reqs: reqs, url: draft ? draft.url : '', company: draft ? draft.company : '' };
      editing = false;
      track('offer_pasted', { requirements: reqs.length });
      paint();
      window.scrollTo(0, 0);
      // First time: no projects yet. A list of red "Missing" would say the opposite of the truth, so we ask first.
      if (!db.projects.length) openGuide();
      return true;
    }

    // Read it if we find requirements; if not, open the text box with what came in.
    function tryRead(text, how) {
      const t = String(text || '').trim();
      if (C.detectSkills(t).length) { track('offer_read', { how: how }); read(t); return true; }
      const ta = $('#offer'), manual = $('.intake-manual'), msg = $('#intake-msg');
      if (/^https?:\/\/\S+$/i.test(t)) {
        if (msg) { msg.hidden = false; msg.textContent = 'That is a link. We do not open LinkedIn, InfoJobs or other sites for you. Open the offer, copy its text, and paste the text here.'; }
        return false;
      }
      if (manual) manual.hidden = false;
      if (ta) { ta.value = t; ta.setAttribute('aria-invalid', 'true'); ta.focus(); }
      if (msg) { msg.hidden = false; msg.textContent = t ? 'We found no requirements in that text. Paste the whole offer, with the part about what they look for.' : 'The clipboard is empty. Copy the offer first.'; }
      return false;
    }

    function offerEditor() {
      const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
      const msg = h('p', { class: 'error intake-msg', id: 'intake-msg', role: 'alert', hidden: true });
      const paste = h('button', { class: 'btn btn-primary btn-l', type: 'button', onclick: async () => {
        try { tryRead(await navigator.clipboard.readText(), 'button'); }
        catch (e) { msg.hidden = false; msg.textContent = 'Your browser did not let us read the clipboard. Press ' + (mac ? '⌘' : 'Ctrl') + '+V on this page instead.'; }
      } }, svg('marker'), 'Paste the offer');
      const type = h('button', { class: 'btn btn-secondary btn-l', type: 'button', onclick: () => { form.hidden = false; $('#offer').focus(); } }, svg('edit'), 'Type or edit it');
      const drop = h('div', { class: 'intake-drop spot' },
        h('p', { class: 'intake-keys', 'aria-hidden': 'true' }, h('kbd', { text: mac ? '⌘' : 'Ctrl' }), h('span', { text: '+' }), h('kbd', { text: 'V' })),
        h('h2', { text: 'Paste a job offer' }),
        h('p', { class: 'muted', text: touch() ? 'Copy the offer from LinkedIn, InfoJobs or any site, then tap Paste the offer. It is read at once, on your phone.' : 'Copy the offer from LinkedIn, InfoJobs or any site and paste it anywhere on this page. It is read at once, here in your browser.' }),
        h('div', { class: 'head-actions' }, paste, type), msg);
      const clipLink = h('a', { class: 'clip-btn', href: bookmarklet(), title: 'Drag me to your bookmarks bar', onclick: e => { e.preventDefault(); toast('Drag the button to your bookmarks bar'); } }, svg('marker'), 'Clip to CareerOS');
      const ways = h('div', { class: 'intake-ways' },
        h('div', { class: 'way way-phone' },
          h('p', { class: 'way-k' }, svg('link'), 'From the LinkedIn or InfoJobs app'),
          h('p', { text: 'Open the offer, press and hold its text, choose Select all and Copy. Then tap Paste the offer. A link alone is not enough: we do not open other sites for you.' })),
        h('div', { class: 'way way-clip spot' },
          h('p', { class: 'way-k' }, svg('link'), 'From LinkedIn or InfoJobs, in one click'),
          h('p', { text: 'Drag this button to your bookmarks bar. On any offer page, click it: the offer opens here, already read.' }),
          clipLink,
          h('p', { class: 'small muted', text: 'It reads only the page you are looking at, when you click. If it finds nothing, select the offer text first.' })),
        h('div', { class: 'way spot' },
          h('p', { class: 'way-k' }, svg('scan'), 'No offer at hand?'),
          h('p', { text: 'Try one of ours. It is read in one click.' }),
          h('div', { class: 'samples' }, C.SAMPLES.map(sm => h('button', { class: 'chip-btn', type: 'button', onclick: () => tryRead(sm.text, 'sample') }, sm.name)))));

      const ta = h('textarea', { class: 'textarea', id: 'offer', rows: '10', 'aria-describedby': 'offer-help offer-error', placeholder: 'Paste the whole offer here: the title, the company and what they ask for.', onpaste: () => setTimeout(() => { if (ta.value.trim().length > 120) tryRead(ta.value, 'paste'); }, 0) });
      ta.value = current().text || '';
      const err = h('p', { class: 'error', id: 'offer-error', hidden: true }, svg('alert'), 'We found no requirements. Paste the full offer text, with the part about what they look for.');
      const form = h('form', { class: 'card card-pad intake-manual', novalidate: true, hidden: !(current().text), onsubmit: e => {
        e.preventDefault();
        const found = C.detectSkills(ta.value).length;
        err.hidden = found > 0;
        ta.setAttribute('aria-invalid', String(!found));
        if (!found) { ta.focus(); return; }
        read(ta.value);
      } },
        h('div', { class: 'field' }, h('label', { class: 'label', for: 'offer', text: 'Job offer' }), h('p', { class: 'help', id: 'offer-help', text: 'Copy all the text of the offer. It is read in your browser with a list of about 20 skills.' }), ta, err),
        h('div', { class: 'head-actions', style: 'margin-top:var(--s4)' }, h('button', { class: 'btn btn-primary', type: 'submit' }, svg('marker'), 'Read the offer')));
      return h('section', { class: 'intake' }, h('div', { class: 'intake-top' }, drop, ways), form);
    }

    // What the offer means by the skill: its own words, or a plain meaning if you added it yourself.
    function reqQuote(skill) {
      const q = C.snippet(current().text, skill);
      return q ? h('p', { class: 'req-quote' }, h('span', { class: 'visually-hidden', text: 'In the offer: ' }), '“' + q + '”')
               : h('p', { class: 'req-quote', text: C.meaning(skill) });
    }
    function reqRow(r, i, reqs) {
      const options = C.projectsFor(r.skill, db.projects);
      const sel = h('select', { class: 'select', 'aria-label': 'Proof for ' + C.label(r.skill), onchange: e => {
        if (e.target.value === '__new') { openProject({ skill: r.skill, onSaved: p => { const n = reqs.slice(); n[i] = Object.assign({}, r, { projectId: p.id }); setReqs(n); track('proof_linked', { skill: r.skill }); } }); e.target.value = r.projectId || ''; return; }
        const n = reqs.slice(); n[i] = Object.assign({}, r, { projectId: e.target.value || null }); setReqs(n); track('proof_linked', { skill: r.skill });
      } },
        h('option', { value: '', text: 'No proof yet' }),
        options.map(p => h('option', { value: p.id, selected: p.id === r.projectId, text: p.name + (p.result ? '' : ' (no result yet)') })),
        h('option', { value: '__new', text: '+ Add a project…' }));
      const row = r.row;
      return h('li', { class: 'req', style: '--i:' + i },
        h('div', { class: 'req-name' }, C.label(r.skill), r.optional ? h('span', { class: 'tag', text: 'Nice to have' }) : null),
        statusEl(row.status),
        reqQuote(r.skill),
        h('div', { class: 'req-proof' }, sel,
          h('button', { class: 'btn btn-ghost btn-icon', type: 'button', 'aria-label': 'Remove ' + C.label(r.skill), title: 'Remove', onclick: () => { setReqs(reqs.filter((_, k) => k !== i)); track('requirement_edited', { change: 'removed' }); } }, svg('x'))),
        row.status === 'partly' ? h('p', { class: 'req-note', text: 'Add a result to “' + row.project.name + '” and this becomes proven.' }) : null);
    }

    function nextCard(rows) {
      const n = C.nextStep(rows);
      const card = h('section', { class: 'next', 'aria-labelledby': 'next-title' },
        h('p', { class: 'next-kicker' }, h('span', { text: 'Your next step' }), h('span', { class: 'hand', 'aria-hidden': 'true', text: 'this week' })),
        h('h2', { id: 'next-title', text: n.title }),
        h('p', { text: n.why }),
        n.time ? h('p', { class: 'next-time' }, svg('clock'), n.time) : null);
      const act = h('div', { class: 'head-actions' });
      // Not saved yet: "Save as application" is the one main button; this one waits.
      const main = check ? 'btn btn-primary' : 'btn btn-outline';
      if (n.type === 'result') act.append(h('button', { class: main, type: 'button', onclick: () => openProject({ project: db.projects.find(p => p.id === n.projectId), focus: 'result', onSaved: () => paint() }) }, n.action));
      if (n.type === 'task') act.append(h('button', { class: main, type: 'button', onclick: () => openProject({ skill: n.skill, onSaved: p => { const reqs = current().reqs.map(r => (r.skill === n.skill ? Object.assign({}, r, { projectId: p.id }) : r)); setReqs(reqs); } }) }, n.action));
      if (n.type === 'ready' && check && metaOf(check).status === 'preparing') act.append(h('button', { class: 'btn btn-primary', type: 'button', onclick: async () => { check = await saveMeta(check, { status: 'applied' }); toast('Marked as applied'); track('stage_changed', { stage: 'applied', how: 'next_step' }); paint(); } }, 'Mark as applied'));
      if (n.type === 'ready' && check) act.append(h('a', { class: 'btn btn-outline', href: 'interview.html?id=' + encodeURIComponent(check.id) }, 'Prepare the interview'));
      if (act.childNodes.length) card.append(act);
      track('next_step_shown', { type: n.type });
      return card;
    }

    function details() {
      const m = metaOf(check);
      const f = (lab, input) => h('div', { class: 'field' }, h('label', { class: 'label', for: input.id, text: lab }), input);
      const company = h('input', { class: 'input', id: 'd-company', maxlength: '80', value: m.company });
      const stage = h('select', { class: 'select', id: 'd-stage' }, C.STAGES.map(s => h('option', { value: s.id, selected: s.id === m.status, text: s.label })));
      const due = h('input', { class: 'input', id: 'd-deadline', type: 'date', value: m.deadline });
      const url = h('input', { class: 'input', id: 'd-url', type: 'url', maxlength: '500', placeholder: 'https://', value: m.url });
      const notes = h('textarea', { class: 'textarea', id: 'd-notes', maxlength: '2000', rows: '3', style: 'min-height:5rem', placeholder: 'Contact person, salary, what to ask…' });
      notes.value = m.notes;
      const timeline = h('ol', { class: 'timeline', 'aria-label': 'History of this application' });
      const paintTimeline = () => {
        const mm = metaOf(check);
        const when = iso => { const d = new Date(iso); return iso && !isNaN(d) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''; };
        // Saved first, then each move. Older applications have no history yet: saved + where they are now.
        let events;
        if (mm.history.length) {
          events = mm.history.map((x, k) => ({ text: k === 0 && x.stage === 'preparing' ? 'Saved as an application' : 'Moved to ' + C.stageLabel(x.stage), at: x.at }));
          if (mm.history[0].stage !== 'preparing') events.unshift({ text: 'Saved as an application', at: check.savedAt || '' });
        } else {
          events = [{ text: 'Saved as an application', at: check.savedAt || '' }];
          if (mm.status !== 'preparing') events.push({ text: 'Now in ' + C.stageLabel(mm.status), at: '' });
        }
        timeline.replaceChildren(...events.map((e, k) => h('li', { class: k === events.length - 1 ? 'is-now' : '' },
          h('span', { class: 'tl-dot', 'aria-hidden': 'true' }),
          h('span', { class: 'tl-what', text: e.text }),
          e.at ? h('time', { class: 'tl-when', datetime: e.at, text: when(e.at) }) : null)));
      };
      const save = async () => {
        const v = { company: company.value.trim().slice(0, 80), status: stage.value, deadline: C.isDay(due.value) ? due.value : '', url: url.value.trim().slice(0, 500), notes: notes.value.slice(0, 2000) };
        if (v.status !== metaOf(check).status) track('stage_changed', { stage: v.status, how: 'details' });
        check = await saveMeta(check, v);
        paintHead();
        paintTimeline();
      };
      paintTimeline();
      [company, url, notes].forEach(el => el.addEventListener('change', save));
      [stage, due].forEach(el => el.addEventListener('change', save));
      const cal = h('button', { class: 'btn btn-outline btn-s', type: 'button', onclick: () => {
        if (!C.isDay(due.value)) { due.focus(); toast('Choose a deadline first'); return; }
        download('careeros-deadline.ics', 'text/calendar', calendarEvent(due.value, 'Deadline: ' + check.title, 'Application deadline. Your next step is in CareerOS.'));
        track('calendar_added');
      } }, svg('calendar'), 'Add deadline to my calendar');
      return h('details', { class: 'card', open: true },
        h('summary', null, 'Application details', svg('chevron')),
        h('div', { class: 'card-body' }, h('div', { class: 'detail-grid' }, f('Company', company), f('Stage', stage), f('Deadline', due), f('Link to the offer', url)),
          h('div', { class: 'field', style: 'margin-top:var(--s4)' }, h('label', { class: 'label', for: 'd-notes', text: 'Notes' }), notes),
          h('div', { class: 'row-actions' }, cal),
          h('h3', { class: 'tl-title', text: 'History' }), timeline));
    }

    async function saveDraft() {
      const t = draft.text;
      const fresh = { id: cloud.newId(), title: C.titleOf(t), text: t, reqs: draft.reqs, savedAt: new Date().toISOString(), meta: { company: (draft.company || C.companyOf(t) || '').slice(0, 80), status: 'preparing', deadline: '', url: draft.url || '', notes: '', practiced: [], planned: '', history: [{ stage: 'preparing', at: new Date().toISOString() }] } };
      await data.saveCheck(fresh);
      try { sessionStorage.removeItem('careeros.demo'); } catch (err) { /* fine */ }
      track('check_saved', { requirements: fresh.reqs.length });
      check = fresh; draft = null;
      history.replaceState(null, '', 'check.html?id=' + encodeURIComponent(fresh.id));
      toast('Saved to your applications');
      paint();
      window.scrollTo(0, 0);
    }

    // The guided check: one question per requirement that has no project yet.
    function openGuide() {
      if (!window.CareerGuide) return;
      const c = current();
      track('guide_started', { questions: c.reqs.filter(r => !r.projectId).length });
      window.CareerGuide.start({ C: C, newId: cloud.newId, text: c.text, reqs: c.reqs, confirm: confirmBox,
        projects: db.projects.map(p => Object.assign({}, p, { skills: p.skills.slice() })),
        onSave: async (list, map) => {
          if (list.length) await data.saveProjects(list);
          const reqs = c.reqs.map(r => Object.assign({}, r, { projectId: map[r.skill] }));
          track('guide_finished', { projects: list.length });
          if (check) { check = Object.assign({}, check, { reqs: reqs }); await data.saveCheck(check); paint(); window.scrollTo(0, 0); }
          else { draft.reqs = reqs; await saveDraft(); }
        } });
    }

    const headBox = h('div');
    function paintHead() {
      const c = current();
      const actions = h('div', { class: 'head-actions' });
      if (check) {
        actions.append(
          h('a', { class: 'btn btn-outline', href: 'interview.html?id=' + encodeURIComponent(check.id) }, svg('interview'), 'Interview sheet'),
          h('button', { class: 'btn btn-ghost btn-icon', type: 'button', 'aria-label': 'Delete this application', title: 'Delete', onclick: async () => {
            if (!(await confirmBox('Delete “' + check.title + '”? Its requirements, notes and practised answers go too. Your projects stay.'))) return;
            await data.deleteCheck(check.id); location.replace('applications.html');
          } }, svg('trash')));
      } else if (!editing) {
        actions.append(h('button', { class: 'btn btn-primary', type: 'button', id: 'save-check', onclick: async e => { const bt = e.currentTarget; bt.disabled = true; try { await saveDraft(); } catch (err) { bt.disabled = false; } } }, svg('check'), 'Save as application'));
      }
      headBox.replaceChildren(h('a', { class: 'crumb', href: 'applications.html' }, svg('back'), 'Applications'),
        h('div', { class: 'page-head' },
          h('div', null,
            h('h1', { text: check ? check.title : (!editing && draft && draft.text ? C.titleOf(draft.text) : 'Check an offer') }),
            h('p', null, check ? [metaOf(check).company ? metaOf(check).company + ' · ' : '', stageEl(metaOf(check).status)] : (editing ? 'One real offer, your own proof, one next step. It takes under 10 minutes.' : 'Here is what the offer asks for. Link your proof to each requirement.'))),
          actions));
    }

    function paint() {
      paintHead();
      if (editing) { view.replaceChildren(headBox, offerEditor()); const o = $('#offer'); if (o && !o.closest('[hidden]')) o.focus(); return; }
      const c = current();
      const reqs = c.reqs.map(r => Object.assign({}, r));
      const rows = C.buildRows(reqs, db.projects);
      reqs.forEach((r, i) => { r.row = rows[i]; });
      const cnt = C.countStatus(rows);

      const paper = h('div', { class: 'offer-paper job-post', id: 'offer-paper' }, ...C.offerPost(c.text, c.reqs, 2));
      const fold = h('button', { class: 'btn btn-secondary offer-fold', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'offer-paper', onclick: e => {
        const open = !paper.classList.contains('is-open'); paper.classList.toggle('is-open', open);
        e.currentTarget.setAttribute('aria-expanded', String(open)); e.currentTarget.lastChild.textContent = open ? 'Fold the offer' : 'Show the whole offer';
      } }, svg('chevron'), h('span', { text: 'Show the whole offer' }));
      const left = h('div', { class: 'sticky-col stack' },
        h('p', { class: 'fold-label', text: 'The offer, with what CareerOS found marked' }),
        paper, fold,
        check ? null : h('button', { class: 'btn btn-ghost', type: 'button', style: 'justify-self:start', onclick: () => { editing = true; paint(); } }, svg('edit'), 'Edit the offer'));

      const missingSkills = C.SKILLS.filter(s => !c.reqs.some(r => r.skill === s.id));
      const addSel = h('select', { class: 'select', id: 'add-req', 'aria-label': 'Add a requirement' }, h('option', { value: '', text: 'Add a requirement…' }), missingSkills.map(s => h('option', { value: s.id, text: s.label })));
      const reqCard = h('section', { class: 'card', 'aria-labelledby': 'req-title' },
        h('div', { class: 'card-head' }, h('h2', { id: 'req-title', text: 'What they ask for' }), h('span', { class: 'small muted', text: cnt.total + ' requirements' })),
        h('div', { class: 'summary-line' }, statusEl('proven'), h('b', { text: String(cnt.proven) }), statusEl('partly'), h('b', { text: String(cnt.partly) }), statusEl('missing'), h('b', { text: String(cnt.missing) }), proofBar(cnt)),
        !db.projects.length ? h('div', { class: 'card-body', style: 'border-bottom:1px solid var(--line)' }, h('p', { class: 'small', text: 'You have not told us what you have done yet. Answer one quick question for each requirement, or try with Lucía’s examples.' }),
          h('div', { class: 'row-actions', style: 'margin-top:var(--s3)' }, h('button', { class: 'btn btn-secondary btn-s', type: 'button', id: 'load-examples', onclick: async () => {
            const add = C.EXAMPLE_PROJECTS.map(ex => Object.assign({}, ex, { id: cloud.newId(), skills: ex.skills.slice() }));
            await data.saveProjects(add);
            setReqs(current().reqs.map(r => Object.assign({}, r, { projectId: r.projectId || C.autoLink(r.skill, db.projects) })));
            track('examples_loaded'); toast('Example projects added');
          } }, 'Load example projects'), h('button', { class: 'btn btn-outline btn-s', type: 'button', onclick: () => openProject({ onSaved: () => setReqs(current().reqs.map(r => Object.assign({}, r, { projectId: r.projectId || C.autoLink(r.skill, db.projects) }))) }) }, svg('plus'), 'Add a project'))) : null,
        (!check ? c.reqs.some(r => !r.projectId) : !c.reqs.some(r => r.projectId)) ? h('div', { class: 'g-invite' }, h('p', { text: 'Not sure what counts? We ask, you tap.' }), h('button', { class: 'btn btn-ink', type: 'button', id: 'open-guide', style: 'justify-self:start', onclick: openGuide }, svg('target'), 'Guide me')) : null,
        h('ul', { class: 'reqs', role: 'list' }, reqs.map((r, i) => reqRow(r, i, c.reqs))),
        h('form', { class: 'add-req', onsubmit: e => { e.preventDefault(); if (!addSel.value) return; setReqs(c.reqs.concat([{ skill: addSel.value, optional: false, projectId: C.autoLink(addSel.value, db.projects) }])); track('requirement_edited', { change: 'added' }); } },
          addSel, h('button', { class: 'btn btn-secondary', type: 'submit' }, 'Add')));

      const right = h('div', { class: 'stack' }, rows.length ? nextCard(rows) : null, reqCard, check ? details() : null);
      view.replaceChildren(headBox, h('div', { class: 'check-grid' }, left, right));
    }
    paint();
    if (!check && !editing) { track('check_start'); if (!db.projects.length) openGuide(); }
  }


  /* 9. INTERVIEW ---------------------------------------------- */
  function renderInterview() {
    const id = params.get('id');
    const check = id ? db.checks.find(c => c.id === id) : null;
    if (!check) {
      const act = sortApps(db.checks.filter(isActive));
      view.replaceChildren(
        h('div', { class: 'page-head' }, h('div', null, h('h1', { text: 'Interview prep' }), h('p', { text: 'Choose an application. For each requirement you get the question you may hear and your real example.' }))),
        act.length ? (() => {
          // The interview stage goes first; without one, the application that is closest.
          const c = act.find(x => metaOf(x).status === 'interview') || act[0], n = rowsOf(c).length;
          const left = rowsOf(c).filter(r => metaOf(c).practiced.indexOf(r.skill) < 0).length;
          return upNext('Do this next', left ? 'Practise for ' + c.title + '.' : 'You practised every answer for ' + c.title + '.',
            left ? left + ' of ' + n + ' questions to practise · one at a time' : 'Read it once more the day before.',
            h('a', { class: 'btn btn-primary', href: 'interview.html?id=' + encodeURIComponent(c.id) }, left ? 'Start with one question' : 'Open the sheet', svg('arrow')));
        })() : null,
        act.length ? h('div', { class: 'projects' }, act.map(c => {
          const m = metaOf(c), rows = rowsOf(c);
          const done = m.practiced.filter(sk => rows.some(r => r.skill === sk)).length;
          return h('article', { class: 'app-card' }, h('div', { class: 'app-card-top' }, coLogo(m.company || c.title), h('div', null, h('h2', { class: 'card-title-s' }, h('a', { href: 'interview.html?id=' + encodeURIComponent(c.id), text: c.title })), h('p', { class: 'company', text: m.company }))),
            h('div', { class: 'app-card-foot' }, stageEl(m.status), h('span', { class: 'summary', text: done + ' of ' + rows.length + ' practised' })));
        }))
          : h('div', { class: 'card empty' }, h('img', { src: '../img/obj-interview.webp', alt: '', width: '220', height: '193' }), h('h2', { text: 'No applications to prepare yet' }), h('p', { text: 'Check an offer first. Then this page turns each requirement into an interview question with your own example.' }), h('div', { class: 'head-actions' }, h('a', { class: 'btn btn-primary', href: 'check.html', text: 'Check an offer' }))));
      return;
    }
    let current = check;
    function paint() {
      const m = metaOf(current);
      const rows = rowsOf(current).slice().sort((a, b) => Number(a.optional) - Number(b.optional));
      const done = m.practiced.filter(sk => rows.some(r => r.skill === sk)).length;
      // One story can answer several questions: group them by the project behind them.
      const practiseBox = r => h('input', { type: 'checkbox', checked: m.practiced.indexOf(r.skill) >= 0, onchange: async e => {
        const set = new Set(metaOf(current).practiced);
        if (e.target.checked) set.add(r.skill); else set.delete(r.skill);
        current = await saveMeta(current, { practiced: Array.from(set) });
        if (e.target.checked) track('answer_practised', { skill: r.skill });
        paint();
      } });
      const question = r => h('article', { class: 'qa' },
        h('div', { class: 'req-name' }, C.label(r.skill), r.optional ? h('span', { class: 'tag', text: 'Nice to have' }) : null, statusEl(r.status)),
        h('p', { class: 'qa-q', text: '“' + (C.QUESTIONS[r.skill] || 'Tell me about your experience with ' + C.label(r.skill) + '.') + '”' }),
        r.project ? null : h('p', { class: 'req-note', style: 'font-size:var(--fs-s)', text: 'No proof yet. Be honest: say what you know, and what you are doing to learn it. A first step: ' + (C.TASKS[r.skill] || 'find one project that shows it.') }),
        h('div', { class: 'qa-foot' }, h('label', { class: 'practised' }, practiseBox(r), 'I practised this answer out loud')));
      // One question at a time: say it out loud, press the button, and the next one comes.
      const nowQuestion = () => {
        const r = rows.find(x => m.practiced.indexOf(x.skill) < 0);
        if (!rows.length) return null;
        if (!r) return upNext('All practised', 'You are ready for this interview.', 'Read the sheet once more the day before.', h('a', { class: 'btn btn-primary', href: 'applications.html' }, 'See my applications', svg('arrow')));
        const say = r.project ? 'Use “' + r.project.name + '”' + (r.project.result ? '. End with the result: ' + C.lowerFirst(C.endDot(r.project.result)) : '. It has no result yet, so say what you did.') : 'No proof yet. Be honest: say what you are doing to learn it.';
        return upNext('Say it out loud · question ' + (done + 1) + ' of ' + rows.length, C.QUESTIONS[r.skill] || 'Tell me about your experience with ' + C.label(r.skill) + '.', say,
          h('button', { class: 'btn btn-primary', type: 'button', id: 'said-it', onclick: async () => {
            current = await saveMeta(current, { practiced: metaOf(current).practiced.concat(r.skill) });
            track('answer_practised', { skill: r.skill, how: 'one_by_one' });
            paint();
            const b = $('#said-it'); if (b) b.focus({ preventScroll: true });
          } }, svg('check'), 'I said it, next'));
      };
      const groups = [];
      rows.forEach(r => {
        const key = r.project ? r.project.id : 'none';
        let g = groups.find(x => x.key === key);
        if (!g) { g = { key: key, project: r.project, rows: [] }; groups.push(g); }
        g.rows.push(r);
      });
      groups.sort((a, b) => (a.key === 'none') - (b.key === 'none') || b.rows.length - a.rows.length);
      const firstOpen = Math.max(0, groups.findIndex(g => g.rows.some(r => m.practiced.indexOf(r.skill) < 0)));
      const items = groups.map((g, gi) => {
        const p = g.project;
        const n = g.rows.length;
        const practised = g.rows.filter(r => m.practiced.indexOf(r.skill) >= 0).length;
        const summary = h('summary', null,
          h('span', { class: 'sg-title' }, p ? p.name : 'No proof yet'),
          h('span', { class: 'sg-meta' }, (p ? 'One story, ' : '') + n + ' question' + (n > 1 ? 's' : '') + ' · ' + practised + ' practised'),
          svg('chevron', 'icon sg-chev'));
        const star = p ? h('dl', { class: 'star' },
          h('div', null, h('dt', { text: 'S' }), h('dd', { text: 'In ' + C.lowerFirst(p.name) + '.' })),
          h('div', null, h('dt', { text: 'T' }), h('dd', { text: 'My part: ' + C.lowerFirst(C.endDot(p.what || 'say what you were responsible for')) })),
          h('div', null, h('dt', { text: 'A' }), h('dd', { text: 'Say the two or three things you did yourself, in order.' })),
          h('div', null, h('dt', { text: 'R' }), p.result ? h('dd', { text: C.endDot(p.result) }) : h('dd', { class: 'is-missing', text: 'No result yet: add a number or an outcome to this project before the interview.' }))) : null;
        return h('details', { class: 'story-group', open: gi === firstOpen },
          summary,
          h('div', { class: 'sg-body' },
            star ? h('p', { class: 'sg-lead', text: 'Your story, in STAR order. Use it for ' + (n > 1 ? 'each of these questions' : 'this question') + ':' }) : null,
            star,
            p && p.link ? h('a', { class: 'link small', href: p.link, target: '_blank', rel: 'noopener noreferrer', text: 'Open the project' }) : null,
            h('div', { class: 'sg-questions' }, g.rows.map(question))));
      });
      view.replaceChildren(
        h('a', { class: 'crumb', href: 'interview.html' }, svg('back'), 'Interview prep'),
        h('div', { class: 'page-head' },
          h('div', null, h('h1', { text: 'Interview sheet' }), h('p', { text: current.title + (m.company ? ' · ' + m.company : '') })),
          h('div', { class: 'head-actions' }, h('button', { class: 'btn btn-outline', type: 'button', onclick: () => window.print() }, svg('printer'), 'Print'), h('a', { class: 'btn btn-secondary', href: 'check.html?id=' + encodeURIComponent(current.id), text: 'Open the check' }))),
        nowQuestion(),
        h('div', { class: 'stat', style: 'margin-bottom:var(--s4)' }, h('p', { class: 'stat-label' }, svg('check'), 'Practised out loud'), h('p', { class: 'stat-num' }, String(done), h('small', { text: ' of ' + rows.length })),
          h('div', { class: 'dots', 'aria-hidden': 'true' }, rows.map(r => h('span', { class: m.practiced.indexOf(r.skill) >= 0 ? 'on' : '' })))),
        h('div', { class: 'story-groups' }, items.length ? items : h('p', { class: 'card card-body muted', text: 'This application has no requirements yet.' })));
    }
    paint();
  }


  /* 10. MY PROOF ---------------------------------------------- */
  function renderProof() {
    headButton('[data-action="add-project"]', db.projects.length > 0);
    if (!db.projects.length) {
      view.replaceChildren(h('div', { class: 'card empty' }, h('img', { src: '../img/obj-proof.webp', alt: '', width: '220', height: '219' }),
        h('h2', { text: 'Your proof lives here' }), h('p', { text: 'Add a class project, a job or a course. Give it a result (a number or an outcome) and its skills count as proven in every offer.' }),
        h('div', { class: 'head-actions' }, h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openProject({ onSaved: renderProof }) }, svg('plus'), 'Add a project'),
          h('button', { class: 'btn btn-secondary', type: 'button', onclick: async () => { await loadExamples(); renderProof(); } }, 'Load example data'))));
      return;
    }
    // The proof map: every skill you have or are asked for, by status
    const asked = new Set();
    db.checks.filter(isActive).forEach(c => (c.reqs || []).forEach(r => asked.add(r.skill)));
    const status = sk => {
      const ps = db.projects.filter(p => p.skills.indexOf(sk) >= 0);
      if (ps.some(p => p.result && p.result.trim())) return 'proven';
      return ps.length ? 'partly' : 'missing';
    };
    const skills = C.SKILLS.map(s => s.id).filter(sk => asked.has(sk) || db.projects.some(p => p.skills.indexOf(sk) >= 0));
    const order = { missing: 0, partly: 1, proven: 2 };
    skills.sort((a, b) => order[status(a)] - order[status(b)]);
    const map = h('section', { class: 'card', 'aria-labelledby': 'map', style: 'margin-bottom:var(--s4)' },
      h('div', { class: 'card-head' }, h('h2', { id: 'map', text: 'Your proof map' }), h('span', { class: 'small muted', text: 'Red: asked by your applications, no proof yet' })),
      h('div', { class: 'card-body' }, h('ul', { class: 'skill-map', role: 'list' }, skills.map(sk => h('li', null, h('span', { class: 'status', dataset: { status: status(sk) } }, svg(status(sk)), C.label(sk), hidden('· ' + ({ proven: 'proven', partly: 'partly proven', missing: 'missing' })[status(sk)])))))));
    const grid = h('div', { class: 'projects' }, db.projects.map(p => {
      const uses = db.checks.filter(c => (c.reqs || []).some(r => r.projectId === p.id)).length;
      return h('article', { class: 'project' },
        h('h3', { text: p.name }),
        p.what ? h('p', { text: p.what }) : null,
        p.result ? h('p', { class: 'result' }, svg('check'), p.result) : h('p', { class: 'result is-missing' }, svg('alert'), 'No result yet: add one to prove these skills.'),
        h('div', { class: 'tags' }, p.skills.map(sk => h('span', { class: 'tag', text: C.label(sk) }))),
        h('div', { class: 'project-foot' }, h('span', { text: uses ? 'Used in ' + uses + ' application' + (uses > 1 ? 's' : '') : 'Not used yet' }),
          h('span', null,
            h('button', { class: 'btn btn-ghost btn-s', type: 'button', onclick: () => openProject({ project: p, onSaved: renderProof }) }, svg('edit'), 'Edit', hidden(p.name)),
            h('button', { class: 'btn btn-ghost btn-s', type: 'button', onclick: async () => {
              if (!(await confirmBox('Delete “' + p.name + '”? Requirements linked to it become missing.'))) return;
              await data.deleteProject(p.id); toast('Project deleted'); renderProof();
            } }, svg('trash'), hidden('Delete ' + p.name)))));
    }));
    // What to do now: the result that proves most, or the skill most offers ask for.
    const open = db.projects.filter(p => !(p.result && p.result.trim()) && p.skills.length).sort((a, b) => b.skills.length - a.skills.length)[0];
    const times = sk => db.checks.filter(isActive).filter(c => (c.reqs || []).some(r => r.skill === sk && !r.optional)).length;
    // The same skill the other screens ask you to fix first, so the advice never changes from page to page.
    const task = sortApps(db.checks.filter(isActive)).map(c => (rowsOf(c).length ? C.nextStep(rowsOf(c)) : {})).find(n => n.type === 'task' && n.skill);
    const gap = task ? task.skill : null;
    const names = open ? open.skills.map(C.label) : [];
    const now = open ? upNext('Do this next', 'Add a result to “' + open.name + '”.', 'It proves ' + (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]) + ' · about 5 minutes',
      h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openProject({ project: open, focus: 'result', onSaved: renderProof }) }, 'Add the result', svg('arrow')))
      : gap ? upNext('Do this next', 'Show your ' + (/^[A-Z]{2,}|Excel|Google|Python|Canva|Spanish|English/.test(C.label(gap)) ? C.label(gap) : C.lowerFirst(C.label(gap))) + '.', times(gap) + ' of your applications ask' + (times(gap) === 1 ? 's' : '') + ' for it, and you have no proof yet',
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openProject({ skill: gap, onSaved: renderProof }) }, 'Add a project', svg('arrow')))
      : upNext('Do this next', 'Everything you have is proven. Check another offer.', 'Your projects are used again by themselves', h('a', { class: 'btn btn-primary', href: 'check.html' }, 'Check an offer', svg('arrow')));
    view.replaceChildren(now, map, grid);
  }


  /* 11. SETTINGS ----------------------------------------------- */
  function renderSettings() {
    const u = cloud.user() || { email: '', firstName: '' };
    const name = h('input', { class: 'input', id: 's-name', maxlength: '40', value: u.firstName, autocomplete: 'given-name' });
    const pass = h('input', { class: 'input', id: 's-pass', type: 'password', minlength: '8', autocomplete: 'new-password', 'aria-describedby': 's-pass-help' });
    const msg = (id) => h('p', { class: 'form-alert', id: id, role: 'status', hidden: true, style: 'margin-top:var(--s3)' });
    const say = (el, ok, text) => { el.className = 'form-alert ' + (ok ? 'is-ok' : 'is-error'); el.textContent = text; el.hidden = false; };
    const m1 = msg('s-msg1'), m2 = msg('s-msg2');
    view.replaceChildren(h('div', { class: 'settings' },
      h('section', { class: 'card', 'aria-labelledby': 'st1' }, h('div', { class: 'card-head' }, h('h2', { id: 'st1', text: 'Profile' })),
        h('form', { class: 'card-body', novalidate: true, onsubmit: async e => { e.preventDefault(); try { await run(() => cloud.updateName(name.value.trim())); fillUser(cloud.user()); say(m1, true, 'Saved.'); } catch (err) { say(m1, false, err.message); } } },
          h('div', { class: 'field' }, h('label', { class: 'label', for: 's-name' }, 'First name ', h('span', { class: 'opt', text: '(optional)' })), name),
          h('div', { class: 'field' }, h('span', { class: 'label', text: 'Email' }), h('p', { text: u.email })),
          m1, h('div', { class: 'row-actions' }, h('button', { class: 'btn btn-primary', type: 'submit', text: 'Save' })))),
      h('section', { class: 'card', 'aria-labelledby': 'st2' }, h('div', { class: 'card-head' }, h('h2', { id: 'st2', text: 'Password' })),
        h('form', { class: 'card-body', novalidate: true, onsubmit: async e => {
          e.preventDefault();
          if (pass.value.length < 8) { say(m2, false, 'Use at least 8 characters.'); pass.focus(); return; }
          try { await run(() => cloud.updatePassword(pass.value)); pass.value = ''; say(m2, true, 'Password changed.'); } catch (err) { say(m2, false, err.message); }
        } },
          h('div', { class: 'field' }, h('label', { class: 'label', for: 's-pass', text: 'New password' }), h('p', { class: 'help', id: 's-pass-help', text: 'At least 8 characters.' }), pass),
          m2, h('div', { class: 'row-actions' }, h('button', { class: 'btn btn-primary', type: 'submit', text: 'Change password' })))),
      h('section', { class: 'card', 'aria-labelledby': 'st3' }, h('div', { class: 'card-head' }, h('h2', { id: 'st3', text: 'Your data' })),
        h('div', { class: 'card-body' }, h('p', { text: db.projects.length + ' projects and ' + db.checks.length + ' applications in your account, kept in the EU. Only you can see them.' }),
          h('div', { class: 'row-actions' },
            h('button', { class: 'btn btn-outline', type: 'button', onclick: () => { download('careeros-my-data.json', 'application/json', JSON.stringify({ exported: new Date().toISOString(), account: cloud.user(), projects: db.projects, applications: db.checks }, null, 2)); track('data_downloaded'); } }, svg('download'), 'Download my data (JSON)'),
            h('button', { class: 'btn btn-secondary', type: 'button', onclick: async () => { await loadExamples(); renderSettings(); } }, 'Load example data')))),
      h('section', { class: 'card danger', 'aria-labelledby': 'st4' }, h('div', { class: 'card-head' }, h('h2', { id: 'st4', text: 'Delete' })),
        h('div', { class: 'card-body' }, h('p', { text: 'Deleting cannot be undone. Download your data first if you want to keep it.' }),
          h('div', { class: 'row-actions' },
            h('button', { class: 'btn btn-danger', type: 'button', onclick: async () => {
              if (!(await confirmBox('Delete all your projects and applications? Your account stays.', 'Delete everything'))) return;
              await run(() => cloud.deleteAllData()); db.projects = []; db.checks = []; counts(); toast('All your data is deleted'); renderSettings();
            } }, svg('trash'), 'Delete all my data'),
            h('button', { class: 'btn btn-danger', type: 'button', onclick: async () => {
              if (!(await confirmBox('Delete your account and all its data? This cannot be undone.', 'Delete my account'))) return;
              await run(() => cloud.deleteAccount()); track('account_deleted'); location.replace('../login.html?deleted=1');
            } }, 'Delete my account')))),
      h('div', { class: 'row-actions' }, h('button', { class: 'btn btn-outline', type: 'button', onclick: async () => { await cloud.signOut(); location.replace('../login.html?loggedout=1'); } }, svg('logout'), 'Log out'))));
  }


  /* 12. PROJECT DIALOG ----------------------------------------- */
  let projectCtx = null;
  function initProjectDialog() {
    const d = $('#project-dialog');
    const picks = $('#pd-skills');
    C.SKILLS.forEach(s => picks.append(h('label', null, h('input', { type: 'checkbox', value: s.id, name: 'skill' }),
      h('span', { class: 'sp-text' }, h('span', { class: 'sp-name', text: s.label }), h('span', { class: 'sp-means', text: C.meaning(s.id) })))));
    const more = h('button', { class: 'link-btn sp-more', type: 'button', 'aria-controls': 'pd-skills', 'aria-expanded': 'false', onclick: () => showAllSkills(!picks.classList.contains('is-all')) }, 'Show all ' + C.SKILLS.length + ' skills');
    picks.after(more);
    $('#project-form').addEventListener('submit', async e => {
      if (e.submitter && e.submitter.value !== 'save') return;
      e.preventDefault();
      const name = $('#pd-name').value.trim();
      const skills = $$('input[name="skill"]:checked', picks).map(i => i.value);
      $('#pd-name').setAttribute('aria-invalid', String(!name)); $('#pd-name-error').hidden = Boolean(name);
      $('#pd-skills-error').hidden = skills.length > 0;
      if (!name) { $('#pd-name').focus(); return; }
      if (!skills.length) { showAllSkills(true); $('input', picks).focus(); return; }
      const base = projectCtx && projectCtx.project;
      const link = $('#pd-link').value.trim();
      const p = { id: base ? base.id : cloud.newId(), name: name.slice(0, 120), what: $('#pd-what').value.trim().slice(0, 2000), result: $('#pd-result').value.trim().slice(0, 1000), link: isUrl(link) ? link.slice(0, 500) : '', skills: skills };
      $('#pd-save').disabled = true;
      try {
        await data.saveProjects([p]);
        track(base ? 'project_edited' : 'project_added', { with_result: Boolean(p.result) });
        d.close('saved');
        toast(base ? 'Project saved' : 'Project added');
        if (projectCtx && projectCtx.onSaved) projectCtx.onSaved(p);
      } finally { $('#pd-save').disabled = false; }
    });
    $$('[data-action="add-project"]').forEach(b => b.addEventListener('click', () => openProject({ onSaved: () => { if (page === 'proof') renderProof(); } })));
    // The skills are marked from what you write; a skill you click yourself stays as you left it.
    picks.addEventListener('change', e => { if (e.target.name === 'skill') { e.target.dataset.touched = '1'; e.target.closest('label').classList.add('is-shown'); } });
    ['#pd-name', '#pd-what', '#pd-result'].forEach(sel => $(sel).addEventListener('input', autoSkills));
  }
  // Only the skills that matter are shown at first (found in your words, or ticked); the rest are one tap away.
  function showAllSkills(all) {
    const picks = $('#pd-skills'), more = $('.sp-more');
    picks.classList.toggle('is-all', all);
    more.setAttribute('aria-expanded', String(all));
    more.textContent = all ? 'Show only the suggested skills' : 'Show all ' + C.SKILLS.length + ' skills';
  }
  function autoSkills() {
    const text = ['#pd-name', '#pd-what', '#pd-result'].map(sel => $(sel).value).join('\n');
    const found = C.detectSkills(text).map(r => r.id);
    $$('#pd-skills input').forEach(i => {
      const isFound = found.indexOf(i.value) >= 0;
      i.parentElement.classList.toggle('is-found', isFound);
      if (!i.dataset.touched && isFound) i.checked = true;
      if (!i.dataset.touched && !isFound && i.dataset.auto) i.checked = false;
      if (isFound) i.dataset.auto = '1'; else delete i.dataset.auto;
    });
    const out = $('#pd-found');
    out.textContent = found.length ? 'Found in what you wrote: ' + found.map(C.label).join(', ') + '. Change them if they are not right.' : 'Write what you did: we suggest the skills it shows. You can also choose them yourself.';
    $$('#pd-skills label').forEach(l => l.classList.toggle('is-shown', l.classList.contains('is-found') || l.querySelector('input').checked));
    $('#pd-skills').classList.toggle('is-empty', !$$('#pd-skills label.is-shown').length);
    out.classList.toggle('is-on', found.length > 0);
  }
  function openProject(ctx) {
    projectCtx = ctx || {};
    const p = projectCtx.project;
    $('#pd-title').textContent = p ? 'Edit project' : 'Add a project';
    $('#pd-name').value = p ? p.name : '';
    $('#pd-what').value = p ? p.what : '';
    $('#pd-result').value = p ? p.result : '';
    $('#pd-link').value = p ? p.link : '';
    $$('#pd-skills input').forEach(i => { i.checked = p ? p.skills.indexOf(i.value) >= 0 : i.value === projectCtx.skill; delete i.dataset.touched; delete i.dataset.auto; if (i.checked) i.dataset.touched = '1'; });
    showAllSkills(false);
    autoSkills();
    ['#pd-name-error', '#pd-skills-error'].forEach(s => { $(s).hidden = true; });
    $('#pd-name').removeAttribute('aria-invalid');
    $('#project-dialog').showModal();
    (projectCtx.focus === 'result' ? $('#pd-result') : $('#pd-name')).focus();
  }


  /* 12b. IMPORT FROM LINKEDIN ------------------------------------
     LinkedIn gives no public API to read your profile, but it lets
     you download your own data (Settings > Data privacy > Get a copy
     of your data). We read that ZIP here, in the browser, and take
     Projects.csv and Positions.csv. Nothing is sent anywhere until
     you choose what to import. */
  async function unzipCsvs(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const dv = new DataView(buf.buffer);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) throw new Error('This is not a ZIP file.');
    const count = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    const out = {};
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true);
      const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true);
      const local = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nameLen));
      p += 46 + nameLen + extraLen + commentLen;
      const base = name.split('/').pop();
      if (!/^(Projects|Positions)\.csv$/i.test(base)) continue;
      const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      const data = buf.subarray(start, start + size);
      let text;
      if (method === 0) text = new TextDecoder().decode(data);
      else if (method === 8 && 'DecompressionStream' in window) text = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
      else continue;
      out[base.toLowerCase()] = text;
    }
    return out;
  }
  function parseCsv(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    const head = rows.findIndex(r => r.some(c => /^title$/i.test(c.trim())));
    if (head < 0) return [];
    const keys = rows[head].map(k => k.trim().toLowerCase());
    return rows.slice(head + 1).filter(r => r.some(c => c.trim())).map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] || '').trim()])));
  }
  async function importLinkedIn(files) {
    const csvs = {};
    for (const f of files) {
      if (/\.zip$/i.test(f.name)) Object.assign(csvs, await unzipCsvs(f));
      else if (/\.csv$/i.test(f.name)) csvs[f.name.toLowerCase()] = await f.text();
    }
    const items = [];
    Object.entries(csvs).forEach(([name, text]) => {
      parseCsv(text).forEach(r => {
        const isJob = /position/.test(name) || r['company name'] !== undefined;
        const title = isJob ? [r.title, r['company name']].filter(Boolean).join(' at ') : r.title;
        if (!title) return;
        const what = (r.description || '').slice(0, 2000);
        const skills = C.detectSkills(title + '\n' + what).map(x => x.id);
        items.push({ name: title.slice(0, 120), what: what, result: '', link: isUrl(r.url) ? r.url.slice(0, 500) : '', skills: skills, kind: isJob ? 'Job' : 'Project' });
      });
    });
    return items;
  }
  function initImport() {
    const btn = $('[data-action="import-linkedin"]'), input = $('#li-file');
    if (!btn || !input) return;
    btn.addEventListener('click', () => input.click());
    input.addEventListener('change', async () => {
      const files = Array.from(input.files || []); input.value = '';
      if (!files.length) return;
      let items = [];
      try { items = await importLinkedIn(files); } catch (e) { toast(e.message || 'We could not read that file'); return; }
      const have = new Set(db.projects.map(x => x.name.toLowerCase()));
      const list = h('ul', { class: 'imp-list', role: 'list' }, items.map((it, i) => h('li', null,
        h('label', null, h('input', { type: 'checkbox', value: String(i), checked: !have.has(it.name.toLowerCase()) && it.skills.length > 0 }),
          h('span', null, h('b', { text: it.name }), h('small', { text: it.kind + (it.skills.length ? ' · ' + it.skills.map(C.label).join(', ') : ' · no skills found yet') + (have.has(it.name.toLowerCase()) ? ' · already in My proof' : '') }))))));
      const dlg = h('dialog', { class: 'dialog', 'aria-labelledby': 'imp-t' },
        h('div', { class: 'dialog-head' }, h('h2', { id: 'imp-t', text: items.length ? 'Import from LinkedIn' : 'Nothing to import' })),
        h('div', { class: 'dialog-body' }, items.length
          ? [h('p', { class: 'small muted', text: 'We found ' + items.length + ' jobs and projects. LinkedIn has no results field, so add a result to each one later: that is what makes its skills proven.' }), list]
          : h('p', { text: 'We did not find Projects.csv or Positions.csv in that file. In LinkedIn: Me → Settings & Privacy → Data privacy → Get a copy of your data. Then upload the ZIP here as it is.' })),
        h('div', { class: 'dialog-foot' },
          h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => dlg.close() }, items.length ? 'Cancel' : 'Close'),
          items.length ? h('button', { class: 'btn btn-primary', type: 'button', onclick: async e => {
            const picked = $$('input:checked', list).map(c => items[Number(c.value)]);
            // We never guess a skill: one with no skill found is left for you to add by hand.
            const chosen = picked.filter(it => it.skills.length).map(it => ({ id: cloud.newId(), name: it.name, what: it.what, result: '', link: it.link, skills: it.skills }));
            const skipped = picked.length - chosen.length;
            if (!chosen.length) { dlg.close(); if (skipped) toast('No skills found in those: add them by hand'); return; }
            e.currentTarget.disabled = true;
            await data.saveProjects(chosen);
            track('linkedin_imported', { projects: chosen.length });
            dlg.close(); toast(chosen.length + ' imported' + (skipped ? ', ' + skipped + ' left out (no skill found)' : '') + '. Add a result to each one'); renderProof();
          } }, 'Import selected') : null));
      dlg.addEventListener('close', () => dlg.remove());
      document.body.append(dlg); dlg.showModal();
    });
  }


  /* 13. START ----------------------------------------------------- */
  async function start() {
    initShell();
    initProjectDialog();
    initPalette();
    initImport();
    if (!cloud || !cloud.enabled) {
      view.replaceChildren(h('div', { class: 'card empty' }, h('h2', { text: 'Accounts are not set up here' }), h('p', { text: 'This copy of CareerOS has no Supabase project in js/config.js. Open the published site to use the app.' })));
      return;
    }
    const had = cloud.isLoggedIn();          // a session was in the browser…
    await cloud.ready;                       // …and the server may have refused to renew it
    if (!cloud.isLoggedIn()) { toLogin(had); return; }
    fillUser(cloud.user());
    // The server decides: an old or revoked session goes back to the login page.
    cloud.verify().then(fillUser).catch(e => { if (isAuthError(e)) toLogin(true); });
    try {
      await data.load();
    } catch (e) {
      if (isAuthError(e)) { toLogin(true); return; }
      view.replaceChildren(h('div', { class: 'card empty' }, h('h2', { text: 'We could not load your account' }), h('p', { text: e.message }),
        h('div', { class: 'head-actions' }, h('button', { class: 'btn btn-primary', type: 'button', onclick: () => location.reload(), text: 'Try again' }))));
      return;
    }
    counts();
    ({ today: renderToday, applications: renderApplications, check: renderCheck, interview: renderInterview, proof: renderProof, settings: renderSettings })[page]();
    view.removeAttribute('aria-busy');
  }
  start();
}());
