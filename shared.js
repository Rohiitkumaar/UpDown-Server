// ===== SHARED UTILITIES =====

const STORAGE_KEY = 'updown_server_files';
const PASS_KEY    = 'updown_admin_pass';
const DEFAULT_PASS = 'admin123';

// ===== FILES =====
function getFiles() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
}
function saveFilesData(files) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
}

// ===== PASSWORD =====
function getStoredPass()  { return localStorage.getItem(PASS_KEY) || DEFAULT_PASS; }
function setStoredPass(p) { localStorage.setItem(PASS_KEY, p); }
function checkPass(input) { return input === getStoredPass(); }

// ===== HELPERS =====
function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
function truncateUrl(url) {
  if (!url || url.length <= 48) return url;
  return url.slice(0, 28) + '...' + url.slice(-16);
}

// ===== TOAST =====
let _toastTimeout;
function showToast(msg, type = 'default') {
  const t = document.getElementById('toast');
  if (!t) return;
  clearTimeout(_toastTimeout);
  t.textContent = msg;
  t.className = `toast show ${type}`;
  _toastTimeout = setTimeout(() => t.classList.remove('show'), 3500);
}

// ===== FILE CARD =====
// Gofile download page is the share link — clicking it opens Gofile's download page
// which has a direct download button. No Cloudinary transform tricks needed.
function createFileCard(f, idx, showDelete = false) {
  const card = document.createElement('div');
  card.className = 'file-card';
  card.style.animationDelay = `${idx * 0.05}s`;

  const date    = new Date(f.uploadedAt);
  const dateStr = date.toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
  const ext     = (f.format || f.name?.split('.').pop() || 'zip').toLowerCase();
  const emoji   = ext === 'zip' ? '📦' : ext === 'rar' ? '🗜' : '🗂';

  // Gofile short link shown in card
  const shortLink = f.code ? `https://gofile.io/d/${f.code}` : f.url;

  const deleteBtn = showDelete
    ? `<button class="btn btn-delete" onclick="adminDeleteFile('${f.id}')">🗑 REMOVE FROM VAULT</button>`
    : '';

  card.innerHTML = `
    <div class="file-card-header">
      <div class="file-emoji">${emoji}</div>
      <div class="file-meta">
        <div class="file-name" title="${f.name}">${f.name}</div>
        <div class="file-date">📅 ${dateStr}</div>
        <div class="file-size">💾 ${formatBytes(f.size)}</div>
      </div>
    </div>
    <div class="file-url" title="Click to copy link" onclick="copyUrl('${shortLink}', this)">
      🔗 ${truncateUrl(shortLink)}
    </div>
    <div class="file-actions">
      <a href="${shortLink}" class="btn btn-download" target="_blank" rel="noopener">⬇ DOWNLOAD</a>
      <button class="btn btn-copy" onclick="copyUrl('${shortLink}', this)">📋 COPY LINK</button>
      ${deleteBtn}
    </div>
  `;
  return card;
}

// ===== COPY URL =====
function copyUrl(url, el) {
  navigator.clipboard.writeText(url).then(() => {
    const original = el.innerHTML;
    el.innerHTML = el.tagName === 'DIV' ? '✓ Copied!' : '✓ COPIED';
    setTimeout(() => { el.innerHTML = original; }, 1500);
    showToast('📋 Link copied!', 'success');
  }).catch(() => showToast('⚠ Could not copy to clipboard', 'error'));
}
