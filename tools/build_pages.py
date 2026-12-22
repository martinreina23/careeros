"""CareerOS · build_pages.py
Writes the inner pages of the website with the same header and footer as
index.html (heuristic 4: consistency). Run it from the site folder:
    python3 tools/build_pages.py
It writes: how-it-works.html, universities.html, pricing.html, compare.html,
skills.html, skills/<skill>.html (21 guides), 404.html.
The skills guides use the same data as the app (js/core.js, exported to
tools/skills.json): one template, 21 pages, so every guide stays true to the
product rules.
"""
import json, re, html, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SITE = 'https://martinreina23.github.io/careeros/'

idx = open('index.html', encoding='utf-8').read()
HEADER = idx[idx.index('  <header class="site-header'):idx.index('  </header>') + len('  </header>')]
HEADER = re.sub(r'href="#(story|demo|features)"', r'href="index.html#\1"', HEADER)
HEADER = HEADER.replace('class="site-header is-dark"', 'class="site-header"').replace('id="hdr-j"', 'id="hdr-j2"').replace('url(#hdr-j)', 'url(#hdr-j2)')
FOOTER = idx[idx.index('  <footer class="site-footer">'):idx.index('  </footer>') + len('  </footer>')]
FOOTER = re.sub(r'href="#(story|demo|features)"', r'href="index.html#\1"', FOOTER)

def prefixed(text, pre):
    """Relative links get ../ for pages inside a folder."""
    if not pre:
        return text
    return re.sub(r'(href|src)="(?!https?:|#|mailto:|/|data:|\.\./)([^"]+)"', lambda m: f'{m.group(1)}="{pre}{m.group(2)}"', text)

def page(fname, title, desc, body, extra_head='', canonical=None, pre=''):
    canon = canonical or (SITE + fname.replace('index.html', ''))
    out = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{html.escape(desc)}">
  <link rel="canonical" href="{canon}">
  <meta property="og:title" content="{html.escape(title)}">
  <meta property="og:description" content="{html.escape(desc)}">
  <meta property="og:type" content="website">
  <meta name="theme-color" content="#FFFFFF">
  <link rel="icon" href="img/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png">
  <link rel="preload" href="fonts/inter-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="css/base.css">
  <link rel="stylesheet" href="css/site.css">
{extra_head}  <script>document.documentElement.classList.add('js');</script>
  <script src="js/icons.js" defer></script>
  <script src="js/config.js" defer></script>
  <script src="js/cloud.js" defer></script>
  <script src="js/site.js" defer></script>
</head>
<body class="site">
  <a class="skip-link" href="#main">Skip to content</a>
{HEADER}

  <main id="main">
{body}
  </main>

