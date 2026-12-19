// End-to-end test of the app v2: Today, Check a job, Applications,
// Interview sheet and My proof, in the browser and with an account
// (against the mock Supabase). Test values only, no real account.
const { chromium } = require('playwright');
const fs = require('fs');
const S = 'http://127.0.0.1:8767/';
const PASS = 'test-pass-123';
const results = [];
const ok = (name, cond, extra) => { results.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' · ' + extra : '')); };

const OFFER = [
  'Marketing Intern - Growth team (6 months)',
  'Nomad Coffee, Barcelona',
  '',
  'Responsibilities',
  '- Plan and publish content on Instagram',
  '- Build a monthly report in Power BI',
  '',
  'Requirements',
  '- Good command of Excel',
  '- Fluent English, Spanish is a plus',
  '- Good communication skills and team player',
  '',
  'Nice to have',
  '- Canva'
].join('\n');

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const read = async dl => fs.readFileSync(await dl.path(), 'utf8');

  // 1. A new user: Today shows where to start
  await p.goto(S + 'today.html');
  ok('Today: "Get started" for a new user', await p.isVisible('#setup') && (await p.textContent('#setup-count')).startsWith('0 of'));
  ok('Today: empty week explains the first step', await p.isVisible('#week-empty'));

  // 2. Check a job: reading the offer
  await p.goto(S + 'check.html');
  await p.fill('#offer', OFFER);
  await p.click('text=Find the requirements');
  const reqs = await p.$$eval('.req', els => els.map(e => e.querySelector('.req-name').textContent + (e.querySelector('.req-optional').hidden ? '' : '?')));
  ok('reads Power BI as Reporting', reqs.includes('Reporting'), reqs.join(','));
  ok('only Spanish is optional on its line', reqs.includes('Spanish?') && reqs.includes('English'));
  ok('a "Nice to have" heading marks Canva optional', reqs.includes('Canva and design?'));

  // 3. First project: visible button, the offer's skills first, linked everywhere
  ok('a visible "Add your first project" button', await p.isVisible('#add-first-project'));
  await p.click('#add-first-project');
  const order = await p.$$eval('#p-skills .check-option input', els => els.slice(0, 3).map(e => e.value));
  ok('the dialog lists the offer\'s skills first', order[0] === 'social' && order[1] === 'reporting', order.join(','));
  await p.fill('#p-name', 'Club Instagram');
  await p.fill('#p-what', 'Ran the club Instagram for one semester and designed the posts in Canva.');
  await p.check('#p-skills input[value="social"]');
  await p.check('#p-skills input[value="design"]');
  await p.click('#project-form button[type=submit]');
  await p.waitForTimeout(150);
  const linked = await p.$$eval('.req', els => els.filter(e => e.querySelector('.req-select').value).map(e => e.querySelector('.req-name').textContent));
  ok('a new project is linked to every requirement it proves', linked.includes('Social media') && linked.includes('Canva and design'), linked.join(','));
  ok('the page says how many requirements have no project', (await p.textContent('#unlinked-note')).includes('no project yet'));

  // 4. Next step: the 5-minute result first, then a quick task before a long one
  await p.click('#to-result');
  ok('next step: add the result first', (await p.textContent('#next-title')).startsWith('Add the result'));
  await p.click('#do-next');
  await p.fill('#p-result', 'Followers went from 310 to 870 in 4 months.');
  await p.click('#project-form button[type=submit]');
  await p.waitForTimeout(150);
  ok('then a quick task (minutes) before a long one', (await p.textContent('#next-time')).includes('10 minutes'), await p.textContent('#next-title'));

  // 5. Plan the step for a day: a calendar file
  const [ics] = await Promise.all([p.waitForEvent('download'), p.click('#plan-add')]);
  const icsText = await read(ics);
  ok('plan: an iCalendar file with the day', /BEGIN:VEVENT[\s\S]*DTSTART;VALUE=DATE:\d{8}/.test(icsText) && icsText.includes('\r\n'));

  // 6. Save in the browser
  await p.click('#save-check');
  await p.click('#save-local');
  await p.waitForTimeout(150);
  ok('saved, with links to Applications and the interview sheet', (await p.textContent('#save-status')).includes('Applications'));

  // 7. Applications: status, deadline, details, calendar
  await p.goto(S + 'checks.html');
  ok('company read from the offer', (await p.textContent('.app-company')).trim() === 'Nomad Coffee');
  await p.selectOption('.app-status', 'applied');
  await p.waitForTimeout(150);
  ok('status change is confirmed', (await p.textContent('#checks-status')).includes('Applied'));
  const soon = new Date(Date.now() + 2 * 86400000);
  const iso = soon.getFullYear() + '-' + String(soon.getMonth() + 1).padStart(2, '0') + '-' + String(soon.getDate()).padStart(2, '0');
  await p.fill('.app-deadline', iso);
  await p.dispatchEvent('.app-deadline', 'change');
  await p.waitForTimeout(150);
  ok('a close deadline is shown in red words', await p.isVisible('.check-date .due-soon'));
  await p.click('.app-more summary');
  await p.fill('.app-url', 'www.bad');
  await p.click('.app-save');
  ok('a wrong link shows an error next to the field', await p.isVisible('.app-url-error'));
  await p.fill('.app-url', 'https://example.com/offer');
  await p.fill('.app-notes', 'Ask Marta about the team.');
  await p.click('.app-save');
  await p.waitForTimeout(150);
  ok('details saved', (await p.textContent('#checks-status')).includes('Details saved'));
  const [cal] = await Promise.all([p.waitForEvent('download'), p.click('.app-calendar')]);
  ok('deadline to calendar', (await read(cal)).includes('SUMMARY:Deadline'));
  await p.reload();
  ok('status and deadline stay after reload', (await p.$eval('.app-status', e => e.value)) === 'applied' && (await p.$eval('.app-deadline', e => e.value)) === iso);

  // 8. Interview sheet
  await p.click('.app-interview');
  await p.waitForSelector('#iv-sheet:not([hidden])');
  const items = await p.$$('.iv-item');
  ok('one answer per requirement', items.length === reqs.length, items.length + ' of ' + reqs.length);
  ok('a proven skill gets a STAR example and a spoken version', (await p.textContent('.iv-item >> nth=0')).includes('Say it like this'));
  const honest = await p.$$eval('.iv-item', els => els.some(e => e.textContent.includes('Be honest')));
  ok('a missing skill gets an honest answer', honest);
  await p.check('.iv-check >> nth=0');
  await p.waitForTimeout(150);
  ok('practised answers are counted', (await p.textContent('#iv-progress')).startsWith('Practised 1'));
  await p.reload();
  ok('practised answers stay after reload', await p.isChecked('.iv-check >> nth=0'));

  // 9. Today with data
  await p.goto(S + 'today.html');
  ok('Today: one step for the application', (await p.$$('#week-list > li')).length === 1);
  ok('Today: the skill missing most often', (await p.$$('#gaps-list > li')).length > 0);
  ok('Today: real progress in "Get started"', !(await p.textContent('#setup-count')).startsWith('0 of'));

  // 10. My proof: the map and the download of my data
  await p.goto(S + 'proof.html');
  ok('proof map: Social media can be proven', (await p.textContent('#map-proven')).includes('Social media'));
  ok('proof map: Excel is asked and missing', (await p.textContent('#map-missing')).includes('Excel'));
  ok('a project says where it is used', (await p.textContent('.project-used')).includes('1 application'));
  const [json] = await Promise.all([p.waitForEvent('download'), p.click('#export-data')]);
  const data = JSON.parse(await read(json));
  ok('download my data: projects and applications in JSON', data.projects.length === 1 && data.applications.length === 1 && data.applications[0].meta.status === 'applied');

  // 11. With an account: the application details move and stay
  await p.goto(S + 'account.html?mode=signup');
  await p.fill('#su-name', 'Lucía');
  await p.fill('#su-email', 'app-test@example.com');
  await p.fill('#su-pass', PASS);
  await p.click('#signup-form button[type=submit]');
  await p.waitForSelector('#acc-me:not([hidden])');
  await p.goto(S + 'checks.html');
  ok('account: the application moved with its status', (await p.$eval('.app-status', e => e.value)) === 'applied');
  await p.selectOption('.app-status', 'interview');
  await p.waitForTimeout(200);
  await p.reload();
  ok('account: a new status is saved in the account', (await p.$eval('.app-status', e => e.value)) === 'interview');
  ok('account: the menu counts active applications', (await p.textContent('#nav-count')).trim() === '1');
  await p.goto(S + 'today.html');
  ok('account: Today greets the user', (await p.textContent('#today-title')).trim() === 'Hi, Lucía');
  ok('account: interview stage asks to practise', (await p.textContent('#week-list')).includes('Practise your interview answers'));

  ok('no page errors', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  await b.close();
  process.exit(results.some(r => r.startsWith('FAIL')) ? 1 : 0);
})();
