// Focus existing stats tab or open a new one
async function openOrFocusStats() {
  const exactUrl = chrome.runtime.getURL('index.html');
  const pattern = `${exactUrl}*`;
  const tabs = await chrome.tabs.query({ url: [exactUrl, pattern] });
  if (tabs && tabs.length > 0) {
    // Prefer the most recently accessed tab
    const target = tabs.slice().sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0];
    await chrome.tabs.update(target.id, { active: true });
    if (target.windowId !== undefined) {
      await chrome.windows.update(target.windowId, { focused: true });
    }
    return;
  }
  await chrome.tabs.create({ url: exactUrl });
}

// Also support clicking the toolbar icon (when popup not used)
chrome.action.onClicked.addListener(openOrFocusStats);

// Listen for messages (optional future use)
chrome.runtime.onMessage.addListener((msg) => {
  if (msg === 'open-stats') openOrFocusStats();
});