{FOOTER}
</body>
</html>
'''
    # The menu says where you are (WCAG 2.4.8): aria-current on this page's link
    for target in (fname, 'skills.html' if fname.startswith('skills/') else None):
        if target and target != '404.html':
            out = out.replace(f'<li><a href="{target}">', f'<li><a href="{target}" aria-current="page">', 1)
    os.makedirs(os.path.dirname(fname) or '.', exist_ok=True)
    open(fname, 'w', encoding='utf-8').write(prefixed(out, pre))

def ld(obj):
    return '  <script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False) + '</script>\n'

def faq_ld(items):
    return ld({'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
        {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in items]})

def crumbs_ld(items):
    return ld({'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + u} for i, (n, u) in enumerate(items)]})

def faq_html(items):
    return '\n'.join(f'        <details><summary>{q}</summary><div><p>{a}</p></div></details>' for q, a in items)


# ---------------------------------------------------------------- FAQ, UNIVERSITIES, 404
FAQ = [
 ('Does CareerOS give me a score?', 'No. You see words (proven, partly proven, missing), never a percentage. A score says nothing about what to do next.'),
 ('Will CareerOS write my CV?', 'No. It shows what you can prove and what to do next. You write your CV with your own words.'),
 ('Why one offer at a time?', 'Because a general CV review does not tell you what to do next. Each check is about one real offer you chose. You can save as many offers as you need in Applications.'),
 ('What if it misses a requirement?', 'Add it yourself on the check page. You can also remove a requirement that is wrong.'),
 ('Why do I need an account?', 'Because CareerOS is a tool you come back to: your applications, your proof and your practised answers wait for you on any phone or laptop. You can try the check on the home page without an account first.'),
 ('Where is my data?', 'In your account, on servers in the EU (Supabase), and only you can see it. You can download it or delete it at any time from Settings.'),
]

how = f'''    <section class="page-hero">
      <div class="wrap">
        <p class="eyebrow">How it works and FAQ</p>
        <h1 class="h-section" style="margin-top:12px">Clear rules.<br><span class="h-quiet">No black box.</span></h1>
        <p class="lead">CareerOS checks one job offer against your own proof. Here is what it does, what it does not do, how it decides, and what it costs.</p>
      </div>
    </section>
    <div class="wrap section prose">
      <h2 id="h-status">How we decide each status</h2>
      <p>We use words, not numbers. A rule you can check yourself:</p>
      <ul class="status-list">
        <li><span class="status" data-status="proven"><svg aria-hidden="true"><use href="#i-proven"></use></svg>Proven</span> One of your projects shows this skill, and it has a result.</li>
        <li><span class="status" data-status="partly"><svg aria-hidden="true"><use href="#i-partly"></use></svg>Partly proven</span> One of your projects shows this skill, but it has no result yet.</li>
        <li><span class="status" data-status="missing"><svg aria-hidden="true"><use href="#i-missing"></use></svg>Missing</span> None of your projects shows this skill yet.</li>
      </ul>
      <h3>How we choose your next step</h3>
      <p>The smallest action that turns one requirement into proven. Adding a result to a project takes minutes, so it comes first. Building new proof takes longer, so it comes next. A “nice to have” is never your next step.</p>

      <h2 id="h-limits">Limits of this version</h2>
      <ul>
        <li>The demo finds about 20 common skills with a list of keywords. It is not artificial intelligence, so it can miss a requirement or find a wrong one. That is why you can remove and add requirements yourself.</li>
        <li>A real version would read offers with AI on a server. We did not do it here because a key to an AI service must never be inside a public web page.</li>
        <li>Prices and numbers on this site are a proposal for a student project.</li>
      </ul>

      <h2 id="h-plans">Plans</h2>
      <p>Free for one real offer; €19 once for a whole internship season; free for every student when the university has a licence. Every plan, side by side, is on one page, so the numbers never disagree.</p>
      <p style="margin-top:var(--s4)"><a class="arrow-link" href="pricing.html">See the plans and prices<svg aria-hidden="true"><use href="#i-arrow"></use></svg></a></p>

      <h2 id="h-faq">Questions</h2>
      <div class="faq">
{chr(10).join(f'        <details><summary>{q}</summary><div><p>{a}</p></div></details>' for q, a in FAQ)}
      </div>

      <h2 id="privacy">Privacy</h2>
      <p><strong>What we keep.</strong> Your email, the first name you give us (optional), your projects and your applications (stage, deadline, link, notes and the answers you practised). They are stored with Supabase on servers in the EU. Each row in the database has your user id, and the database only shows it to you (Row Level Security). We do not sell or share your data.</p>
      <p><strong>The demo on the home page</strong> reads the offer in your browser and sends nothing. If you create an account from it, the offer goes with you to your first check.</p>
      <p><strong>You are in control.</strong> In Settings you can download all your data as a file (GDPR, art. 20), delete all of it, or delete your whole account (art. 17). No tracking tools and no advertising cookies: the browser only keeps your login, so you stay logged in.</p>

      <h2 id="h-about">Who made CareerOS</h2>
      <p>José Antonio García, Adrián Lozano and Lucas Gutiérrez, Digital Business students at ESIC University, for the Web Programming course (2026). Pictures: 3D renders made with AI (ChatGPT) and with code (Three.js). The logo is our own SVG.</p>
    </div>'''
page('how-it-works.html', 'How it works, FAQ and privacy · CareerOS',
     'How CareerOS decides what you can prove, how it picks your next step, its limits, prices, FAQ and privacy.', how,
     faq_ld(FAQ))

uni = '''    <section class="page-hero">
      <div class="wrap">
        <p class="eyebrow">For university careers offices</p>
        <h1 class="h-section" style="margin-top:12px">See what your students can prove,<br><span class="h-quiet">before they apply.</span></h1>
        <p class="lead">CareerOS helps your students prepare for one real offer at a time, with their own projects. Every month your office gets a report of what they most often cannot prove yet, without names.</p>
        <div class="hero-actions"><a class="btn btn-primary btn-l" href="#book">Book a 20-minute demo</a><a class="btn btn-secondary btn-l" href="#report">See an example report</a></div>
      </div>
    </section>

    <div class="wrap section" id="report">
      <h2 class="h-section" style="font-size:var(--fs-2xl)">The report your office gets every month</h2>
      <p class="lead" style="margin-top:var(--s3);max-width:62ch">Built from the checks your students make. No names: a group with fewer than 10 students is hidden, and a name only appears if a student decides to share a check.</p>

      <article class="report-sheet draw" aria-labelledby="rs-title">
        <header class="rs-head">
          <div>
            <p class="rs-kicker">CareerOS · Monthly report</p>
            <h3 id="rs-title">Business and Marketing, <span class="nowrap">November 2026</span></h3>
          </div>
          <span class="tag">Demo data</span>
        </header>
        <p class="rs-sum"><b>120 students</b> checked <b>312 real offers</b> this month. Most of what they could not prove was not a missing skill: it was a project with no result.</p>

        <div class="rs-grid">
          <section aria-labelledby="rs-a">
            <h4 id="rs-a">What they most often could not prove</h4>
            <p class="rs-key"><span class="rs-dot is-partly"></span>Partly proven (a project, no result) <span class="rs-dot is-missing"></span>Missing</p>
            <ul class="rs-bars" role="list">
              <li><span class="rs-name">Presenting results</span><span class="rs-bar" aria-hidden="true"><i class="is-partly" style="--w:31"></i><i class="is-missing" style="--w:15"></i></span><span class="rs-num">46 students<small>31 partly · 15 missing</small></span></li>
              <li><span class="rs-name">Reporting</span><span class="rs-bar" aria-hidden="true"><i class="is-partly" style="--w:27"></i><i class="is-missing" style="--w:14"></i></span><span class="rs-num">41 students<small>27 partly · 14 missing</small></span></li>
              <li><span class="rs-name">Excel</span><span class="rs-bar" aria-hidden="true"><i class="is-partly" style="--w:9"></i><i class="is-missing" style="--w:14"></i></span><span class="rs-num">23 students<small>9 partly · 14 missing</small></span></li>
              <li><span class="rs-name">SQL</span><span class="rs-bar" aria-hidden="true"><i class="is-partly" style="--w:3"></i><i class="is-missing" style="--w:16"></i></span><span class="rs-num">19 students<small>3 partly · 16 missing</small></span></li>
              <li><span class="rs-name">Teamwork</span><span class="rs-bar" aria-hidden="true"><i class="is-partly" style="--w:10"></i><i class="is-missing" style="--w:2"></i></span><span class="rs-num">12 students<small>10 partly · 2 missing</small></span></li>
            </ul>
          </section>
          <section aria-labelledby="rs-b">
            <h4 id="rs-b">By degree</h4>
            <div class="rs-table-wrap">
              <table class="rs-table">
                <thead><tr><th scope="col">Degree</th><th scope="col">Students</th><th scope="col">Most often missing</th></tr></thead>
                <tbody>
                  <tr><th scope="row">Marketing</th><td>48</td><td>Presenting results</td></tr>
                  <tr><th scope="row">Business Administration</th><td>40</td><td>Reporting</td></tr>
                  <tr><th scope="row">Digital Business</th><td>25</td><td>SQL</td></tr>
                  <tr class="is-hidden"><th scope="row">Tourism</th><td>7</td><td>Hidden: fewer than 10 students</td></tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div class="rs-action">
          <p class="rs-kicker">Suggested workshop</p>
          <p><b>“Show the result”, one hour.</b> Each student adds a number or an outcome to one class project. 31 students could turn Presenting results from partly proven to proven.</p>
          <p class="pen-note rs-pen" aria-hidden="true">next workshop</p>
        </div>
      </article>
    </div>

    <div class="wrap section-tight">
      <h2 class="h-section" style="font-size:var(--fs-2xl)">How a pilot works</h2>
      <ol class="flow flow-cards" aria-label="A six-week pilot">
        <li><b>Week 1</b><span>We set up a code for your students and show your team the report (one hour).</span></li>
        <li><b>Weeks 2 to 5</b><span>Students check real offers from your job board and link their own projects.</span></li>
        <li><b>Week 6</b><span>Your first report, and the workshop it points to.</span></li>
      </ol>
    </div>

    <div class="wrap section">
      <div class="grid-split" style="display:grid;gap:var(--s6);align-items:start">
        <div class="price">
          <p class="eyebrow" style="color:var(--night-muted)">Price</p>
          <p class="figure-num">€9,900</p>
          <p>Per year, per university, + VAT. The season pass for all your students (free for them), the monthly report, and one training session for your team. The same as about 520 season passes. Prices are a proposal for this student project.</p>
          <p class="price-why">What changes for your office: students arrive at interviews with real examples in STAR order, and your team spends less time on general CV reviews.</p>
        </div>
        <form class="form-card" id="uni-form" novalidate aria-labelledby="book">
          <h2 id="book" style="font-size:var(--fs-xl);letter-spacing:-.02em">Book a <span class="nowrap">20-minute</span> demo</h2>
          <div class="field"><label class="label" for="u-name">Your name</label><input class="input" id="u-name" autocomplete="name" maxlength="120" required aria-describedby="u-name-error"><p class="error" id="u-name-error" hidden>Please write your name.</p></div>
          <div class="field"><label class="label" for="u-email">Work email</label><input class="input" id="u-email" type="email" spellcheck="false" inputmode="email" autocomplete="email" maxlength="200" required aria-describedby="u-email-error"><p class="error" id="u-email-error" hidden>This email looks incomplete. Example: name@university.edu</p></div>
          <div class="field"><label class="label" for="u-uni">University</label><input class="input" id="u-uni" autocomplete="organization" maxlength="160" required aria-describedby="u-uni-error"><p class="error" id="u-uni-error" hidden>Please write the name of your university.</p></div>
          <button class="btn btn-primary btn-l" type="submit">Book a demo</button>
          <p class="form-alert is-ok" id="uni-done" tabindex="-1" hidden>Request saved. We will answer at your work email to find a time.</p>
          <p class="form-alert is-error" id="uni-fail" tabindex="-1" role="alert" hidden>We could not send it. Check your connection and try again.</p>
          <p class="small muted">Saved in our database in the EU and used only to answer you.</p>
        </form>
      </div>
    </div>'''
page('universities.html', 'CareerOS for universities · See what your students can prove',
     'For careers offices: see which skills your students cannot prove yet, before they apply. Without names.', uni,
     '  <style>@media (min-width: 60em) { .grid-split { grid-template-columns: 1fr 1fr; } }</style>\n')

nf = '''    <section class="page-hero" style="min-height:70vh;display:grid;align-content:center">
      <div class="wrap" style="display:grid;gap:var(--s5);justify-items:start">
        <img src="img/obj-cap.webp" alt="" width="149" height="157" style="width:110px;transform:rotate(-14deg)">
        <h1 class="h-section">This page lost its cap.</h1>
        <p class="lead">The address may be old or mistyped. Everything else is where you left it.</p>
        <div class="hero-actions"><a class="btn btn-primary btn-l" href="index.html">Go to the home page</a><a class="btn btn-secondary btn-l" href="app/index.html">Open my CareerOS</a></div>
      </div>
    </section>'''
page('404.html', 'Page not found · CareerOS', 'This page does not exist.', nf)

# Old addresses (v2) go to their new place, so old links and the QR keep working.
for old, new in [('today.html', 'app/index.html'), ('check.html', 'app/check.html'), ('checks.html', 'app/applications.html'),
                 ('proof.html', 'app/proof.html'), ('interview.html', 'app/interview.html'), ('account.html', 'login.html')]:
    open(old, 'w').write(f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Moved · CareerOS</title>
  <meta name="robots" content="noindex">
  <link rel="canonical" href="{new}">
  <meta http-equiv="refresh" content="0; url={new}">
  <script>location.replace('{new}' + location.search + location.hash);</script>
</head>
<body><p>This page moved. <a href="{new}">Go to the new page</a>.</p></body>
</html>
''')
print('pages written')


