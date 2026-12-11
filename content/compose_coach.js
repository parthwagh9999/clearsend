// ClearSend — 100% Local Webmail & Messaging Compose Coach
(() => {
  if (window.__clearSendLoaded) return;
  window.__clearSendLoaded = true;

  const FILLERS = [
    ["just wanted to touch base", "following up"],
    ["sorry to bother you", "(drop apology)"],
    ["in order to", "to"],
    ["at this point in time", "now"],
    ["please do not hesitate to", "feel free to"],
    ["per my last email", "as noted earlier"],
    ["as per our conversation", "as discussed"],
    ["to be honest", "(cut filler)"],
    ["kindly advise", "please confirm"],
    ["circling back", "following up"],
    ["going forward", "next"],
    ["actually", "(cut filler)"],
    ["basically", "(cut filler)"],
    ["very unique", "unique"]
  ].map(([phrase, rep]) => ({
    phrase,
    rep,
    re: new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i")
  }));

  let pillHost = null;
  let activeBox = null;
  let dismissedBox = null;
  let enabled = true;
  let timer = null;
  let domObserver = null;

  chrome.storage.local.get("csEnabled", ({ csEnabled }) => {
    if (typeof csEnabled === "boolean") enabled = csEnabled;
  });

  chrome.storage.onChanged.addListener((c) => {
    if (typeof c.csEnabled?.newValue === "boolean") {
      enabled = c.csEnabled.newValue;
      if (!enabled) removePill();
    }
  });

  function removePill() {
    pillHost?.remove();
    pillHost = null;
    domObserver?.disconnect();
    domObserver = null;
  }

  function extractComposeContent(el) {
    const clone = el.cloneNode(true);
    clone.querySelectorAll(
      '.gmail_quote, blockquote, .gmail_signature, #divRplyFwdMsg, #appendonsend, #Signature, [id*="Signature"]'
    ).forEach((q) => q.remove());
    const hrefs = [...clone.querySelectorAll("a[href]")].map((a) => a.getAttribute("href") || "");
    const text = (clone.innerText || "").trim();
    return { text, hrefs };
  }

  function hasAttachment(box) {
    const dialog = box.closest('[role="dialog"], .M9, .aDh, [data-app-part="MailCompose"]');
    if (!dialog) return false;
    return Boolean(
      dialog.querySelector('[aria-label*="Remove attachment" i], .vI, [data-testid="attachment"], [data-testid="AttachmentPreview"], .aQH')
    );
  }

  function analyzeEmail(text, hrefs, box) {
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const sec = Math.max(5, Math.round((words / 225) * 60));
    const hits = FILLERS.filter((f) => f.re.test(text));
    const mentionsAttach = /\b(attach(ed|ment|ing)|enclosed|see attached)\b/i.test(text) && !hasAttachment(box);
    const hasAsk = /\?|please let me know|could you|can you|confirm by/i.test(text);
    const hasPassive = /\b(?:was|were|is|are|been|be)\s+[a-z]{3,}(?:ed|en)\b/i.test(text);

    const hasInlineUrl = /\bhttps?:\/\/[^\s]+|\bwww\.[^\s]+/i.test(text) || hrefs.some((h) => /^https?:\/\//i.test(h));
    const promisesLink = /\b(see (?:the )?link|here is the link|check the link|linked (?:here|below|above)|link below|at this url)\b/i.test(text);
    const missingLink = promisesLink && !hasInlineUrl;
    const insecureLinks = [
      ...(text.match(/\bhttp:\/\/[^\s]+/gi) || []),
      ...hrefs.filter((h) => /^http:\/\//i.test(h))
    ].filter((u) => !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(u));

    return {
      words,
      sec,
      hits,
      mentionsAttach,
      hasAsk,
      hasPassive,
      missingLink,
      hasInsecureHttp: insecureLinks.length > 0
    };
  }

  function startDetachWatcher() {
    if (domObserver || !document.body) return;
    domObserver = new MutationObserver(() => {
      if (activeBox && (!document.contains(activeBox) || activeBox.offsetParent === null)) {
        activeBox = null;
        removePill();
      }
    });
    domObserver.observe(document.body, { childList: true, subtree: true });
  }

  function renderPill(res) {
    if (!pillHost) {
      pillHost = document.createElement("div");
      pillHost.attachShadow({ mode: "open" });
      document.documentElement.appendChild(pillHost);
      startDetachWatcher();
    }

    const status = res.words > 180 || res.mentionsAttach || res.missingLink || res.hasInsecureHttp ? "#F59E0B" : "#10B981";
    const hints = [];
    if (res.mentionsAttach) hints.push("📎 Check attachment!");
    if (res.missingLink) hints.push("🔗 Link promised but none found");
    if (res.hasInsecureHttp) hints.push("⚠️ Unencrypted http:// link");
    if (res.words > 40 && !res.hasAsk) hints.push("❓ Clear next step?");
    if (res.hits.length) hints.push(`✂️ ${res.hits.length} filler(s): "${res.hits[0].phrase}"`);
    if (res.hasPassive && hints.length < 3) hints.push("💡 Passive phrasing");

    const sh = pillHost.shadowRoot;
    sh.innerHTML = `<style>
      .p{position:fixed;bottom:16px;right:16px;z-index:2147483647;background:#0F172A;color:#F8FAFC;
        font:600 12px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;padding:8px 12px 8px 14px;border-radius:14px;
        box-shadow:0 12px 32px rgba(0,0,0,0.32);border-left:4px solid ${status};max-width:320px;}
      .top{display:flex;align-items:center;justify-content:space-between;gap:10px;}
      .x{border:none;background:rgba(255,255,255,0.14);color:#F8FAFC;width:18px;height:18px;border-radius:50%;
        cursor:pointer;font-size:12px;line-height:1;display:grid;place-items:center;padding:0;flex-shrink:0;}
      .x:hover{background:rgba(255,255,255,0.28);}
      .h{font-size:11px;color:#FBBF24;margin-top:3px;}
      .ok{font-size:11px;color:#34D399;margin-top:2px;}
    </style><div class="p">
      <div class="top"><span id="stat"></span><button type="button" class="x" id="closeBtn" title="Dismiss">×</button></div>
      <div id="hintBox"></div>
    </div>`;

    sh.getElementById("stat").textContent = `ClearSend · ${res.words} words (~${res.sec}s read)`;
    const hintBox = sh.getElementById("hintBox");
    if (hints.length) {
      hintBox.className = "h";
      hintBox.textContent = hints.join(" · ");
    } else {
      hintBox.className = "ok";
      hintBox.textContent = "Crisp & clear ✓";
    }
    sh.getElementById("closeBtn").addEventListener("click", () => {
      dismissedBox = activeBox;
      removePill();
    });
  }

  document.addEventListener("input", (e) => {
    if (!enabled) return;
    const box = e.target?.closest?.('[role="textbox"][contenteditable="true"], [contenteditable="true"][aria-label*="Message" i]');
    if (!box) return;
    if (box !== activeBox) dismissedBox = null;
    activeBox = box;
    if (dismissedBox === box) return;

    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!document.contains(box)) {
        removePill();
        return;
      }
      const { text, hrefs } = extractComposeContent(box);
      if (text.length < 15) {
        removePill();
        return;
      }
      renderPill(analyzeEmail(text, hrefs, box));
    }, 320);
  }, true);

  document.addEventListener("focusout", () => {
    setTimeout(() => {
      if (activeBox && (!document.contains(activeBox) || activeBox.offsetParent === null)) {
        activeBox = null;
        removePill();
      }
    }, 250);
  }, true);
})();
