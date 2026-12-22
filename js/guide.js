/* =========================================================
   CareerOS · guide.js
   The guided check: one question per screen, answers you tap.
   On the left, a camera moves over the real offer and stops at the
   words each question is about. The answers become projects, so the
   student never faces an empty form.

   Parts we did not write ourselves:
   - The question and its answers: the "questionnaire" of shadcn/ui, from
     Basecoat (MIT). Real radio buttons in a fieldset, with letter keys.
   - The numbers that roll: NumberFlow (MIT), js/vendor/number-flow.js.
   The order (one short question per screen, value before the account)
   is the one Duolingo uses.

   Used in two places: the home page (no account) and the app.
   ========================================================= */
(function () {
  'use strict';

  var LANG = ['english', 'spanish'];
  var KINDS = {
    study: { label: 'A class project', name: 'Class project' },
    job: { label: 'A job or an internship', name: 'Job or internship' },
    own: { label: 'On my own, or volunteering', name: 'Own project' }
  };
  function langKinds(name) {
    return {
      cert: { label: 'I have a certificate', name: name + ' certificate' },
      study: { label: 'I studied or took classes in it', name: 'Classes in ' + name },
      job: { label: 'I used it in a job', name: 'Job in ' + name }
    };
  }
  var RESULTS = [
    { id: 'used', label: 'Other people used it', ask: 'Who, or how many?', ph: '4 classmates, every week', pre: 'Used by ' },
    { id: 'good', label: 'It went well', ask: 'How do you know?', ph: 'Best plan of 6 groups', pre: '' },
    { id: 'number', label: 'I can put a number on it', ask: 'Which number?', ph: '40 customers per shift', pre: '' },
    { id: 'none', label: 'I am not sure yet' }
  ];

  /* Two small helpers, so this file works alone on the home page too */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    Array.prototype.slice.call(arguments, 2).flat(Infinity).forEach(function (k) {
      if (k === null || k === undefined || k === false) return;
      el.append(k.nodeType ? k : document.createTextNode(String(k)));
    });
    return el;
  }
  function svg(id) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), u = document.createElementNS(ns, 'use');
    s.setAttribute('class', 'icon'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + id); s.append(u);
    return s;
  }
  // A number that rolls when it changes (NumberFlow). Plain text if the library is not there.
  function num(n) {
    var flow = window.customElements && customElements.get('number-flow');
    var el = h(flow ? 'number-flow' : 'span', { class: 'g-num' });
    el.set = function (v) { if (flow && el.update) el.update(v); else el.textContent = String(v); };
    el.set(n);
    return el;
  }

  function start(o) {
    var C = o.C;
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var made = [];          // projects created here; saved only at the end
    var answers = {};       // skill -> { projectId } or { none: true }
    var before = document.activeElement;

    var text = '', reqs = [], ask = [], marks = {}, paper = null, pen = null;

    /* ---------- the offer, under a camera ---------- */
    var cam = h('div', { class: 'g-cam' });
    var stage = h('div', { class: 'g-stage', 'aria-hidden': 'true' }, h('div', { class: 'g-glow' }), cam);
    var segs = h('div', { class: 'g-segs', 'aria-hidden': 'true' });
    var where = h('p', { class: 'g-where', role: 'status' });
    var panel = h('div', { class: 'g-panel' });
    var root = h('section', { class: 'co-guide', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Guided check' }, stage,
      h('div', { class: 'gc-side' },
        h('header', { class: 'g-top' }, segs, where, h('button', { class: 'btn btn-ghost btn-icon', type: 'button', 'aria-label': 'Close the guided check', onclick: leave }, svg('x'))),
        panel));

    function load(t, list) {
      text = t; answers = {}; made = []; marks = {};
      paper = h('div', { class: 'g-paper job-post' }, ...C.offerPost(t, list, 2));
      pen = h('p', { class: 'g-pen hand', 'aria-hidden': 'true' });
      paper.append(pen); cam.replaceChildren(paper);
      paper.querySelectorAll('mark[data-skill]').forEach(function (m) { marks[m.dataset.skill] = m; });
      // Ask in the order of the offer: the camera only goes down the page. "Nice to have" goes last.
      var order = Object.keys(marks);
      reqs = list.slice().sort(function (a, b) {
        if (Boolean(a.optional) !== Boolean(b.optional)) return a.optional ? 1 : -1;
        return (order.indexOf(a.skill) + 1 || 99) - (order.indexOf(b.skill) + 1 || 99);
      });
      ask = reqs.filter(function (r) { return !r.projectId; });
      reqs.forEach(function (r) { if (r.projectId) answers[r.skill] = { projectId: r.projectId }; });
      colour();
    }

    function projects() { return made.concat(o.projects); }
    function find(id) { return projects().find(function (p) { return p.id === id; }) || null; }
    function rows() {
      return reqs.map(function (r) {
        var a = answers[r.skill], p = a && a.projectId ? find(a.projectId) : null;
        return { skill: r.skill, optional: Boolean(r.optional), project: p, status: C.statusOf(p) };
      });
    }

    var focusOn = null;
    function camera(skill) {
      focusOn = skill;
      var m = skill && marks[skill];
      var W = stage.clientWidth, H = stage.clientHeight, pw = paper.offsetWidth, ph = paper.offsetHeight;
      if (!W || !H) return;
      var s, x, y;
      if (m) {
        s = Math.min(1.5, (W - (W < 600 ? 28 : 72)) / pw);
        var top = 0, n = m;
        while (n && n !== paper) { top += n.offsetTop; n = n.offsetParent; }
        x = (W - pw * s) / 2; y = H * .46 - (top + m.offsetHeight / 2) * s;
      } else {
        s = Math.min(1.3, (W - 90) / pw, (H - (W < 600 ? 44 : 120)) / ph);
        s = Math.max(s, .42);
        x = (W - pw * s) / 2; y = Math.max(16, (H - ph * s) / 2 - (W < 600 ? 8 : 0));
      }
      cam.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
      root.classList.toggle('is-close', Boolean(m));
      Object.keys(marks).forEach(function (k) { marks[k].classList.toggle('is-now', k === skill); });
    }
    function colour() {
      rows().forEach(function (r) {
        var m = marks[r.skill];
        if (m) { if (answers[r.skill]) m.dataset.done = r.status; else delete m.dataset.done; }
      });
    }

    function bar(i, total, text) {
      segs.replaceChildren();
      for (var k = 0; k < total; k++) segs.append(h('i', { class: k < i ? 'on' : k === i ? 'now' : '' }));
      where.textContent = text;
    }
    function show(node, back) {
      panel.inert = false;
      panel.replaceChildren(node);
      if (back) node.append(h('button', { class: 'g-back', type: 'button', onclick: back }, svg('back'), 'Back'));
      var t = panel.querySelector('h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
      panel.scrollTop = 0;
    }
    /* The shadcn/ui questionnaire: a form, a fieldset, real radio buttons.
       A tap or a letter answers and moves on. The arrow keys only move the
       choice, as in any radio group; Enter confirms it. */
    function quiz(head, list, extra) {
      var arrows = false, form = h('form', { class: 'ui-questionnaire g-card', novalidate: true });
      var fs = h('fieldset', null, h('legend', null, head));
      var items = list.filter(Boolean).map(function (x, i) {
        var key = 'ABCDEFGH'[i];
        var input = h('input', { class: 'ui-input', type: 'radio', name: 'g-answer', value: String(i), 'aria-keyshortcuts': key, checked: Boolean(x.on) });
        input.addEventListener('change', function () { if (!arrows) x.go(); });
        fs.append(h('label', { class: 'g-opt' }, input, h('span', null, h('b', { text: x.text }), x.sub ? h('small', { text: x.sub }) : null), h('kbd', { 'aria-hidden': 'true', text: key })));
        // Tapping the answer you already had must also move on ("change" does not fire then).
        input.addEventListener('click', function () { if (x.on && !arrows) x.go(); });
        return { input: input, go: x.go };
      });
      form.addEventListener('keydown', function (e) {
        arrows = /^Arrow/.test(e.key);
        if (e.key === 'Enter' && e.target.type === 'radio') { e.preventDefault(); var c = items.find(function (x) { return x.input.checked; }); if (c) c.go(); }
      });
      form.addEventListener('pointerdown', function () { arrows = false; });
      form.append(fs); (extra || []).forEach(function (x) { if (x) form.append(x); });
      form.choose = function (k) { var x = items['ABCDEFGH'.indexOf(k.toUpperCase())]; if (!x) return false; arrows = false; if (x.input.checked) x.go(); else x.input.click(); return true; };
      return form;
    }
    // A short beat, so you see your answer land on the offer before the camera moves.
    function then(fn) { setTimeout(fn, calm ? 0 : 520); }

    /* ---------- 0. which offer? (home page only) ---------- */
    function choose() {
      root.classList.remove('is-done');
      bar(-1, 1, 'No account needed');
      if (!text) load(C.SAMPLES[0].text, found(C.SAMPLES[0].text));
      camera(null);
      show(quiz(h('h2', { text: 'Which offer do you want to check?' }),
        [{ text: 'One of mine', sub: 'Copy it from LinkedIn, InfoJobs or any site', go: paste }].concat(C.SAMPLES.map(function (x) {
          return { text: 'Example: ' + C.lowerFirst(x.name), go: function () { load(x.text, found(x.text)); then(reading); } };
        }))));
    }
    function found(t) { return C.detectSkills(t).map(function (r) { return { skill: r.id, optional: r.optional, projectId: null }; }); }
    function paste() {
      var ta = h('textarea', { class: 'textarea', id: 'g-text', rows: '9', spellcheck: 'false', placeholder: 'The title, the company and what they look for…' });
      var err = h('p', { class: 'error', role: 'alert', hidden: true });
      function read() {
        var t = ta.value.trim().slice(0, 20000), list = found(t);
        if (!list.length) {
          err.hidden = false; ta.setAttribute('aria-invalid', 'true');
          err.textContent = /^https?:\/\/\S+$/i.test(t) ? 'That is a link. Open the offer, copy its text and paste the text here.' : 'We found no requirements. Paste the part that says what they look for.';
          ta.focus(); return;
        }
        load(t, list); reading();
      }
      ta.addEventListener('paste', function () { setTimeout(function () { if (ta.value.trim().length > 120) read(); }, 0); });
      show(h('form', { class: 'g-card', novalidate: true, onsubmit: function (e) { e.preventDefault(); read(); } },
        h('h2', { text: 'Paste the offer' }),
        h('div', { class: 'field' }, h('label', { class: 'label', for: 'g-text', text: 'The whole text of the offer' }), ta, err, h('p', { class: 'hint', text: 'It is read in your browser. Nothing is sent.' })),
        h('button', { class: 'btn btn-primary btn-l', type: 'submit' }, 'Read it', svg('arrow'))), choose);
      ta.focus();
    }

    /* ---------- 1. reading ---------- */
    function reading() {
      bar(-1, ask.length, 'Reading the offer');
      camera(null); colour();
      var n = num(calm ? reqs.length : 0), linked = reqs.length - ask.length;
      show(h('div', { class: 'g-card' },
        h('h2', null, 'They ask for ', n, reqs.length === 1 ? ' thing.' : ' things.'),
        h('p', { class: 'g-lead', text: (linked ? linked + ' already ' + (linked === 1 ? 'has' : 'have') + ' a project of yours. ' : '') + 'Let’s see what you already have for ' + (linked ? 'the rest' : 'each one') + '. You only have to tap.' }),
        h('button', { class: 'btn btn-primary btn-l', type: 'button', id: 'g-start', onclick: function () { question(0); } }, ask.length + (ask.length === 1 ? ' quick question' : ' quick questions'), svg('arrow'))), o.pick ? choose : null);
      if (!calm) setTimeout(function () { n.set(reqs.length); }, 350);
    }

    /* ---------- 2. where have you used it? ---------- */
    function question(i) {
      if (i >= ask.length) { result(); return; }
      var r = ask[i], label = C.label(r.skill), lang = LANG.indexOf(r.skill) >= 0;
      var a = answers[r.skill];
      bar(i, ask.length, (i + 1) + ' of ' + ask.length);
      colour(); camera(r.skill);
      var kinds = lang ? langKinds(label) : KINDS;
      var again = lang ? [] : made.filter(function (p) { return p.kind !== 'cert'; }).slice(-2).concat(o.projects.slice(0, 2));
      var list = again.map(function (p) {
        return { text: p.name, sub: 'The same one' + (p.result ? '' : ', no result yet'), on: a && a.projectId === p.id, go: function () {
          if (p.skills.indexOf(r.skill) < 0) p.skills.push(r.skill);
          if (made.indexOf(p) < 0) touched[p.id] = p;
          answers[r.skill] = { projectId: p.id }; go(i + 1);
        } };
      });
      Object.keys(kinds).forEach(function (k) { list.push({ text: kinds[k].label, go: function () { outcome(i, k, kinds[k].name); } }); });
      list.push({ text: 'Not yet', sub: 'That is fine: you get a small task for it', on: a && a.none, go: function () { answers[r.skill] = { none: true }; go(i + 1); } });
      var quote = C.snippet(text, r.skill);
      show(quiz([
        h('p', { class: 'g-quote' }, quote ? '“' + quote + '”' : C.meaning(r.skill), r.optional ? h('span', { class: 'tag', text: 'Nice to have' }) : null),
        h('h2', { text: lang ? 'How can you show your ' + label + '?' : 'Where have you used ' + (/^[A-Z]{2,}|Excel|Google|Python|Canva/.test(label) ? label : C.lowerFirst(label)) + '?' })], list),
      i ? function () { drop(ask[i - 1].skill); question(i - 1); } : reading);
    }
    var touched = {};
    function go(next) { colour(); panel.inert = true; then(function () { question(next); }); }
    function drop(skill) {
      var a = answers[skill];
      if (a && a.projectId) {
        var p = find(a.projectId);
        if (p) p.skills = p.skills.filter(function (s) { return s !== skill; });
        made = made.filter(function (x) { return x.skills.length; });
      }
      delete answers[skill];
      colour();
    }

    /* ---------- 3. what came out of it? ---------- */
    function outcome(i, kind, base) {
      var r = ask[i], label = C.label(r.skill), cert = kind === 'cert';
      var name = h('input', { class: 'input', id: 'g-name', maxlength: '120', autocomplete: 'off', placeholder: cert ? base : base + ' (' + label + ')' });
      var value = h('input', { class: 'input', id: 'g-value', maxlength: '300', autocomplete: 'off' });
      var chosen = cert ? { ask: 'Which one?', ph: 'B2 First, 2025', pre: '' } : null;
      var vLabel = h('label', { class: 'label', for: 'g-value' });
      var err = h('p', { class: 'error', id: 'g-err', role: 'alert', hidden: true });
      var next = h('button', { class: 'btn btn-primary btn-l', type: 'submit' }, 'Next', svg('arrow'));
      var more = h('div', { class: 'g-more', hidden: true },
        h('div', { class: 'field' }, vLabel, value, err),
        cert ? null : h('div', { class: 'field' }, h('label', { class: 'label', for: 'g-name' }, 'Give it a name ', h('span', { class: 'opt', text: '(optional)' })), name), next);
      function open(x) { chosen = x; vLabel.textContent = x.ask; value.placeholder = x.ph; more.hidden = false; if (matchMedia('(pointer: fine)').matches || cert) value.focus(); else more.scrollIntoView({ block: 'end', behavior: calm ? 'auto' : 'smooth' }); }
      function save(res) {
        var p = { id: o.newId(), kind: kind, name: name.value.trim() || (cert ? base : base + ' (' + label + ')'), what: '', result: res, link: '', skills: [r.skill] };
        made.push(p); answers[r.skill] = { projectId: p.id }; go(i + 1);
      }
      var submit = function (e) {
        e.preventDefault();
        if (!chosen) return;
        var v = value.value.trim();
        if (!v) { err.hidden = false; err.textContent = 'Write a few words, like “' + chosen.ph + '”.'; value.setAttribute('aria-invalid', 'true'); value.focus(); return; }
        save(chosen.pre ? chosen.pre + v.replace(/^used by /i, '') : v);
      };
      var head = [h('p', { class: 'g-quote' }, base + ' · ' + label), h('h2', { text: cert ? 'Which certificate is it?' : 'What came out of it?' }),
        cert ? null : h('p', { class: 'g-lead', text: 'A result is what turns “I did it” into proof.' })];
      var form = cert ? h('form', { class: 'g-card', novalidate: true }, head, more)
        : quiz(head, RESULTS.map(function (x) { return { text: x.label, sub: x.id === 'none' ? 'You can add it later' : '', go: function () { if (x.id === 'none') save(''); else open(x); } }; }), [more]);
      form.addEventListener('submit', submit);
      show(form, function () { question(i); });
      if (cert) open(chosen);
    }

    /* ---------- 4. what you have, and the first step ---------- */
    function result() {
      colour(); camera(null); bar(ask.length, ask.length, 'Your result');
      var rs = rows(), c = C.countStatus(rs), next = C.nextStep(rs);
      var got = rs.filter(function (r) { return r.status === 'proven'; }), half = rs.filter(function (r) { return r.status === 'partly'; }), not = rs.filter(function (r) { return r.status === 'missing'; });
      var ready = next.type === 'ready';
      root.classList.add('is-done');
      pen.textContent = ready ? 'ready to apply!' : got.length ? 'good start!' : 'one step first';
      var total = got.length ? c.proven : c.partly, big = num(calm ? total : 0);
      if (!calm) setTimeout(function () { big.set(total); }, 500);
      var title = got.length ? ['You can prove ', big, ' of ' + c.total + '.']
        : half.length ? ['You have something for ', big, ' of ' + c.total + '.'] : ['Now you know where to start.'];
      function group(head, items, sub) {
        return items.length ? h('div', { class: 'g-group' }, h('h3', { text: head }), h('ul', { role: 'list' }, items.map(function (r) {
          return h('li', null, h('span', { class: 'status', 'data-status': r.status }, svg(r.status), C.label(r.skill)), h('span', { text: sub(r) }));
        }))) : null;
      }
      var save = h('button', { class: 'btn btn-primary btn-l', type: 'button', id: 'g-save', onclick: function () {
        save.disabled = true; save.setAttribute('aria-busy', 'true');
        var map = {}; reqs.forEach(function (r) { var a = answers[r.skill]; map[r.skill] = a && a.projectId ? a.projectId : null; });
        var list = made.map(function (p) { return { id: p.id, name: p.name, what: p.what, result: p.result, link: p.link, skills: p.skills.slice() }; })
          .concat(Object.keys(touched).map(function (k) { return touched[k]; }).filter(function (p) { return p.skills.length; }));
        Promise.resolve(o.onSave(list, map, text)).then(close, function () { save.disabled = false; save.removeAttribute('aria-busy'); });
      } }, o.saveLabel || (ready ? 'Save it and apply' : 'Save my plan'), svg('arrow'));
      show(h('div', { class: 'g-card g-result' },
        h('h2', null, ...title),
        h('div', { class: 'g-first' }, h('p', { class: 'g-k', text: ready ? 'What to do now' : 'Do this first' }), h('p', { class: 'g-step', text: next.title }), next.time ? h('p', { class: 'g-time' }, svg('clock'), next.time) : null),
        save, o.saveNote ? h('p', { class: 'g-note small', text: o.saveNote }) : null,
        group('You already have', got, function (r) { return r.project.name; }),
        group('Almost: add a result', half, function (r) { return r.project.name; }),
        group('To fix before you apply', not, function (r) { return r.optional ? 'Nice to have' : (C.QUICK[r.skill] || 'One or two evenings'); })),
      function () { root.classList.remove('is-done'); if (ask.length) { drop(ask[ask.length - 1].skill); question(ask.length - 1); } else reading(); });
    }

    /* ---------- open and close ---------- */
    function leave() {
      if (!Object.keys(answers).some(function (k) { return ask.some(function (r) { return r.skill === k; }); })) { close(); return; }
      if (!o.confirm) { close(); return; }
      o.confirm('Leave the guided check? Your answers are not saved yet.', 'Leave').then(function (yes) { if (yes) close(); });
    }
    function keys(e) {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') { e.preventDefault(); leave(); return; }
      if (/^[a-h]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !panel.inert && !(/textarea/i.test(e.target.tagName) || (e.target.tagName === 'INPUT' && e.target.type !== 'radio'))) { var f = panel.querySelector('.ui-questionnaire'); if (f && f.choose(e.key)) e.preventDefault(); }
    }
    function resize() { if (paper) camera(focusOn); }
    function close() {
      document.removeEventListener('keydown', keys); window.removeEventListener('resize', resize);
      root.remove(); document.documentElement.classList.remove('has-guide');
      behind.forEach(function (e) { e.inert = false; });
      if (o.onClose) o.onClose();
      if (before && before.isConnected) before.focus({ preventScroll: true });
    }
    // Everything behind the guide waits: no clicks, no Tab, no screen reader.
    var behind = Array.prototype.filter.call(document.body.children, function (e) { return !/^(SCRIPT|DIALOG|LINK|STYLE)$/.test(e.tagName) && e.id !== 'toast' && !e.inert; });
    behind.forEach(function (e) { e.inert = true; });
    document.documentElement.classList.add('has-guide');
    document.body.append(root);
    document.addEventListener('keydown', keys); window.addEventListener('resize', resize);
    if (o.pick) choose(); else { load(o.text, o.reqs); reading(); }
    requestAnimationFrame(function () { root.classList.add('is-in'); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }

  window.CareerGuide = { start: start };
}());
