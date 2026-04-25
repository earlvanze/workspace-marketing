chrome.runtime.onInstalled.addListener(async () => {
  if (typeof ensureSeeded === 'function') {
    await ensureSeeded();
  } else {
    const existing = await chrome.storage.sync.get(['drafts', 'settings']);
    if (!existing.drafts) await chrome.storage.sync.set({ drafts: DEFAULT_DRAFTS });
    if (!existing.settings) await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
  }
});
