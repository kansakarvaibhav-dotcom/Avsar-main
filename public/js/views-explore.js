// Explore: search, filter and sort every listing.

const DEFAULT_FILTERS = {
  q: "", category: "all", closingSoon: false, meets: false, potential: false,
  hideClosed: false, source: "all", sort: "match",
};

const isInactive = ({ timing }) => (timing.key === "closed" || timing.key === "paused" ? 1 : 0);

const SORTERS = {
  match: (a, b) => isInactive(a) - isInactive(b) || (b.match?.score ?? -1) - (a.match?.score ?? -1),
  deadline: (a, b) => (a.opp.deadline || "9999").localeCompare(b.opp.deadline || "9999"),
  recent: (a, b) => b.opp.addedOn.localeCompare(a.opp.addedOn),
  az: (a, b) => a.opp.title.localeCompare(b.opp.title),
};

function filtersFromHash(query) {
  const saved = getSessionFilters() || {};
  const filters = { ...DEFAULT_FILTERS, ...saved };
  const params = new URLSearchParams(query);
  if (params.get("category")) filters.category = params.get("category");
  if (params.get("sort") && SORTERS[params.get("sort")]) filters.sort = params.get("sort");
  return filters;
}

function applyFilters(filters, profile) {
  const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
  const outcomeWanted = [filters.meets && "meets", filters.potential && "potential"].filter(Boolean);

  return APP.opportunities
    .map((opp) => ({ opp, match: evaluateMatch(opp, profile), timing: getTiming(opp) }))
    .filter(({ opp }) => filters.category === "all" || opp.category === filters.category)
    .filter(({ opp }) => {
      const haystack = [opp.title, opp.provider, opp.description, opp.category, ...(opp.skills || []), ...(opp.interests || [])].join(" ").toLowerCase();
      return words.every((w) => haystack.includes(w));
    })
    .filter(({ timing }) => !filters.closingSoon || timing.key === "closing")
    .filter(({ timing }) => !filters.hideClosed || (timing.key !== "closed" && timing.key !== "paused"))
    .filter(({ opp }) => filters.source === "all" || opp.sourceType === filters.source)
    .filter(({ match }) => !outcomeWanted.length || (match && outcomeWanted.includes(match.outcome)))
    .sort(SORTERS[filters.sort] || SORTERS.match);
}

function renderExplore(query) {
  const profile = getProfile();
  const f = filtersFromHash(query);
  const checkbox = (key, label, disabled = false) => `
    <label class="check ${disabled ? "is-disabled" : ""}">
      <input type="checkbox" name="${key}" ${f[key] ? "checked" : ""} ${disabled ? "disabled" : ""}>
      <span>${label}</span>
    </label>`;

  return `
    <section class="page-head">
      <h1>Find opportunities</h1>
      <p class="muted">${profile
        ? `Showing how each listing fits ${profile.name ? esc(profile.name) + "'s" : "your"} profile. <a href="#/profile">Edit profile</a>`
        : `You're browsing without a profile. <a href="#/profile">Add one</a> to see match scores.`}</p>
    </section>

    <form id="explore-form" class="explore" role="search" onsubmit="return false">
      <div class="explore-bar">
        <label class="search">
          <span class="sr-only">Search listings</span>
          ${icon("search")}
          <input type="search" name="q" placeholder="Search e.g. girls, Punjab, Python, PhD" value="${esc(f.q)}" autocomplete="off">
        </label>
        <label class="sort">
          <span>Sort</span>
          <select name="sort">
            ${options([["match", "Best match"], ["deadline", "Deadline soonest"], ["recent", "Recently added"], ["az", "A–Z"]], f.sort)}
          </select>
        </label>
      </div>

      <fieldset class="cat-filter">
        <legend class="sr-only">Type</legend>
        ${[{ key: "all", label: "All" }, ...CATEGORIES].map((c) => `
          <label class="pill">
            <input type="radio" name="category" value="${esc(c.key)}" ${f.category === c.key ? "checked" : ""}>
            <span>${esc(c.label)}</span>
          </label>`).join("")}
      </fieldset>

      <details class="filter-more" ${window.matchMedia("(min-width: 720px)").matches ? "open" : ""}>
        <summary>More filters</summary>
        <div class="filter-row">
          ${checkbox("closingSoon", "Closing in 7 days")}
          ${checkbox("hideClosed", "Hide closed & paused")}
          ${checkbox("meets", "Meets listed criteria", !profile)}
          ${checkbox("potential", "Potential match", !profile)}
          <label class="inline-select">
            <span>Source</span>
            <select name="source">${options([["all", "Any"], ["official", "Government only"], ["provider", "Provider websites"]], f.source)}</select>
          </label>
          <button type="button" class="btn btn-link btn-sm" data-action="reset-filters">Reset filters</button>
        </div>
      </details>
    </form>

    <p class="results-count" id="results-count" aria-live="polite"></p>
    <div class="card-grid" id="results"></div>`;
}

function readExploreForm(form) {
  const data = new FormData(form);
  return {
    q: String(data.get("q") || "").trim(),
    category: data.get("category") || "all",
    closingSoon: data.has("closingSoon"),
    hideClosed: data.has("hideClosed"),
    meets: data.has("meets"),
    potential: data.has("potential"),
    source: data.get("source") || "all",
    sort: data.get("sort") || "match",
  };
}

function updateResults() {
  const form = document.getElementById("explore-form");
  if (!form) return;
  const filters = readExploreForm(form);
  setSessionFilters(filters);

  const results = applyFilters(filters, getProfile());
  document.getElementById("results-count").textContent =
    `${pluralise(results.length, "listing")} ${results.length === APP.opportunities.length ? "" : `of ${APP.opportunities.length}`}`;

  document.getElementById("results").innerHTML = results.length
    ? results.map(({ opp, match }) => renderCard(opp, match)).join("")
    : emptyState("Nothing matches those filters", "Try removing a filter or searching for something broader.",
      `<button type="button" class="btn btn-ghost" data-action="reset-filters">Reset filters</button>`);
}

function setupExplore() {
  const form = document.getElementById("explore-form");
  if (!form) return;
  let typingTimer;
  form.addEventListener("input", (event) => {
    if (event.target.name === "q") {
      clearTimeout(typingTimer);
      typingTimer = setTimeout(updateResults, 180);
    } else {
      updateResults();
    }
  });
  updateResults();
}

function resetExploreFilters() {
  setSessionFilters(DEFAULT_FILTERS);
  if (location.hash.startsWith("#/explore?")) location.hash = "#/explore";
  else renderRoute();
}
