// Landing page.

const CATEGORY_NOTES = {
  Scholarship: "Merit and need-based money for your fees",
  Internship: "Paid and unpaid work while you study",
  "Government Scheme": "Central and state support programmes",
  Skills: "Free courses and certifications",
  Job: "Entry-level roles and job portals",
  Apprenticeship: "Learn on the job with a stipend",
  Fellowship: "Research funding for PG and PhD",
  Competition: "Hackathons and national challenges",
};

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

function deadlineCard({ opp, timing }) {
  const date = parseISODate(opp.deadline);
  const day = date.getDate();
  const month = date.toLocaleDateString("en-IN", { month: "short" });
  const left = timing.daysLeft === 0 ? "Closes today" : `${pluralise(timing.daysLeft, "day")} left`;
  const urgent = timing.key === "closing";
  return `
    <li>
      <a class="dl-card${urgent ? " is-urgent" : ""}" href="#/opportunity/${encodeURIComponent(opp.id)}">
        <span class="dl-top">
          <span class="dl-date" aria-hidden="true"><b>${day}</b>${esc(month)}</span>
          <span class="tag">${esc(opp.category)}</span>
        </span>
        <span class="dl-title">${esc(opp.title)}</span>
        <span class="dl-provider">${esc(opp.provider)}</span>
        <span class="dl-foot">
          <span class="dl-left">${icon("calendar")}${esc(left)}<span class="sr-only">, closes ${esc(formatDate(opp.deadline))}</span></span>
          ${icon("arrow-right", "dl-arrow")}
        </span>
      </a>
    </li>`;
}

function renderHome() {
  const profile = getProfile();
  const deadlines = upcomingDeadlines(5);
  const sources = [...new Set(APP.opportunities.map((o) => o.sourceName))];
  const primaryHref = profile ? "#/explore" : "#/profile";
  const openNow = APP.opportunities.filter((o) => ["open", "closing"].includes(getTiming(o).key)).length;
  const closingWeek = APP.opportunities.filter((o) => getTiming(o).key === "closing").length;

  const categoryLinks = CATEGORIES.map((c) => {
    const count = APP.opportunities.filter((o) => o.category === c.key).length;
    if (!count) return "";
    return `<li><a class="cat-link" href="#/explore?category=${encodeURIComponent(c.key)}">
      <span class="cat-text"><span class="cat-name">${esc(c.label)}</span><span class="cat-note">${esc(CATEGORY_NOTES[c.key] || "")}</span></span>
      <span class="cat-count">${count}</span></a></li>`;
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
        <h1 id="hero-title">Scholarships, internships and schemes, <span class="hero-em">sorted by what you actually qualify for.</span></h1>
        <p class="hero-lede">
          Most students hear about the PM-USP scholarship or AICTE Pragati a week after it closes.
          Avsar puts the real deadlines, income limits and document lists in one place and checks them against your profile.
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" href="${primaryHref}">${profile ? "See my matches" : "Find my opportunities"} ${icon("arrow-right")}</a>
          <a class="btn btn-ghost btn-lg" href="#/explore">Browse all ${APP.opportunities.length} listings</a>
        </div>
      </div>

      <dl class="hero-stats" aria-label="Avsar at a glance">
        <div><dt>Listings checked</dt><dd class="mono">${APP.opportunities.length}</dd></div>
        <div><dt>Open right now</dt><dd class="mono">${openNow}</dd></div>
        <div><dt>Closing this week</dt><dd class="mono${closingWeek ? " is-warn" : ""}">${closingWeek}</dd></div>
        <div><dt>Official sources</dt><dd class="mono">${sources.length}</dd></div>
        <p class="hero-meta">Details reviewed ${esc(formatDate(APP.reviewedOn))}</p>
      </dl>
    </section>

    <section class="section deadlines" aria-labelledby="deadline-title">
      <div class="section-head row-head">
        <div>
          <h2 id="deadline-title">Closing next</h2>
          <p>Fixed deadlines that are still open, earliest first.</p>
        </div>
        <a href="#/explore?sort=deadline" class="link-sm">All deadlines ${icon("arrow-right")}</a>
      </div>
      ${deadlines.length
        ? `<ol class="dl-row">${deadlines.map(deadlineCard).join("")}</ol>`
        : `<p class="panel-empty">No fixed deadlines are open right now. Rolling programmes are always listed in Explore.</p>`}
    </section>

    <section class="section" aria-labelledby="cat-title">
      <div class="section-head">
        <h2 id="cat-title">Browse by type</h2>
        <p>Every listing is a real programme with a link to its official page.</p>
      </div>
      <ul class="cat-grid">${categoryLinks}</ul>
    </section>

    <section class="section problem" aria-labelledby="problem-title">
      <div class="problem-inner">
        <h2 id="problem-title">Students don't lack opportunities.</h2>
        <p>They lack a clear way to find the right ones, understand the fine print and act before the deadline. NSP, AICTE, UGC, state portals and company sites each publish their own rules in their own format.</p>
      </div>
    </section>

    <section class="section" aria-labelledby="how-title">
      <div class="section-head">
        <h2 id="how-title">How Avsar works</h2>
        <p>Six steps from "what can I apply for?" to "submitted".</p>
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

    <section class="section split" aria-labelledby="diff-title">
      <div>
        <h2 id="diff-title">What's different here</h2>
        <p class="muted">Avsar doesn't scrape a thousand listings. It keeps a short, checked list and is honest about what it can't confirm.</p>
      </div>
      <dl class="diff-list">
        <div><dt>Matched to you</dt><dd>A profile match out of 100 based on your education, state, income and skills, with every rule shown.</dd></div>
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
      <ul class="source-list">${sources.map((s) => `<li>${icon("shield")}${esc(s)}</li>`).join("")}</ul>
      <p class="trust-note">${icon("alert")}
        <span>Details were summarised from each official site on ${esc(formatDate(APP.reviewedOn))}. Amounts and dates change every cycle and the provider's published rules always win, so open the official link before you apply.</span>
      </p>
    </section>

    <section class="cta-band" aria-labelledby="cta-title">
      <h2 id="cta-title">Takes about two minutes.</h2>
      <p>No sign-up, no Aadhaar number. Your answers stay in this browser.</p>
      <a class="btn btn-light btn-lg" href="#/profile">${profile ? "Update my profile" : "Create my profile"}</a>
    </section>`;
}
