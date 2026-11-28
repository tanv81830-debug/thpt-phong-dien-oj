const fs = require('fs');
const path = require('path');
const config = require('../config');
const { getDb } = require('../db');

const HF_TOKEN = (process.env.HF_BACKUP_TOKEN || '').trim();
const HF_REPO = (process.env.HF_BACKUP_REPO || '').trim(); // e.g., "tanvandinh/phongdien-oj-db"
const REMOTE_FILENAME = 'phongdien_oj_latest.db';

/**
 * On startup (before opening SQLite), restore latest DB snapshot from Private Hugging Face Dataset
 * if running on ephemeral free cloud container (Render / Koyeb / Railway free tier)
 */
async function restoreDbFromCloudIfNeeded() {
  if (!HF_TOKEN || !HF_REPO) return false;
  if (fs.existsSync(config.DB_PATH) && fs.statSync(config.DB_PATH).size > 32768) {
    return false;
  }
  try {
    const url = `https://huggingface.co/datasets/${HF_REPO}/resolve/main/${REMOTE_FILENAME}`;
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${HF_TOKEN}` },
      signal: AbortSignal.timeout(20000),
    });
    if (!resp.ok) {
      return false;
    }
    const buf = Buffer.from(await resp.arrayBuffer());
    if (buf.length > 16384 && buf.subarray(0, 15).toString('utf8').startsWith('SQLite format 3')) {
      fs.mkdirSync(path.dirname(config.DB_PATH), { recursive: true });
      fs.writeFileSync(config.DB_PATH, buf);
      console.log(`[CloudSync] ✅ Đã khôi phục dữ liệu SQLite (${(buf.length / 1024).toFixed(1)} KB) từ đám mây!`);
      return true;
    }
  } catch (err) {
    console.error('[CloudSync] Không có bản sao lưu cũ hoặc lỗi tải:', err.message);
  }
  return false;
}

/**
 * Periodically upload atomic SQLite snapshot to Private Hugging Face Dataset via Hub Commit HTTP API
 */
let isSyncing = false;
async function pushDbSnapshotToCloud() {
  if (!HF_TOKEN || !HF_REPO || isSyncing) return false;
  isSyncing = true;
  const tmpSnap = path.join(config.TMP_JUDGE_DIR, `cloud_snap_${Date.now()}.db`);
  try {
    const db = getDb();
    const escaped = tmpSnap.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escaped}'`);
    const fileBuf = fs.readFileSync(tmpSnap);
    const b64 = fileBuf.toString('base64');

    // Hugging Face Hub NDJSON direct commit endpoint (works for files <= 15MB without LFS complexity)
    const ndjson =
      JSON.stringify({
        key: 'header',
        value: { summary: `Auto-sync SQLite ${new Date().toISOString()}` },
      }) +
      '\n' +
      JSON.stringify({
        key: 'file',
        value: {
          content: b64,
          path: REMOTE_FILENAME,
          encoding: 'base64',
        },
      }) +
      '\n';

    const url = `https://huggingface.co/api/datasets/${HF_REPO}/commit/main`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${HF_TOKEN}`,
        'Content-Type': 'application/x-ndjson',
      },
      body: ndjson,
      signal: AbortSignal.timeout(25000),
    });
    return resp.ok;
  } catch (err) {
    return false;
  } finally {
    isSyncing = false;
    try {
      if (fs.existsSync(tmpSnap)) fs.unlinkSync(tmpSnap);
    } catch {}
  }
}

module.exports = {
  restoreDbFromCloudIfNeeded,
  pushDbSnapshotToCloud,
};
