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
[Fill in what you actually saw on the deployed focus-sessions page.]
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
"<header>
<p><b>Time Blocks</b></p>
<nav aria-label="Main">
<ul>
{%- for item in nav %}
<li><a href="{{ item.url }}"{% if page.url == item.url %} aria-current="page"{% endif %}>{{ item.label }}</a></li>
{%- endfor %}
</ul>
</nav>
</header>

Review this code from my portfolio for maintainability. Suppose another developer needs to change or extend it next month. Identify one thing that already makes it easy to maintain and suggest one specific improvement. Explain the benefit, one tradeoff, and how I could verify that the behavior still works. Base your review on the code I shared, and tell me if you need more context."
RESPONSE:
"What already works well: the navigation is generated from nav instead of hand-written links. As long as a developer can find that data, they can add, rename or reorder pages without copying markup. The aria-current="page" check uses the same item.url as the link, so there's no separate "active page" setting to keep in sync.

One improvement: move the hardcoded site name into shared site data.

html
<p><b>{{ site.title }}</b></p>

Then define title as Time Blocks wherever your project keeps global data. For example, in an Eleventy project this could be _data/site.json:

json
{ "title": "Time Blocks" }

Benefit: if the <title> tag, footer or social metadata also use the name, they can all read the same value, and renaming the project becomes a single edit. If the header is the only place it appears, the gain is small and I'd leave it as is.

Tradeoff: the template becomes slightly less readable on its own, since a developer has to look up the value. Depending on your configuration, a missing or misspelled variable may also render as an empty string without any error."
<img width="485" height="307" alt="scrsht1" src="https://github.com/user-attachments/assets/4ccfd7dc-0f27-452a-b685-9042d01b20f9" />


I would revise the suggestion rather than adopt it automatically. Moving "Time Blocks" into shared site data makes sense if I use the name in several places, because I could rename the site with one edit and avoid inconsistencies. If it only appears in my header, I would keep it hardcoded, since it's easier to read and another developer wouldn't have to look up the value.

Before making the change, I would search my project for "Time Blocks" and save a copy of the current build output. After the change, I would rebuild and compare the two to make sure the HTML is the same. I would also check a few pages to confirm that the site name appears and that only the current page's link has aria-current="page".