# ---------------------------------------------------------------- PEN AND PAPER
# The same language as the home page: paper, the blue marker, blue pen
# notes and the real objects. Pen strokes are SVG paths that draw
# themselves when they come into view (site.js adds .is-in).
PEN_PATHS = {
    'tick':   ('0 0 24 24', ['M4 13.2 9.4 18.4 20.4 5']),
    'ring':   ('0 0 120 60', ['M62 5C22 3 3 17 6 33c3 18 46 23 80 19 27-4 32-23 21-35C96 5 70 2 40 9']),
    'ringw':  ('0 0 240 60', ['M124 5C44 3 6 17 12 33c6 18 92 23 160 19 54-4 64-23 42-35C192 5 140 2 80 9']),
    # a hand-drawn loop with straight sides: it goes round a result on one or two lines without cutting the letters
    'ringp':  ('0 0 240 60', ['M132 5C96 3 44 3 20 7 6 10 3 20 3 31c0 13 5 22 21 24 46 4 146 3 192-1 17-2 21-12 21-24 0-13-6-22-23-24-34-4-84-3-116 2']),
    'arrow':  ('0 0 80 54', ['M4 6c26 0 52 14 66 40', 'M57 40l14 6 2-15']),
    'strike': ('0 0 200 12', ['M2 7C52 3 124 10 198 4']),
    'box':    ('0 0 28 28', ['M5 6c7-2 14-1 18-1 1 6 0 13 0 18-7 1-13 0-18 0-1-6 0-12 0-17']),
    'under':  ('0 0 200 14', ['M2 9C60 4 140 12 198 6']),
}
def pen(kind, d=0, cls=''):
    vb, paths = PEN_PATHS[kind]
    pa = ' preserveAspectRatio="none"' if kind in ('ring', 'ringw', 'ringp', 'strike', 'under') else ''
    segs = ''.join(f'<path pathLength="1" d="{x}"/>' for x in paths)
    extra = (' ' + cls) if cls else ''
    return f'<svg class="pen pen-{kind}{extra}" viewBox="{vb}"{pa} aria-hidden="true" style="--d:{d}ms">{segs}</svg>'

