// Shared state and small render pieces used by several screens.

const APP = {
  opportunities: [],
  reviewedOn: null,
};

const CATEGORIES = [
  { key: "Scholarship", label: "Scholarships" },
  { key: "Internship", label: "Internships" },
  { key: "Government Scheme", label: "Government schemes" },
  { key: "Skills", label: "Skills" },
  { key: "Job", label: "Jobs" },
  { key: "Apprenticeship", label: "Apprenticeships" },
  { key: "Fellowship", label: "Fellowships" },
  { key: "Competition", label: "Competitions" },
];

const SOURCE_LABELS = {
  official: "Official government source",
  provider: "Official provider website",
};

function findOpportunity(id) {
  return APP.opportunities.find((o) => o.id === id) || null;
}

function statusBadge(timing) {
  const glyph = { ok: "check", warn: "alert", muted: "x", neutral: "calendar" }[timing.tone];
  return `<span class="status status-${timing.tone}">${icon(glyph)}${esc(timing.label)}</span>`;
}

function outcomeBadge(outcome) {
  const glyph = { meets: "check", potential: "alert", no: "x" }[outcome];
  return `<span class="outcome outcome-${outcome}">${icon(glyph)}${OUTCOME_LABELS[outcome]}</span>`;
}

function checkLine(check) {
  const glyph = { pass: "check", fail: "x", unknown: "alert", miss: "alert" }[check.status];
  return `<li class="reason reason-${check.status}">${icon(glyph)}<span>${esc(check.message)}</span></li>`;
}

function deadlineText(opp) {
  if (opp.deadline) return formatDate(opp.deadline);
  if (opp.timing === "rolling") return "Rolling";
  if (opp.timing === "paused") return "Paused";
  return "Not announced";
}

function saveButton(id, small = false) {
  const saved = isSaved(id);
  return `<button type="button" class="btn btn-ghost ${small ? "btn-sm" : ""} save-btn" data-action="save" data-id="${esc(id)}" aria-pressed="${saved}">
    ${icon("bookmark", saved ? "is-filled" : "")}<span>${saved ? "Saved" : "Save"}</span>
  </button>`;
}

function renderCard(opp, match) {
  const timing = getTiming(opp);
  const href = `#/opportunity/${encodeURIComponent(opp.id)}`;

  let matchBlock = `<p class="match-empty"><a href="#/profile">Add your profile</a> to see how this fits you.</p>`;
  if (match) {
    const reasons = [...match.passes.slice(0, 2), ...match.concerns.slice(0, 1)];
    const scoreText = match.score === null
      ? `<span class="match-open">Open to all</span>`
      : `<span class="match-num">${match.score}</span><span class="match-of">/100 profile match</span>`;
    matchBlock = `
      <div class="match">
        <div class="match-head">
          <p class="match-score">${scoreText}</p>
          ${outcomeBadge(match.outcome)}
        </div>
        ${reasons.length ? `<ul class="reasons">${reasons.map(checkLine).join("")}</ul>` : ""}
      </div>`;
  }

  return `
    <article class="opp-card" data-outcome="${match ? match.outcome : "none"}">
      <div class="opp-card-top">
        <span class="tag">${esc(opp.category)}</span>
        ${statusBadge(timing)}
      </div>
      <h3 class="opp-title"><a href="${href}">${esc(opp.title)}</a></h3>
      <p class="opp-provider">${esc(opp.provider)}</p>
      <p class="opp-desc">${esc(opp.description)}</p>
      <p class="opp-benefit">${esc(opp.benefit)}</p>
      ${matchBlock}
      <dl class="opp-meta">
        <div><dt>Deadline</dt><dd class="mono">${esc(deadlineText(opp))}</dd></div>
        <div><dt>Documents</dt><dd>${opp.documents.length}</dd></div>
        <div><dt>Source</dt><dd>${icon("shield")}${opp.sourceType === "official" ? "Govt." : "Provider"}</dd></div>
      </dl>
      <div class="opp-actions">
        <a class="btn btn-secondary btn-sm" href="${href}">View details</a>
        ${saveButton(opp.id, true)}
      </div>
    </article>`;
}

function emptyState(title, body, actionsHTML = "") {
  return `<div class="empty">
    <h2>${esc(title)}</h2>
    <p>${esc(body)}</p>
    ${actionsHTML ? `<div class="empty-actions">${actionsHTML}</div>` : ""}
  </div>`;
}
