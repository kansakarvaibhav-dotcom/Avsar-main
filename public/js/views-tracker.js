// Saved list, application board (drag & drop) and dashboard.

function renderSaved() {
  const profile = getProfile();
  const saved = getSavedIds().map(findOpportunity).filter(Boolean);
  return `
    <section class="page-head">
      <h1>Saved</h1>
      <p class="muted">${pluralise(saved.length, "listing")} you bookmarked. Saving doesn't apply for you — it just keeps them handy.</p>
    </section>
    ${saved.length
      ? `<div class="card-grid">${saved.map((opp) => renderCard(opp, evaluateMatch(opp, profile))).join("")}</div>`
      : emptyState("Nothing saved yet", "Press Save on any listing and it will show up here.",
        `<a class="btn btn-primary" href="#/explore">Find opportunities</a>`)}`;
}

function boardCard(opp, status) {
  const timing = getTiming(opp);
  const docs = getDocState(opp.id);
  const ready = opp.documents.filter((d) => docs[d]).length;
  return `
    <li class="board-card" draggable="true" data-id="${esc(opp.id)}">
      <div class="board-card-top">
        ${icon("grip", "grip")}
        <a href="#/opportunity/${encodeURIComponent(opp.id)}">${esc(opp.title)}</a>
      </div>
      <p class="board-meta">${statusBadge(timing)}</p>
      <p class="board-meta mono">${ready}/${opp.documents.length} documents ready</p>
      <div class="board-controls">
        <label class="sr-only" for="move-${esc(opp.id)}">Status for ${esc(opp.title)}</label>
        <select id="move-${esc(opp.id)}" data-move="${esc(opp.id)}">${options(TRACK_STATUSES, status)}</select>
        <button type="button" class="btn btn-link btn-sm" data-action="untrack" data-id="${esc(opp.id)}">Remove</button>
      </div>
    </li>`;
}

function renderApplications() {
  const tracking = getTracking();
  const entries = Object.entries(tracking).map(([id, status]) => ({ opp: findOpportunity(id), status })).filter((e) => e.opp);

  if (!entries.length) {
    return `
      <section class="page-head"><h1>My applications</h1></section>
      ${emptyState("You're not tracking anything yet", "Open a listing and choose a status under \"Track this\". It will appear on this board.",
        `<a class="btn btn-primary" href="#/explore">Find opportunities</a>`)}`;
  }

  return `
    <section class="page-head">
      <h1>My applications</h1>
      <p class="muted">Drag a card to another column, or use its status menu.</p>
    </section>
    <div class="board">
      ${TRACK_STATUSES.map((status) => {
        const items = entries.filter((e) => e.status === status);
        return `<section class="board-col" aria-labelledby="col-${status.replace(/\W/g, "")}">
          <h2 id="col-${status.replace(/\W/g, "")}">${status} <span class="mono">${items.length}</span></h2>
          <ul class="dropzone" data-status="${esc(status)}">
            ${items.map((e) => boardCard(e.opp, status)).join("") || `<li class="dropzone-empty">Drop here</li>`}
          </ul>
        </section>`;
      }).join("")}
    </div>`;
}

