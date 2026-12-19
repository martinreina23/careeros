/* =========================================================
   CareerOS · app.js
   Loaded with "defer" on every page: it runs after the HTML is
   read, so it never blocks the first paint.
   Rule we follow: HTML first, CSS second, JavaScript only where
   the page needs behaviour. JavaScript changes classes and text;
   CSS decides how things look.

   Sections:
   1 Helpers · 2 Data · 2b Saved data (browser or account)
   2c Applications · 3 Proof rules · 4 Measurement · 5 Menu
   6 Forms and dialogs · 7 Check a job · 8 My proof
   9 Applications page · 9b Today · 9c Interview sheet
   10 Universities form · 11 Account · 12 Start
   ========================================================= */
(function () {
  'use strict';

  /* 1. HELPERS --------------------------------------------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  // Local storage can be blocked (private mode, browser settings).
  // Every read and write is wrapped, so the page never breaks.
  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (e) { /* nothing to remove */ }
    }
  };
  const KEYS = { projects: 'careeros.projects', checks: 'careeros.checks', pending: 'careeros.pending' };

  // Accounts (cloud.js). Without a Supabase project, everything stays in the browser.
  const cloud = window.CareerCloud || { enabled: false, ready: Promise.resolve(null), isLoggedIn: () => false, user: () => null, onChange: () => {}, newId: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8), isUuid: () => false };
  const signedIn = () => cloud.isLoggedIn();
  const uid = () => cloud.newId();

  // Text for screen readers only, e.g. "Edit" + " Campaign tracker"
  function hiddenText(text) {
    const span = document.createElement('span');
    span.className = 'visually-hidden';
    span.textContent = ' ' + text;
    return span;
  }

  // Joins a list in plain English: "Excel, Reporting and English"
  function listText(items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  }

  // "Built a tracker" -> "built a tracker", but "SQL course" stays.
  const lowerFirst = t => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
  const endDot = t => (/[.!?]$/.test(t.trim()) ? t.trim() : t.trim() + '.');

  // Dates are days without a time ("2026-12-24"), in the user's own time zone.
  const isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  function toDay(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function fromDay(iso) {
    const p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function daysUntil(iso) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((fromDay(iso) - today) / 86400000);
  }
  function whenText(iso) {
    const n = daysUntil(iso);
    if (n === 0) return 'today';
    if (n === 1) return 'tomorrow';
    if (n === -1) return 'yesterday';
    return n > 0 ? 'in ' + n + ' days' : (-n) + ' days ago';
  }
  const dayText = iso => fromDay(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

  // An icon from the sprite at the top of the page (decorative: hidden from screen readers).
  function icon(id, cls) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    return svg;
  }

  // Makes a file in the browser and saves it: no server is needed.
  function download(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], { type: type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // A one-day event in iCalendar format (RFC 5545): Google Calendar,
  // Outlook and Apple Calendar open it. Text is escaped and long lines
  // are folded, as the standard asks.
  function calendarEvent(iso, title, details) {
    const esc = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const fold = line => line.match(/.{1,60}/g).join('\r\n ');
    const next = fromDay(iso);
    next.setDate(next.getDate() + 1);
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CareerOS//Student project//EN', 'BEGIN:VEVENT',
      'UID:' + uid() + '@careeros', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + iso.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + toDay(next).replace(/-/g, ''),
      fold('SUMMARY:' + esc(title)), fold('DESCRIPTION:' + esc(details)), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
  }


  /* 2. DATA -------------------------------------------------
     The demo reads offers with a list of keywords, not with AI.
     A real version would use AI on a server: an API key must
     never be inside a public web page. */
  const SKILLS = [
    { id: 'excel', label: 'Excel', re: [/\bexcel\b/i, /\bspreadsheets?\b/i, /\bpivot tables?\b/i, /\bhojas? de c[aá]lculo/i] },
    { id: 'teamwork', label: 'Teamwork', re: [/\bteam ?work\b/i, /\bteam players?\b/i, /\bwork(?:ing)? (?:in|as) a team\b/i, /\bcollaborat\w*/i, /\btrabajo en equipo/i] },
    { id: 'communication', label: 'Communication', re: [/\bcommunicat\w*/i, /\bpresent(?:ing|ation|ations|s)?\b/i, /\bpublic speaking\b/i, /\bcomunicaci/i, /\bpresentaciones/i] },
    { id: 'reporting', label: 'Reporting', re: [/\breport(?:s|ing)?\b/i, /\bdashboards?\b/i, /\bkpis?\b/i, /\bpower ?bi\b/i, /\btableau\b/i, /\blooker studio\b/i, /\binformes?\b/i] },
    { id: 'english', label: 'English', re: [/\benglish\b/i, /\bingl[eé]s/i] },
    { id: 'spanish', label: 'Spanish', re: [/\bspanish\b/i, /\bespa[nñ]ol\b/i] },
    { id: 'analytics', label: 'Google Analytics', re: [/\bgoogle analytics\b/i, /\bga4\b/i, /\bweb analytics\b/i] },
    { id: 'data', label: 'Data analysis', re: [/\bdata analys[ie]s\b/i, /\banaly[sz](?:e|ing) data\b/i, /\banalytical (?:skills|mind|thinking)\b/i, /\ban[aá]lisis de datos/i] },
    { id: 'social', label: 'Social media', re: [/\bsocial media\b/i, /\binstagram\b/i, /\btiktok\b/i, /\bcommunity manag\w*/i, /\bredes sociales/i] },
    { id: 'writing', label: 'Copywriting', re: [/\bcopywriting\b/i, /\bwrit(?:e|ing) (?:short )?(?:posts|content|copy)\b/i, /\bcontent creation\b/i] },
    { id: 'design', label: 'Canva and design', re: [/\bcanva\b/i, /\bfigma\b/i, /\bphotoshop\b/i, /\badobe\b/i] },
    { id: 'sql', label: 'SQL', re: [/\bsql\b/i] },
    { id: 'python', label: 'Python', re: [/\bpython\b/i] },
    { id: 'crm', label: 'CRM', re: [/\bcrm\b/i, /\bsalesforce\b/i, /\bhubspot\b/i] },
    { id: 'abtest', label: 'A/B testing', re: [/\ba\/b[ -]?test\w*/i, /\bab testing\b/i, /\bsplit test\w*/i, /\btests? a\/b\b/i] },
    { id: 'seo', label: 'SEO and ads', re: [/\bseo\b/i, /\bsem\b/i, /\bgoogle ads\b/i] },
    { id: 'pm', label: 'Project management', re: [/\bproject management\b/i, /\bmanag(?:e|ing) projects\b/i, /\btrello\b/i, /\basana\b/i] },
    { id: 'research', label: 'Market research', re: [/\bmarket research\b/i, /\bsurveys?\b/i, /\bcompetitor analysis\b/i, /\binvestigaci[oó]n de mercados?/i] },
    { id: 'customer', label: 'Customer service', re: [/\bcustomer (?:service|care|support)\b/i, /\batenci[oó]n al cliente/i] },
    { id: 'sales', label: 'Sales', re: [/\bsales\b/i, /\bselling\b/i, /\bventas\b/i] },
    { id: 'leadership', label: 'Leadership', re: [/\bleadership\b/i, /\blead(?:ing)? (?:a )?teams?\b/i, /\bliderazgo\b/i] }
  ];
  const SKILL = Object.fromEntries(SKILLS.map(s => [s.id, s]));

  // Missing skills that take minutes, not evenings: they come first.
  const QUICK = { english: 'About 10 minutes', spanish: 'About 10 minutes', teamwork: 'About 15 minutes', leadership: 'About 15 minutes' };

  // The question an interviewer is likely to ask for each skill
  // (behaviour-based questions, as careers services teach them).
  const QUESTIONS = {
    excel: 'Tell me about a time you used Excel to organise or analyse information.',
    teamwork: 'Tell me about a time you worked in a team. What was your part?',
    communication: 'Tell me about a time you explained or presented something to a group.',
    reporting: 'Tell me about a report you made. Who used it, and what did it change?',
    english: 'Tell me about a project you did in English.',
    spanish: 'Tell me about a project you did in Spanish.',
    analytics: 'How have you measured the results of a website or a campaign?',
    data: 'Tell me about a time you used data to answer a question.',
    social: 'Tell me about content you made for social media. How did it perform?',
    writing: 'Tell me about something you wrote. Who was it for, and did it work?',
    design: 'Tell me about something you designed. What was the goal?',
    sql: 'Tell me about a question you answered with SQL.',
    python: 'Tell me about something you built or automated with Python.',
    crm: 'How have you kept track of customers or contacts?',
    seo: 'How would you get more people to find a website?',
    pm: 'Tell me about a project you organised. How did you keep it on time?',
    research: 'Tell me about a time you researched a market or competitors.',
    customer: 'Tell me about a difficult customer and what you did.',
    sales: 'Tell me about a time you convinced someone to say yes.',
    leadership: 'Tell me about a time you led a group.',
    abtest: 'Tell me about a time you tested two options to see which worked better.'
  };
  const label = id => (SKILL[id] ? SKILL[id].label : id);

  // One concrete task per skill: what to do when it is missing.
  const TASKS = {
    excel: 'Build a small sheet from a free dataset with one pivot table and one chart, and write one line on what it shows.',
    teamwork: 'Write down one group project: your role, how many people, and what the group delivered.',
    communication: 'Present one of your projects in 2 minutes, in class or on video, and write down one piece of feedback.',
    reporting: 'Take a free dataset and write a one-page weekly report: 3 numbers, 1 chart and 1 recommendation.',
    english: 'Add a certificate or a project you did in English.',
    spanish: 'Add a certificate or a project you did in Spanish.',
    analytics: 'Do the free Google Analytics course and write down one thing the demo account data shows.',
    data: 'Answer one question with a free dataset: what you asked, what you found and the number that proves it.',
    social: 'Plan and post 5 pieces of content for a real account, and note the reach of the best one.',
    writing: 'Write 5 short posts for a brand you like and ask one person for feedback.',
    design: 'Make 3 posts in Canva for a real account and note which one worked best.',
    sql: 'Do a short SQL course and answer 3 business questions with a public dataset.',
    python: 'Do a Python basics course and automate one small task you do every week.',
    crm: 'Do a free CRM course and set up a small contact list for a club or a project.',
    seo: 'Improve one page of a small site for one keyword and note its position before and after.',
    pm: 'Plan a small event in Trello: tasks, owners and dates. Then write down what happened.',
    research: 'Run a 10-question survey with 20 people and write down the 3 main findings.',
    customer: 'Write down one time you helped a customer or a user, and what came out of it.',
    sales: 'Write down one time you sold something or convinced someone, with the result.',
    leadership: 'Write down one time you led a group: how many people, what you decided, and the result.',
    abtest: 'Run a small A/B test: two versions of one post or email for the same audience, and write down which one won and by how much.'
  };

  // A fictional offer to try the tool in one click.
  const SAMPLE_OFFER = [
    'Junior Marketing Analyst (internship, 6 months)',
    'Calma Cosmetics, Barcelona. Fictional company for this demo.',
    '',
    'What you will do',
    '- Keep our campaign trackers up to date in Excel',
    '- Build weekly reports on campaign results',
    '- Present the results to the marketing team every Friday',
    '- Work with the product team on new launches',
    '',
    'What we are looking for',
    '- Final-year student in Business, Marketing or similar',
    '- Good level of English',
    '- Teamwork and good communication',
    '- Nice to have: Google Analytics'
  ].join('\n');

  // Four projects of a fictional student, Lucía, to try the tool fast.
  const EXAMPLE_PROJECTS = [
    { id: 'ex-tracker', name: 'Campaign tracker (class project)', what: 'Built an Excel tracker for a 4-week social media campaign in the Digital Marketing class.', result: '', link: '', skills: ['excel', 'reporting'] },
    { id: 'ex-launch', name: 'Launch plan for a snack brand (group project)', what: 'Planned a product launch in a team of 4 and presented it to the class.', result: 'Chosen as the best plan of 6 groups.', link: '', skills: ['teamwork', 'communication', 'research'] },
    { id: 'ex-shop', name: 'Part-time job at a clothing shop', what: 'Helped customers and kept the stock list up to date at weekends.', result: 'Helped about 40 customers per shift.', link: '', skills: ['customer', 'sales', 'teamwork'] },
    { id: 'ex-erasmus', name: 'Erasmus semester in Dublin', what: 'Studied one semester in English.', result: 'Passed all 5 subjects in English.', link: '', skills: ['english'] }
  ];

  // Adds the examples that are not there yet (same name = already there).
  async function loadExamples() {
    const names = db.projects.map(p => p.name.toLowerCase());
    const add = EXAMPLE_PROJECTS
      .filter(ex => names.indexOf(ex.name.toLowerCase()) < 0)
      .map(ex => Object.assign({}, ex, { id: uid(), skills: ex.skills.slice() }));
    await data.saveProjects(add);
    track('examples_loaded');
  }


  /* 2b. SAVED DATA ------------------------------------------
     One place decides where data lives:
     - logged out: in this browser (local storage);
     - logged in: in the user's account (Supabase), and nothing
       personal stays in the browser.
     The pages only read "db" and call "data". */
  const db = { projects: [], checks: [] };

  const data = {
    async load() {
      if (signedIn()) {
        const both = await Promise.all([cloud.listProjects(), cloud.listChecks()]);
        db.projects = both[0];
        db.checks = both[1];
      } else {
        db.projects = store.get(KEYS.projects, []);
        db.checks = store.get(KEYS.checks, []);
      }
    },
    async saveProjects(list) {
      if (!list.length) return;
      if (signedIn()) await cloud.saveProjects(list);
      list.forEach(p => {
        const i = db.projects.findIndex(x => x.id === p.id);
        if (i >= 0) db.projects[i] = p; else db.projects.push(p);
      });
      if (!signedIn() && !store.set(KEYS.projects, db.projects)) throw new Error('Your browser blocks saving. Try another browser or create an account.');
    },
    async deleteProject(id) {
      if (signedIn()) await cloud.deleteProject(id);
      db.projects = db.projects.filter(p => p.id !== id);
      if (!signedIn()) store.set(KEYS.projects, db.projects);
    },
    async saveCheck(check) {
      if (signedIn()) await cloud.saveChecks([check]);
      const i = db.checks.findIndex(c => c.id === check.id);
      if (i >= 0) db.checks[i] = check; else db.checks.unshift(check);
      if (!signedIn() && !store.set(KEYS.checks, db.checks)) throw new Error('Your browser blocks saving. Try another browser or create an account.');
    },
    async deleteCheck(id) {
      if (signedIn()) await cloud.deleteCheck(id);
      db.checks = db.checks.filter(c => c.id !== id);
      if (!signedIn()) store.set(KEYS.checks, db.checks);
    },
    async deleteAll() {
      if (signedIn()) await cloud.deleteAllData();
      else { store.remove(KEYS.projects); store.remove(KEYS.checks); }
      db.projects = [];
      db.checks = [];
    }
  };

  // After logging in: the projects and checks made before, in this
  // browser, move to the account. Then they are removed from the browser.
  async function moveLocalData() {
    const localProjects = store.get(KEYS.projects, []);
    const localChecks = store.get(KEYS.checks, []);
    const pending = store.get(KEYS.pending, null);
    if (pending && pending.reqs && !localChecks.some(c => c.id === pending.id)) localChecks.unshift(pending);
    if (!localProjects.length && !localChecks.length) return null;

    const inAccount = await cloud.listProjects();
    const byName = {};
    inAccount.forEach(p => { byName[p.name.toLowerCase()] = p.id; });
    const ids = {};
    const projects = [];
    localProjects.forEach(p => {
      const same = byName[String(p.name).toLowerCase()];
      ids[p.id] = same || (cloud.isUuid(p.id) ? p.id : uid());
      if (!same) projects.push(Object.assign({}, p, { id: ids[p.id] }));
    });
    const checks = localChecks.map(c => Object.assign({}, c, {
      id: cloud.isUuid(c.id) ? c.id : uid(),
      savedAt: c.savedAt || new Date().toISOString(),
      reqs: (c.reqs || []).map(r => Object.assign({}, r, { projectId: r.projectId ? (ids[r.projectId] || r.projectId) : null }))
    }));

    if (projects.length) await cloud.saveProjects(projects);
    if (checks.length) await cloud.saveChecks(checks);
    store.remove(KEYS.projects);
    store.remove(KEYS.checks);
    store.remove(KEYS.pending);
    return { projects: projects.length, checks: checks.length, pendingId: pending && pending.reqs ? checks[0].id : null };
  }


  /* 2c. APPLICATIONS ---------------------------------------
     Each saved check is one application. Its details live in
     check.meta: company, status, deadline, link, notes, the answers
     the student practised and the day planned for the next step. */
  const STAGES = [
    { id: 'preparing', label: 'Preparing' },
    { id: 'applied', label: 'Applied' },
    { id: 'interview', label: 'Interview' },
    { id: 'offer', label: 'Offer' },
    { id: 'closed', label: 'Closed' }
  ];
  const stageLabel = id => (STAGES.find(x => x.id === id) || STAGES[0]).label;

  // The company is usually the second line of an offer: "Nomad Coffee, Barcelona".
  function companyOf(text) {
    const lines = String(text || '').split('\n').map(l => l.trim()).filter(Boolean);
    const second = lines[1] || '';
    if (!second || second.length > 80 || /^(about|what|who|responsibilities|requirements|the role)\b/i.test(second)) return '';
    return second.split(/\s[–-]\s|[,.·|]/)[0].trim().slice(0, 80);
  }

  function metaOf(c) {
    const m = (c && c.meta) || {};
    return {
      company: typeof m.company === 'string' ? m.company : companyOf(c && c.text),
      status: STAGES.some(x => x.id === m.status) ? m.status : 'preparing',
      deadline: isDay(m.deadline) ? m.deadline : '',
      url: typeof m.url === 'string' ? m.url : '',
      notes: typeof m.notes === 'string' ? m.notes : '',
      practiced: Array.isArray(m.practiced) ? m.practiced.filter(x => SKILL[x]) : [],
      planned: isDay(m.planned) ? m.planned : ''
    };
  }
  const isActive = c => ['offer', 'closed'].indexOf(metaOf(c).status) < 0;
  const appName = c => (metaOf(c).company ? c.title + ' · ' + metaOf(c).company : c.title);

  // Saves new details of one application (status, deadline…).
  async function saveMeta(check, changes) {
    const updated = Object.assign({}, check, { meta: Object.assign(metaOf(check), changes) });
    await data.saveCheck(updated);
    return updated;
  }

  // Active applications first, the closest deadline first, then the newest.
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

  // One small line for a deadline: "Deadline in 3 days" (red when close).
  function deadlineEl(iso) {
    const span = document.createElement('span');
    if (!iso) return span;
    const n = daysUntil(iso);
    span.textContent = (n < 0 ? 'Deadline passed ' : 'Deadline ') + whenText(iso) + ' (' + dayText(iso) + ')';
    if (n >= 0 && n <= 3) span.className = 'due-soon';
    return span;
  }

  // The proof of one application as a bar of three colours. Decorative:
  // the words next to it ("3 of 6 proven…") say the same.
  function proofBar(c) {
    const bar = document.createElement('span');
    bar.className = 'proofbar';
    bar.setAttribute('aria-hidden', 'true');
    [['proven', c.proven], ['partly', c.partly], ['missing', c.missing]].forEach(([k, n]) => {
      if (!n) return;
      const part = document.createElement('span');
      part.className = 'pb-' + k;
      part.style.flexGrow = n;
      bar.append(part);
    });
    return bar;
  }

  function stageEl(id) {
    const span = document.createElement('span');
    span.className = 'stage';
    span.dataset.stage = id;
    span.textContent = stageLabel(id);
    return span;
  }

  // The step for one application depends on where it is:
  // preparing -> the proof step; interview -> practise the answers.
  function stepFor(check) {
    const m = metaOf(check);
    const rows = buildRows(check.reqs || [], db.projects);
    const n = rows.length ? nextStep(rows) : null;
    if (m.status === 'interview') {
      const total = rows.length;
      const done = m.practiced.filter(sk => rows.some(r => r.skill === sk)).length;
      if (done < total) {
        return { type: 'practise', title: 'Practise your interview answers (' + done + ' of ' + total + ' done).', time: 'About 20 minutes', href: 'interview.html?id=' + encodeURIComponent(check.id), action: 'Open the interview sheet' };
      }
      return { type: 'ready', title: 'You are ready: read your sheet once more before the interview.', time: '', href: 'interview.html?id=' + encodeURIComponent(check.id), action: 'Open the interview sheet' };
    }
    if (!n) return { type: 'empty', title: 'Add the requirements of this offer.', time: '', href: 'check.html?id=' + encodeURIComponent(check.id), action: 'Open the check' };
    if (n.type === 'ready' && m.status === 'preparing') {
      return { type: 'apply', title: 'Send your application: every required skill is proven.', time: '', href: m.url && isUrl(m.url) ? m.url : 'checks.html', action: m.url && isUrl(m.url) ? 'Open the offer' : 'Mark it as applied' };
    }
    if (n.type === 'ready') return { type: 'ready', title: 'Prepare your interview with your proof.', time: 'About 20 minutes', href: 'interview.html?id=' + encodeURIComponent(check.id), action: 'Open the interview sheet' };
    return { type: n.type, title: n.title, time: n.time, href: 'check.html?id=' + encodeURIComponent(check.id), action: n.type === 'result' ? 'Add the result' : 'Open the check' };
  }


  /* 3. PROOF RULES ------------------------------------------
     The whole product logic in a few rules you can explain:
     - Proven  = a linked project that has a result.
     - Partly  = a linked project without a result.
     - Missing = no project linked.
     - Next step = the smallest action that turns one requirement
       into proven: first add a missing result (minutes), then
       build new proof (evenings). */

  // Words that mark a requirement as optional in an offer.
  const OPTIONAL = /nice to have|is a plus|\ba plus\b|desirable|preferred|valorable|se valorar|deseable/i;

  // Finds the skills in the offer, in the order they appear, and marks
  // a skill as optional when its line says "nice to have" (or similar).
  function detectSkills(text) {
    const lines = text.split('\n');
    // The last heading above each line ("Nice to have:", "Requirements"):
    // a short line without a bullet, or a line that ends with ":".
    let heading = '';
    const headingOf = lines.map(line => {
      const t = line.trim();
      const isBullet = /^[-*•·]/.test(t);
      const hasSkill = SKILLS.some(s => s.re.some(r => r.test(t)));
      if (t && !isBullet && (/:$/.test(t) || (t.split(/\s+/).length <= 4 && !hasSkill))) heading = t;
      return heading;
    });
    return SKILLS
      .map(s => {
        const hits = s.re.map(r => text.search(r)).filter(i => i >= 0);
        return { id: s.id, at: hits.length ? Math.min.apply(null, hits) : -1 };
      })
      .filter(x => x.at >= 0)
      .sort((a, b) => a.at - b.at)
      .map(x => ({ id: x.id, optional: isOptional(text, x.at, lines, headingOf) }));
  }

  // A skill is optional only if its own part of the sentence says so
  // ("Fluent English, Spanish is a plus": only Spanish), if the line starts
  // with "Nice to have:", or if it is listed under a "Nice to have" heading.
  function isOptional(text, at, lines, headingOf) {
    const lineIndex = text.slice(0, at).split('\n').length - 1;
    const line = lines[lineIndex];
    const col = at - (text.lastIndexOf('\n', at - 1) + 1);
    const start = Math.max(line.lastIndexOf(',', col), line.lastIndexOf(';', col)) + 1;
    const ends = [line.indexOf(',', col), line.indexOf(';', col)].filter(i => i >= 0);
    const clause = line.slice(start, ends.length ? Math.min.apply(null, ends) : line.length);
    if (OPTIONAL.test(clause)) return true;
    const colon = line.indexOf(':');
    if (colon >= 0 && colon < col && OPTIONAL.test(line.slice(0, colon))) return true;
    const heading = headingOf[lineIndex];
    return heading !== line.trim() && OPTIONAL.test(heading);
  }

  // The first line of the offer is its title.
  function titleOf(text) {
    const first = text.split('\n').map(l => l.trim()).find(Boolean) || 'Job offer';
    return first.length > 90 ? first.slice(0, 87) + '…' : first;
  }

  // Projects that show a skill, those with a result first.
  function projectsFor(skill, projects) {
    return projects
      .filter(p => p.skills.indexOf(skill) >= 0)
      .sort((a, b) => Number(Boolean(b.result)) - Number(Boolean(a.result)));
  }

  function autoLink(skill, projects) {
    const best = projectsFor(skill, projects)[0];
    return best ? best.id : null;
  }

  function statusOf(project) {
    if (!project) return 'missing';
    return project.result && project.result.trim() ? 'proven' : 'partly';
  }

  // A requirement is { skill, projectId, optional }. A row adds the project and its status.
  function buildRows(reqs, projects) {
    return reqs.map(r => {
      const project = projects.find(p => p.id === r.projectId && p.skills.indexOf(r.skill) >= 0) || null;
      return { skill: r.skill, optional: Boolean(r.optional), project: project, status: statusOf(project) };
    });
  }

  function countStatus(rows) {
    const c = { proven: 0, partly: 0, missing: 0, total: rows.length };
    rows.forEach(r => { c[r.status] += 1; });
    return c;
  }

  // Words, never a percentage.
  function summaryText(c) {
    return c.proven + ' of ' + c.total + ' proven · ' + c.partly + ' partly · ' + c.missing + ' missing';
  }

  // Required skills come first. A "nice to have" skill is never the next step.
  function nextStep(rows) {
    const required = rows.filter(r => !r.optional);
    const optionalLeft = rows.filter(r => r.optional && r.status !== 'proven').map(r => label(r.skill));
    const partly = required.find(r => r.status === 'partly');
    if (partly) {
      const same = required
        .filter(r => r.status === 'partly' && r.project.id === partly.project.id)
        .map(r => label(r.skill));
      const many = same.length > 1;
      return {
        type: 'result',
        skill: partly.skill,
        projectId: partly.project.id,
        title: 'Add the result to “' + partly.project.name + '”.',
        why: listText(same) + (many ? ' are' : ' is') + ' partly proven. A result, like a number or an outcome, makes ' + (many ? 'them' : 'it') + ' proven.',
        time: 'About 5 minutes',
        action: 'Add the result now'
      };
    }
    const missingRows = required.filter(r => r.status === 'missing');
    const missing = missingRows.find(r => QUICK[r.skill]) || missingRows[0];
    if (missing) {
      return {
        type: 'task',
        skill: missing.skill,
        title: TASKS[missing.skill] || 'Find one project that shows ' + label(missing.skill) + '.',
        why: label(missing.skill) + ' is missing. Already did something that shows it? Add it with the button. If not, this task gives you a first proof.',
        time: QUICK[missing.skill] || 'One or two evenings',
        action: 'Add a project for it'
      };
    }
    return {
      type: 'ready',
      title: 'Apply now, and use these projects as your examples in the interview.',
      why: optionalLeft.length
        ? 'Every required skill is proven. ' + listText(optionalLeft) + (optionalLeft.length > 1 ? ' are' : ' is') + ' only nice to have: you can add ' + (optionalLeft.length > 1 ? 'them' : 'it') + ' later.'
        : 'Every requirement in this offer is proven.',
      time: '',
      action: ''
    };
  }

  // Updates a status element: icon + word (+ colour from CSS).
  function setStatus(el, kind) {
    const words = { proven: 'Proven', partly: 'Partly proven', missing: 'Missing' };
    el.dataset.status = kind;
    $('use', el).setAttribute('href', '#i-' + kind);
    $('.status-word', el).textContent = words[kind];
  }


  /* 4. MEASUREMENT ------------------------------------------
     Events follow our tracking plan. They never contain personal
     data (no names, no texts), only counts and skill names.
     No analytics tool is loaded in this demo, so there are no
     cookies; the console shows the events, like GA4 DebugView. */
  window.dataLayer = window.dataLayer || [];
  function track(event, params) {
    const data = Object.assign({ event: event }, params || {});
    window.dataLayer.push(data);
    if (window.console) console.info('[CareerOS event]', data);
  }


  /* 5. MENU (small screens) ---------------------------------
     JavaScript only switches a class and aria-expanded;
     CSS decides how the open menu looks. */
  function initMenu() {
    const toggle = $('.nav-toggle');
    const nav = $('#site-nav');
    if (!toggle || !nav) return;
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });
  }


  /* 6. FORMS AND DIALOGS ------------------------------------ */

  // Shows or hides an error next to its field, and tells screen
  // readers (aria-invalid + aria-describedby). Returns true if OK.
  function setError(input, errorEl, isError) {
    errorEl.hidden = !isError;
    if (input) {
      if (isError) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
      const ids = (input.getAttribute('aria-describedby') || '').split(' ').filter(id => id && id !== errorEl.id);
      if (isError) ids.push(errorEl.id);
      input.setAttribute('aria-describedby', ids.join(' '));
    }
    return !isError;
  }

  const isUrl = value => /^https?:\/\/[^\s.]+\.\S+$/i.test(value);

  // The "Add / Edit project" dialog, shared by Check a job and My proof.
  let editingId = null;
  let onProjectSaved = null;

  function initProjectDialog() {
    const dialog = $('#project-dialog');
    if (!dialog) return;
    const form = $('#project-form');
    const box = $('#p-skills');

    SKILLS.forEach(s => {
      const option = document.createElement('label');
      option.className = 'check-option';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'skills';
      input.value = s.id;
      option.append(input, document.createTextNode(s.label));
      box.append(option);
    });

    $$('[data-close]', dialog).forEach(btn => btn.addEventListener('click', () => dialog.close()));

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const name = $('#p-name');
      const link = $('#p-link');
      const skills = $$('input[name="skills"]:checked', box).map(i => i.value);

      let ok = setError(name, $('#p-name-error'), !name.value.trim());
      ok = setError(link, $('#p-link-error'), link.value.trim() !== '' && !isUrl(link.value.trim())) && ok;
      ok = setError(null, $('#p-skills-error'), skills.length === 0) && ok;
      if (!ok) {
        const first = form.querySelector('[aria-invalid="true"]') || $('input', box);
        first.focus();
        return;
      }

      const fields = {
        name: name.value.trim().slice(0, 120),
        what: $('#p-what').value.trim().slice(0, 2000),
        result: $('#p-result').value.trim().slice(0, 1000),
        link: link.value.trim(),
        skills: skills
      };
      const editing = editingId && db.projects.some(p => p.id === editingId);
      const saved = Object.assign({ id: editing ? editingId : uid() }, fields);
      const button = $('button[type="submit"]', form);
      const formError = $('#p-form-error');
      button.disabled = true;
      try {
        await data.saveProjects([saved]);
      } catch (e) {
        formError.textContent = e.message;
        formError.hidden = false;
        button.disabled = false;
        return;
      }
      button.disabled = false;
      formError.hidden = true;
      track(editing ? 'project_updated' : 'project_added', { skills: skills.length, has_result: Boolean(fields.result) });
      dialog.close();
      if (onProjectSaved) onProjectSaved(saved);
    });
  }

  function openProjectDialog(options) {
    const o = options || {};
    const dialog = $('#project-dialog');
    if (!dialog) return;
    const p = o.project || null;
    editingId = p ? p.id : null;
    onProjectSaved = o.onSave || null;
    $('#project-dialog-title').textContent = p ? 'Edit project' : 'Add a project';
    $('#p-name').value = p ? p.name : '';
    $('#p-what').value = p ? p.what : '';
    $('#p-result').value = p ? p.result : '';
    $('#p-link').value = p ? p.link : '';
    const chosen = p ? p.skills : (o.skill ? [o.skill] : []);
    $$('input[name="skills"]', dialog).forEach(i => { i.checked = chosen.indexOf(i.value) >= 0; });
    // The skills this offer asks for come first: less to read (Hick's law).
    const box = $('#p-skills');
    const first = o.first || [];
    const optionEls = $$('.check-option', box);
    const rank = el => { const i = first.indexOf($('input', el).value); return i < 0 ? 100 + SKILLS.findIndex(x => x.id === $('input', el).value) : i; };
    optionEls.sort((a, b) => rank(a) - rank(b)).forEach(el => box.append(el));
    $('legend', box).textContent = first.length ? 'What does this project prove? (The skills this offer asks for come first.)' : 'What does this project prove?';
    setError($('#p-name'), $('#p-name-error'), false);
    setError($('#p-link'), $('#p-link-error'), false);
    setError(null, $('#p-skills-error'), false);
    $('#p-form-error').hidden = true;
    dialog.showModal();
    $(o.focus || '#p-name').focus();
  }

  // A confirmation before anything is deleted (heuristic 5: error prevention).
  function confirmDelete(text, onYes) {
    const dialog = $('#confirm-dialog');
    if (!dialog) return;
    $('#confirm-text').textContent = text;
    dialog.returnValue = '';
    dialog.addEventListener('close', () => {
      if (dialog.returnValue === 'yes') onYes();
    }, { once: true });
    dialog.showModal();
  }


  /* 7. CHECK A JOB ------------------------------------------ */
  function initCheck() {
    const offer = $('#offer');
    const offerError = $('#offer-error');
    const stepProof = $('#step-proof');
    const stepResult = $('#step-result');
    const list = $('#req-list');
    const tpl = $('#tpl-req');
    const addSelect = $('#add-req');
    const saveStatus = $('#save-status');
    let current = { id: null, title: '', text: '', reqs: [] };

    // A new project is linked to every requirement it proves that had no proof yet.
    function linkEverywhere(project) {
      current.reqs.forEach(r => {
        if (!r.projectId && project.skills.indexOf(r.skill) >= 0) r.projectId = project.id;
      });
    }
    const offerSkills = () => current.reqs.map(r => r.skill);

    function setStep(n) {
      [1, 2, 3].forEach(i => {
        const li = $('#stp-' + i);
        if (i === n) li.setAttribute('aria-current', 'step');
        else li.removeAttribute('aria-current');
        li.classList.toggle('is-done', i < n);
      });
    }

    function renderRows() {
      const projects = db.projects;
      const rows = buildRows(current.reqs, projects);
      list.replaceChildren();

      rows.forEach((row, i) => {
        const li = tpl.content.firstElementChild.cloneNode(true);
        $('.req-name', li).textContent = label(row.skill);
        $('.req-optional', li).hidden = !row.optional;
        setStatus($('.status', li), row.status);

        const select = $('.req-select', li);
        select.id = 'req-' + row.skill;
        $('.req-label', li).htmlFor = select.id;
        $('.req-label-skill', li).textContent = ' for ' + label(row.skill);
        select.append(new Option('No project yet', ''));
        projectsFor(row.skill, projects).forEach(p => {
          select.append(new Option(p.name + (p.result ? '' : ' (no result yet)'), p.id));
        });
        select.append(new Option('Add a new project…', '__new'));
        select.value = row.project ? row.project.id : '';

        select.addEventListener('change', () => {
          if (select.value === '__new') {
            select.value = row.project ? row.project.id : '';
            openProjectDialog({
              skill: row.skill,
              first: offerSkills(),
              onSave: saved => {
                current.reqs[i].projectId = saved.id;
                linkEverywhere(saved);
                refresh();
                const again = $('#req-' + row.skill);
                if (again) again.focus();
              }
            });
            return;
          }
          current.reqs[i].projectId = select.value || null;
          refresh();
          track('proof_linked', { skill: row.skill, status: statusOf(projects.find(p => p.id === select.value)) });
        });

        const remove = $('.req-remove', li);
        remove.textContent = 'Remove';
        remove.append(hiddenText(label(row.skill)));
        remove.addEventListener('click', () => {
          current.reqs.splice(i, 1);
          track('requirement_removed', { skill: row.skill });
          refresh();
          $('#proof-heading').focus();
        });

        list.append(li);
      });

      // "Add a requirement we missed": only skills not in the list yet.
      const used = current.reqs.map(r => r.skill);
      addSelect.replaceChildren();
      SKILLS.filter(s => used.indexOf(s.id) < 0).forEach(s => addSelect.append(new Option(s.label, s.id)));
      $('#add-req-form').hidden = addSelect.options.length === 0;

      $('#no-projects').hidden = projects.length > 0;
      $('#no-reqs').hidden = current.reqs.length > 0;
      const unlinked = rows.filter(r => !r.optional && !r.project).length;
      const note = $('#unlinked-note');
      note.hidden = !unlinked || !projects.length;
      note.textContent = unlinked === 1
        ? '1 requirement has no project yet. If you already did something that shows it, link or add it first: otherwise it counts as missing.'
        : unlinked + ' requirements have no project yet. If you already did something that shows them, link or add it first: otherwise they count as missing.';
      return rows;
    }

    function renderResult() {
      const rows = buildRows(current.reqs, db.projects);
      const c = countStatus(rows);
      const nextBox = $('.next', stepResult);
      if (!c.total) {
        $('#summary').textContent = 'Add at least one requirement to get your next step.';
        nextBox.hidden = true;
        return null;
      }
      nextBox.hidden = false;
      $('#summary').textContent = summaryText(c);
      const oldBar = $('#step-result .proofbar');
      if (oldBar) oldBar.remove();
      $('#summary').after(proofBar(c));
      const n = nextStep(rows);
      $('#next-title').textContent = n.title;
      $('#next-why').textContent = n.why;
      $('#next-time').textContent = n.time ? 'Time: ' + n.time : '';
      $('#next-time').hidden = !n.time;
      const btn = $('#do-next');
      btn.hidden = n.type === 'ready';
      btn.textContent = n.action;
      btn.onclick = () => {
        track('next_step_started', { type: n.type, skill: n.skill });
        if (n.type === 'result') {
          const project = db.projects.find(p => p.id === n.projectId);
          openProjectDialog({ project: project, focus: '#p-result', onSave: refresh });
        } else if (n.type === 'task') {
          openProjectDialog({
            skill: n.skill,
            first: offerSkills(),
            onSave: saved => {
              const req = current.reqs.find(r => r.skill === n.skill);
              if (req) req.projectId = saved.id;
              linkEverywhere(saved);
              refresh();
            }
          });
        }
      };
      // Plan the step for a day: an if-then plan makes people act
      // (Gollwitzer and Sheeran, 2006). Only a day, no time: less to decide.
      const planDay = $('#plan-day');
      planDay.min = toDay(new Date());
      if (!planDay.value) planDay.value = metaOf(current).planned || toDay(new Date(Date.now() + 86400000));
      $('#plan-box').hidden = n.type === 'ready';
      return { rows: rows, count: c, next: n };
    }

    function refresh() {
      renderRows();
      if (!stepResult.hidden) renderResult();
      saveStatus.textContent = '';
    }

    // After step 1 the long form folds into one line; it can be opened again.
    function foldOffer(folded) {
      $('#offer-form').hidden = folded;
      $('#offer-summary').hidden = !folded;
      $('#offer-summary-title').textContent = current.title;
    }

    function showProof() {
      stepProof.hidden = false;
      foldOffer(true);
      renderRows();
    }

    function showResult() {
      stepResult.hidden = false;
      const r = renderResult();
      setStep(3);
      const heading = $('#result-heading');
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
      if (r) {
        // Activation event: the user got value (a next step).
        track('next_step_shown', { proven: r.count.proven, partly: r.count.partly, missing: r.count.missing, type: r.next.type });
      }
    }

    // Open a saved check: check.html?id=… (only an id, never personal data)
    const params = new URLSearchParams(window.location.search);
    const savedId = params.get('id');
    if (savedId) {
      const saved = db.checks.find(c => c.id === savedId);
      if (saved) {
        current = JSON.parse(JSON.stringify(saved));
        offer.value = saved.text;
        showProof();
        showResult();
        if (params.get('saved') === '1') saveStatus.textContent = 'Saved in your account, with your projects.';
      }
    }

    $('#use-sample').addEventListener('click', () => {
      offer.value = SAMPLE_OFFER;
      setError(offer, offerError, false);
      offer.focus();
      track('sample_offer_used');
    });

    $('#offer-form').addEventListener('submit', event => {
      event.preventDefault();
      const text = offer.value.trim();
      if (text.length < 40) {
        offerError.textContent = 'The text is too short. Paste the full offer, including what they ask for.';
        setError(offer, offerError, true);
        offer.focus();
        return;
      }
      setError(offer, offerError, false);
      const projects = db.projects;
      const skills = detectSkills(text);
      current = { id: null, title: titleOf(text), text: text, reqs: skills.map(s => ({ skill: s.id, optional: s.optional, projectId: autoLink(s.id, projects) })) };
      stepResult.hidden = true;
      showProof();
      setStep(2);
      $('#proof-heading').focus();
      track('offer_pasted', { requirements: skills.length });
    });

    // Tell the user while typing that an error is fixed.
    offer.addEventListener('input', () => {
      if (offer.getAttribute('aria-invalid') === 'true' && offer.value.trim().length >= 40) setError(offer, offerError, false);
    });

    $('#add-req-form').addEventListener('submit', event => {
      event.preventDefault();
      const skill = addSelect.value;
      if (!skill) return;
      current.reqs.push({ skill: skill, optional: false, projectId: autoLink(skill, db.projects) });
      track('requirement_added', { skill: skill });
      refresh();
    });

    $('#load-examples-check').addEventListener('click', async () => {
      try {
        await loadExamples();
      } catch (e) {
        $('#examples-status').textContent = e.message;
        return;
      }
      current.reqs.forEach(r => { if (!r.projectId) r.projectId = autoLink(r.skill, db.projects); });
      refresh();
      $('#proof-heading').focus();
    });

    $('#to-result').addEventListener('click', showResult);

    $('#add-first-project').addEventListener('click', () => openProjectDialog({
      first: offerSkills(),
      onSave: saved => {
        linkEverywhere(saved);
        refresh();
        $('#proof-heading').focus();
      }
    }));

    $('#plan-add').addEventListener('click', async () => {
      const day = $('#plan-day').value;
      const status = $('#plan-status');
      if (!isDay(day)) { status.textContent = 'Choose a day first.'; return; }
      const step = $('#next-title').textContent;
      download('careeros-next-step.ics', 'text/calendar', calendarEvent(day, 'CareerOS: ' + step, appName(current) + '. ' + $('#next-why').textContent));
      current.meta = Object.assign(metaOf(current), { planned: day });
      if (current.id && db.checks.some(c => c.id === current.id)) {
        try { await data.saveCheck(recordOf()); } catch (e) { /* the file is downloaded anyway */ }
      }
      status.textContent = 'Planned for ' + dayText(day) + '. Open the downloaded file to add it to your calendar.';
      track('step_planned', { days_ahead: daysUntil(day) });
    });

    $('#edit-offer').addEventListener('click', () => {
      foldOffer(false);
      setStep(1);
      offer.focus();
    });

    // The details of the application: what the user set, or guessed from the offer.
    const recordOf = () => ({ id: current.id || uid(), title: current.title, text: current.text, reqs: current.reqs, meta: metaOf(current), savedAt: new Date().toISOString() });

    async function saveCurrent() {
      const record = recordOf();
      saveStatus.replaceChildren();
      try {
        await data.saveCheck(record);
      } catch (e) {
        saveStatus.textContent = 'We could not save it. ' + e.message;
        return;
      }
      current.id = record.id;
      current.meta = record.meta;
      const link = document.createElement('a');
      link.href = 'checks.html';
      link.textContent = 'Applications';
      const iv = document.createElement('a');
      iv.href = 'interview.html?id=' + encodeURIComponent(record.id);
      iv.textContent = 'prepare the interview';
      saveStatus.append(signedIn() ? 'Saved in your account. Track it in ' : 'Saved in this browser. Track it in ', link, ', or ', iv, '.');
      track('check_saved', { requirements: current.reqs.length, account: signedIn() });
    }

    // Value first, then the ask: without an account, saving is the moment
    // to offer one. The check waits in this tab until the user logs in.
    const prompt = $('#save-prompt');
    $('#save-check').addEventListener('click', () => {
      if (cloud.enabled && !signedIn()) {
        prompt.hidden = false;
        $('#save-prompt-title').focus();
        track('signup_prompt_shown');
        return;
      }
      saveCurrent();
    });
    $$('[data-keep-check]', prompt).forEach(a => a.addEventListener('click', () => {
      const record = recordOf();
      current.id = record.id;
      store.set(KEYS.pending, record);
    }));
    $('#save-local').addEventListener('click', () => {
      prompt.hidden = true;
      saveCurrent();
    });
  }


  // My proof, Applications and Today say where the data is, and offer an account
  // when it is only in this browser.
  function showWhereSaved(hasData) {
    const note = $('#local-note');
    if (note) note.hidden = !(cloud.enabled && !signedIn() && hasData);
    const where = $('#where-saved');
    if (where) {
      where.textContent = signedIn()
        ? 'Your projects and applications are saved in your account, on servers in the EU. Only you can see them.'
        : 'Your projects and applications are saved only in this browser. Nobody else can see them.';
    }
  }


  /* 8. MY PROOF --------------------------------------------- */
  function initProof() {
    const list = $('#project-list');
    const empty = $('#proof-empty');
    const tpl = $('#tpl-project');
    const dataStatus = $('#data-status');

    function render() {
      const projects = db.projects;
      list.replaceChildren();
      empty.hidden = projects.length > 0;
      showWhereSaved(projects.length > 0);

      projects.forEach(p => {
        const li = tpl.content.firstElementChild.cloneNode(true);
        $('.project-name', li).textContent = p.name;

        const what = $('.project-what', li);
        what.textContent = p.what;
        what.hidden = !p.what;

        const result = $('.project-result', li);
        if (p.result) {
          result.textContent = 'Result: ' + p.result;
        } else {
          result.textContent = 'No result yet. Add a number or an outcome to make it proven.';
          result.classList.add('no-result');
        }

        const tags = $('.project-skills', li);
        tags.setAttribute('aria-label', 'Skills it proves');
        p.skills.forEach(s => {
          const tag = document.createElement('li');
          tag.className = 'tag';
          tag.textContent = label(s);
          tags.append(tag);
        });

        const used = db.checks.filter(c => (c.reqs || []).some(r => r.projectId === p.id)).length;
        const usedEl = $('.project-used', li);
        usedEl.textContent = used ? 'Used in ' + (used === 1 ? '1 application' : used + ' applications') : 'Not used in an application yet';

        const linkBox = $('.project-link', li);
        if (p.link && isUrl(p.link)) {
          const a = $('a', linkBox);
          a.href = p.link;
          a.textContent = 'See the project';
          a.append(hiddenText(p.name + ' (opens in a new tab)'));
        } else {
          linkBox.hidden = true;
        }

        const edit = $('.project-edit', li);
        edit.textContent = 'Edit';
        edit.append(hiddenText(p.name));
        edit.addEventListener('click', () => openProjectDialog({ project: p, onSave: render }));

        const del = $('.project-delete', li);
        del.textContent = 'Delete';
        del.append(hiddenText(p.name));
        del.addEventListener('click', () => confirmDelete('Delete “' + p.name + '”? This cannot be undone.', async () => {
          try {
            await data.deleteProject(p.id);
          } catch (e) {
            dataStatus.textContent = 'We could not delete it. ' + e.message;
            return;
          }
          track('project_deleted');
          render();
          dataStatus.textContent = 'Project deleted.';
        }));

        list.append(li);
      });
      renderMap();
    }

    // The proof map: what you can prove, what is half done, and what your
    // active applications ask for that no project shows yet.
    function renderMap() {
      const projects = db.projects;
      const asked = {};
      db.checks.filter(isActive).forEach(c => (c.reqs || []).forEach(r => { if (!r.optional) asked[r.skill] = (asked[r.skill] || 0) + 1; }));
      const groups = { proven: [], partly: [], missing: [] };
      SKILLS.forEach(sk => {
        const ps = projects.filter(p => p.skills.indexOf(sk.id) >= 0);
        const strong = ps.filter(p => p.result);
        if (strong.length) groups.proven.push({ id: sk.id, text: 'by ' + strong.map(p => p.name).join(', ') });
        else if (ps.length) groups.partly.push({ id: sk.id, text: 'add a result to ' + ps[0].name });
        else if (asked[sk.id]) groups.missing.push({ id: sk.id, text: 'asked in ' + (asked[sk.id] === 1 ? '1 application' : asked[sk.id] + ' applications'), n: asked[sk.id] });
      });
      groups.missing.sort((a, b) => b.n - a.n);
      const box = $('#proof-map');
      box.hidden = !projects.length && !Object.keys(asked).length;
      [['proven', '#map-proven', 'Nothing yet: add a result to a project.'], ['partly', '#map-partly', 'Nothing here.'], ['missing', '#map-missing', 'Nothing: every skill your applications ask for has a project.']].forEach(([kind, sel, none]) => {
        const ul = $(sel);
        ul.replaceChildren();
        if (!groups[kind].length) {
          const li = document.createElement('li');
          li.className = 'map-empty';
          li.textContent = none;
          ul.append(li);
          return;
        }
        groups[kind].forEach(g => {
          const li = document.createElement('li');
          const st = document.createElement('span');
          st.className = 'status';
          st.dataset.status = kind;
          const word = document.createElement('span');
          word.textContent = label(g.id);
          st.append(icon('i-' + kind, 'status-icon'), word);
          const meta = document.createElement('span');
          meta.className = 'row-meta';
          meta.textContent = g.text;
          li.append(st, meta);
          ul.append(li);
        });
      });
    }

    $('#export-data').addEventListener('click', () => {
      const payload = { app: 'CareerOS', exportedAt: new Date().toISOString(), projects: db.projects, applications: db.checks };
      download('careeros-my-data.json', 'application/json', JSON.stringify(payload, null, 2));
      dataStatus.textContent = 'Your data was downloaded as a JSON file.';
      track('data_exported', { projects: db.projects.length, applications: db.checks.length });
    });

    $('#add-project').addEventListener('click', () => openProjectDialog({ onSave: render }));
    $('#load-examples').addEventListener('click', async () => {
      try {
        await loadExamples();
      } catch (e) {
        dataStatus.textContent = e.message;
        return;
      }
      render();
      dataStatus.textContent = 'The example projects were added.';
    });
    $('#delete-all').addEventListener('click', () => {
      const where = signedIn() ? 'from your account' : 'from this browser';
      confirmDelete('Delete all your projects and applications ' + where + '? This cannot be undone.', async () => {
        try {
          await data.deleteAll();
        } catch (e) {
          dataStatus.textContent = 'We could not delete your data. ' + e.message;
          return;
        }
        track('data_deleted');
        render();
        dataStatus.textContent = 'All your projects and applications were deleted ' + where + '.';
      });
    });

    render();
  }


  /* 9. APPLICATIONS -------------------------------------------
     Every saved check is an application with a status, a deadline,
     a link and notes. A change is saved at once (feedback in a
     status line), and the next step updates with the proof. */
  function initChecks() {
    const list = $('#check-list');
    const empty = $('#checks-empty');
    const tpl = $('#tpl-check');
    const statusLine = $('#checks-status');
    const filters = $('#app-filters');
    let filter = 'all';

    function say(text) { statusLine.textContent = text; }

    function renderFilters() {
      const counts = { all: db.checks.length };
      STAGES.forEach(st => { counts[st.id] = db.checks.filter(c => metaOf(c).status === st.id).length; });
      filters.replaceChildren();
      filters.hidden = db.checks.length < 2;
      [{ id: 'all', label: 'All' }].concat(STAGES).forEach(st => {
        if (st.id !== 'all' && !counts[st.id]) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'filter';
        b.setAttribute('aria-pressed', String(filter === st.id));
        b.textContent = st.label + ' (' + counts[st.id] + ')';
        b.addEventListener('click', () => { filter = st.id; render(); });
        filters.append(b);
      });
    }

    function render() {
      list.replaceChildren();
      empty.hidden = db.checks.length > 0;
      showWhereSaved(db.checks.length > 0);
      renderFilters();
      const shown = sortApps(db.checks).filter(c => filter === 'all' || metaOf(c).status === filter);
      shown.forEach((c, i) => list.append(item(c, i)));
    }

    function item(c, i) {
      const m = metaOf(c);
      const rows = buildRows(c.reqs || [], db.projects);
      const count = countStatus(rows);
      const li = tpl.content.firstElementChild.cloneNode(true);
      $('.check-title', li).textContent = c.title;
      $('.app-company', li).textContent = m.company || 'Company not set';
      $('.app-stage', li).replaceWith(stageEl(m.status));
      $('.check-summary', li).textContent = count.total ? summaryText(count) : 'No requirements yet';
      if (count.total) $('.check-summary', li).after(proofBar(count));
      li.dataset.stage = m.status;
      const step = stepFor(c);
      const next = $('.check-next', li);
      const mark = document.createElement('mark');
      mark.textContent = step.title;
      next.append('Next step: ', mark);
      const date = $('.check-date', li);
      date.textContent = 'Checked on ' + new Date(c.savedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + (m.deadline ? ' · ' : '');
      if (m.deadline) date.append(deadlineEl(m.deadline));

      // Fields: each one gets its own id so its label works.
      const ids = n => 'app-' + i + '-' + n;
      [['status', '.app-status', '.app-status-label'], ['deadline', '.app-deadline', '.app-deadline-label'], ['company', '.app-company-input', '.app-company-label'], ['url', '.app-url', '.app-url-label'], ['notes', '.app-notes', '.app-notes-label']].forEach(([n, f, l]) => {
        $(f, li).id = ids(n);
        $(l, li).htmlFor = ids(n);
      });
      $('.app-url-error', li).id = ids('url-error');

      const status = $('.app-status', li);
      STAGES.forEach(st => status.append(new Option(st.label, st.id)));
      status.value = m.status;
      status.addEventListener('change', async () => {
        try {
          await saveMeta(c, { status: status.value });
        } catch (e) { say('We could not save it. ' + e.message); return; }
        track('application_status', { status: status.value });
        render();
        say(appName(c) + ' is now ' + stageLabel(status.value) + '.');
        const again = $('#' + ids('status'));
        if (again) again.focus();
      });

      const deadline = $('.app-deadline', li);
      deadline.value = m.deadline;
      deadline.addEventListener('change', async () => {
        if (deadline.value && !isDay(deadline.value)) return;
        try {
          await saveMeta(c, { deadline: deadline.value });
        } catch (e) { say('We could not save it. ' + e.message); return; }
        track('application_deadline', { set: Boolean(deadline.value) });
        render();
        say(deadline.value ? 'Deadline saved: ' + dayText(deadline.value) + '.' : 'Deadline removed.');
        const again = $('#' + ids('deadline'));
        if (again) again.focus();
      });

      const company = $('.app-company-input', li);
      const url = $('.app-url', li);
      const notes = $('.app-notes', li);
      company.value = m.company;
      url.value = m.url;
      notes.value = m.notes;
      $('.app-save', li).append(hiddenText('for ' + c.title));
      $('.app-save', li).addEventListener('click', async () => {
        const u = url.value.trim();
        if (!setError(url, $('.app-url-error', li), u !== '' && !isUrl(u))) { url.focus(); return; }
        try {
          await saveMeta(c, { company: company.value.trim().slice(0, 80), url: u, notes: notes.value.trim().slice(0, 2000) });
        } catch (e) { say('We could not save it. ' + e.message); return; }
        render();
        say('Details saved for ' + c.title + '.');
      });

      const open = $('.check-open', li);
      open.href = 'check.html?id=' + encodeURIComponent(c.id);
      open.textContent = 'Open the check';
      open.append(hiddenText(c.title));

      const iv = $('.app-interview', li);
      iv.href = 'interview.html?id=' + encodeURIComponent(c.id);
      iv.textContent = 'Interview sheet';
      iv.append(hiddenText(c.title));

      const cal = $('.app-calendar', li);
      cal.hidden = !m.deadline;
      cal.textContent = 'Add the deadline to my calendar';
      cal.append(hiddenText(c.title));
      cal.addEventListener('click', () => {
        download('careeros-deadline.ics', 'text/calendar', calendarEvent(m.deadline, 'Deadline: ' + appName(c), 'Next step: ' + step.title));
        say('Calendar file downloaded. Open it to add the deadline.');
        track('deadline_to_calendar');
      });

      const offerLink = $('.app-offer-link', li);
      offerLink.hidden = !(m.url && isUrl(m.url));
      if (!offerLink.hidden) {
        offerLink.href = m.url;
        offerLink.textContent = 'See the offer';
        offerLink.append(hiddenText(c.title + ' (opens in a new tab)'));
      }

      const del = $('.check-delete', li);
      del.textContent = 'Delete';
      del.append(hiddenText(c.title));
      del.addEventListener('click', () => confirmDelete('Delete the application “' + c.title + '”? Your projects stay.', async () => {
        try {
          await data.deleteCheck(c.id);
        } catch (e) { say('We could not delete it. ' + e.message); return; }
        track('check_deleted');
        render();
        say('Application deleted.');
      }));
      return li;
    }

    render();
  }


  /* 9b. TODAY ----------------------------------------------------
     The home of the app: what to do this week. One step per active
     application, the deadlines, and the skill missing most often.
     A short "Get started" list while the account is new
     (activation, CRO Part 3 unit 11). */
  function initToday() {
    const u = cloud.user();
    $('#today-title').textContent = u && u.firstName ? 'Hi, ' + u.firstName : 'Your week';
    $('#today-date').textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    showWhereSaved(db.projects.length + db.checks.length > 0);

    const apps = sortApps(db.checks);
    const active = apps.filter(isActive);

    // Get started: real progress only (no fake ticks).
    const setup = [
      { text: 'Check your first job offer', done: db.checks.length > 0, href: 'check.html' },
      { text: 'Add two projects you are proud of', done: db.projects.length >= 2, href: 'proof.html' },
      { text: 'Give one project a result: a number or an outcome', done: db.projects.some(p => p.result), href: 'proof.html' },
      { text: 'Practise one answer on an interview sheet', done: db.checks.some(c => metaOf(c).practiced.length > 0), href: db.checks.length ? 'interview.html?id=' + encodeURIComponent(apps[0].id) : 'interview.html' }
    ];
    if (cloud.enabled) setup.push({ text: 'Keep it safe: create a free account', done: signedIn(), href: 'account.html?mode=signup&next=today' });
    const doneCount = setup.filter(x => x.done).length;
    $('#setup').hidden = doneCount === setup.length;
    $('#setup-count').textContent = doneCount + ' of ' + setup.length + ' done';
    $('#setup-bar').style.setProperty('--v', Math.round(doneCount / setup.length * 100) + '%');
    const setupList = $('#setup-list');
    setupList.replaceChildren();
    setup.forEach(x => {
      const li = document.createElement('li');
      li.classList.toggle('is-done', x.done);
      if (x.done) {
        const t = document.createElement('span');
        t.textContent = x.text;
        li.append(icon('i-proven', 'done-mark'), t, hiddenText('(done)'));
      } else {
        const mark = document.createElement('span');
        mark.className = 'todo-mark';
        mark.setAttribute('aria-hidden', 'true');
        const a = document.createElement('a');
        a.href = x.href;
        a.textContent = x.text;
        li.append(mark, a);
      }
      setupList.append(li);
    });

    // This week: one step per active application. The most urgent first.
    const week = $('#week-list');
    week.replaceChildren();
    $('#week-empty').hidden = db.checks.length > 0;
    $('#week-count').textContent = active.length ? (active.length === 1 ? '1 application' : active.length + ' applications') : '';
    active.forEach((c, i) => {
      const step = stepFor(c);
      const m = metaOf(c);
      const li = document.createElement('li');
      const p = document.createElement('p');
      p.className = 'week-step';
      if (i === 0) {
        const mark = document.createElement('mark');
        mark.textContent = step.title;
        p.append(mark);
      } else {
        p.textContent = step.title;
      }
      const meta = document.createElement('p');
      meta.className = 'row-meta';
      meta.append(appName(c) + ' · ');
      meta.append(stageLabel(m.status));
      if (step.time) meta.append(' · ' + step.time);
      if (m.planned) meta.append(' · planned for ' + dayText(m.planned));
      if (m.deadline) { meta.append(' · '); meta.append(deadlineEl(m.deadline)); }
      const a = document.createElement('a');
      a.className = 'btn btn-secondary';
      a.href = step.href;
      a.textContent = step.action;
      a.append(hiddenText(c.title));
      if (/^https?:/.test(step.href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      li.append(p, meta, a);
      week.append(li);
    });
    if (db.checks.length && !active.length) {
      const li = document.createElement('li');
      li.textContent = 'All your applications are closed or have an offer. Check a new offer to start again.';
      week.append(li);
    }

    // Applications: the five most urgent.
    const appsList = $('#apps-list');
    appsList.replaceChildren();
    $('#apps-empty').hidden = db.checks.length > 0;
    apps.slice(0, 5).forEach(c => {
      const m = metaOf(c);
      const rows = buildRows(c.reqs || [], db.projects);
      const li = document.createElement('li');
      const line = document.createElement('div');
      line.className = 'row-line';
      const a = document.createElement('a');
      a.className = 'row-title';
      a.href = 'check.html?id=' + encodeURIComponent(c.id);
      a.textContent = appName(c);
      line.append(a, stageEl(m.status));
      const meta = document.createElement('p');
      meta.className = 'row-meta';
      meta.append(rows.length ? summaryText(countStatus(rows)) : 'No requirements yet');
      if (m.deadline) { meta.append(' · '); meta.append(deadlineEl(m.deadline)); }
      li.append(line, meta);
      if (rows.length) li.append(proofBar(countStatus(rows)));
      appsList.append(li);
    });

    // What you cannot prove yet, across active applications (bars:
    // length is read at a glance, NN/g on dashboards).
    const missing = {};
    active.forEach(c => buildRows(c.reqs || [], db.projects).forEach(r => {
      if (!r.optional && r.status === 'missing') missing[r.skill] = (missing[r.skill] || 0) + 1;
    }));
    const gaps = Object.keys(missing).sort((a, b) => missing[b] - missing[a]).slice(0, 5);
    const gapsList = $('#gaps-list');
    gapsList.replaceChildren();
    const gapsEmpty = $('#gaps-empty');
    gapsEmpty.hidden = gaps.length > 0;
    gapsEmpty.textContent = active.length ? 'Nothing missing: every required skill has a project. Add results to make them strong.' : 'Save an application to see what it asks for.';
    gaps.forEach((sk, i) => {
      const li = document.createElement('li');
      li.className = 'gap-row';
      const line = document.createElement('div');
      line.className = 'row-line';
      const name = document.createElement('span');
      name.className = 'row-title';
      name.textContent = label(sk);
      const n = document.createElement('span');
      n.className = 'row-meta';
      n.textContent = 'missing in ' + missing[sk] + ' of ' + active.length;
      line.append(name, n);
      const bar = document.createElement('span');
      bar.className = 'bar';
      bar.setAttribute('aria-hidden', 'true');
      const fill = document.createElement('span');
      fill.style.setProperty('--v', Math.round(missing[sk] / active.length * 100) + '%');
      bar.append(fill);
      li.append(line, bar);
      if (i === 0 && TASKS[sk]) {
        const how = document.createElement('p');
        how.className = 'row-meta';
        how.textContent = 'How to get it: ' + TASKS[sk];
        li.append(how);
      }
      gapsList.append(li);
    });

    // Your proof in three numbers.
    const proven = new Set();
    db.projects.filter(p => p.result).forEach(p => p.skills.forEach(sk => proven.add(sk)));
    $('#sum-projects').textContent = db.projects.length;
    $('#sum-results').textContent = db.projects.filter(p => p.result).length;
    $('#sum-skills').textContent = proven.size;
    track('today_viewed', { applications: db.checks.length, active: active.length });
  }


  /* 9c. INTERVIEW SHEET ------------------------------------------
     For each requirement: the question you may hear, your real example
     in STAR order, and how to say it. If you have no proof, an honest
     answer with your plan. Made to be printed. */
  function initInterview() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const check = id ? db.checks.find(c => c.id === id) : null;
    const pick = $('#iv-pick');
    const sheet = $('#iv-sheet');

    if (!check) {
      pick.hidden = false;
      $('#iv-empty').hidden = db.checks.length > 0;
      const ul = $('#iv-apps');
      sortApps(db.checks).forEach(c => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.className = 'row-title';
        a.href = 'interview.html?id=' + encodeURIComponent(c.id);
        a.textContent = appName(c);
        const meta = document.createElement('p');
        meta.className = 'row-meta';
        meta.textContent = stageLabel(metaOf(c).status);
        li.append(a, meta);
        ul.append(li);
      });
      return;
    }

    let current = check;
    $('#iv-title').textContent = check.title;
    $('#iv-sub').textContent = (metaOf(check).company ? metaOf(check).company + '. ' : '') + 'Your answers for each thing this offer asks for.';
    document.title = 'Interview sheet: ' + check.title + ' · CareerOS';
    $('#iv-print').hidden = false;
    $('#iv-print').addEventListener('click', () => { track('interview_printed'); window.print(); });
    sheet.hidden = false;
    const list = $('#iv-list');
    const tpl = $('#tpl-iv');

    function render() {
      const m = metaOf(current);
      const rows = buildRows(current.reqs || [], db.projects).sort((a, b) => Number(a.optional) - Number(b.optional));
      const done = m.practiced.filter(sk => rows.some(r => r.skill === sk)).length;
      $('#iv-progress').textContent = 'Practised ' + done + ' of ' + rows.length + ' answers.';
      list.replaceChildren();
      rows.forEach(r => {
        const li = tpl.content.firstElementChild.cloneNode(true);
        $('.iv-skill', li).textContent = label(r.skill) + (r.optional ? ' (nice to have)' : '');
        setStatus($('.status', li), r.status);
        li.dataset.status = r.status;
        $('.iv-question', li).textContent = QUESTIONS[r.skill] || 'Tell me about a time you used ' + label(r.skill) + '.';
        const p = r.project;
        const say = $('.iv-say-text', li);
        const fix = $('.iv-fix', li);
        const edit = $('.iv-edit', li);
        if (p) {
          $('.iv-s', li).textContent = '“' + p.name + '”';
          $('.iv-a', li).textContent = p.what || 'Write what you did yourself: one or two sentences.';
          $('.iv-r', li).textContent = p.result || 'No result yet.';
          const what = p.what ? (/^I\b/.test(p.what) ? p.what : 'I ' + lowerFirst(p.what)) : 'I worked on it';
          say.textContent = 'In “' + p.name + '”, ' + lowerFirst(endDot(what)) + (p.result ? ' The result: ' + lowerFirst(endDot(p.result)) : '');
          fix.hidden = Boolean(p.result);
          fix.textContent = p.result ? '' : 'Add the result: a number or an outcome turns this into proof, not a claim.';
          edit.textContent = p.result ? 'Edit this example' : 'Add the result';
          edit.append(hiddenText(p.name));
          edit.addEventListener('click', () => openProjectDialog({ project: p, focus: p.result ? '#p-name' : '#p-result', onSave: () => { render(); } }));
        } else {
          $('.iv-star', li).hidden = true;
          $('.iv-say-label', li).textContent = 'Be honest:';
          const task = TASKS[r.skill] ? ' This month I am working on it: I will ' + lowerFirst(endDot(TASKS[r.skill])) : '';
          say.textContent = '“I have not used ' + label(r.skill) + ' in a project yet.' + task + '”';
          fix.hidden = false;
          fix.textContent = r.optional ? 'It is only nice to have: an honest plan is enough.' : 'Already did something that shows it? Add it as a project.';
          edit.textContent = 'Add a project for it';
          edit.append(hiddenText(label(r.skill)));
          edit.addEventListener('click', () => openProjectDialog({ skill: r.skill, onSave: saved => {
            const req = (current.reqs || []).find(x => x.skill === r.skill);
            if (req) req.projectId = saved.id;
            data.saveCheck(current).then(render, render);
          } }));
        }
        const box = $('.iv-check', li);
        box.id = 'iv-' + r.skill;
        $('.iv-practised', li).htmlFor = box.id;
        box.checked = m.practiced.indexOf(r.skill) >= 0;
        $('.iv-practised span', li).append(hiddenText('(' + label(r.skill) + ')'));
        box.addEventListener('change', async () => {
          const set = metaOf(current).practiced.filter(x => x !== r.skill);
          if (box.checked) set.push(r.skill);
          try {
            current = await saveMeta(current, { practiced: set });
          } catch (e) {
            $('#iv-progress').textContent = 'We could not save it. ' + e.message;
            return;
          }
          track('answer_practised', { skill: r.skill, checked: box.checked });
          render();
          const again = $('#iv-' + r.skill);
          if (again) again.focus();
        });
        list.append(li);
      });
    }
    render();
    track('interview_opened', { requirements: (check.reqs || []).length });
  }


  /* 10. UNIVERSITIES FORM ----------------------------------- */
  function initDemoForm() {
    const form = $('#demo-form');
    if (!form) return;
    const fields = [
      { input: $('#d-name'), error: $('#d-name-error'), bad: v => !v },
      { input: $('#d-email'), error: $('#d-email-error'), bad: v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
      { input: $('#d-uni'), error: $('#d-uni-error'), bad: v => !v }
    ];

    // Show the error when the user leaves a field they typed in, not while typing.
    fields.forEach(f => {
      f.input.addEventListener('blur', () => {
        const v = f.input.value.trim();
        if (v) setError(f.input, f.error, f.bad(v));
      });
      f.input.addEventListener('input', () => {
        if (f.input.getAttribute('aria-invalid') === 'true' && !f.bad(f.input.value.trim())) setError(f.input, f.error, false);
      });
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      let ok = true;
      fields.forEach(f => { ok = setError(f.input, f.error, f.bad(f.input.value.trim())) && ok; });
      if (!ok) {
        form.querySelector('[aria-invalid="true"]').focus();
        return;
      }
      const name = fields[0].input.value.trim();
      $('#demo-status').textContent = 'Thank you, ' + name + '. This is a student project, so no email is sent.';
      track('demo_requested');
      form.reset();
    });
  }


  /* 11. ACCOUNT ---------------------------------------------
     One page, five views: create an account, log in, forgot the
     password, choose a new password, and "my account". */
  const NEXT = { check: 'check.html', proof: 'proof.html', checks: 'checks.html', today: 'today.html', interview: 'interview.html' };
  const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

  // The header link: "Log in", or the user's name once logged in.
  function renderNavAccount() {
    const link = $('#nav-account');
    if (!link) return;
    (link.closest('li') || link.parentElement).hidden = !cloud.enabled;
    const count = $('#nav-count');
    if (count) count.textContent = db.checks.filter(isActive).length || '';
    const u = cloud.user();
    link.textContent = u ? (u.firstName ? 'Hi, ' + u.firstName : 'My account') : 'Log in';
  }

  function initAccount(redirect) {
    if (!cloud.enabled) {
      $('#acc-off').hidden = false;
      $('#acc-signup').hidden = true;
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const next = NEXT[params.get('next')] ? params.get('next') : '';
    const message = $('#acc-message');
    const views = ['signup', 'login', 'forgot', 'newpass', 'me'];

    function show(view, text, moveFocus) {
      views.forEach(v => { $('#acc-' + v).hidden = v !== view; });
      message.textContent = text || '';
      message.hidden = !text;
      if (moveFocus !== false) $('#acc-' + view + ' h2').focus();
    }

    // Disables the button while waiting, and shows server errors in the form.
    async function send(form, errorEl, job) {
      const button = $('button[type="submit"]', form);
      errorEl.hidden = true;
      button.disabled = true;
      try {
        await job();
      } catch (e) {
        errorEl.textContent = e.message;
        errorEl.hidden = false;
      } finally {
        button.disabled = false;
      }
    }

    function renderMe() {
      const u = cloud.user() || {};
      $('#me-title').textContent = u.firstName ? 'Hi, ' + u.firstName : 'Your account';
      $('#me-email').textContent = u.email || '';
    }

    async function afterLogin(note) {
      let text = note || '';
      let moved = null;
      try {
        moved = await moveLocalData();
      } catch (e) {
        text += ' We could not move the projects saved in this browser yet. We will try again next time.';
      }
      renderNavAccount();
      if (next) {
        window.location.href = next === 'check' && moved && moved.pendingId
          ? 'check.html?id=' + encodeURIComponent(moved.pendingId) + '&saved=1'
          : NEXT[next];
        return;
      }
      if (moved && (moved.projects || moved.checks)) {
        text += ' We moved ' + plural(moved.projects, 'project') + ' and ' + plural(moved.checks, 'check') + ' from this browser to your account.';
      }
      renderMe();
      show('me', text.trim());
    }

    $$('[data-mode]').forEach(btn => btn.addEventListener('click', () => show(btn.dataset.mode)));

    $('#signup-form').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      const email = $('#su-email');
      const pass = $('#su-pass');
      let ok = setError(email, $('#su-email-error'), !isEmail(email.value.trim()));
      ok = setError(pass, $('#su-pass-error'), pass.value.length < 8) && ok;
      if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }
      send(form, $('#signup-error'), async () => {
        const r = await cloud.signUp(email.value.trim(), pass.value, $('#su-name').value.trim().slice(0, 40));
        track('account_created');
        if (r.needsConfirm) {
          $('#li-email').value = email.value.trim();
          show('login', 'Check your email: we sent you a link to confirm your account. After that, log in here.');
        } else {
          await afterLogin('Your account is ready.');
        }
      });
    });

    $('#login-form').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      const email = $('#li-email');
      const pass = $('#li-pass');
      let ok = setError(email, $('#li-email-error'), !isEmail(email.value.trim()));
      ok = setError(pass, $('#li-pass-error'), !pass.value) && ok;
      if (!ok) { form.querySelector('[aria-invalid="true"]').focus(); return; }
      send(form, $('#login-error'), async () => {
        await cloud.signIn(email.value.trim(), pass.value);
        track('logged_in');
        await afterLogin('');
      });
    });

    $('#forgot-form').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      const email = $('#fp-email');
      if (!setError(email, $('#fp-email-error'), !isEmail(email.value.trim()))) { email.focus(); return; }
      send(form, $('#forgot-error'), async () => {
        await cloud.recover(email.value.trim());
        show('login', 'If there is an account with this email, we sent it a link to choose a new password.');
      });
    });

    $('#newpass-form').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      const pass = $('#np-pass');
      if (!setError(pass, $('#np-pass-error'), pass.value.length < 8)) { pass.focus(); return; }
      send(form, $('#newpass-error'), async () => {
        await cloud.updatePassword(pass.value);
        await afterLogin('Your new password is saved.');
      });
    });

    $('#logout').addEventListener('click', async () => {
      await cloud.signOut();
      db.projects = [];
      db.checks = [];
      track('logged_out');
      renderNavAccount();
      show('login', 'You are logged out. Your data stays safe in your account.');
    });

    $('#delete-account').addEventListener('click', () => confirmDelete('Delete your account, your projects and your applications? This cannot be undone.', async () => {
      try {
        await cloud.deleteAccount();
      } catch (e) {
        message.textContent = 'We could not delete your account. ' + e.message;
        message.hidden = false;
        return;
      }
      track('account_deleted');
      renderNavAccount();
      show('signup', 'Your account and all your data were deleted.');
    }));

    // First view
    if (redirect && redirect.error) {
      show('login', 'That link did not work: ' + redirect.error + '. Try again.', false);
    } else if (redirect && redirect.type === 'recovery' && signedIn()) {
      show('newpass', '', false);
    } else if (redirect && signedIn()) {
      afterLogin(redirect.type === 'signup' ? 'Your email is confirmed. Welcome.' : '');
    } else if (signedIn()) {
      renderMe();
      show('me', '', false);
    } else {
      show(params.get('mode') === 'login' ? 'login' : 'signup', '', false);
    }
  }


  /* 12. START -----------------------------------------------
     First the session (it may come back from an email link),
     then the data, then the page. */
  function showLoadError(e) {
    const box = $('#load-error');
    if (!box) return;
    box.textContent = e.message;
    if (e.code === 'session_expired' || e.code === 'not_logged_in') {
      const link = document.createElement('a');
      link.href = 'account.html?mode=login';
      link.textContent = 'Log in';
      box.append(' ', link);
    }
    box.hidden = false;
  }

  initMenu();
  initProjectDialog();
  renderNavAccount();
  cloud.onChange(renderNavAccount);

  (async function start() {
    const page = document.body.dataset.page;
    let redirect = null;
    try { redirect = await cloud.ready; } catch (e) { redirect = null; }
    renderNavAccount();

    if (['check', 'proof', 'checks', 'today', 'interview'].indexOf(page) >= 0) {
      if (signedIn()) {
        try { await moveLocalData(); } catch (e) { /* we try again next time */ }
      }
      try {
        await data.load();
      } catch (e) {
        showLoadError(e);
        if (!signedIn()) await data.load();
      }
    }

    if (page === 'check') initCheck();
    if (page === 'proof') initProof();
    if (page === 'checks') initChecks();
    if (page === 'today') initToday();
    if (page === 'interview') initInterview();
    if (['check', 'proof', 'checks', 'today', 'interview'].indexOf(page) >= 0) renderNavAccount();
    if (page === 'unis') initDemoForm();
    if (page === 'account') initAccount(redirect);
  }());
}());
