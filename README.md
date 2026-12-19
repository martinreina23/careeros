# CareerOS

**Know what you can prove. Get ready for your first job.**

CareerOS is a student project for the Web Programming course at ESIC University (2026), by José Antonio García, Adrián Lozano and Lucas Gutiérrez.

## What it is

CareerOS is for final-year Business and Marketing students who have a job offer in front of them. They don't know which requirements they can really prove.

1. You paste **one real job offer**. CareerOS lists what it asks for.
2. You link **your own projects** to each requirement: class projects, jobs or courses.
3. You get **one next step**. Each requirement shows as *proven*, *partly proven* or *missing*, and there is never a score.

After the first check, CareerOS keeps working until the interview (v2):

- **Today**: your week. One step for each application, your deadlines, and the skill you miss most often across all your offers.
- **Applications**: every offer you checked, with its status (preparing, applied, interview, offer, closed), deadline, link and notes. Deadlines and planned steps go to your own calendar (.ics).
- **Interview sheet**: for each requirement, the question you may hear, your real example in STAR order and how to say it; an honest answer when you have no proof yet. Made to be printed.
- **My proof**: your projects and a map of what you can prove, what is half done and what your applications ask for.

The university pays (B2B2C): students use it free, and the careers office gets a report on which skills are missing most often, without names.

