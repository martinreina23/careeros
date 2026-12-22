# CareerOS

**Know what you can prove. Get ready for your first job.**

CareerOS is a student project for the Web Programming course at ESIC University (2026), by José Antonio García, Adrián Lozano and Lucas Gutiérrez. Live site: https://martinreina23.github.io/careeros/

## What it is

For final-year Business and Marketing students with a job offer in front of them:

1. You paste **one real job offer**. CareerOS highlights what it asks for.
2. You link **your own projects** to each requirement: class projects, jobs or courses. With a result it is *proven*, without one *partly proven*, with nothing *missing*. Never a score.
3. You get **one next step**, and CareerOS follows the application until the interview: Today, Applications (a board by stage), Interview sheet (STAR answers from your projects) and My proof.

The university pays (B2B2C): free for students, and the careers office gets a report of the skills most often missing, without names.

## v3 (19 December 2026): how real SaaS products are built

| Before (v2) | Now (v3) | Why |
|---|---|---|
| "Log in" opened a page inside the app, with its menu | `login.html` and `signup.html` are their own pages: split screen, no website menu | What Huntr, Teal and most SaaS do: one job per page, fewer exits (CRO) |
| The app opened without an account | The app is closed. `js/guard.js` sends you to the login page before anything paints, and brings you back to the page you asked for (`?next=`) | A tool with your data needs an owner. The server checks too: `cloud.verify()` and Row Level Security |
| Value first meant "use the app without an account" | Value first is now **the demo on the home page**: read an offer and get a next step, no account. If you sign up, the offer comes with you | Same CRO rule (show the value before you ask), in the right place |
| Cards with a coloured top line, underlined links as a list | A real app: light sidebar with your profile and "Log out", search, a board you can drag, loading skeletons, example data in one click, "Saving… Saved" | It has to look like a product people use every week |
| A static home page | A 3D hero (Three.js), a story told in layers while you scroll, cards that stack, a wall of applications, words that fill in, our own animated logo | One wow moment per page, and motion that explains the product |

## v3.2 (19 December 2026): faster to use

- **Paste anywhere:** on Check a job, press Ctrl+V (⌘+V) and the offer is read at once.
- **Clip to CareerOS:** a bookmark for LinkedIn and InfoJobs. On an offer, one click opens the check, already read. Tested on a real LinkedIn and a real InfoJobs offer on 19 Dec 2026. Sites change their pages: if it finds nothing, select the text first.
- **Skills from your words:** when you add a project, the skills we find in what you wrote are marked for you.
- **Import from LinkedIn:** upload the data file LinkedIn gives you (Settings & Privacy → Data privacy → Get a copy of your data). We read Projects.csv and Positions.csv in the browser.
- **Home page cards:** the real app at its real size, with one live event in each.

## v3.1 (19 December 2026): what competitors have, in our own language

| New | What it is | Why |
|---|---|---|
| Menu with Product, Pricing, Resources | Dropdowns that work with the keyboard | Same structure as Teal and Jobscan |
| `pricing.html` | A price list on paper: €0, €19 once (VAT incl.), €9,900 a year + VAT; the season pass marked and ringed in pen | Arnau CRO P3 · 9.4 (anchor, recommended plan, no surprises) |
| `compare.html` | Job trackers, ATS scanners, interview practice and ChatGPT crossed out in pen; a table checked on each tool's home page (19 Dec 2026) | Competitive analysis; honest proof |
| `skills.html` + 21 guides in `skills/` | How to prove each skill: short answer, proof sheet, first task, interview question in STAR, FAQ data | SEO and GEO (CRO P4); built from the same rules as the app |
| App: Jump to (Ctrl K) | Any page, application, project or guide from the keyboard | Flexibility (heuristic 7) |
| App: history and pipeline | Each change of stage with its date; how many applications reached each stage | Status (heuristic 1); measure, do not invent |

## How to open it

