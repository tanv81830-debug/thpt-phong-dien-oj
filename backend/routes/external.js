const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const config = require('../config');
const { getDb } = require('../db');

const router = express.Router();

function requireExternalApiKey(req, res, next) {
  const expected = (process.env.EXTERNAL_API_KEY || '').trim();
  if (!expected) {
    return res.status(503).json({ error: 'EXTERNAL_API_KEY chưa được cấu hình trên máy chủ.' });
  }
  const provided = String(req.headers['x-api-key'] || req.query.api_key || '').trim();
  if (!provided) {
    return res.status(401).json({ error: 'Thiếu X-API-Key.' });
  }
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'API Key không hợp lệ.' });
  }
  next();
}

router.use(requireExternalApiKey);

router.get('/summary', (req, res) => {
  const db = getDb();
  const students = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'").get().c;
  const problems = db.prepare('SELECT COUNT(*) AS c FROM problems').get().c;
  const submissions = db.prepare('SELECT COUNT(*) AS c FROM submissions').get().c;
  const acSubmissions = db.prepare("SELECT COUNT(*) AS c FROM submissions WHERE verdict = 'AC'").get().c;
  const recipients = db.prepare('SELECT COUNT(*) AS c FROM zalo_recipients WHERE active = 1').get().c;
  res.json({
    ok: true,
    service: 'THPT Phong Điền OJ',
    students,
    problems,
    submissions,
    acSubmissions,
    activeZaloRecipients: recipients,
    timestamp: new Date().toISOString(),
  });
});

router.get('/students', (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT
        u.id,
        u.username,
        u.full_name,
        u.current_week,
        u.created_at,
        (SELECT COUNT(DISTINCT problem_id) FROM submissions s WHERE s.user_id = u.id AND s.verdict = 'AC') AS total_ac,
        (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id) AS total_submissions
      FROM users u
      WHERE u.role = 'student'
      ORDER BY total_ac DESC, u.id ASC
    `)
    .all();
  res.json({ ok: true, count: rows.length, students: rows });
});

router.get('/submissions', (req, res) => {
  const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT
        s.id,
        u.username,
        u.full_name,
        p.code AS problem_code,
        p.title AS problem_title,
        s.language,
        s.verdict,
        s.score,
        s.passed_tests,
        s.total_tests,
        s.exec_time_ms,
        s.created_at
      FROM submissions s
      JOIN users u ON u.id = s.user_id
      JOIN problems p ON p.id = s.problem_id
      ORDER BY s.id DESC
      LIMIT ?
    `)
    .all(limit);
  res.json({ ok: true, count: rows.length, submissions: rows });
});

router.get('/db', (req, res) => {
  fs.mkdirSync(config.TMP_JUDGE_DIR, { recursive: true });
  const tmpSnap = path.join(config.TMP_JUDGE_DIR, `ext_db_${Date.now()}.db`);
  try {
    const db = getDb();
    db.exec(`VACUUM INTO '${tmpSnap.replace(/'/g, "''")}'`);
    res.download(tmpSnap, 'phongdien_oj_latest.db', () => {
      try {
        if (fs.existsSync(tmpSnap)) fs.unlinkSync(tmpSnap);
      } catch {}
    });
  } catch (err) {
    try {
      if (fs.existsSync(tmpSnap)) fs.unlinkSync(tmpSnap);
    } catch {}
    res.status(500).json({ error: `Không thể xuất database: ${err.message}` });
  }
});

module.exports = router;
