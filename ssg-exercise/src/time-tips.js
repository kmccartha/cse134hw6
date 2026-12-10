"use strict";

// ---------- Part 1: local sample data ----------
const TIPS = [
  {
    title: "Block the fixed things first",
    summary: "Place lectures and shifts before anything else.",
    detail: "Fixed commitments cannot move, so they define the space you have left. Everything flexible, like studying, goes into the gaps."
  },
  {
    title: "Add a buffer after every shift",
    summary: "Leave 30 minutes after work before studying.",
    detail: "Commuting, eating and winding down take real time. A buffer keeps one late shift from breaking the rest of your day."
  },
  {
    title: "Break projects into small blocks",
    summary: "Use 60 to 90 minute blocks with one clear goal each.",
    detail: "A block that says 'finish the login form' is easier to start and to check off than one that says 'work on project'."
  },
  {
    title: "Schedule rest on purpose",
    summary: "Put sleep and downtime on the calendar.",
    detail: "If rest is not in the plan, it is the first thing to disappear. Protect it the same way you protect a class."
  }
];

// ---------- Part 2: web API ----------
const CAT_FACT_URL = "https://catfact.ninja/fact";

class TimeTips extends HTMLElement {
  static get observedAttributes() {
    return ["compact"];
  }

  constructor() {
    super();
    this.index = 0;
    this.factCount = 0;
    this.pending = false;
    this.built = false;
  }

  connectedCallback() {
    if (this.built) {
      return;
    }
    this.built = true;

    // ----- Tips panel (Part 1) -----
    const heading = document.createElement("h3");
    heading.textContent = "Time-blocking tips";

    this.itemTitle = document.createElement("h4");
    this.itemSummary = document.createElement("p");
    this.itemDetail = document.createElement("p");
    this.itemDetail.className = "tip-detail";

    this.display = document.createElement("div");
    this.display.className = "tip-display";
    this.display.appendChild(this.itemTitle);
    this.display.appendChild(this.itemSummary);
    this.display.appendChild(this.itemDetail);

    this.nextButton = document.createElement("button");
    this.nextButton.type = "button";
    this.nextButton.textContent = "Next tip";
    this.nextButton.addEventListener("click", () => {
      this.index = (this.index + 1) % TIPS.length;
      this.renderTip();
    });

    // role="status" announces updates to screen readers politely.
    this.status = document.createElement("p");
    this.status.className = "tip-status";
    this.status.setAttribute("role", "status");

    const tipsPanel = document.createElement("div");
    tipsPanel.className = "tips-panel";
    tipsPanel.append(heading, this.display, this.nextButton, this.status);

    // ----- Cat fact panel (Part 2) -----
    const factHeading = document.createElement("h3");
    factHeading.textContent = "Take a break: a cat fact";

    this.factText = document.createElement("p");
    this.factText.className = "fact-text";
    this.factText.textContent = "No fact yet. Press the button to load one.";

    this.factDetail = document.createElement("p");
    this.factDetail.className = "fact-detail";
    this.factDetail.hidden = true; // stays hidden until a fact loads

    this.factButton = document.createElement("button");
    this.factButton.type = "button";
    this.factButton.textContent = "Tell me something about cats";
    this.factButton.addEventListener("click", () => this.loadFact());

    this.factStatus = document.createElement("p");
    this.factStatus.className = "fact-status";
    this.factStatus.setAttribute("role", "status");
    this.factStatus.textContent = "Ready.";

    const factPanel = document.createElement("div");
    factPanel.className = "fact-panel";
    factPanel.append(
      factHeading, this.factText, this.factDetail, this.factButton, this.factStatus
    );

    // replaceChildren also clears any no-JavaScript fallback text.
    this.replaceChildren(tipsPanel, factPanel);
    this.renderTip();
  }

  attributeChangedCallback() {
    if (!this.built) {
      return;
    }
    this.renderTip();
    this.updateFactDetail();
  }

  // Part 1: show the current tip and update the status.
  renderTip() {
    const tip = TIPS[this.index];
    const compact = this.hasAttribute("compact");

    this.itemTitle.textContent = tip.title;
    this.itemSummary.textContent = tip.summary;
    this.itemDetail.textContent = tip.detail;
    this.itemDetail.hidden = compact;

    this.status.textContent =
      "Tip " + (this.index + 1) + " of " + TIPS.length +
      (compact ? " (compact view: details hidden)" : " (full view: details shown)");
  }

  // The fact detail line shows only after a fact loads and only in full view.
  updateFactDetail() {
    this.factDetail.hidden = this.hasAttribute("compact") || this.factCount === 0;
  }

  // Part 2: request a fact, validate it, then update the page.
  async loadFact() {
    if (this.pending) {
      return;
    }
    this.pending = true;
    this.factButton.disabled = true;
    this.factStatus.textContent = "Loading a cat fact...";

    try {
      const response = await fetch(CAT_FACT_URL, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) {
        throw new Error("HTTP status " + response.status);
      }

      // Expected shape: { "fact": "<text>", "length": <number> }
      const data = await response.json();
      if (typeof data?.fact !== "string" || data.fact.trim() === "") {
        throw new Error("Expected a fact in the response.");
      }
      if (typeof data.length !== "number" || !Number.isFinite(data.length)) {
        throw new Error("Expected a numeric length in the response.");
      }

      this.factCount += 1;
      this.factText.textContent = data.fact; // textContent only, never innerHTML
      this.factDetail.textContent =
        "Fact " + this.factCount + " this visit. Length: " + data.length + " characters.";
      this.updateFactDetail();
      this.factButton.textContent = "Tell me another";
      this.factStatus.textContent = "Fact " + this.factCount + " loaded.";
    } catch (error) {
      console.error("Could not load a cat fact.", error);
      this.factButton.textContent = "Try again";
      this.factStatus.textContent =
        "Could not load a cat fact. Check your connection and try again.";
    } finally {
      // Runs after success or failure, so the button is never stuck disabled.
      this.pending = false;
      this.factButton.disabled = false;
    }
  }
}

customElements.define("time-tips", TimeTips);

// Native button outside the component. It toggles "compact" and remembers the choice.
(function () {
  const STORAGE_KEY = "hw5-time-tips-mode"; // specific to this component
  const MODES = ["expanded", "compact"];
  const DEFAULT_MODE = "expanded";

  const toggle = document.getElementById("compact-toggle");
  const component = document.querySelector("time-tips");
  if (!toggle || !component) {
    return;
  }

  function readMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return MODES.includes(saved) ? saved : DEFAULT_MODE; // unrecognized value -> default
    } catch (error) {
      return DEFAULT_MODE; // storage blocked or unavailable
    }
  }

  function saveMode(mode) {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch (error) {
      // Saving failed. The choice still applies to this page.
    }
  }

  // One path for both the control and the restored value:
  // set or remove the observed attribute and let the component respond.
  function applyMode(mode) {
    const compact = mode === "compact";
    component.toggleAttribute("compact", compact);
    toggle.setAttribute("aria-pressed", String(compact));
    toggle.textContent = compact ? "Show details" : "Hide details";
  }

  toggle.addEventListener("click", function () {
    const next = component.hasAttribute("compact") ? "expanded" : "compact";
    applyMode(next);  // apply immediately
    saveMode(next);   // then save
  });

  applyMode(readMode()); // restore through the same path as the control
  toggle.hidden = false; // revealed only when JavaScript is running
})();