def desk(inner, label, extra_class='', objs=True):
    o = ''
    if objs:
        o = ('<img class="desk-marker" src="img/obj-marker.webp" alt="" width="521" height="557" loading="lazy" decoding="async">'
             '<img class="desk-cap" src="img/obj-cap.webp" alt="" width="298" height="314" loading="lazy" decoding="async">')
    return (f'<figure class="desk {extra_class}">\n          <div class="desk-bg" aria-hidden="true"></div>\n          {inner}\n          {o}\n'
            f'          <figcaption class="visually-hidden">{label}</figcaption>\n        </figure>')

def qa_html(items):
    return '<dl class="qa-grid">' + ''.join(f'<div><dt>{q}</dt><dd>{a}</dd></div>' for q, a in items) + '</dl>'

def label_cells(table_html, labels):
    """Adds data-label to each body cell, so on a phone each row can show as a small card."""
    def row(m):
        cells = iter(labels)
        return re.sub(r'<td>', lambda _: '<td data-label="' + next(cells, '') + '">', m.group(0))
    return re.sub(r'<tr[^>]*><th scope="row">.*?</tr>', row, table_html, flags=re.S)

def TICK(d=0):
    return pen('tick', d) + '<span class="visually-hidden">Yes</span>'
NO = '<span class="no" aria-hidden="true">—</span><span class="visually-hidden">No</span>'


# ---------------------------------------------------------------- PRICING
# Arnau, CRO P3 · 9.4: the anchor (the university price makes €19 small),
# the recommended plan marked, the total and the terms next to the price.
PRICE_FAQ = [
    ('Does the season pass renew by itself?', 'No. It lasts 3 months and then it ends. There is no subscription to cancel.'),
    ('Is VAT included?', 'Yes, the €19 for students includes VAT. The university licence is shown without VAT (+21 % in Spain), because universities compare prices before tax.'),
    ('My university is not a partner. Can I still use CareerOS?', 'Yes. The free plan lets you check one real offer and keep it as an application, with its interview sheet. The season pass is for when you apply to many.'),
    ('Can I take my data with me?', 'Yes, on every plan. Settings has “Download my data” (a JSON file) and “Delete my account”.'),
    ('Are payments real?', 'No. CareerOS is a student project: no payment is taken and the prices are our proposal for a real launch.'),
]
price_sheet = f'''<div class="sheet draw">
            <p class="sheet-co"><b>CareerOS</b> · Price list 2026–27</p>
            <ol class="price-list" role="list">
              <li><span class="pl-name">Free</span><span class="pl-dots"></span><span class="pl-price">€0</span><small>The demo, and one real offer with all its tools</small></li>
              <li class="is-pick"><span class="pl-name"><span class="hl-pen" style="--d:300ms">Season pass</span></span><span class="pl-dots"></span><span class="pl-price ring-wrap">€19{pen('ring', 900)}</span><small>3 months, unlimited offers · paid once, VAT included</small></li>
              <li><span class="pl-name">University licence</span><span class="pl-dots"></span><span class="pl-price">€9,900<i>+ VAT a year</i></span><small>Every student, all year, and a report without names</small></li>
            </ol>
            <p class="sheet-fine">Nothing renews by itself. Download or delete your data on every plan.</p>
            <p class="pen-note pn-price" aria-hidden="true" style="--d:1500ms">our pick for <br>one season{pen('arrow', 1400)}</p>
          </div>'''
