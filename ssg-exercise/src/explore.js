"use strict";

const ENDPOINT = "https://api.oq-134b.site/validate-inputs";

const listView = document.getElementById("list-view");
const detailView = document.getElementById("detail-view");
const form = document.getElementById("explore-form");
const minutesInput = document.getElementById("minutes");
const statusLine = document.getElementById("explore-status");
const resultsBox = document.getElementById("explore-results");
const detailBox = document.getElementById("explore-detail");
const submitButton = form.querySelector('button[type="submit"]');

let guides = null;     // loaded once from /guides.json
let searchId = 0;      // ignores out-of-date responses

// ---------- Data ----------
async function loadGuides() {
  if (guides) {
    return guides;
  }
  const response = await fetch("/guides.json");
  if (!response.ok) {
    throw new Error("HTTP status " + response.status);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Expected a list of guides.");
  }
  guides = data;
  return guides;
}

// ---------- Submit: POST to the course endpoint ----------
async function search(minutes) {
  const myId = ++searchId;
  statusLine.textContent = "Searching...";
  resultsBox.replaceChildren();
  submitButton.disabled = true;

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inputs: { minutes: minutes } })
    });

    if (!response.ok) {
      // A 400 carries { "error": "..." }
      const body = await response.json().catch(function () { return {}; });
      throw new Error(typeof body.error === "string" ? body.error : "HTTP status " + response.status);
    }

    const data = await response.json();
    const returned = data?.inputs?.minutes;
    if (typeof returned !== "number" || !Number.isFinite(returned)) {
      throw new Error("The response did not include the minutes.");
    }

    await loadGuides();
    if (myId !== searchId) {
      return; // a newer search started, so drop this result
    }

    // The result is built from the value the endpoint returned.
    const matches = guides.filter(function (guide) {
      return guide.minutes <= returned;
    });
    renderResults(matches, returned);
  } catch (error) {
    console.error("Search failed.", error);
    if (myId === searchId) {
      statusLine.textContent = "Could not search: " + error.message + " Press Find guides to try again.";
    }
  } finally {
    if (myId === searchId) {
      submitButton.disabled = false;
    }
  }
}

function renderResults(matches, minutes) {
  resultsBox.replaceChildren();

  if (matches.length === 0) {
    statusLine.textContent = "No guides fit " + minutes + " minutes. Try a larger number.";
    return;
  }

  statusLine.textContent =
    matches.length + (matches.length === 1 ? " guide fits " : " guides fit ") + minutes + " minutes.";

  const list = document.createElement("ul");
  matches.forEach(function (guide) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "/explore.html?guide=" + encodeURIComponent(guide.slug) + "&minutes=" + minutes;
    link.setAttribute("data-route", "");
    link.textContent = guide.title;
    const summary = document.createElement("span");
    summary.textContent = " (" + guide.minutes + " min): " + guide.summary;
    item.append(link, summary);
    list.append(item);
  });
  resultsBox.append(list);
}

// ---------- Detail view ----------
async function showDetail(slug, minutes) {
  listView.hidden = true;
  detailView.hidden = false;
  detailBox.replaceChildren();

  const back = document.createElement("a");
  back.href = "/explore.html" + (minutes ? "?minutes=" + encodeURIComponent(minutes) : "");
  back.setAttribute("data-route", "");
  back.textContent = "\u2190 Back to results";

  try {
    await loadGuides();
  } catch (error) {
    console.error("Could not load guides.", error);
    const message = document.createElement("p");
    message.textContent = "Could not load the guide. Check your connection and reload.";
    detailBox.append(back, message);
    return;
  }

  const guide = guides.find(function (g) { return g.slug === slug; });
  if (!guide) {
    const message = document.createElement("p");
    message.textContent = "That guide was not found.";
    detailBox.append(back, message);
    return;
  }

  const title = document.createElement("h2");
  title.textContent = guide.title;
  title.tabIndex = -1;
  const length = document.createElement("p");
  length.textContent = "About " + guide.minutes + " minutes";
  const intro = document.createElement("p");
  intro.textContent = guide.intro;
  const steps = document.createElement("ol");
  guide.steps.forEach(function (step) {
    const li = document.createElement("li");
    li.textContent = step;
    steps.append(li);
  });
  const tip = document.createElement("p");
  tip.textContent = "Tip: " + guide.tip;

  detailBox.append(back, title, length, intro, steps, tip);
  title.focus();
}

// ---------- Routing from the URL ----------
function route() {
  const params = new URLSearchParams(location.search);
  const slug = params.get("guide");
  const minutes = params.get("minutes");

  if (slug) {
    showDetail(slug, minutes);
    return;
  }

  detailView.hidden = true;
  listView.hidden = false;

  const n = Number(minutes);
  if (minutes && Number.isInteger(n) && n >= 5 && n <= 120) {
    minutesInput.value = String(n);   // restore the filter
    search(n);
  } else {
    minutesInput.value = "";
    searchId += 1;
    statusLine.textContent = "";
    resultsBox.replaceChildren();
  }
}

// ---------- Events ----------
form.addEventListener("submit", function (event) {
  event.preventDefault(); // stop the browser's own page navigation

  const n = Number(minutesInput.value);
  if (!Number.isInteger(n) || n < 5 || n > 120) {
    statusLine.textContent = "Enter a whole number from 5 to 120.";
    return;
  }
  history.pushState(null, "", "?minutes=" + n); // shareable URL
  search(n);
});

// Links marked data-route change the view without a page load.
document.addEventListener("click", function (event) {
  const link = event.target.closest("a[data-route]");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) {
    return;
  }
  event.preventDefault();
  history.pushState(null, "", link.getAttribute("href"));
  route();
});

window.addEventListener("popstate", route); // Back and Forward

route(); // handle a pasted or refreshed URL