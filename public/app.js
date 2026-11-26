const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
let notices = [];
let activeNoticeId = null;

function toast(message) {
  const el = $("#toast"); el.textContent = message; el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3000);
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function showView(name) {
  $$(".view").forEach(v => v.classList.toggle("active", v.id === `view-${name}`));
  $$(".nav-item").forEach(b => b.classList.toggle("active", b.dataset.view === name));
  const titles = { overview:"Your notice command centre", upload:"Scan and understand a notice", notices:"Your notice library", deadlines:"Deadline overview", conflicts:"Date overlap checker" };
  $("#page-title").textContent = titles[name] || "NoticeLens AI";
  if (name === "notices" || name === "deadlines" || name === "conflicts" || name === "overview") loadNotices();
}
$$("[data-view]").forEach(b => b.addEventListener("click", () => showView(b.dataset.view)));
$$("[data-go]").forEach(b => b.addEventListener("click", () => showView(b.dataset.go)));
$("#top-upload").addEventListener("click", () => showView("upload"));

async function api(url, options = {}) {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
async function checkHealth() {
  try {
    const health = await api("/api/health");
    $("#ai-status").textContent = health.aiConfigured ? "Grok API ready" : "API key not configured";
  } catch { $("#ai-status").textContent = "Server unavailable"; }
}
function renderNoticeRow(n) {
  const id = n._id || "";
  return `<article class="notice-row"><div><h4>${escapeHtml(n.title)}</h4><p>${escapeHtml(n.summary || "No summary")}</p><div style="margin-top:8px"><span class="pill">${escapeHtml(n.category || "Notice")}</span></div></div><div>${id ? `<button class="secondary" data-ask="${id}" data-title="${escapeHtml(n.title)}">Ask this notice</button>` : ""}</div></article>`;
}
function bindAskButtons() {
  $$("[data-ask]").forEach(btn => btn.addEventListener("click", () => {
    activeNoticeId = btn.dataset.ask; $("#modal-title").textContent = btn.dataset.title;
    $("#ask-answer").innerHTML = ""; $("#ask-modal").classList.add("open");
  }));
}
async function loadNotices() {
  try {
    const data = await api("/api/notices");
    notices = data.notices || [];
    $("#stat-notices").textContent = notices.length;
    const dates = notices.flatMap(n => n.importantDates || []).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.date));
    $("#stat-deadlines").textContent = dates.length;
    $("#stat-actions").textContent = notices.reduce((sum, n) => sum + (n.actionItems || []).length, 0);
    $("#recent-notices").innerHTML = notices.length ? notices.slice(0, 3).map(renderNoticeRow).join("") : "No notices saved yet. Scan a notice to get started.";
    $("#all-notices").innerHTML = notices.length ? notices.map(renderNoticeRow).join("") : "No saved notices yet. Connect MongoDB and scan your first notice.";
    $("#deadline-list").innerHTML = dates.length ? dates.map(d => `<div class="deadline-item"><div class="date-chip">${escapeHtml(d.date.slice(8,10))}<small>${escapeHtml(d.date.slice(5,7))}/${escapeHtml(d.date.slice(0,4))}</small></div><div><b>${escapeHtml(d.label || "Important date")}</b><p>${escapeHtml(d.date)}</p></div></div>`).join("") : "No dated items found in saved notices.";
    bindAskButtons();
  } catch (err) { toast(err.message); }
}
$("#notice-search").addEventListener("input", e => {
  const term = e.target.value.toLowerCase();
  const filtered = notices.filter(n => `${n.title} ${n.category} ${n.summary}`.toLowerCase().includes(term));
  $("#all-notices").innerHTML = filtered.length ? filtered.map(renderNoticeRow).join("") : "No matching notices.";
  bindAskButtons();
});
$("#notice-file").addEventListener("change", e => {
  $("#file-picked").textContent = e.target.files[0]?.name || "No file selected";
});
$("#upload-form").addEventListener("submit", async e => {
  e.preventDefault();
  const file = $("#notice-file").files[0];
  if (!file) return toast("Choose a notice first.");
  const button = $("#analyze-button"); button.disabled = true; button.textContent = "Analyzing notice…";
  $("#analysis-result").innerHTML = "";
  const form = new FormData(); form.append("notice", file);
  try {
    const data = await api("/api/notices/analyze", { method:"POST", body:form });
    renderAnalysis(data);
    toast(data.duplicate ? "This notice looks like a duplicate." : "Notice analysis complete.");
    loadNotices();
  } catch (err) {
    $("#analysis-result").innerHTML = `<div class="result-card"><b>Could not analyze notice</b><p>${escapeHtml(err.message)}</p></div>`;
  } finally { button.disabled = false; button.textContent = "✦ Analyze with Grok AI"; }
});
function list(items) { return items?.length ? `<ul>${items.map(x => `<li>${escapeHtml(typeof x === "string" ? x : `${x.label}: ${x.date}`)}</li>`).join("")}</ul>` : "<p>Not specified</p>"; }
function renderAnalysis(data) {
  const n = data.notice;
  $("#analysis-result").innerHTML = `<div class="result-card"><span class="pill">${escapeHtml(n.category)}</span><h3>${escapeHtml(n.title)}</h3><p>${escapeHtml(n.summary)}</p>
  <div class="result-grid">
    <div class="result-box"><h4>Important dates</h4>${list(n.importantDates?.map(d => `${d.label}: ${d.date}`))}</div>
    <div class="result-box"><h4>Eligibility</h4>${list(n.eligibility)}</div>
    <div class="result-box"><h4>Required documents</h4>${list(n.requiredDocuments)}</div>
    <div class="result-box"><h4>Action items</h4>${list(n.actionItems)}</div>
    <div class="result-box"><h4>Fee</h4><p>${escapeHtml(n.fee)}</p></div>
    <div class="result-box"><h4>Location</h4><p>${escapeHtml(n.location)}</p></div>
  </div>
  <p class="fine-print">${data.databaseSaved ? "Saved to your MongoDB notice library." : "Not saved: connect MongoDB to keep notice history."} ${data.duplicate ? "A similar notice already exists." : ""}</p>
  <div class="result-actions"><button class="secondary" id="copy-summary">Copy summary</button><button class="secondary" id="relevance-check" ${data.noticeId ? "" : "disabled"}>Check student relevance</button></div><div id="relevance-result"></div></div>`;
  $("#copy-summary").addEventListener("click", async () => {
    await navigator.clipboard.writeText(`${n.title}\n${n.summary}\nDates: ${(n.importantDates || []).map(d => `${d.label}: ${d.date}`).join(", ")}\nActions: ${(n.actionItems || []).join("; ")}`);
    toast("Summary copied.");
  });
  $("#relevance-check").addEventListener("click", async () => {
    const profile = prompt("Enter course, branch, semester/year (example: B.Tech CSE, 3rd year):");
    if (!profile || !data.noticeId) return;
    $("#relevance-result").textContent = "Checking relevance…";
    try {
      const result = await api(`/api/notices/${data.noticeId}/relevance`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({profile}) });
      $("#relevance-result").innerHTML = `<div class="answer-box">${escapeHtml(result.result)}</div>`;
    } catch (err) { $("#relevance-result").textContent = err.message; }
  });
}
$("#ask-form").addEventListener("submit", async e => {
  e.preventDefault(); const question = $("#ask-question").value.trim(); if (!question || !activeNoticeId) return;
  $("#ask-answer").textContent = "Grok is checking the notice…";
  try {
    const data = await api(`/api/notices/${activeNoticeId}/ask`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({question}) });
    $("#ask-answer").innerHTML = `<div class="answer-box">${escapeHtml(data.answer)}</div>`;
  } catch (err) { $("#ask-answer").textContent = err.message; }
});
$("#close-modal").addEventListener("click", () => $("#ask-modal").classList.remove("open"));
$("#ask-modal").addEventListener("click", e => { if (e.target.id === "ask-modal") e.currentTarget.classList.remove("open"); });

async function loadConflicts() {
  try {
    const data = await api("/api/notices/conflicts");
    $("#conflict-list").innerHTML = data.conflicts?.length ? data.conflicts.map(c => `<article class="notice-row"><div><h4>${escapeHtml(c.first)} <span style="color:#aaa">↔</span> ${escapeHtml(c.second)}</h4><p>Shared date(s): ${c.sharedDates.map(escapeHtml).join(", ")}</p></div><span class="pill">Review dates</span></article>`).join("") : "No shared calendar dates found between saved notices.";
  } catch (err) { $("#conflict-list").textContent = err.message; }
}
const originalShowView = showView;
$$("[data-view]").forEach(b => b.addEventListener("click", () => { if (b.dataset.view === "conflicts") loadConflicts(); }));
checkHealth(); loadNotices();
