const draftSelect = document.getElementById('draftSelect');
const draftPreview = document.getElementById('draftPreview');
const autoPostEl = document.getElementById('autoPost');
const markPostedEl = document.getElementById('markPostedAfterPublish');
const statusEl = document.getElementById('status');

function setStatus(msg) { statusEl.textContent = msg || ''; }

async function render() {
  const drafts = await getDrafts();
  const settings = await getSettings();
  draftSelect.innerHTML = drafts.map(d => `<option value="${d.id}">${d.title} [${d.status}]</option>`).join('');
  autoPostEl.checked = !!settings.autoPost;
  markPostedEl.checked = !!settings.markPostedAfterPublish;
  updatePreview();
}

async function updatePreview() {
  const drafts = await getDrafts();
  const draft = drafts.find(d => d.id === draftSelect.value) || drafts.find(d => d.status === 'queued') || drafts[0];
  if (draft) {
    draftSelect.value = draft.id;
    draftPreview.value = draft.content;
  }
}

async function saveCurrentDraftEdit() {
  const drafts = await getDrafts();
  const idx = drafts.findIndex(d => d.id === draftSelect.value);
  if (idx >= 0) {
    drafts[idx] = { ...drafts[idx], content: draftPreview.value, updatedAt: new Date().toISOString() };
    await saveDrafts(drafts);
  }
}

async function saveSettingsFromUI() {
  await saveSettings({
    autoPost: autoPostEl.checked,
    markPostedAfterPublish: markPostedEl.checked,
    useNextQueuedDraft: true,
    defaultPlatform: 'linkedin'
  });
}

async function getSelectedDraft(useNext = false) {
  const drafts = await getDrafts();
  if (useNext) return drafts.find(d => d.status === 'queued') || drafts[0];
  return drafts.find(d => d.id === draftSelect.value);
}

async function sendToActiveTab(type, payload) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return chrome.tabs.sendMessage(tab.id, { type, payload });
}

async function insertDraft(autoPost = false, useNext = false) {
  setStatus('Preparing draft...');
  await saveCurrentDraftEdit();
  await saveSettingsFromUI();
  const draft = await getSelectedDraft(useNext);
  if (!draft) return setStatus('No draft found.');
  const result = await sendToActiveTab('INSERT_DRAFT', { draft, autoPost });
  if (!result?.ok) return setStatus(result?.error || 'Failed to insert draft.');
  if ((autoPost || result.posted) && markPostedEl.checked) {
    await markDraftPosted(draft.id);
    await render();
  }
  setStatus(result.posted ? 'Posted.' : 'Draft inserted.');
}

draftSelect.addEventListener('change', updatePreview);
draftPreview.addEventListener('change', saveCurrentDraftEdit);
autoPostEl.addEventListener('change', saveSettingsFromUI);
markPostedEl.addEventListener('change', saveSettingsFromUI);

document.getElementById('insertBtn').addEventListener('click', () => insertDraft(false, false));
document.getElementById('insertPostBtn').addEventListener('click', () => insertDraft(true, false));
document.getElementById('nextQueuedBtn').addEventListener('click', () => insertDraft(autoPostEl.checked, true));
document.getElementById('copyBtn').addEventListener('click', async () => {
  await saveCurrentDraftEdit();
  await navigator.clipboard.writeText(draftPreview.value);
  setStatus('Copied to clipboard.');
});

document.getElementById('exportBtn').addEventListener('click', async () => {
  const payload = { drafts: await getDrafts(), settings: await getSettings() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'openclaw-linkedin-sync-export.json';
  a.click();
  URL.revokeObjectURL(url);
  setStatus('Exported JSON.');
});

document.getElementById('importFile').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  const data = JSON.parse(text);
  if (Array.isArray(data.drafts)) await saveDrafts(data.drafts);
  if (data.settings) await saveSettings(data.settings);
  await render();
  setStatus('Imported JSON.');
});

render();