// HTML5 Drag and Drop API
function setupApplications() {
  const board = document.querySelector(".board");
  if (!board) return;

  board.addEventListener("dragstart", (event) => {
    const card = event.target.closest(".board-card");
    if (!card) return;
    event.dataTransfer.setData("text/plain", card.dataset.id);
    event.dataTransfer.effectAllowed = "move";
    card.classList.add("is-dragging");
  });
  board.addEventListener("dragend", (event) => event.target.closest(".board-card")?.classList.remove("is-dragging"));

  board.addEventListener("dragover", (event) => {
    const zone = event.target.closest(".dropzone");
    if (!zone) return;
    event.preventDefault();
    board.querySelectorAll(".dropzone").forEach((z) => z.classList.toggle("is-over", z === zone));
  });
  board.addEventListener("dragleave", (event) => {
    const zone = event.target.closest(".dropzone");
    if (zone && !zone.contains(event.relatedTarget)) zone.classList.remove("is-over");
  });
  board.addEventListener("drop", (event) => {
    const zone = event.target.closest(".dropzone");
    if (!zone) return;
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain");
    if (!findOpportunity(id)) return;
    setTrackStatus(id, zone.dataset.status);
    showToast(`Moved to "${zone.dataset.status}".`);
    renderRoute();
  });

  board.addEventListener("change", (event) => {
    const select = event.target.closest("[data-move]");
    if (!select) return;
    setTrackStatus(select.dataset.move, select.value);
    showToast(`Moved to "${select.value}".`);
    renderRoute();
    document.getElementById(`move-${select.dataset.move}`)?.focus();
  });
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function renderDashboard() {
  const profile = getProfile();
  if (!profile) {
    return `<section class="page-head"><h1>Dashboard</h1></section>
      ${emptyState("No profile yet", "Create a profile to see your matches, deadlines and what to do next.",
        `<a class="btn btn-primary" href="#/profile">Create my profile</a>`)}`;
  }

  const all = APP.opportunities.map((opp) => ({ opp, match: evaluateMatch(opp, profile), timing: getTiming(opp) }));
  const live = all.filter((x) => x.timing.key !== "closed" && x.timing.key !== "paused");
  const strong = live.filter((x) => x.match.outcome === "meets" || (x.match.outcome === "potential" && (x.match.score ?? 0) >= 70));
  const savedIds = getSavedIds();
  const tracking = getTracking();
  const mine = all.filter((x) => savedIds.includes(x.opp.id) || tracking[x.opp.id]);
  const closing = mine.filter((x) => x.timing.key === "closing");

  const missingDocs = mine
    .filter((x) => tracking[x.opp.id] && tracking[x.opp.id] !== "Applied")
    .map((x) => {
      const state = getDocState(x.opp.id);
      return { ...x, missing: x.opp.documents.filter((d) => !state[d]).length };
    })
    .filter((x) => x.missing > 0);

  const actions = [
    ...closing.map((x) => `<li>${icon("alert")}<span><a href="#/opportunity/${encodeURIComponent(x.opp.id)}">${esc(x.opp.title)}</a> — ${esc(x.timing.label.toLowerCase())}.</span></li>`),
    ...missingDocs.map((x) => `<li>${icon("file")}<span>${pluralise(x.missing, "document")} still missing for <a href="#/opportunity/${encodeURIComponent(x.opp.id)}">${esc(x.opp.title)}</a>.</span></li>`),
  ];
  if (!savedIds.length && !Object.keys(tracking).length) {
    actions.push(`<li>${icon("bookmark")}<span>Save a few listings from <a href="#/explore">Explore</a> to start planning.</span></li>`);
  }

  const upcoming = mine
    .filter((x) => x.opp.deadline && (x.timing.key === "open" || x.timing.key === "closing"))
    .sort((a, b) => a.opp.deadline.localeCompare(b.opp.deadline));

  const appliedCount = Object.values(tracking).filter((s) => s === "Applied").length;
  const stat = (n, label, href) => `<a class="stat" href="${href}"><span class="stat-num mono">${n}</span><span class="stat-label">${label}</span></a>`;

  return `
    <section class="page-head">
      <p class="eyebrow">${esc(new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }))}</p>
      <h1>${greeting()}${profile.name ? ", " + esc(profile.name) : ""}</h1>
      <p class="muted">${esc(profile.educationLevel)} · ${esc(profile.course)}${profile.year ? " · Year " + esc(profile.year) : ""} · ${esc(profile.state)} — <a href="#/profile">edit profile</a></p>
    </section>

    <div class="stats">
      ${stat(strong.length, "strong matches open now", "#/explore?sort=match")}
      ${stat(savedIds.length, "saved", "#/saved")}
      ${stat(closing.length, "of yours closing this week", "#/applications")}
      ${stat(appliedCount, "applied", "#/applications")}
    </div>

    <div class="dash-grid">
      <section class="side-card" aria-labelledby="todo-title">
        <h2 id="todo-title">What to do next</h2>
        ${actions.length ? `<ul class="todo">${actions.join("")}</ul>` : `<p class="muted">You're on top of things. Nothing urgent right now.</p>`}
      </section>

      <section class="side-card" aria-labelledby="up-title">
        <h2 id="up-title">Your upcoming deadlines</h2>
        ${upcoming.length
          ? `<ol class="deadline-list">${upcoming.map(deadlineRow).join("")}</ol>`
          : `<p class="muted">Save or track listings with fixed deadlines to see them here.</p>`}
      </section>

      <section class="side-card wide" aria-labelledby="top-title">
        <div class="panel-head"><h2 id="top-title">Best open matches</h2><a class="link-sm" href="#/explore">See all</a></div>
        <ol class="top-list">
          ${live.sort((a, b) => (b.match.score ?? -1) - (a.match.score ?? -1)).slice(0, 4).map((x) => `
            <li><a href="#/opportunity/${encodeURIComponent(x.opp.id)}">
              <span class="mono top-score">${x.match.score ?? "—"}</span>
              <span class="top-body"><span class="top-title">${esc(x.opp.title)}</span>${outcomeBadge(x.match.outcome)}</span>
            </a></li>`).join("")}
        </ol>
      </section>
    </div>

    <p class="trust-note">${icon("shield")}<span>Everything on this page is stored in this browser's localStorage. Clearing browser data, or using "Clear my data" below, removes it.</span></p>`;
}