The research behind v2 (Arnau's slides, NACE 2025, Handshake 2025, STAR guides, Gollwitzer and Sheeran 2006, NN/g) is summarised in `decisions.md`, section 0.

## How to open it

- **Simplest:** open `index.html` in a browser. Everything works from the folder, with no installation. Accounts need the site to be online and `js/config.js` filled in (see *Accounts* below).
- **Like in class:** open the folder in VS Code and choose *Open with Live Server*.
- **To try it fast:** go to *Check a job*, click **Try a sample offer**, then **Find the requirements**, then **Load example projects**.

## What is inside

```
index.html          Home: the promise, the problem, how it works
today.html          Today: your week (the home of the app)
check.html          Check a job: offer → requirements → one next step (the core)
checks.html         Applications: status, deadline, link, notes, next step
interview.html      Interview sheet: one real example per requirement (STAR), printable
proof.html          My proof: your projects, the proof map, download or delete your data
account.html        Your account: create one, log in, new password, log out, delete it
how-it-works.html   Rules, limits, prices, questions, privacy
universities.html   For careers offices: what they get, price, demo form
404.html            Helpful "page not found"
css/styles.css      Main stylesheet: tokens → base → layout → components → pages
css/home.css        Home page only: the marked job offer
js/config.js        Supabase project URL and public key (empty = no accounts)
js/cloud.js         Accounts and saved data: Supabase Auth and Data API with fetch()
js/app.js           The behaviour of the pages (defer)
fonts/              Inter and Reenie Beanie, stored with the site (SIL Open Font License)
img/                Icon and screenshots of the real product for the home page
supabase/schema.sql Tables, security rules (RLS) and "delete my account"
img/favicon.svg     Our icon
robots.txt, sitemap.xml   For search engines (change the domain after publishing)
decisions.md        Why every element is there
tests/              End-to-end tests: accounts and the app v2, against a local stand-in for Supabase (Node + Playwright)
ai-log.md           How we used AI, what was wrong and what we changed
```

## Main decisions (details in `decisions.md`)

- **HTML first, then CSS, then JavaScript.** The content pages work without JavaScript. JavaScript only reads the offer, links proof, chooses the next step and saves data.
- **A website in front of an app** (Arnau, Designing Websites P1, slide 6). The website (Home, How it works, For universities) convinces, with a top menu and big titles. The app (Today, Check a job, Applications, Interview sheet, My proof) is used again and again: a left sidebar on desktop and four tabs at the bottom on phones (slide 53), app-sized titles (25–31 px), dense rows.
- **Semantic HTML.** `header`, `nav`, `main`, `section` and `footer`, with one `h1` per page. The same frame appears on every page of each part.
- **Design tokens.** Every colour, size and space is defined once in `:root`. Colours follow 60 % white paper, 30 % ink `#14213D` and 10 % highlighter `#FFD93D` (only for what matters most, like the next step), plus a pen blue `#2440A0` for small handwritten notes. Green, amber and red always mean proven, partly proven and missing (with an icon and a word), and each stage of an application has its own colour. Type uses a 1.25 scale from 16 px and two families only (Inter and a ballpoint handwriting for short notes), as slide 28 asks.
- **Mobile first and accessible.** There is no text under 16 px, touch targets are at least 44 px, text contrast is at least 4.5:1, focus is always visible, a status is never shown by colour alone, and everything can be done with the keyboard.
- **Privacy.** No tracking tools. Without an account, data stays in the browser (local storage). With an account, it is stored in the EU (Supabase) and only its owner can read it. Everything can be deleted at any time, including the account.
- **No AI in the demo.** The offer is read with a list of keywords (about 20 skills). A real version would use AI on a server, because an API key must never be inside a public web page.

## Quality checks (19 December 2026)

| Check | Result |
|---|---|
| W3C Nu HTML Checker (10 pages + CSS) | 0 errors |
| axe-core accessibility (WCAG 2.2 AA + best practices) | 0 violations on all 10 pages and every step of the tools, at 360 and 1440 px |
| Lighthouse, mobile (8 pages) | Accessibility, Best practices and SEO 100 on all; Performance 98–100; CLS 0 except the interview sheet (0.04) |
| End-to-end tests (`tests/`) | 78 of 78 pass: accounts (30), confirm-email mode (10), app v2 (38) |
| 360 px / 768 px / 1280 px | No horizontal scroll on any page |
| Keyboard only | Skip link, menu and full check flow work |
| JavaScript off | All content pages can be read; tools show a short message |

Lighthouse was run on a local server, so numbers on real hosting can be a little lower. The code is not minified on purpose, so it can be read and explained.

## How to publish it

- **Netlify Drop:** drag this folder to app.netlify.com/drop to get a public link. `404.html` is used automatically.
- **GitHub Pages:** upload the folder to a repository and turn on Pages in *Settings*.
- Live site: https://martinreina23.github.io/careeros/ (GitHub Pages). `robots.txt` and `sitemap.xml` use this address.

## Limits

- The keyword list can miss a requirement or find a wrong one. That is why the user can remove and add requirements.
- Companies, offers, students and numbers are fictional unless a source is given. The employer data on the home page comes from NACE, *Job Outlook 2025*, published 13 January 2025.
- Prices are a proposal for a student project.
- With Supabase's built-in email service, confirmation and password emails only reach the project's team members (about 2 per hour). For real users, the project needs its own email service (custom SMTP).

## Credits

- Font: Inter by Rasmus Andersson, SIL Open Font License (`fonts/LICENSE-Inter.txt`).
- Icons and logo: drawn by us in SVG.

## Accounts (Supabase)

Students can use every tool without an account. When they want to keep a check, CareerOS offers a free account (value first, then the ask). After they log in, what they made in the browser moves to their account.

- `js/cloud.js` calls two Supabase APIs with `fetch()`, with no library: Auth (`/auth/v1`) and the Data API (`/rest/v1`).
- `js/config.js` holds the project URL and the public key. Both are public by design. Security comes from Row Level Security: every row has a `user_id`, and a user can only read and change their own rows.
- `supabase/schema.sql` creates the two tables (`projects`, `checks`), the security rules and a function to delete your own account.
- If `config.js` is empty, CareerOS works without accounts and keeps everything in the browser.

**Set it up:** create a Supabase project in an EU region, run `supabase/schema.sql` in the SQL Editor, turn off "Confirm email" for this MVP (the built-in email service only sends to the project's team members and about 2 emails per hour), copy the URL and the public key into `js/config.js`, and set the Site URL to the address where the site is published.

**Tested:** `tests/auth-e2e.js` and `tests/confirm-e2e.js` (with `tests/mock-supabase.js`) run the whole flow against a local stand-in for Supabase (sign up, save, token refresh, log out, wrong password, a second user who cannot see the first user's data, password reset link, delete account, confirm-email mode, accounts off).
