const $ = (id) => document.getElementById(id);

const FILLERS = [
  ["just wanted to touch base", "following up"],
  ["sorry to bother you", ""],
  ["in order to", "to"],
  ["at this point in time", "now"],
  ["please do not hesitate to", "feel free to"],
  ["per my last email", "as noted earlier"],
  ["as per our conversation", "as discussed"],
  ["to be honest", ""],
  ["kindly advise", "please confirm"],
  ["circling back", "following up"],
  ["going forward", "next"],
  ["for your information", "FYI"],
  ["actually", ""],
  ["basically", ""],
  ["very unique", "unique"]
].map(([phrase, rep]) => ({
  phrase,
  rep,
  re: new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi")
}));

let preTrimDraft = null;

function toast(m) {
  const t = $("toast");
  if (!t) return;
  t.textContent = m;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1600);
}

chrome.storage.local.get("csEnabled", ({ csEnabled = true }) => {
  $("enToggle").checked = csEnabled;
});
$("enToggle").addEventListener("change", (e) => chrome.storage.local.set({ csEnabled: e.target.checked }));

function updateSubjectPreview() {
  const v = $("subInp").value.trim();
  $("subPrev").textContent = !v ? "Preview appears here..." : v.length > 38 ? v.slice(0, 38) + "…" : v + " ✓";
}

$("subInp").addEventListener("input", updateSubjectPreview);

function coachDraft() {
  const text = ($("draftInp").value || "").trim();
  if (!text) {
    $("coachOut").textContent = "Paste a draft above for instant local coaching.";
    return;
  }
  const words = text.split(/\s+/).filter(Boolean).length;
  const sec = Math.max(5, Math.round((words / 225) * 60));
  const hits = FILLERS.filter((f) => {
    f.re.lastIndex = 0;
    return f.re.test(text);
  });

  const notes = [];
  if (/\b(attach(ed|ment|ing)|enclosed|see attached)\b/i.test(text)) notes.push("📎 Remember attachment");
  const hasUrl = /\bhttps?:\/\/[^\s]+|\bwww\.[^\s]+/i.test(text);
  const promisesLink = /\b(see (?:the )?link|here is the link|check the link|linked (?:here|below|above)|link below|at this url)\b/i.test(text);
  if (promisesLink && !hasUrl) notes.push("🔗 Missing link?");
  const httpLinks = (text.match(/\bhttp:\/\/[^\s]+/gi) || []).filter((u) => !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(u));
  if (httpLinks.length) notes.push("⚠️ Unencrypted http:// link");
  if (words > 40 && !/\?|please let me know|could you|can you|confirm by/i.test(text)) notes.push("❓ Add clear ask");
  if (hits.length) notes.push(`✂️ ${hits.length} filler(s): "${hits[0].phrase}"`);
  if (/\b(?:was|were|is|are|been|be)\s+[a-z]{3,}(?:ed|en)\b/i.test(text)) notes.push("💡 Passive phrasing");

  $("coachOut").textContent = `${words}w (~${sec}s) · ${notes.length ? notes.join(" · ") : "Crisp & clear ✓"}`;
}

$("draftInp").addEventListener("input", coachDraft);

$("trimBtn").addEventListener("click", () => {
  const original = $("draftInp").value;
  if (!original.trim()) return;
  preTrimDraft = original;
  $("undoTrimBtn").hidden = false;

  let t = original;
  for (const f of FILLERS) {
    t = t.replace(f.re, f.rep);
  }
  t = t
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/(^|[.!?]\s+)[,;:\s]+/g, "$1")
    .replace(/(^|[.!?]\s+)([a-z])/g, (_m, p1, ch) => p1 + ch.toUpperCase())
    .trim();

  $("draftInp").value = t;
  coachDraft();
  toast("Trimmed fillers");
});

$("undoTrimBtn").addEventListener("click", () => {
  if (preTrimDraft === null) return;
  $("draftInp").value = preTrimDraft;
  preTrimDraft = null;
  $("undoTrimBtn").hidden = true;
  coachDraft();
  toast("Restored original draft");
});

$("clearBtn").addEventListener("click", () => {
  $("subInp").value = "";
  $("draftInp").value = "";
  preTrimDraft = null;
  $("undoTrimBtn").hidden = true;
  updateSubjectPreview();
  coachDraft();
  toast("Cleared subject & draft");
});

$("resetBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ csEnabled: true });
  $("enToggle").checked = true;
  $("subInp").value = "";
  $("draftInp").value = "";
  preTrimDraft = null;
  $("undoTrimBtn").hidden = true;
  updateSubjectPreview();
  coachDraft();
  toast("Reset to defaults");
});
