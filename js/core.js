/* =========================================================
   CareerOS · core.js
   The product rules, in one place, used by the home page demo
   and by the app. No page, no storage: only rules you can
   explain in class.
   - The demo reads offers with a list of keywords, not with AI.
     A real version would use AI on a server: an API key must
     never be inside a public web page.
   - Proven  = a linked project that has a result.
   - Partly  = a linked project without a result.
   - Missing = no project linked.
   - Next step = the smallest action that turns one requirement
     into proven: first add a missing result (minutes), then
     build new proof (evenings). Never a score.
   ========================================================= */
(function () {
  'use strict';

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

  // Two more fictional offers for the demo on the home page.
  const SAMPLES = [
    { id: 'marketing', name: 'Marketing analyst', text: SAMPLE_OFFER },
    { id: 'data', name: 'Data intern', text: [
      'Data Analyst Intern (6 months)',
      'Nomad Coffee, Barcelona. Fictional company for this demo.',
      '',
      'What you will do',
      '- Clean shop data and answer weekly questions with SQL',
      '- Build dashboards in Power BI for the shop managers',
      '- Present your findings once a month',
      '',
      'What we are looking for',
      '- Excel and SQL',
      '- Analytical skills and attention to detail',
      '- Fluent English, Spanish is a plus',
      '- Nice to have: Python'
    ].join('\n') },
    { id: 'brand', name: 'Brand assistant', text: [
      'Brand and Social Media Assistant (internship)',
      'Ona Studio, Madrid. Fictional company for this demo.',
      '',
      'Your day',
      '- Plan and write posts for Instagram and TikTok',
      '- Make simple designs in Canva',
      '- Help with market research for new campaigns',
      '',
      'About you',
      '- Social media and copywriting',
      '- Teamwork and good communication',
      '- English (B2 or higher)',
      '- Nice to have: Google Analytics'
    ].join('\n') }
  ];

  // The company is usually the second line of an offer: "Nomad Coffee, Barcelona".
  function companyOf(text) {
    const lines = String(text || '').split('\n').map(l => l.trim()).filter(Boolean);
    const second = lines[1] || '';
    if (!second || second.length > 80 || /^(about|what|who|responsibilities|requirements|the role)\b/i.test(second)) return '';
    return second.split(/\s[–-]\s|[,.·|]/)[0].trim().slice(0, 80);
  }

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
        why: listText(same) + (many ? ' are' : ' is') + ' partly proven. A result, like a number or an outcome, makes ' + (many ? 'them' : 'it') + ' proven. It comes first because it is the quickest win.',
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
        why: (missingRows.length > 1
          ? label(missing.skill) + (QUICK[missing.skill] ? ' is the quickest of the ' + missingRows.length + ' required skills you still need (' + QUICK[missing.skill].toLowerCase() + ').' : ' is the first of the ' + missingRows.length + ' required skills you still need.')
          : label(missing.skill) + ' is missing.') + ' Already did something that shows it? Add it with the button. If not, this task gives you a first proof.',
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

  /* What each skill means, in plain words (a classmate could not tell what
     "Reporting" or "Sales" asked for). One line each, shown next to the name. */
  const MEANS = {
    excel: 'Spreadsheets: tables, formulas, pivot tables and charts.',
    teamwork: 'Working with others towards one shared result.',
    communication: 'Explaining ideas clearly, in writing or when presenting.',
    reporting: 'Turning numbers into a regular report or dashboard that others use.',
    english: 'Studying or working in English.',
    spanish: 'Studying or working in Spanish.',
    analytics: 'Reading website data in Google Analytics: visits, sources, pages.',
    data: 'Answering a question with data and a clear conclusion.',
    social: 'Posting for a brand on Instagram, TikTok or LinkedIn.',
    writing: 'Writing short texts that sell or inform: posts, ads, emails.',
    design: 'Making visuals with Canva, Figma or Adobe.',
    sql: 'Getting answers from a database with SQL queries.',
    python: 'Writing small programs to automate or analyse something.',
    crm: 'Keeping customers and follow-ups in a CRM, like HubSpot.',
    abtest: 'Trying two versions to see which one works better.',
    seo: 'Getting a page found on Google: SEO or Google Ads.',
    pm: 'Planning work: tasks, dates and people, in Trello or Asana.',
    research: 'Finding out what customers or competitors do: surveys, analysis.',
    customer: 'Helping customers in person, by phone or by chat.',
    sales: 'Convincing people to buy, and closing the sale.',
    leadership: 'Leading a group: sharing out the work and keeping it on track.',
  };
  const meaning = id => MEANS[id] || '';

  /* The words of the offer where a skill was found, so "Reporting" shows
     what this offer means by it: “Build weekly reports on campaign results”. */
  function snippet(text, id) {
    if (!SKILL[id]) return '';
    const lines = String(text || '').split('\n');
    for (const raw of lines) {
      const line = raw.trim().replace(/^[-*•·]\s*/, '');
      let m = null;
      SKILL[id].re.some(re => (m = re.exec(line)));
      if (!m) continue;
      if (line.length <= 90) return line.replace(/[.:;]$/, '');
      const a = Math.max(0, m.index - 40), b = Math.min(line.length, m.index + m[0].length + 40);
      return (a > 0 ? '…' : '') + line.slice(a, b).trim() + (b < line.length ? '…' : '');
    }
    return '';
  }

  /* An offer shown as a job post: title, company, headings, bullets, and
     what CareerOS found marked with the highlighter. One builder for the
     demo and the app, so the demo never promises a look the app lacks.
     marks: [{ skill, optional }]. Returns [header, body] elements. */
  function offerPost(text, marks, level) {
    const hn = Math.min(5, Math.max(2, level || 3));   // heading level, so the page outline stays in order
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
    const lines = String(text || '').split('\n');
    const optional = {};
    marks.forEach(r => { optional[r.skill] = r.optional; });
    const done = new Set();
    let n = 0;
    const marked = line => {
      const frag = document.createDocumentFragment();
      const ranges = [];
      marks.forEach(r => {
        const id = r.skill;
        if (done.has(id) || !SKILL[id]) return;
        let best = null;
        SKILL[id].re.forEach(re => { const m = re.exec(line); if (m && (!best || m.index < best.a)) best = { a: m.index, b: m.index + m[0].length, id: id }; });
        if (best && !ranges.some(x => best.a < x.b && x.a < best.b)) { ranges.push(best); done.add(id); }
      });
      ranges.sort((x, y) => x.a - y.a);
      let at = 0;
      ranges.forEach(r => { frag.append(line.slice(at, r.a)); const m = el('mark', optional[r.id] ? 'is-optional' : '', line.slice(r.a, r.b)); m.dataset.skill = r.id; m.style.setProperty('--i', n++); frag.append(m); at = r.b; });
      frag.append(line.slice(at));
      return frag;
    };
    const head = el('header', 'jp-head');
    const title = (lines[0] || 'Job offer').trim(), company = (lines[1] || '').trim();
    const names = el('div');
    names.append(el('h' + hn, 'jp-title', title), el('p', 'jp-meta', company.replace(/\.?\s*Fictional company for this demo\.?/i, '')));
    head.append(el('span', 'jp-logo', (company || title).charAt(0).toUpperCase()), names);
    const body = el('div', 'jp-body');
    let list = null;
    lines.slice(2).forEach(raw => {
      const line = raw.trim();
      if (!line) { list = null; return; }
      if (/^[-*•·]/.test(line)) {
        if (!list) { list = el('ul'); body.append(list); }
        const li = el('li'); li.append(marked(line.replace(/^[-*•·]\s*/, ''))); list.append(li);
      } else if (/:$/.test(line) || (line.split(/\s+/).length <= 5 && !/[.]$/.test(line))) {
        list = null; body.append(el('h' + (hn + 1), null, line.replace(/:$/, '')));
      } else { list = null; const para = el('p'); para.append(marked(line)); body.append(para); }
    });
    if (/Fictional company/i.test(text)) body.append(el('p', 'jp-note', 'Fictional company, for this demo.'));
    return [head, body];
  }

  /* Applications: each saved check is one application. */
  const STAGES = [
    { id: 'preparing', label: 'Preparing' },
    { id: 'applied', label: 'Applied' },
    { id: 'interview', label: 'Interview' },
    { id: 'offer', label: 'Offer' },
    { id: 'closed', label: 'Closed' }
  ];
  const stageLabel = id => (STAGES.find(x => x.id === id) || STAGES[0]).label;

  window.CareerCore = {
    SKILLS, SKILL, label, QUICK, QUESTIONS, TASKS, SAMPLE_OFFER, SAMPLES, EXAMPLE_PROJECTS, STAGES, stageLabel, offerPost, MEANS, meaning, snippet,
    detectSkills, titleOf, companyOf, projectsFor, autoLink, statusOf, buildRows, countStatus, summaryText, nextStep,
    listText, lowerFirst, endDot, isDay, toDay, fromDay, daysUntil, whenText, dayText
  };
}());
