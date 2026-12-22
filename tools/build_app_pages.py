# Run from the site folder: python3 tools/build_app_pages.py
# Writes the 6 app pages with the same shell (menu, top bar, tab bar).
# The shell is plain HTML in every page (heuristic 4, consistency); JS only fills it in.
NAV = [
  ('today', 'index.html', 'today', 'Today', ''),
  ('applications', 'applications.html', 'board', 'Applications', 'apps'),
  ('interview', 'interview.html', 'interview', 'Interview prep', ''),
  ('proof', 'proof.html', 'folder', 'My proof', 'proof'),
]
TABS = [('today','index.html','today','Today'),('applications','applications.html','board','Applications'),('check','check.html','scan','Check'),('proof','proof.html','folder','Proof')]

def shell(page, title, desc, main):
    nav = '\n'.join(
        f'          <li><a class="side-link" href="{href}"{" aria-current=\"page\"" if key == page else ""}><svg class="icon" aria-hidden="true"><use href="#i-{ic}"></use></svg>{label}' +
        (f'<span class="count" data-count="{cnt}"></span>' if cnt else '') + '</a></li>'
        for key, href, ic, label, cnt in NAV)
    tabs = '\n'.join(
        f'    <a href="{href}"{" aria-current=\"page\"" if key == page else ""}><svg class="icon" aria-hidden="true"><use href="#i-{ic}"></use></svg>{label}</a>'
        for key, href, ic, label in TABS)
    settings_cur = ' aria-current="page"' if page == 'settings' else ''
    check_cur = ' aria-current="page"' if page == 'check' else ''
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} · CareerOS</title>
  <meta name="description" content="{desc}">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#FBFBFC">
  <link rel="icon" href="../img/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../img/apple-touch-icon.png">
  <link rel="preload" href="../fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../fonts/inter-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../css/base.css">
  <link rel="stylesheet" href="../css/ui.css">
  <link rel="stylesheet" href="../css/app.css">
  <link rel="stylesheet" href="../css/guide.css">
  <!-- The app is closed: without a session, this sends you to the login page before anything paints. -->
  <script src="../js/guard.js"></script>
  <script src="../js/icons.js" defer></script>
  <script src="../js/config.js" defer></script>
  <script src="../js/cloud.js" defer></script>
  <script src="../js/core.js" defer></script>
  <script src="../js/vendor/number-flow.js" defer></script>
  <script src="../js/guide.js" defer></script>
  <script src="../js/app.js" defer></script>
