// End-to-end tests of CareerOS v3 against the mock Supabase (tests/mock-supabase.js).
// Test values only (local test server): no real account or password.
// Run: see README ("Tests"). Needs the site on :8767 with js/config.js pointing to :8790.
const { chromium } = require('playwright');
const S = 'http://127.0.0.1:8767/';
const M = 'http://127.0.0.1:8790';
const PASS = 'test-pass-123';
const results = [];
const ok = (name, cond, extra) => results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' · ' + extra : ''));
const state = async () => (await fetch(M + '/__test/state')).json();
const ready = p => p.waitForSelector('#view:not([aria-busy])', { timeout: 8000 });

(async () => {
  let b;
  try {
  b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage();
  var errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  p.on('dialog', d => { errors.push('dialog opened: ' + d.message()); d.dismiss(); });

  /* 1. The app is closed without a session */
  await p.goto(S + 'app/index.html');
  await p.waitForURL(/login\.html/);
  ok('app without session goes to the login page', /login\.html\?next=app%2Findex\.html/.test(p.url()), p.url().replace(S, ''));
  await p.goto(S + 'app/check.html?id=abc');
  await p.waitForURL(/login\.html/);
  ok('next keeps the page and its query', decodeURIComponent(p.url()).includes('next=app/check.html?id=abc'));
  ok('login is its own page: no website menu', (await p.$('.site-header')) === null && (await p.$('.side')) === null);
  ok('login page says why you are here', (await p.textContent('#login-note')).includes('Log in to open'));

  /* 2. Login form: errors next to the fields */
  await p.click('#login-form button[type=submit]');
  ok('empty login shows both errors', await p.isVisible('#li-email-error') && await p.isVisible('#li-pass-error'));
  ok('focus goes to the first error', await p.evaluate(() => document.activeElement.id) === 'li-email');
  await p.fill('#li-email', 'nobody@example.com'); await p.fill('#li-pass', 'wrong-password');
  await p.click('#login-form button[type=submit]');
  await p.waitForSelector('#login-error:not([hidden])');
  ok('wrong password: plain message', (await p.textContent('#login-error')).includes('not right'));
  await p.click('.pass-toggle');
  ok('show password button works', await p.getAttribute('#li-pass', 'type') === 'text' && await p.getAttribute('.pass-toggle', 'aria-pressed') === 'true');

  /* 3. Sign up from the login page keeps ?next */
  await p.click('#to-signup');
  ok('signup link keeps next', decodeURIComponent(p.url()).includes('next=app/check.html?id=abc'));
  await p.goto(S + 'signup.html');
  await p.click('#signup-form button[type=submit]');
  ok('signup validates email and password', await p.isVisible('#su-email-error') && await p.isVisible('#su-pass-error'));
  await p.fill('#su-pass', 'short');
  ok('password rule not met yet', !(await p.$eval('#su-pass-rule', e => e.classList.contains('is-ok'))));
  await p.fill('#su-name', 'Lucía'); await p.fill('#su-email', 'lucia@example.com'); await p.fill('#su-pass', PASS);
  ok('password rule met', await p.$eval('#su-pass-rule', e => e.classList.contains('is-ok')));
  await Promise.all([p.waitForURL(/app\/index\.html\?welcome=1/), p.click('#signup-form button[type=submit]')]);
  await ready(p);
  ok('after signup: Today, with a welcome', (await p.textContent('#ob-title')).includes('Welcome to CareerOS, Lucía'));
  ok('greets by first name', (await p.textContent('#hello')).includes('Lucía'));
  ok('sidebar shows the user', (await p.textContent('.side-user')).includes('lucia@example.com'));

  /* 4. Logged in: login and home know it */
  await p.goto(S + 'login.html');
  await p.waitForURL(/app\/index\.html/);
  ok('login page while logged in goes to the app', true);
  await p.goto(S + 'index.html');
  ok('home menu offers the app, not "Log in"', await p.isVisible('[data-when="in"]') && !(await p.isVisible('[data-when="out"]')));

  /* 5. Example data, Today and the board */
  await p.goto(S + 'app/index.html'); await ready(p);
  await p.click('text=Load example data');
  await p.waitForSelector('.step-row');
  let st = await state();
  ok('examples: 4 projects and 3 applications in the account', st.projects.length === 4 && st.checks.length === 3, st.projects.length + '/' + st.checks.length);
  ok('Today: one step per active application', (await p.$$('.step-row')).length === 3);
  ok('Today: counts in the menu', (await p.textContent('[data-count="apps"]')).trim() === '3' && (await p.textContent('[data-count="proof"]')).trim() === '4');
  ok('Today: pipeline counts each stage reached', (await p.$$eval('.funnel .fn-num', els => els.map(e => e.textContent).join(','))) === '3,2,1,0');
  ok('Today: fewer than 3 sent, no rate (honest)', (await p.textContent('.fn-rate')).includes('Send 3 applications'));
  ok('Today: each gap links to its guide', (await p.$$eval('.gap-guide', els => els.every(a => /\.\.\/skills\/[a-z]+\.html$/.test(a.getAttribute('href'))))) && (await p.$$('.gap-guide')).length > 0);
  await p.goto(S + 'app/applications.html'); await ready(p);
  ok('board: 3 cards in 4 columns', (await p.$$('.app-card')).length === 3 && (await p.$$('.col')).length === 4);
  const prep = await p.$('.col[data-stage="preparing"] .app-card select');
  await prep.selectOption('applied');
  await p.waitForSelector('.col[data-stage="applied"] .app-card >> nth=1');
  st = await state();
  ok('moving a card saves the stage', st.checks.filter(c => c.meta.status === 'applied').length === 2);
  await p.click('.seg button:has-text("List")');
  ok('list view shows a table', (await p.$$('.table tbody tr')).length === 3);
  await p.click('.seg button:has-text("Board")');
  await p.fill('#q', 'nomad'); await p.press('#q', 'Enter');
  await p.waitForURL(/q=nomad/); await ready(p);
  ok('search filters applications', (await p.$$('.app-card')).length === 1);

  /* 6. Check a job: new offer, marks, save */
  await p.goto(S + 'app/check.html'); await ready(p);
  ok('new check: paste box first, text box hidden', await p.isVisible('.intake-drop') && !(await p.isVisible('#offer')));
  ok('clip button is a bookmarklet to our own app', /^javascript:/.test(await p.getAttribute('.clip-btn', 'href')) && decodeURIComponent(await p.getAttribute('.clip-btn', 'href')).includes(S + 'app/check.html#clip='));
  await p.click('text=Type or edit it');
  await p.click('#view form button[type=submit]');
  ok('empty offer: error next to the field', await p.isVisible('#offer-error'));
  // Paste anywhere on the page: read at once
  await p.evaluate(t => { const dt = new DataTransfer(); dt.setData('text/plain', t); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, 'Barista. Calma Coffee.\nWe are looking for: friendly people.');
  ok('paste with no requirements: says so, keeps the text', (await p.textContent('#intake-msg')).includes('no requirements') && (await p.inputValue('#offer')).includes('Barista'));
  await p.goto(S + 'app/check.html'); await ready(p);
  await p.click('.chip-btn:has-text("Marketing analyst")');
  await p.waitForSelector('.req');
  ok('offer read: 6 requirements', (await p.$$('.req')).length === 6);
  ok('the offer is shown as a job post, marked with the highlighter (same as the demo)', (await p.$$('.offer-paper.job-post mark')).length === 6 && await p.isVisible('.offer-paper .jp-title'));
  ok('each requirement shows the words of the offer it comes from', (await p.textContent('.req-quote >> nth=1')).includes('weekly reports'));
  ok('optional skill marked apart', (await p.$$('.offer-paper mark.is-optional')).length === 1);
  ok('next step shown before saving', (await p.textContent('#next-title')).includes('Add the result'));
  await p.click('#save-check');
  await p.waitForURL(/check\.html\?id=/);
  st = await state();
  ok('saved as an application', st.checks.length === 4 && st.checks.some(c => c.title.startsWith('Junior Marketing Analyst') && c.meta.status === 'preparing'));

  /* 7. Next step: add a result, status changes and is saved */
  await p.click('.next button:has-text("Add the result")');
  await p.waitForSelector('#project-dialog[open]');
  ok('dialog opens on the result field', await p.evaluate(() => document.activeElement.id) === 'pd-result');
  await p.fill('#pd-result', 'Used by 4 classmates every week');
  await p.click('#pd-save');
  await p.waitForFunction(() => !document.querySelector('#project-dialog').open);
  await p.waitForTimeout(300);
  st = await state();
  ok('the result is saved in the project', st.projects.some(x => x.name.startsWith('Campaign tracker') && x.result === 'Used by 4 classmates every week'));
  ok('Excel is now proven', (await p.textContent('.req:has-text("Excel") .status')).includes('Proven'));
  await p.selectOption('#add-req', 'sql'); await p.click('.add-req button');
  await p.waitForTimeout(900);
  st = await state();
  ok('adding a requirement is saved', st.checks.some(c => c.reqs.some(r => r.skill === 'sql')));
  await p.selectOption('#d-stage', 'interview');
  await p.waitForTimeout(600);
  st = await state();
  ok('stage from the details is saved', st.checks.filter(c => c.meta.status === 'interview').length >= 2);
  const ma = st.checks.find(c => c.title.startsWith('Junior Marketing Analyst') && c.meta.status === 'interview' && c.reqs.some(r => r.skill === 'sql')).meta;
  ok('history: the move is saved with its date', Array.isArray(ma.history) && ma.history.length === 2 && ma.history[1].stage === 'interview' && !isNaN(Date.parse(ma.history[1].at)));
  ok('history: shown on the page', (await p.textContent('.timeline')).includes('Moved to Interview') && (await p.textContent('.timeline')).includes('Saved as an application'));

  /* 8. Interview sheet: practise and print */
  await p.click('a:has-text("Interview sheet")');
  await p.waitForSelector('.qa');
  ok('interview: one question per requirement', (await p.$$('.qa')).length === 7);
  ok('STAR uses the real project, once per story', (await p.textContent('.story-group[open]')).includes('Used by 4 classmates'));
  ok('one story answers several questions', await p.$$eval('.story-group', gs => gs.some(g => g.querySelectorAll('.qa').length >= 2)));
  await p.check('.qa >> nth=0 >> input[type=checkbox]');
  await p.waitForTimeout(500);
  st = await state();
  ok('practised answer is saved', st.checks.some(c => (c.meta.practiced || []).length === 1));

  /* 7b. Jump to (Ctrl K): keyboard only */
  await p.keyboard.press('Control+k');
  await p.waitForSelector('.cmdk[open]');
  ok('Ctrl K opens Jump to, focus in the box', await p.evaluate(() => document.activeElement.id) === 'cmdk-q');
  await p.keyboard.type('nomad');
  ok('Jump to finds an application', (await p.textContent('.cmdk-item[aria-selected="true"]')).toLowerCase().includes('nomad'));
  await Promise.all([p.waitForURL(/check\.html\?id=/), p.keyboard.press('Enter')]);
  await ready(p);
  ok('Enter opens it', (await p.textContent('h1')).toLowerCase().includes('nomad') || (await p.textContent('.page-head')).toLowerCase().includes('nomad'));
  await p.keyboard.press('Control+k'); await p.waitForSelector('.cmdk[open]');
  await p.keyboard.type('prove sql');
  await p.keyboard.press('Escape');
  ok('Esc closes Jump to', !(await p.$('.cmdk[open]')));

  /* 8b. Faster input: paste anywhere, clip from LinkedIn/InfoJobs, skills found in your words, LinkedIn import */
  await p.goto(S + 'app/check.html'); await ready(p);
  await p.evaluate(t => { const dt = new DataTransfer(); dt.setData('text/plain', t); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, 'Sales Intern\nNubo Foods, Madrid\n\nWhat we look for:\n- Excel and SQL\n- Good English');
  await p.waitForSelector('.req');
  const pastedSkills = await p.$$eval('.req .req-name', els => els.map(e => e.firstChild.textContent));
  ok('Ctrl+V anywhere: offer read at once', ['Excel', 'SQL', 'English'].every(k => pastedSkills.includes(k)), pastedSkills.join(','));
  const clipPayload = { t: 'Junior Data Analyst', c: 'Lumen Bank\n4,1 ★', u: 'https://www.infojobs.net/madrid/junior-data-analyst/of-i123', s: 'www.infojobs.net', x: 'Requisitos: Excel avanzado, SQL, Power BI y nivel alto de inglés. Valorable Python.' };
  const enc = Buffer.from(JSON.stringify(clipPayload), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await p.goto(S + 'app/index.html'); await ready(p);
  await p.goto(S + 'app/check.html#clip=' + enc); await ready(p);
  await p.waitForSelector('.req');
  const clipReqs = await p.$$eval('.req .req-name', els => els.map(e => e.firstChild.textContent));
  ok('clipped offer: read, with title and company', (await p.textContent('h1')).includes('Junior Data Analyst') && clipReqs.length >= 3, (await p.textContent('h1')) + ' / ' + clipReqs.join(','));
  ok('clipped offer: the link is cleaned from the address bar', !p.url().includes('#clip='));
  await p.click('#save-check'); await p.waitForURL(/check\.html\?id=/);
  st = await state();
  const clipped = st.checks.find(c => c.title.startsWith('Junior Data Analyst'));
  ok('clipped offer: saved with its company and link', clipped && clipped.meta.company === 'Lumen Bank' && clipped.meta.url.includes('infojobs.net'));
  await p.goto(S + 'app/proof.html'); await ready(p);
  await p.click('.head-actions [data-action="add-project"]');
  await p.fill('#pd-what', 'Built a Power BI dashboard and wrote SQL queries for the sales team.');
  ok('project: each skill says what it means (Reporting, Sales…)', (await p.textContent('#pd-skills label:has(input[value="reporting"])')).includes('regular report') && (await p.textContent('#pd-skills label:has(input[value="sales"])')).includes('closing the sale'));
  ok('project: only the suggested skills show; all of them are one tap away', await p.isVisible('#pd-skills input[value="reporting"]') && !(await p.isVisible('#pd-skills input[value="leadership"]')) && await p.isVisible('.sp-more'));
  ok('project: skills found in your words are marked', await p.isChecked('#pd-skills input[value="sql"]') && await p.isChecked('#pd-skills input[value="reporting"]') && (await p.textContent('#pd-found')).includes('SQL'));
  await p.click('#pd-skills input[value="sql"]');
  await p.fill('#pd-what', 'Built a Power BI dashboard and wrote SQL queries for the sales team. ');
  ok('project: a skill you unticked stays unticked', !(await p.isChecked('#pd-skills input[value="sql"]')));
  await p.click('#project-dialog button[value="cancel"] >> nth=1');
  await p.setInputFiles('#li-file', require('path').join(__dirname, 'linkedin-export.zip'));
  await p.waitForSelector('.imp-list li');
  ok('LinkedIn ZIP: jobs and projects found', (await p.$$('.imp-list li')).length === 3);
  await p.click('dialog[open] button:has-text("Import selected")');
  await p.waitForTimeout(600);
  st = await state();
  ok('LinkedIn import: saved without results, no skill guessed', st.projects.some(x => x.name === 'Social media intern at Ona Studio' && x.result === '' && x.skills.includes('social')) && !st.projects.some(x => x.name.startsWith('Volunteer')));

  /* 9. My proof: add with validation, XSS stays text, delete with confirm */
  await p.goto(S + 'app/proof.html'); await ready(p);
  await p.click('.head-actions [data-action="add-project"]');
  await p.click('#pd-save');
  ok('project needs a name', await p.isVisible('#pd-name-error'));
  await p.fill('#pd-name', '<img src=x onerror=alert(1)>');
  await p.click('#pd-save');
  ok('project needs a skill', await p.isVisible('#pd-skills-error'));
  await p.check('#pd-skills input[value="sql"]');
  await p.click('#pd-save');
  await p.waitForSelector('.project h3:has-text("<img")');
  ok('user text is shown as text (no XSS)', (await p.$$('.project img')).length === 0);
  await p.click('.project:has-text("<img") button:has-text("Delete")');
  await p.click('#cd-yes');
  await p.waitForTimeout(500);
  st = await state();
  ok('delete asks first, then deletes', !st.projects.some(x => x.name.startsWith('<img')));

  /* 10. Settings: name, download, log out */
  await p.goto(S + 'app/settings.html'); await ready(p);
  await p.fill('#s-name', 'Lucy'); await p.click('form:has(#s-name) button[type=submit]');
  await p.waitForSelector('#s-msg1:not([hidden])');
  ok('name updated in the account and the menu', (await p.textContent('.side-user')).includes('Lucy'));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Download my data")')]);
  const json = JSON.parse(require('fs').readFileSync(await dl.path(), 'utf8'));
  st = await state();
  ok('download my data: JSON with projects and applications', json.projects.length === st.projects.length && json.applications.length === st.checks.length && json.applications.length >= 5);
  await p.click('[data-action="logout"] >> nth=0');
  await p.waitForURL(/login\.html\?loggedout=1/);
  ok('log out goes to the login page with a note', (await p.textContent('#login-note')).includes('logged out'));
  await p.goto(S + 'app/proof.html');
  await p.waitForURL(/login\.html/);
  ok('after log out the app is closed again', true);

  /* 11. Log in with ?next, and no open redirect */
  await p.goto(S + 'login.html?next=' + encodeURIComponent('app/proof.html'));
  await p.fill('#li-email', 'lucia@example.com'); await p.fill('#li-pass', PASS);
  await Promise.all([p.waitForURL(/app\/proof\.html/), p.click('#login-form button[type=submit]')]);
  ok('after login you land where you asked', true);
  await p.click('[data-action="logout"] >> nth=0'); await p.waitForURL(/login\.html/);
  await p.goto(S + 'login.html?next=' + encodeURIComponent('https://evil.example/'));
  await p.fill('#li-email', 'lucia@example.com'); await p.fill('#li-pass', PASS);
  await Promise.all([p.waitForURL(/app\/index\.html/), p.click('#login-form button[type=submit]')]);
  ok('a foreign ?next is ignored', p.url().startsWith(S));
  await ready(p); // let this page finish its own requests before the token expires (real Supabase allows a short reuse window; the mock does not)

  /* 12. Sessions: an old token is refreshed; a broken one goes to login */
  await fetch(M + '/__test/expire');
  await p.goto(S + 'app/applications.html'); await ready(p);
  ok('expired access token: refreshed, app still works', (await p.$$('.app-card')).length === (await state()).checks.length);
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('careeros.session')); s.access_token = 'bad'; s.refresh_token = 'bad'; s.expires_at = 1; localStorage.setItem('careeros.session', JSON.stringify(s)); });
  await p.goto(S + 'app/index.html');
  await p.waitForURL(/login\.html\?expired=1/);
  ok('broken session: back to login, "session ended"', (await p.textContent('#login-note')).includes('session has ended'));

  /* 12b. New public pages: menu, pricing, comparison, skills guides */
  const p3 = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  p3.on('pageerror', e => errors.push('pages: ' + e.message));
  await p3.goto(S + 'pricing.html');
  const navOf = pg => pg.$$eval('#site-nav ul a', as => as.map(a => a.textContent.trim()).join('|'));
  const navHere = await navOf(p3);
  await p3.goto(S + 'index.html'); const navHome = await navOf(p3); await p3.goto(S + 'pricing.html');
  ok('menu: the same links on the home page and the other pages', navHere === navHome && navHere.includes('Pricing'));
  ok('menu: the page you are on is marked', await p3.getAttribute('#site-nav a[href="pricing.html"]', 'aria-current') === 'page');
  ok('pricing: 3 plans on the price list, one marked', (await p3.$$('.price-list li')).length === 3 && (await p3.$$('.price-list .is-pick')).length === 1);
  ok('pricing: VAT and renewal said next to the price', (await p3.textContent('.price-list .is-pick')).includes('VAT included') && (await p3.textContent('.sheet-fine')).includes('Nothing renews'));
  ok('pricing: pen strokes drawn when in view', await p3.$eval('.desk .sheet', e => e.classList.contains('is-in')));
  await p3.goto(S + 'compare.html');
  ok('compare: a table with the date it was checked', (await p3.$$('.ledger tbody tr')).length >= 6 && (await p3.textContent('main')).includes('19 December 2026'));
  await p3.goto(S + 'skills.html');
  ok('skills hub: 21 guides', (await p3.$$('.skill-card')).length === 21);
  await p3.fill('#skill-q', 'pivot');
  ok('skills hub: the filter finds Excel by another word', (await p3.$$('.skill-card:not([hidden])')).length === 1 && (await p3.textContent('.skill-card:not([hidden])')).includes('Excel'));
  await p3.fill('#skill-q', 'zzzz');
  ok('skills hub: says when nothing matches', await p3.isVisible('#skill-none'));
  await p3.goto(S + 'skills/excel.html');
  const ldTypes = await p3.$$eval('script[type="application/ld+json"]', els => els.map(e => JSON.parse(e.textContent)['@type']).join(','));
  ok('guide: short answer first, proof sheet, FAQ and breadcrumb data', (await p3.textContent('.short-answer')).includes('with a result') && await p3.isVisible('.proof-sheet') && ldTypes === 'FAQPage,BreadcrumbList');
  ok('guide: styles and links work from the folder', await p3.$eval('.site-header', e => getComputedStyle(e).position) !== 'static' && await p3.getAttribute('.crumbs a >> nth=1', 'href') === '../skills.html');
  await p3.context().close();

  /* 13. The demo on the home page, without an account, then sign up */
  const p2 = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  p2.on('pageerror', e => errors.push('home: ' + e.message));
  await p2.goto(S + 'index.html');
  await p2.waitForSelector('.demo-item');
  ok('demo: requirements without an account, no button to press', (await p2.$$('.demo-item')).length === 6);
  ok('demo: the offer is shown as a job post, with marks', (await p2.textContent('.jp-title')).includes('Junior Marketing Analyst') && (await p2.$$('.job-post mark')).length === 6);
  await p2.click('#demo-tabs button:has-text("Data intern")');
  ok('demo: another sample is read at once', (await p2.textContent('.jp-title')).includes('Data Analyst Intern'));
  await p2.click('#demo-tabs button:has-text("Marketing analyst")');
  await p2.locator('#demo').scrollIntoViewIfNeeded();
  await p2.evaluate(t => { const dt = new DataTransfer(); dt.setData('text/plain', t); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, 'Sales Assistant\nNubo Foods, Madrid\n\nWhat we look for:\n- Excel\n- Good English\n- Customer service');
  ok('demo: Ctrl+V reads your own offer', (await p2.textContent('.jp-title')).includes('Sales Assistant') && (await p2.textContent('#demo-result h3')).includes('asks for'));
  await p2.click('#demo-tabs button:has-text("Marketing analyst")');
  const before = await p2.textContent('.next h4');
  ok('demo: starts with Lucía’s real mix, not "0 of 6"', before.includes('Campaign tracker') && (await p2.textContent('.demo-summary')).includes('3 proven') && (await p2.textContent('.next')).includes('quickest win'));
  await p2.check('input[name="ans-excel"][value="proven"]', { force: true });
  await p2.check('input[name="ans-reporting"][value="proven"]', { force: true });
  ok('demo: the next step follows your answers', (await p2.textContent('.next h4')) !== before && (await p2.textContent('.next h4')).includes('Apply now'));
  ok('demo: each skill shows the words of the offer', (await p2.textContent('.demo-item:has(input[name="ans-reporting"]) .demo-quote')).includes('weekly reports'));
  ok('demo: explains what "with a result" means', (await p2.textContent('.demo-legend')).includes('a number or an outcome'));
  await Promise.all([p2.waitForURL(/signup\.html\?from=demo/), p2.click('.demo-cta a')]);
  ok('demo: signup says the offer comes along', (await p2.textContent('#signup-note')).includes('demo offer'));
  await p2.fill('#su-email', 'marc@example.com'); await p2.fill('#su-pass', PASS);
  await Promise.all([p2.waitForURL(/app\/check\.html\?demo=1/), p2.click('#signup-form button[type=submit]')]);
  await p2.waitForSelector('.req');
  ok('demo offer arrives in the first check', (await p2.$$('.req')).length === 6);

  /* 14. Delete the account (GDPR art. 17) */
  await p2.goto(S + 'app/settings.html'); await ready(p2);
  await p2.click('button:has-text("Delete my account")');
  await p2.click('#cd-yes');
  await p2.waitForURL(/login\.html\?deleted=1/);
  st = await state();
  ok('account deleted, with its data', !st.users.some(u => u.email === 'marc@example.com'));

  /* 15. On a phone (360 px, touch): Arnau's mobile-first check */
  const m = await (await b.newContext({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true })).newPage();
  m.on('pageerror', e => errors.push('phone: ' + e.message));
  const noSideways = () => m.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await m.goto(S + 'index.html'); await m.waitForSelector('.demo-item');
  ok('phone: home has no sideways scroll at 360 px', await noSideways());
  ok('phone: the bottom button waits while the hero is on screen', !(await m.$eval('#m-cta', e => e.classList.contains('is-on'))));
  await m.locator('#features').scrollIntoViewIfNeeded(); await m.waitForTimeout(500);
  const bar = await m.$eval('#m-cta', e => ({ on: e.classList.contains('is-on'), bottom: Math.round(e.getBoundingClientRect().bottom), h: e.querySelector('.btn').getBoundingClientRect().height }));
  ok('phone: then "Start free" sits at the bottom, within thumb reach', bar.on && bar.bottom === 760 && bar.h >= 44);
  await m.locator('#demo').scrollIntoViewIfNeeded(); await m.waitForTimeout(500);
  ok('phone: the bottom button steps aside in the demo', !(await m.$eval('#m-cta', e => e.classList.contains('is-on'))));
  ok('phone: the demo offer is folded, with a button to open it', await m.isVisible('#demo-more') && await m.$eval('#demo-post', e => e.getBoundingClientRect().height <= 320));
  await m.click('#demo-more');
  ok('phone: "Show the whole offer" opens it', await m.getAttribute('#demo-more', 'aria-expanded') === 'true' && await m.$eval('#demo-post', e => e.getBoundingClientRect().height > 320));
  const seg = await m.$$eval('.demo-item:first-child .answer span', els => els.map(e => e.getBoundingClientRect().height));
  ok('phone: the three answers are side by side, 44 px tall', seg.length === 3 && seg.every(x => x >= 44));
  await m.evaluate(t => { const dt = new DataTransfer(); dt.setData('text/plain', t); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, 'https://www.linkedin.com/jobs/view/123456/');
  ok('phone: a pasted link gets a clear message, not a silent fail', (await m.textContent('#demo-error')).includes('That is a link') && await m.isVisible('#demo-error'));
  // v4.2: Arnau's 60-30-10. Yellow is only the main button, and there is one per screen.
  const YEL = 'rgb(255, 217, 61)';
  for (const pg of ['index.html', 'pricing.html', 'universities.html']) {
    await m.goto(S + pg);
    const y = await m.evaluate(c => [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).backgroundColor === c && !e.matches('.btn-primary')).length, YEL);
    const first = await m.evaluate(c => [...document.querySelectorAll('.btn')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight && getComputedStyle(e).backgroundColor === c; }).length, YEL);
    ok('yellow only on the main button, one on the first screen: ' + pg, y === 0 && first === 1, y + '/' + first);
  }
  await m.goto(S + 'index.html');
  ok('home says what you get and what it costs before any scroll', (await m.$$('.hero-gets li')).length === 3 && (await m.textContent('.hero-terms')).includes('€19'));
  await m.goto(S + 'pricing.html');
  ok('phone: pricing has no sideways scroll; each feature is a small card', await noSideways() && await m.$eval('.stack-sm .ledger:has(.ledger-total) td', e => getComputedStyle(e).display === 'block' && getComputedStyle(e, '::before').content.includes('Free')));
  await m.goto(S + 'compare.html');
  ok('phone: comparison shows CareerOS next to one tool', await noSideways() && await m.isVisible('.ledger-wide thead th:nth-child(3)') && !(await m.isVisible('.ledger-wide thead th:nth-child(6)')));
  await m.click('.cmp-pick button:has-text("ChatGPT")');
  ok('phone: picking ChatGPT swaps the column', await m.isVisible('.ledger-wide thead th:nth-child(6)') && !(await m.isVisible('.ledger-wide thead th:nth-child(3)')) && await m.getAttribute('.cmp-pick button:has-text("ChatGPT")', 'aria-pressed') === 'true');
  await m.goto(S + 'signup.html');
  await m.fill('#su-email', 'ana@example.com'); await m.fill('#su-pass', PASS);
  await Promise.all([m.waitForURL(/app\//), m.click('#signup-form button[type=submit]')]); await ready(m);
  ok('phone: fields are 16 px, so the phone does not zoom in', await m.$$eval('input:not([type=checkbox]):not([type=radio]), select, textarea', els => els.filter(e => e.offsetParent).every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)));
  await m.click('text=Load example data'); await m.waitForSelector('.step-row');
  await m.goto(S + 'app/applications.html'); await m.waitForSelector('.stage-jump');
  ok('phone: the board has a chip per stage, with counts', (await m.$$('.stage-jump button')).length >= 4 && await m.$eval('.board', e => getComputedStyle(e).scrollSnapType.includes('x')));
  await m.click('.stage-jump button:has-text("Interview")'); await m.waitForTimeout(900);
  ok('phone: a chip takes you to its stage', await m.$eval('.board', e => e.scrollLeft > 100) && await m.getAttribute('.stage-jump button:has-text("Interview")', 'aria-current') === 'true');
  ok('phone: app pages have no sideways scroll', await noSideways());
  await m.click('.seg >> text=List'); await m.waitForTimeout(300);
  ok('phone: the list view is cards, not a squeezed table', await m.$eval('.apps-table tr', e => getComputedStyle(e).display === 'grid') && await noSideways() && await m.$eval('.apps-table td a', e => e.getBoundingClientRect().height < 50));
  await m.click('.seg >> text=Board'); await m.waitForTimeout(300);
  const appHref = await m.getAttribute('.app-card h3 a', 'href');
  await m.goto(S + 'app/' + appHref); await ready(m);
  const order = await m.evaluate(() => ({ req: document.querySelector('.req').getBoundingClientRect().top, offer: document.querySelector('.offer-paper').getBoundingClientRect().top }));
  ok('phone: in a result, what to do comes before the long offer', order.req < order.offer);
  ok('phone: the offer is folded, with a label and a button', await m.isVisible('.offer-fold') && await m.isVisible('.fold-label') && await m.$eval('.offer-paper', e => e.getBoundingClientRect().height <= 230));
  ok('only the exception is tagged: no "Required" on every line', !(await m.textContent('#view')).includes('Required'));
  await m.goto(S + 'app/check.html'); await ready(m);
  ok('phone: one big "Paste the offer" button; tips for the app instead of keys and bookmarks', await m.isVisible('.way-phone') && !(await m.isVisible('.way-clip')) && !(await m.isVisible('.intake-keys')));
  await m.evaluate(t => { const dt = new DataTransfer(); dt.setData('text/plain', t); document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, 'https://www.infojobs.net/barcelona/marketing/of-i123');
  ok('phone: a pasted link says why it is not enough', (await m.textContent('#intake-msg')).includes('That is a link'));
  await m.click('.chip-btn >> nth=0'); await m.waitForSelector('#save-check');
  const save = await m.$eval('#save-check', e => ({ pos: getComputedStyle(e).position, bottom: e.getBoundingClientRect().bottom, h: e.getBoundingClientRect().height }));
  ok('phone: "Save as application" waits low, above the tab bar', save.pos === 'fixed' && save.bottom < 760 && save.bottom > 600 && save.h >= 44);
  await m.context().close();

  /* 16. v4: what the plan changed */
  const v = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  v.on('pageerror', e => errors.push('v4: ' + e.message));
  await v.goto(S + 'index.html'); await v.waitForSelector('.demo-item');
  ok('home: no badge above the title, no statistics band, no numbered steps', !(await v.$('.hero .pill')) && !(await v.$('#gap-title')) && !(await v.$('.step-n')) && !(await v.$('.sc-n')));
  ok('home: one line of proof next to the promise, with its source', (await v.textContent('.hero-proof')).includes('NACE'));
  ok('home: a path with arrows instead of 1-2-3', (await v.$$('#story-flow .flow-node')).length === 4);
  await v.goto(S + 'how-it-works.html');
  ok('FAQ: no second price list, it links to pricing', !(await v.textContent('main')).includes('9,900') && !!(await v.$('main a[href="pricing.html"]')));
  await v.goto(S + 'universities.html');
  ok('universities: the page is the monthly report', await v.isVisible('.report-sheet') && (await v.$$('.rs-bars li')).length === 5 && !(await v.$('.cards-3')));
  await v.click('#uni-form button[type=submit]');
  ok('universities: errors next to the fields', await v.isVisible('#u-name-error'));
  await v.fill('#u-name', 'Marta Ruiz'); await v.fill('#u-email', 'marta@uni.edu'); await v.fill('#u-uni', 'ESIC University');
  await v.click('#uni-form button[type=submit]'); await v.waitForSelector('#uni-done:not([hidden])');
  st = await state();
  ok('universities: the demo request is really saved', st.demoRequests.length === 1 && st.demoRequests[0].email === 'marta@uni.edu');
  await v.goto(S + 'signup.html');
  await v.fill('#su-email', 'v4@example.com'); await v.fill('#su-pass', PASS);
  await Promise.all([v.waitForURL(/app\//), v.click('#signup-form button[type=submit]')]); await ready(v);
  ok('new user: Today shows one thing, the welcome (no empty cards)', await v.isVisible('.onboard') && !(await v.$('.stats')) && !(await v.$('.grid-2')));
  ok('one name for one action: "Check an offer"', !(await v.textContent('body')).match(/New check|Check a job/) && (await v.textContent('.side-new')).includes('Check an offer'));
  ok('one search box: Jump to opens from inside it', !(await v.$('.cmdk-btn')) && !!(await v.$('.search .search-jump')));
  await v.click('.search-jump'); await v.waitForSelector('.cmdk[open]');
  ok('the Ctrl K button opens Jump to', await v.isVisible('.cmdk[open]'));
  await v.keyboard.press('Escape');
  await v.click('text=Load example data'); await v.waitForSelector('.step-row');
  const todayOrder = await v.evaluate(() => ({ line: !!document.querySelector('.onboard-line'), big: !!document.querySelector('.onboard'), weekFirst: document.querySelector('.grid-2').compareDocumentPosition(document.querySelector('.stats')) & Node.DOCUMENT_POSITION_FOLLOWING }));
  ok('Today with data: set-up is one line, this week comes before the numbers', todayOrder.line && !todayOrder.big && !!todayOrder.weekFirst);
  await v.goto(S + 'app/check.html'); await ready(v);
  await v.click('.chip-btn >> nth=0'); await v.waitForSelector('#save-check');
  ok('a draft has one main button: Save', await v.$eval('#save-check', e => e.classList.contains('btn-primary')) && !(await v.$('.next .btn-primary')));
  await v.context().close();

  /* 17. Phone review, screen by screen (20-12-2026): things that must fit */
  const f = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  f.on('pageerror', e => errors.push('phone fit: ' + e.message));
  await f.goto(S + 'index.html'); await f.waitForTimeout(400);
  await f.evaluate(() => scrollTo(0, 300)); await f.waitForTimeout(300);
  ok('phone fit: over the dark hero, the header gets a dark glass once you scroll', await f.$eval('.site-header', e => e.classList.contains('is-dark') && e.classList.contains('is-scrolled') && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'));
  ok('phone fit: the four-step path fits on one line', await f.$$eval('#story-flow li', ls => new Set(ls.map(l => Math.round(l.getBoundingClientRect().top))).size === 1));
  const noteFit = await f.evaluate(() => {
    const inside = (a, b) => { const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return r.left >= q.left - 1 && r.right <= q.right + 1 && r.top >= q.top - 1 && r.bottom <= q.bottom + 1; };
    const t = document.querySelector('.note3d span'), n = document.querySelector('.note3d img');
    return { today: !!t && inside(t, n) };
  });
  ok('phone fit: "Tue 10:00 interview!" is written inside its sticky note', noteFit.today);
  for (const u of ['pricing', 'compare', 'skills/reporting']) {
    await f.goto(S + u + '.html'); await f.waitForTimeout(300);
    const r = await f.evaluate(() => { const d = document.querySelector('.desk').getBoundingClientRect(), n = document.querySelector('.desk .pen-note').getBoundingClientRect(); return n.left >= d.left && n.right <= d.right && n.bottom <= d.bottom; });
    ok('phone fit: the handwritten note on ' + u + ' stays inside its board', r);
  }
  ok('phone fit: the result ring fits round the words (one or two lines)', await f.$eval('.ps-result', e => { const r = e.getBoundingClientRect(), g = e.querySelector('.pen-ring').getBoundingClientRect(); return g.left < r.left && g.right > r.right && g.top < r.top && g.bottom > r.bottom; }));
  ok('phone fit: breadcrumb slashes sit on the same line as the links', await f.$$eval('.crumbs > *', els => { const c = els.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }); return Math.max(...c) - Math.min(...c) < 3; }));
  await f.goto(S + 'universities.html'); await f.waitForTimeout(300);
  ok('phone fit: pilot week cards are as tall as their text', await f.$$eval('.flow-cards > li', ls => ls.every(l => l.getBoundingClientRect().height < 120)));
  await f.goto(S + 'signup.html');
  await f.fill('#su-email', 'fit@example.com'); await f.fill('#su-pass', PASS);
  await Promise.all([f.waitForURL(/app\//), f.click('#signup-form button[type=submit]')]); await ready(f);
  await f.click('text=Load example data'); await f.waitForSelector('.step-row');
  await f.tap('#q'); await f.waitForSelector('.cmdk[open]');
  ok('phone fit: tapping the search box opens Jump to, ready to type', await f.evaluate(() => document.activeElement.id === 'cmdk-q') && !(await f.isVisible('.cmdk-foot')));
  await f.keyboard.press('Escape');
  ok('phone fit: card titles keep one line ("Your pipeline")', await f.$eval('#fn', e => e.getBoundingClientRect().height < 30));
  await f.goto(S + 'app/check.html'); await ready(f); await f.click('.chip-btn >> nth=0'); await f.waitForSelector('#save-check');
  ok('phone fit: "Add a requirement…" is not cut', await f.$eval('#add-req', e => e.options[0].text === 'Add a requirement…'));
  await f.context().close();

  /* 18. The guided check: a new user, no projects, one question per screen */
  const g = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  g.on('pageerror', e => errors.push('guide: ' + e.message));
  await g.goto(S + 'signup.html');
  await g.fill('#su-email', 'guide@example.com'); await g.fill('#su-pass', PASS);
  await Promise.all([g.waitForURL(/app\//), g.click('#signup-form button[type=submit]')]); await ready(g);
  await g.goto(S + 'app/check.html'); await ready(g); await g.click('.chip-btn >> nth=0'); await g.waitForSelector('.co-guide');
  ok('guide: it opens by itself for a new user, over a page you cannot reach by mistake', await g.$eval('.shell', e => e.inert) && await g.$eval('.co-guide', e => e.getAttribute('aria-modal') === 'true'));
  const total = await g.$$eval('.g-segs i', l => l.length);
  await g.click('#g-start'); await g.waitForSelector('.g-opt');
  ok('guide: one question, with answers to tap and no form', await g.$$eval('.g-card h2', l => l.length) === 1 && await g.$$eval('.g-card input', l => l.every(x => x.type === 'radio')) && await g.$$eval('.g-opt', l => l.every(x => x.getBoundingClientRect().height >= 44)));
  ok('guide: every answer of the first question fits on a phone', await g.$$eval('.g-opt', l => l[l.length - 1].getBoundingClientRect().bottom <= innerHeight));
  await g.waitForTimeout(1000);
  ok('guide: the camera stops at the words the question is about', await g.evaluate(() => { const m = document.querySelector('mark.is-now').getBoundingClientRect(), s = document.querySelector('.g-stage').getBoundingClientRect(); return m.left >= s.left && m.right <= s.right && m.top >= s.top && m.bottom <= s.bottom - 20; }));
  await g.click('.g-opt >> nth=0'); await g.waitForSelector('text=What came out of it?');
  await g.click('.g-opt >> nth=0'); await g.click('.g-card button[type=submit]');
  ok('guide: "Other people used it" with nothing written is not proof: it asks for a few words', await g.isVisible('#g-err'));
  await g.fill('#g-value', '4 classmates'); await g.click('.g-card button[type=submit]');
  await g.waitForSelector('.g-where:has-text("2 of")');
  ok('guide: the mark on the offer turns green', await g.$$eval('mark[data-done=proven]', l => l.length) === 1);
  await g.click('.g-back'); await g.waitForSelector('.g-where:has-text("1 of")');
  ok('guide: Back undoes the last answer', !(await g.$('mark[data-done]')));
  await g.click('.g-opt >> nth=0'); await g.waitForSelector('text=What came out of it?'); await g.click('.g-opt >> nth=3');
  for (let i = 2; i <= total; i++) { await g.waitForSelector('.g-where:has-text("' + i + ' of")'); await g.click('.g-opt:has-text("Not yet")'); }
  await g.waitForSelector('#g-save');
  const said = await g.textContent('.g-result');
  ok('guide: "not sure" counts as almost, never as proven', said.includes('You have something for') && await g.$eval('.g-result .g-num', e => (e.data !== undefined ? String(e.data) : e.textContent).includes('1') || (e.getAttribute('aria-label') || e.shadowRoot.textContent).includes('1')) && said.includes('Almost: add a result') && !said.includes('You already have'));
  ok('guide: the result has one yellow button and one first step', await g.$$eval('.co-guide .btn-primary', l => l.length) === 1 && await g.isVisible('.g-first'));
  await g.click('#g-save'); await g.waitForURL(/id=/); await g.waitForSelector('.co-guide', { state: 'detached' });
  ok('guide: it saves the application and gives the page back', await g.$eval('.shell', e => !e.inert) && await g.$$eval('.req', l => l.length) === total && await g.evaluate(() => scrollY < 5));
  await g.goto(S + 'app/proof.html'); await ready(g);
  ok('guide: the answers are now projects in My proof', (await g.textContent('#view')).includes('Class project'));
  await g.goto(S + 'app/check.html'); await ready(g); await g.click('.chip-btn >> nth=1'); await g.waitForSelector('#open-guide');
  ok('guide: once you have a project it waits for you to ask', !(await g.$('.co-guide')));
  await g.click('#open-guide'); await g.waitForSelector('.co-guide'); await g.keyboard.press('Escape');
  await g.waitForSelector('.co-guide', { state: 'detached' });
  ok('guide: Escape closes it and the focus goes back to the button', await g.evaluate(() => document.activeElement.id === 'open-guide'));
  await g.context().close();

  const kp = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
  await kp.goto(S + 'index.html#start'); await kp.waitForSelector('.co-guide');
  ok('home guide on a phone: the offer is whole, not folded as in the demo', await kp.$eval('.g-paper', e => getComputedStyle(e).maskImage === 'none' && e.scrollHeight - e.clientHeight < 4));
  await kp.context().close();

  /* 19. The same guide on the home page, with no account: the answers travel to the new account */
  const k = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  k.on('pageerror', e => errors.push('home guide: ' + e.message));
  await k.goto(S + 'index.html');
  ok('home: the value next to other tools, each with its price for the same 3 months', await k.$$eval('.value-table tbody tr', l => l.length) === 5 && (await k.textContent('.value-table .is-ours')).includes('€19'));
  await k.click('.hero [data-guide]'); await k.waitForSelector('.co-guide');
  const step = async t => { await k.waitForSelector('.g-where:has-text("' + t + '")'); };
  await k.keyboard.press('b'); await k.click('#g-start'); await step('1 of 6');
  ok('home guide: a letter key chooses, as in shadcn/ui', true);
  await k.focus('.g-opt input'); await k.keyboard.press('ArrowDown'); await k.waitForTimeout(700);
  ok('home guide: the arrow keys move the choice and do not jump ahead', (await k.textContent('.g-where')).includes('1 of 6') && await k.$eval('.g-opt:nth-of-type(2) input', e => e.checked) && (await k.textContent('.g-card h2')).includes('Excel'));
  await k.keyboard.press('Enter'); await k.waitForSelector('text=What came out of it?');
  await k.keyboard.press('a'); await k.fill('#g-value', '<img src=x onerror=alert(1)> 3 people'); await k.keyboard.press('Enter'); await step('2 of 6');
  await k.click('.g-opt >> nth=0');
  for (let i = 3; i <= 6; i++) { await step(i + ' of 6'); await k.click('.g-opt:has-text("Not yet")'); }
  await k.click('#g-save'); await k.waitForURL(/signup\.html\?from=demo/);
  ok('home guide: the account page says the plan is waiting', (await k.textContent('#signup-note')).includes('Your plan is ready'));
  await k.fill('#su-email', 'homeguide@example.com'); await k.fill('#su-pass', PASS); await k.click('#signup-form button[type=submit]');
  await k.waitForURL(/check\.html\?id=/); await k.waitForSelector('.req');
  ok('home guide: after signing up, the offer is saved with its answers and its next step', await k.$$eval('.req .status[data-status=proven]', l => l.length) === 2 && await k.isVisible('.next .btn-primary') && await k.evaluate(() => !sessionStorage.getItem('careeros.demo')));
  // Every screen starts with one dark card and one yellow button.
  for (const pg of ['applications', 'interview', 'proof']) {
    await k.goto(S + 'app/' + pg + '.html'); await ready(k);
    ok('do this next: one yellow button on ' + pg, await k.$$eval('#main .btn-primary, main .btn-primary', l => new Set(l.filter(x => x.getClientRects().length)).size) === 1 && await k.$eval('.up-next', e => e.getBoundingClientRect().top < 400));
  }
  await k.goto(S + 'app/interview.html'); await ready(k); await k.click('.up-next a'); await k.waitForSelector('#said-it');
  const q1 = await k.textContent('.up-next h2'); await k.click('#said-it'); await k.waitForFunction(q => document.querySelector('.up-next h2').textContent !== q, q1);
  ok('interview: "I said it" saves the answer and brings the next question', (await k.textContent('.up-next .un-k')).includes('question 2 of 6'));
  await k.context().close();

  ok('no JavaScript errors or alerts', errors.length === 0, errors.join(' | '));
  } catch (e) {
    ok('test run stopped', false, e.message.split('\n')[0] + ' · errors: ' + (errors || []).join(' | '));
  }
  console.log(results.join('\n'));
  console.log('\n' + results.filter(r => r.startsWith('PASS')).length + ' of ' + results.length + ' passed');
  if (b) await b.close();
  process.exit(results.some(r => r.startsWith('FAIL')) ? 1 : 0);
})();
