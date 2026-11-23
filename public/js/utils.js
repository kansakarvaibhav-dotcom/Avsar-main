// Small helpers shared by every other script.

const CLOSING_SOON_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

// Escape text before putting it inside an HTML template string.
function esc(value) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(value ?? "").replace(/[&<>"']/g, (ch) => map[ch]);
}

function icon(name, extraClass = "") {
  return `<svg class="icon ${extraClass}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

// "2026-11-30" -> Date at local midnight. Returns null for missing/invalid dates.
function parseISODate(iso) {
  if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 ? date : null;
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatDate(iso) {
  const date = parseISODate(iso);
  if (!date) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function formatINR(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN");
}

// Works out whether an opportunity is upcoming, open, closing soon or closed
// using the visitor's own device date.
function getTiming(opp) {
  const today = startOfToday();

  if (opp.timing === "rolling") return { key: "open", label: "Open · rolling", tone: "ok", daysLeft: null };
  if (opp.timing === "not-announced") return { key: "tba", label: "Dates not announced", tone: "neutral", daysLeft: null };
  if (opp.timing === "paused") return { key: "paused", label: "Not accepting now", tone: "muted", daysLeft: null };

  const opening = parseISODate(opp.openingDate);
  const deadline = parseISODate(opp.deadline);

  if (!deadline) return { key: "tba", label: "Deadline not provided", tone: "neutral", daysLeft: null };
  if (opening && opening > today) {
    return { key: "upcoming", label: `Opens ${formatDate(opp.openingDate)}`, tone: "neutral", daysLeft: null };
  }

  const daysLeft = Math.round((deadline - today) / DAY_MS);
  if (daysLeft < 0) return { key: "closed", label: "Closed", tone: "muted", daysLeft: null };
  if (daysLeft === 0) return { key: "closing", label: "Closes today", tone: "warn", daysLeft };
  if (daysLeft <= CLOSING_SOON_DAYS) {
    return { key: "closing", label: `Closing soon · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left`, tone: "warn", daysLeft };
  }
  return { key: "open", label: `Open · ${daysLeft} days left`, tone: "ok", daysLeft };
}

function pluralise(count, word, plural = word + "s") {
  return `${count} ${count === 1 ? word : plural}`;
}

let toastTimer;
function showToast(message) {
  const region = document.getElementById("toast");
  region.textContent = message;
  region.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => region.classList.remove("is-visible"), 2800);
}
