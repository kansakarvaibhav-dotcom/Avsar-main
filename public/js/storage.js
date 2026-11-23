// Everything Avsar remembers lives in this browser only (Web Storage API).
// Keys are versioned so the format can change later without breaking old data.

const STORAGE_KEYS = {
  profile: "avsar_profile_v1",
  saved: "avsar_saved_v1",
  docs: "avsar_docs_v1",
  tracking: "avsar_tracking_v1",
};
const SESSION_FILTERS_KEY = "avsar_filters";

const TRACK_STATUSES = ["Not started", "Preparing", "Ready to apply", "Applied"];

function readJSON(store, key, fallback, isValid) {
  try {
    const raw = store.getItem(key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch (error) {
    console.warn(`Avsar: ignoring unreadable data in "${key}"`, error);
    return fallback;
  }
}

function writeJSON(store, key, value) {
  try {
    store.setItem(key, JSON.stringify(value));
  } catch (error) {
    showToast("Your browser blocked saving. Private mode may be on.");
  }
}

const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/* Profile */
function getProfile() {
  return readJSON(localStorage, STORAGE_KEYS.profile, null, isPlainObject);
}
function saveProfile(profile) {
  writeJSON(localStorage, STORAGE_KEYS.profile, { ...profile, updatedOn: new Date().toISOString() });
}

/* Saved opportunities: an array of ids */
function getSavedIds() {
  const ids = readJSON(localStorage, STORAGE_KEYS.saved, [], Array.isArray);
  return ids.filter((id) => typeof id === "string");
}
function isSaved(id) {
  return getSavedIds().includes(id);
}
function toggleSaved(id) {
  const ids = getSavedIds();
  const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
  writeJSON(localStorage, STORAGE_KEYS.saved, next);
  return next.includes(id);
}

/* Document checklist: { [oppId]: { [docName]: true } } */
function getDocState(oppId) {
  const all = readJSON(localStorage, STORAGE_KEYS.docs, {}, isPlainObject);
  return isPlainObject(all[oppId]) ? all[oppId] : {};
}
function setDocReady(oppId, docName, ready) {
  const all = readJSON(localStorage, STORAGE_KEYS.docs, {}, isPlainObject);
  const docs = isPlainObject(all[oppId]) ? all[oppId] : {};
  if (ready) docs[docName] = true;
  else delete docs[docName];
  all[oppId] = docs;
  writeJSON(localStorage, STORAGE_KEYS.docs, all);
}
function resetDocs(oppId) {
  const all = readJSON(localStorage, STORAGE_KEYS.docs, {}, isPlainObject);
  delete all[oppId];
  writeJSON(localStorage, STORAGE_KEYS.docs, all);
}

/* Application tracker: { [oppId]: "Preparing" } */
function getTracking() {
  const all = readJSON(localStorage, STORAGE_KEYS.tracking, {}, isPlainObject);
  const clean = {};
  Object.entries(all).forEach(([id, status]) => {
    if (TRACK_STATUSES.includes(status)) clean[id] = status;
  });
  return clean;
}
function setTrackStatus(oppId, status) {
  const all = getTracking();
  if (status === null) delete all[oppId];
  else all[oppId] = status;
  writeJSON(localStorage, STORAGE_KEYS.tracking, all);
}

/* Explore filters only need to survive for this tab, so sessionStorage fits */
function getSessionFilters() {
  return readJSON(sessionStorage, SESSION_FILTERS_KEY, null, isPlainObject);
}
function setSessionFilters(filters) {
  writeJSON(sessionStorage, SESSION_FILTERS_KEY, filters);
}

function clearAllLocalData() {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  sessionStorage.removeItem(SESSION_FILTERS_KEY);
}
