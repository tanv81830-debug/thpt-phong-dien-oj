const crypto = require('crypto');
const nodemailer = require('nodemailer');
const config = require('../config');
const { getDb, getSetting, setSetting, getTodayVN } = require('../db');

// Anti-spam rate limiters
// 1) Unknown chat_ids: max 1 reply per 1 hour (3,600,000 ms)
const strangerReplyCooldown = new Map();
// 2) Command rate limiter per chat_id: max 10 commands per 60 seconds
const commandBuckets = new Map();

let pollingRunning = false;
let pollingAbortController = null;
let customTransport = null; // Injectable mock sender for unit/integration tests

function setCustomZaloSender(fn) {
  customTransport = fn;
}

function resetRateLimiters() {
  strangerReplyCooldown.clear();
  commandBuckets.clear();
}

function getEffectiveTeacherJoinCode(db) {
  const fromDb = getSetting(db, 'teacher_join_code', '').trim();
  if (fromDb.length >= 6) return fromDb;
  return (config.TEACHER_JOIN_CODE || '').trim();
}

/**
 * Constant-time comparison using SHA-256 digests so length/content never leak via timing
 */
function constantTimeVerifyCode(inputCode, expectedCode) {
  if (!inputCode || !expectedCode || String(expectedCode).length < 6) {
    return false;
  }
  const h1 = crypto.createHash('sha256').update(String(inputCode), 'utf8').digest();
  const h2 = crypto.createHash('sha256').update(String(expectedCode), 'utf8').digest();
  return crypto.timingSafeEqual(h1, h2);
}

/**
 * Redact tokens, join codes, and registration message bodies from error/log strings
 */
function sanitizeError(err) {
  let msg = err && err.message ? String(err.message) : String(err || 'Unknown error');
  if (config.ZALO_BOT_TOKEN) {
    msg = msg.split(config.ZALO_BOT_TOKEN).join('***REDACTED_TOKEN***');
  }
  if (config.TELEGRAM_BOT_TOKEN) {
    msg = msg.split(config.TELEGRAM_BOT_TOKEN).join('***REDACTED_TG_TOKEN***');
  }
  if (config.TEACHER_JOIN_CODE) {
    msg = msg.split(config.TEACHER_JOIN_CODE).join('***REDACTED_CODE***');
  }
  try {
    const db = getDb();
    const dbCode = getSetting(db, 'teacher_join_code', '').trim();
    if (dbCode) msg = msg.split(dbCode).join('***REDACTED_CODE***');
  } catch {}
  msg = msg.replace(/\/(dangky|dangkynhom)\s+\S+/gi, '/$1 ***');
  return msg.slice(0, 500);
}

function removeAccents(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function splitMessageChunks(text, maxLen = 1900) {
  const str = String(text || '');
  if (str.length <= maxLen) return [str];
  const lines = str.split('\n');
  const chunks = [];
  let cur = '';
  for (const line of lines) {
    if (line.length > maxLen) {
      if (cur) {
        chunks.push(cur);
        cur = '';
      }
      for (let i = 0; i < line.length; i += maxLen) {
        chunks.push(line.slice(i, i + maxLen));
      }
      continue;
    }
    if ((cur + '\n' + line).length > maxLen && cur.length > 0) {
      chunks.push(cur);
      cur = line;
    } else {
      cur = cur ? cur + '\n' + line : line;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

async function sendZaloRaw(chatId, text) {
  const chunks = splitMessageChunks(text, 1900);
  if (customTransport) {
    for (const chunk of chunks) {
      await customTransport(String(chatId), chunk);
    }
    return;
  }
  if (!config.ZALO_BOT_TOKEN) {
    throw new Error('Chưa cấu hình ZALO_BOT_TOKEN trong file .env');
  }
  for (const chunk of chunks) {
    const url = `https://bot-api.zaloplatforms.com/bot${config.ZALO_BOT_TOKEN}/sendMessage`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: String(chatId), text: chunk }),
      signal: AbortSignal.timeout(12000),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.ok === false) {
      throw new Error(data.description || `HTTP ${resp.status} khi gọi Zalo Bot API`);
    }
  }
}

async function setZaloWebhook(webhookUrl, secretToken = config.ZALO_WEBHOOK_SECRET) {
  if (!config.ZALO_BOT_TOKEN) {
    throw new Error('Chưa cấu hình ZALO_BOT_TOKEN trong file .env');
  }
  const url = `https://bot-api.zaloplatforms.com/bot${config.ZALO_BOT_TOKEN}/setWebhook`;
  const payload = { url: webhookUrl };
  if (secretToken) payload.secret_token = secretToken;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || data.ok === false) {
    throw new Error(data.description || `HTTP ${resp.status} khi cài đặt Webhook Zalo`);
  }
  return data;
}

async function sendFallbackNotification(subject, text) {
  if (config.TELEGRAM_BOT_TOKEN && config.TELEGRAM_CHAT_ID) {
    const tgUrl = `https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/sendMessage`;
    const resp = await fetch(tgUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: config.TELEGRAM_CHAT_ID, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (resp.ok) return { channel: 'telegram', target: config.TELEGRAM_CHAT_ID };
  }

  if (config.SMTP_HOST && config.SMTP_USER && config.ALERT_EMAIL_TO) {
    const transporter = nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      secure: config.SMTP_PORT === 465,
      auth: { user: config.SMTP_USER, pass: config.SMTP_PASS },
    });
    await transporter.sendMail({
      from: config.SMTP_USER,
      to: config.ALERT_EMAIL_TO,
      subject,
      text,
    });
    return { channel: 'email', target: config.ALERT_EMAIL_TO };
  }

  return null;
}

