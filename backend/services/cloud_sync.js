const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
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
      signal: AbortSignal.timeout(25000),
    });
    if (!resp.ok) {
      console.error(`[CloudSync] Không tải được bản sao lưu (HTTP ${resp.status})`);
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
 * Upload atomic SQLite snapshot to Private Hugging Face Dataset via proper Git LFS batch + Hub Commit API
 */
let isSyncing = false;
let lastUploadedSha = null;

async function pushDbSnapshotToCloud(reason = 'auto') {
  if (!HF_TOKEN || !HF_REPO || isSyncing) return false;
  isSyncing = true;
  fs.mkdirSync(config.TMP_JUDGE_DIR, { recursive: true });
  const tmpSnap = path.join(config.TMP_JUDGE_DIR, `cloud_snap_${Date.now()}.db`);
  try {
    const db = getDb();
    const escaped = tmpSnap.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escaped}'`);
    const fileBuf = fs.readFileSync(tmpSnap);
    const sha256 = crypto.createHash('sha256').update(fileBuf).digest('hex');
    const size = fileBuf.length;

    if (reason === 'auto' && sha256 === lastUploadedSha) {
      return true; // No DB changes since last sync
    }

    // 1. Request LFS batch upload URL
    const batchResp = await fetch(`https://huggingface.co/datasets/${HF_REPO}.git/info/lfs/objects/batch`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${HF_TOKEN}`,
        Accept: 'application/vnd.git-lfs+json',
        'Content-Type': 'application/vnd.git-lfs+json',
      },
      body: JSON.stringify({
        operation: 'upload',
        transfers: ['basic'],
        objects: [{ oid: sha256, size }],
        hash_algo: 'sha256',
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!batchResp.ok) {
      const txt = await batchResp.text().catch(() => '');
      console.error(`[CloudSync] LFS batch lỗi HTTP ${batchResp.status}: ${txt.slice(0, 200)}`);
      return false;
    }
    const batchData = await batchResp.json();
    const obj = batchData?.objects?.[0];
    const uploadAction = obj?.actions?.upload;

    // 2. Upload binary to LFS storage if not already present on HF
    if (uploadAction?.href) {
      const putResp = await fetch(uploadAction.href, {
        method: 'PUT',
        headers: uploadAction.header || {},
        body: fileBuf,
        signal: AbortSignal.timeout(30000),
      });
      if (!putResp.ok) {
        console.error(`[CloudSync] LFS PUT lỗi HTTP ${putResp.status}`);
        return false;
      }
      if (obj?.actions?.verify?.href) {
        await fetch(obj.actions.verify.href, {
          method: 'POST',
          headers: {
            ...(obj.actions.verify.header || {}),
            'Content-Type': 'application/vnd.git-lfs+json',
          },
          body: JSON.stringify({ oid: sha256, size }),
          signal: AbortSignal.timeout(15000),
        }).catch(() => {});
      }
    }

    // 3. Commit lfsFile pointer to main branch
    const ndjson =
      JSON.stringify({
        key: 'header',
        value: { summary: `Auto-sync SQLite (${reason}) ${new Date().toISOString()}` },
      }) +
      '\n' +
      JSON.stringify({
        key: 'lfsFile',
        value: {
          path: REMOTE_FILENAME,
          algo: 'sha256',
          oid: sha256,
          size,
        },
      }) +
      '\n';

    const commitResp = await fetch(`https://huggingface.co/api/datasets/${HF_REPO}/commit/main`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${HF_TOKEN}`,
        'Content-Type': 'application/x-ndjson',
      },
      body: ndjson,
      signal: AbortSignal.timeout(25000),
    });
    if (!commitResp.ok) {
      const txt = await commitResp.text().catch(() => '');
      console.error(`[CloudSync] Commit lỗi HTTP ${commitResp.status}: ${txt.slice(0, 200)}`);
      return false;
    }
    lastUploadedSha = sha256;
    console.log(`[CloudSync] ✅ Đã sao lưu SQLite (${(size / 1024).toFixed(1)} KB) lên Hugging Face!`);
    return true;
  } catch (err) {
    console.error('[CloudSync] Lỗi sao lưu đám mây:', err.message);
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
