# Decision log: why every element is there

Rule we follow (Designing Websites That Work, slide 4): *every design choice traces back to a finding, and every finding changes at least one choice.*

How to read each row: **element → what it gives the user → the finding behind it → the rule from class → how we check it.**

Findings used:
- **F1** More offers do not give more clarity → start from ONE offer.
- **F2** Every tool does only one part → proof for each requirement + one step.
- **F3** Saying is not proving: 96.1 % of employers want communication, but only 53.5 % see it in new graduates (NACE, *Job Outlook 2025*).
- **F4** The university pays (B2B2C): the student uses it, the careers office decides, the university pays.
- **F5** Our first version (v0) had too much on screen, and users did not know what to do first.
- **F6** Recruiters reject general AI-written texts (62 % of HR workers in the Resume Now 2025 survey we used for our brand), and a score does not tell you what to do next. Our brand promise is to be honest and never give a score.

---

## 0000000000. v4.3 (22 December 2026): understood at first sight, guided, and why this one and not another

What Adrián asked, from Arnau's feedback: anyone must get the idea at once, see why to pay for this and not for another tool, and be led to the next step on every screen. And the parts should be ones that already work, not invented by us or by an AI.

| # | Change | Why | How we check it |
|---|---|---|---|
| 1 | Home: three short lines (what you prove, what is missing, what to do first) and, next to the offer, the answer: "2 of 4 already proven. Do this first" | You saw the offer (what goes in) but not the result (what comes out) | Test: 3 lines and the price before any scroll |
| 2 | The yellow button opens a guided check with no account: one question per screen, answers you tap | Value before the account. Before, the button asked for an email first | Test: from the button to a saved application |
| 3 | The offer is always on the left (on top on a phone): the camera goes to the words each question is about, and the mark turns green, orange or stays empty | You always know what we ask about and why | Test: the marked words are inside the picture |
| 4 | "Not sure" counts as partly proven. Never as proven | Our rule: no result, no proof | Test |
| 5 | The answers travel to the new account and become projects and a saved application | Nobody answers twice | Test, with an attack text in an answer |
| 6 | New second section, "Others polish your CV. This gives you proof to show.": five tools, what you get, price for the same three months | Why pay for this one? | Prices from the pages of Huntr and Teal; Jobscan and Big Interview from reviews, and the page says so |
| 7 | App: every screen starts with one dark card, "Do this next", with the only yellow button | A screen with five cards does not say where to start | Test on 3 screens |
| 8 | Interview sheet: one question at a time, "I said it, next" | A list of six questions is homework; one question is a step | Test |
| 9 | Empty screens: only one button (before, the same button appeared up to three times) | One job per page | Captures |

Ready-made parts, and what we did with them:

| Part | From | Where | What we changed |
|---|---|---|---|
| Questionnaire, input, key hint, table, item | shadcn/ui, in its version for plain HTML: Basecoat 1.5.0, MIT | Guided check, price table, "Do this next" | Our colours; "ui-" in front of each class so they do not mix with ours (`tools/build_ui.mjs`) |
| Numbers that roll | NumberFlow 0.6.2, MIT | Guided check | Nothing |
| 3D | Three.js, MIT | Home | Our own scene |

Why not 21st.dev directly: its components are React and Tailwind, and this site is plain HTML, CSS and JavaScript. Basecoat gives the same shadcn/ui parts without React.

Limits: the desk with the camera over the offer is ours, because no library has it. Our older buttons, forms and dialogs are still ours too. Nobody outside the team has tried the guided check yet: five people who have never seen it is the next test.

## 000000000. v4.2 (22 December 2026): Arnau's feedback after the presentation

| What he said | What was wrong | What we changed |
|---|---|---|
| Yellow should be 10 %, for the call to action | The next-step card, the marks on the offer, the marker, the notes and the progress bars were yellow, and the main button was not. On the phone, the Check screen was 31 % yellow | Yellow is only the main button, one per screen. The next step is a white card with an ink edge. Marks, notes and marker are blue. The same phone screen is now about 2 % yellow (counted in pixels on the 390 px capture) |
| I did not understand what the product is, and what the user gets first | The title was a slogan ("Know what you can prove") and the lead put everything in one sentence | The title is the benefit ("Know what to fix before you apply"). Then: what it is, for whom, and the three things you get. The button says what happens: "Check my first offer free" |
| Why would the user pay? | Prices were on another page, without a reason | The price is under the button, and a new section compares the free first offer with the season pass |
| (ours, checked with public design rules: Vercel Web Interface Guidelines, Impeccable, Emil Kowalski) | Small faults: one `transition: all`, two bars that animated their width, no tap rules on phones, labels over titles that said nothing new, spell-check on email fields | All fixed. We read the rules and applied the ones that fit; we did not install anything |
| (ours, from the same review) | Phones do not load the 3D, so they saw an offer with nothing marked | Phones now get the picture with the offer already checked |

