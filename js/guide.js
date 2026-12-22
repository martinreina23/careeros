/* =========================================================
   CareerOS · guide.js
   The guided check: one question per screen, answers you tap.
   On the left, a camera moves over the real offer and stops at the
   words each question is about. The answers become projects, so the
   student never faces an empty form.

   What we learned from other products (22 December 2026):
   - Duolingo asks one short question per screen before any form.
   - Linear and Attio show the real product as the picture.
   - Colour is kept for meaning; motion explains what changed.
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

  function start(o) {
    var h = o.h, svg = o.svg, C = o.C;
    var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var made = [];          // projects created here; saved only at the end
    var answers = {};       // skill -> { projectId } or { none: true }
    var before = document.activeElement;

    /* ---------- the offer, under a camera ---------- */
    var paper = h('div', { class: 'g-paper job-post' }, ...C.offerPost(o.text, o.reqs, 2));
    var pen = h('p', { class: 'g-pen hand', 'aria-hidden': 'true' });
    paper.append(pen);
    var cam = h('div', { class: 'g-cam' }, paper);
    var stage = h('div', { class: 'g-stage', 'aria-hidden': 'true' }, h('div', { class: 'g-glow' }), cam);
    var segs = h('div', { class: 'g-segs', 'aria-hidden': 'true' });
    var where = h('p', { class: 'g-where', role: 'status' });
    var panel = h('div', { class: 'g-panel' });
    var root = h('section', { class: 'guide', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Guided check' }, stage,
      h('div', { class: 'g-side' },
        h('header', { class: 'g-top' }, segs, where, h('button', { class: 'btn btn-ghost btn-icon', type: 'button', 'aria-label': 'Close the guided check', onclick: leave }, svg('x'))),
        panel));

    var marks = {};
    paper.querySelectorAll('mark[data-skill]').forEach(function (m) { marks[m.dataset.skill] = m; });
    // Ask in the order of the offer: the camera only goes down the page. "Nice to have" goes last.
    var order = Object.keys(marks);
    var reqs = o.reqs.slice().sort(function (a, b) {
      if (Boolean(a.optional) !== Boolean(b.optional)) return a.optional ? 1 : -1;
      return (order.indexOf(a.skill) + 1 || 99) - (order.indexOf(b.skill) + 1 || 99);
    });
    var ask = reqs.filter(function (r) { return !r.projectId; });
    reqs.forEach(function (r) { if (r.projectId) answers[r.skill] = { projectId: r.projectId }; });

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
    function option(text, sub, onclick, on) {
      return h('button', { class: 'g-opt', type: 'button', 'aria-pressed': String(Boolean(on)), onclick: onclick },
        h('span', { class: 'g-dot', 'aria-hidden': 'true' }, svg('check')), h('span', null, h('b', { text: text }), sub ? h('small', { text: sub }) : null));
    }
    // A short beat, so you see your answer land on the offer before the camera moves.
    function then(fn) { setTimeout(fn, calm ? 0 : 520); }

    /* ---------- 1. reading ---------- */
    function reading() {
      bar(-1, ask.length, 'Reading the offer');
      camera(null);
      var n = h('span', { class: 'g-num', text: calm ? String(reqs.length) : '0' });
      var linked = reqs.length - ask.length;
      show(h('div', { class: 'g-card' },
        h('h2', null, 'They ask for ', n, reqs.length === 1 ? ' thing.' : ' things.'),
        h('p', { class: 'g-lead', text: (linked ? linked + ' already ' + (linked === 1 ? 'has' : 'have') + ' a project of yours. ' : '') + 'Let’s see what you already have for ' + (linked ? 'the rest' : 'each one') + '. You only have to tap.' }),
        h('button', { class: 'btn btn-primary btn-l', type: 'button', id: 'g-start', onclick: function () { question(0); } }, ask.length + (ask.length === 1 ? ' quick question' : ' quick questions'), svg('arrow'))));
      if (!calm) {
        var i = 0, t = setInterval(function () { i += 1; n.textContent = String(i); if (i >= reqs.length) clearInterval(t); }, 1100 / reqs.length);
        if (!reqs.length) clearInterval(t);
      }
    }

    /* ---------- 2. where have you used it? ---------- */
    function question(i) {
      if (i >= ask.length) { result(); return; }
      var r = ask[i], label = C.label(r.skill), lang = LANG.indexOf(r.skill) >= 0;
      var a = answers[r.skill];
      bar(i, ask.length, (i + 1) + ' of ' + ask.length);
      colour(); camera(r.skill);
      var kinds = lang ? langKinds(label) : KINDS;
      var list = h('div', { class: 'g-opts', role: 'group', 'aria-label': 'Answers' });
      var again = made.filter(function (p) { return p.kind !== 'cert'; }).slice(-2);
      (lang ? [] : again.concat(o.projects.slice(0, 2))).forEach(function (p) {
        list.append(option(p.name, 'The same one' + (p.result ? '' : ', no result yet'), function (e) {
          pick(e); if (p.skills.indexOf(r.skill) < 0) p.skills.push(r.skill);
          if (made.indexOf(p) < 0) touched[p.id] = p;
          answers[r.skill] = { projectId: p.id }; go(i, i + 1);
        }, a && a.projectId === p.id));
      });
      Object.keys(kinds).forEach(function (k) {
        list.append(option(kinds[k].label, '', function (e) { pick(e); outcome(i, k, kinds[k].name); }));
      });
      list.append(option('Not yet', 'That is fine: you get a small task for it', function (e) { pick(e); answers[r.skill] = { none: true }; go(i, i + 1); }, a && a.none));
      var quote = C.snippet(o.text, r.skill);
      show(h('div', { class: 'g-card' },
        h('p', { class: 'g-quote' }, quote ? '“' + quote + '”' : C.meaning(r.skill), r.optional ? h('span', { class: 'tag', text: 'Nice to have' }) : null),
        h('h2', { text: lang ? 'How can you show your ' + label + '?' : 'Where have you used ' + (/^[A-Z]{2,}|Excel|Google|Python|Canva/.test(label) ? label : C.lowerFirst(label)) + '?' }),
        list), i ? function () { drop(ask[i - 1].skill); question(i - 1); } : function () { reading(); });
    }
    var touched = {};
    function pick(e) { panel.querySelectorAll('.g-opt').forEach(function (b) { b.setAttribute('aria-pressed', String(b === e.currentTarget)); }); }
    function go(i, next) { colour(); panel.inert = true; then(function () { question(next); }); }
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
        made.push(p); answers[r.skill] = { projectId: p.id }; go(i, i + 1);
      }
      var list = cert ? null : h('div', { class: 'g-opts', role: 'group', 'aria-label': 'Answers' }, RESULTS.map(function (x) {
        return option(x.label, x.id === 'none' ? 'You can add it later' : '', function (e) { pick(e); if (x.id === 'none') save(''); else open(x); });
      }));
      show(h('form', { class: 'g-card', novalidate: true, onsubmit: function (e) {
        e.preventDefault();
        var v = value.value.trim();
        if (!v) { err.hidden = false; err.textContent = 'Write a few words, like “' + chosen.ph + '”.'; value.setAttribute('aria-invalid', 'true'); value.focus(); return; }
        save(chosen.pre ? chosen.pre + v.replace(/^used by /i, '') : v);
      } },
        h('p', { class: 'g-quote' }, base + ' · ' + label),
        h('h2', { text: cert ? 'Which certificate is it?' : 'What came out of it?' }),
        cert ? null : h('p', { class: 'g-lead', text: 'A result is what turns “I did it” into proof.' }),
        list, more), function () { question(i); });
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
      var title = got.length ? ['You can prove ', h('span', { class: 'g-num', text: String(c.proven) }), ' of ' + c.total + '.']
        : half.length ? ['You have something for ', h('span', { class: 'g-num', text: String(c.partly) }), ' of ' + c.total + '.'] : ['Now you know where to start.'];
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
        Promise.resolve(o.onSave(list, map)).then(close, function () { save.disabled = false; save.removeAttribute('aria-busy'); });
      } }, ready ? 'Save it and apply' : 'Save my plan', svg('arrow'));
      show(h('div', { class: 'g-card g-result' },
        h('h2', null, ...title),
        h('div', { class: 'g-first' }, h('p', { class: 'g-k', text: ready ? 'What to do now' : 'Do this first' }), h('p', { class: 'g-step', text: next.title }), next.time ? h('p', { class: 'g-time' }, svg('clock'), next.time) : null),
        save,
        group('You already have', got, function (r) { return r.project.name; }),
        group('Almost: add a result', half, function (r) { return r.project.name; }),
        group('To fix before you apply', not, function (r) { return r.optional ? 'Nice to have' : (C.QUICK[r.skill] || 'One or two evenings'); })),
      function () { root.classList.remove('is-done'); pen.textContent = ''; if (ask.length) { drop(ask[ask.length - 1].skill); question(ask.length - 1); } else reading(); });
    }

    /* ---------- open and close ---------- */
    function leave() {
      if (!Object.keys(answers).some(function (k) { return ask.some(function (r) { return r.skill === k; }); })) { close(); return; }
      o.confirm('Leave the guided check? Your answers are not saved yet.', 'Leave').then(function (yes) { if (yes) close(); });
    }
    function keys(e) {
      if (document.querySelector('dialog[open]')) return;
      if (e.key === 'Escape') { e.preventDefault(); leave(); return; }
      if (/^[1-9]$/.test(e.key) && !/input|textarea/i.test(e.target.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) { var b = panel.querySelectorAll('.g-opt')[Number(e.key) - 1]; if (b) { e.preventDefault(); b.click(); } }
    }
    function resize() { camera(focusOn); }
    function close() {
      document.removeEventListener('keydown', keys); window.removeEventListener('resize', resize);
      root.remove(); document.documentElement.classList.remove('has-guide');
      var sh = document.querySelector('.shell'); if (sh) sh.inert = false;
      if (o.onClose) o.onClose();
      if (before && before.isConnected) before.focus({ preventScroll: true });
    }
    var sh = document.querySelector('.shell'); if (sh) sh.inert = true;
    document.documentElement.classList.add('has-guide');
    document.body.append(root);
    document.addEventListener('keydown', keys); window.addEventListener('resize', resize);
    colour(); reading();
    requestAnimationFrame(function () { root.classList.add('is-in'); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  }

  window.CareerGuide = { start: start };
}());
