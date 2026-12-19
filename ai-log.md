# AI log

> **Status: draft prepared on 19 December 2026 from our chat history. Each of us must read it, correct it and add our own words before we deliver. Delete this line when it is done.**

Rule from class: *AI is the copilot, we are the pilots.* We think first, ask AI, check what it says, and decide together.
This log keeps the important prompts, what the AI gave us, what was wrong and what we changed.

Tools: Claude (Anthropic) for research, drafts, slides and code. ChatGPT only as a competitor we tested.

| # | When | What we asked | What the AI gave | What was wrong / what we changed | Why (our explanation) |
|---|---|---|---|---|---|
| 1 | Nov 2026 | Find 12 competitors in the 4 types from class (direct, indirect, substitute, best-in-class) | A long list with links | Some cells could not be checked on the real products, so we marked them "not verified". We kept 7 competitors and chose Grammarly ourselves as best-in-class | A competitor we cannot open is not evidence |
| 2 | Nov 2026 | Help to define the idea | The first idea was a broad "career simulator" (CV → career map → simulate learning SQL) | After feedback in class ("be more specific", "who pays?") we narrowed it to one offer + your own proof + one next step | A niche you can test beats a big idea |
| 3 | Nov 2026 | Challenge our insights ("do not flatter us") | Five candidate insights | We kept 3 and checked the numbers on the NACE website (96.1 % vs 53.5 %, *Job Outlook 2025*) | Every insight needs a real source |
| 4 | Nov 2026 | Take colours from a design site we liked | Palettes that the AI said came from the site | The AI could not open the site and took colours from a copy of its code. We rejected them | Lesson: check the source. We chose paper, ink and highlighter from our own idea: "we highlight what you can prove" |
| 5 | Nov 2026 | A font like Apple's | It explained that Apple's font may only be used in apps for Apple devices | We chose Inter: free licence, made for screens | Legal and readable |
| 6 | 10 Nov 2026 | Build a first web app | A page that showed how the engine works inside, not a product | We said it made no sense for a student. It was rebuilt from the student's point of view | Design for the user, not for the code |
| 7 | Dec 2026 | Improve the web app (v0) | Many features: role map, "what if" simulator, chat, CV scan, careers office dashboard | We found it too loaded: in our own review, a new user would not know what to do first (we did not test it with users). It was cut to 5 sections, but it was still made in a hurry, all built with JavaScript in one file | More features did not mean more value |
| 8 | 19 Dec 2026 | Study our lecturer's class material and plan the web **before** building: checklist, every element with its reason | A plan with the findings, class rules and a metric for each page | We decided: rebuild from zero, 6 pages, a real folder (HTML, CSS, JS), English, no dark mode | Plan first, then build |
| 9 | 19 Dec 2026 | Build v1 following the plan | HTML pages, one CSS, one JS | We kept keyword reading instead of AI (no API key in a public page). In the review we changed: prices with VAT, step 1 folds after use, more compact requirement rows, help text always above the field | Each change has a reason in `decisions.md` |
| 10 | 19 Dec 2026 | Heuristic evaluation of v1 (Nielsen) | A list of problems with severity | We found that "nice to have" skills could become the next step (severity 3). We fixed it in v1.1: they are tagged and never chosen first | Severity 3 means fix soon |
| 11 | 19 Dec 2026 | Check the quality | W3C validator, axe, Lighthouse, keyboard and no-JavaScript tests | 0 errors. We must run Lighthouse again on the real hosting | Numbers can change outside a local server |
| 12 | 19 Dec 2026 | Make the home page look less generic | Three style directions drawn as simple boxes | We said all three still looked made by AI. We kept our brand colours and made the picture a real-looking job offer, marked with a highlighter and pen notes | A picture from the subject says more than nicer boxes |
| 13 | 19 Dec 2026 | Add a real login, so everything belongs to the user | Login with Supabase, asked only when the user wants to save | We chose "value first, account to save" (CRO unit 11). The automatic tests found a bug in the AI code (two requests renewed the session at the same time and logged the user out); it was fixed. We turned off "Confirm email" because the free email service only reaches our own team | Test against a stand-in first, then on the real project |
| 14 | 19 Dec 2026 | Make the rest of the site match the home page | The app pages were still the usual template: grey page, white boxes, round numbered steps, three price cards | We changed them to the same idea as the home page: white sheets on a desk, ink rules between sections, step numbers written with a pen, plans as rows, questions you open. All IDs stayed the same, so the code and the tests did not change. Then we checked again: W3C, axe, Lighthouse and the account tests | The same idea on every page makes the brand, not one nice page |
| 15 | 19 Dec 2026 | Test the reading with a real offer in English | — (our own test) | We found two mistakes: in "Fluent English, Spanish is a plus" both languages became optional, and Power BI, A/B tests and "analytical skills" were not found. Now only the part of the sentence that says "a plus" is optional, a "Nice to have" heading counts for the list under it, and we added those keywords | A tool that reads offers must be tested with real offers, not only with our sample |

## What we will answer if we are asked "what did the AI do and what did you do?"

- **The AI did:** first drafts of research, slides and code, and the automatic checks.
- **We did:** choose the niche, the competitors to keep, the insights, the persona, the brand (colours, voice, the rule "never a score"), what to cut from v0, and the final review of every page.
- **What we checked by hand:** every number with a source, every competitor link, and the code. Each of us can explain the part we present.
