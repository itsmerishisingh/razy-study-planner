# RAZY Study Planner

Turn an exam date, your subjects and your daily hours into a clear study plan. Sessions are shared by subject priority, the last days stay free for revision, and every day gets a simple timetable. Runs entirely in the browser.

## Features

- Add up to 12 subjects with High / Medium / Low priority — higher priority gets proportionally more sessions
- Exact session allocation that always adds up to the total (largest-remainder rounding)
- Revision days reserved automatically: 2 days for plans of 14+ days, 1 day for 7+ days
- Daily timetable from your start time, session length and break length, rotating subjects by priority
- Summary cards: days left, study days, revision days, sessions per day, total sessions and hours
- Copy the plan as text or download it as a `.txt` file
- Plan auto-saves in the browser (localStorage), responsive layout, no sign-up

## Tech

- Plain HTML, CSS and JavaScript — no build step, no dependencies
- Pure logic in `src/logic.js` (dates, allocation, timetable), covered by Node tests
- UI wiring in `src/app.js`

## Run locally

```bash
npm start        # serves the folder
# or open index.html in a browser
```

## Test

```bash
npm test         # node --test tests/*.test.js
```

## Project structure

```
index.html      Page markup
styles.css      Styling
src/logic.js    Pure planning logic (browser + Node)
src/app.js      UI wiring
tests/          Node test suite for the logic
```

## Author

Rishi Singh — Full Stack Developer | Product & Brand Designer, building **RAZY** (websites, apps & UI/UX).
Portfolio: https://www.razy.dpdns.org

## Licence

MIT — see [LICENSE](LICENSE).