## 00000000. v4.1 (20 December 2026): phone review, screen by screen

Adrián sent two screenshots: the writing on the sticky notes did not follow the paper, and the circle round "Google Analytics" crossed the dash and the next word. Then he asked to check every phone screen, one capture at a time. We took 102 captures at 390 px (with real motion, as a phone user sees it), read them one by one, fixed what did not fit, and took them all again.

| # | Change | Why | Checked by |
|---|---|---|---|
| 1 | The writing on both sticky notes is centred on the paper and turned like it (the paper in `obj-note.webp` is turned 16.5° and centred at 49.8 % / 47.5 %, measured from its pixels) | Before, the text was turned 4-5°, so "Next step" crossed the top edge and "interview!" came out on the left | Test: the text box is inside the note |
| 2 | The circle round "Google Analytics" has room on both sides | It crossed the dash and "is" | Capture |
| 3 | Over the dark hero, the header turns to dark glass once the page moves | The 3D picture slid under the white logo | Test |
| 4 | Pilot week cards (universities): fixed a CSS bug (`flex: 1 1 220px` in a column made each card 220 px tall) | Two lines of text floated in a tall empty box | Test: cards shorter than 120 px |
| 5 | Handwritten notes under the paper (pricing, comparison, 21 guides) sit fully on the board, on every screen size | They crossed the edge of the paper or of the board | Test on 3 pages |
| 6 | The result in the guides is circled with a loop with straight sides; on a phone the label sits above the result | The oval cut "Used by 4… week" when it wrapped to 2-3 lines | Test + capture of 4 guides |
| 7 | Crossed-out tools: the line is as wide as the word; on a phone each name sits above what it does | "Interview practice" wrapped and only half was crossed | Capture |
| 8 | Breadcrumb "/" on the same line as the links | They sat higher | Test |
| 9 | Headings wrap with close lines and no word alone (`line-height: 1.2`, `text-wrap: balance`; text `pretty`); "20-minute", "real-looking", "November 2026" and "21 %" never split | Wide gaps and words cut at the hyphen | Captures |
| 10 | Space between sections on a phone: 64 px instead of 96 px | Up to 240 px of empty screen between sections | Captures |
| 11 | The four-step path is one line of words on a phone | "→ Interview" fell alone onto a second line | Test |
| 12 | App: tapping the search box on a phone opens Jump to (results while you type) | There is no Ctrl K on a phone: typing showed nothing | Test |
| 13 | App: card titles stay on one line ("Your pipeline", "Your proof map"); "Hide" looks like a link and is 44 px wide; "Add a requirement…" is not cut | Squeezed titles, a system-looking button, a cut select | Tests |

Result: tests 144 of 144 (12 new phone checks); axe 0 problems at 1440 and 390 (touch); no sideways scroll and no small targets at 360, 390, 430 and 768 px; W3C 0 errors; no JavaScript errors in the 100 captures.

## 0000000. v4 (20 December 2026): fixes from a screen-by-screen review

How we decided: we captured every screen (24 on desktop, 25 on a phone) and asked three questions in order: does it work (severity 0–4, Designing Websites That Work slide 36), is it clear in five seconds and does it say what to do next (slides 23, 24, 52, 58; CRO P3 · 04), and does it look made by AI (the 15 patterns Adrian Krebs counted in 500 Show HN sites). What already worked and the team liked (3D hero, the highlighter story, the stacked cards, the paper and pen look) was not touched. References: Linear (product shown real and specific, a path with arrows instead of numbers, the same structure in every view) and Attio (one full scene with specific data).

