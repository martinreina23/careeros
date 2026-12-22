/* =========================================================
   CareerOS · auth.js  (login.html and signup.html)
   - Already logged in? You go straight to the app.
   - After logging in you go back to the page you asked for
     (?next=), but only to a page of our own app: a link like
     ?next=https://evil.example cannot send you anywhere else.
   - Errors appear next to the field when you leave it or press
     the button, never while you are still typing.
   ========================================================= */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cloud = window.CareerCloud;
  const page = document.body.dataset.auth;
  const params = new URLSearchParams(location.search);

  // Only pages of our app: "app/name.html" with an optional ?query.
  const SAFE_NEXT = /^app\/[a-z-]+\.html(\?[\w=&%.-]*)?$/;
  const next = SAFE_NEXT.test(params.get('next') || '') ? params.get('next') : 'app/index.html';

  window.dataLayer = window.dataLayer || [];
  const track = (event, p) => { const d = Object.assign({ event: event }, p || {}); window.dataLayer.push(d); console.info('[CareerOS event]', d); };

  const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

  function show(el, text) { el.textContent = text; el.hidden = !text; }

  function setError(input, errorEl, bad) {
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    errorEl.hidden = !bad;
    return !bad;
  }

  // Checks each field when the user leaves it; returns the first bad field.
  function validate(rules) {
    let first = null;
    rules.forEach(r => { if (!setError(r.input, r.error, !r.ok()) && !first) first = r.input; });
    return first;
  }
  function liveRules(rules) {
    rules.forEach(r => {
      r.input.addEventListener('blur', () => { if (r.input.value) setError(r.input, r.error, !r.ok()); });
      r.input.addEventListener('input', () => { if (r.input.getAttribute('aria-invalid') === 'true' && r.ok()) setError(r.input, r.error, false); });
    });
  }

  // Disables the button while the request is on its way.
  async function busy(form, label, job) {
    const btn = $('button[type="submit"]', form);
    const old = btn.textContent;
    btn.disabled = true;
    btn.textContent = label;
    try { return await job(); } finally { btn.disabled = false; btn.textContent = old; }
  }

  // Show / hide password: the button says what it will do.
  $$('.pass-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.getAttribute('aria-controls'));
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.setAttribute('aria-pressed', String(!showing));
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
      $('use', btn).setAttribute('href', showing ? '#i-eye' : '#i-eyeoff');
    });
  });

  // Keeps ?next= when moving between log in and sign up.
  ['#to-signup', '#to-login'].forEach(sel => {
    const a = $(sel);
    if (a && params.get('next')) a.href += '?next=' + encodeURIComponent(next);
  });

  function go(url) { location.replace(url); }

  if (!cloud || !cloud.enabled) {
    const note = $('#login-note') || $('#signup-note');
    show(note, 'Accounts are not set up in this copy of CareerOS. Open the published site to log in.');
    $$('form button[type="submit"]').forEach(b => { b.disabled = true; });
    return;
  }

  /* ---------- LOG IN PAGE ---------- */
  if (page === 'login') {
    const views = $$('[data-view]');
    function view(name, focus) {
      views.forEach(v => { v.hidden = v.dataset.view !== name; });
      if (focus !== false) { const h = $('[data-view="' + name + '"] h1'); h.tabIndex = -1; h.focus(); }
    }
    $$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); view(a.dataset.go); }));

    const note = $('#login-note');
    if (params.get('loggedout')) show(note, 'You have logged out. See you soon.');
    else if (params.get('expired')) show(note, 'Your session has ended. Log in again to continue.');
    else if (params.get('deleted')) show(note, 'Your account and all its data are deleted.');
    else if (params.get('next')) show(note, 'Log in to open your CareerOS.');
    if (location.hash === '#forgot') view('forgot', false);

    cloud.ready.then(result => {
      if (result && result.type === 'recovery') { view('reset'); return; }
      if (result && result.error) { show($('#login-error'), result.error); return; }
      if (cloud.isLoggedIn()) go(next);
    });

    // Log in
    const lf = $('#login-form');
    const lr = [
      { input: $('#li-email'), error: $('#li-email-error'), ok: () => isEmail($('#li-email').value) },
      { input: $('#li-pass'), error: $('#li-pass-error'), ok: () => $('#li-pass').value.length > 0 }
    ];
    liveRules(lr);
    lf.addEventListener('submit', async e => {
      e.preventDefault();
      show($('#login-error'), '');
      const bad = validate(lr);
      if (bad) { bad.focus(); return; }
      try {
        await busy(lf, 'Logging in…', () => cloud.signIn($('#li-email').value.trim(), $('#li-pass').value));
        track('login', { method: 'email' });
        go(next);
      } catch (err) {
        show($('#login-error'), err.message);
        $('#li-pass').select();
      }
    });

    // Forgot password: the same answer whether the email exists or not,
    // so nobody can use this form to find out who has an account.
    const ff = $('#forgot-form');
    const fr = [{ input: $('#fg-email'), error: $('#fg-email-error'), ok: () => isEmail($('#fg-email').value) }];
    liveRules(fr);
    ff.addEventListener('submit', async e => {
      e.preventDefault();
      const msg = $('#forgot-msg');
      const bad = validate(fr);
      if (bad) { bad.focus(); return; }
      try {
        await busy(ff, 'Sending…', () => cloud.recover($('#fg-email').value.trim()));
        msg.className = 'form-alert is-ok';
        show(msg, 'If there is an account with this email, the link is on its way. Check your inbox.');
      } catch (err) {
        msg.className = 'form-alert is-error';
        show(msg, err.message);
      }
    });

    // New password, after the link in the email
    const rf = $('#reset-form');
    const rr = [{ input: $('#rs-pass'), error: $('#rs-pass-error'), ok: () => $('#rs-pass').value.length >= 8 }];
    liveRules(rr);
    rf.addEventListener('submit', async e => {
      e.preventDefault();
      const bad = validate(rr);
      if (bad) { bad.focus(); return; }
      try {
        await busy(rf, 'Saving…', () => cloud.updatePassword($('#rs-pass').value));
        go('app/index.html');
      } catch (err) { show($('#reset-error'), err.message); }
    });
  }

  /* ---------- SIGN UP PAGE ---------- */
  if (page === 'signup') {
    const fromDemo = params.get('from') === 'demo';
    if (fromDemo) show($('#signup-note'), (sessionStorage.getItem('careeros.demo') || '').indexOf('"map"') > 0 ? 'Your plan is ready. Create your account and it will be waiting for you.' : 'Your demo offer comes with you: it will be your first check.');

    cloud.ready.then(() => { if (cloud.isLoggedIn()) go(next); });

    const pass = $('#su-pass');
    const rule = $('#su-pass-rule');
    pass.addEventListener('input', () => rule.classList.toggle('is-ok', pass.value.length >= 8));

    const sf = $('#signup-form');
    const sr = [
      { input: $('#su-email'), error: $('#su-email-error'), ok: () => isEmail($('#su-email').value) },
      { input: pass, error: $('#su-pass-error'), ok: () => pass.value.length >= 8 }
    ];
    liveRules(sr);
    sf.addEventListener('submit', async e => {
      e.preventDefault();
      show($('#signup-error'), '');
      const bad = validate(sr);
      if (bad) { bad.focus(); return; }
      try {
        const r = await busy(sf, 'Creating your account…', () => cloud.signUp($('#su-email').value.trim(), pass.value, $('#su-name').value.trim()));
        if (r.needsConfirm) {
          const n = $('#signup-note');
          n.className = 'form-alert is-ok';
          show(n, 'Almost there: open the link we sent to your email to confirm your account.');
          sf.hidden = true;
          return;
        }
        track('sign_up', { method: 'email', from: fromDemo ? 'demo' : 'direct' });
        go(fromDemo ? 'app/check.html?demo=1' : (params.get('next') ? next : 'app/index.html?welcome=1'));
      } catch (err) {
        show($('#signup-error'), err.message);
      }
    });
  }
}());
