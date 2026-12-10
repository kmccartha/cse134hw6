## Build and preview

- **Node version tested:** [FILL IN: run `node -v`, for example v20.x.x]
- **Install dependencies:** `cd ssg-exercise && npm install`
- **Build:** `npm run build`
- **Preview locally:** `npm start`, then open the address Eleventy prints (usually http://localhost:8080/)
- **Generated output folder:** `ssg-exercise/_site/`

## Rebuild checks (Parts 1 and 2)

**Part 1: shared layout.** The layout is `ssg-exercise/src/_includes/base.njk`, which includes `header.njk` and `footer.njk`. The navigation links come from `ssg-exercise/src/_data/nav.json`. To reproduce the check, edit the footer text or a nav label, rebuild, and open these deployed pages. Each one shows the change:

- https://stellular-pegasus-aa1ad5.netlify.app/
- https://stellular-pegasus-aa1ad5.netlify.app/plan.html
- https://stellular-pegasus-aa1ad5.netlify.app/study.html

**Part 2: collection.** The single content source is `ssg-exercise/src/_data/guides.json`. The index template is `ssg-exercise/src/study.njk`, and the shared detail template is `ssg-exercise/src/guide.njk`, which generates one page per entry. To reproduce the check, add an entry to `guides.json` and rebuild. The index lists it and a new detail page is created:

- Index: https://stellular-pegasus-aa1ad5.netlify.app/study.html
- Existing detail page: https://stellular-pegasus-aa1ad5.netlify.app/study/focus-sessions.html

## Portfolio Walkthrough

**1. Visitor task and design decisions.**
Time Blocks is for computer science students who also work part time. A visitor
comes to turn a crowded week into a realistic plan. A typical path from the
homepage (`/`) is "Start here" (or the Study nav link), then `/study.html`, then
the "Run a focus session between shifts" card, then `/study/focus-sessions.html`.
The guide's step 5 tells the visitor to take a 10 minute break. I put the
`<break-fact>` component right after the steps, because that is the moment the
visitor needs something short to read. It loads a quick fact, shows an estimated
reading time, and has a "Larger text" control for reading from a distance.
Files: the layout is `src/_includes/base.njk` (with `header.njk`, `footer.njk` and
`src/_data/nav.json`), page content is `src/study.njk`, `src/guide.njk` and
`src/_data/guides.json`, and the component is `src/break-fact.js` with its
styles in `src/styles.css`. At build time Eleventy turns each guide in
`guides.json` into its own HTML file and inserts the component's fallback text.
In the browser, `break-fact.js` registers the element, and clicking the button
runs `loadFact()`, which fetches `https://catfact.ninja/fact` and updates the DOM.

**2. Testing and failure recovery.**
- *Success:* the status said "Loading a fact..." and the button was disabled,
  then the fact appeared, the status said "Fact 1 loaded.", and the Network panel
  showed the request to `catfact.ninja/fact` with status [200].
- *Blocked:* with the Network panel set to Offline, the status read
  "Network problem. Check your connection. Press the button to
  try again." and the button read "Try again". The nav and guide steps still worked.
- *Retry:* after going back online, pressing "Try again" without reloading showed
  a new fact and replaced the error message.
- *JavaScript disabled:* the nav, the guide steps and the tip stayed readable. The
  "Larger text" button stayed hidden (`hidden` in `guide.njk`) and the
  `<break-fact>` element showed its fallback paragraph.
Code: `loadFact()` and `describeFailure()` in `src/break-fact.js` handle the three
states, and the fallback text is inside `<break-fact>` in `src/guide.njk`.

**3 (B). Fetch and error handling.**
`fetch()` only rejects for network failures, timeouts and aborts. A 404 or 500 is
still a successful HTTP exchange, so it resolves normally and skips `catch`. My
component checks `if (!response.ok) { throw new Error("HTTP status " + response.status); }`
in `loadFact()` in `src/break-fact.js`, which sends it to `catch`. There
`describeFailure()` sees a message starting with "HTTP status" and the visitor
sees "The server returned an error (HTTP status 404). Press the button to try
again." The old fact stays on screen and the button reads "Try again". I verified
it by editing the URL to a bad path, or using DevTools request
blocking, and noting the status text.

**4 (A). The API is frequently unavailable.**
*Design decision:* the visitor should never face an empty widget, and should
always know whether a fact is live. When a request fails, show the last fact that
loaded successfully, labelled "Saved fact from [time]", or a short built-in fact if
none exists, and keep the "Try again" button. Live facts get a "Live" label.
*Technical approach:* in `src/break-fact.js`, after a successful fetch, save
`{ fact, savedAt }` in `localStorage` under a component-specific key, inside
try/catch like the existing preference code. In the `catch` branch of
`loadFact()`, read that entry, validate its shape and age, and render it with a
"Saved" label in `fact-detail`. Fall back to a small array of facts kept in the
file if there is nothing saved. The status still says why the live request failed.
*Tradeoff:* the page now shows possibly stale content, so the label must be
unmistakable. It also adds storage code that can itself fail or hold bad data,
so it must be validated.
*Testing:* load a fact online, switch to Offline, press the button, and confirm the
saved fact appears labelled "Saved" with the error status. Clear storage and
repeat to see the built-in fallback. Go online, retry, and confirm the label
changes to "Live". Then force a storage read error and confirm the widget still
works.

**5. AI code review.**
<img width="485" height="307" alt="scrsht1" src="https://github.com/user-attachments/assets/4ccfd7dc-0f27-452a-b685-9042d01b20f9" />
<img width="536" height="344" alt="scrsht2" src="https://github.com/user-attachments/assets/a09c4a68-dc30-461c-bb0b-3a8475402032" />

I would revise the suggestion rather than adopt it automatically. Moving "Time Blocks" into shared site data makes sense if I use the name in several places, because I could rename the site with one edit and avoid inconsistencies. If it only appears in my header, I would keep it hardcoded, since it's easier to read and another developer wouldn't have to look up the value.

Before making the change, I would search my project for "Time Blocks" and save a copy of the current build output. After the change, I would rebuild and compare the two to make sure the HTML is the same. I would also check a few pages to confirm that the site name appears and that only the current page's link has aria-current="page".

## Extra credit: Find a Guide

Deployed: https://stellular-pegasus-aa1ad5.netlify.app/explore.html

- **Submit handler:** `form.addEventListener("submit", ...)` in `src/explore.js`.
- **fetch call:** `fetch("https://api.oq-134b.site/validate-inputs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inputs: { minutes: minutes } }) })` inside `search()`.
- **Result update:** `search()` reads `data.inputs.minutes` from the response, filters the guides from `/guides.json`, and `renderResults()` builds the list with `textContent`.
- **Views and URLs:** `?minutes=15` is the results view and `?guide=exam-prep&minutes=15` is the detail view. `route()` rebuilds the view from the URL on load, and `popstate` handles Back and Forward.
- **Without `preventDefault()`:** the form has no `action` or `method`, so the browser would do a full-page GET to `explore.html?minutes=15`. The page would reload, the loading message and in-page state would disappear, and no JSON POST would be sent.


