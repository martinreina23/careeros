/* =========================================================
   CareerOS · site.js  (the website pages)
   1 Header · 2 3D hero · 3 Counters · 4 The story in layers
   5 Demo without an account · 6 Universities form
   JavaScript adds movement and the demo; every page can be
   read without it (the story shows its final state).
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = window.CareerCore;
  const cloud = window.CareerCloud;

  window.dataLayer = window.dataLayer || [];
  const track = (event, p) => { const d = Object.assign({ event: event }, p || {}); window.dataLayer.push(d); console.info('[CareerOS event]', d); };

  /* 1. HEADER ------------------------------------------------- */
  const header = $('.site-header');
  const hero = $('.hero');
  if (header && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => header.classList.toggle('is-dark', es[0].isIntersecting), { rootMargin: '-68px 0px 0px 0px' }).observe(hero);
  } else if (header) header.classList.remove('is-dark');

  if (header) { const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8); addEventListener('scroll', onScroll, { passive: true }); onScroll(); }

  const toggle = $('.nav-toggle'), nav = $('#site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      $('use', toggle).setAttribute('href', open ? '#i-x' : '#i-menu');
    });
    $$('a', nav).forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }));
  }
  // Dropdowns: one open at a time; Escape or a click outside closes them.
  const menus = $$('.menu-btn-site');
  const closeMenus = except => menus.forEach(b => { if (b !== except) b.setAttribute('aria-expanded', 'false'); });
  menus.forEach(b => {
    b.addEventListener('click', e => { e.stopPropagation(); const open = b.getAttribute('aria-expanded') !== 'true'; closeMenus(b); b.setAttribute('aria-expanded', String(open)); });
    b.parentElement.addEventListener('mouseenter', () => { if (window.matchMedia('(hover: hover) and (min-width: 60em)').matches) { closeMenus(b); b.setAttribute('aria-expanded', 'true'); } });
    b.parentElement.addEventListener('mouseleave', () => { if (window.matchMedia('(hover: hover) and (min-width: 60em)').matches) b.setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('click', () => closeMenus());
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const open = menus.find(b => b.getAttribute('aria-expanded') === 'true'); if (open) { closeMenus(); open.focus(); } } });

  // Logged in? The menu offers the app instead of "Log in".
  const loggedIn = Boolean(cloud && cloud.isLoggedIn());
  if (loggedIn) {
    $$('[data-when="out"]').forEach(el => { el.hidden = true; });
    $$('[data-when="in"]').forEach(el => { el.hidden = false; });
  }

  /* 2. THE 3D HERO -------------------------------------------
     The still picture is shown first (it is the LCP image). The
     3D file (Three.js, ~140 KB compressed) loads after the page,
     when the browser is free, and only with WebGL and without
     "reduce motion". */
  const stage3d = $('#hero-3d');
  function webgl() { try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  // Only on big screens with a few cores, and never with "save data": on a
  // phone the picture is enough, and the battery and the data plan matter more.
  const strong = window.matchMedia('(min-width: 60em)').matches && (navigator.hardwareConcurrency || 4) >= 4 && !(navigator.connection && navigator.connection.saveData);
  if (stage3d && !reduce && strong && webgl()) {
    const load = () => {
      const s = document.createElement('script');
      s.src = 'js/hero3d.js';
      s.onload = () => {
        if (!window.CareerHero) return;
        window.CareerHero.mount(stage3d, { preset: 'hero', onReady: () => stage3d.classList.add('is-live') }).catch(() => {});
      };
      document.body.append(s);
    };
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 300));
    if (document.readyState === 'complete') idle(load); else window.addEventListener('load', () => idle(load));
  }

  // No live 3D here (small screen, reduce motion, no WebGL)? Show the offer already marked.
  else if (stage3d) { const still = $('.hero-still', stage3d); if (still) { const src = still.closest('picture').querySelector('source'); if (src) src.media = 'all'; } }

  /* 2b. THE GUIDED CHECK, WITHOUT AN ACCOUNT -------------------
     The yellow button opens the same guide as in the app. Its files
     load when the page is idle (or on the first press), so they do not
     slow the first screen. At the end, the plan waits in this tab
     until the account exists. */
  const starts = $$('[data-guide]');
  if (starts.length && window.CareerCore) {
    let ready = null;
    const get = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); });
    const css = href => new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.onload = ok; l.onerror = no; document.head.append(l); });
    const loadGuide = () => ready || (ready = Promise.all([css('css/guide.css'), get('js/vendor/number-flow.js').catch(() => {}), get('js/guide.js')]).catch(e => { ready = null; throw e; }));
    let n = 0;
    const openGuide = () => loadGuide().then(() => {
      if ($('.co-guide')) return;
      track('guide_started', { where: 'home' });
      window.CareerGuide.start({ C: window.CareerCore, pick: true, projects: [], newId: () => 'g' + (++n),
        saveLabel: loggedIn ? 'Save it in my CareerOS' : 'Keep my plan: free account',
        saveNote: loggedIn ? '' : 'Name, email, password. No card.',
        onSave: (projects, map, text) => {
          try { sessionStorage.setItem('careeros.demo', JSON.stringify({ text: text.slice(0, 20000), projects: projects, map: map })); } catch (x) { /* fine */ }
          track('guide_finished', { where: 'home', projects: projects.length });
          location.href = loggedIn ? 'app/check.html?demo=1' : 'signup.html?from=demo';
        } });
    }).catch(() => { location.hash = '#demo'; });
    starts.forEach(a => a.addEventListener('click', e => { e.preventDefault(); openGuide(); }));
    if (location.hash === '#start') openGuide();
    const whenIdle = window.requestIdleCallback || (fn => setTimeout(fn, 1500));
    window.addEventListener('load', () => setTimeout(() => whenIdle(() => loadGuide().catch(() => {})), 1500));
  }

  /* 3. NUMBERS THAT COUNT UP ONCE ------------------------------ */
  const nums = $$('[data-count-to]');
  if (nums.length && !reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = Number(el.dataset.countTo), t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / 1100), eased = 1 - Math.pow(1 - k, 3);
        el.textContent = (to * eased).toFixed(1);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: .6 });
    nums.forEach(n => { n.textContent = '0.0'; io.observe(n); });
  }

  /* 4. THE STORY IN LAYERS -------------------------------------
     A sticky stage on the right; the steps scroll on the left.
     The step on screen decides what the stage shows (CSS), and
     step 1 plays once: the cap comes off and the highlighter
     marks the three required skills (Web Animations API). */
  const stage = $('#stage');
  if (stage) {
    const inner = $('.stage-inner', stage);
    const steps = $$('.story-step');
    const small = window.matchMedia('(max-width: 59.99em)');
    const fit = () => {
      const k = small.matches ? Math.min(1, stage.clientWidth / 560) : Math.min(1, stage.clientWidth / 560, stage.clientHeight / 640);
      inner.style.setProperty('--k', k.toFixed(3));
      stage.style.setProperty('--k', k.toFixed(3));
    };
    fit();
    window.addEventListener('resize', fit, { passive: true });

    let played = false;
    function play(fast) {
      if (played) return;
      played = true;
      const marker = $('.obj-marker', inner), cap = $('.obj-cap', inner), paper = $('.paper', inner);
      // Where each word will be when the sheet has landed. We read the layout
      // (offsetLeft/offsetTop), not the screen: the sheet is still sliding in
      // when this starts, and the screen position would put the pen in the air.
      const at = el => {
        const x = paper.offsetLeft + el.offsetLeft, y = paper.offsetTop + el.offsetTop;
        return { x0: x, x1: x + el.offsetWidth, y: y + el.offsetHeight * .62 };
      };
      // The tip of the pen in its picture: 4.2 % from the left, 96.9 % from the top.
      const mw = marker.offsetWidth, mh = marker.offsetHeight;
      const home = { x: marker.offsetLeft + mw * .042, y: marker.offsetTop + mh * .969 };
      const T = (x, y, r) => 'translate(' + (x - home.x).toFixed(1) + 'px,' + (y - home.y).toFixed(1) + 'px) rotate(' + (r || 0) + 'deg)';
      const hls = $$('.hl', inner);
      const speed = fast ? .15 : 1;
      const MOVE = 420 * speed, STROKE = 620 * speed, START = 650 * speed;   // the sheet lands first
      const frames = [{ transform: T(home.x, home.y, 0), offset: 0 }];
      let time = START;
      const total = START + hls.length * (MOVE + STROKE) + MOVE;
      hls.forEach((el, i) => {
        const p = at(el);
        time += MOVE;
        frames.push({ transform: T(p.x0, p.y, -4), offset: time / total, easing: 'ease-in-out' });
        el.animate([{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], { duration: STROKE, delay: time, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' });
        time += STROKE;
        frames.push({ transform: T(p.x1 + 4, p.y, -2), offset: time / total, easing: 'ease-out' });
      });
      frames.push({ transform: T(home.x + 8, home.y - 6, 7), offset: 1 });   // back to its place, put aside
      marker.animate(frames, { duration: total, fill: 'forwards' });
      cap.animate([
        { transform: 'translate(0,0) rotate(18deg)' },
        { transform: 'translate(36px,-80px) rotate(80deg)', offset: .35 },
        { transform: 'translate(26px,300px) rotate(150deg)' }
      ], { duration: 1100 * speed, delay: 120 * speed, easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'forwards' });
      setTimeout(() => stage.classList.add('is-done'), total);
      track('story_played');
    }

    const nodes = $$('#story-flow [data-step]');
    function show(n) {
      stage.dataset.step = String(n);
      steps.forEach(s => s.classList.toggle('is-on', Number(s.dataset.step) === n));
      nodes.forEach(x => x.classList.toggle('is-on', Number(x.dataset.step) === n));
      if (n >= 1 && !reduce) play(n > 1);
    }
    if (reduce) { stage.dataset.step = '3'; stage.classList.add('is-done'); steps.forEach(s => s.classList.add('is-on')); }
    else if ('IntersectionObserver' in window && small.matches) {
      // Small screens: the stage tells the story by itself, once.
      const io = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        show(1);
        setTimeout(() => show(2), 3900);
        setTimeout(() => show(3), 6200);
      }, { threshold: .55 });
      io.observe(stage);
    } else if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(Number(e.target.dataset.step)); }), { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(s => io.observe(s));
      // Depth: the layers move at different speeds with the pointer.
      const story = $('#story');
      story.addEventListener('pointermove', e => {
        const r = stage.getBoundingClientRect();
        inner.style.setProperty('--px', (((e.clientX - r.left) / r.width - .5) * .7).toFixed(3));
        inner.style.setProperty('--py', (((e.clientY - r.top) / r.height - .5) * .5).toFixed(3));
      }, { passive: true });
      story.addEventListener('pointerleave', () => { inner.style.setProperty('--px', '0'); inner.style.setProperty('--py', '0'); });
    } else { stage.dataset.step = '3'; stage.classList.add('is-done'); }
  }

  /* 5. DEMO WITHOUT AN ACCOUNT ---------------------------------
     The same rules as the app (core.js). Nothing is sent: the
     offer is read in the browser. To keep it, you create an
     account and it comes with you (sessionStorage). */
  const demo = $('#demo-form');
  if (demo && C) {
    const tabs = $('#demo-tabs'), ta = $('#demo-text'), out = $('#demo-result'), err = $('#demo-error'), post = $('#demo-post'), editBtn = $('#demo-edit-btn');
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const icon = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('aria-hidden', 'true'); const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + id); s.append(u); return s; };
    let current = C.SAMPLES[0].text;

    const press = b => $$('button', tabs).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    C.SAMPLES.forEach((smp, i) => {
      const b = el('button', null, smp.name);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(i === 0));
      b.addEventListener('click', () => { press(b); show(smp.text, 'sample'); });
      tabs.append(b);
    });
    const own = el('button', 'own', 'Paste yours');
    own.type = 'button';
    own.setAttribute('aria-pressed', 'false');
    own.addEventListener('click', () => { press(own); openEdit(''); });
    tabs.append(own);

    const more = $('#demo-more');
    const fold = open => { post.classList.toggle('is-open', open); more.setAttribute('aria-expanded', String(open)); more.lastChild.textContent = open ? 'Fold the offer' : 'Show the whole offer'; };
    more.addEventListener('click', () => fold(!post.classList.contains('is-open')));
    function openEdit(text) { ta.value = text; demo.hidden = false; post.hidden = true; more.hidden = true; editBtn.hidden = true; ta.focus(); }
    function closeEdit() { demo.hidden = true; post.hidden = false; more.hidden = false; editBtn.hidden = false; fold(false); }
    editBtn.addEventListener('click', () => openEdit(current));

    // The offer as a job post (the same builder as the app: core.js offerPost).
    function renderPost(text, found) {
      post.replaceChildren(...C.offerPost(text, found.map(r => ({ skill: r.id, optional: r.optional }))));
    }

    function show(text, how) {
      const t = String(text || '').trim();
      const found = C.detectSkills(t);
      if (!found.length) {
        openEdit(/^https?:\/\/\S+$/i.test(t) ? '' : t);
        err.textContent = /^https?:\/\/\S+$/i.test(t) ? 'That is a link. We do not open other sites for you: open the offer, copy its text and paste the text here.' : 'We found no requirements. Paste the part of the offer that says what they look for.';
        err.hidden = false; ta.setAttribute('aria-invalid', 'true'); return false;
      }
      err.hidden = true; ta.removeAttribute('aria-invalid');
      current = t;
      closeEdit();
      renderPost(t, found);
      result(found, how !== 'paste' && how !== 'typed');
      if (how) track('demo_offer_read', { requirements: found.length, how: how });
      return true;
    }
    demo.addEventListener('submit', e => { e.preventDefault(); show(ta.value, 'typed'); });
    ta.addEventListener('paste', () => setTimeout(() => { if (ta.value.trim().length > 120) show(ta.value, 'paste'); }, 0));

    // Paste anywhere in the demo (or on the page while the demo is on screen).
    let demoInView = false;
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { demoInView = es[0].isIntersecting; }, { rootMargin: '-30% 0px -30% 0px' }).observe($('#demo'));  // the demo fills the middle of the screen (works on tall phone layouts too)
    document.addEventListener('paste', e => {
      const tgt = e.target;
      if (tgt === ta || /input|textarea|select/i.test(tgt.tagName) || tgt.isContentEditable) return;
      if (!demoInView && !tgt.closest('#demo')) return;
      const t = (e.clipboardData && e.clipboardData.getData('text')) || '';
      if (!t.trim()) return;
      e.preventDefault();
      press(own);
      show(t, 'paste');
    });

    // Lucía's projects (the app's example data) answer the sample offers, so the first
    // result you see is a real mix, not "0 of 6". Your own offer starts empty.
    const exampleFor = id => {
      const ps = C.EXAMPLE_PROJECTS.filter(p => p.skills.indexOf(id) >= 0);
      const done = ps.find(p => p.result);
      return done ? { st: 'proven', p: done } : ps.length ? { st: 'partly', p: ps[0] } : { st: 'missing', p: null };
    };
    function result(found, preset) {
      const answers = {};
      const head = el('div');
      head.append(el('h3', null, 'This offer asks for ' + found.length + ' things'),
        el('p', 'small muted', preset ? 'These are Lucía’s answers, from her own projects. Change them to yours.' : 'Be honest: can you prove each one with a project, a job or a course?'));
      const legend = el('p', 'demo-legend small');
      legend.append(el('b', null, 'With a result'), document.createTextNode(' = you can name a number or an outcome, like “used by 4 classmates”.'));
      head.append(legend);
      const list = el('ul', 'demo-list');
      list.setAttribute('role', 'list');
      found.forEach((r, i) => {
        answers[r.id] = preset ? exampleFor(r.id).st : 'missing';
        const li = el('li', 'demo-item');
        li.style.setProperty('--i', i);
        const fs = el('fieldset');
        const lg = el('legend', 'demo-skill', C.label(r.id) + ' ');
        if (r.optional) lg.append(el('span', 'tag', 'Nice to have'));
        const group = el('div', 'answer');
        [['proven', 'Yes, with a result'], ['partly', 'Yes, no result'], ['missing', 'Not yet']].forEach(([v, t]) => {
          const lab = el('label');
          const inp = el('input');
          inp.type = 'radio'; inp.name = 'ans-' + r.id; inp.value = v; inp.checked = v === answers[r.id];
          inp.addEventListener('change', () => { answers[r.id] = v; paint(); });
          const sp = el('span', null, t); sp.dataset.v = v;
          lab.append(inp, sp);
          group.append(lab);
        });
        const quote = C.snippet(current, r.id);
        const qp = el('p', 'demo-quote', quote ? '“' + quote + '”' : C.meaning(r.id));
        fs.append(lg, group, qp);
        li.append(fs);
        list.append(li);
      });
      const summary = el('div', 'demo-summary');
      const nextBox = el('div');
      const cta = el('div', 'demo-cta');
      const go = el('a', 'btn btn-primary');
      go.href = loggedIn ? 'app/check.html?demo=1' : 'signup.html?from=demo';
      go.append(document.createTextNode(loggedIn ? 'Open it in my CareerOS ' : 'Save it: create a free account '), icon('arrow'));
      go.addEventListener('click', () => {
        try { sessionStorage.setItem('careeros.demo', JSON.stringify({ text: current.slice(0, 20000) })); } catch (x) { /* fine */ }
        track('demo_cta');
      });
      cta.append(el('p', null, 'Keep this offer, link your real projects and follow it until the interview.'), go);

      function paint() {
        const rows = found.map(r => {
          const st = answers[r.id];
          const ex = exampleFor(r.id).p;
          const project = st === 'missing' ? null : ex
            ? { id: ex.id, name: ex.name, result: st === 'proven' ? 'yes' : '', skills: [r.id] }
            : { id: 'demo-' + r.id, name: 'your ' + C.label(r.id) + ' project', result: st === 'proven' ? 'yes' : '', skills: [r.id] };
          return { skill: r.id, optional: r.optional, project: project, status: st };
        });
        const c = C.countStatus(rows);
        summary.replaceChildren();
        [['proven', 'Proven'], ['partly', 'Partly proven'], ['missing', 'Missing']].forEach(([k, w]) => {
          const sp = el('span', 'status'); sp.dataset.status = k; sp.append(icon(k), document.createTextNode(c[k] + ' ' + w.toLowerCase()));
          summary.append(sp);
        });
        const nx = C.nextStep(rows);
        const box = el('section', 'next');
        box.setAttribute('aria-label', 'Your next step');
        box.append(el('p', 'next-kicker', 'Your next step'), el('h4', null, nx.title), el('p', null, nx.why));
        nextBox.replaceChildren(box);
      }
      paint();
      out.replaceChildren(head, list, summary, nextBox, cta);
    }

    show(current, null);
  }

  // On a phone, the main action sits at the bottom once the hero is gone,
  // and steps aside where the page already offers it (demo, last call).
  const mcta = $('#m-cta');
  if (mcta && 'IntersectionObserver' in window) {
    const seen = new Map();
    const update = () => {
      const on = !seen.get('hero') && !seen.get('demo') && !seen.get('final') && !seen.get('footer');
      mcta.classList.toggle('is-on', on);
      mcta.setAttribute('aria-hidden', String(!on));
      $$('a', mcta).forEach(a => a.tabIndex = on ? 0 : -1);
    };
    const watch = (sel, key) => { const t = $(sel); if (!t) return; seen.set(key, true); new IntersectionObserver(es => { seen.set(key, es[0].isIntersecting); update(); }).observe(t); };
    watch('.hero', 'hero'); watch('#demo', 'demo'); watch('.final', 'final'); watch('.site-footer', 'footer');
  }

  // Comparison on a phone: CareerOS next to one tool at a time.
  const pick = $('.cmp-pick'), wide = $('.ledger-wide');
  if (pick && wide) $$('button', pick).forEach(bt => bt.addEventListener('click', () => {
    wide.dataset.show = bt.dataset.col;
    $$('button', pick).forEach(x => x.setAttribute('aria-pressed', String(x === bt)));
  }));

  // A border that lights up under the pointer (adapted from Magic UI's Magic Card, MIT).
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.spot');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* 6. UNIVERSITIES: book a demo (a demo form: nothing is sent) */
  const uni = $('#uni-form');
  if (uni) {
    uni.addEventListener('submit', e => {
      e.preventDefault();
      let first = null;
      $$('[required]', uni).forEach(i => {
        const ok = i.type === 'email' ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.value) : i.value.trim().length > 0;
        i.setAttribute('aria-invalid', String(!ok));
        const er = document.getElementById(i.id + '-error'); if (er) er.hidden = ok;
        if (!ok && !first) first = i;
      });
      if (first) { first.focus(); return; }
      const done = $('#uni-done'), fail = $('#uni-fail'), btn = $('button[type=submit]', uni);
      done.hidden = true; fail.hidden = true;
      btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.lastChild.textContent = 'Sending…';
      const cloud = window.CareerCloud;
      const send = cloud && cloud.enabled ? cloud.requestDemo({ name: $('#u-name').value.trim(), email: $('#u-email').value.trim(), university: $('#u-uni').value.trim() }) : Promise.reject(new Error('offline'));
      send.then(() => {
        done.hidden = false; done.focus();
        track('demo_requested');
        uni.reset();
      }).catch(() => {
        fail.hidden = false; fail.focus();
      }).then(() => { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.lastChild.textContent = 'Book a demo'; });
    });
  }
  /* 7. THE WALL OF APPLICATIONS (fictional offers, decoration) --- */
  const wall = $('#wall-grid');
  if (wall) {
    const roles = ['Marketing Analyst', 'Brand Assistant', 'Data Intern', 'Sales Trainee', 'Social Media Intern', 'Junior Consultant', 'Product Intern', 'CRM Assistant', 'Content Intern', 'Market Research Intern', 'Finance Intern', 'E-commerce Assistant'];
    const cos = ['Calma Cosmetics', 'Nomad Coffee', 'Ona Studio', 'Vela Foods', 'Mareta Bikes', 'Lumen Labs', 'Pinea Travel', 'Rocal Sports', 'Tinta Books', 'Bruma Tea'];
    for (let i = 0; i < 63; i++) {
      const c = document.createElement('div');
      c.className = 'wall-card' + (i % 9 === 4 ? ' is-proof' : '');
      const b = document.createElement('b'); b.textContent = roles[(i * 7) % roles.length];
      const sm = document.createElement('span'); sm.textContent = cos[(i * 3) % cos.length] + ' · ' + (120 + (i * 37) % 380) + ' applicants';
      const bar = document.createElement('span'); bar.className = 'mini-bar';
      [['g', 1 + i % 3], ['a', 1 + i % 2], ['', 2 + i % 4]].forEach(([k, n]) => { const x = document.createElement('i'); if (k) x.className = k; x.style.flex = n; bar.append(x); });
      c.append(b, sm, bar);
      wall.append(c);
    }
  }

  /* 8. CARDS THAT STACK: each little screen plays once in view --- */
  const uis = $$('.stack-card');
  if (uis.length) {
    if (reduce || !('IntersectionObserver' in window)) uis.forEach(c => c.classList.add('is-in'));
    else {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .45 });
      uis.forEach(c => io.observe(c));
    }
  }

  /* 9. WORDS THAT FILL IN AS YOU READ ---------------------------- */
  $$('[data-words]').forEach(p => {
    const words = [];
    Array.from(p.childNodes).forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(t); return; }
          const w = document.createElement('span'); w.className = 'w'; w.textContent = t; words.push(w); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) { n.classList.add('w'); words.push(n); }
    });
    if (reduce) { words.forEach(w => w.classList.add('on')); return; }
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = p.getBoundingClientRect(), vh = window.innerHeight;
      const k = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
      const n = Math.round(k * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  });

  /* 10. PEN AND PAPER: strokes draw themselves when they come into view */
  const draws = $$('.draw');
  if (draws.length) {
    if (reduce || !('IntersectionObserver' in window)) draws.forEach(d => d.classList.add('is-in'));
    else {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .35 });
      draws.forEach(d => io.observe(d));
    }
  }

  /* 11. SKILLS GUIDES: filter the index as you type ----------- */
  const skillQ = $('#skill-q'), skillGrid = $('#skill-grid');
  if (skillQ && skillGrid) {
    const cards = $$('.skill-card', skillGrid), none = $('#skill-none');
    const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    skillQ.addEventListener('input', () => {
      const q = norm(skillQ.value.trim());
      let shown = 0;
      cards.forEach(c => { const ok = !q || norm(c.dataset.name).includes(q); c.hidden = !ok; if (ok) shown++; });
      $$('.ix-group', skillGrid).forEach(g => { g.hidden = !$$('.skill-card', g).some(c => !c.hidden); });
      none.hidden = shown > 0;
    });
  }
}());
