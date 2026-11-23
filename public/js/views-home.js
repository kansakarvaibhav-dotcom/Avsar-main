// Landing page.

function upcomingDeadlines(limit) {
  return APP.opportunities
    .map((opp) => ({ opp, timing: getTiming(opp) }))
    .filter(({ timing }) => timing.key === "open" || timing.key === "closing")
    .filter(({ opp }) => opp.deadline)
    .sort((a, b) => a.opp.deadline.localeCompare(b.opp.deadline))
    .slice(0, limit);
}

function deadlineRow({ opp, timing }) {
  const date = parseISODate(opp.deadline);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-IN", { month: "short" });
  return `
    <li>
      <a class="deadline-row" href="#/opportunity/${encodeURIComponent(opp.id)}">
        <span class="deadline-date" aria-hidden="true"><b>${day}</b>${esc(month)}</span>
        <span class="deadline-body">
          <span class="deadline-title">${esc(opp.title)}</span>
          <span class="deadline-sub">Closes ${esc(formatDate(opp.deadline))} · ${timing.daysLeft === 0 ? "today" : pluralise(timing.daysLeft, "day") + " left"}</span>
        </span>
        ${icon("arrow-right", "deadline-arrow")}
      </a>
    </li>`;
}

function renderHome() {
  const profile = getProfile();
  const deadlines = upcomingDeadlines(5);
  const sources = [...new Set(APP.opportunities.map((o) => o.sourceName))];
  const primaryHref = profile ? "#/explore" : "#/profile";

  const categoryLinks = CATEGORIES.map((c) => {
    const count = APP.opportunities.filter((o) => o.category === c.key).length;
    if (!count) return "";
    return `<li><a class="cat-link" href="#/explore?category=${encodeURIComponent(c.key)}">
      <span>${esc(c.label)}</span><span class="cat-count">${count}</span></a></li>`;
  }).join("");

  const steps = [
    ["Discover", "Tell us your course, year, state and income band once."],
    ["Understand", "Each listing shows what you meet and what you don't."],
    ["Verify", "Every listing links to the official source, not a copy."],
    ["Prepare", "Tick off documents as you collect them."],
    ["Apply", "Go straight to the real application page."],
    ["Track", "Move each application along until it's done."],
  ];

  return `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow">For college students in India</p>
        <h1 id="hero-title">Scholarships, internships and schemes — sorted by what you actually qualify for.</h1>
        <p class="hero-lede">
          Most students hear about the PM-USP scholarship or AICTE Pragati a week after it closes.
          Avsar puts the real deadlines, income limits and document lists in one place and checks them against your profile.
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="${primaryHref}">${profile ? "See my matches" : "Find my opportunities"}</a>
          <a class="btn btn-ghost" href="#/explore">Browse all ${APP.opportunities.length} listings</a>
        </div>
        <p class="hero-meta">${sources.length} official sources · details reviewed ${esc(formatDate(APP.reviewedOn))}</p>
      </div>

      <aside class="deadline-panel" aria-labelledby="deadline-title">
        <div class="panel-head">
          <h2 id="deadline-title">Closing next</h2>
          <a href="#/explore?sort=deadline" class="link-sm">All deadlines</a>
        </div>
        ${deadlines.length
          ? `<ol class="deadline-list">${deadlines.map(deadlineRow).join("")}</ol>`
          : `<p class="panel-empty">No fixed deadlines are open right now. Rolling programmes are always listed in Explore.</p>`}
      </aside>
    </section>

    <section class="band problem" aria-labelledby="problem-title">
      <h2 id="problem-title">Students don't lack opportunities.</h2>
      <p>They lack a clear way to find the right ones, understand the fine print and act before the deadline. NSP, AICTE, UGC, state portals and company sites each publish their own rules in their own format.</p>
    </section>

    <section class="section" aria-labelledby="how-title">
      <div class="section-head">
        <h2 id="how-title">How Avsar works</h2>
      </div>
      <ol class="steps">
        ${steps.map(([title, text], i) => `
          <li class="step">
            <span class="step-num mono">0${i + 1}</span>
            <h3>${title}</h3>
            <p>${text}</p>
          </li>`).join("")}
      </ol>
    </section>

    <section class="section" aria-labelledby="cat-title">
      <div class="section-head">
        <h2 id="cat-title">Browse by type</h2>
        <p>Every listing below is a real programme with a link to its official page.</p>
      </div>
      <ul class="cat-grid">${categoryLinks}</ul>
    </section>

    <section class="section split" aria-labelledby="diff-title">
      <div>
        <h2 id="diff-title">What's different here</h2>
        <p class="muted">Avsar doesn't scrape a thousand listings. It keeps a short, checked list and is honest about what it can't confirm.</p>
      </div>
      <dl class="diff-list">
        <div><dt>Matched to you</dt><dd>A profile match out of 100 based on your education, state, income and skills — with every rule shown.</dd></div>
        <div><dt>Plain-language eligibility</dt><dd>"Family income up to ₹4.5 lakh" instead of a 30-page PDF.</dd></div>
        <div><dt>Honest about gaps</dt><dd>If we can't confirm something (like your Class 12 percentile), it's marked "check before applying", not quietly passed.</dd></div>
        <div><dt>Document readiness</dt><dd>A checklist per listing so you aren't hunting for an income certificate on the last day.</dd></div>
        <div><dt>Application tracker</dt><dd>Drag listings from "Preparing" to "Applied" and see what's next on your dashboard.</dd></div>
      </dl>
    </section>

    <section class="section" aria-labelledby="src-title">
      <div class="section-head">
        <h2 id="src-title">Where the listings come from</h2>
      </div>
      <ul class="source-list">${sources.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      <p class="trust-note">${icon("shield")}
        <span>Details were summarised from each official site on ${esc(formatDate(APP.reviewedOn))}. Amounts and dates change every cycle and the provider's published rules always win — open the official link before you apply.</span>
      </p>
    </section>

    <section class="cta-band" aria-labelledby="cta-title">
      <h2 id="cta-title">Takes about two minutes.</h2>
      <p>No sign-up, no Aadhaar number. Your answers stay in this browser.</p>
      <a class="btn btn-light" href="#/profile">${profile ? "Update my profile" : "Create my profile"}</a>
    </section>`;
}
