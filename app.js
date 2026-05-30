const STORAGE_KEY = "episode-log-entries-v1";
const THEME_KEY = "episode-log-theme-v1";
const EXPORT_KEY = "episode-log-last-export-v1";
const APP_VERSION = "1.0.0";

const significanceLabels = {
  1: "Minor",
  2: "Notable",
  3: "Meaningful",
  4: "Major",
  5: "Landmark"
};

const presets = [
  { title: "Therapy Session", category: "Health", significance: 4, tone: "Important", label: "Therapy", sub: "Health · major" },
  { title: "Family Gathering", category: "Family", significance: 3, tone: "Mixed", label: "Family Gathering", sub: "Family · meaningful" },
  { title: "Doctor Appointment", category: "Health", significance: 3, tone: "Important", label: "Doctor Appt", sub: "Health · important" },
  { title: "Job Interview", category: "Work", significance: 4, tone: "Important", label: "Job Interview", sub: "Work · major" },
  { title: "Social Event", category: "Other", significance: 3, tone: "Positive", label: "Social Event", sub: "Other · positive" },
  { title: "Relationship Episode", category: "Relationship", significance: 3, tone: "Mixed", label: "Relationship", sub: "Relationship · mixed" },
  { title: "Travel Day", category: "Other", significance: 3, tone: "Neutral", label: "Travel Day", sub: "Other · notable" },
  { title: "Milestone", category: "Family", significance: 5, tone: "Positive", label: "Milestone", sub: "Landmark" }
];

const els = {
  localDateLabel: document.getElementById("localDateLabel"),
  timezoneLabel: document.getElementById("timezoneLabel"),
  activityValue: document.getElementById("activityValue"),
  todayCount: document.getElementById("todayCount"),
  weekCount: document.getElementById("weekCount"),
  peopleCount: document.getElementById("peopleCount"),
  todaySignificance: document.getElementById("todaySignificance"),
  thresholdStatus: document.getElementById("thresholdStatus"),
  thresholdNote: document.getElementById("thresholdNote"),
  activityBar: document.getElementById("activityBar"),
  form: document.getElementById("entryForm"),
  entryId: document.getElementById("entryId"),
  title: document.getElementById("title"),
  startDate: document.getElementById("startDate"),
  endDate: document.getElementById("endDate"),
  startTime: document.getElementById("startTime"),
  endTime: document.getElementById("endTime"),
  significance: document.getElementById("significance"),
  tone: document.getElementById("tone"),
  people: document.getElementById("people"),
  location: document.getElementById("location"),
  note: document.getElementById("note"),
  resetBtn: document.getElementById("resetBtn"),
  presetGrid: document.getElementById("presetGrid"),
  categoryBreakdown: document.getElementById("categoryBreakdown"),
  toneBreakdown: document.getElementById("toneBreakdown"),
  dateFilter: document.getElementById("dateFilter"),
  entriesList: document.getElementById("entriesList"),
  entryTemplate: document.getElementById("entryTemplate"),
  entryCountLabel: document.getElementById("entryCountLabel"),
  exportBtn: document.getElementById("exportBtn"),
  importFile: document.getElementById("importFile"),
  clearAllBtn: document.getElementById("clearAllBtn"),
  themeToggle: document.getElementById("themeToggle"),
  lastExportLabel: document.getElementById("lastExportLabel")
};

let entries = loadEntries();
let selectedCategory = "Family";

initialize();

function initialize() {
  applyTheme();
  setDateTimeDefault();
  renderPresets();
  renderLastExport();
  renderAll();

  document.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => setCategory(button.dataset.category));
  });

  els.form.addEventListener("submit", handleSubmit);
  els.resetBtn.addEventListener("click", resetForm);
  els.dateFilter.addEventListener("change", renderAll);
  els.exportBtn.addEventListener("click", exportData);
  els.importFile.addEventListener("change", importData);
  els.clearAllBtn.addEventListener("click", clearAll);
  els.themeToggle.addEventListener("click", toggleTheme);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js").then((registration) => registration.update()).catch(console.error);
    });
  }
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not load entries", error);
    return [];
  }
}

