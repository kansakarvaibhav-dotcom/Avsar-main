// Rule-based matching. No guessing: if the profile is missing something a
// listing asks for, that check is marked "unknown" — never counted as a pass.

// Points per group, out of 100. Change them here and the whole app follows.
const MATCH_WEIGHTS = {
  education: 20,
  course: 15,
  location: 15,
  income: 15,
  personal: 15,
  skills: 10,
  interests: 10,
};

// Upper limit of each income band in the profile form.
const INCOME_BANDS = {
  "upto-2.5": { max: 250000, label: "Up to ₹2.5 lakh" },
  "2.5-4.5": { max: 450000, label: "₹2.5 – 4.5 lakh" },
  "4.5-8": { max: 800000, label: "₹4.5 – 8 lakh" },
  "8-15": { max: 1500000, label: "₹8 – 15 lakh" },
  "above-15": { max: Infinity, label: "Above ₹15 lakh" },
};

const GOAL_TO_INTERESTS = {
  "Software developer": ["Technology"],
  "Data scientist": ["Technology", "Research"],
  "Government job": ["Government"],
  Entrepreneur: ["Business"],
  Researcher: ["Research"],
  Designer: ["Design"],
};

const hasValue = (v) => v !== undefined && v !== null && v !== "";
const yearLabel = (y) => (Number(y) ? `Year ${y}` : "");

function lakh(amount) {
  return `₹${(amount / 100000).toLocaleString("en-IN")} lakh`;
}

// Builds one row for the eligibility table.
function makeCheck(group, requirement, yours, status, messages, hard = true) {
  return { group, requirement, yours: yours || "Not in profile", status, message: messages[status], hard };
}