/**
 * Send notification to a recipient and log to notification_logs (never logging secrets)
 */
async function sendAndLog({ recipientName, chatId, content, reportType = 'daily' }) {
  const db = getDb();
  try {
    await sendZaloRaw(chatId, content);
    db.prepare(`
      INSERT INTO notification_logs (channel, recipient_name, recipient_target, report_type, content, status)
      VALUES ('zalo', ?, ?, ?, ?, 'success')
    `).run(recipientName, String(chatId), reportType, content);
    return { ok: true, channel: 'zalo' };
  } catch (err) {
    const cleanErr = sanitizeError(err);
    console.error(`[Notifier] Zalo gửi thất bại (${recipientName}):`, cleanErr);
    db.prepare(`
      INSERT INTO notification_logs (channel, recipient_name, recipient_target, report_type, content, status, error_message)
      VALUES ('zalo', ?, ?, ?, ?, 'failed', ?)
    `).run(recipientName, String(chatId), reportType, content, cleanErr);

    try {
      const fb = await sendFallbackNotification(`[THPT Phong Điền OJ] ${reportType.toUpperCase()}`, content);
      if (fb) {
        db.prepare(`
          INSERT INTO notification_logs (channel, recipient_name, recipient_target, report_type, content, status)
          VALUES (?, ?, ?, ?, ?, 'success')
        `).run(fb.channel, `${recipientName} (Dự phòng)`, fb.target, reportType, content);
      }
    } catch (fbErr) {
      console.error('[Notifier] Kênh dự phòng lỗi:', sanitizeError(fbErr));
    }

    return { ok: false, error: cleanErr };
  }
}

/**
 * Notify default/admin recipients when a new teacher or group self-registers
 */
async function notifyAdminsNewRegistration(labelText, excludeChatId) {
  const db = getDb();
  const admins = db.prepare(`
    SELECT chat_id, name FROM zalo_recipients
    WHERE active = 1 AND is_blocked = 0 AND created_by IN ('env', 'admin') AND chat_id != ?
  `).all(String(excludeChatId));

  for (const adm of admins) {
    try {
      await sendZaloRaw(adm.chat_id, `🔔 Giáo viên mới đăng ký nhận báo cáo: ${labelText}`);
    } catch {}
  }
}