function saveEntries() { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); }
function nowLocalDateKey() { return toLocalDateKey(new Date()); }
function toLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
function toLocalTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}
function localDateFromKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}
function formatDateLabel(key) {
  const date = localDateFromKey(key);
  return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(date);
}
function weekStartKey() {
  const date = new Date();
  const day = date.getDay();
  date.setDate(date.getDate() - day);
  date.setHours(0, 0, 0, 0);
  return toLocalDateKey(date);
}
function setDateTimeDefault() {
  const now = new Date();
  els.startDate.value = toLocalDateKey(now);
  els.endDate.value = "";
  els.startTime.value = toLocalTime(now);
  els.endTime.value = "";
}
function setCategory(category) {
  selectedCategory = category;
  document.querySelectorAll("[data-category]").forEach((button) => button.classList.toggle("selected", button.dataset.category === category));
}
function splitPeople(value) {
  return String(value || "").split(",").map((item) => item.trim()).filter(Boolean);
}
function createEntry(overrides = {}) {
  const now = new Date();
  const startDate = overrides.startDate || els.startDate.value || nowLocalDateKey();
  const endDate = overrides.endDate || els.endDate.value || startDate;
  const startTime = overrides.startTime ?? els.startTime.value ?? "";
  const endTime = overrides.endTime ?? els.endTime.value ?? "";
  const significance = Number(overrides.significance ?? els.significance.value) || 3;

  return {
    id: overrides.id || crypto.randomUUID(),
    startDate,
    endDate,
    startTime,
    endTime,
    dateKey: startDate,
    title: (overrides.title ?? els.title.value).trim() || "Untitled Episode",
    category: overrides.category || selectedCategory,
    significance,
    significanceLabel: significanceLabels[significance] || "Meaningful",
    tone: overrides.tone || els.tone.value || "Neutral",
    people: Array.isArray(overrides.people) ? overrides.people : splitPeople(overrides.people ?? els.people.value),
    location: (overrides.location ?? els.location.value).trim(),
    note: (overrides.note ?? els.note.value).trim(),
    createdAt: overrides.createdAt || now.toISOString(),
    updatedAt: now.toISOString(),
    localTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Local"
  };
}
function handleSubmit(event) {
  event.preventDefault();
  const existingId = els.entryId.value || null;
  const entry = createEntry({ id: existingId || undefined, createdAt: existingId ? entries.find(e => e.id === existingId)?.createdAt : undefined });
  if (existingId) {
    entries = entries.map((item) => item.id === existingId ? entry : item);
    showToast("Episode updated.");
  } else {
    entries.unshift(entry);
    showToast("Episode saved.");
  }
  saveEntries();
  resetForm();
  renderAll();
}
function addPreset(preset) {
  const entry = createEntry({ ...preset, startDate: nowLocalDateKey(), startTime: toLocalTime(new Date()) });
  entries.unshift(entry);
  saveEntries();
  renderAll();
  showToast(`${preset.label} saved.`);
}
function resetForm() {
  els.form.reset();
  els.entryId.value = "";
  els.title.value = "";
  els.people.value = "";
  els.location.value = "";
  els.note.value = "";
  els.significance.value = "3";
  els.tone.value = "Neutral";
  setCategory("Family");
  setDateTimeDefault();
}
function getEntriesForFilter() {
  const filter = els.dateFilter.value;
  if (filter === "today") return entries.filter((entry) => entry.startDate === nowLocalDateKey());
  if (filter === "week") return entries.filter((entry) => (entry.startDate || "") >= weekStartKey());
  return [...entries];
}
function getTodayEntries() { return entries.filter((entry) => entry.startDate === nowLocalDateKey()); }
function getWeekEntries() { return entries.filter((entry) => (entry.startDate || "") >= weekStartKey()); }
function summarize(list) {
  return list.reduce((acc, entry) => {
    acc.count += 1;
    acc.significance += Number(entry.significance || 0);
    (entry.people || []).forEach((person) => acc.people.add(person));
    return acc;
  }, { count: 0, significance: 0, people: new Set() });
}
function renderAll() {
  renderToday();
  renderBreakdowns();
  renderEntries();
}
function renderToday() {
  const todayKey = nowLocalDateKey();
  const today = getTodayEntries();
  const week = getWeekEntries();
  const totals = summarize(today);
  const weekTotals = summarize(week);

  els.localDateLabel.textContent = formatDateLabel(todayKey);
  els.timezoneLabel.textContent = `Day boundary uses this device’s local timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone || "Local"}`;
  els.todayCount.textContent = totals.count;
  els.weekCount.textContent = week.length;
  els.peopleCount.textContent = weekTotals.people.size;
  els.todaySignificance.textContent = totals.significance;
  els.activityValue.textContent = totals.count;
  els.activityBar.style.width = `${Math.min(100, (totals.significance / 12) * 100)}%`;

  const status = getThresholdStatus(totals.count, totals.significance);
  els.thresholdStatus.textContent = status.title;
  els.thresholdNote.textContent = status.note;
}
function getThresholdStatus(count, significance) {
  if (significance >= 10 || count >= 4) return { title: "Full Day", note: "Multiple significant episodes are shaping the day." };
  if (significance >= 5 || count >= 2) return { title: "Eventful", note: "Meaningful life events are present today." };
  if (significance >= 1 || count >= 1) return { title: "Notable", note: "At least one episode is worth preserving today." };
  return { title: "Quiet", note: "No episodes logged today." };
}
function renderPresets() {
  els.presetGrid.innerHTML = "";
  presets.forEach((preset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset-btn";
    button.innerHTML = `<strong>${escapeHTML(preset.label)}</strong><span>${escapeHTML(preset.sub)}</span>`;
    button.addEventListener("click", () => addPreset(preset));
    els.presetGrid.appendChild(button);
  });
}
function renderBreakdowns() {
  const week = getWeekEntries();
  renderBarList(els.categoryBreakdown, groupBy(week, "category"));
  renderBarList(els.toneBreakdown, groupBy(week, "tone"));
}
function groupBy(list, key) {
  const grouped = new Map();
  list.forEach((entry) => {
    const label = entry[key] || "Unknown";
    const current = grouped.get(label) || { label, count: 0, load: 0 };
    current.count += 1;
    current.load += Number(entry.significance || 1);
    grouped.set(label, current);
  });
  return [...grouped.values()].sort((a, b) => b.load - a.load);
}
function renderBarList(container, rows) {
  container.innerHTML = "";
  if (!rows.length) {
    container.innerHTML = `<div class="empty">No episodes yet.</div>`;
    return;
  }
  const max = Math.max(...rows.map((row) => row.load), 1);
  rows.slice(0, 8).forEach((row) => {
    const item = document.createElement("div");
    item.className = "bar-row";
    item.innerHTML = `
      <div class="bar-top"><strong>${escapeHTML(row.label)}</strong><span>${row.count} · ${Math.round(row.load)} sig</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, (row.load / max) * 100)}%"></div></div>
    `;
    container.appendChild(item);
  });
}
function renderEntries() {
  const list = getEntriesForFilter().sort((a, b) => {
    const aStamp = `${a.startDate || ""}T${a.startTime || "00:00"}`;
    const bStamp = `${b.startDate || ""}T${b.startTime || "00:00"}`;
    return bStamp.localeCompare(aStamp);
  });

  els.entriesList.innerHTML = "";
  const filterLabel = els.dateFilter.value === "all" ? "" : els.dateFilter.value === "week" ? " shown this week" : " today";
  els.entryCountLabel.textContent = `${list.length} ${list.length === 1 ? "episode" : "episodes"}${filterLabel}`;

  if (!list.length) {
    els.entriesList.innerHTML = `<div class="empty">No episodes logged for this view.</div>`;
    return;
  }

  list.forEach((entry) => {
    const node = els.entryTemplate.content.firstElementChild.cloneNode(true);
    const timeRange = [entry.startTime, entry.endTime].filter(Boolean).join("–");
    const dateRange = entry.endDate && entry.endDate !== entry.startDate ? `${entry.startDate}–${entry.endDate}` : entry.startDate;
    node.querySelector(".entry-title").textContent = `${entry.title} · ${entry.category}`;
    node.querySelector(".entry-meta").textContent = `${dateRange}${timeRange ? " " + timeRange : ""} · ${entry.tone} · ${entry.significanceLabel || "Meaningful"}${entry.location ? " · " + entry.location : ""}`;
    const note = node.querySelector(".entry-note");
    const people = entry.people?.length ? `People: ${entry.people.join(", ")}` : "";
    note.textContent = [people, entry.note].filter(Boolean).join(" — ");
    note.hidden = !note.textContent;
    node.querySelector(".score-pill").textContent = entry.significance || 3;
    node.querySelector(".edit-entry").addEventListener("click", () => editEntry(entry.id));
    node.querySelector(".duplicate-entry").addEventListener("click", () => duplicateEntry(entry.id));
    node.querySelector(".delete-entry").addEventListener("click", () => deleteEntry(entry.id));
    els.entriesList.appendChild(node);
  });
}
function editEntry(id) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) return;
  els.entryId.value = entry.id;
  els.title.value = entry.title || "";
  setCategory(entry.category || "Family");
  els.startDate.value = entry.startDate || nowLocalDateKey();
  els.endDate.value = entry.endDate && entry.endDate !== entry.startDate ? entry.endDate : "";
  els.startTime.value = entry.startTime || "";
  els.endTime.value = entry.endTime || "";
  els.significance.value = String(entry.significance || 3);
  els.tone.value = entry.tone || "Neutral";
  els.people.value = (entry.people || []).join(", ");
  els.location.value = entry.location || "";
  els.note.value = entry.note || "";
  document.querySelector(".quick-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}
function duplicateEntry(id) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) return;
  const clone = { ...entry, id: crypto.randomUUID(), startDate: nowLocalDateKey(), endDate: nowLocalDateKey(), startTime: toLocalTime(new Date()), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  entries.unshift(clone);
  saveEntries();
  renderAll();
  showToast("Episode duplicated for today.");
}
function deleteEntry(id) {
  entries = entries.filter((item) => item.id !== id);
  saveEntries();
  renderAll();
  showToast("Episode deleted.");
}
function exportData() {
  const exportedAt = new Date().toISOString();
  const lastExport = `${nowLocalDateKey()} ${toLocalTime(new Date())}`;
  const payload = {
    app: "Episode Log",
    version: APP_VERSION,
    exportedAt,
    localDateAtExport: nowLocalDateKey(),
    localTimeAtExport: toLocalTime(new Date()),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Local",
    entries
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `episode-log-export-${nowLocalDateKey()}.json`;
  link.click();
  URL.revokeObjectURL(url);
  localStorage.setItem(EXPORT_KEY, lastExport);
  renderLastExport();
  showToast(`Exported ${entries.length} episodes.`);
}
function importData(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const importedEntries = Array.isArray(parsed) ? parsed : parsed.entries;
      if (!Array.isArray(importedEntries)) throw new Error("No entries array found.");
      const existingIds = new Set(entries.map((entry) => entry.id));
      const added = [];
      importedEntries.forEach((item) => {
        const normalized = normalizeImportedEntry(item);
        if (!existingIds.has(normalized.id)) {
          added.push(normalized);
          existingIds.add(normalized.id);
        }
      });
      entries = [...added, ...entries];
      saveEntries();
      renderAll();
      showToast(`Import complete. Added ${added.length} episodes.`);
    } catch (error) {
      showToast("Import failed. Check JSON format.");
      console.error(error);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}
function normalizeImportedEntry(entry) {
  const significance = Number(entry.significance || 3);
  const startDate = entry.startDate || entry.dateKey || nowLocalDateKey();
  return {
    id: entry.id || crypto.randomUUID(),
    startDate,
    endDate: entry.endDate || startDate,
    startTime: entry.startTime || entry.time || "",
    endTime: entry.endTime || "",
    dateKey: startDate,
    title: entry.title || "Untitled Episode",
    category: entry.category || "Other",
    significance,
    significanceLabel: entry.significanceLabel || significanceLabels[significance] || "Meaningful",
    tone: entry.tone || "Neutral",
    people: Array.isArray(entry.people) ? entry.people : splitPeople(entry.people || ""),
    location: entry.location || "",
    note: entry.note || "",
    createdAt: entry.createdAt || new Date().toISOString(),
    updatedAt: entry.updatedAt || new Date().toISOString(),
    localTimezone: entry.localTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "Local"
  };
}
function clearAll() {
  const ok = confirm("Clear all Episode Log entries from this device?");
  if (!ok) return;
  entries = [];
  saveEntries();
  renderAll();
  showToast("All episodes cleared.");
}
function renderLastExport() {
  const last = localStorage.getItem(EXPORT_KEY);
  els.lastExportLabel.textContent = `Last export: ${last || "never"}`;
}
function applyTheme() {
  const theme = localStorage.getItem(THEME_KEY);
  document.body.classList.toggle("dark", theme === "dark");
  els.themeToggle.textContent = theme === "dark" ? "◐" : "☼";
}
function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  els.themeToggle.textContent = isDark ? "◐" : "☼";
}
function showToast(message) {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2200);
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  }[char]));
}
