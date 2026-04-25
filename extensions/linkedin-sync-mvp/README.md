# OpenClaw LinkedIn Sync Poster (MVP)

Brave/Chrome MV3 extension for LinkedIn posting with synced drafts via `chrome.storage.sync`.

## Features
- Preloaded aops.studio LinkedIn drafts
- Insert Draft
- Insert + Post
- Next Queued Draft
- Mark posted after publish
- Import/Export JSON
- Sync drafts/settings across machines via Brave Sync / Chrome Sync

## Install in Brave
1. Open `brave://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder: `extensions/linkedin-sync-mvp`

## Sync
- Uses `chrome.storage.sync`
- Install the same extension on another Brave machine in the same Brave Sync chain
- Drafts/settings should sync automatically

## Usage
1. Open LinkedIn feed in Brave
2. Open the extension popup
3. Choose a draft
4. Click **Insert Draft** or **Insert + Post**

## Notes
- Auto-post is off by default
- LinkedIn DOM can change; selectors may need updates
- This MVP is intentionally browser-native and non-headless


## New in current patch
- Floating in-page control panel on LinkedIn
- Debug toggle with live status messages
- Better progress visibility during compose/open/fill/post steps

### Troubleshooting
If popup says nothing or seems stuck:
1. Reload the extension in `brave://extensions`
2. Refresh LinkedIn
3. Use the floating panel at bottom-right:
   - **Open Composer**
   - **Fill Current Draft**
   - **Toggle Debug**
4. Open DevTools console to inspect logs prefixed with `[OpenClaw LinkedIn]`
