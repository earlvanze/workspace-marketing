(() => {
  if (window.__openclawLinkedinLoaded) return;
  window.__openclawLinkedinLoaded = true;

  const DEBUG_KEY = 'openclawLinkedinDebug';
  const EXACT_EDITOR_ARIA = 'Text editor for creating content';
  const EXACT_EDITOR_PLACEHOLDER = 'What do you want to talk about?';

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function ts() {
    return `[${Date.now() % 100000}]`;
  }

  function debugEnabled() {
    try {
      return localStorage.getItem(DEBUG_KEY) === '1';
    } catch {
      return false;
    }
  }

  function logDebug(...args) {
    if (debugEnabled()) console.log('[OpenClaw LinkedIn]', ts(), ...args);
  }

  function runtimeAlive() {
    try {
      return !!chrome?.runtime?.id;
    } catch {
      return false;
    }
  }

  function setPanelStatus(text) {
    const el = document.getElementById('openclaw-li-status');
    if (el) el.textContent = text;
    logDebug('STATUS:', text);
  }

  function visible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
  }

  function getExactComposeEditor(scope = document) {
    const candidates = Array.from(scope.querySelectorAll('[role="textbox"][contenteditable="true"]'));
    return candidates.find(el => {
      if (!visible(el)) return false;
      const aria = (el.getAttribute('aria-label') || '').trim();
      const placeholder = (el.getAttribute('data-placeholder') || el.getAttribute('placeholder') || '').trim();
      return aria === EXACT_EDITOR_ARIA || placeholder === EXACT_EDITOR_PLACEHOLDER;
    }) || null;
  }

  function getComposerRoot() {
    const roots = [
      ...document.querySelectorAll('[role="dialog"]'),
      ...document.querySelectorAll('.artdeco-modal, .share-box, .share-box-feed-entry, .share-box_actions')
    ].filter(visible);

    const withEditor = roots.find(root => !!getExactComposeEditor(root));
    if (withEditor) return withEditor;

    const preferred = roots.find(el => {
      const text = (el.innerText || '').trim();
      return /create a post|post to anyone|what do you want to talk about|start a post/i.test(text);
    });

    return preferred || roots[0] || null;
  }

  function getComposeEditor() {
    const root = getComposerRoot() || document;
    const editor = getExactComposeEditor(root) || getExactComposeEditor(document);
    if (editor) logDebug('getComposeEditor found:', editor.tagName, editor.getAttribute('aria-label') || editor.getAttribute('data-placeholder') || '');
    else logDebug('getComposeEditor: null');
    return editor;
  }

  function getStartPostTrigger() {
    const candidates = Array.from(document.querySelectorAll('button, a, div[role="button"], [role="link"]')).filter(visible);
    const byText = candidates.find(el => /start a post/i.test((el.innerText || el.textContent || '').trim()));
    if (byText) {
      logDebug('Trigger found by text:', byText.tagName, byText.getAttribute('aria-label') || byText.className);
      return byText;
    }
    const selector = document.querySelector('.share-box-feed-entry__trigger, [data-control-name="create_post"], [aria-label*="Start a post"]');
    if (selector) logDebug('Trigger found by selector:', selector.className);
    return selector;
  }

  async function openCompose() {
    logDebug('openCompose: starting');
    let editor = getComposeEditor();
    if (editor) {
      logDebug('openCompose: editor already present');
      return editor;
    }

    const trigger = getStartPostTrigger();
    if (!trigger) {
      logDebug('openCompose: no trigger found');
      return null;
    }

    setPanelStatus('Clicking Start a post...');
    logDebug('openCompose: clicking trigger');
    trigger.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    trigger.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    for (let i = 0; i < 40; i++) {
      await sleep(250);
      editor = getComposeEditor();
      if (editor) {
        logDebug('openCompose: editor appeared after', (i + 1) * 250, 'ms');
        return editor;
      }
      if (i === 10 || i === 20 || i === 30) setPanelStatus('Waiting for composer...');
    }

    logDebug('openCompose: timed out waiting for editor');
    return null;
  }

  function setSelectionToStart(editor) {
    try {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    } catch {
      return false;
    }
  }

  function clearEditor(editor) {
    try {
      editor.focus();
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(editor);
      selection.removeAllRanges();
      selection.addRange(range);
      document.execCommand('delete', false, null);
    } catch {}

    if ((editor.innerText || '').trim().length > 0) {
      editor.textContent = '';
    }
  }

  function dispatchEditorEvents(editor, text) {
    try {
      editor.dispatchEvent(new InputEvent('beforeinput', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: text
      }));
    } catch {}

    try {
      editor.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: text
      }));
    } catch {}

    editor.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function editorText(editor) {
    return (editor.innerText || editor.textContent || '').replace(/\u00a0/g, ' ').trim();
  }

  function normalizedNonEmptyLines(text) {
    return String(text || '')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);
  }

  function editorMatchesExpected(editor, text) {
    const actual = editorText(editor);
    const expected = normalizedNonEmptyLines(text);
    if (!actual || !expected.length) return false;
    if (!actual.includes(expected[0])) return false;
    if (expected.length === 1) return true;
    const tail = expected.slice(-Math.min(2, expected.length));
    return tail.every(line => actual.includes(line));
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function buildEditorHtmlFromText(text) {
    const normalized = String(text || '').replace(/\r\n/g, '\n');
    return normalized
      .split('\n')
      .map(line => `<p>${line ? escapeHtml(line) : '<br>'}</p>`)
      .join('');
  }

  function insertViaDomParagraphs(editor, text) {
    try {
      const normalized = String(text || '').replace(/\r\n/g, '\n');
      editor.focus();
      clearEditor(editor);
      editor.innerHTML = buildEditorHtmlFromText(normalized);
      dispatchEditorEvents(editor, normalized);
      logDebug('DOM insert result:', editorText(editor), '| HTML:', editor.innerHTML.slice(0, 100));
      return editorMatchesExpected(editor, normalized);
    } catch (e) {
      logDebug('insertViaDomParagraphs failed', e);
      return false;
    }
  }

  function insertViaExecCommand(editor, text) {
    try {
      const normalized = String(text || '').replace(/\r\n/g, '\n');
      editor.focus();
      setSelectionToStart(editor);
      clearEditor(editor);
      setSelectionToStart(editor);

      const lines = normalized.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (i > 0) {
          document.execCommand('insertParagraph', false, null);
        }
        if (line.length) {
          document.execCommand('insertText', false, line);
        }
      }

      dispatchEditorEvents(editor, normalized);
      logDebug('execCommand insert result:', editorText(editor));
      return editorMatchesExpected(editor, normalized);
    } catch (e) {
      logDebug('insertViaExecCommand failed', e);
      return false;
    }
  }

  function insertExactLinkedInParagraphs(editor, text) {
    const normalized = String(text || '').replace(/\r\n/g, '\n');

    if (insertViaDomParagraphs(editor, normalized)) {
      const html = editor.innerHTML || '';
      if (/(<p[\s>]|<div[\s>]|<br\s*\/?>)/i.test(html)) {
        return true;
      }
      logDebug('DOM matched text but lost paragraph markup, falling back');
    }

    if (insertViaExecCommand(editor, normalized)) return true;
    if (insertViaDomParagraphs(editor, normalized)) return true;
    return false;
  }

  function isEditorWritable(editor) {
    try {
      if (!editor || !document.contains(editor)) {
        logDebug('isEditorWritable: null or not in DOM');
        return false;
      }
      if (!visible(editor)) {
        logDebug('isEditorWritable: not visible', editor.getBoundingClientRect());
        return false;
      }
      const ce = editor.getAttribute('contenteditable');
      if (ce !== 'true') {
        logDebug('isEditorWritable: contenteditable=', ce);
        return false;
      }
      const rect = editor.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) {
        logDebug('isEditorWritable: too small', rect);
        return false;
      }
      return true;
    } catch (e) {
      logDebug('isEditorWritable: exception', e);
      return false;
    }
  }

  async function ensureWritableEditor(editor, { probeText = '\u200b', timeoutMs = 1800, isFirstCycle = false } = {}) {
    logDebug('ensureWritableEditor: start', { isFirstCycle, timeoutMs });

    if (!isEditorWritable(editor)) {
      logDebug('ensureWritableEditor: editor not writable per isEditorWritable');
      return null;
    }

    const start = Date.now();

    if (isFirstCycle) {
      logDebug('ensureWritableEditor: cold cycle, sleeping 1200ms before probing');
      await sleep(1200);
    }

    while (Date.now() - start < timeoutMs) {
      const current = getComposeEditor() || editor;
      if (!isEditorWritable(current)) {
        logDebug('ensureWritableEditor: current not writable, sleeping 150ms');
        await sleep(150);
        continue;
      }

      try {
        current.focus();
        const before = current.innerHTML;
        setSelectionToStart(current);
        document.execCommand('insertText', false, probeText);
        await sleep(100);

        const textNow = current.textContent || '';
        const accepted = textNow.includes(probeText) || (current.innerHTML || '') !== before;

        logDebug('ensureWritableEditor: probe accepted=', accepted, 'textNow=', textNow.slice(0, 20));

        if (accepted) {
          // Clean up probe character
          current.focus();
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(current);
          selection.removeAllRanges();
          selection.addRange(range);
          document.execCommand('delete', false, null);
          await sleep(40);
          logDebug('ensureWritableEditor: SUCCESS');
          return current;
        }
      } catch (e) {
        logDebug('ensureWritableEditor: probe exception', e);
      }

      await sleep(isFirstCycle ? 200 : 120);
    }

    logDebug('ensureWritableEditor: timed out');
    return null;
  }

  async function waitForStableComposeEditor({ timeoutMs = 6000, stableMs = 900 } = {}) {
    const start = Date.now();
    let stableSince = 0;
    let lastEditor = null;
    logDebug('waitForStableComposeEditor: starting', { timeoutMs, stableMs });

    while (Date.now() - start < timeoutMs) {
      const editor = getComposeEditor();
      const root = getComposerRoot();
      const signature = editor && root
        ? `${root.tagName}:${root.className}:${editor.tagName}:${editor.getAttribute('aria-label') || ''}:${editor.getAttribute('data-placeholder') || ''}`
        : '';

      if (editor && visible(editor) && document.contains(editor)) {
        if (signature === lastEditor) {
          if (!stableSince) stableSince = Date.now();
          const elapsed = Date.now() - stableSince;
          if (elapsed >= stableMs) {
            logDebug('waitForStableComposeEditor: STABLE after', Date.now() - start, 'ms, editor:', editor.getAttribute('aria-label') || editor.getAttribute('data-placeholder') || editor.className);
            return editor;
          }
        } else {
          lastEditor = signature;
          stableSince = Date.now();
          logDebug('waitForStableComposeEditor: new signature:', signature.slice(0, 80));
        }
      } else {
        if (lastEditor !== null) logDebug('waitForStableComposeEditor: editor disappeared');
        lastEditor = null;
        stableSince = 0;
      }

      await sleep(150);
    }

    logDebug('waitForStableComposeEditor: timed out, returning', getComposeEditor() ? 'found editor' : 'null');
    return getComposeEditor();
  }

  async function prepareComposeEditor() {
    for (let cycle = 1; cycle <= 5; cycle++) {
      const isFirst = cycle === 1;
      logDebug('=== prepareComposeEditor cycle', cycle, '===');
      setPanelStatus(isFirst ? 'Opening composer...' : `Stabilizing composer ${cycle}/5...`);

      const openStart = Date.now();
      let editor = await openCompose();
      logDebug('openCompose returned after', Date.now() - openStart, 'ms, editor:', editor ? 'found' : 'null');

      if (!editor) {
        logDebug('prepareComposeEditor: openCompose gave null, sleep then retry');
        await sleep(500);
        continue;
      }

      const stableStart = Date.now();
      editor = await waitForStableComposeEditor({
        timeoutMs: isFirst ? 8000 : 5000,
        stableMs: isFirst ? 1500 : 900 + ((cycle - 1) * 250)
      });
      logDebug('waitForStableComposeEditor returned after', Date.now() - stableStart, 'ms');

      if (!editor) {
        logDebug('prepareComposeEditor: no editor after stable wait, retry');
        await sleep(500);
        continue;
      }

      if (isFirst) {
        logDebug('prepareComposeEditor: cold cycle extra pause 600ms');
        await sleep(600);
      }

      const writableStart = Date.now();
      const writable = await ensureWritableEditor(editor, {
        timeoutMs: isFirst ? 4500 : 2200 + ((cycle - 1) * 400),
        isFirstCycle: isFirst
      });
      logDebug('ensureWritableEditor returned after', Date.now() - writableStart, 'ms, writable:', !!writable);

      if (writable) {
        logDebug('prepareComposeEditor: SUCCESS on cycle', cycle);
        return writable;
      }

      logDebug('prepareComposeEditor: not writable, retry cycle', cycle);
      await sleep(500 + (cycle - 1) * 150);
    }

    logDebug('prepareComposeEditor: FAILED all cycles');
    return null;
  }

  async function clickPostButton() {
    const scope = getComposerRoot() || document;
    for (let i = 0; i < 30; i++) {
      const btn = Array.from(scope.querySelectorAll('button')).find(b => {
        const text = (b.innerText || b.textContent || '').trim();
        return /^post$/i.test(text) && !b.disabled && visible(b);
      });
      if (btn) {
        await sleep(500);
        btn.click();
        return true;
      }
      await sleep(250);
    }
    return false;
  }

  async function resolveDraftForPanel() {
    if (window.__openclawLastDraft) return window.__openclawLastDraft;
    try {
      if (typeof getNextQueuedDraft === 'function') {
        const next = await getNextQueuedDraft();
        if (next) return next;
      }
      if (typeof getDrafts === 'function') {
        const drafts = await getDrafts();
        return drafts.find(d => d.status === 'queued') || drafts[0] || null;
      }
    } catch (e) {
      logDebug('resolveDraftForPanel failed', e);
    }
    return null;
  }

  async function handleInsertDraft({ draft, autoPost = false } = {}) {
    if (!location.hostname.includes('linkedin.com')) {
      return { ok: false, error: 'Open LinkedIn first.' };
    }

    const activeDraft = draft || await resolveDraftForPanel();
    if (!activeDraft) {
      return { ok: false, error: 'No draft found.' };
    }

    window.__openclawLastDraft = activeDraft;
    setPanelStatus('Preparing draft...');

    const totalStart = Date.now();
    let editor = await prepareComposeEditor();
    logDebug('handleInsertDraft: prepareComposeEditor took', Date.now() - totalStart, 'ms, editor:', !!editor);

    if (!editor) {
      return { ok: false, error: 'Could not open LinkedIn composer.' };
    }

    setPanelStatus('Composer ready. Inserting text...');
    await sleep(250);

    let ok = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
      editor = await waitForStableComposeEditor({ timeoutMs: 3000, stableMs: 650 }) || getComposeEditor() || editor;
      editor = await ensureWritableEditor(editor, { timeoutMs: 1400 }) || editor;
      ok = !!editor && insertExactLinkedInParagraphs(editor, activeDraft.content);
      if (ok) break;
      setPanelStatus(`Insert retry ${attempt}/3...`);
      await sleep(600);
      editor = await prepareComposeEditor();
      if (!editor) break;
    }

    if (!ok) {
      return { ok: false, error: 'Composer opened but text insertion failed.' };
    }

    let posted = false;
    if (autoPost) {
      setPanelStatus('Posting...');
      posted = await clickPostButton();
    }

    setPanelStatus(posted ? 'Posted.' : 'Draft inserted.');
    return { ok: true, posted, draftId: activeDraft.id };
  }

  function ensureDebugPanel() {
    if (document.getElementById('openclaw-li-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'openclaw-li-panel';
    panel.style.cssText = [
      'position:fixed','right:16px','bottom:16px','z-index:2147483647',
      'width:280px','background:#111827','color:#f9fafb','border:1px solid #374151',
      'border-radius:12px','box-shadow:0 10px 30px rgba(0,0,0,.35)','padding:12px',
      'font-family:Arial,sans-serif','font-size:12px'
    ].join(';');

    panel.innerHTML = `
      <div style="font-weight:700;margin-bottom:8px;">OpenClaw LinkedIn</div>
      <div style="display:grid;gap:6px;">
        <button id="openclaw-li-fill" style="padding:8px;border:none;border-radius:8px;background:#1d4ed8;color:white;cursor:pointer;">Fill Next Draft</button>
        <button id="openclaw-li-debug" style="padding:8px;border:none;border-radius:8px;background:#374151;color:white;cursor:pointer;">Toggle Debug</button>
      </div>
      <div id="openclaw-li-status" style="margin-top:8px;color:#93c5fd;min-height:16px;">Idle</div>
    `;

    document.body.appendChild(panel);

    document.getElementById('openclaw-li-fill').onclick = async () => {
      const result = await handleInsertDraft({ autoPost: false });
      setPanelStatus(result.ok ? 'Draft inserted.' : (result.error || 'Insert failed.'));
    };

    document.getElementById('openclaw-li-debug').onclick = () => {
      try {
        localStorage.setItem(DEBUG_KEY, debugEnabled() ? '0' : '1');
        setPanelStatus(`Debug ${debugEnabled() ? 'enabled' : 'disabled'}.`);
      } catch {}
    };
  }

  function initPanel() {
    if (!location.hostname.includes('linkedin.com')) return;
    ensureDebugPanel();
  }

  try {
    if (runtimeAlive()) {
      chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
        (async () => {
          if (msg?.type === 'INSERT_DRAFT') {
            const result = await handleInsertDraft(msg.payload || {});
            sendResponse(result);
          }
        })().catch(err => sendResponse({ ok: false, error: String(err) }));
        return true;
      });
    }
  } catch {}

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPanel, { once: true });
  } else {
    initPanel();
  }
})();
