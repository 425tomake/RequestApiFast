/* ============================================================
   RequestApiFast — app.js
   Connects the frontend to the FastAPI backend proxy.
   ============================================================ */

const API_BASE = 'http://localhost:8000';

// ── DOM refs ────────────────────────────────────────────────
const methodSelect    = document.getElementById('method-select');
const urlInput        = document.getElementById('url-input');
const sendBtn         = document.getElementById('send-btn');
const bodyEditor      = document.getElementById('body-editor');
const paramsEditor    = document.getElementById('params-editor');
const headersEditor   = document.getElementById('headers-editor');
const responseContent = document.getElementById('response-content');
const placeholder     = document.getElementById('placeholder');
const statusChip      = document.getElementById('status-chip');
const elapsedChip     = document.getElementById('elapsed-chip');
const historyList     = document.getElementById('history-list');
const collectionsList = document.getElementById('collections-list');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const saveBtn         = document.getElementById('save-btn');
const saveNameInput   = document.getElementById('save-name');

// current raw response data (for tab switching)
let _currentResponse = null;
let _currentRespView = 'body'; // 'body' | 'headers'

// ── Toast notifications ──────────────────────────────────────
function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ── Sidebar tabs ─────────────────────────────────────────────
document.querySelectorAll('.sidebar-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.sidebar-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`panel-${tab.dataset.panel}`).classList.add('active');
  });
});

// ── Config tabs (params / headers / body) ────────────────────
document.querySelectorAll('.config-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.config-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.config-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// ── Response tabs (body / headers) ───────────────────────────
document.querySelectorAll('.resp-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.resp-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    _currentRespView = tab.dataset.resp;
    if (_currentResponse) renderResponseView();
  });
});

// ── KV editor (params & headers) ─────────────────────────────
function addKvRow(editorId, key = '', value = '') {
  const editor = document.getElementById(editorId);
  const row = document.createElement('div');
  row.className = 'kv-row';
  row.innerHTML = `
    <input type="text" placeholder="Key" value="${escHtml(key)}" class="kv-key" spellcheck="false" />
    <input type="text" placeholder="Value" value="${escHtml(value)}" class="kv-value" spellcheck="false" />
    <button class="kv-remove" title="Remove">×</button>
  `;
  row.querySelector('.kv-remove').addEventListener('click', () => row.remove());
  editor.appendChild(row);
}

function getKvMap(editorId) {
  const result = {};
  document.querySelectorAll(`#${editorId} .kv-row`).forEach(row => {
    const k = row.querySelector('.kv-key').value.trim();
    const v = row.querySelector('.kv-value').value.trim();
    if (k) result[k] = v;
  });
  return result;
}

document.querySelectorAll('.add-row-btn').forEach(btn => {
  btn.addEventListener('click', () => addKvRow(btn.dataset.target));
});

// seed one empty row for UX
addKvRow('params-editor');
addKvRow('headers-editor');

// ── JSON syntax highlighter ───────────────────────────────────
function highlightJson(json) {
  const escaped = escHtml(json);
  return escaped.replace(
    /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
    match => {
      if (/^"/.test(match)) {
        return /:$/.test(match)
          ? `<span class="json-key">${match}</span>`
          : `<span class="json-string">${match}</span>`;
      }
      if (/true|false/.test(match)) return `<span class="json-bool">${match}</span>`;
      if (/null/.test(match))       return `<span class="json-null">${match}</span>`;
      return `<span class="json-number">${match}</span>`;
    }
  );
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ── Status chip styling ───────────────────────────────────────
function statusClass(code) {
  if (code >= 200 && code < 300) return 'status-2xx';
  if (code >= 300 && code < 400) return 'status-3xx';
  if (code >= 400 && code < 500) return 'status-4xx';
  return 'status-5xx';
}

// ── Render response ───────────────────────────────────────────
function renderResponseView() {
  const resp = _currentResponse;
  placeholder.style.display = 'none';
  responseContent.style.display = 'block';

  if (_currentRespView === 'headers') {
    const lines = Object.entries(resp.headers)
      .map(([k, v]) => `${k}: ${v}`)
      .join('\n');
    responseContent.innerHTML = escHtml(lines);
  } else {
    const body = resp.body;
    if (typeof body === 'object' && body !== null) {
      responseContent.innerHTML = highlightJson(JSON.stringify(body, null, 2));
    } else {
      responseContent.innerHTML = escHtml(String(body ?? ''));
    }
  }
}

// ── Send request ──────────────────────────────────────────────
sendBtn.addEventListener('click', sendRequest);
urlInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendRequest(); });

