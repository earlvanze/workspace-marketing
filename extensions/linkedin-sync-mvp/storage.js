const SYNC_KEYS = {
  drafts: 'drafts',
  settings: 'settings',
  storageVersion: 'storageVersion'
};

async function syncGet(keys) {
  return chrome.storage.sync.get(keys);
}

async function syncSet(obj) {
  return chrome.storage.sync.set(obj);
}

async function migrateDraftsIfNeeded() {
  const { drafts, storageVersion } = await syncGet([SYNC_KEYS.drafts, SYNC_KEYS.storageVersion]);

  if (!drafts || !Array.isArray(drafts) || drafts.length === 0) {
    await syncSet({
      [SYNC_KEYS.drafts]: DEFAULT_DRAFTS,
      [SYNC_KEYS.storageVersion]: STORAGE_VERSION
    });
    return;
  }

  if ((storageVersion || 1) < 2) {
    const nextDrafts = drafts
      .filter(d => d.id !== 'aops-li-001')
      .map(d => d.id === 'aops-li-002'
        ? { ...d, status: 'skipped', updatedAt: new Date().toISOString() }
        : d
      );

    await syncSet({
      [SYNC_KEYS.drafts]: nextDrafts,
      [SYNC_KEYS.storageVersion]: 2
    });
    return;
  }
}

async function ensureSeeded() {
  const { drafts, settings } = await syncGet([SYNC_KEYS.drafts, SYNC_KEYS.settings]);
  if (!drafts || !Array.isArray(drafts) || drafts.length === 0) {
    await syncSet({ [SYNC_KEYS.drafts]: DEFAULT_DRAFTS });
  }
  if (!settings || typeof settings !== 'object') {
    await syncSet({ [SYNC_KEYS.settings]: DEFAULT_SETTINGS });
  }
  await migrateDraftsIfNeeded();
}

async function getDrafts() {
  await ensureSeeded();
  const { drafts } = await syncGet([SYNC_KEYS.drafts]);
  return drafts || [];
}

async function saveDrafts(drafts) {
  await syncSet({ [SYNC_KEYS.drafts]: drafts });
}

async function getSettings() {
  await ensureSeeded();
  const { settings } = await syncGet([SYNC_KEYS.settings]);
  return settings || DEFAULT_SETTINGS;
}

async function saveSettings(settings) {
  await syncSet({ [SYNC_KEYS.settings]: settings });
}

async function markDraftPosted(draftId) {
  const drafts = await getDrafts();
  const next = drafts.map(d => d.id === draftId ? { ...d, status: 'posted', updatedAt: new Date().toISOString() } : d);
  await saveDrafts(next);
  return next.find(d => d.id === draftId);
}

async function getNextQueuedDraft() {
  const drafts = await getDrafts();
  return drafts.find(d => d.status === 'queued') || drafts[0] || null;
}
