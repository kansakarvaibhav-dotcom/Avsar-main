// Single opportunity page.

const STATUS_TEXT = { pass: "Meets", fail: "Doesn't meet", unknown: "Needs information", miss: "No overlap" };

function eligibilityTable(match, opp) {
  if (!match) {
    const e = opp.eligibility || {};
    const rows = [];
    if (e.education) rows.push(["Education level", e.education.join(", ")]);
    if (e.years) rows.push(["Year of study", e.years.map(yearLabel).join(", ")]);
    if (e.courses) rows.push(["Stream", e.courses.join(", ")]);
    if (e.states) rows.push(["States", e.states.join(", ")]);
    if (e.maxIncome) rows.push(["Family income", `Up to ${lakh(e.maxIncome)} a year`]);
    if (e.minAge || e.maxAge) rows.push(["Age", `${e.minAge || "—"} to ${e.maxAge || "—"} years`]);
    if (e.gender) rows.push(["Gender", e.gender]);
    if (e.category) rows.push(["Category", e.category.join(", ")]);
    if (e.disability) rows.push(["Disability", "40% or more"]);
    if (e.aicte) rows.push(["Institute", "AICTE-approved"]);
    if (e.studyMode) rows.push(["Study mode", e.studyMode.join(", ")]);
    if (!rows.length) return `<p class="muted">No formal eligibility limits — open to anyone who registers.</p>`;
    return `<table class="elig-table">
      <caption class="sr-only">Eligibility requirements</caption>
      <thead><tr><th scope="col">Rule</th><th scope="col">Requirement</th></tr></thead>
      <tbody>${rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join("")}</tbody>
    </table>`;
  }

  if (!match.checks.length) return `<p class="muted">No formal eligibility limits — open to anyone who registers.</p>`;
  return `<div class="table-wrap"><table class="elig-table">
    <caption class="sr-only">Eligibility compared with your profile</caption>
    <thead><tr><th scope="col">Requirement</th><th scope="col">Your profile</th><th scope="col">Status</th></tr></thead>
    <tbody>
      ${match.checks.map((c) => `<tr>
        <td>${esc(c.requirement)}${c.hard ? "" : ` <span class="soft">signal</span>`}</td>
        <td>${esc(c.yours)}</td>
        <td><span class="cell-status cell-${c.status}">${icon({ pass: "check", fail: "x", unknown: "alert", miss: "alert" }[c.status])}${STATUS_TEXT[c.status]}</span></td>
      </tr>`).join("")}
    </tbody>
  </table></div>`;
}

function documentsBlock(opp) {
  const state = getDocState(opp.id);
  const ready = opp.documents.filter((d) => state[d]).length;
  const pct = Math.round((ready / opp.documents.length) * 100);
  return `
    <section class="side-card" aria-labelledby="docs-title">
      <div class="panel-head">
        <h2 id="docs-title">Documents</h2>
        <span class="mono small" id="docs-count">${ready}/${opp.documents.length} ready</span>
      </div>
      <progress id="docs-progress" max="100" value="${pct}" aria-label="Documents ready">${pct}%</progress>
      <ul class="doc-list" data-docs="${esc(opp.id)}">
        ${opp.documents.map((d, i) => `<li>
          <label class="check">
            <input type="checkbox" data-doc="${esc(d)}" id="doc-${i}" ${state[d] ? "checked" : ""}>
            <span>${esc(d)}</span>
          </label>
        </li>`).join("")}
      </ul>
      <button type="button" class="btn btn-link btn-sm" data-action="reset-docs" data-id="${esc(opp.id)}">Reset checklist</button>
    </section>`;
}