| # | Element | Problem we found | Rule / source | How we check it |
|---|---|---|---|---|
| A1 | Applications, list view on a phone: each application is a card | The table was squeezed: titles in 5 lines, deadline cut | CSS·JS 22 (360 px) | Test on a phone: rows are cards, no sideways scroll |
| A2 | Universities form saves the request (Supabase table `demo_requests`, insert only, no reads from the web) | It sent nothing, and said "we only use these details to answer you" | Heuristic 1; honest forms (CRO P2) | Test: the request is in the database |
| A3 | Demo starts with Lucía's answers (from the app's example projects); the next step says why it is that one | It started at "0 of 6" and suggested English without saying why | Heuristic 2; tone (first impression) | Test: "3 proven", "quickest win" |
| A4 | The app shows the offer as a job post, built by the same code as the demo (`core.js offerPost`) | The demo promised a look the app did not have | Heuristic 4 | Test: job post with marks in the app |
| A5 | One name, "Check an offer"; one main button per screen | 3 names for one action ("New check", "Check a job", "Check an offer") | Labels (slide 52); heuristic 4 | Test: the old names are gone |
| A6 | One search box; "Ctrl K" inside it opens Jump to | Two search controls side by side | Heuristic 8 | Test: the button opens Jump to |
| A7 | A draft has one main button: Save | Two main buttons on an unsaved check | CRO P3 · 04 (one action) | Test |
| B1 | A new user's Today shows only the welcome | 6 empty cards | Empty states that say what to do (slides 23-24) | Test |
| B2 | Today: set-up shrinks to one line; this week comes first, the numbers last | The welcome took the first phone screen | One job per page | Test |
| B3 | Interview sheet grouped by project: one story answers several questions | 6 questions open, the same project repeated | Heuristic 8 | Test |
| B4 | Universities page built around the monthly report (demo data), a 6-week pilot and the real form | A template: 3 equal cards, price, form; the buyer never saw the report | Krebs (templated grid); F4 (the university pays) | Test: report on the page |
| B5 | FAQ links to pricing instead of repeating it | Two price lists that could disagree | Heuristic 4 | Test |
| B6 | One line explains "with a result" in the demo | The three answers were not explained | Heuristic 10 | Test |
| C1 | Hero: no badge above the title; audience in the subtitle; one line of proof (NACE) next to the promise | Krebs pattern 13; ticks were features, not proof | Hero anatomy (slide 58: proof next to the claim) | Test |
| C2 | Statistics band removed (its data is in the hero) | Krebs pattern 9 | — | Test |
| C3 · C4 | A path with arrows (Offer → Proof → Next step → Interview) that lights up as you scroll; cards named, not numbered | Numbered steps twice (Krebs pattern 12) | Linear's map instead of numbers | Test |
| C5 | "Your next step", not capitals | Krebs pattern 11 | — | Read |
| C6 | Grey second line kept only where it adds (2 on the home page); titles wrap evenly (`text-wrap: balance`) | The same formula in every section | — | Read |
| C7 · C8 | Hand notes at most one per screen; "no score" said once | Repetition reads as generated | Slide 28 (script: one accent line) | Read |

