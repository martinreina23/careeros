// End-to-end test of accounts against the mock Supabase.
// Test values only (local test server): no real account or password.
const { chromium } = require('playwright');
const S = 'http://127.0.0.1:8767/';
const M = 'http://127.0.0.1:8790';
const PASS = 'test-pass-123';
const results = [];
const ok = (name, cond, extra) => { results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' · ' + extra : '')); };
const state = async () => (await fetch(M + '/__test/state')).json();

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });

  // 1. Logged out: value first
  await p.goto(S + 'check.html');
  ok('nav says Log in when logged out', (await p.textContent('#nav-account')).trim() === 'Log in');
  await p.click('#use-sample');
  await p.click('text=Find the requirements');
  await p.click('#load-examples-check');
  await p.waitForTimeout(150);
  await p.click('#to-result');
  ok('result before any account', (await p.textContent('#summary')).includes('3 of 6 proven'));
  await p.click('#save-check');
  ok('save asks for an account', await p.isVisible('#save-prompt'));
  ok('local projects exist before signup', (await p.evaluate(() => JSON.parse(localStorage.getItem('careeros.projects') || '[]').length)) === 4);

  // 2. Sign up from the prompt: back to the same check, saved in the account
  await Promise.all([p.waitForNavigation(), p.click('#save-prompt a.btn-primary')]);
  ok('signup view opens', await p.isVisible('#acc-signup'));
  await p.click('#signup-form button[type="submit"]');
  ok('signup validates empty fields', await p.isVisible('#su-email-error') && await p.isVisible('#su-pass-error'));
  await p.fill('#su-name', 'Lucía');
  await p.fill('#su-email', 'lucia@example.com');
  await p.fill('#su-pass', PASS);
  await Promise.all([p.waitForURL(/check\.html\?id=.*saved=1/), p.click('#signup-form button[type="submit"]')]);
  await p.waitForSelector('#summary:not(:empty)');
  ok('back on the check, saved', (await p.textContent('#save-status')).includes('Saved in your account'));
  ok('check rendered from the account', (await p.textContent('#summary')).includes('3 of 6 proven'));
  ok('nav greets the user', (await p.textContent('#nav-account')).trim() === 'Hi, Lucía');
  let st = await state();
  ok('4 projects and 1 check moved to the account', st.projects.length === 4 && st.checks.length === 1, st.projects.length + '/' + st.checks.length);
  ok('browser copy removed after moving', await p.evaluate(() => !localStorage.getItem('careeros.projects') && !localStorage.getItem('careeros.checks') && !localStorage.getItem('careeros.pending')));

  // 3. Work in the account: add the result, status changes, data in the account
  await p.click('#do-next');
  await p.fill('#p-result', 'Cut reporting time from 2 hours to 30 minutes.');
  await p.click('#project-form button[type="submit"]');
  await p.waitForTimeout(150);
  ok('status updates after adding a result', (await p.textContent('#summary')).includes('5 of 6 proven'));
  await p.click('#save-check');
  await p.waitForTimeout(150);
  st = await state();
  ok('result saved in the account', st.projects.some(r => r.result.startsWith('Cut reporting')));
  ok('save does not duplicate the check', st.checks.length === 1);

  // 4. My proof reads the account; an expired token is refreshed
  await fetch(M + '/__test/expire');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('careeros.session')); s.expires_at = Math.floor(Date.now() / 1000) + 3000; localStorage.setItem('careeros.session', JSON.stringify(s)); });
  await p.goto(S + 'proof.html');
  await p.waitForSelector('#project-list li');
  ok('My proof loads after the token expired (refresh)', (await p.$$('#project-list > li')).length === 4);
  ok('My proof says data is in the account', (await p.textContent('#where-saved')).includes('in your account'));
  ok('no "only in this browser" note when logged in', await p.isHidden('#local-note'));

  // 5. Log out
  await p.goto(S + 'account.html');
  ok('account shows me view', await p.isVisible('#acc-me') && (await p.textContent('#me-title')).trim() === 'Hi, Lucía');
  await p.click('#logout');
  await p.waitForSelector('#acc-login:not([hidden])');
  ok('logged out view', await p.isVisible('#acc-login') && (await p.textContent('#nav-account')).trim() === 'Log in');
  await p.goto(S + 'proof.html');
  ok('after logout, no data shown', (await p.$$('#project-list > li')).length === 0 && await p.isVisible('#proof-empty'));

  // 6. Wrong password, then right password
  await p.goto(S + 'account.html?mode=login');
  await p.fill('#li-email', 'lucia@example.com');
  await p.fill('#li-pass', 'wrong-password');
  await p.click('#login-form button[type="submit"]');
  await p.waitForSelector('#login-error:not([hidden])');
  ok('wrong password message', (await p.textContent('#login-error')).includes('not right'));
  await p.fill('#li-pass', PASS);
  await p.click('#login-form button[type="submit"]');
  await p.waitForSelector('#acc-me:not([hidden])');
  ok('login works', true);
  await p.goto(S + 'checks.html');
  await p.waitForSelector('#check-list li');
  ok('My checks lists the saved check', (await p.$$('#check-list > li')).length === 1);

  // 7. Another user cannot see Lucía's data (Row Level Security)
  const ctx2 = await b.newContext();
  const q = await ctx2.newPage();
  await q.goto(S + 'account.html?mode=signup');
  await q.fill('#su-email', 'other@example.com');
  await q.fill('#su-pass', PASS);
  await q.click('#signup-form button[type="submit"]');
  await q.waitForSelector('#acc-me:not([hidden])');
  await q.goto(S + 'proof.html');
  await q.waitForTimeout(300);
  ok('second user sees no projects of the first', (await q.$$('#project-list > li')).length === 0);
  await q.goto(S + 'account.html?mode=signup');
  await q.click('#logout');

  // 8. Same email again
  await q.goto(S + 'account.html?mode=signup');
  await q.fill('#su-email', 'lucia@example.com');
  await q.fill('#su-pass', PASS);
  await q.click('#signup-form button[type="submit"]');
  await q.waitForSelector('#signup-error:not([hidden])');
  ok('existing email message', (await q.textContent('#signup-error')).includes('already an account'));

  // 9. Recovery link: choose a new password
  const link = await (await fetch(M + '/__test/link?type=recovery&email=lucia@example.com')).json();
  await q.goto(link.url);
  await q.waitForSelector('#acc-newpass:not([hidden])');
  ok('recovery link opens "new password"', true);
  ok('tokens removed from the address bar', !q.url().includes('access_token'));
  await q.fill('#np-pass', 'new-test-pass-456');
  await q.click('#newpass-form button[type="submit"]');
  await q.waitForSelector('#acc-me:not([hidden])');
  ok('new password saved', (await q.textContent('#acc-message')).includes('new password'));

  // 10. Delete the account: user and rows gone
  await p.goto(S + 'account.html');
  await p.click('#delete-account');
  await p.click('#confirm-yes');
  await p.waitForSelector('#acc-signup:not([hidden])');
  st = await state();
  ok('account and rows deleted', !st.users.some(u => u.email === 'lucia@example.com') && st.projects.length === 0 && st.checks.length === 0, JSON.stringify({ u: st.users.length, p: st.projects.length, c: st.checks.length }));

  ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(results.join('\n'));
  await b.close();
})().catch(e => { console.log(results.join('\n')); console.error('CRASH', e.message); process.exit(1); });