function calculateStudentStreak(db, userId, quota, holidaysSet) {
  let streak = 0;
  const now = new Date();
  for (let i = 0; i < 120; i++) {
    const dStr = getTodayVN(new Date(now.getTime() - i * 86400000));
    const cnt = db
      .prepare('SELECT COUNT(DISTINCT problem_id) AS c FROM submissions WHERE user_id = ? AND is_first_ac = 1 AND ac_date_vn = ?')
      .get(userId, dStr).c;
    if (cnt >= quota) {
      streak++;
    } else if (i === 0) {
      continue;
    } else if (holidaysSet.has(dStr)) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

/**
 * Compute student progress on a given Vietnam date (YYYY-MM-DD)
 */
function getStudentDailyStats(dateVN = getTodayVN()) {
  const db = getDb();
  const defaultQuota = parseInt(getSetting(db, 'daily_quota', String(config.DAILY_QUOTA)), 10) || 5;

  const students = db.prepare(`
    SELECT u.id, u.username, u.full_name, u.class_id, u.daily_quota, u.current_week,
           u.last_login_at, u.last_active_at, c.name AS class_name, c.daily_quota AS class_quota
    FROM users u
    LEFT JOIN classes c ON c.id = u.class_id
    WHERE u.role = 'student' AND u.is_locked = 0
    ORDER BY u.id ASC
  `).all();

  return students.map((st) => {
    const quota = st.daily_quota ?? st.class_quota ?? defaultQuota;
    const acRow = db.prepare(`
      SELECT COUNT(DISTINCT problem_id) AS cnt
      FROM submissions
      WHERE user_id = ? AND is_first_ac = 1 AND ac_date_vn = ?
    `).get(st.id, dateVN);

    const activeRow = db.prepare(`
      SELECT submit_count, active_seconds FROM user_daily_activity WHERE user_id = ? AND date_vn = ?
    `).get(st.id, dateVN);

    const acToday = acRow ? Number(acRow.cnt) : 0;
    const loggedToday =
      Boolean(activeRow && (activeRow.submit_count > 0 || activeRow.active_seconds > 0)) ||
      (st.last_login_at && getTodayVN(new Date(st.last_login_at)) === dateVN);

    return {
      ...st,
      quota,
      acToday,
      metQuota: acToday >= quota,
      loggedToday,
    };
  });
}

function formatDateDisplayVN(dateVN) {
  const [y, m, d] = dateVN.split('-');
  return `${d}/${m}/${y}`;
}

function buildDailyReportMessage(dateVN = getTodayVN(), classId = null) {
  let stats = getStudentDailyStats(dateVN);
  if (classId) {
    stats = stats.filter((s) => s.class_id === classId);
  }
  const total = stats.length;
  const metCount = stats.filter((s) => s.metQuota).length;
  const missed = stats.filter((s) => !s.metQuota);

  if (missed.length === 0) {
    return (
      `✅ BÁO CÁO NGÀY ${formatDateDisplayVN(dateVN)} - Đội tuyển Tin THPT Phong Điền\n` +
      `Tuyệt vời! Cả ${metCount}/${total} học sinh đều hoàn thành chỉ tiêu:\n` +
      stats.map((s, idx) => `${idx + 1}. ${s.full_name} - ${s.acToday}/${s.quota} bài (Tuần ${s.current_week})`).join('\n') +
      `\nXem chi tiết: ${config.PUBLIC_URL}/admin/progress`
    );
  }

  const lines = missed.map((s, idx) => {
    const loginNote = s.loggedToday ? `Tuần ${s.current_week}` : 'không đăng nhập';
    return `${idx + 1}. ${s.full_name} - ${s.acToday}/${s.quota} bài (${loginNote})`;
  });

  const quotaTitle = missed[0]?.quota || 5;
  return (
    `⚠️ BÁO CÁO NGÀY ${formatDateDisplayVN(dateVN)} - Đội tuyển Tin THPT Phong Điền\n` +
    `Học sinh chưa đạt chỉ tiêu ${quotaTitle} bài:\n` +
    lines.join('\n') +
    `\nĐạt chỉ tiêu: ${metCount}/${total} học sinh.\n` +
    `Xem chi tiết: ${config.PUBLIC_URL}/admin/progress`
  );
}

function buildTodayProgressCommandMessage(classId = null) {
  const todayVN = getTodayVN();
  let stats = getStudentDailyStats(todayVN);
  if (classId) stats = stats.filter((s) => s.class_id === classId);
  const metCount = stats.filter((s) => s.metQuota).length;

  const lines = stats.map((s, i) => {
    const icon = s.metQuota ? '✅' : '⏳';
    return `${i + 1}. ${icon} ${s.full_name}: ${s.acToday}/${s.quota} bài AC (Tuần ${s.current_week})`;
  });

  return (
    `📅 TIẾN ĐỘ HÔM NAY (${formatDateDisplayVN(todayVN)}) - THPT Phong Điền\n` +
    lines.join('\n') +
    `\nĐạt chỉ tiêu: ${metCount}/${stats.length} học sinh.`
  );
}

function buildWeeklyReportMessage() {
  const db = getDb();
  const today = new Date();
  const dates = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    dates.push(getTodayVN(d));
  }
  const startDate = dates[0];
  const endDate = dates[dates.length - 1];
  const holidaysSet = new Set(
    db.prepare('SELECT date_vn FROM holidays WHERE date_vn BETWEEN ? AND ?').all(startDate, endDate).map((r) => r.date_vn)
  );

  const students = getStudentDailyStats(endDate);
  const summary = students.map((st) => {
    let weekAc = 0;
    let daysMet = 0;
    let activeDaysRequired = 0;
    let consecutiveMissed = 0;
    let maxConsecutiveMissed = 0;

    for (const d of dates) {
      const cnt = db.prepare(
        'SELECT COUNT(DISTINCT problem_id) AS c FROM submissions WHERE user_id = ? AND is_first_ac = 1 AND ac_date_vn = ?'
      ).get(st.id, d).c;
      weekAc += cnt;
      if (!holidaysSet.has(d)) {
        activeDaysRequired++;
        if (cnt >= st.quota) {
          daysMet++;
          consecutiveMissed = 0;
        } else {
          consecutiveMissed++;
          if (consecutiveMissed > maxConsecutiveMissed) maxConsecutiveMissed = consecutiveMissed;
        }
      }
    }
    return { ...st, weekAc, daysMet, activeDaysRequired, maxConsecutiveMissed };
  });

  const totalWeekAc = summary.reduce((acc, s) => acc + s.weekAc, 0);
  const sortedTop = [...summary].sort((a, b) => b.weekAc - a.weekAc);
  const hardestWorker = sortedTop[0];

  let text =
    `📊 BÁO CÁO TUẦN (${formatDateDisplayVN(startDate)} → ${formatDateDisplayVN(endDate)})\n` +
    `Đội tuyển Tin THPT Phong Điền\n` +
    `• Tổng bài AC mới toàn đội: ${totalWeekAc} bài\n`;

  if (hardestWorker) {
    text += `• Chăm chỉ nhất: 🏆 ${hardestWorker.full_name} (${hardestWorker.weekAc} bài AC)\n`;
  }
  text += `\nChi tiết đạt/thiếu chỉ tiêu từng học sinh:\n`;
  for (let i = 0; i < summary.length; i++) {
    const s = summary[i];
    const statusNote =
      s.daysMet === s.activeDaysRequired
        ? '✅ Đạt đủ cả tuần'
        : `⚠️ Đạt ${s.daysMet}/${s.activeDaysRequired} ngày${
            s.maxConsecutiveMissed >= 2 ? ` (thiếu ${s.maxConsecutiveMissed} ngày liên tiếp)` : ''
          }`;
    text += `${i + 1}. ${s.full_name}: ${s.weekAc} bài AC (Tuần ${s.current_week}) — ${statusNote}\n`;
  }
  text += `Xem chi tiết: ${config.PUBLIC_URL}/admin/progress`;
  return text;
}

function buildStudentListWithStreakMessage(classId = null) {
  const db = getDb();
  const todayVN = getTodayVN();
  let stats = getStudentDailyStats(todayVN);
  if (classId) stats = stats.filter((s) => s.class_id === classId);
  const holidays = new Set(db.prepare('SELECT date_vn FROM holidays').all().map((h) => h.date_vn));

  const lines = stats.map((st, idx) => {
    const streak = calculateStudentStreak(db, st.id, st.quota, holidays);
    const totalAc = db
      .prepare("SELECT COUNT(DISTINCT problem_id) AS c FROM submissions WHERE user_id = ? AND verdict = 'AC'")
      .get(st.id).c;
    return `${idx + 1}. ${st.full_name} (@${st.username}) — Tuần ${st.current_week} | Hôm nay: ${st.acToday}/${st.quota} | Tổng: ${totalAc} AC | 🔥 Streak: ${streak} ngày`;
  });

  return `👥 DANH SÁCH HỌC SINH ĐỘI TUYỂN (${stats.length} em):\n` + (lines.join('\n') || 'Chưa có học sinh.');
}

function buildSingleStudentDetailMessage(st) {
  const db = getDb();
  const totalAc = db
    .prepare("SELECT COUNT(DISTINCT problem_id) AS c FROM submissions WHERE user_id = ? AND verdict = 'AC'")
    .get(st.id).c;
  const totalSub = db.prepare('SELECT COUNT(*) AS c FROM submissions WHERE user_id = ?').get(st.id).c;
  const lastSub = db
    .prepare(`
      SELECT s.created_at, s.verdict, p.code
      FROM submissions s JOIN problems p ON p.id = s.problem_id
      WHERE s.user_id = ? ORDER BY s.id DESC LIMIT 1
    `)
    .get(st.id);

  const topicStats = db
    .prepare(`
      SELECT t.order_index, t.title,
             COUNT(DISTINCT p.id) AS tot,
             COUNT(DISTINCT CASE WHEN s.verdict = 'AC' THEN p.id END) AS ac
      FROM topics t
      LEFT JOIN problems p ON p.topic_id = t.id AND p.status = 'published'
      LEFT JOIN submissions s ON s.problem_id = p.id AND s.user_id = ? AND s.verdict = 'AC'
      GROUP BY t.id
      ORDER BY t.order_index ASC
    `)
    .all(st.id);

  const topicLines = topicStats.map((t) => {
    const pct = t.tot > 0 ? Math.round((t.ac / t.tot) * 100) : 0;
    const shortTitle = t.title.replace(/^\d+\.\s*/, '');
    return `  - ${shortTitle}: ${t.ac}/${t.tot} (${pct}%)`;
  });

  const lastSubStr = lastSub
    ? `${new Date(lastSub.created_at).toLocaleString('vi-VN', { timeZone: config.TZ })} (${lastSub.code} - ${lastSub.verdict})`
    : 'Chưa có lượt nộp nào';

  return (
    `👤 HỌC SINH: ${st.full_name} (@${st.username})\n` +
    `• Tuần hiện tại: Tuần ${st.current_week}/8\n` +
    `• Bài AC hôm nay: ${st.acToday}/${st.quota} bài ${st.metQuota ? '✅' : '⚠️'}\n` +
    `• Tích lũy: ${totalAc} bài AC / ${totalSub} lượt nộp\n` +
    `• Lần nộp gần nhất: ${lastSubStr}\n` +
    `• Tỉ lệ AC theo chuyên đề:\n` +
    topicLines.join('\n')
  );
}

async function dispatchDailyQuotaReport({ forceSendEvenIfAllMet = false } = {}) {
  const db = getDb();
  const todayVN = getTodayVN();

  const holiday = db.prepare('SELECT title FROM holidays WHERE date_vn = ?').get(todayVN);
  if (holiday && !forceSendEvenIfAllMet) {
    console.log(`[Notifier] Hôm nay (${todayVN}) là ngày nghỉ (${holiday.title}) -> bỏ qua tính chỉ tiêu.`);
    return { skipped: true, reason: `Ngày nghỉ: ${holiday.title}` };
  }

  const stats = getStudentDailyStats(todayVN);
  const anyMissed = stats.some((s) => !s.metQuota);
  if (!anyMissed && !forceSendEvenIfAllMet) {
    return { skipped: true, reason: 'Tất cả học sinh đã đạt chỉ tiêu hôm nay.' };
  }

  const recipients = db.prepare('SELECT * FROM zalo_recipients WHERE active = 1 AND is_blocked = 0').all();
  const results = [];
  for (const r of recipients) {
    const content = buildDailyReportMessage(todayVN, r.class_id || null);
    const res = await sendAndLog({
      recipientName: r.name,
      chatId: r.chat_id,
      content,
      reportType: 'daily',
    });
    results.push({ recipient: r.name, ...res });
  }
  return { skipped: false, results };
}

async function dispatchWeeklyReport() {
  const db = getDb();
  const recipients = db.prepare('SELECT * FROM zalo_recipients WHERE active = 1 AND is_blocked = 0').all();
  const content = buildWeeklyReportMessage();
  const results = [];
  for (const r of recipients) {
    const res = await sendAndLog({
      recipientName: r.name,
      chatId: r.chat_id,
      content,
      reportType: 'weekly',
    });
    results.push({ recipient: r.name, ...res });
  }
  return results;
}

function checkCommandRateLimit(chatId) {
  const now = Date.now();
  const win = (commandBuckets.get(chatId) || []).filter((ts) => now - ts < 60000);
  if (win.length >= 10) {
    commandBuckets.set(chatId, win);
    return false;
  }
  win.push(now);
  commandBuckets.set(chatId, win);
  return true;
}

/**
 * Verify join code with brute-force protection (max 5 failed attempts -> lock 24h)
 */
function verifyJoinCodeWithLockout(db, chatId, candidateCode) {
  const nowMs = Date.now();
  const row = db.prepare('SELECT * FROM zalo_join_attempts WHERE chat_id = ?').get(chatId);
  if (row && row.locked_until) {
    const lockUntilMs = new Date(row.locked_until).getTime();
    if (lockUntilMs > nowMs) {
      return { ok: false, locked: true };
    }
    // Lock expired -> reset fail_count
    db.prepare('UPDATE zalo_join_attempts SET fail_count = 0, locked_until = NULL, updated_at = CURRENT_TIMESTAMP WHERE chat_id = ?').run(chatId);
  }

  const secretCode = getEffectiveTeacherJoinCode(db);
  if (constantTimeVerifyCode(candidateCode, secretCode)) {
    db.prepare('DELETE FROM zalo_join_attempts WHERE chat_id = ?').run(chatId);
    return { ok: true, locked: false };
  }

  const currentFail = (row && (!row.locked_until || new Date(row.locked_until).getTime() <= nowMs) ? row.fail_count : 0) + 1;
  // Lock for 24h once fail_count >= 5 (or > 5)
  if (currentFail >= 5) {
    const lockedUntilIso = new Date(nowMs + 24 * 3600 * 1000).toISOString();
    db.prepare(`
      INSERT INTO zalo_join_attempts (chat_id, fail_count, locked_until, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(chat_id) DO UPDATE SET
        fail_count = excluded.fail_count,
        locked_until = excluded.locked_until,
        updated_at = CURRENT_TIMESTAMP
    `).run(chatId, currentFail, lockedUntilIso);
    return { ok: false, locked: true, failCount: currentFail };
  }

  db.prepare(`
    INSERT INTO zalo_join_attempts (chat_id, fail_count, locked_until, updated_at)
    VALUES (?, ?, NULL, CURRENT_TIMESTAMP)
    ON CONFLICT(chat_id) DO UPDATE SET
      fail_count = excluded.fail_count,
      locked_until = NULL,
      updated_at = CURRENT_TIMESTAMP
  `).run(chatId, currentFail);
  return { ok: false, locked: false, failCount: currentFail };
}

function getHelpMessage(isGroup = false) {
  return (
    `🤖 DANH SÁCH LỆNH BOT TIN HỌC THPT PHONG ĐIỀN:\n` +
    `• /help — Xem danh sách lệnh\n` +
    `• /homnay — Tiến độ hôm nay của từng học sinh (x/5 bài AC)\n` +
    `• /homqua — Báo cáo kết quả ngày hôm qua\n` +
    `• /tuan — Báo cáo tuần (tổng AC, đạt/thiếu chỉ tiêu, chăm nhất)\n` +
    `• /hs <tên> — Chi tiết 1 học sinh (không phân biệt dấu/hoa thường)\n` +
    `• /ds — Danh sách học sinh kèm chuỗi ngày đạt chỉ tiêu (streak 🔥)\n` +
    (isGroup
      ? `• /dangkynhom <mã> — Đăng ký nhận báo cáo cho nhóm\n• /huynhom — Ngừng gửi báo cáo vào nhóm`
      : `• /dangky <mã> <họ tên> — Giáo viên tự đăng ký nhận báo cáo\n• /huy — Tạm ngừng nhận báo cáo`)
  );
}

/**
 * Process incoming Zalo Bot update (from getUpdates polling or setWebhook)
 */
async function handleIncomingZaloUpdate(updateObj) {
  const db = getDb();
  const root = updateObj?.result && updateObj.result.message ? updateObj.result : updateObj;
  const msg = root?.message || root;
  if (!msg) return { handled: false, reason: 'empty' };

  // Deduplicate by message_id so the same message is never processed twice
  const msgId = String(
    msg.message_id || msg.msg_id || root?.message_id || root?.event_id || ''
  ).trim();
  const chatId = String(msg.chat?.id || msg.from?.id || '').trim();
  const chatType = String(msg.chat?.chat_type || 'PRIVATE').toUpperCase() === 'GROUP' ? 'GROUP' : 'PRIVATE';
  const senderName = String(msg.from?.display_name || msg.from?.name || msg.chat?.name || 'Giáo viên').trim();
  let textRaw = String(msg.text ?? '').trim();

  if (!chatId || !textRaw) return { handled: false, reason: 'no_text' };

  if (msgId) {
    const seen = db.prepare('SELECT 1 FROM zalo_processed_messages WHERE message_id = ?').get(msgId);
    if (seen) {
      return { handled: false, reason: 'duplicate_message_id' };
    }
    db.prepare('INSERT INTO zalo_processed_messages (message_id, chat_id) VALUES (?, ?)').run(msgId, chatId);
    // Keep table compact on 1GB VPS (prune old entries > 5000 rows occasionally)
    if (Math.random() < 0.02) {
      db.exec(`
        DELETE FROM zalo_processed_messages
        WHERE rowid NOT IN (SELECT rowid FROM zalo_processed_messages ORDER BY rowid DESC LIMIT 5000)
      `);
    }
  }

  // In GROUP chats, Zalo delivers messages that @mention the bot (e.g. "@Bot Name /dangkynhom ...")
  if (chatType === 'GROUP' && textRaw.startsWith('@')) {
    const slashIdx = textRaw.indexOf('/');
    if (slashIdx > 0) {
      textRaw = textRaw.slice(slashIdx).trim();
    }
  }

  // In GROUP chats, ignore normal conversation NOT starting with '/' so the bot never disturbs teachers
  if (chatType === 'GROUP' && !textRaw.startsWith('/')) {
    return { handled: false, reason: 'group_non_command_ignored' };
  }

  // Check if Admin explicitly blocked this chat_id
  const existingRec = db.prepare('SELECT * FROM zalo_recipients WHERE chat_id = ?').get(chatId);
  if (existingRec && existingRec.is_blocked) {
    return { handled: false, reason: 'blocked_by_admin' };
  }

  const tokens = textRaw.split(/\s+/);
  const cmd = tokens[0].toLowerCase();

  // Rate limit commands: max 10 commands / minute per chat_id
  if (textRaw.startsWith('/') && !checkCommandRateLimit(chatId)) {
    return { handled: false, reason: 'rate_limited_10_per_min' };
  }

  // -----------------------------------------------------------------
  // A. Legacy 6-digit temporary Admin pairing code support (kept intact)
  // -----------------------------------------------------------------
  if (chatType === 'PRIVATE' && /^\d{6}$/.test(textRaw)) {
    const nowIso = new Date().toISOString();
    const pairRow = db
      .prepare('SELECT * FROM zalo_pair_codes WHERE code = ? AND used_by_chat_id IS NULL AND expires_at > ?')
      .get(textRaw, nowIso);
    if (pairRow) {
      db.prepare('UPDATE zalo_pair_codes SET used_by_chat_id = ? WHERE id = ?').run(chatId, pairRow.id);
      db.prepare(`
        INSERT INTO zalo_recipients (name, phone, chat_id, type, class_id, is_active, active, is_blocked, created_by)
        VALUES (?, ?, ?, 'PRIVATE', ?, 1, 1, 0, 'admin')
        ON CONFLICT(chat_id) DO UPDATE SET name = excluded.name, is_active = 1, active = 1
      `).run(pairRow.label_name || senderName, pairRow.phone || '', chatId, pairRow.class_id || null);

      await sendZaloRaw(
        chatId,
        `✅ Đăng ký thành công! Thầy/cô sẽ nhận báo cáo lúc 22:00 mỗi ngày. Gõ /help để xem lệnh.`
      );
      return { handled: true, action: 'pair_code_joined' };
    }
  }

  // -----------------------------------------------------------------
  // B. /help is safe to display (contains NO student info)
  // -----------------------------------------------------------------
  if (cmd === '/help') {
    await sendZaloRaw(chatId, getHelpMessage(chatType === 'GROUP'));
    return { handled: true, action: 'help' };
  }

  // -----------------------------------------------------------------
  // C. Method 1: Private Teacher Self-Registration: /dangky <mã> <họ tên>
  // -----------------------------------------------------------------
  if (cmd === '/dangky') {
    if (chatType === 'GROUP') {
      await sendZaloRaw(chatId, 'Trong nhóm Zalo, vui lòng dùng lệnh: /dangkynhom <mã>');
      return { handled: true, action: 'wrong_chat_type' };
    }
    if (existingRec && existingRec.active === 1) {
      await sendZaloRaw(chatId, 'Thầy/cô đã đăng ký trước đó');
      return { handled: true, action: 'already_registered' };
    }

    const inputCode = tokens[1] || '';
    const fullNameInput = tokens.slice(2).join(' ').trim() || senderName;
    if (!inputCode || tokens.length < 3) {
      await sendZaloRaw(chatId, 'Cú pháp đăng ký: /dangky <mã> <họ tên>');
      return { handled: true, action: 'invalid_syntax' };
    }

    const check = verifyJoinCodeWithLockout(db, chatId, inputCode);
    if (!check.ok) {
      if (check.locked) {
        await sendZaloRaw(chatId, 'Sai mã quá nhiều lần, thử lại sau 24 giờ');
        return { handled: true, action: 'locked_24h' };
      }
      await sendZaloRaw(chatId, `Mã đăng ký không đúng (lần ${check.failCount}/5). Vui lòng kiểm tra lại.`);
      return { handled: true, action: 'wrong_code' };
    }

    const reportTime = getSetting(db, 'report_time', config.REPORT_TIME || '22:00');
    db.prepare(`
      INSERT INTO zalo_recipients (name, phone, chat_id, type, is_active, active, is_blocked, created_by)
      VALUES (?, '', ?, 'PRIVATE', 1, 1, 0, 'self')
      ON CONFLICT(chat_id) DO UPDATE SET
        name = excluded.name,
        type = 'PRIVATE',
        is_active = 1,
        active = 1,
        created_by = CASE WHEN zalo_recipients.created_by = 'env' THEN 'env' ELSE 'self' END
    `).run(fullNameInput, chatId);

    await sendZaloRaw(
      chatId,
      `✅ Đăng ký thành công! Thầy/cô sẽ nhận báo cáo lúc ${reportTime} mỗi ngày. Gõ /help để xem lệnh.`
    );
    await notifyAdminsNewRegistration(fullNameInput, chatId);
    return { handled: true, action: 'registered_private' };
  }

  // -----------------------------------------------------------------
  // D. Method 2: Group Registration: /dangkynhom <mã>
  // -----------------------------------------------------------------
  if (cmd === '/dangkynhom') {
    if (chatType !== 'GROUP') {
      await sendZaloRaw(chatId, 'Lệnh /dangkynhom chỉ dùng trong nhóm Zalo. Chat riêng vui lòng dùng: /dangky <mã> <họ tên>');
      return { handled: true, action: 'wrong_chat_type' };
    }
    if (existingRec && existingRec.active === 1) {
      await sendZaloRaw(chatId, 'Nhóm này đã được đăng ký nhận báo cáo trước đó.');
      return { handled: true, action: 'already_registered_group' };
    }

    const inputCode = tokens[1] || '';
    if (!inputCode) {
      await sendZaloRaw(chatId, 'Cú pháp đăng ký nhóm: /dangkynhom <mã>');
      return { handled: true, action: 'invalid_syntax' };
    }

    const check = verifyJoinCodeWithLockout(db, chatId, inputCode);
    if (!check.ok) {
      if (check.locked) {
        await sendZaloRaw(chatId, 'Sai mã quá nhiều lần, thử lại sau 24 giờ');
        return { handled: true, action: 'locked_24h' };
      }
      await sendZaloRaw(chatId, `Mã đăng ký nhóm không đúng (lần ${check.failCount}/5).`);
      return { handled: true, action: 'wrong_code' };
    }

    const groupTitle = msg.chat?.name || msg.chat?.title || `Nhóm Zalo Giáo viên (${senderName} đăng ký)`;
    db.prepare(`
      INSERT INTO zalo_recipients (name, phone, chat_id, type, is_active, active, is_blocked, created_by)
      VALUES (?, '', ?, 'GROUP', 1, 1, 0, 'self')
      ON CONFLICT(chat_id) DO UPDATE SET
        type = 'GROUP',
        is_active = 1,
        active = 1,
        created_by = 'self'
    `).run(groupTitle, chatId);

    await sendZaloRaw(chatId, '✅ Nhóm đã được đăng ký nhận báo cáo');
    await notifyAdminsNewRegistration(`${groupTitle} [Nhóm]`, chatId);
    return { handled: true, action: 'registered_group' };
  }

  // -----------------------------------------------------------------
  // E. Unsubscribe Commands: /huy (private) & /huynhom (group)
  // -----------------------------------------------------------------
  if (cmd === '/huy' && chatType === 'PRIVATE' && existingRec && existingRec.active === 1) {
    db.prepare('UPDATE zalo_recipients SET active = 0, is_active = 0 WHERE chat_id = ?').run(chatId);
    await sendZaloRaw(chatId, '🔕 Đã tạm ngừng nhận báo cáo hằng ngày. Nhắn /dangky <mã> <họ tên> bất kỳ lúc nào để bật lại.');
    return { handled: true, action: 'unsubscribed_private' };
  }

  if (cmd === '/huynhom' && chatType === 'GROUP' && existingRec && existingRec.active === 1) {
    db.prepare('UPDATE zalo_recipients SET active = 0, is_active = 0 WHERE chat_id = ?').run(chatId);
    await sendZaloRaw(chatId, '🔕 Đã ngừng gửi báo cáo tự động vào nhóm.');
    return { handled: true, action: 'unsubscribed_group' };
  }

  // -----------------------------------------------------------------
  // F. STRICT WHITELIST CHECK FOR ALL DATA COMMANDS
  // -----------------------------------------------------------------
  const whitelisted = db
    .prepare('SELECT * FROM zalo_recipients WHERE chat_id = ? AND active = 1 AND is_blocked = 0')
    .get(chatId);

  if (!whitelisted) {
    // Strangers only receive at most 1 rejection message per hour (3,600,000 ms)
    const now = Date.now();
    const lastSent = strangerReplyCooldown.get(chatId) || 0;
    if (now - lastSent >= 3600 * 1000) {
      strangerReplyCooldown.set(chatId, now);
      await sendZaloRaw(
        chatId,
        'Bạn chưa có quyền sử dụng bot. Giáo viên vui lòng nhắn: /dangky <mã> <họ tên>'
      );
      return { handled: true, action: 'unauthorized_replied' };
    }
    return { handled: false, reason: 'unauthorized_throttled' };
  }

  // -----------------------------------------------------------------
  // G. AUTHORIZED DATA COMMANDS (/homnay, /homqua, /tuan, /hs, /ds)
  // -----------------------------------------------------------------
  if (cmd === '/homnay') {
    await sendZaloRaw(chatId, buildTodayProgressCommandMessage(whitelisted.class_id || null));
    return { handled: true, action: 'cmd_homnay' };
  }

  if (cmd === '/homqua') {
    const yesterdayVN = getTodayVN(new Date(Date.now() - 86400000));
    await sendZaloRaw(chatId, buildDailyReportMessage(yesterdayVN, whitelisted.class_id || null));
    return { handled: true, action: 'cmd_homqua' };
  }

  if (cmd === '/tuan') {
    await sendZaloRaw(chatId, buildWeeklyReportMessage());
    return { handled: true, action: 'cmd_tuan' };
  }

  if (cmd === '/ds') {
    await sendZaloRaw(chatId, buildStudentListWithStreakMessage(whitelisted.class_id || null));
    return { handled: true, action: 'cmd_ds' };
  }

  if (cmd === '/hs') {
    const rawQuery = tokens.slice(1).join(' ').trim();
    if (!rawQuery) {
      await sendZaloRaw(chatId, 'Vui lòng nhập tên học sinh. Ví dụ: /hs Minh hoặc /hs Khanh Linh');
      return { handled: true, action: 'cmd_hs_empty' };
    }
    const normQuery = removeAccents(rawQuery);
    const allStudents = getStudentDailyStats(getTodayVN());
    const matched = allStudents.filter(
      (s) =>
        removeAccents(s.full_name).includes(normQuery) ||
        removeAccents(s.username).includes(normQuery)
    );

    if (matched.length === 0) {
      await sendZaloRaw(chatId, `Không tìm thấy học sinh nào khớp với "${rawQuery}". Gõ /ds để xem danh sách đội tuyển.`);
      return { handled: true, action: 'cmd_hs_not_found' };
    }

    if (matched.length > 1) {
      const exactMatch = matched.find(
        (s) => removeAccents(s.username) === normQuery || removeAccents(s.full_name) === normQuery
      );
      if (exactMatch) {
        await sendZaloRaw(chatId, buildSingleStudentDetailMessage(exactMatch));
        return { handled: true, action: 'cmd_hs_exact' };
      }
      const choices = matched
        .map((s, idx) => `${idx + 1}. ${s.full_name} — gõ: /hs ${s.username}`)
        .join('\n');
      await sendZaloRaw(
        chatId,
        `🔎 Tìm thấy ${matched.length} học sinh khớp với "${rawQuery}". Vui lòng chọn cụ thể:\n${choices}`
      );
      return { handled: true, action: 'cmd_hs_multiple' };
    }

    await sendZaloRaw(chatId, buildSingleStudentDetailMessage(matched[0]));
    return { handled: true, action: 'cmd_hs_single' };
  }

  await sendZaloRaw(chatId, 'Lệnh không hợp lệ. Gõ /help để xem danh sách lệnh hỗ trợ.');
  return { handled: true, action: 'unknown_command' };
}

/**
 * Background Long Polling for Zalo Bot Platform getUpdates ({ timeout: 30 })
 * HTTP 408 (timeout) -> normal empty poll, retry immediately; network error -> wait 5s
 */
function startZaloPolling() {
  if (pollingRunning || !config.ZALO_BOT_TOKEN) return;
  pollingRunning = true;

  const loop = async () => {
    while (pollingRunning) {
      try {
        const db = getDb();
        const enabled = getSetting(db, 'zalo_enabled', '1') === '1';
        if (!enabled) {
          await new Promise((r) => setTimeout(r, 10000));
          continue;
        }
        pollingAbortController = new AbortController();
        const url = `https://bot-api.zaloplatforms.com/bot${config.ZALO_BOT_TOKEN}/getUpdates`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ timeout: 30 }),
          signal: pollingAbortController.signal,
        });

        if (resp.status === 408) {
          // Normal long-polling timeout on Zalo Bot Platform -> poll again immediately
          continue;
        }

        if (resp.ok) {
          const data = await resp.json().catch(() => null);
          if (data && data.ok !== false && data.result) {
            const items = Array.isArray(data.result) ? data.result : [data.result];
            for (const item of items) {
              await handleIncomingZaloUpdate(item);
            }
          }
          continue;
        }

        if (resp.status === 409 || resp.status === 401 || resp.status === 404) {
          // Webhook active or invalid token -> wait quietly
          await new Promise((r) => setTimeout(r, 30000));
        } else {
          await new Promise((r) => setTimeout(r, 5000));
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          // Network error -> wait 5 seconds then retry
          await new Promise((r) => setTimeout(r, 5000));
        }
      }
    }
  };

  loop();
}

function stopZaloPolling() {
  pollingRunning = false;
  if (pollingAbortController) {
    try {
      pollingAbortController.abort();
    } catch {}
  }
}

module.exports = {
  sendZaloRaw,
  setZaloWebhook,
  sendAndLog,
  getEffectiveTeacherJoinCode,
  constantTimeVerifyCode,
  verifyJoinCodeWithLockout,
  getStudentDailyStats,
  buildDailyReportMessage,
  buildTodayProgressCommandMessage,
  buildWeeklyReportMessage,
  buildStudentListWithStreakMessage,
  dispatchDailyQuotaReport,
  dispatchWeeklyReport,
  handleIncomingZaloUpdate,
  startZaloPolling,
  stopZaloPolling,
  sanitizeError,
  setCustomZaloSender,
  resetRateLimiters,
};
