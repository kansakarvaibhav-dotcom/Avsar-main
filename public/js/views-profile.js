// Four-step profile form with client-side validation.

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
  "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];
const EDUCATION_LEVELS = ["Class 12", "Diploma", "Undergraduate", "Postgraduate", "PhD", "Graduate (not studying)"];
const COURSES = ["Engineering / Technology", "Natural & Basic Sciences", "Commerce", "Arts & Humanities", "Medical & Health", "Management", "Law", "Other"];
const STUDY_MODES = ["Full-time", "Part-time / distance", "Not studying"];
const SKILL_OPTIONS = ["Python", "JavaScript", "HTML/CSS", "Data analysis", "Design", "Marketing", "Communication"];
const INTEREST_OPTIONS = ["Technology", "Research", "Business", "Finance", "Design", "Government", "Social impact"];
const GOALS = ["Software developer", "Data scientist", "Government job", "Researcher", "Entrepreneur", "Designer", "Not sure yet"];

const NAME_PATTERN = /^[A-Za-z][A-Za-z .'-]{1,49}$/;
const MARKS_PATTERN = /^(100(\.0{1,2})?|\d{1,2}(\.\d{1,2})?)$/;

const SAMPLE_PROFILE = {
  name: "Simran", age: "20", gender: "Female", state: "Punjab", city: "Phagwara",
  educationLevel: "Undergraduate", course: "Engineering / Technology", year: "3", studyMode: "Full-time",
  aicte: "yes", marks12: "86", income: "2.5-4.5", category: "", disability: "",
  skills: ["Python", "JavaScript", "HTML/CSS"], interests: ["Technology", "Research"], goal: "Software developer",
};

const PROFILE_STEPS = ["About you", "Education", "Background", "Skills & goals"];

function options(list, selected, placeholder) {
  const first = placeholder !== undefined ? `<option value="">${esc(placeholder)}</option>` : "";
  return first + list.map((item) => {
    const [value, label] = Array.isArray(item) ? item : [item, item];
    return `<option value="${esc(value)}" ${String(selected) === String(value) ? "selected" : ""}>${esc(label)}</option>`;
  }).join("");
}

function field(id, label, control, hint = "") {
  return `<div class="field" data-field="${id}">
    <label for="${id}">${label}</label>
    ${control}
    ${hint ? `<p class="hint" id="${id}-hint">${hint}</p>` : ""}
    <p class="error" id="${id}-error" aria-live="polite"></p>
  </div>`;
}

function chipGroup(name, legend, list, selected) {
  return `<fieldset class="chips">
    <legend>${legend}</legend>
    <div class="chip-row">
      ${list.map((item) => `<label class="chip">
        <input type="checkbox" name="${name}" value="${esc(item)}" ${selected.includes(item) ? "checked" : ""}>
        <span>${esc(item)}</span>
      </label>`).join("")}
    </div>
  </fieldset>`;
}

function renderProfile() {
  const p = getProfile() || {};
  const incomeOptions = Object.entries(INCOME_BANDS).map(([k, v]) => [k, v.label]);
  const editing = Boolean(getProfile());

  return `
    <section class="page-head narrow">
      <p class="eyebrow">${editing ? "Edit profile" : "Step 1 of using Avsar"}</p>
      <h1>${editing ? "Your profile" : "Tell us a bit about you"}</h1>
      <p class="muted">We only use this to check listings against their rules. It never leaves this browser.</p>
    </section>

    <form id="profile-form" class="profile-form narrow" novalidate>
      <ol class="stepper" aria-label="Profile progress">
        ${PROFILE_STEPS.map((s, i) => `<li data-step-dot="${i}"><span class="mono">${i + 1}</span>${s}</li>`).join("")}
      </ol>

      <fieldset class="form-step" data-step="0">
        <legend class="step-legend">About you</legend>
        <div class="grid-2">
          ${field("name", "First name <span class=\"opt\">(optional)</span>", `<input id="name" name="name" type="text" autocomplete="given-name" maxlength="50" value="${esc(p.name)}">`, "Used only to greet you on the dashboard.")}
          ${field("age", "Age", `<input id="age" name="age" type="number" inputmode="numeric" min="15" max="40" required value="${esc(p.age)}">`)}
          ${field("gender", "Gender <span class=\"opt\">(optional)</span>", `<select id="gender" name="gender">${options(["Female", "Male", "Other", ["prefer-not", "Prefer not to say"]], p.gender, "Select")}</select>`, "Some scholarships are only for girls.")}
          ${field("state", "State / UT", `<select id="state" name="state" required>${options(STATES, p.state, "Select your state")}</select>`)}
          ${field("city", "City or town <span class=\"opt\">(optional)</span>", `<input id="city" name="city" type="text" autocomplete="address-level2" maxlength="50" value="${esc(p.city)}">`)}
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="locate">${icon("pin")}Detect my state</button>
        <p class="hint" id="locate-status" aria-live="polite"></p>
      </fieldset>

      <fieldset class="form-step" data-step="1" hidden>
        <legend class="step-legend">Education</legend>
        <div class="grid-2">
          ${field("educationLevel", "Current level", `<select id="educationLevel" name="educationLevel" required>${options(EDUCATION_LEVELS, p.educationLevel, "Select")}</select>`)}
          ${field("course", "Stream", `<select id="course" name="course" required>${options(COURSES, p.course, "Select")}</select>`)}
          ${field("year", "Current year of study", `<select id="year" name="year">${options([["1", "1st year"], ["2", "2nd year"], ["3", "3rd year"], ["4", "4th year"], ["5", "5th year"]], p.year, "Not applicable")}</select>`)}
          ${field("studyMode", "How you study", `<select id="studyMode" name="studyMode" required>${options(STUDY_MODES, p.studyMode, "Select")}</select>`)}
          ${field("aicte", "Is your course AICTE-approved?", `<select id="aicte" name="aicte">${options([["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]], p.aicte, "Select")}</select>`, "Most B.Tech, diploma, MBA and MCA courses are.")}
          ${field("marks12", "Class 12 marks (%) <span class=\"opt\">(optional)</span>", `<input id="marks12" name="marks12" type="text" inputmode="decimal" maxlength="6" value="${esc(p.marks12)}">`)}
        </div>
      </fieldset>

      <fieldset class="form-step" data-step="2" hidden>
        <legend class="step-legend">Background</legend>
        <p class="muted small">These decide eligibility for many government schemes. Skip any you'd rather not share — those checks will show as "needs information".</p>
        <div class="grid-2">
          ${field("income", "Annual family income <span class=\"opt\">(optional)</span>", `<select id="income" name="income">${options([...incomeOptions, ["prefer-not", "Prefer not to say"]], p.income, "Select")}</select>`)}
          ${field("category", "Social category <span class=\"opt\">(optional)</span>", `<select id="category" name="category">${options(["General", "EWS", "OBC", "SC", "ST", ["prefer-not", "Prefer not to say"]], p.category, "Select")}</select>`)}
          ${field("disability", "Disability of 40% or more <span class=\"opt\">(optional)</span>", `<select id="disability" name="disability">${options([["no", "No"], ["yes", "Yes"], ["prefer-not", "Prefer not to say"]], p.disability, "Select")}</select>`)}
        </div>
      </fieldset>

      <fieldset class="form-step" data-step="3" hidden>
        <legend class="step-legend">Skills & goals</legend>
        ${chipGroup("skills", "Skills you have", SKILL_OPTIONS, p.skills || [])}
        ${chipGroup("interests", "What you're interested in", INTEREST_OPTIONS, p.interests || [])}
        <div class="grid-2">
          ${field("goal", "Career goal", `<select id="goal" name="goal">${options(GOALS, p.goal, "Select")}</select>`)}
        </div>
      </fieldset>

      <div class="form-nav">
        <button type="button" class="btn btn-ghost" data-action="step-back">Back</button>
        <button type="button" class="btn btn-link" data-action="sample-profile">Fill a sample profile</button>
        <button type="button" class="btn btn-primary" data-action="step-next">Next</button>
        <button type="submit" class="btn btn-primary" hidden>Save profile</button>
      </div>
    </form>`;
}

function readProfileForm(form) {
  const data = new FormData(form);
  const profile = {};
  ["name", "age", "gender", "state", "city", "educationLevel", "course", "year", "studyMode", "aicte", "marks12", "income", "category", "disability", "goal"]
    .forEach((key) => { profile[key] = String(data.get(key) || "").trim(); });
  profile.skills = data.getAll("skills");
  profile.interests = data.getAll("interests");
  return profile;
}

// Returns { fieldId: message } for the given step.
function validateStep(step, p) {
  const errors = {};
  if (step === 0) {
    if (p.name && !NAME_PATTERN.test(p.name)) errors.name = "Use letters only (2–50 characters).";
    const age = Number(p.age);
    if (!p.age) errors.age = "Enter your age.";
    else if (!Number.isInteger(age) || age < 15 || age > 40) errors.age = "Enter a whole number between 15 and 40.";
    if (!p.state) errors.state = "Choose your state or union territory.";
    if (p.city && !NAME_PATTERN.test(p.city)) errors.city = "Use letters and spaces only.";
  }
  if (step === 1) {
    if (!p.educationLevel) errors.educationLevel = "Choose your current level.";
    if (!p.course) errors.course = "Choose your stream.";
    if (!p.studyMode) errors.studyMode = "Choose how you study.";
    if (p.marks12 && !MARKS_PATTERN.test(p.marks12)) errors.marks12 = "Enter a percentage from 0 to 100, e.g. 82.5";
  }
  return errors;
}

function showErrors(form, errors) {
  form.querySelectorAll(".field").forEach((wrap) => {
    const id = wrap.dataset.field;
    const input = form.querySelector(`#${id}`);
    const message = errors[id] || "";
    wrap.querySelector(".error").textContent = message;
    input.setAttribute("aria-invalid", message ? "true" : "false");
    const described = [message ? `${id}-error` : "", wrap.querySelector(".hint") ? `${id}-hint` : ""].filter(Boolean).join(" ");
    if (described) input.setAttribute("aria-describedby", described);
  });
  const first = Object.keys(errors)[0];
  if (first) form.querySelector(`#${first}`).focus();
}

function setupProfileForm() {
  const form = document.getElementById("profile-form");
  if (!form) return;
  let step = 0;
  const last = PROFILE_STEPS.length - 1;

  const showStep = (n) => {
    step = n;
    form.querySelectorAll(".form-step").forEach((fs) => { fs.hidden = Number(fs.dataset.step) !== n; });
    form.querySelectorAll("[data-step-dot]").forEach((li) => {
      const i = Number(li.dataset.stepDot);
      li.classList.toggle("is-current", i === n);
      li.classList.toggle("is-done", i < n);
      if (i === n) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
    form.querySelector('[data-action="step-back"]').disabled = n === 0;
    form.querySelector('[data-action="step-next"]').hidden = n === last;
    form.querySelector('[type="submit"]').hidden = n !== last;
  };

  const tryAdvance = () => {
    const errors = validateStep(step, readProfileForm(form));
    showErrors(form, errors);
    if (Object.keys(errors).length) return false;
    showStep(step + 1);
    form.querySelector(`[data-step="${step}"] input, [data-step="${step}"] select`)?.focus();
    return true;
  };

  form.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "step-next") tryAdvance();
    if (action === "step-back" && step > 0) showStep(step - 1);
    if (action === "sample-profile") fillProfileForm(form, SAMPLE_PROFILE);
    if (action === "locate") detectState(form);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const profile = readProfileForm(form);
    for (let s = 0; s < PROFILE_STEPS.length; s++) {
      const errors = validateStep(s, profile);
      if (Object.keys(errors).length) {
        showStep(s);
        showErrors(form, errors);
        return;
      }
    }
    saveProfile(profile);
    updateHeader();
    showToast("Profile saved. Here's what fits you.");
    location.hash = "#/explore";
  });

  showStep(0);
}

function fillProfileForm(form, values) {
  Object.entries(values).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      form.querySelectorAll(`input[name="${key}"]`).forEach((box) => { box.checked = value.includes(box.value); });
    } else if (form.elements[key]) {
      form.elements[key].value = value;
    }
  });
  showErrors(form, {});
  showToast("Sample profile filled in — review it and press Next.");
}

// Geolocation API + a free reverse-geocoding lookup to pre-select the state.
function detectState(form) {
  const status = document.getElementById("locate-status");
  if (!("geolocation" in navigator)) {
    status.textContent = "Your browser doesn't support location. Please pick your state from the list.";
    return;
  }
  status.textContent = "Asking your browser for location…";
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try {
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=en`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(response.status);
      const place = await response.json();
      const state = STATES.find((s) => s.toLowerCase() === String(place.principalSubdivision || "").toLowerCase());
      if (!state) {
        status.textContent = "Couldn't match your location to an Indian state. Please choose it from the list.";
        return;
      }
      form.elements.state.value = state;
      if (place.city && !form.elements.city.value) form.elements.city.value = place.city;
      status.textContent = `Set to ${state}. Change it if that's wrong.`;
    } catch {
      status.textContent = "Location lookup failed. Please choose your state from the list.";
    }
  }, () => {
    status.textContent = "Location permission was denied. Please choose your state from the list.";
  }, { timeout: 10000 });
}
