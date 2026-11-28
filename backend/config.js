const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const PROBLEMS_STORAGE_DIR = path.join(DATA_DIR, 'problems');
const BACKUPS_DIR = path.join(ROOT_DIR, 'backups');
const TMP_JUDGE_DIR = path.join(ROOT_DIR, 'tmp_judge');

for (const dir of [DATA_DIR, UPLOADS_DIR, PROBLEMS_STORAGE_DIR, BACKUPS_DIR, TMP_JUDGE_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

process.env.TZ = process.env.TZ || 'Asia/Ho_Chi_Minh';

function getPublicUrl() {
  try {
    const dynPath = path.join(DATA_DIR, 'public_url.txt');
    if (fs.existsSync(dynPath)) {
      const u = fs.readFileSync(dynPath, 'utf8').trim();
      if (u) return u.replace(/\/+$/, '');
    }
  } catch {}
  const envUrl = process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 3000}`;
  return envUrl.replace(/\/+$/, '');
}

module.exports = {
  ROOT_DIR,
  DATA_DIR,
  UPLOADS_DIR,
  PROBLEMS_STORAGE_DIR,
  BACKUPS_DIR,
  TMP_JUDGE_DIR,
  DB_PATH: process.env.DB_PATH || path.join(DATA_DIR, 'phongdien_oj.db'),
  PORT: parseInt(process.env.PORT || '3000', 10),
  JWT_SECRET: process.env.JWT_SECRET || 'phongdien-oj-default-secret-change-in-prod-2026',
  ADMIN_USERNAME: (process.env.ADMIN_USERNAME || 'admin').trim(),
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'PhongDien@2026',
  ADMIN_FULLNAME: process.env.ADMIN_FULLNAME || 'Giáo viên Đội tuyển Tin THPT Phong Điền',
  DAILY_QUOTA: parseInt(process.env.DAILY_QUOTA || '5', 10),
  REMINDER_TIME: process.env.REMINDER_TIME || '20:00',
  REPORT_TIME: process.env.REPORT_TIME || '22:00',
  TZ: process.env.TZ || 'Asia/Ho_Chi_Minh',
  get PUBLIC_URL() {
    return getPublicUrl();
  },
  ZALO_BOT_TOKEN: (process.env.ZALO_BOT_TOKEN || '').trim(),
  TEACHER_ZALO_PHONE: (process.env.TEACHER_ZALO_PHONE || '0793723943').trim(),
  TEACHER_ZALO_CHAT_ID: (process.env.TEACHER_ZALO_CHAT_ID || '').trim(),
  TEACHER_JOIN_CODE: (process.env.TEACHER_JOIN_CODE || 'PHONGDIEN2026').trim(),
  ZALO_WEBHOOK_SECRET: (process.env.ZALO_WEBHOOK_SECRET || '').trim(),
  TELEGRAM_BOT_TOKEN: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
  TELEGRAM_CHAT_ID: (process.env.TELEGRAM_CHAT_ID || '').trim(),
  SMTP_HOST: (process.env.SMTP_HOST || '').trim(),
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587', 10),
  SMTP_USER: (process.env.SMTP_USER || '').trim(),
  SMTP_PASS: (process.env.SMTP_PASS || '').trim(),
  ALERT_EMAIL_TO: (process.env.ALERT_EMAIL_TO || '').trim(),
  CPP_COMPILER: process.env.CPP_COMPILER || 'g++',
  PYTHON_CMD: process.env.PYTHON_CMD || (process.platform === 'win32' ? 'python' : 'python3'),
  FPC_COMPILER: process.env.FPC_COMPILER || 'fpc',
  USE_ISOLATE: (process.env.USE_ISOLATE || 'auto').toLowerCase(),
  JUDGE_RUNNER_USER: process.env.JUDGE_RUNNER_USER || 'judge_runner',
};