function buildChecks(opp, p) {
  const e = opp.eligibility || {};
  const checks = [];

  if (e.education) {
    const ok = e.education.includes(p.educationLevel);
    checks.push(makeCheck("education", `Level: ${e.education.join(", ")}`, p.educationLevel,
      !hasValue(p.educationLevel) ? "unknown" : ok ? "pass" : "fail", {
        pass: "Your education level is one of the listed levels.",
        fail: `This is listed for ${e.education.join(" / ")} students; your profile says ${p.educationLevel}.`,
        unknown: "Add your education level to check this.",
      }));
  }

  if (e.years) {
    const yearText = e.years.map(yearLabel).join(" or ");
    const year = Number(p.year);
    checks.push(makeCheck("education", `Current year: ${yearText}`, yearLabel(p.year),
      !year ? "unknown" : e.years.includes(year) ? "pass" : "fail", {
        pass: "Your current year of study is included.",
        fail: `Listed for ${yearText} students; your profile says year ${year}.`,
        unknown: "Add your current year of study to check this.",
      }));
  }

  if (e.courses) {
    const ok = e.courses.includes(p.course);
    checks.push(makeCheck("course", `Stream: ${e.courses.join(", ")}`, p.course,
      !hasValue(p.course) ? "unknown" : ok ? "pass" : "fail", {
        pass: "Your course stream matches the listed field.",
        fail: `Only for ${e.courses.join(" / ")}; your stream is ${p.course}.`,
        unknown: "Add your course stream to check this.",
      }));
  }

  if (e.states) {
    const short = e.states.length > 3 ? `${e.states.length} listed states` : e.states.join(", ");
    checks.push(makeCheck("location", `State: ${short}`, p.state,
      !hasValue(p.state) ? "unknown" : e.states.includes(p.state) ? "pass" : "fail", {
        pass: `Your state (${p.state}) is covered.`,
        fail: `Only open to students from ${short}.`,
        unknown: "Add your state to check this.",
      }));
  }

  if (e.maxIncome) {
    const band = INCOME_BANDS[p.income];
    checks.push(makeCheck("income", `Family income up to ${lakh(e.maxIncome)}`, band && band.label,
      !band ? "unknown" : band.max <= e.maxIncome ? "pass" : "fail", {
        pass: "Your family income band is within the limit.",
        fail: `The income limit is ${lakh(e.maxIncome)} a year; your band is higher.`,
        unknown: "The income requirement can't be confirmed — your profile doesn't include income.",
      }));
  }

  if (e.minAge || e.maxAge) {
    const range = e.minAge && e.maxAge ? `${e.minAge}–${e.maxAge} years` : e.minAge ? `${e.minAge}+ years` : `Up to ${e.maxAge} years`;
    const age = Number(p.age);
    const ok = age && (!e.minAge || age >= e.minAge) && (!e.maxAge || age <= e.maxAge);
    checks.push(makeCheck("personal", `Age: ${range}`, age ? `${age} years` : "",
      !age ? "unknown" : ok ? "pass" : "fail", {
        pass: "Your age is within the listed range.",
        fail: `The age range is ${range}; you are ${age}.`,
        unknown: "Add your age to check the age limit.",
      }));
  }

  if (e.gender) {
    const known = ["Female", "Male", "Other"].includes(p.gender);
    checks.push(makeCheck("personal", `Gender: ${e.gender} students`, known ? p.gender : "",
      !known ? "unknown" : p.gender === e.gender ? "pass" : "fail", {
        pass: `This is reserved for ${e.gender.toLowerCase()} students, which matches your profile.`,
        fail: `This scheme is only for ${e.gender.toLowerCase()} students.`,
        unknown: `Reserved for ${e.gender.toLowerCase()} students — you chose not to share gender.`,
      }));
  }

  if (e.category) {
    const known = ["General", "OBC", "SC", "ST", "EWS"].includes(p.category);
    checks.push(makeCheck("personal", `Category: ${e.category.join(", ")}`, known ? p.category : "",
      !known ? "unknown" : e.category.includes(p.category) ? "pass" : "fail", {
        pass: "Your social category is covered by this scheme.",
        fail: `This scheme is only for ${e.category.join(" / ")} students.`,
        unknown: `Reserved for ${e.category.join(" / ")} students — category not shared in your profile.`,
      }));
  }

  if (e.disability) {
    const known = p.disability === "yes" || p.disability === "no";
    checks.push(makeCheck("personal", "Disability of 40% or more", known ? (p.disability === "yes" ? "Yes" : "No") : "",
      !known ? "unknown" : p.disability === "yes" ? "pass" : "fail", {
        pass: "You indicated a disability of 40% or more.",
        fail: "This scheme is for students with a disability of 40% or more.",
        unknown: "This needs a disability certificate (40%+) — not shared in your profile.",
      }));
  }

  if (e.aicte) {
    const known = p.aicte === "yes" || p.aicte === "no";
    checks.push(makeCheck("personal", "AICTE-approved institute & course", known ? (p.aicte === "yes" ? "Yes" : "No") : "Not sure",
      !known ? "unknown" : p.aicte === "yes" ? "pass" : "fail", {
        pass: "Your course is AICTE-approved.",
        fail: "Only AICTE-approved institutes and courses are covered.",
        unknown: "Check with your college office whether your course is AICTE-approved.",
      }));
  }

  if (e.studyMode) {
    const ok = e.studyMode.includes(p.studyMode);
    const note = e.studyModeNote;
    let status = !hasValue(p.studyMode) ? "unknown" : ok ? "pass" : "fail";
    if (status === "fail" && note && Number(p.year) >= 3) status = "unknown";
    checks.push(makeCheck("personal", `Study mode: ${e.studyMode.join(" / ")}`, p.studyMode, status, {
      pass: "Your mode of study fits the listed requirement.",
      fail: note || `Listed for ${e.studyMode.join(" / ").toLowerCase()} students only.`,
      unknown: note || "Add how you study (full-time, part-time) to check this.",
    }));
  }

  // Soft signals: they raise or lower the score, but never disqualify you.
  if (opp.skills && opp.skills.length) {
    const mine = p.skills || [];
    const overlap = opp.skills.filter((s) => mine.includes(s));
    const check = makeCheck("skills", `Useful skills: ${opp.skills.join(", ")}`, mine.join(", "),
      overlap.length ? "pass" : "miss", {
        pass: `Your skills (${overlap.join(", ")}) are relevant here.`,
        miss: "None of your listed skills are mentioned — not a requirement, just a signal.",
      }, false);
    check.partial = overlap.length ? Math.min(1, overlap.length / Math.min(opp.skills.length, 3)) : 0;
    checks.push(check);
  }

  if (opp.interests && opp.interests.length) {
    const mine = [...(p.interests || []), ...(GOAL_TO_INTERESTS[p.goal] || [])];
    const overlap = opp.interests.filter((i) => mine.includes(i));
    checks.push(makeCheck("interests", `Fits: ${opp.interests.join(", ")}`, mine.length ? [...new Set(mine)].join(", ") : "",
      overlap.length ? "pass" : "miss", {
        pass: "This lines up with your interests and career goal.",
        miss: "Doesn't directly line up with your stated interests.",
      }, false));
  }

  return checks;
}

// Returns score (0–100 or null), outcome and every check behind it.
function evaluateMatch(opp, profile) {
  if (!profile) return null;

  const checks = buildChecks(opp, profile);
  let earned = 0;
  let possible = 0;

  Object.keys(MATCH_WEIGHTS).forEach((group) => {
    const groupChecks = checks.filter((c) => c.group === group);
    if (!groupChecks.length) return;
    const share = MATCH_WEIGHTS[group] / groupChecks.length;
    groupChecks.forEach((c) => {
      possible += share;
      if (c.status === "pass") earned += share * (c.partial ?? 1);
    });
  });

  const hard = checks.filter((c) => c.hard);
  const manual = opp.manualChecks || [];
  let outcome = "meets";
  if (hard.some((c) => c.status === "fail")) outcome = "no";
  else if (hard.some((c) => c.status === "unknown") || manual.length) outcome = "potential";

  return {
    score: possible ? Math.round((earned / possible) * 100) : null,
    outcome,
    checks,
    passes: checks.filter((c) => c.status === "pass"),
    concerns: checks.filter((c) => c.status === "fail" || c.status === "unknown"),
  };
}

const OUTCOME_LABELS = {
  meets: "Meets listed criteria",
  potential: "Potential match",
  no: "Doesn't match listed criteria",
};
