# Urge Logger – Social Media Habit Breaker (Chrome Extension)

A minimal Chrome extension to log urges to check social media instead of actually opening it. Click the extension icon to open a tab with a big button and stats.

## Load in Chrome

1. Open `chrome://extensions/`.
2. Enable "Developer mode" (top-right).
3. Click "Load unpacked" and select the folder:
   - `/Users/eiker/Documents/code/some-habit-breaker`
4. Click the extension icon in the toolbar to open the logging page.

## Features

- One-click logging with timestamp
- Today / Week / Month / All-time counters
- 7-day sparkline trend
- Recent log list and last logged indicator
- Export to JSON and Clear data

## Files

- `manifest.json`: Manifest V3 config
- `background.js`: Opens the page on icon click
- `index.html`: Logging UI
- `page.js`: Storage, rendering, and stats
- `styles.css`: Clean, social-inspired theme

## Storage

Data is stored in `chrome.storage.local` under the key `urgeLogs` and is a list of `{ ts: number }` timestamps. All data is stored locally in your browser.

## Notes

- This is Manifest V3 and uses a service worker background script.
- All logic runs locally; there is no external tracking.