- **Online:** the live site above. Accounts only work online (and on `localhost`).
- **Like in class:** open the folder in VS Code and choose *Open with Live Server*. The website and the demo work; to use the app, log in (Supabase).
- `js/config.js` holds the Supabase project URL and the public key. If it is empty, the login pages say that accounts are not set up.

## What is inside

```
index.html            Home: 3D hero, the problem (NACE), the story in layers, demo without an account,
                      the wall (Handshake), cards that stack, why not ChatGPT, universities, call to action
how-it-works.html     Rules, limits, prices, FAQ (JSON-LD), privacy
pricing.html          Price list on paper, what is in each plan, questions about paying
compare.html          CareerOS vs job trackers, ATS scanners, interview practice and ChatGPT
skills.html           Index of the 21 skills guides; skills/<skill>.html is one guide
universities.html     For careers offices: what they get, example report, price, demo form
login.html            Log in · forgot password · new password (from the email link)
signup.html           Create an account (the demo offer comes with you)
404.html              Page not found
app/index.html        Today: greeting, first steps, 4 numbers, one step per application, deadlines, gaps
app/applications.html Board by stage (drag or menu), list view, search
app/check.html        Check a job: the offer highlighted, requirements with proof, next step, details
app/interview.html    Interview sheet: question + STAR answer per requirement, practised, print
app/proof.html        My proof: proof map and projects
app/settings.html     Name, password, download my data, delete data, delete account, log out
today.html, check.html, checks.html, proof.html, interview.html, account.html
                      Old v2 addresses: they send you to the new page, so old links and the QR work
css/base.css          Tokens, type, buttons, forms, status, dialog (shared)
css/site.css          The website            css/auth.css   Log in and sign up
css/app.css           The app
css/guide.css         The guided check (home and app)      js/guide.js
css/ui.css            shadcn/ui parts from Basecoat (MIT), built by tools/build_ui.mjs
js/vendor/            NumberFlow (MIT), not changed
js/guard.js           Closes the app without a session (runs in <head>)
js/cloud.js           Accounts and data: Supabase Auth and Data API with fetch(), no library
js/core.js            The product rules: read an offer, status, next step (shared by demo and app)
js/app.js             The app            js/auth.js     Log in and sign up
js/site.js            The website: header, 3D loading, story, demo, stacking cards, word reveal
js/icons.js           Line icons and the logo, as one SVG sprite
js/hero3d.js          The 3D scene, built from src/hero3d.js (only the parts of Three.js we use)
src/hero3d.js         Source of the 3D scene
img/                  Logo, AI renders (ChatGPT), cut-out objects for the layers, 3D still
supabase/schema.sql   Tables, security rules (RLS), delete my account
tests/                e2e.js (170 checks) against mock-supabase.js; render-art.* renders the 3D still
tools/                build_pages.py writes the inner pages and the 21 guides; build_app_pages.py the 6 app pages
decisions.md          Why every element is there      ai-log.md   How we used AI
```

## Main decisions (details in `decisions.md`)

- **A website that convinces, an app that is used** (Arnau, Designing Websites P1, slide 6). Big type and motion on the website; small type, hairlines and grey surfaces in the app.
- **Three colours (60-30-10):** white, ink `#14213D` and yellow `#FFD93D`, which is only the main button of each screen (the logo is the one exception). What CareerOS marks on the offer is light blue `#C3D1FF`, from the same family as the pen `#2440A0`. Green, orange and red mean proven, partly and missing, always with an icon and a word.
- **Two type families** (slide 28): Inter and a ballpoint handwriting. One scale, ratio 1.25 from 16 px.
- **Motion with a meaning:** the blue marker marks requirements, the cap comes off, the sticky note with the next step lands, a card moves to "Applied". Short in the app (150–260 ms), longer only in the story. With "reduce motion", everything is still and complete.
- **Progressive enhancement:** the 3D only loads on big screens with WebGL, after the page; phones get the picture. The story shows its final state without JavaScript.
- **Security:** the app is closed in the browser (guard) and on the server (verify + Row Level Security). User text always goes in with `textContent` (no XSS). `?next=` only accepts our own app pages (no open redirect).
- **Privacy:** no tracking tools, data in the EU, download (GDPR art. 20) and delete (art. 17) in Settings.