async function sendRequest() {
  const url = urlInput.value.trim();
  if (!url) { toast('Please enter a URL.', 'error'); return; }

  const method  = methodSelect.value;
  const headers = getKvMap('headers-editor');
  const params  = getKvMap('params-editor');

  let body = null;
  const rawBody = bodyEditor.value.trim();
  if (rawBody) {
    try { body = JSON.parse(rawBody); }
    catch { body = rawBody; }
  }

  sendBtn.disabled = true;
  sendBtn.innerHTML = '<span class="spinner"></span>';

  try {
    const res = await fetch(`${API_BASE}/proxy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, url, headers, params, body }),
    });

    const data = await res.json();

    if (!res.ok) {
      toast(data.detail || 'Request failed.', 'error');
      return;
    }

    _currentResponse = data;

    // Status chip
    statusChip.textContent = data.status_code;
    statusChip.className   = `status-chip ${statusClass(data.status_code)}`;
    statusChip.style.display = '';

    elapsedChip.textContent  = `${data.elapsed_ms} ms`;
    elapsedChip.style.display = '';

    renderResponseView();
    loadHistory();

  } catch (err) {
    toast('Could not reach the backend. Is it running?', 'error');
    console.error(err);
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Send';
  }
}

// ── Populate request from stored data ─────────────────────────
function loadRequest(req) {
  methodSelect.value = req.method;
  urlInput.value     = req.url;
  bodyEditor.value   = req.body ? JSON.stringify(req.body, null, 2) : '';

  paramsEditor.innerHTML  = '';
  headersEditor.innerHTML = '';
  Object.entries(req.params  || {}).forEach(([k, v]) => addKvRow('params-editor',  k, v));
  Object.entries(req.headers || {}).forEach(([k, v]) => addKvRow('headers-editor', k, v));
  if (!Object.keys(req.params  || {}).length) addKvRow('params-editor');
  if (!Object.keys(req.headers || {}).length) addKvRow('headers-editor');
}

// ── History ───────────────────────────────────────────────────
async function loadHistory() {
  try {
    const res  = await fetch(`${API_BASE}/history?limit=30`);
    const data = await res.json();
    renderHistory(data);
  } catch {
    // backend might not be running
  }
}

function renderHistory(items) {
  if (!items.length) {
    historyList.innerHTML = '<p class="sidebar-empty">No history yet.<br/>Send a request to get started.</p>';
    return;
  }
  historyList.innerHTML = '';
  items.forEach((item, i) => {
    const el = document.createElement('div');
    el.className = 'sidebar-item';
    el.setAttribute('data-id', item.id);
    el.setAttribute('title', item.request.url);
    el.innerHTML = `
      <span class="method-badge badge-${escHtml(item.request.method)}">${escHtml(item.request.method)}</span>
      <span class="item-url">${escHtml(shortUrl(item.request.url))}</span>
      <span class="status-chip ${statusClass(item.status_code)}" style="font-size:0.65rem;padding:0.1rem 0.35rem">${escHtml(String(item.status_code))}</span>
    `;
    el.addEventListener('click', () => loadRequest(item.request));
    historyList.appendChild(el);
  });
}

clearHistoryBtn.addEventListener('click', async () => {
  await fetch(`${API_BASE}/history`, { method: 'DELETE' });
  loadHistory();
  toast('History cleared.', 'info');
});

// ── Collections ───────────────────────────────────────────────
saveBtn.addEventListener('click', async () => {
  const name = saveNameInput.value.trim();
  const url  = urlInput.value.trim();
  if (!name) { toast('Enter a name to save.', 'error'); return; }
  if (!url)  { toast('Enter a URL to save.', 'error'); return; }

  const method  = methodSelect.value;
  const headers = getKvMap('headers-editor');
  const params  = getKvMap('params-editor');
  let body = null;
  const rawBody = bodyEditor.value.trim();
  if (rawBody) {
    try { body = JSON.parse(rawBody); } catch { body = rawBody; }
  }

  try {
    const res = await fetch(`${API_BASE}/collections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, request: { method, url, headers, params, body } }),
    });
    if (res.ok) {
      toast(`"${name}" saved!`, 'success');
      saveNameInput.value = '';
      loadCollections();
    }
  } catch {
    toast('Could not save. Is the backend running?', 'error');
  }
});

async function loadCollections() {
  try {
    const res  = await fetch(`${API_BASE}/collections`);
    const data = await res.json();
    renderCollections(data);
  } catch { /* silently skip */ }
}

function renderCollections(items) {
  if (!items.length) {
    collectionsList.innerHTML = '<p class="sidebar-empty">No saved requests.<br/>Send a request and save it below.</p>';
    return;
  }
  collectionsList.innerHTML = '';
  items.forEach((item, i) => {
    const el = document.createElement('div');
    el.className = 'sidebar-item';
    el.setAttribute('data-id', item.id);
    el.innerHTML = `
      <span class="method-badge badge-${escHtml(item.request.method)}">${escHtml(item.request.method)}</span>
      <span class="item-name">${escHtml(item.name)}</span>
      <button class="delete-btn" title="Delete">×</button>
    `;
    el.querySelector('.delete-btn').setAttribute('data-id', item.id);
    el.addEventListener('click', e => {
      if (e.target.classList.contains('delete-btn')) return;
      loadRequest(item.request);
    });
    el.querySelector('.delete-btn').addEventListener('click', async e => {
      e.stopPropagation();
      await fetch(`${API_BASE}/collections/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      toast('Removed from collections.', 'info');
      loadCollections();
    });
    collectionsList.appendChild(el);
  });
}

// ── Utilities ─────────────────────────────────────────────────
function shortUrl(url) {
  try {
    const u = new URL(url);
    return u.hostname + u.pathname;
  } catch {
    return url;
  }
}

// ── Init ──────────────────────────────────────────────────────
loadHistory();
loadCollections();