</head>
<body class="app" data-page="{page}">
  <a class="skip-link" href="#main">Skip to content</a>
  <noscript><p class="noscript">CareerOS needs JavaScript to open your account. Turn it on and reload the page.</p></noscript>
  <div class="shell">
    <aside class="side" id="side" aria-label="Main menu">
      <div class="side-top">
        <a class="logo" href="../index.html"><svg class="logo-mark" aria-hidden="true"><use href="#i-mark"></use></svg>CareerOS</a>
        <button class="btn btn-ghost btn-icon side-close" type="button" data-action="close-menu" aria-label="Close menu"><svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg></button>
      </div>
      <a class="btn btn-ink side-new" href="check.html"{check_cur}><svg aria-hidden="true"><use href="#i-plus"></use></svg>Check an offer</a>
      <nav aria-label="App">
        <p class="side-group">Your job search</p>
        <ul role="list">
{nav}
        </ul>
        <p class="side-group">Account</p>
        <ul role="list">
          <li><a class="side-link" href="settings.html"{settings_cur}><svg class="icon" aria-hidden="true"><use href="#i-settings"></use></svg>Settings</a></li>
          <li><a class="side-link" href="../skills.html"><svg class="icon" aria-hidden="true"><use href="#i-list"></use></svg>Skills guides</a></li>
          <li><a class="side-link" href="../how-it-works.html"><svg class="icon" aria-hidden="true"><use href="#i-alert"></use></svg>Help and privacy</a></li>
        </ul>
      </nav>
      <div class="side-user">
        <span class="avatar" data-user="initials" aria-hidden="true"></span>
        <span class="side-user-text"><strong data-user="name">&nbsp;</strong><span data-user="email"></span></span>
        <button class="btn btn-ghost btn-icon" type="button" data-action="logout" aria-label="Log out" title="Log out"><svg class="icon" aria-hidden="true"><use href="#i-logout"></use></svg></button>
      </div>
    </aside>
    <div class="scrim" data-action="close-menu" aria-hidden="true"></div>

    <div class="main-col">
      <header class="topbar">
        <button class="btn btn-ghost btn-icon menu-btn" type="button" data-action="open-menu" aria-controls="side" aria-expanded="false" aria-label="Open menu"><svg class="icon" aria-hidden="true"><use href="#i-menu"></use></svg></button>
        <form class="search" role="search" action="applications.html">
          <svg class="icon" aria-hidden="true"><use href="#i-search"></use></svg>
          <label class="visually-hidden" for="q">Search your applications</label>
          <input class="search-input" id="q" name="q" type="search" placeholder="Search or jump to…" autocomplete="off" enterkeyhint="search">
          <button class="search-jump" type="button" data-action="open-cmdk" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" aria-label="Jump to a page, an application or a guide (Ctrl K)">Ctrl K</button>
        </form>
        <div class="topbar-right">
          <span class="save-state" id="save-state" role="status" aria-live="polite"></span>
          <a class="avatar-link" href="settings.html" aria-label="Your account settings"><span class="avatar" data-user="initials" aria-hidden="true"></span></a>
        </div>
      </header>

      <main id="main" class="page" tabindex="-1">
{main}
      </main>
    </div>
  </div>

  <nav class="tabbar" aria-label="App, short menu">
{tabs}
  </nav>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <!-- Add or edit a project (a proof). Native dialog: focus and Escape for free. -->
  <dialog class="dialog" id="project-dialog" aria-labelledby="pd-title">
    <form method="dialog" id="project-form" novalidate>
      <div class="dialog-head"><h2 id="pd-title">Add a project</h2><button class="btn btn-ghost btn-icon" value="cancel" formnovalidate aria-label="Close"><svg class="icon" aria-hidden="true"><use href="#i-x"></use></svg></button></div>
      <div class="dialog-body">
        <div class="field"><label class="label" for="pd-name">Name</label><input class="input" id="pd-name" maxlength="120" required aria-describedby="pd-name-error" placeholder="Campaign tracker (class project)"><p class="error" id="pd-name-error" hidden>Give your project a name.</p></div>
        <div class="field"><label class="label" for="pd-what">What you did</label><textarea class="textarea" id="pd-what" maxlength="2000" rows="3" style="min-height:6rem" placeholder="Built an Excel tracker for a 4-week campaign."></textarea></div>
        <div class="field"><label class="label" for="pd-result">Result <span class="opt">(a number or an outcome)</span></label><input class="input" id="pd-result" maxlength="1000" aria-describedby="pd-result-help" placeholder="Used by 4 classmates every week"><p class="help" id="pd-result-help">With a result, the skills of this project count as proven.</p></div>
        <div class="field"><label class="label" for="pd-link">Link <span class="opt">(optional)</span></label><input class="input" id="pd-link" type="url" maxlength="500" placeholder="https://"></div>
        <fieldset class="field" style="border:0;padding:0;margin-top:var(--s4)"><legend class="label" style="margin-bottom:var(--s2)">Skills it shows</legend><p class="help skills-found" id="pd-found">Write what you did: we mark the skills we find in it. You can change them.</p><div class="skill-picks" id="pd-skills"></div><p class="error" id="pd-skills-error" hidden>Choose at least one skill.</p></fieldset>
      </div>
      <div class="dialog-foot"><button class="btn btn-secondary" value="cancel" formnovalidate>Cancel</button><button class="btn btn-primary" id="pd-save" value="save">Save project</button></div>
    </form>
  </dialog>

  <dialog class="dialog" id="confirm-dialog" aria-labelledby="cd-title" style="width:min(420px,calc(100vw - 2rem))">
    <form method="dialog">
      <div class="dialog-head"><h2 id="cd-title">Are you sure?</h2></div>
      <div class="dialog-body"><p id="cd-text"></p></div>
      <div class="dialog-foot"><button class="btn btn-secondary" value="no">Cancel</button><button class="btn btn-danger" value="yes" id="cd-yes">Delete</button></div>
    </form>
  </dialog>