pricing = f'''    <section class="desk-hero" aria-labelledby="pr-title">
      <div class="wrap desk-grid">
        <div>
          <p class="eyebrow">Pricing</p>
          <h1 id="pr-title" class="h-section" style="margin-top:12px">Pay once,<br><span class="h-quiet">or not at all.</span></h1>
          <p class="lead">Your first offer is free. You pay €19, once, when you apply to more: each new offer starts with your projects already linked. If your university is a partner, you pay nothing.</p>
          <div class="hero-actions"><a class="btn btn-primary btn-l" href="index.html#start">Check an offer now<svg aria-hidden="true"><use href="#i-arrow"></use></svg></a><a class="btn btn-secondary btn-l" href="universities.html#book">For universities</a></div>
        </div>
        {desk(price_sheet, 'Price list. Free: €0, the demo and one real offer. Season pass: €19 once, VAT included, 3 months, our pick for one season. University licence: €9,900 a year plus VAT.')}
      </div>
    </section>
    <div class="wrap section-tight">
      <h2 class="h-section h-mid">What you pay for</h2>
      <div class="ledger-wrap sheet-flat stack-sm" role="region" aria-label="Free and season pass" tabindex="0">
        <table class="ledger ledger-2">
          <caption class="visually-hidden">What you get for free and what you pay for</caption>
          <thead><tr><th scope="col"><span class="visually-hidden">What</span></th><th scope="col">Your first offer · free</th><th scope="col"><span class="hl-pen">Every offer, 3 months · €19 once</span></th></tr></thead>
          <tbody>
            <tr><th scope="row">Your projects</th><td data-label="First offer, free">You add them once</td><td data-label="Every offer, €19 once"><b>Already there:</b> linked to each new offer for you</td></tr>
            <tr><th scope="row">Your interview answers</th><td data-label="First offer, free">For that offer</td><td data-label="Every offer, €19 once"><b>For every offer</b> you apply to</td></tr>
            <tr><th scope="row">What stops you most</th><td data-label="First offer, free">What is missing in that offer</td><td data-label="Every offer, €19 once"><b>The skill you miss most</b> across all your offers</td></tr>
          </tbody>
        </table>
      </div>
      <h2 class="h-section h-mid">What is in each plan</h2>
      <div class="ledger-wrap sheet-flat draw stack-sm" role="region" aria-label="Features in each plan" tabindex="0">
        <table class="ledger">
          <caption class="visually-hidden">Features in each plan</caption>
          <thead><tr><th scope="col"><span class="visually-hidden">Feature</span></th><th scope="col">Free</th><th scope="col"><span class="hl-pen">Season pass</span></th><th scope="col">University</th></tr></thead>
          <tbody>
            <tr><th scope="row">Read an offer and get your next step</th><td>1 offer</td><td>Unlimited</td><td>Unlimited</td></tr>
            <tr><th scope="row">My proof: projects and results</th><td>{TICK(0)}</td><td>{TICK(80)}</td><td>{TICK(160)}</td></tr>
            <tr><th scope="row">Applications board</th><td>1 application</td><td>Unlimited</td><td>Unlimited</td></tr>
            <tr><th scope="row">Interview sheet in STAR order</th><td>1 offer</td><td>Every offer</td><td>Every offer</td></tr>
            <tr><th scope="row">Deadlines to your calendar</th><td>{TICK(240)}</td><td>{TICK(320)}</td><td>{TICK(400)}</td></tr>
            <tr><th scope="row">Download or delete your data</th><td>{TICK(480)}</td><td>{TICK(560)}</td><td>{TICK(640)}</td></tr>
            <tr><th scope="row">Report for the careers office, without names</th><td>{NO}</td><td>{NO}</td><td>{TICK(720)}</td></tr>
            <tr class="ledger-total"><th scope="row">You pay</th><td>€0</td><td>€19 once, VAT incl.</td><td>€9,900 a year + VAT</td></tr>
          </tbody>
        </table>
      </div>
      <h2 class="h-section h-mid">Questions about paying</h2>
      {qa_html(PRICE_FAQ)}
    </div>'''
pricing = label_cells(pricing, ['Free', 'Season pass', 'University'])
page('pricing.html', 'Pricing · CareerOS: free, €19 a season, or free with your university',
     'CareerOS is free for one offer and free with partner universities. A whole internship season costs €19 once, VAT included, with no subscription.', pricing, faq_ld(PRICE_FAQ))


# ---------------------------------------------------------------- COMPARE
# Competitive Analysis Workshop: direct, indirect and substitute tools.
# Only what each tool's own home page said on 19 Dec 2026; "—" = not there.
COMPARE_FAQ = [
    ('Is CareerOS a résumé builder?', 'No. It does not write your CV. It shows what you can prove for one offer, and what to do next.'),
    ('Why does CareerOS not give a match score?', 'Because a score does not tell you what to do. We show each requirement as proven, partly proven or missing, and one next step.'),
    ('Can I use CareerOS with other tools?', 'Yes. Many students build the CV in one tool, practise on video in another, and use CareerOS to decide which offers they can prove and what to do this week.'),
]
UNK = '<span class="no" title="Its home page does not say">—</span><span class="visually-hidden">Its home page does not say</span>'
tools_sheet = f'''<div class="sheet draw">
            <p class="sheet-co">For this offer, <b>what can I prove?</b></p>
            <ul class="cross-list" role="list">
              <li><b><span class="x-word">Job tracker{pen('strike', 200)}</span></b><span>keeps your list of jobs</span></li>
              <li><b><span class="x-word">ATS scanner{pen('strike', 450)}</span></b><span>matches your CV to keywords</span></li>
              <li><b><span class="x-word">Interview practice{pen('strike', 700)}</span></b><span>lets you rehearse</span></li>
              <li><b><span class="x-word">ChatGPT{pen('strike', 950)}</span></b><span>writes the words you ask for</span></li>
              <li class="is-ours"><b><span class="hl-pen" style="--d:1250ms">CareerOS</span></b><span>checks your proof, gives one step</span>{pen('tick', 1600)}</li>
            </ul>
            <p class="pen-note pn-cross" aria-hidden="true" style="--d:1900ms">good tools, <br>other jobs</p>
          </div>'''
