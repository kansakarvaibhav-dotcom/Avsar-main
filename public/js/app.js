// Entry point: loads data, routes between screens and handles shared clicks.

const ROUTES = {
  "": { nav: "home", title: "Avsar — Scholarships, internships & schemes that fit you", render: renderHome },
  profile: { nav: "dashboard", title: "Your profile · Avsar", render: renderProfile, setup: setupProfileForm },
  explore: { nav: "explore", title: "Find opportunities · Avsar", render: renderExplore, setup: setupExplore },
  opportunity: { nav: "explore", title: null, render: renderDetail, setup: setupDetail },
  saved: { nav: "saved", title: "Saved · Avsar", render: renderSaved },
  applications: { nav: "applications", title: "My applications · Avsar", render: renderApplications, setup: setupApplications },
  dashboard: { nav: "dashboard", title: "Dashboard · Avsar", render: renderDashboard },
};

let lastRouteKey = null;

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, query = ""] = raw.split("?");
  const [section = "", param = ""] = path.split("/");
  return { section, param: decodeURIComponent(param), query };
}

function renderRoute() {
  const app = document.getElementById("app");
  const { section, param, query } = parseHash();
  const route = ROUTES[section];

  if (!route) {
    app.innerHTML = emptyState("Page not found", "That address doesn't exist in Avsar.", `<a class="btn btn-primary" href="#/">Go home</a>`);
    document.title = "Not found · Avsar";
    return;
  }

  app.innerHTML = route.render(section === "opportunity" ? param : query);
  route.setup?.();

  const opp = section === "opportunity" ? findOpportunity(param) : null;
  document.title = route.title || (opp ? `${opp.title} · Avsar` : "Avsar");

  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === route.nav) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  // Move focus to the new page only when the page actually changed.
  const routeKey = `${section}/${param}`;
  if (lastRouteKey !== null && routeKey !== lastRouteKey) {
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }
  lastRouteKey = routeKey;
  updateHeader();
}

function updateHeader() {
  const profile = getProfile();
  const avatar = document.querySelector("[data-avatar]");
  avatar.textContent = profile?.name ? profile.name.charAt(0).toUpperCase() : "?";
  const count = getSavedIds().length;
  document.querySelector('[data-count="saved"]').textContent = count ? count : "";
}

// One listener for buttons that appear on many screens (event delegation).
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;

  if (action === "save") {
    const nowSaved = toggleSaved(id);
    showToast(nowSaved ? "Saved. Find it under Saved." : "Removed from saved.");
    if (parseHash().section === "saved") renderRoute();
    else {
      document.querySelectorAll(`[data-action="save"][data-id="${CSS.escape(id)}"]`).forEach((btn) => {
        btn.outerHTML = saveButton(id, btn.classList.contains("btn-sm"));
      });
      updateHeader();
    }
  }
  if (action === "reset-filters") resetExploreFilters();
  if (action === "reset-docs") {
    resetDocs(id);
    renderRoute();
    showToast("Checklist cleared.");
  }
  if (action === "untrack") {
    setTrackStatus(id, null);
    renderRoute();
    showToast("Removed from your tracker.");
  }
  if (action === "open-reset") document.getElementById("reset-dialog").showModal();
});

document.getElementById("reset-dialog").addEventListener("close", (event) => {
  if (event.target.returnValue !== "confirm") return;
  clearAllLocalData();
  showToast("All Avsar data cleared from this browser.");
  location.hash = "#/";
  renderRoute();
});

window.addEventListener("hashchange", renderRoute);

async function start() {
  try {
    const response = await fetch("data/opportunities.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    APP.opportunities = Array.isArray(data.opportunities) ? data.opportunities : [];
    APP.reviewedOn = data.reviewedOn;
    document.querySelector("[data-reviewed]").textContent = formatDate(data.reviewedOn);
    document.querySelector("[data-reviewed]").setAttribute("datetime", data.reviewedOn);
    renderRoute();
  } catch (error) {
    console.error("Avsar: could not load listings", error);
    document.getElementById("app").innerHTML = emptyState(
      "Listings couldn't load",
      "Check your connection and refresh. If you opened the file directly, run it from a local server instead.",
      `<button type="button" class="btn btn-primary" onclick="location.reload()">Try again</button>`
    );
  }
}

start();