</body>
</html>
'''

SK = '<div class="stats">' + '<span class="skeleton sk-stat"></span>' * 4 + '</div><span class="skeleton sk-card"></span>'

pages = {
 'index': ('today', 'Today', 'Your week in CareerOS: one step for each application, your deadlines and what you still cannot prove.', f'''        <div class="page-head">
          <div><span class="date" id="today-date"></span><h1 id="hello">Your week</h1><p id="hello-sub">One step for each application, your deadlines, and what you still cannot prove.</p></div>
          <div class="head-actions"><a class="btn btn-secondary" href="check.html"><svg aria-hidden="true"><use href="#i-plus"></use></svg>Check an offer</a></div>
        </div>
        <div id="view" aria-busy="true">{SK}</div>'''),
 'applications': ('applications', 'Applications', 'Every offer you checked, by stage: preparing, applied, interview, offer.', f'''        <div class="page-head">
          <div><h1>Applications</h1><p id="apps-sub">Every offer you checked, with its stage, deadline and next step.</p></div>
          <div class="head-actions"><a class="btn btn-secondary" href="check.html"><svg aria-hidden="true"><use href="#i-plus"></use></svg>Check an offer</a></div>
        </div>
        <div id="view" aria-busy="true">{SK}</div>'''),
 'check': ('check', 'Check an offer', 'Paste one job offer, link your proof to each requirement and get one next step.', f'''        <div id="view" aria-busy="true"><span class="skeleton sk-line" style="width:40%;margin-bottom:24px"></span><div class="check-grid"><span class="skeleton sk-card" style="height:420px"></span><span class="skeleton sk-card" style="height:420px"></span></div></div>'''),
 'interview': ('interview', 'Interview prep', 'For each requirement: the question you may hear and your real example in STAR order.', f'''        <div id="view" aria-busy="true"><span class="skeleton sk-line" style="width:40%;margin-bottom:24px"></span><span class="skeleton sk-card" style="height:360px"></span></div>'''),
 'proof': ('proof', 'My proof', 'Your class projects, jobs and courses, and the skills each one proves.', f'''        <div class="page-head">
          <div><h1>My proof</h1><p>Class projects, jobs and courses. A project with a result proves its skills.</p></div>
          <div class="head-actions"><button class="btn btn-secondary" type="button" data-action="import-linkedin"><svg aria-hidden="true"><use href="#i-download"></use></svg>Import from LinkedIn</button><button class="btn btn-secondary" type="button" data-action="add-project"><svg aria-hidden="true"><use href="#i-plus"></use></svg>Add a project</button><input type="file" id="li-file" accept=".zip,.csv" multiple hidden></div>
        </div>
        <div id="view" aria-busy="true">{SK}</div>'''),
 'settings': ('settings', 'Settings', 'Your CareerOS account: name, password, your data and deleting your account.', f'''        <div class="page-head"><div><h1>Settings</h1><p>Your account and your data. Everything is kept in the EU, and only you can see it.</p></div></div>
        <div id="view" aria-busy="true"><span class="skeleton sk-card"></span></div>'''),
}
for fname, (page, title, desc, main) in pages.items():
    open(f'app/{fname}.html', 'w').write(shell(page, title, desc, main))
print('ok', list(pages))