cmp_data = [
    ('Starts from one real offer you chose', TICK(0), 'You save jobs', 'You paste a job description', 'Questions by role and industry', 'If you paste it'),
    ('Checks your real proof: projects with a result', TICK(80), 'Your CV text', 'Your CV text', UNK, 'Your words only'),
    ('Gives a match score', '<b>No, on purpose</b>', 'Yes', 'Yes', UNK, 'If you ask'),
    ('One next step for this week', TICK(160), UNK, 'Keywords to add', UNK, 'If you ask'),
    ('Interview preparation', 'Answers from your own projects', 'Interview tracker (Huntr)', 'AI practice (new)', 'Answer builder, simulator, AI feedback', 'If you ask'),
    ('Tracks applications by stage', TICK(240), 'Yes', 'Yes', UNK, NO),
    ('A version for universities', TICK(320), 'Huntr: yes', 'Yes, “Organizations”', 'Yes, career centers', 'ChatGPT Edu'),
    ('Price for three months', '€19, once', 'Huntr Pro $90 · Teal+ $79', '$89.95 (reviewers)', '$99 (reviewers)', 'Free or paid'),
]
cmp_rows = '\n'.join('            <tr><th scope="row">' + r[0] + '</th>' + ''.join(f'<td>{x}</td>' for x in r[1:]) + '</tr>' for r in cmp_data)
uses = [
    ('You need a polished CV', 'A résumé builder, like Teal or Huntr'),
    ('You must pass an ATS filter', 'An ATS scanner, like Jobscan'),
    ('You want to rehearse on video', 'Interview practice, like Big Interview'),
]
uses_html = '\n'.join(f'        <li><span class="uses-if">{a}</span><span class="uses-then">{b}</span></li>' for a, b in uses)
compare = f'''    <section class="desk-hero" aria-labelledby="cmp-h">
      <div class="wrap desk-grid">
        <div>
          <p class="eyebrow">CareerOS vs other tools</p>
          <h1 id="cmp-h" class="h-section" style="margin-top:12px">Good tools,<br><span class="h-quiet">built for other jobs.</span></h1>
          <p class="lead">Job trackers keep your search organised. ATS scanners match your CV to keywords. Interview tools let you rehearse. CareerOS answers one question: <b>for this offer, what can I prove, and what do I do this week?</b></p>
        </div>
        {desk(tools_sheet, 'A sheet asks: for this offer, what can I prove? Job tracker, ATS scanner, interview practice and ChatGPT are crossed out: they do other jobs. CareerOS is marked: it checks your proof and gives one step.')}
      </div>
    </section>
    <div class="wrap section-tight">
      <h2 class="h-section h-mid">Side by side</h2>
      <div class="cmp-pick" role="group" aria-label="Compare CareerOS with"><button type="button" aria-pressed="true" data-col="3">Job trackers</button><button type="button" aria-pressed="false" data-col="4">ATS scanners</button><button type="button" aria-pressed="false" data-col="5">Interview practice</button><button type="button" aria-pressed="false" data-col="6">ChatGPT</button></div>
      <div class="ledger-wrap sheet-flat draw" role="region" aria-label="Comparison table" tabindex="0">
        <table class="ledger ledger-wide" data-show="3">
          <caption class="visually-hidden">CareerOS compared with job trackers, ATS scanners, interview practice and ChatGPT</caption>
          <thead><tr><th scope="col"><span class="visually-hidden">What it does</span></th><th scope="col"><span class="hl-pen">CareerOS</span></th><th scope="col">Job trackers<small>Teal, Huntr</small></th><th scope="col">ATS scanners<small>Jobscan</small></th><th scope="col">Interview practice<small>Big Interview</small></th><th scope="col">ChatGPT</th></tr></thead>
          <tbody>
{cmp_rows}
          </tbody>
        </table>
      </div>
      <p class="small muted" style="margin-top:var(--s3)">Checked on each tool’s own home page on 19 December 2026. “—” means its home page does not say. Prices checked on 22 December 2026: Huntr and Teal on their own pricing pages; “reviewers” means we only found it in reviews from 2026. Names belong to their owners; tell us if something changed.</p>

      <h2 class="h-section h-mid">When to use what</h2>
      <ol class="uses" role="list">
{uses_html}
        <li class="is-ours"><span class="uses-if">You want to know what you can prove for one offer</span><span class="uses-then"><span class="mark">CareerOS</span> <a class="arrow-link" href="index.html#demo">try it, no account<svg aria-hidden="true"><use href="#i-arrow"></use></svg></a></span></li>
      </ol>

      <h2 class="h-section h-mid">Questions</h2>
      {qa_html(COMPARE_FAQ)}
    </div>'''
page('compare.html', 'CareerOS vs Teal, Huntr, Jobscan, Big Interview and ChatGPT',
     'How CareerOS differs from job trackers, ATS scanners, interview practice and ChatGPT: it checks your real proof for one offer and gives one next step, never a score.', compare, faq_ld(COMPARE_FAQ))


