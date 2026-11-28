const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

const ROOT = path.resolve(__dirname, '..');
const OUT_ZIP = path.join(ROOT, 'web-thi-tin.zip');

// Remove old zip if exists
if (fs.existsSync(OUT_ZIP)) {
  fs.unlinkSync(OUT_ZIP);
}

const zip = new AdmZip();

// Explicitly exclude .env (contains live Zalo token!), node_modules, backups, tmp_judge
// Also exclude data/phongdien_oj.db so unzipping an update on a live server NEVER overwrites existing students/submissions!
const EXCLUDE_TOP = new Set([
  '.env',
  'node_modules',
  'tmp_judge',
  'backups',
  'tools',
  'web-thi-tin.zip',
  '.git',
]);

function addRecursive(absDir, zipPrefix = '') {
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    if (!zipPrefix && EXCLUDE_TOP.has(entry.name)) continue;
    if (entry.name === 'node_modules' || entry.name === '.DS_Store') continue;
    // Do NOT include runtime SQLite WAL/SHM lock files; include either clean seed scripts + pre-generated problem tests or clean DB
    if (entry.name.endsWith('.db-wal') || entry.name.endsWith('.db-shm') || entry.name === 'phongdien_oj.db' || entry.name === 'public_url.txt') {
      // Skip local DB file because .env seeded teacher chat_id into local DB!
      // deploy.sh runs `node backend/seed/seed.js` on server using server's own .env cleanly & fast (<4s)!
      continue;
    }

    const fullPath = path.join(absDir, entry.name);
    const relZipPath = zipPrefix ? `${zipPrefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      addRecursive(fullPath, relZipPath);
    } else {
      zip.addLocalFile(fullPath, zipPrefix || '');
    }
  }
}

addRecursive(ROOT, '');
zip.writeZip(OUT_ZIP);

// Security audit: ensure .env is NOT inside zip
const checkZip = new AdmZip(OUT_ZIP);
const entries = checkZip.getEntries().map((e) => e.entryName);
if (entries.some((n) => n === '.env' || n.endsWith('/.env'))) {
  throw new Error('SECURITY ABORT: .env found inside zip!');
}

const sizeMb = (fs.statSync(OUT_ZIP).size / (1024 * 1024)).toFixed(2);
console.log(`✅ Đã đóng gói thành công: ${OUT_ZIP}`);
console.log(`📦 Dung lượng gói: ${sizeMb} MB | Tổng số file: ${entries.length}`);
console.log(`🔒 Kiểm tra bảo mật: Không chứa file .env hay khóa bí mật (Safe to upload!).`);
