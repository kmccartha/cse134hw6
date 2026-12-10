"use strict";

const FACT_URL = "https://catfact.ninja/fact";

class BreakFact extends HTMLElement {
  static get observedAttributes() {
    return ["large-text"];
  }

  constructor() {
    super();
    this.count = 0;
    this.pending = false;
    this.built = false;
  }

  connectedCallback() {
    if (this.built) {
      return;
    }
    this.built = true;

    const heading = document.createElement("h3");
    heading.textContent = "Break reader: something short to read";

    this.factText = document.createElement("p");
    this.factText.className = "fact-text";
    this.factText.textContent = "Press the button for a quick fact to read on your break.";

    this.factDetail = document.createElement("p");
    this.factDetail.className = "fact-detail";
    this.factDetail.hidden = true; // shown after the first fact loads

    this.button = document.createElement("button");
    this.button.type = "button";
    this.button.textContent = "Give me something to read";
    this.button.addEventListener("click", () => this.loadFact());

    // role="status" announces loading, success and failure.
    this.status = document.createElement("p");
    this.status.className = "fact-status";
    this.status.setAttribute("role", "status");
    this.status.textContent = "Ready.";

    // replaceChildren also clears the no-JavaScript fallback text.
    this.replaceChildren(heading, this.factText, this.factDetail, this.button, this.status);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (!this.built || oldValue === newValue) {
      return;
    }
    // The visible change comes from CSS (see styles.css). Announce it
    // unless a request is in progress, so the loading message is not replaced.
    if (!this.pending) {
      this.status.textContent = this.hasAttribute("large-text")
        ? "Larger text is on."
        : "Normal text size is on.";
    }
  }

  async loadFact() {
    if (this.pending) {
      return;
    }
    const hadFocus = document.activeElement === this.button;
    this.pending = true;
    this.button.disabled = true;
    this.status.textContent = "Loading a fact...";

    try {
      const response = await fetch(FACT_URL, {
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

      // About 200 words per minute is roughly 3 words per second.
      const words = data.fact.trim().split(/\s+/).length;
      const seconds = Math.max(5, Math.round(words / 3));

      this.count += 1;
      this.factText.textContent = data.fact; // textContent only
      this.factDetail.textContent =
        "About " + seconds + " seconds to read. Facts read this break: " + this.count + ".";
      this.factDetail.hidden = false;
      this.button.textContent = "Another one";
      this.status.textContent = "Fact " + this.count + " loaded.";
    } catch (error) {
      console.error("Could not load a fact.", error);
      this.button.textContent = "Try again";
      this.status.textContent = this.describeFailure(error) + " Press the button to try again.";
    } finally {
      this.pending = false;
      this.button.disabled = false;
      if (hadFocus) {
        this.button.focus(); // keyboard users keep their place
      }
    }
  }

  describeFailure(error) {
    if (error.name === "TimeoutError") {
      return "The request took too long.";
    }
    if (error.name === "SyntaxError") {
      return "The response was not valid JSON.";
    }
    if (error.name === "TypeError") {
      return "Network problem. Check your connection.";
    }
    if (error.message.startsWith("HTTP status")) {
      return "The server returned an error (" + error.message + ").";
    }
    return "The response did not contain the expected data.";
  }
}

customElements.define("break-fact", BreakFact);

// Control on the surrounding page: toggles the observed "large-text" attribute
// and remembers the choice.
(function () {
  const STORAGE_KEY = "hw6-break-fact-text";
  const MODES = ["normal", "large"];
  const DEFAULT_MODE = "normal";

  const toggle = document.getElementById("large-text-toggle");
  const component = document.querySelector("break-fact");
  if (!toggle || !component) {
    return;
  }

  function readMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return MODES.includes(saved) ? saved : DEFAULT_MODE;
    } catch (error) {
      return DEFAULT_MODE; // storage blocked: start with the default
    }
  }

  function saveMode(mode) {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch (error) {
      // Saving failed. The choice still applies to this page.
    }
  }

  // One path for both the click and the restored value.
  function applyMode(mode) {
    const large = mode === "large";
    component.toggleAttribute("large-text", large);
    toggle.setAttribute("aria-pressed", String(large));
  }

  toggle.addEventListener("click", function () {
    const next = component.hasAttribute("large-text") ? "normal" : "large";
    applyMode(next);
    saveMode(next);
  });

  applyMode(readMode());
  toggle.hidden = false; // revealed only when JavaScript is running
})();