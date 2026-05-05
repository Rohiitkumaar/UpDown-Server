// ===== UpDown Server — ADMIN PANEL =====

const SESSION_KEY = 'updown_admin_session';

// ===== LOGIN =====
function tryLogin() {
  const input = document.getElementById('adminPass').value;
  const errEl = document.getElementById('loginError');
  if (checkPass(input)) {
    sessionStorage.setItem(SESSION_KEY, '1');
    document.getElementById('loginOverlay').style.display = 'none';
    document.getElementById('adminWrap').style.display = 'block';
    initAdmin();
  } else {
    errEl.textContent = '✗ INCORRECT PASSWORD';
    document.getElementById('loginOverlay').querySelector('.login-box').classList.add('shake');
    setTimeout(() => document.getElementById('loginOverlay').querySelector('.login-box').classList.remove('shake'), 400);
    document.getElementById('adminPass').value = '';
  }
}

function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  document.getElementById('adminWrap').style.display = 'none';
  document.getElementById('loginOverlay').style.display = 'flex';
  document.getElementById('adminPass').value = '';
  document.getElementById('loginError').textContent = '';
}

// Restore session on page load
if (sessionStorage.getItem(SESSION_KEY) === '1') {
  document.getElementById('loginOverlay').style.display = 'none';
  document.getElementById('adminWrap').style.display = 'block';
  initAdmin();
}

document.getElementById('adminPass').addEventListener('keydown', e => { if (e.key === 'Enter') tryLogin(); });

// ===== INIT =====
function initAdmin() {
  updateStats();
  renderAdminFiles();
}

// ===== STATS =====
function updateStats() {
  const files = getFiles();
  const totalSize = files.reduce((s, f) => s + (f.size || 0), 0);
  document.getElementById('statFiles').textContent    = files.length;
  document.getElementById('statVaultSize').textContent = formatBytes(totalSize);
}

// ===== CHANGE PASSWORD =====
function changePassword() {
  const cur  = document.getElementById('currentPass').value;
  const nw   = document.getElementById('newPass').value;
  const conf = document.getElementById('confirmPass').value;
  if (!checkPass(cur)) { showToast('✗ Current password is wrong!', 'error'); return; }
  if (nw.length < 6)   { showToast('⚠ New password must be at least 6 characters!', 'error'); return; }
  if (nw !== conf)     { showToast('✗ Passwords do not match!', 'error'); return; }
  setStoredPass(nw);
  document.getElementById('currentPass').value = '';
  document.getElementById('newPass').value     = '';
  document.getElementById('confirmPass').value = '';
  showToast('✓ Password changed!', 'success');
}

// ===== VAULT FILES =====
function renderAdminFiles() {
  const files   = getFiles();
  const grid    = document.getElementById('filesGrid');
  const empty   = document.getElementById('emptyState');
  const countEl = document.getElementById('fileCount');

  grid.querySelectorAll('.file-card').forEach(c => c.remove());

  if (files.length === 0) {
    empty.style.display = 'block';
    countEl.textContent = '0 FILES';
    return;
  }
  empty.style.display = 'none';
  countEl.textContent = `${files.length} FILE${files.length !== 1 ? 'S' : ''}`;
  files.forEach((f, idx) => grid.appendChild(createFileCard(f, idx, true)));
}

function adminDeleteFile(id) {
  if (!confirm('Remove this file from the vault?\n(The file on Gofile.io stays — visit gofile.io to delete it there.)')) return;
  let files = getFiles().filter(f => f.id !== id);
  saveFilesData(files);
  renderAdminFiles();
  updateStats();
  showToast('🗑 Removed from vault.', 'error');
}

function clearVault() {
  const files = getFiles();
  if (files.length === 0) { showToast('Vault is already empty!', 'error'); return; }
  if (!confirm(`Remove ALL ${files.length} file(s) from the local vault?\n\nFiles on Gofile.io are not deleted.`)) return;
  saveFilesData([]);
  renderAdminFiles();
  updateStats();
  showToast('🗑 Vault cleared!', 'error');
}
