const fs = require('fs');
const path = require('path');
const cron = require('node-cron');
const config = require('../config');
const { getDb, getSetting, getTodayVN } = require('../db');
const notifier = require('./notifier');

let lastDailySentDate = '';
let lastWeeklySentDate = '';

function performSqliteBackup() {
  try {
    const db = getDb();
    const stamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .slice(0, 19);
    const destFile = path.join(config.BACKUPS_DIR, `phongdien_oj_${stamp}.db`);
    const escapedDest = destFile.replace(/'/g, "''");

    // Safe atomic online backup using SQLite VACUUM INTO
    db.exec(`VACUUM INTO '${escapedDest}'`);

    // Retain the latest 14 backups
    const files = fs
      .readdirSync(config.BACKUPS_DIR)
      .filter((f) => f.startsWith('phongdien_oj_') && f.endsWith('.db'))
      .map((f) => ({
        name: f,
        fullPath: path.join(config.BACKUPS_DIR, f),
        mtime: fs.statSync(path.join(config.BACKUPS_DIR, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtime - a.mtime);

    for (let i = 14; i < files.length; i++) {
      try {
        fs.unlinkSync(files[i].fullPath);
      } catch {}
    }
    return { ok: true, file: path.basename(destFile), totalKept: Math.min(files.length, 14) };
  } catch (err) {
    console.error('[Backup] Lỗi sao lưu SQLite:', err.message);
    return { ok: false, error: err.message };
  }
}

function getCurrentTimeHHMM() {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return fmt.format(new Date());
}

function getCurrentWeekdayVN() {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: config.TZ,
    weekday: 'short',
  });
  return fmt.format(new Date()); // 'Sun', 'Mon', ...
}

function startSchedulers() {
  // Check every minute for configurable REPORT_TIME (default 22:00) & Sunday Weekly Report
  cron.schedule(
    '* * * * *',
    async () => {
      try {
        const db = getDb();
        const reportTime = getSetting(db, 'report_time', config.REPORT_TIME || '22:00');
        const nowHHMM = getCurrentTimeHHMM();
        const todayVN = getTodayVN();

        if (nowHHMM === reportTime && lastDailySentDate !== todayVN) {
          lastDailySentDate = todayVN;
          await notifier.dispatchDailyQuotaReport({ forceSendEvenIfAllMet: false });

          if (getCurrentWeekdayVN() === 'Sun' && lastWeeklySentDate !== todayVN) {
            lastWeeklySentDate = todayVN;
            await notifier.dispatchWeeklyReport();
          }
        }
      } catch (err) {
        console.error('[Scheduler] Lỗi cron báo cáo:', notifier.sanitizeError(err));
      }
    },
    { timezone: config.TZ }
  );

  // Daily SQLite backup at 02:00 AM Vietnam time (keep latest 14 backups)
  cron.schedule(
    '0 2 * * *',
    () => {
      performSqliteBackup();
    },
    { timezone: config.TZ }
  );
}

module.exports = {
  performSqliteBackup,
  startSchedulers,
  getCurrentTimeHHMM,
};
