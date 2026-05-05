// ===== UpDown Server — PUBLIC PAGE (Gofile backend) =====

let files = getFiles();

const uploadZone     = document.getElementById('uploadZone');
const fileInput      = document.getElementById('fileInput');
const progressWrap   = document.getElementById('progressWrap');
const progressFill   = document.getElementById('progressFill');
const progressPct    = document.getElementById('progressPct');
const progressDetail = document.getElementById('progressDetail');
const filesGrid      = document.getElementById('filesGrid');
const fileCount      = document.getElementById('fileCount');
const emptyState     = document.getElementById('emptyState');

renderFiles();

// ===== DRAG & DROP =====
uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop', e => {
  e.preventDefault();
  uploadZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});
fileInput.addEventListener('change', e => {
  const file = e.target.files[0];
  if (file) handleFile(file);
  fileInput.value = '';
});

// ===== FILE HANDLER =====
function handleFile(file) {
  const allowedExt = /\.(zip|rar|7z)$/i;
  if (!allowedExt.test(file.name)) {
    showToast('⚠ Only .zip, .rar, .7z files allowed!', 'error');
    return;
  }
  uploadToGofile(file);
}

// ===== GOFILE UPLOAD =====
// Step 1: GET best server  →  Step 2: POST file to that server
async function uploadToGofile(file) {
  progressWrap.style.display = 'block';
  setProgress(0, 'Finding best server...');
  setStatus('UPLOADING');

  try {
    // 1 — pick the best available Gofile server
    const serverResp = await fetch('https://api.gofile.io/servers');
    if (!serverResp.ok) throw new Error('Could not reach Gofile servers.');
    const serverData = await serverResp.json();

    if (serverData.status !== 'ok' || !serverData.data?.servers?.length) {
      throw new Error('No Gofile servers available right now.');
    }

    // servers array — pick first (Gofile returns best one first)
    const server = serverData.data.servers[0].name;
    const uploadUrl = `https://${server}.gofile.io/contents/uploadfile`;

    setProgress(5, `Connected to ${server} — uploading...`);

    // 2 — upload with XHR so we get real progress events
    const result = await uploadWithProgress(file, uploadUrl);

    setProgress(100, '✓ Upload complete!');
    addFile(result, file);
    showToast('✓ Checkpoint saved to vault!', 'success');
    setTimeout(() => { progressWrap.style.display = 'none'; setStatus('ONLINE'); }, 1500);

  } catch (err) {
    progressWrap.style.display = 'none';
    setStatus('ONLINE');
    showToast('✗ ' + (err.message || 'Upload failed'), 'error');
    console.error('[UpDown]', err);
  }
}

function uploadWithProgress(file, uploadUrl) {
  return new Promise((resolve, reject) => {
    const fd = new FormData();
    fd.append('file', file, file.name);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);

    xhr.upload.addEventListener('progress', e => {
      if (e.lengthComputable) {
        // Reserve 5–98% for actual upload (0–5 was server lookup, 98–100 is processing)
        const pct = 5 + Math.round((e.loaded / e.total) * 93);
        setProgress(pct, `${formatBytes(e.loaded)} / ${formatBytes(e.total)}`);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status === 200) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.status === 'ok') {
            resolve(data.data);
          } else {
            reject(new Error(data.message || 'Gofile rejected the upload.'));
          }
        } catch {
          reject(new Error('Could not parse Gofile response.'));
        }
      } else {
        reject(new Error(`Upload failed (HTTP ${xhr.status}). Check your connection.`));
      }
    });

    xhr.addEventListener('error',   () => reject(new Error('Network error — check your internet connection.')));
    xhr.addEventListener('timeout', () => reject(new Error('Upload timed out — try again.')));
    xhr.timeout = 30 * 60 * 1000; // 30 min for huge files
    xhr.send(fd);
  });
}

// ===== ADD FILE TO VAULT =====
function addFile(gofileData, originalFile) {
  // Gofile returns: { downloadPage, code, parentFolder, fileId, fileName, md5, ... }
  const entry = {
    id:         gofileData.fileId || Date.now().toString(),
    name:       originalFile.name,
    size:       originalFile.size,
    url:        gofileData.downloadPage,          // shareable page
    directUrl:  gofileData.downloadPage,          // same — Gofile handles the download
    code:       gofileData.code,                  // short code e.g. "aB3xYz"
    uploadedAt: new Date().toISOString(),
    format:     originalFile.name.split('.').pop().toLowerCase(),
  };
  files.unshift(entry);
  saveFilesData(files);
  renderFiles();
}

// ===== RENDER FILES =====
function renderFiles() {
  filesGrid.querySelectorAll('.file-card').forEach(c => c.remove());
  if (files.length === 0) {
    emptyState.style.display = 'block';
    fileCount.textContent = '0 FILES';
    return;
  }
  emptyState.style.display = 'none';
  fileCount.textContent = `${files.length} FILE${files.length !== 1 ? 'S' : ''}`;
  files.forEach((f, idx) => filesGrid.appendChild(createFileCard(f, idx, false)));
}

// ===== HELPERS =====
function setProgress(pct, detail) {
  progressFill.style.width = pct + '%';
  progressPct.textContent  = pct + '%';
  if (detail) progressDetail.textContent = detail;
}

function setStatus(text) {
  const s = document.getElementById('statusText');
  const d = document.querySelector('.dot');
  s.textContent  = text;
  const uploading = text === 'UPLOADING';
  s.style.color  = uploading ? 'var(--accent)' : 'var(--success)';
  d.style.background = uploading ? 'var(--accent)' : 'var(--success)';
}
