// Confirm-email mode (Supabase default) and accounts switched off.
const { chromium } = require('playwright');
const S = 'http://127.0.0.1:8767/', OFF = 'http://127.0.0.1:8766/', M = 'http://127.0.0.1:8790';
const out = []; const ok = (n, c, x) => out.push((c ? 'PASS ' : 'FAIL ') + n + (x ? ' · ' + x : ''));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  // local data first, then sign up with confirmation
  await p.goto(S + 'proof.html'); await p.click('#load-examples'); await p.waitForTimeout(150);
  ok('local note offers an account', await p.isVisible('#local-note'));
  await p.goto(S + 'account.html?mode=signup');
  await p.fill('#su-email', 'confirm@example.com'); await p.fill('#su-pass', 'test-pass-123');
  await p.click('#signup-form button[type="submit"]');
  await p.waitForSelector('#acc-login:not([hidden])');
  ok('asks to confirm the email', (await p.textContent('#acc-message')).includes('Check your email'));
  ok('email kept in the login form', (await p.inputValue('#li-email')) === 'confirm@example.com');
  await p.fill('#li-pass', 'test-pass-123'); await p.click('#login-form button[type="submit"]');
  await p.waitForSelector('#login-error:not([hidden])');
  ok('login before confirming explains why', (await p.textContent('#login-error')).includes('Confirm your email'));
  const link = await (await fetch(M + '/__test/link?type=signup&email=confirm@example.com')).json();
  await p.goto(link.url);
  await p.waitForSelector('#acc-me:not([hidden])');
  const msg = await p.textContent('#acc-message');
  ok('confirmed and logged in', msg.includes('confirmed'), msg);
  ok('local projects moved after confirming', msg.includes('4 projects'), msg);
  // accounts off
  await p.goto(OFF + 'account.html');
  ok('accounts off: page says so', await p.isVisible('#acc-off'));
  ok('accounts off: no login link in the menu', await p.isHidden('#nav-account'));
  await p.goto(OFF + 'check.html'); await p.click('#use-sample'); await p.click('text=Find the requirements');
  await p.click('#to-result'); await p.click('#save-check'); await p.waitForTimeout(100);
  ok('accounts off: saves in the browser, no prompt', await p.isHidden('#save-prompt') && (await p.textContent('#save-status')).includes('Saved in this browser'));
  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(out.join('\n')); await b.close();
})().catch(e => { console.log(out.join('\n')); console.error('CRASH', e.message); process.exit(1); });
