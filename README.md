# ClearSend — Local Webmail Brevity & Tone Coach

> Flags walls of text, weak filler phrases, missing attachments, and unclear asks right inside webmail—100% locally.

**Manifest V3 (`v1.1.0`)** · Local-First · Zero Login · Zero Tracking

![ClearSend Preview](docs/preview.png)

## What It Can Do (Screenshots)

| 1. Email Polish Studio | 2. Live Diagnostic Warnings |
| :---: | :---: |
| ![1. Email Polish Studio](docs/01-overview.png)<br>_Subject line length checker and filler/attachment detector._ | ![2. Live Diagnostic Warnings](docs/02-action.png)<br>_Flags mobile subject truncation (>38 chars) and missing attachments._ |

| 3. One-Click Filler Trimming | 4. Domain Toggle |
| :---: | :---: |
| ![3. One-Click Filler Trimming](docs/03-controls.png)<br>_Removes wordy phrases cleanly while preserving your message intent._ | ![4. Domain Toggle](docs/04-result.png)<br>_Enable or disable inline compose nudges anytime._ |

## Overview
100% local writing coach inside Gmail, Outlook & LinkedIn flagging walls of text, fillers, passive voice, link safety, and missing attachments. Built using `Toolbar Action Popup, Content Script Page Integration, Background Service Worker` with `chrome.storage.local` persistence and zero external dependencies.

## Features
- Live dismissible compose-box brevity badge across Gmail, Outlook Web, and LinkedIn (strips Gmail & Outlook quoted replies/signatures and auto-hides when compose closes)
- Word-boundary filler & cliché detector plus passive-phrasing hints and 1-click Trim Fillers + Undo Trim in popup
- Scoped attachment detector checking active compose chips (never false-positives on toolbar buttons)
- Link Safety Check (flags promised-but-missing URLs and unencrypted `http://` links)
- 100% on-device privacy — emails never leave Chrome

## Reset & Data Controls
Dedicated recovery and reset actions are built into the UI so you can clear state cleanly at any point:

- `Undo Trim`
- `Clear Subject & Draft`
- `Reset`

## Permissions & Privacy
**Permissions declared in `manifest.json`:** `storage, scripting, tabs`

- **`storage`**: Persists user preferences, rules, and local data inside `chrome.storage` without external servers.
- **`scripting`**: Injects local styles or reader/helper scripts into pages when requested.
- **`tabs`**: Reads/manages open browser tabs, URLs, or titles only when performing user-initiated tab actions.

- **Host access (`https://mail.google.com/*, https://outlook.live.com/*, https://outlook.office.com/*, https://www.linkedin.com/*`)**: Used solely for local DOM integration without sending page data off-device.

All data stays inside your browser profile. See [PRIVACY.md](PRIVACY.md).

## Install Locally (Developer Mode)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/parthwagh9999/clearsend.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the cloned `clearsend` folder.

## Project Structure
```text
clearsend/
.gitignore
LICENSE.md
PRIVACY.md
README.md
background.js
manifest.json
content/
  compose_coach.js
docs/
  preview.png
  01-overview.png
  02-action.png
  03-controls.png
  04-result.png
icons/
  icon128.png
  icon16.png
  icon48.png
popup/
  popup.css
  popup.html
  popup.js
```

## License
Source-Available for **Personal, Non-Commercial Use Only**. See [LICENSE.md](LICENSE.md).