function renderDetail(id) {
  const opp = findOpportunity(id);
  if (!opp) {
    return emptyState("We couldn't find that listing", "It may have been removed or the link is wrong.",
      `<a class="btn btn-primary" href="#/explore">Back to all listings</a>`);
  }

  const profile = getProfile();
  const match = evaluateMatch(opp, profile);
  const timing = getTiming(opp);
  const tracked = getTracking()[opp.id] || "";
  const canApply = timing.key !== "closed" && timing.key !== "paused";
  const concerns = match ? match.concerns : [];
  const manual = opp.manualChecks || [];

  return `
    <a class="back-link" href="#/explore">${icon("arrow-left")}All listings</a>

    <header class="detail-head">
      <div class="detail-tags">
        <span class="tag">${esc(opp.category)}</span>
        ${statusBadge(timing)}
        <span class="source-badge">${icon("shield")}${SOURCE_LABELS[opp.sourceType]}</span>
      </div>
      <h1>${esc(opp.title)}</h1>
      <p class="detail-provider">${esc(opp.provider)}</p>
      <div class="detail-actions">
        <a class="btn btn-primary ${canApply ? "" : "is-muted"}" href="${esc(opp.applyUrl)}" target="_blank" rel="noopener noreferrer">
          ${canApply ? "Apply on official website" : "Visit official website"}${icon("external")}<span class="sr-only">(opens in a new tab)</span>
        </a>
        ${saveButton(opp.id)}
      </div>
    </header>

    <div class="detail-layout">
      <div class="detail-main">
        <section class="block" aria-labelledby="about-title">
          <h2 id="about-title">What it is</h2>
          <p>${esc(opp.description)}</p>
          <div class="benefit-box">
            <p class="benefit-label">What you get</p>
            <p class="benefit-value">${esc(opp.benefit)}</p>
          </div>
          ${opp.highlights?.length ? `<ul class="bullets">${opp.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
        </section>

        <section class="block" aria-labelledby="fit-title">
          <div class="panel-head">
            <h2 id="fit-title">${match ? "How it fits your profile" : "Eligibility"}</h2>
            ${match ? `<div class="fit-summary">${match.score !== null ? `<span class="mono">${match.score}/100</span>` : ""}${outcomeBadge(match.outcome)}</div>` : ""}
          </div>
          ${!profile ? `<p class="muted"><a href="#/profile">Add your profile</a> to compare each rule with your details.</p>` : ""}
          ${match && match.passes.length ? `<h3 class="sub">Why this matches you</h3><ul class="reasons">${match.passes.map(checkLine).join("")}</ul>` : ""}
          ${eligibilityTable(match, opp)}
          <p class="hint">Profile match is a ranking aid calculated from the rules Avsar could compare. It is not an official decision.</p>
        </section>

        <section class="block caution" aria-labelledby="caution-title">
          <h2 id="caution-title">Check before applying</h2>
          <ul class="reasons">
            ${concerns.map(checkLine).join("")}
            ${manual.map((m) => `<li class="reason reason-unknown">${icon("alert")}<span>${esc(m)}</span></li>`).join("")}
            <li class="reason reason-unknown">${icon("alert")}<span>Final eligibility is decided by the provider's published rules. Read the official notice before submitting.</span></li>
          </ul>
        </section>
      </div>

      <aside class="detail-side">
        <section class="side-card" aria-labelledby="dates-title">
          <h2 id="dates-title">Dates</h2>
          <dl class="kv">
            <div><dt>Opens</dt><dd class="mono">${opp.openingDate ? esc(formatDate(opp.openingDate)) : "—"}</dd></div>
            <div><dt>Deadline</dt><dd class="mono">${esc(deadlineText(opp))}</dd></div>
            <div><dt>Status</dt><dd>${esc(timing.label)}</dd></div>
          </dl>
          ${opp.timingNote ? `<p class="hint">${esc(opp.timingNote)}</p>` : ""}
        </section>

        ${documentsBlock(opp)}

        <section class="side-card" aria-labelledby="track-title">
          <h2 id="track-title">Track this</h2>
          <label class="sr-only" for="track-status">Application status</label>
          <select id="track-status" data-track="${esc(opp.id)}">
            ${options([["", "Not tracking"], ...TRACK_STATUSES], tracked)}
          </select>
          <p class="hint">Shows up on your <a href="#/applications">application board</a>.</p>
        </section>

        <section class="side-card" aria-labelledby="src-title">
          <h2 id="src-title">Source</h2>
          <dl class="kv">
            <div><dt>Published by</dt><dd>${esc(opp.sourceName)}</dd></div>
            <div><dt>Reviewed</dt><dd class="mono">${esc(formatDate(APP.reviewedOn))}</dd></div>
          </dl>
          <a class="link-sm" href="${esc(opp.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(new URL(opp.sourceUrl).hostname)}${icon("external")}<span class="sr-only">(opens in a new tab)</span></a>
        </section>
      </aside>
    </div>`;
}

function setupDetail() {
  const list = document.querySelector("[data-docs]");
  if (list) {
    const oppId = list.dataset.docs;
    list.addEventListener("change", (event) => {
      const box = event.target.closest("[data-doc]");
      if (!box) return;
      setDocReady(oppId, box.dataset.doc, box.checked);
      const opp = findOpportunity(oppId);
      const state = getDocState(oppId);
      const ready = opp.documents.filter((d) => state[d]).length;
      document.getElementById("docs-count").textContent = `${ready}/${opp.documents.length} ready`;
      document.getElementById("docs-progress").value = Math.round((ready / opp.documents.length) * 100);
    });
  }

  const track = document.querySelector("[data-track]");
  if (track) {
    track.addEventListener("change", () => {
      setTrackStatus(track.dataset.track, track.value || null);
      showToast(track.value ? `Marked as "${track.value}".` : "Removed from your tracker.");
    });
  }
}