| D1 | Each skill says what it means (project dialog), and each requirement shows the words of the offer it comes from (app and demo). The dialog shows only the suggested skills; "Show all 21 skills" opens the rest | **First real user feedback** (a classmate, voice note, 20 Dec 2026): after entering, "Reporting", "Sales"… were not clear: "explain more what it refers to" | Heuristic 2 (match the real world) and 6 (recognition: the offer's own words next to the label); a real user, not our guess | Tests: meanings in the dialog, quotes in the result and the demo |

Result: the home page has 0 clear Krebs patterns (2 borderline: the hero glow and the frosted header). Tests 132 of 132; axe 0 problems at 1440 and 390 (touch); no small targets at 360-768 px; Lighthouse mobile home 99 · 100 · 100 · 100 (CLS 0), universities 100 · 100 · 100 · 100; W3C 0 errors.

The `demo_requests` table was created in Supabase on 20 December 2026 (SQL editor) and tested from the live site. Requests are read in Supabase → Table Editor → `demo_requests`.

## 000000. v3.4 (19 December 2026): built for the phone first

Arnau's mobile rules: *at 360 px, no sideways scroll and touch targets of 44 px or more* (CSS·JS slide 22); main action within thumb reach, less typing, no intrusive pop-ups, test on real devices (CRO P3, slide 13); targets of 44 × 44 (CRO P3, 9.2). Deliverable: three screenshots and CLS (`docs/responsive/`).

How we decided: we tested every page at 360, 390, 430 and 768 px with touch on, listed each problem, and only then changed the structure. Each line below is one problem we found.

| Element on the phone | Problem we found | Rule / source | How we check it |
|---|---|---|---|
| No sideways scroll on any page | The 3D story objects made the page 383 px wide at 360 px, so the phone could slide sideways | CSS·JS 22 | Test: layout width = 360 on every page |
| Every target 44 px or more (buttons, chips, tabs, links in cards, crumbs, selects, the skill pills, the logo) | 22 targets were 17 to 40 px | CRO P3 9.2 | Audit at 4 widths: 0 small targets; Lighthouse target size: pass |
| Text fields at 16 px | Fields at 13 to 14 px make the iPhone zoom in when you type | CRO P3 13 (less typing friction) | Test: every field ≥ 16 px |
| "Start free" bar at the bottom of the home page, after the hero; it steps aside in the demo and the last call | On a phone the main button was far from the thumb after the first screen | CRO P3 13 (thumb reach, no intrusive pop-ups: it never covers the content you read) | Test: shows after the hero, hides in the demo |
| Demo: tabs in one sliding row, the offer folded with "Show the whole offer", the 3 answers side by side at 44 px | The demo was 3 screens of text before the result | CRO P3 13; heuristic 8 (minimalist) | Test: folded ≤ 320 px, opens on tap |
| A pasted link gets a clear message (demo and app) | On a phone people paste the link, not the text; before, nothing happened | Heuristic 9 (help users recover from errors) | Test: link → "That is a link…" |
| App, Check a job: one big "Paste the offer" button and a tip for the LinkedIn and InfoJobs apps; no keyboard keys, no bookmark button | Ctrl+V keys and a bookmark button do nothing on a phone | Heuristic 2 (match the real world) | Test on touch |
| App, result: next step and requirements first, the long offer last and folded; "Save as application" waits low, above the tab bar | The offer pushed what to do 2 screens down | Heuristic 8; CRO P3 13 (thumb reach) | Test: requirements above the offer; button fixed low |
| App, board: one stage at a time with chips to jump, two on a tablet | Four columns side by side were cut and hard to swipe | Heuristic 6 (recognition: chips show the count per stage) | Test: chip moves the board |
| Pricing and comparison tables: each feature becomes a small card on the phone; the comparison shows CareerOS next to one tool you pick | Wide tables needed sideways scrolling | CSS·JS 22 | Test: no sideways scroll; picker swaps the column |
| Only "Nice to have" is tagged; "Required" on every line is gone | A tag on every line is noise; the exception is what matters | Heuristic 8 | Test: no "Required" |
| Words that assume a mouse change on touch ("use the menu on each card" instead of "drag") | Drag and drop does not work with a finger | Heuristic 2 | Read on a phone |

Results: tests 111 of 111; axe 0 problems at 1440 and 390 (touch); Lighthouse mobile home 98 · 100 · 100 · 100, CLS 0; W3C 0 errors. The menu is now the same on every page (the inner pages still had the older drop-down menu).

## 00000. v3.3 (19 December 2026): the demo without the old text box, and free components adapted

| Element | Why | Rule / source |
|---|---|---|
| Demo: the offer shown as a job post (logo, title, company, sections), with what CareerOS found marked; read at once, no button | A text box looked old and made people do work before they saw anything | CRO P3 unit 11: value before effort; heuristic 2 (match the real world: it looks like the offers they read) |
| Demo: Ctrl+V anywhere reads your own offer; "Paste yours" and "Edit the text" when you want them | Same habit as in the app | Heuristic 4 (consistency) |
| Beams from LinkedIn, InfoJobs and "any site" into CareerOS | Shows in one look where offers come from, now that the clip button exists | Adapted from Magic UI "Animated Beam" (MIT), rewritten in plain SVG and CSS |
| A border that lights under the pointer on the demo and the app's intake cards | A small sign that the card is alive, no glow on buttons | Adapted from Magic UI "Magic Card" (MIT) |
| A soft blur where the card screens fade out | The screens look cut by the card, like Linear does | Adapted from Magic UI "Progressive Blur" (MIT) |

Why adapt and not copy: those libraries are made for React and Tailwind; our site is plain HTML, CSS and JS (the course). We took the idea and wrote it again in a few lines, with credit.

## 0000. v3.2 (19 December 2026): faster to use, and the cards at the level of Linear, Resend and Attio

**Adrián's feedback:** the home page stays as it is; the right side of cards 1-4 looked made by AI; copying and pasting the offer felt old and slow; "connect LinkedIn and InfoJobs"; "it has to be functional and fast, not only pretty". We opened Linear, Resend and Attio in his browser.

**What we learned from them:** the real interface at its real size (13-14 px text, 16 px icons, 1 px borders), cut by the edge of the card and fading out; one thing that happens in each screen; a 3D object only where it means something.

**What LinkedIn and InfoJobs allow (checked 19 Dec 2026):** LinkedIn has no self-serve API to search jobs or read a profile: those APIs are for approved partners only, and it is not taking new partners for job posting. It does let every member download their own data (Positions.csv, Projects.csv, Skills.csv). InfoJobs offers a public API, but it needs an app registered with an InfoJobs account and a secret key that cannot live in a public web page.

| Element | Why | Rule / source |
|---|---|---|
| Cards 1-4: real app windows, cut by the card, one live event each (a card moves to Applied; your project fills the STAR answer; a step is done and the next moves up; requests to the database, 401 without login) | Show the product working, not a picture of it | References: Linear, Resend, Attio; our style guide: product-first, one signature |
| Check a job: paste anywhere (Ctrl/⌘+V), read at once; "Paste the offer" button; the text box only if you want it | Less work: no box to click, no button to press | Heuristic 7 (efficiency); CRO P3 unit 11 (cut time to value) |
| "Clip to CareerOS" bookmark for LinkedIn and InfoJobs | One click from the offer page to the check. It reads only the page you are on, when you click, and sends nothing to a server (the offer travels after "#") | Huntr and Teal do the same with a Chrome extension; LinkedIn has no job API for us |
| Skills found in your own words when you add a project | No grid of 21 boxes to tick; you only correct | Heuristic 6 (recognition, not recall) |
| Import from LinkedIn: upload the data file LinkedIn gives you; we read Projects.csv and Positions.csv in the browser | The legal way to bring your experience in. No result is invented and no skill is guessed: you add the result | LinkedIn API terms; our brand: never invent proof |

## 000. v3.1 (19 December 2026): what competitors have that we did not, in our own language

**Research:** we opened the home pages of Teal, Huntr, Jobscan and Big Interview (19 Dec 2026). All four have a menu with *Product / Resources / Pricing*, a pricing page, free guides that bring visitors from Google, and a page for organisations. Teal and Huntr give a match score; Jobscan gives a "match rate"; Big Interview has an answer builder and a simulator. None of them starts from *your proof* for one offer. We crossed this with Arnau's slides: landing anatomy and pricing pages (CRO P3, units 9 and 9.4), activation (unit 11), honest proof (CRO P2), on-page SEO and GEO (CRO P4), competitive analysis (direct, indirect, substitute).

**What went wrong on the way:** the first draft of the new pages used the usual SaaS template (3 equal price cards, a Yes/No table with a yellow column, 4 equal cards, a callout box, a grid of 21 identical cards). Adrián said it looked made by AI again, and he was right: it did not speak the language of v3. We rebuilt them with the same objects as the home page: a sheet on the desk, the highlighter, blue pen strokes, the marker and its cap.

| Element | Why | Rule / source |
|---|---|---|
| Menu: Product · Pricing · Resources · For universities (dropdowns with keyboard, Esc, one open at a time) | The structure students already know from Teal and Jobscan; more pages without a crowded bar | Competitors; WAI-ARIA disclosure pattern |
| `pricing.html`: a price list on paper, the season pass marked with the highlighter and ringed in pen | Anchor (€9,900 makes €19 small), the recommended plan marked, VAT and "nothing renews" next to the price | Arnau, CRO P3 · 9.4 pricing pages |
| "Our pick for one season", not "most students pick this" | We have no data on what students pick, so we do not claim it | Arnau, CRO P2: honest proof |
| Ledger tables with pen ticks, all FAQ answers open | Paper, not a SaaS widget; answers you can read without clicking (and that Google and AI tools can read) | Our style; CRO P4 GEO: answer directly |
| `compare.html`: the other tools crossed out in pen, then the table | Shows the positioning in one look: good tools, other jobs. Each fact checked on each tool's own home page, with the date | Competitive Analysis Workshop; honesty |
| 21 skills guides (`skills/…`) built from `core.js` + an index like the back of a book | Students search "how to prove Excel"; each guide answers first, then shows the proof sheet, a first task in pen, the interview question in STAR | CRO P4 on-page SEO + GEO; FAQ and breadcrumb structured data |
| Home: a wall of the words offers use, four get marked as you scroll | Internal links to the guides with our signature, not a row of pills | Our style guide: one signature |
| Trust line in the footer, plain text | Real facts (EU data, no trackers, axe WCAG 2.2 AA, download/delete), no badges we did not earn | CRO P2 |
| App: Jump to (Ctrl K / ⌘K) | Reach any page, application, project or guide with the keyboard | Heuristic 7 (flexibility); Linear, GitHub |
| App: history of each application (every change of stage, with its date) | You see when you applied and when they answered | Heuristic 1 (status) |
| App: "Your pipeline" on Today, and a rate only with 3+ sent applications | Measure, do not invent: with fewer, a percentage means nothing | Arnau unit 11: measure day 1/7/30 |
| App: each gap links to its guide | From "you can't prove Reporting" to "how to prove it" in one click | Activation: cut time to value |

## 00. v3 (19 December 2026): log in like a real product, an app that looks used, a website that moves with a reason

**Research:** we opened Huntr's real site. "Log in" goes to `/login`, a page with only the logo and the form; opening the app without a session (`/track/boards`) sends you to `/login`. Supabase's own guides protect routes the same way: no session, go to the login page. 2026 SaaS landing reports (SaaSFrame, Muzli) say: show the real product, motion that demonstrates, 3D objects as a hero, one or two strong moments, product UI stays calm. Scroll-driven animations became Baseline in October 2026 (Firefox 159, web.dev), so CSS can tie motion to scrolling. Reference shared by Adrián: strathens.com (stacked cards, app screens that play when they appear, text that fills in).

| Element | Why | Rule / source |
|---|---|---|
| `login.html` and `signup.html`, split screen, no site menu | One job per page; the brand side reminds you why you came | Huntr, Teal; CRO: fewer exits on a conversion page |
| The app is closed (`guard.js` + `cloud.verify()` + RLS) | Your applications are personal data: they need an owner. Three layers: browser, server, database | Supabase protected routes; least privilege |
| `?next=` brings you back to the page you asked for, only inside our app | No extra clicks; no open redirect | OWASP: unvalidated redirects |
| The demo on the home page, without an account | "Show the value before you ask" (CRO P3, unit 11) now happens on the website, not inside the app | Arnau, CRO P3 |
| The demo offer comes with you after signing up | You do not lose your work for creating an account | Heuristic 3 (control), CRO |
| Light sidebar, profile at the bottom with "Log out", search with `/` | Patterns every app user already knows | NN/g vertical navigation; our style guide |
| Board by stage, drag or menu | Drag is fast; the menu works with keyboard and screen readers | Heuristic 7 (flexibility); WCAG |
| Skeletons while loading, "Saving… Saved" | The system says what it is doing | Heuristic 1 |
| Example data in one click | An empty app teaches nothing | NN/g empty states |
| 3D hero (Three.js) | One wow moment that **is** our idea: a highlighter marking what you can prove | Our style guide: one signature per site |
| Story in layers (sticky stage) | Shows the 3 steps with real objects while you read them | Motion that explains (SaaSFrame 2026) |
| Wall of applications + Handshake data | The problem made visible: many more applications for each internship | Every element from a finding |
| Cards that stack, with little screens that play | Each feature shows itself working, not described | Reference: strathens.com |
| Our own SVG logo (a check made of two highlighter strokes) | Vector: sharp at any size and it can draw itself | Brand: "we highlight what you can prove" |
| 3D only on big screens with WebGL; picture on phones | Battery and data matter more on a phone; LCP stays the picture | Progressive enhancement |
| Darker grey before words fill in (4.8:1) | The effect cannot break contrast | WCAG 1.4.3 |

## 0. Research behind v2 (19 December 2026)

- **Arnau:** a website convinces, a web app is used again and again (Designing Websites P1, slide 6); sidebar for web apps with many views (slide 53); two type families at most (slide 28); activation and retention day 1/7/30, soft ask for permissions (CRO P3, unit 11).
- **Market:** internship postings fell more than 15 % from 2023 to 2025 while applications per internship doubled (Handshake, Internships Index 2025). Nearly two thirds of employers hire on skills, and 90 % of them use it in the interview (NACE, Job Outlook 2025).
- **Competitors:** Teal and Huntr are application trackers with stages, notes and dates; Teal gives a keyword match score. We keep the standard parts and refuse the score: we compare proof, not keywords.
- **Behaviour:** if-then plans raise goal attainment (Gollwitzer and Sheeran, 2006, d = 0.65); progress towards a goal raises effort (Kivetz, Urminsky and Zheng, 2006).
- **Interface:** empty states give the direct path to the key task; length and position are read at a glance on dashboards; left vertical navigation is familiar in web apps (Nielsen Norman Group).

## 1. Structure

| Decision | Why | Class rule |
|---|---|---|
| A website that convinces (Home, How it works, For universities) in front of an app that is used (Today, Check a job, Applications, Interview sheet, My proof) | Each part has its own job, its own frame and its own type sizes | "Websites and web apps" (Designing Websites, slide 6) |
| App frame: left sidebar on desktop, four tabs at the bottom on phones | Many views on desktop; the thumb on phones | Navigation patterns (Designing Websites, slide 53); NN/g, vertical navigation |
| Website: 3 pages + 404. App: 5 pages + account. We added **For universities** (v1) and **Today**, **Applications** and the **Interview sheet** (v2) | The buyer (F4) needs its own page; students apply to many offers and need a reason to come back | One job per page (CRO part 3); retention day 1/7/30 (CRO part 3, unit 11) |
| Same header, menu and footer on every page | Users always know where they are | Heuristic 4: consistency and standards |
| Top menu with 5 items | Five main sections fit a top bar | Navigation patterns (Designing Websites, slide 53) |

## 2. Home (`index.html`) · job: a student starts a check · metric: clicks on "Check my first offer"

| Element | Gives the user | Finding | Class rule |
|---|---|---|---|
| Headline "Know what you can prove." | The USP in 5 words | F3 | USP in ten words or fewer; five-second test |
| Subtitle "Paste one real job offer. Link your own projects. Get one clear next step." | Who it is for and how it works | F1, F2 | Hero: audience + mechanism |
| One primary button "Check my first offer" + one secondary | One clear action | F5 | One primary button per view; the button says what happens |
| Line under the buttons: "Free with your university · No score · Under 10 minutes" | Answers the last doubt | F4, F6, MVP success in under 10 min | Microcopy answers the last doubt |
| The example check (real product UI, not an illustration) | Shows the product before reading | Brand pyramid: proof is the base | Hero visual shows the product |
| 96.1 % vs 53.5 % with source and date | Credibility | F3 | Proof next to the promise; original sources |
| Three steps | Less anxiety: I know what will happen | F5 | LIFT: clarity, anxiety |
| "Why not just ChatGPT or LinkedIn?" table | Answers objection number 1, fairly | F2 | Handle objections in the order they appear |
| "What CareerOS will never do" | Honesty and difference | F6 | No dark patterns (CRO part 2) |
| Band for careers offices | Sends the buyer to its page | F4 | One page, one job |

## 3. Check a job (`check.html`) · job: the student gets a next step · metric: **activation = next step shown in under 10 minutes**

| Element | Gives the user | Finding | Class rule |
|---|---|---|---|
| Stepper 1-2-3 | Knows where they are | F5 | Heuristic 1: visibility of system status |
| Large box "Job offer text", label and help **above** the field | Starts without doubts | F1 | Labels above fields (CRO part 3) |
| "Try a sample offer" | Can try without an offer | F5 | Useful empty state |
| Step 1 folds into one line after use, with "Change the offer" | Less scrolling, can go back | F5 | Heuristic 3: user control and freedom |
| List of requirements that can be removed or added | The keyword reader can be wrong; the user fixes it | Honest limit | Heuristic 3 |
| "Nice to have" tag; an optional skill is never the next step | The next step is always about a required skill | Our heuristic evaluation (severity 3) found the problem in v1 | Heuristic 2: match with the real world |
| Status = icon + word + colour (Proven / Partly proven / Missing) | Sees what they can prove at a glance | F6: words, never a score | Never colour alone (WCAG 1.4.1) |
| "Your proof" select for each requirement | Turns what you did into proof | F2 | Recognition rather than recall (heuristic 6) |
| Summary in words: "3 of 6 proven · 2 partly · 1 missing" | Progress without a percentage | F6 | Clear microcopy |
| **One** next step, highlighted with `<mark>` | One thing to do this week | F2; Hick's law | The 10 % accent only for the action that matters |
| Next-step rule: first add a missing result (minutes), then build new proof (evenings) | The smallest useful action | Fogg: raise ability | Behaviour model B = MAP (CRO part 2) |
| "Do it now" opens the project with the cursor in **Result** | No extra clicks | Fogg: prompt at the right moment | Heuristic 7: efficiency |
| "Save this check" | Can reuse it for the next offer | "OS" = your proof is reused | — |
| Error "The text is too short…" next to the field | Knows how to fix it | — | Heuristic 9: help users recover from errors |
| `<noscript>` message | Never a blank page | v0 was empty without JS | Progressive enhancement |

## 4. My proof, Applications, Today, Interview sheet

| Element | Why | Class rule |
|---|---|---|
| Project card: name, what you did, result, skills, link | The result decides *proven* vs *partly* | Ask only for fields you use (CRO part 3) |
| Project form: 2 required fields (name, skills), 3 optional | Every field is a cost | Form rules (CRO part 3) |
| "No result yet. Add a number or an outcome…" | Tells what to do, not only what is wrong | Microcopy (Designing Websites, slide 23) |
| "Load example projects" in the empty state | A first-time visitor sees value fast | Activation: value before effort |
| Confirm before delete; Cancel has the focus | No accidents | Heuristic 5: error prevention |
| "Delete all my data" | Control over personal data | GDPR: user control |
| Applications updates the next step when your proof changes | Always true, never old | Heuristic 1 |
| Applications: status, deadline, link and notes, saved at once with a status line | Students apply to many offers (Handshake 2025) | Efficiency and feedback (slide 6) |
| Deadline and planned step to the user's own calendar (.ics), no push notifications | A reminder without asking for a permission too early | Push permission: soft ask, timed to value (CRO P3, slide 22) |
| "When will you do it?" with a day | An if-then plan raises goal attainment (d = 0.65, 94 tests) | Gollwitzer and Sheeran (2006) |
| Interview sheet: question, example in STAR order, "say it like this", honest answer if missing, "I practised it", print | 90 % of employers that hire on skills use it in the interview (NACE 2025); careers services teach STAR | Pyramid: proof, not claims |
| Today: "Get started" with real progress only | People try harder near the goal; no fake ticks (brand: always honest) | Goal-gradient (Kivetz et al., 2006); activation (CRO P3, unit 11) |
| Today: bars for "what you cannot prove yet" | Length is read at a glance | NN/g, dashboards and preattentive processing |
| The offer's skills come first in the project form, and a new project is linked to every requirement it proves | Less to read, less to do | Hick's law; heuristic 7 (efficiency) |
| "Download my data" (JSON) | Your data is yours | GDPR article 20 (portability) |

## 5. How it works, For universities, 404

| Element | Why | Class rule |
|---|---|---|
| Status rules written as a definition list | The user can check the rule | Heuristic 10: help and documentation |
| "Limits of this version" | Honesty: keyword reader, no AI, prices are a proposal | Targets and claims as hypotheses (CRO part 4) |
| Prices visible, with VAT for students (consumer) and + VAT for universities (business) | Total price early | Price transparency (CRO parts 2 and 3) |
| Season pass "does not renew by itself" | No subscription trap | Dark patterns: roach motel (CRO part 2) |
| FAQ: questions as headings, direct answer first, plus FAQ structured data | Easy for people, Google and AI answers | SEO and GEO (CRO part 4) |
| University example table in counts ("46 of 120"), labelled as fictional | Same "no score" voice; honest data | — |
| Demo form with 3 fields; error shown when you leave a field | Each field is used to answer | Form rules; validate as you go |
| 404 page with links | A dead end becomes a detour | Heuristic 9 (Designing Websites, slide 45) |

## 6. Colour and type

| Token | Use | Why | Contrast (WCAG) |
|---|---|---|---|
| White `#FFFFFF` | 60 %, the page and the "sheets" (the offer, forms, the next step) | The product is a printed offer on a desk: white paper, ink, a highlighter and a pen | Ink on white 16.0:1 |
| Soft paper `#F4F6FA` | Bands and empty states only | A quiet change of surface without a box | Ink on it 14.8:1 |
| Ink `#14213D` | 30 %, text, titles, buttons | Serious and calm, darker than LinkedIn blue `#0A66C2` so we do not look like them | Ink on white 16.0:1 |
| Action yellow `#FFD93D` | 10 % at most, **only** the main button of each screen (and the logo) | Arnau's slide 32: the accent is for the one action that matters. If everything is accent, nothing is | Ink on yellow 11.6:1 · yellow as text 1.3:1, so never used for text |
| Green `#157F4E` / orange `#9A3F00` / red `#B42D19` | Status icons | Semantic role, always with an icon and a word | 5.0 / 5.9 / 6.3:1 on white |
| Field border `#7A8597` | Inputs | Form fields need 3:1 | 3.7:1 on white |
| Marker blue `#C3D1FF` | What CareerOS found in the offer | The same family as the pen: marked, but quieter than the button | Ink on it 10.6:1 |
| Pen blue `#2440A0` | Small handwritten notes only: step numbers, "This week", the notes on the home offer | The student's own pen: a human trace, not decoration | 8.9:1 on white |
| Inter (400, 600, 700) | All text | Made for screens, tall x-height, open licence | — |
| Green / amber / red tints (`--proven-bg`…) | Status pills, the proof bar of each application, the left edge of each answer | The meaning of the status, read at a glance; always with an icon and a word | 6.0–6.3:1 |
| Stage colours | Preparing (grey), Applied (pen blue), Interview (violet), Offer (green), Closed (dashed) | Where each application is, at a glance | 6.0–14.1:1 |
| Reenie Beanie | Pen notes, a few words at a time | A real ballpoint handwriting. Never for information you need: each note repeats or adds to plain text | — |
| Scale 1.25 from 16 px: 16 · 20 · 25 · 31 · 39 · 49 · 61 · 76 · 95 | Every size | One ratio, reused everywhere (Designing Websites, slide 30) | Body 16 px, line height 1.5, 65 characters per line |

## 7. Code

| Decision | Why |
|---|---|
| One CSS file and one JS file, linked from every page | Cached once, one place to change (CSS and JS class) |
| Classes, not IDs, for styling | IDs are too strong to override (specificity) |
| `box-sizing: border-box` | Sizes include padding and border, so layouts are predictable |
| Flexbox for rows, Grid for grids | One dimension vs two dimensions |
| Mobile first, `@media (min-width: …)` | Start from the hardest screen |
| `:focus-visible`, `prefers-reduced-motion` | Keyboard users and user settings |
| Script with `defer`, not a module | Does not block the first paint; modules do not run from a local folder (`file://`) |
| One tiny inline script adds the `js` class before the first paint | The mobile menu does not jump (CLS 0) |
| `textContent`, never `innerHTML`, with user text | Stops injected scripts (XSS) |
| Text area without `name` | Without JavaScript, nothing is sent or put in the URL |
| `<template>` elements for repeated rows | The HTML structure stays in the HTML file |
| Native `<dialog>` | Focus, Escape and the backdrop work by default |
| Local storage wrapped in `try/catch` | The site works even if storage is blocked |
| Events with `dataLayer.push` (no personal data) | Ready for a tag manager; no analytics loaded, so no cookies |
| Inter stored with the site, `font-display: swap`, preload | No third-party request, text shows at once |
| No framework (since v4.3: a few ready-made parts, see the top) | Every line can be explained; JavaScript is the heaviest code on most pages |
| One wow moment, with CSS only | On the home page the highlighter and the pen mark the job offer; off with reduced motion |
| Rules, not boxes | Sections are separated by a 2 px ink rule and lists by hairlines, like a document. Only the things you work on are "sheets" with a soft shadow. Plans are rows, not three price cards; questions open with `<details>` |

## 8. What we removed from v0, and why

| Removed | Why |
|---|---|
| "Roles for me" map | Goes against F1: start from ONE offer |
| "What if" simulator | No finding asked for it; phase 2 |
| "Ask CareerOS" chat | Makes us look like ChatGPT, the tool we differ from |
| CV scan at the start | A CV is what you say; we check what you prove (F3) |
| Careers office dashboard with percentages | Not our user, and percentages go against F6; replaced by a sales page |
| Sign-in as the first screen | Show value before asking for data |
| Dark mode | Double contrast work with no finding behind it |