# ---------------------------------------------------------------- SKILLS
skills = json.load(open('tools/skills.json', encoding='utf-8'))
WORDS = {
    'excel': 'Excel, spreadsheets, pivot tables, hojas de cálculo', 'teamwork': 'teamwork, team player, collaboration, trabajo en equipo',
    'communication': 'communication, presenting, presentations, public speaking', 'reporting': 'reports, dashboards, KPIs, Power BI, Tableau, Looker Studio',
    'english': 'English, inglés', 'spanish': 'Spanish, español', 'analytics': 'Google Analytics, GA4, web analytics',
    'data': 'data analysis, analytical skills, análisis de datos', 'social': 'social media, Instagram, TikTok, community manager',
    'writing': 'copywriting, content creation, writing posts', 'design': 'Canva, Figma, Photoshop, Adobe', 'sql': 'SQL',
    'python': 'Python', 'crm': 'CRM, Salesforce, HubSpot', 'abtest': 'A/B testing, split tests', 'seo': 'SEO, SEM, Google Ads',
    'pm': 'project management, Trello, Asana', 'research': 'market research, surveys, competitor analysis',
    'customer': 'customer service, customer care, atención al cliente', 'sales': 'sales, selling, ventas', 'leadership': 'leadership, leading a team, liderazgo',
}
EXAMPLE = {  # what "proven" looks like: a project + a result (fictional examples)
    'excel': ('a campaign tracker in Excel for a class project', 'used by 4 classmates every week'),
    'teamwork': ('a launch plan made in a team of 4', 'chosen as the best of 6 groups'),
    'communication': ('a 10-minute presentation of a group project', 'the teacher used it as the example for next year'),
    'reporting': ('a weekly one-page report on a free dataset', 'three numbers and one recommendation that the class followed'),
    'english': ('an Erasmus semester in English', 'passed all 5 subjects'),
    'spanish': ('a project done fully in Spanish', 'presented to a Spanish-speaking client'),
    'analytics': ('the free Google Analytics course and the demo account', 'found the page where most visitors leave'),
    'data': ('a question answered with a public dataset', 'one chart with the answer, shared with the class'),
    'social': ('5 posts for a real account', 'the best one reached 2,300 people'),
    'writing': ('5 short posts for a brand you like', 'one piece of feedback from a real reader'),
    'design': ('3 posts made in Canva for a club', 'the most liked post of the month'),
    'sql': ('3 business questions answered with SQL on a free dataset', 'each query and its answer in one shared page'),
    'python': ('a script that automates a weekly task', 'saves 30 minutes every week'),
    'crm': ('a contact list for a student club in a free CRM', '60 members tracked through one term'),
    'abtest': ('two versions of the same post for the same audience', 'version B got 40 % more clicks'),
    'seo': ('one page improved for one keyword', 'from position 18 to 6 in Google in a month'),
    'pm': ('a small event planned in Trello', 'done on time with 5 volunteers'),
    'research': ('a 10-question survey with 20 people', 'three findings the team acted on'),
    'customer': ('a weekend job helping customers', 'about 40 customers per shift, no complaints'),
    'sales': ('selling tickets for a university event', '120 tickets sold in a week'),
    'leadership': ('leading a group of 5 in a class project', 'delivered a week early'),
}
by_id = {s['id']: s for s in skills}
order = [s['id'] for s in skills]
NAMES = {'excel', 'english', 'spanish', 'sql', 'python', 'crm', 'seo', 'analytics', 'abtest', 'design'}
def cap(t): return t[0].upper() + t[1:]

