// ClearSend — Webmail & LinkedIn Compose Coach Backfill Worker
const TARGET_URLS = [
  "https://mail.google.com/*",
  "https://outlook.live.com/*",
  "https://outlook.office.com/*",
  "https://www.linkedin.com/*"
];

async function backfillClearSend() {
  try {
    const tabs = await chrome.tabs.query({ url: TARGET_URLS });
    for (const tab of tabs) {
      if (!tab.id) continue;
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content/compose_coach.js"]
      }).catch(() => {});
    }
  } catch {
    // Ignore restricted tab query errors
  }
}

chrome.runtime.onInstalled.addListener(() => {
  backfillClearSend();
});

chrome.runtime.onStartup.addListener(() => {
  backfillClearSend();
});