## Quality checks (19 December 2026)

| Check | Result |
|---|---|
| End-to-end tests (`tests/e2e.js`) | 170 of 170 pass (v4.3 adds 22: the guided check at home and in the app, prices next to other tools, one yellow button per screen; v4.2 added 4: yellow only on the main button, one per first screen, and the home says what you get and what it costs; v4.1 added 12 phone checks that things fit: notes inside their paper and board, the ring round the result, the header over the hero, one-line path and titles, Jump to from the phone search box; v4 adds 21: what each skill means and the offer's own words per requirement, report and real form on universities, the demo's real answers, job post in the app, one name per action, one search box, Today for new users, interview by project; v3.4 adds 21 phone checks at 360 px with touch: no sideways scroll, thumb bar, folded offer, 44 px answers, link message, stacked tables, board chips, save button low, 16 px fields; v3.2 adds paste, clip, skills from your words and LinkedIn import; v3.1 added menu, pricing, comparison, guides, Jump to, history and pipeline): closed app, `?next`, errors, sign up, board, check, interview, proof, XSS, settings, log out, open redirect, expired and broken sessions, demo → account, delete account |
| axe-core (WCAG 2.2 AA + best practices) | 0 violations on 21 pages and states (Jump to open included), at 1440 and 390 px |
| Lighthouse mobile, home | Performance 98, Accessibility 100, Best practices 100, SEO 100 (LCP 2.0 s, CLS 0, tap targets pass) |
| Phone and tablet (v3.4) | Every page and app screen at 360, 390, 430 and 768 px with touch: no sideways scroll, 0 targets under 44 px, every field 16 px. Screenshots at 390 / 768 / 1440 px in `docs/responsive/`. Why each change: `decisions.md`, v3.4 |
| Lighthouse mobile, FAQ and login | 100 / 100 / 100; login SEO lower on purpose (`noindex`) |
| Lighthouse mobile, pricing, compare, skills, a guide | 99–100 in all four (LCP 1.2–2.1 s, CLS 0) |
| W3C validator | HTML 0 errors; CSS only flags `animation-timeline` (the validator does not know it yet) |
| 390 px and 1440 px | No horizontal scroll |

Not checked yet: the 3D on a real laptop GPU (our test machine renders WebGL in software), and a screen reader used by a person.

## Tests

```
# terminal 1: the site with js/config.js pointing to the mock: { supabaseUrl: 'http://127.0.0.1:8790', supabaseAnonKey: 'test-anon-key' }
python3 -m http.server 8767
# terminal 2
node tests/mock-supabase.js
# terminal 3 (needs Playwright)
node tests/e2e.js
```

## 3D scene

`src/hero3d.js` → `js/hero3d.js` with `npx esbuild src/hero3d.js --bundle --minify --format=iife --outfile=js/hero3d.js`. The still picture (`img/hero-still.webp`) is the first frame, rendered with `tests/render-art.js`.

## Limits

- The keyword list (about 20 skills) can miss a requirement or find a wrong one: you can remove and add them. A real version would use AI on a server; an API key must never be in a public page.
- Companies, offers and the university report are fictional (marked "demo data"). Sources: NACE *Job Outlook 2025*; Handshake *Internships Index 2025*.
- Supabase's built-in email only reaches the project's team (about 2 emails per hour): "forgot password" needs a custom SMTP for real users. "Confirm email" is off for the MVP.
- Prices are a proposal for a student project.

## Credits

- Ideas for three effects (animated beam, border that lights under the pointer, progressive blur) come from Magic UI (magicui.design, MIT license). We rewrote them in plain CSS and JavaScript.

- Fonts: Inter (Rasmus Andersson) and Reenie Beanie, SIL Open Font License (`fonts/`).
- 3D: Three.js (MIT). Renders of the job offer, highlighter, cap, sticky note, folder and index cards: generated with ChatGPT and cut out by us. Icons and logo: drawn by us in SVG.