for i, s in enumerate(skills):
    sid, lab = s['id'], s['label']
    word = lab if sid in NAMES else lab.lower()
    ex = EXAMPLE[sid]
    time = s['quick'] or 'One or two evenings'
    rel = [by_id[order[(i + k) % len(order)]] for k in (1, 2, 3)]
    faq = [
        (f'How do I prove {lab} with no work experience?', f'Use a class project, a club, a course or a part-time job. It counts as proof when it has a result. A first proof: {s["task"]}'),
        (f'What will they ask about {lab} in an interview?', f'A typical question is: “{s["q"]}” Answer in STAR order: situation, task, action, result.'),
        (f'Is it enough to write “{lab}” on my CV?', 'No. Saying is not proving. Employers trust an example with a result more than a word on a list.'),
    ]
    # The proof, as CareerOS shows it: the requirement marked, your project, its result ringed in pen.
    proof_sheet = f'''<div class="sheet proof-sheet draw">
            <p class="sheet-co">The offer asks for</p>
            <p class="ps-req"><span class="hl-pen" style="--d:200ms">{lab}</span></p>
            <div class="ps-row"><span class="ps-k">Your project</span><span>{cap(ex[0])}</span></div>
            <div class="ps-row"><span class="ps-k">Its result</span><span class="ring-wrap ps-result">{cap(ex[1])}{pen('ringp', 800, 'pen-ring')}</span></div>
            <p class="ps-status"><span class="status" data-status="proven"><svg aria-hidden="true"><use href="#i-proven"></use></svg>Proven</span></p>
            <p class="pen-note pn-proof" aria-hidden="true" style="--d:1500ms">project + result <br>= proof</p>
          </div>'''
    body = f'''    <section class="desk-hero guide-hero" aria-labelledby="g-title">
      <div class="wrap desk-grid">
        <div>
          <nav class="crumbs small" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><a href="skills.html">Skills guides</a><span aria-hidden="true">/</span><span aria-current="page">{lab}</span></nav>
          <h1 id="g-title" class="h-section" style="margin-top:12px">How to prove {lab}</h1>
          <p class="lead short-answer">Show one project where you used {word}, <mark>with a result</mark> you can count. Writing “{lab}” on your CV is not proof.</p>
        </div>
        {desk(proof_sheet, f'How CareerOS shows proof of {lab}: the offer asks for {lab}; your project: {ex[0]}; its result: {ex[1]}; status: proven.', 'desk-s', objs=False)}
      </div>
    </section>
    <div class="wrap section-tight guide">
      <article class="g-body">
        <h2>Three ways it can look</h2>
        <ul class="levels" role="list">
          <li><span class="status" data-status="proven"><svg aria-hidden="true"><use href="#i-proven"></use></svg>Proven</span><p>A project that shows {word} and has a result, like the sheet above.</p></li>
          <li><span class="status" data-status="partly"><svg aria-hidden="true"><use href="#i-partly"></use></svg>Partly proven</span><p>The same project, with no result yet. Add a number or an outcome: about 5 minutes.</p></li>
          <li><span class="status" data-status="missing"><svg aria-hidden="true"><use href="#i-missing"></use></svg>Missing</span><p>No project shows it yet. Start with the task below.</p></li>
        </ul>

        <h2>No proof yet? Do this</h2>
        <div class="todo draw">{pen('box', 100)}<p>{s['task']}</p><span class="todo-time" aria-hidden="true">{time.lower()}</span><span class="visually-hidden">Time: {time.lower()}.</span></div>

        <h2>The question you may hear</h2>
        <blockquote class="q">“{s['q']}”</blockquote>
        <p class="g-p">Answer it with your own project, in STAR order:</p>
        <dl class="star-hand">
          <div><dt>S</dt><dd><b>Situation.</b> Where it happened: a class, a club, a job.</dd></div>
          <div><dt>T</dt><dd><b>Task.</b> What you had to do.</dd></div>
          <div><dt>A</dt><dd><b>Action.</b> The two or three things you did yourself.</dd></div>
          <div><dt>R</dt><dd><b>Result.</b> The number or the outcome. Most students forget this part.</dd></div>
        </dl>

        <h2>Words offers use for it</h2>
        <p class="g-p">CareerOS finds {word} when an offer says: <i>{WORDS[sid]}</i>.</p>

        <h2>Questions</h2>
        {qa_html(faq)}
      </article>
      <aside class="g-side">
        <p class="g-side-h">Does your offer ask for {lab}?</p>
        <p class="small muted">Paste it and see what you can prove. No account needed.</p>
        <a class="btn btn-primary btn-block" href="index.html#demo">Check an offer</a>
        <p class="g-side-h" style="margin-top:var(--s6)">Other skills</p>
        <ul role="list">{''.join(f'<li><a href="skills/{r["id"]}.html">{r["label"]}</a></li>' for r in rel)}</ul>
        <a class="arrow-link small" href="skills.html">All 21 guides<svg aria-hidden="true"><use href="#i-arrow"></use></svg></a>
      </aside>
    </div>'''
    page(f'skills/{sid}.html', f'How to prove {lab} in an internship application · CareerOS',
         f'What counts as proof of {lab}, a first proof you can make in {time.lower()}, the interview question you may hear and how to answer it in STAR order.',
         body, faq_ld(faq) + crumbs_ld([('Home', ''), ('Skills guides', 'skills.html'), (lab, f'skills/{sid}.html')]), pre='../')

# The hub: an index, like the back of a book, grouped by first letter.
groups = {}
for s in sorted(skills, key=lambda x: x['label'].lower()):
    groups.setdefault(s['label'][0].upper(), []).append(s)
index_html = '\n'.join(
    f'''        <section class="ix-group" aria-label="{L}"><h2 class="ix-letter" aria-hidden="true">{L}</h2><ul role="list">''' +
    ''.join(f'<li class="skill-card" data-name="{html.escape((x["label"] + " " + WORDS[x["id"]]).lower())}"><a href="skills/{x["id"]}.html"><span class="ix-name">{x["label"]}</span><span class="ix-dots" aria-hidden="true"></span><span class="ix-time">{(x["quick"] or "One or two evenings").lower()}</span></a></li>' for x in items) +
    '</ul></section>' for L, items in groups.items())
hub = f'''    <section class="page-hero index-hero">
      <div class="wrap">
        <p class="eyebrow">Skills guides</p>
        <h1 class="h-section" style="margin-top:12px">How to prove the skills<br><span class="h-quiet">internship offers ask for most.</span></h1>
        <p class="lead">21 guides. For each one: what counts as proof, a first proof you can make this week, and the interview question you may hear.</p>
        <div class="hub-search"><label class="visually-hidden" for="skill-q">Find a skill</label><svg aria-hidden="true"><use href="#i-search"></use></svg><input id="skill-q" type="search" placeholder="Find a skill, like SQL or Excel" autocomplete="off"></div>
      </div>
    </section>
    <div class="wrap section-tight">
      <div class="skill-index" id="skill-grid">
{index_html}
      </div>
      <p class="muted" id="skill-none" hidden>No guide for that yet. Try another word, or <a class="link" href="index.html#demo">check your offer</a>: it lists what it asks for.</p>
      <p class="small muted ix-note">The time next to each skill is how long a first proof takes.</p>
    </div>'''
page('skills.html', 'Skills guides: how to prove what internship offers ask for · CareerOS',
     'Guides for 21 skills internship offers ask for: what counts as proof, a first proof you can make this week, and the interview question you may hear.', hub,
     ld({'@context': 'https://schema.org', '@type': 'ItemList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': SITE + f'skills/{s["id"]}.html', 'name': s['label']} for i, s in enumerate(skills)]}))

print('built pricing, compare, skills hub and', len(skills), 'guides')
