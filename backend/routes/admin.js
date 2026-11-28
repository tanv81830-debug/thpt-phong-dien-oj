const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const AdmZip = require('adm-zip');
const XLSX = require('xlsx');

const config = require('../config');
const { getDb, getSetting, setSetting, getTodayVN } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const judge = require('../judge/engine');
const notifier = require('../services/notifier');
const { performSqliteBackup } = require('../services/scheduler');

const router = express.Router();

// STRICT ADMIN GUARD: All /api/admin/* endpoints return 401 if unauth, 403 if student!
router.use(requireAuth);
router.use(requireAdmin);

const upload = multer({
  dest: path.join(config.TMP_JUDGE_DIR, 'uploads_tmp'),
  limits: { fileSize: 80 * 1024 * 1024 }, // 80MB max for multi-problem zip
});

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function randomPassword(len = 8) {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function saveProblemTestsToDisk(problemId, testItems) {
  const db = getDb();
  const probDir = path.join(config.PROBLEMS_STORAGE_DIR, String(problemId));
  fs.rmSync(probDir, { recursive: true, force: true });
  fs.mkdirSync(probDir, { recursive: true });

  db.prepare('DELETE FROM testcases WHERE problem_id = ?').run(problemId);
  const insertStmt = db.prepare(`
    INSERT INTO testcases (problem_id, test_index, subtask_id, points, is_sample, input_path, output_path, input_preview, output_preview, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  testItems.forEach((tc, idx) => {
    const tIndex = tc.test_index || idx + 1;
    const inFile = path.join(probDir, `${tIndex}.in`);
    const outFile = path.join(probDir, `${tIndex}.out`);
    const inStr = String(tc.input ?? '');
    const outStr = String(tc.output ?? '');
    fs.writeFileSync(inFile, inStr, 'utf8');
    fs.writeFileSync(outFile, outStr, 'utf8');

    insertStmt.run(
      problemId,
      tIndex,
      Number(tc.subtask_id || 1),
      Number(tc.points ?? 10),
      tc.is_sample ? 1 : 0,
      inFile,
      outFile,
      inStr.slice(0, 300),
      outStr.slice(0, 300),
      tc.note || ''
    );
  });
}

// =====================================================================
// 1. CLASSES & STUDENTS MANAGEMENT (Section 6.2 & 6.3)
// =====================================================================
router.get('/classes', (req, res) => {
  const db = getDb();
  const classes = db.prepare(`
    SELECT c.*, (SELECT COUNT(*) FROM users u WHERE u.class_id = c.id AND u.role = 'student') AS student_count
    FROM classes c ORDER BY c.id ASC
  `).all();
  res.json({ classes });
});

router.post('/classes', (req, res) => {
  const { name, description = '', dailyQuota = 5 } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Tên lớp không được để trống.' });
  const db = getDb();
  try {
    const info = db
      .prepare('INSERT INTO classes (name, description, daily_quota) VALUES (?, ?, ?)')
      .run(String(name).trim(), String(description), Number(dailyQuota) || 5);
    res.json({ ok: true, id: Number(info.lastInsertRowid) });
  } catch (err) {
    res.status(400).json({ error: 'Tên lớp đã tồn tại.' });
  }
});

router.get('/students', (req, res) => {
  const db = getDb();
  const todayVN = getTodayVN();
  const defaultQuota = parseInt(getSetting(db, 'daily_quota', '5'), 10) || 5;

  const students = db.prepare(`
    SELECT u.id, u.username, u.full_name, u.class_id, c.name AS class_name, c.daily_quota AS class_quota,
           u.daily_quota, u.current_week, u.is_locked, u.teacher_note, u.active_seconds,
           u.last_login_at, u.last_active_at, u.created_at,
           (SELECT COUNT(DISTINCT s.problem_id) FROM submissions s WHERE s.user_id = u.id AND s.verdict = 'AC') AS total_ac,
           (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id) AS total_subs,
           (SELECT COUNT(DISTINCT s.problem_id) FROM submissions s WHERE s.user_id = u.id AND s.is_first_ac = 1 AND s.ac_date_vn = ?) AS ac_today,
           (SELECT MAX(s.created_at) FROM submissions s WHERE s.user_id = u.id) AS last_submit_at
    FROM users u
    LEFT JOIN classes c ON c.id = u.class_id
    WHERE u.role = 'student'
    ORDER BY u.id ASC
  `).all(todayVN);

  res.json({
    students: students.map((s) => ({
      ...s,
      effectiveQuota: s.daily_quota ?? s.class_quota ?? defaultQuota,
    })),
    publicUrl: config.PUBLIC_URL,
  });
});

// POST /api/admin/students — Create single student account
router.post('/students', (req, res) => {
  const {
    fullName,
    username,
    password,
    classId = 1,
    dailyQuota = null,
    currentWeek = 1,
  } = req.body || {};

  if (!fullName || !username) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên và tên đăng nhập.' });
  }
  const cleanUser = String(username).trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,32}$/.test(cleanUser)) {
    return res.status(400).json({ error: 'Tên đăng nhập gồm 3–32 ký tự chữ thường, số, dấu chấm hoặc gạch dưới.' });
  }
  const rawPassword = password && String(password).trim() ? String(password).trim() : randomPassword(8);
  if (rawPassword.length < 6) {
    return res.status(400).json({ error: 'Mật khẩu phải có tối thiểu 6 ký tự.' });
  }

  const db = getDb();
  const dup = db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUser);
  if (dup) {
    return res.status(400).json({ error: `Tên đăng nhập "${cleanUser}" đã tồn tại.` });
  }

  const hash = bcrypt.hashSync(rawPassword, 10);
  const info = db.prepare(`
    INSERT INTO users (username, password_hash, full_name, role, class_id, daily_quota, current_week)
    VALUES (?, ?, ?, 'student', ?, ?, ?)
  `).run(
    cleanUser,
    hash,
    String(fullName).trim(),
    classId ? Number(classId) : 1,
    dailyQuota !== null && dailyQuota !== '' ? Number(dailyQuota) : null,
    Number(currentWeek) || 1
  );

  res.json({
    ok: true,
    credentialCard: {
      id: Number(info.lastInsertRowid),
      fullName: String(fullName).trim(),
      username: cleanUser,
      password: rawPassword,
      loginUrl: `${config.PUBLIC_URL}/login`,
    },
  });
});

// POST /api/admin/students/bulk — Bulk import students via Excel/CSV
router.post('/students/bulk', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Vui lòng chọn file Excel (.xlsx) hoặc CSV.' });
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
    fs.unlinkSync(req.file.path);

    const db = getDb();
    const created = [];
    const errors = [];

    rows.forEach((r, idx) => {
      const fullName = String(r['họ tên'] || r['ho_ten'] || r['full_name'] || r['FullName'] || r['HoTen'] || '').trim();
      const username = String(r['username'] || r['tên đăng nhập'] || r['Username'] || '').trim().toLowerCase();
      let password = String(r['mật khẩu'] || r['mat_khau'] || r['password'] || r['Password'] || '').trim();
      const className = String(r['lớp'] || r['lop'] || r['class'] || '').trim();

      if (!fullName || !username) {
        errors.push(`Dòng ${idx + 2}: Thiếu họ tên hoặc username.`);
        return;
      }
      if (!password) password = randomPassword(8);
      if (password.length < 6) {
        errors.push(`Dòng ${idx + 2} (${username}): Mật khẩu dưới 6 ký tự.`);
        return;
      }
      if (db.prepare('SELECT id FROM users WHERE username = ?').get(username)) {
        errors.push(`Dòng ${idx + 2}: Trùng username "${username}".`);
        return;
      }

      let classId = 1;
      if (className) {
        let cls = db.prepare('SELECT id FROM classes WHERE name = ?').get(className);
        if (!cls) {
          const ci = db.prepare('INSERT INTO classes (name) VALUES (?)').run(className);
          classId = Number(ci.lastInsertRowid);
        } else {
          classId = cls.id;
        }
      }

      const hash = bcrypt.hashSync(password, 10);
      db.prepare(`
        INSERT INTO users (username, password_hash, full_name, role, class_id, current_week)
        VALUES (?, ?, ?, 'student', ?, 1)
      `).run(username, hash, fullName, classId);

      created.push({ fullName, username, password, className: className || 'Mặc định', loginUrl: `${config.PUBLIC_URL}/login` });
    });

    res.json({ ok: true, createdCount: created.length, created, errors });
  } catch (err) {
    res.status(500).json({ error: 'Không thể đọc file Excel/CSV: ' + err.message });
  }
});

// GET /api/admin/students/export — Export student list to Excel
router.get('/students/export', (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT u.full_name AS "Họ và tên", u.username AS "Tên đăng nhập", c.name AS "Lớp",
           u.current_week AS "Tuần hiện tại",
           (SELECT COUNT(DISTINCT s.problem_id) FROM submissions s WHERE s.user_id = u.id AND s.verdict = 'AC') AS "Số bài AC",
           CASE WHEN u.is_locked = 1 THEN 'Đang khóa' ELSE 'Hoạt động' END AS "Trạng thái",
           u.last_login_at AS "Đăng nhập gần nhất"
    FROM users u
    LEFT JOIN classes c ON c.id = u.class_id
    WHERE u.role = 'student'
    ORDER BY u.id ASC
  `).all();

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'HocSinh');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  res.setHeader('Content-Disposition', 'attachment; filename="danh-sach-hoc-sinh-phongdien.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

// PUT /api/admin/students/:id — Update student info, lock/unlock, quota, week, note, class
router.put('/students/:id', (req, res) => {
  const studentId = Number(req.params.id);
  const { fullName, classId, dailyQuota, currentWeek, isLocked, teacherNote } = req.body || {};
  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'student'").get(studentId);
  if (!user) return res.status(404).json({ error: 'Không tìm thấy học sinh.' });

  const nextLocked = isLocked !== undefined ? (isLocked ? 1 : 0) : user.is_locked;
  const nextTv = nextLocked !== user.is_locked ? (user.token_version || 1) + 1 : user.token_version || 1;

  db.prepare(`
    UPDATE users
    SET full_name = ?,
        class_id = ?,
        daily_quota = ?,
        current_week = ?,
        is_locked = ?,
        teacher_note = ?,
        token_version = ?
    WHERE id = ?
  `).run(
    fullName !== undefined ? String(fullName).trim() : user.full_name,
    classId !== undefined ? Number(classId) : user.class_id,
    dailyQuota === '' || dailyQuota === null ? null : dailyQuota !== undefined ? Number(dailyQuota) : user.daily_quota,
    currentWeek !== undefined ? Number(currentWeek) : user.current_week,
    nextLocked,
    teacherNote !== undefined ? String(teacherNote) : user.teacher_note,
    nextTv,
    studentId
  );

  res.json({ ok: true });
});

// POST /api/admin/students/:id/reset-password
router.post('/students/:id/reset-password', (req, res) => {
  const studentId = Number(req.params.id);
  const { newPassword } = req.body || {};
  const rawPass = newPassword && String(newPassword).trim() ? String(newPassword).trim() : randomPassword(8);
  if (rawPass.length < 6) return res.status(400).json({ error: 'Mật khẩu tối thiểu 6 ký tự.' });

  const db = getDb();
  const user = db.prepare("SELECT * FROM users WHERE id = ? AND role = 'student'").get(studentId);
  if (!user) return res.status(404).json({ error: 'Không tìm thấy học sinh.' });

  const hash = bcrypt.hashSync(rawPass, 10);
  db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').run(hash, studentId);
  res.json({
    ok: true,
    credentialCard: {
      fullName: user.full_name,
      username: user.username,
      password: rawPass,
      loginUrl: `${config.PUBLIC_URL}/login`,
    },
  });
});

router.delete('/students/:id', (req, res) => {
  const db = getDb();
  db.prepare("DELETE FROM users WHERE id = ? AND role = 'student'").run(Number(req.params.id));
  res.json({ ok: true });
});

// =====================================================================
// 2. CLASS PROGRESS MATRIX & INDIVIDUAL STUDENT ANALYTICS (Section 6.3)
// =====================================================================
router.get('/progress/overview', (req, res) => {
  const db = getDb();
  const weeks = db.prepare('SELECT id, week_number, title FROM weeks ORDER BY week_number ASC').all();
  const students = db.prepare(`
    SELECT u.id, u.username, u.full_name, u.class_id, c.name AS class_name,
           u.current_week, u.is_locked, u.last_login_at, u.active_seconds,
           (SELECT COUNT(DISTINCT s.problem_id) FROM submissions s WHERE s.user_id = u.id AND s.verdict = 'AC') AS total_ac,
           (SELECT MAX(s.created_at) FROM submissions s WHERE s.user_id = u.id) AS last_submit_at
    FROM users u
    LEFT JOIN classes c ON c.id = u.class_id
    WHERE u.role = 'student'
    ORDER BY u.id ASC
  `).all();

  const weekReqMap = new Map();
  for (const w of weeks) {
    const pIds = db
      .prepare("SELECT wp.problem_id FROM week_problems wp JOIN problems p ON p.id = wp.problem_id WHERE wp.week_id = ? AND wp.is_required = 1 AND p.status = 'published'")
      .all(w.id)
      .map((r) => r.problem_id);
    weekReqMap.set(w.week_number, pIds);
  }

  const nowMs = Date.now();
  const alerts = [];

  const matrix = students.map((st) => {
    const solvedSet = new Set(
      db
        .prepare("SELECT DISTINCT problem_id FROM submissions WHERE user_id = ? AND verdict = 'AC'")
        .all(st.id)
        .map((r) => r.problem_id)
    );

    const weekCells = weeks.map((w) => {
      const reqIds = weekReqMap.get(w.week_number) || [];
      const solvedReq = reqIds.filter((pid) => solvedSet.has(pid)).length;
      const pct = reqIds.length > 0 ? Math.round((solvedReq / reqIds.length) * 100) : 0;
      let color = 'gray';
      if (pct === 100 && reqIds.length > 0) color = 'green';
      else if (w.week_number < st.current_week && pct < 100) color = 'red';
      else if (pct > 0 || w.week_number === st.current_week) color = 'yellow';

      return {
        weekNumber: w.week_number,
        solved: solvedReq,
        total: reqIds.length,
        percent: pct,
        color,
      };
    });

    const lastSubMs = st.last_submit_at ? new Date(st.last_submit_at).getTime() : 0;
    const daysInactive = lastSubMs ? Math.floor((nowMs - lastSubMs) / 86400000) : 999;
    const behindSchedule = weekCells.some((c) => c.color === 'red');

    if (daysInactive >= 3 || behindSchedule) {
      alerts.push({
        studentId: st.id,
        fullName: st.full_name,
        username: st.username,
        daysInactive: lastSubMs ? daysInactive : null,
        neverSubmitted: !lastSubMs,
        behindSchedule,
      });
    }

    return {
      ...st,
      daysInactive: lastSubMs ? daysInactive : null,
      behindSchedule,
      weekCells,
    };
  });

  res.json({ weeks, matrix, alerts });
});

router.get('/progress/export', (req, res) => {
  const db = getDb();
  const weeks = db.prepare('SELECT id, week_number FROM weeks ORDER BY week_number ASC').all();
  const students = db.prepare(`
    SELECT u.id, u.full_name, u.username, c.name AS class_name, u.current_week,
           (SELECT COUNT(DISTINCT s.problem_id) FROM submissions s WHERE s.user_id = u.id AND s.verdict = 'AC') AS total_ac
    FROM users u LEFT JOIN classes c ON c.id = u.class_id WHERE u.role = 'student'
  `).all();

  const outRows = students.map((st) => {
    const solvedSet = new Set(
      db.prepare("SELECT DISTINCT problem_id FROM submissions WHERE user_id = ? AND verdict = 'AC'").all(st.id).map((r) => r.problem_id)
    );
    const row = {
      'Họ và tên': st.full_name,
      'Username': st.username,
      'Lớp': st.class_name || '',
      'Tuần hiện tại': st.current_week,
      'Tổng AC': st.total_ac,
    };
    for (const w of weeks) {
      const reqIds = db
        .prepare("SELECT wp.problem_id FROM week_problems wp JOIN problems p ON p.id = wp.problem_id WHERE wp.week_id = ? AND wp.is_required = 1 AND p.status = 'published'")
        .all(w.id)
        .map((r) => r.problem_id);
      const cnt = reqIds.filter((id) => solvedSet.has(id)).length;
      const pct = reqIds.length > 0 ? Math.round((cnt / reqIds.length) * 100) : 0;
      row[`Tuần ${w.week_number}`] = `${cnt}/${reqIds.length} (${pct}%)`;
    }
    return row;
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(outRows);
  XLSX.utils.book_append_sheet(wb, ws, 'TienDoLop');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader('Content-Disposition', 'attachment; filename="bao-cao-tien-do-doi-tuyen.xlsx"');
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.send(buf);
});

router.get('/progress/student/:id', (req, res) => {
  const db = getDb();
  const studentId = Number(req.params.id);
  const student = db.prepare(`
    SELECT u.*, c.name AS class_name
    FROM users u LEFT JOIN classes c ON c.id = u.class_id
    WHERE u.id = ? AND u.role = 'student'
  `).get(studentId);
  if (!student) return res.status(404).json({ error: 'Không tìm thấy học sinh.' });

  const weeks = db.prepare('SELECT * FROM weeks ORDER BY week_number ASC').all();
  const locks = new Map(
    db.prepare('SELECT week_number, is_unlocked FROM student_week_locks WHERE user_id = ?').all(studentId).map((r) => [r.week_number, Boolean(r.is_unlocked)])
  );

  const weeksDetail = weeks.map((w) => {
    const probs = db.prepare(`
      SELECT p.id, p.code, p.slug, p.title, p.difficulty, wp.is_required,
             EXISTS(SELECT 1 FROM submissions s WHERE s.user_id = ? AND s.problem_id = p.id AND s.verdict = 'AC') AS is_ac,
             EXISTS(SELECT 1 FROM submissions s WHERE s.user_id = ? AND s.problem_id = p.id AND s.verdict != 'AC') AS has_wrong
      FROM week_problems wp
      JOIN problems p ON p.id = wp.problem_id
      WHERE wp.week_id = ? AND p.status = 'published'
      ORDER BY wp.is_required DESC, p.difficulty ASC
    `).all(studentId, studentId, w.id);

    const isUnlocked = locks.has(w.week_number)
      ? locks.get(w.week_number)
      : Boolean(w.is_unlocked_default || w.week_number <= student.current_week);

    return {
      weekNumber: w.week_number,
      title: w.title,
      isUnlocked,
      problems: probs,
    };
  });

  const topicRadar = db.prepare(`
    SELECT t.id, t.slug, t.title,
           COUNT(DISTINCT p.id) AS total_problems,
           COUNT(DISTINCT CASE WHEN s.verdict = 'AC' THEN p.id END) AS ac_problems
    FROM topics t
    LEFT JOIN problems p ON p.topic_id = t.id AND p.status = 'published'
    LEFT JOIN submissions s ON s.problem_id = p.id AND s.user_id = ? AND s.verdict = 'AC'
    GROUP BY t.id ORDER BY t.order_index ASC
  `).all(studentId);

  const heatmap = db.prepare(`
    SELECT date_vn, submit_count, first_ac_count, active_seconds
    FROM user_daily_activity WHERE user_id = ? ORDER BY date_vn DESC LIMIT 120
  `).all(studentId);

  const recentSubmissions = db.prepare(`
    SELECT s.id, s.problem_id, p.code AS problem_code, p.slug AS problem_slug, p.title AS problem_title,
           s.language, s.verdict, s.score, s.max_score, s.passed_tests, s.total_tests, s.exec_time_ms, s.created_at
    FROM submissions s JOIN problems p ON p.id = s.problem_id
    WHERE s.user_id = ? ORDER BY s.id DESC LIMIT 60
  `).all(studentId);

  const contestScores = db.prepare(`
    SELECT c.id, c.slug, c.title, c.rule_type,
           COUNT(DISTINCT CASE WHEN s.verdict = 'AC' THEN s.problem_id END) AS ac_count,
           SUM(CASE WHEN s.id IN (SELECT MAX(s2.id) FROM submissions s2 WHERE s2.contest_id = c.id AND s2.user_id = ? GROUP BY s2.problem_id) THEN s.score ELSE 0 END) AS latest_score_sum
    FROM contests c
    LEFT JOIN submissions s ON s.contest_id = c.id AND s.user_id = ?
    GROUP BY c.id ORDER BY c.start_time DESC
  `).all(studentId, studentId);

  delete student.password_hash;
  res.json({
    student,
    weeksDetail,
    topicRadar: topicRadar.map((r) => ({
      ...r,
      rate: r.total_problems > 0 ? Math.round((r.ac_problems / r.total_problems) * 100) : 0,
    })),
    heatmap,
    recentSubmissions,
    contestScores,
  });
});

router.post('/progress/student/:id/week-lock', (req, res) => {
  const studentId = Number(req.params.id);
  const { weekNumber, isUnlocked } = req.body || {};
  const db = getDb();
  db.prepare(`
    INSERT INTO student_week_locks (user_id, week_number, is_unlocked)
    VALUES (?, ?, ?)
    ON CONFLICT(user_id, week_number) DO UPDATE SET is_unlocked = excluded.is_unlocked
  `).run(studentId, Number(weekNumber), isUnlocked ? 1 : 0);
  res.json({ ok: true });
});

// =====================================================================
// 3. PROBLEM MANAGEMENT, AUTO-GEN TESTS, VERIFY, ZIP IMPORT/EXPORT (6.5)
// =====================================================================
router.get('/problems', (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT p.id, p.code, p.slug, p.title, p.topic_id, t.title AS topic_title,
           p.difficulty, p.status, p.verified_by_judge, p.time_limit_ms, p.memory_limit_mb,
           p.io_mode, p.scoring_mode, p.source_name, p.source_url, p.publish_at,
           (SELECT COUNT(*) FROM testcases tc WHERE tc.problem_id = p.id) AS testcase_count,
           (SELECT COUNT(DISTINCT s.user_id) FROM submissions s WHERE s.problem_id = p.id AND s.verdict = 'AC') AS ac_users
    FROM problems p LEFT JOIN topics t ON t.id = p.topic_id
    ORDER BY p.id DESC
  `).all();
  res.json({ problems: rows });
});

router.get('/problems/:id', (req, res) => {
  const db = getDb();
  const p = db.prepare('SELECT * FROM problems WHERE id = ?').get(Number(req.params.id));
  if (!p) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const testcases = db.prepare('SELECT * FROM testcases WHERE problem_id = ? ORDER BY test_index ASC').all(p.id).map((tc) => ({
    ...tc,
    input: tc.input_path && fs.existsSync(tc.input_path) ? fs.readFileSync(tc.input_path, 'utf8') : tc.input_preview,
    output: tc.output_path && fs.existsSync(tc.output_path) ? fs.readFileSync(tc.output_path, 'utf8') : tc.output_preview,
  }));
  res.json({
    problem: {
      ...p,
      tags: JSON.parse(p.tags || '[]'),
      samples: JSON.parse(p.samples_json || '[]'),
      subtasks: JSON.parse(p.subtasks_json || '[]'),
    },
    testcases,
  });
});

// Upload attachment (PDF / Word / Image for scanned HSG exam)
router.post('/upload-attachment', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Chưa chọn file.' });
  const ext = path.extname(req.file.originalname || '').toLowerCase();
  const safeName = `att_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
  const dest = path.join(config.UPLOADS_DIR, safeName);
  fs.copyFileSync(req.file.path, dest);
  fs.unlinkSync(req.file.path);
  res.json({ ok: true, url: `/uploads/${safeName}` });
});

// Create or Update Problem
// Parse .txt / .md / .docx problem file and return extracted title + statementMd
router.post('/problems/parse-file', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Vui lòng chọn file đề (.docx, .txt, .md).' });
  const ext = path.extname(req.file.originalname || '').toLowerCase();
  const baseTitle = path.basename(req.file.originalname || 'Bai tap moi', ext).replace(/[_-]+/g, ' ').trim();
  let text = '';
  try {
    if (ext === '.txt' || ext === '.md') {
      text = fs.readFileSync(req.file.path, 'utf8');
    } else if (ext === '.docx') {
      const zip = new AdmZip(req.file.path);
      const xmlEntry = zip.getEntry('word/document.xml');
      if (!xmlEntry) return res.status(400).json({ error: 'File .docx không hợp lệ.' });
      const xml = xmlEntry.getData().toString('utf8');
      text = xml
        .replace(/<\/w:p>/g, '\n')
        .replace(/<w:br\s*\/>/g, '\n')
        .replace(/<w:tab\s*\/>/g, '  ')
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    } else {
      return res.status(400).json({ error: 'Hỗ trợ đọc tự động file .docx, .txt, .md (file PDF/ảnh hãy dùng nút Đính kèm).' });
    }
    const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
    const title = lines[0] && lines[0].length <= 120 ? lines[0].replace(/^#+\s*/, '') : baseTitle;
    res.json({ ok: true, title, statementMd: text });
  } catch (err) {
    res.status(500).json({ error: `Không đọc được file đề: ${err.message}` });
  } finally {
    try { fs.unlinkSync(req.file.path); } catch {}
  }
});

// Generate C++17 and Python 3 reference solutions via Groq API (GROQ_API_KEY env var)
router.post('/problems/generate-solution', async (req, res) => {
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(400).json({ error: 'Chưa cấu hình GROQ_API_KEY trên máy chủ.' });
  }
  const b = req.body || {};
  const statement = String(b.statementMd || '').trim();
  if (!statement) {
    return res.status(400).json({ error: 'Vui lòng nhập nội dung đề bài trước khi sinh lời giải.' });
  }
  const ioHint =
    b.ioMode === 'file' && b.inputFile && b.outputFile
      ? `Chú ý File I/O: đọc từ file "${b.inputFile}" và ghi ra file "${b.outputFile}" (C++ dùng freopen, Python mở file).`
      : 'Đọc từ stdin và ghi ra stdout.';

  const prompt = [
    `Tiêu đề: ${b.title || 'Bài tập Tin học'}`,
    `Đề bài:\n${statement}`,
    b.inputFormat ? `Input: ${b.inputFormat}` : '',
    b.outputFormat ? `Output: ${b.outputFormat}` : '',
    b.constraintsText ? `Giới hạn: ${b.constraintsText}` : '',
    ioHint,
    'Hãy viết lời giải chuẩn, tối ưu thời gian/bộ nhớ cho cả C++17 và Python 3.',
    'Trả về DUY NHẤT JSON hợp lệ có đúng 2 khóa: "solutionCpp" (chuỗi code C++17 hoàn chỉnh) và "solutionPy" (chuỗi code Python 3 hoàn chỉnh). Không giải thích thêm.',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are an expert competitive programming coach (IOI/ICPC). Return strict JSON with keys "solutionCpp" and "solutionPy" containing complete, clean, bug-free source code.',
          },
          { role: 'user', content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(30000),
    });
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      return res.status(502).json({ error: `Groq API lỗi HTTP ${resp.status}: ${errText.slice(0, 180)}` });
    }
    const data = await resp.json();
    const raw = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(raw);
    res.json({
      ok: true,
      solutionCpp: String(parsed.solutionCpp || ''),
      solutionPy: String(parsed.solutionPy || ''),
    });
  } catch (err) {
    res.status(500).json({ error: `Không thể sinh lời giải AI: ${err.message}` });
  }
});

router.post('/problems', async (req, res) => {
  const b = req.body || {};
  if (!b.title || !b.statementMd || !b.sourceName) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Tiêu đề, Đề bài và Nguồn bài gốc.' });
  }
  const db = getDb();
  const code = (b.code && String(b.code).trim().toUpperCase()) || `PD${Date.now().toString().slice(-5)}`;
  const slug = slugify(b.slug || `${code}-${b.title}`);

  // Enforce: cannot publish directly unless verified_by_judge is true
  const desiredStatus = b.status === 'published' && b.verifiedByJudge ? 'published' : b.status === 'hidden' ? 'hidden' : 'draft';

  try {
    const info = db.prepare(`
      INSERT INTO problems (
        code, slug, title, topic_id, difficulty, tags, statement_md, input_format, output_format,
        constraints_text, samples_json, attachment_url, time_limit_ms, memory_limit_mb,
        io_mode, input_file, output_file, checker_type, custom_checker_code, scoring_mode, subtasks_json,
        source_name, source_platform, source_year, source_code, source_url,
        solution_cpp, solution_py, editorial_md, generator_code, hide_editorial_until, publish_at,
        status, verified_by_judge
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      code,
      slug,
      String(b.title).trim(),
      b.topicId ? Number(b.topicId) : null,
      Number(b.difficulty) || 1,
      JSON.stringify(b.tags || []),
      String(b.statementMd),
      String(b.inputFormat || ''),
      String(b.outputFormat || ''),
      String(b.constraintsText || ''),
      JSON.stringify(b.samples || []),
      String(b.attachmentUrl || ''),
      Number(b.timeLimitMs) || 1000,
      Number(b.memoryLimitMb) || 256,
      b.ioMode === 'file' ? 'file' : 'stdin',
      String(b.inputFile || ''),
      String(b.outputFile || ''),
      b.checkerType || 'trim_lines',
      String(b.customCheckerCode || ''),
      b.scoringMode === 'subtask' ? 'subtask' : 'sum',
      JSON.stringify(b.subtasks || []),
      String(b.sourceName),
      String(b.sourcePlatform || ''),
      String(b.sourceYear || ''),
      String(b.sourceCode || ''),
      String(b.sourceUrl || ''),
      String(b.solutionCpp || ''),
      String(b.solutionPy || ''),
      String(b.editorialMd || ''),
      String(b.generatorCode || ''),
      b.hideEditorialUntil || null,
      b.publishAt || null,
      desiredStatus,
      b.verifiedByJudge ? 1 : 0
    );

    const pid = Number(info.lastInsertRowid);
    if (Array.isArray(b.testcases) && b.testcases.length > 0) {
      saveProblemTestsToDisk(pid, b.testcases);
    }

    if (b.weekNumber) {
      const w = db.prepare('SELECT id FROM weeks WHERE week_number = ?').get(Number(b.weekNumber));
      if (w) {
        db.prepare('INSERT OR REPLACE INTO week_problems (week_id, problem_id, is_required) VALUES (?, ?, ?)').run(
          w.id,
          pid,
          b.isRequiredInWeek !== false ? 1 : 0
        );
      }
    }

    if (b.notifyZalo) {
      const recipients = db.prepare('SELECT * FROM zalo_recipients WHERE active = 1 AND is_blocked = 0').all();
      if (recipients.length > 0) {
        const publicUrl =
          typeof config.getPublicUrl === 'function'
            ? config.getPublicUrl()
            : (process.env.RENDER_EXTERNAL_URL || config.PUBLIC_URL || 'https://thpt-phong-dien-oj.onrender.com').replace(/\/$/, '');
        const stars = '⭐'.repeat(Math.max(1, Math.min(5, Number(b.difficulty) || 1)));
        const msg =
          `📝 BÀI TẬP MỚI TRÊN THPT PHONG ĐIỀN OJ\n` +
          `• Bài: [${code}] ${String(b.title).trim()}\n` +
          `• Độ khó: ${stars}\n` +
          `• Làm bài tại: ${publicUrl}/problems/${slug}\n` +
          `Các em vào làm bài ngay nhé!`;
        for (const r of recipients) {
          await notifier.sendAndLog({
            recipientName: r.name,
            chatId: r.chat_id,
            content: msg,
            reportType: 'new_problem',
          });
        }
      }
    }

    res.json({ ok: true, id: pid, slug });
  } catch (err) {
    res.status(400).json({ error: 'Không thể lưu đề bài (kiểm tra trùng mã bài/slug): ' + err.message });
  }
});

router.put('/problems/:id', (req, res) => {
  const pid = Number(req.params.id);
  const b = req.body || {};
  const db = getDb();
  const existing = db.prepare('SELECT * FROM problems WHERE id = ?').get(pid);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });

  let nextStatus = b.status || existing.status;
  if (nextStatus === 'published' && !existing.verified_by_judge && !b.forcePublish) {
    return res.status(400).json({
      error: 'Cần bấm "Chấm thử bằng lời giải chuẩn" đạt AC 100% trước khi Xuất bản đề bài!',
    });
  }

  db.prepare(`
    UPDATE problems SET
      code = ?, title = ?, topic_id = ?, difficulty = ?, tags = ?, statement_md = ?,
      input_format = ?, output_format = ?, constraints_text = ?, samples_json = ?, attachment_url = ?,
      time_limit_ms = ?, memory_limit_mb = ?, io_mode = ?, input_file = ?, output_file = ?,
      checker_type = ?, custom_checker_code = ?, scoring_mode = ?, subtasks_json = ?,
      source_name = ?, source_platform = ?, source_year = ?, source_code = ?, source_url = ?,
      solution_cpp = ?, solution_py = ?, editorial_md = ?, generator_code = ?,
      hide_editorial_until = ?, publish_at = ?, status = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    b.code || existing.code,
    b.title || existing.title,
    b.topicId !== undefined ? Number(b.topicId) || null : existing.topic_id,
    b.difficulty !== undefined ? Number(b.difficulty) : existing.difficulty,
    b.tags !== undefined ? JSON.stringify(b.tags) : existing.tags,
    b.statementMd !== undefined ? b.statementMd : existing.statement_md,
    b.inputFormat !== undefined ? b.inputFormat : existing.input_format,
    b.outputFormat !== undefined ? b.outputFormat : existing.output_format,
    b.constraintsText !== undefined ? b.constraintsText : existing.constraints_text,
    b.samples !== undefined ? JSON.stringify(b.samples) : existing.samples_json,
    b.attachmentUrl !== undefined ? b.attachmentUrl : existing.attachment_url,
    b.timeLimitMs !== undefined ? Number(b.timeLimitMs) : existing.time_limit_ms,
    b.memoryLimitMb !== undefined ? Number(b.memoryLimitMb) : existing.memory_limit_mb,
    b.ioMode || existing.io_mode,
    b.inputFile !== undefined ? b.inputFile : existing.input_file,
    b.outputFile !== undefined ? b.outputFile : existing.output_file,
    b.checkerType || existing.checker_type,
    b.customCheckerCode !== undefined ? b.customCheckerCode : existing.custom_checker_code,
    b.scoringMode || existing.scoring_mode,
    b.subtasks !== undefined ? JSON.stringify(b.subtasks) : existing.subtasks_json,
    b.sourceName || existing.source_name,
    b.sourcePlatform !== undefined ? b.sourcePlatform : existing.source_platform,
    b.sourceYear !== undefined ? b.sourceYear : existing.source_year,
    b.sourceCode !== undefined ? b.sourceCode : existing.source_code,
    b.sourceUrl !== undefined ? b.sourceUrl : existing.source_url,
    b.solutionCpp !== undefined ? b.solutionCpp : existing.solution_cpp,
    b.solutionPy !== undefined ? b.solutionPy : existing.solution_py,
    b.editorialMd !== undefined ? b.editorialMd : existing.editorial_md,
    b.generatorCode !== undefined ? b.generatorCode : existing.generator_code,
    b.hideEditorialUntil !== undefined ? b.hideEditorialUntil : existing.hide_editorial_until,
    b.publishAt !== undefined ? b.publishAt : existing.publish_at,
    nextStatus,
    pid
  );

  if (Array.isArray(b.testcases)) {
    saveProblemTestsToDisk(pid, b.testcases);
  }
  res.json({ ok: true });
});

router.post('/problems/:id/duplicate', (req, res) => {
  const db = getDb();
  const orig = db.prepare('SELECT * FROM problems WHERE id = ?').get(Number(req.params.id));
  if (!orig) return res.status(404).json({ error: 'Không tìm thấy bài.' });
  const newCode = `${orig.code}_COPY_${Date.now().toString().slice(-3)}`;
  const newSlug = `${orig.slug}-copy-${Date.now().toString().slice(-3)}`;
  const info = db.prepare(`
    INSERT INTO problems (
      code, slug, title, topic_id, difficulty, tags, statement_md, input_format, output_format,
      constraints_text, samples_json, attachment_url, time_limit_ms, memory_limit_mb,
      io_mode, input_file, output_file, checker_type, custom_checker_code, scoring_mode, subtasks_json,
      source_name, source_platform, source_year, source_code, source_url,
      solution_cpp, solution_py, editorial_md, status, verified_by_judge
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'draft',0)
  `).run(
    newCode, newSlug, `${orig.title} (Bản sao)`, orig.topic_id, orig.difficulty, orig.tags,
    orig.statement_md, orig.input_format, orig.output_format, orig.constraints_text, orig.samples_json,
    orig.attachment_url, orig.time_limit_ms, orig.memory_limit_mb, orig.io_mode, orig.input_file,
    orig.output_file, orig.checker_type, orig.custom_checker_code, orig.scoring_mode, orig.subtasks_json,
    orig.source_name, orig.source_platform, orig.source_year, orig.source_code, orig.source_url,
    orig.solution_cpp, orig.solution_py, orig.editorial_md
  );
  const newId = Number(info.lastInsertRowid);
  const tcs = db.prepare('SELECT * FROM testcases WHERE problem_id = ? ORDER BY test_index ASC').all(orig.id).map((tc) => ({
    test_index: tc.test_index,
    subtask_id: tc.subtask_id,
    points: tc.points,
    is_sample: tc.is_sample,
    input: fs.existsSync(tc.input_path) ? fs.readFileSync(tc.input_path, 'utf8') : tc.input_preview,
    output: fs.existsSync(tc.output_path) ? fs.readFileSync(tc.output_path, 'utf8') : tc.output_preview,
  }));
  saveProblemTestsToDisk(newId, tcs);
  res.json({ ok: true, id: newId });
});

router.delete('/problems/:id', (req, res) => {
  const pid = Number(req.params.id);
  const db = getDb();
  db.prepare('DELETE FROM problems WHERE id = ?').run(pid);
  fs.rmSync(path.join(config.PROBLEMS_STORAGE_DIR, String(pid)), { recursive: true, force: true });
  res.json({ ok: true });
});

// POST /api/admin/problems/:id/generate-outputs — Run reference solution (+ optional generator) to auto-build .out files
router.post('/problems/:id/generate-outputs', async (req, res) => {
  try {
    const pid = Number(req.params.id);
    const { language = 'cpp17', solutionCode, inputs = [] } = req.body || {};
    const db = getDb();
    const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(pid);
    if (!problem) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });

    const codeToUse = solutionCode || (language === 'python3' ? problem.solution_py : problem.solution_cpp);
    if (!codeToUse) return res.status(400).json({ error: 'Chưa có code lời giải chuẩn.' });

    const existingTcs = inputs.length > 0
      ? inputs.map((inp, i) => ({ test_index: i + 1, input: inp, points: 10, subtask_id: 1 }))
      : db.prepare('SELECT * FROM testcases WHERE problem_id = ? ORDER BY test_index ASC').all(pid).map((tc) => ({
          ...tc,
          input: fs.existsSync(tc.input_path) ? fs.readFileSync(tc.input_path, 'utf8') : tc.input_preview,
        }));

    if (existingTcs.length === 0) {
      return res.status(400).json({ error: 'Chưa có dữ liệu input nào để sinh output.' });
    }

    const generated = [];
    for (const tc of existingTcs) {
      const r = await judge.enqueueCustomRun({
        language,
        sourceCode: codeToUse,
        customInput: tc.input,
        timeLimitMs: 5000,
        memoryLimitMb: 512,
        ioMode: problem.io_mode,
        inputFile: problem.input_file,
        outputFile: problem.output_file,
      });
      if (r.verdict !== 'FINISHED') {
        return res.status(400).json({
          error: `Lời giải chuẩn gặp lỗi ${r.verdict} ở Test ${tc.test_index}: ${r.stderr || r.compileOutput}`,
        });
      }
      generated.push({
        test_index: tc.test_index,
        subtask_id: tc.subtask_id || 1,
        points: tc.points || 10,
        is_sample: tc.is_sample || 0,
        input: tc.input,
        output: r.stdout,
      });
    }

    saveProblemTestsToDisk(pid, generated);
    res.json({ ok: true, count: generated.length, testcases: generated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/problems/:id/verify — Test reference solution against all testcases; must AC 100% to publish
router.post('/problems/:id/verify', async (req, res) => {
  try {
    const pid = Number(req.params.id);
    const { language = 'cpp17', solutionCode, autoPublish = false } = req.body || {};
    const db = getDb();
    const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(pid);
    if (!problem) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });

    const testcases = db.prepare('SELECT * FROM testcases WHERE problem_id = ? ORDER BY test_index ASC').all(pid);
    if (testcases.length === 0) {
      return res.status(400).json({ error: 'Bài tập chưa có bộ test nào.' });
    }

    const code = solutionCode || (language === 'python3' ? problem.solution_py : problem.solution_cpp);
    if (!code) return res.status(400).json({ error: 'Chưa có lời giải chuẩn để chấm thử.' });

    const result = await judge.enqueueAdminVerify({
      problem,
      testcases,
      language,
      sourceCode: code,
    });

    if (result.verdict === 'AC') {
      db.prepare('UPDATE problems SET verified_by_judge = 1, status = ? WHERE id = ?').run(
        autoPublish ? 'published' : problem.status,
        pid
      );
    }

    res.json({ ok: true, result, verified: result.verdict === 'AC' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/admin/problems/import-zip — Import 1 or many problems from .zip
router.post('/problems/import-zip', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Vui lòng chọn file .zip.' });
  const extractDir = path.join(config.TMP_JUDGE_DIR, `imp_${Date.now()}`);
  try {
    const zip = new AdmZip(req.file.path);
    zip.extractAllTo(extractDir, true);
    fs.unlinkSync(req.file.path);

    // Find all folders containing config.json + problem.md
    const problemDirs = [];
    function scanDir(dir) {
      if (fs.existsSync(path.join(dir, 'config.json')) || fs.existsSync(path.join(dir, 'problem.md'))) {
        problemDirs.push(dir);
        return;
      }
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory() && !entry.name.startsWith('__MACOSX')) {
          scanDir(path.join(dir, entry.name));
        }
      }
    }
    scanDir(extractDir);

    if (problemDirs.length === 0) {
      return res.status(400).json({
        error: 'Cấu trúc file .zip không hợp lệ: Không tìm thấy thư mục nào chứa config.json và problem.md.',
      });
    }

    const db = getDb();
    const imported = [];
    const errors = [];

    for (const pDir of problemDirs) {
      const folderName = path.basename(pDir);
      const cfgPath = path.join(pDir, 'config.json');
      const mdPath = path.join(pDir, 'problem.md');
      const testsDir = path.join(pDir, 'tests');

      if (!fs.existsSync(cfgPath)) {
        errors.push(`[${folderName}] Thiếu file config.json`);
        continue;
      }
      if (!fs.existsSync(mdPath)) {
        errors.push(`[${folderName}] Thiếu file problem.md`);
        continue;
      }
      if (!fs.existsSync(testsDir)) {
        errors.push(`[${folderName}] Thiếu thư mục tests/`);
        continue;
      }

      let cfg;
      try {
        cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      } catch (e) {
        errors.push(`[${folderName}] Lỗi cú pháp JSON trong config.json: ${e.message}`);
        continue;
      }

      const statementMd = fs.readFileSync(mdPath, 'utf8');
      const solCpp = fs.existsSync(path.join(pDir, 'solution.cpp'))
        ? fs.readFileSync(path.join(pDir, 'solution.cpp'), 'utf8')
        : '';
      const solPy = fs.existsSync(path.join(pDir, 'solution.py'))
        ? fs.readFileSync(path.join(pDir, 'solution.py'), 'utf8')
        : '';

      const testFiles = fs.readdirSync(testsDir).filter((f) => f.endsWith('.in'));
      if (testFiles.length === 0) {
        errors.push(`[${folderName}] Không có file .in nào trong tests/`);
        continue;
      }
      testFiles.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

      const tcItems = [];
      let missingOut = false;
      for (let i = 0; i < testFiles.length; i++) {
        const base = testFiles[i].slice(0, -3);
        const outName = fs.existsSync(path.join(testsDir, `${base}.out`))
          ? `${base}.out`
          : fs.existsSync(path.join(testsDir, `${base}.ans`))
          ? `${base}.ans`
          : null;
        if (!outName) {
          errors.push(`[${folderName}] Thiếu file output cho test ${testFiles[i]} (cần ${base}.out)`);
          missingOut = true;
          break;
        }
        tcItems.push({
          test_index: i + 1,
          subtask_id: 1,
          points: Math.round((100 / testFiles.length) * 100) / 100,
          input: fs.readFileSync(path.join(testsDir, testFiles[i]), 'utf8'),
          output: fs.readFileSync(path.join(testsDir, outName), 'utf8'),
        });
      }
      if (missingOut) continue;

      let topicId = null;
      if (cfg.topic_slug || cfg.topic) {
        const tRow = db.prepare('SELECT id FROM topics WHERE slug = ? OR title = ?').get(cfg.topic_slug || cfg.topic, cfg.topic || '');
        if (tRow) topicId = tRow.id;
      }

      const code = String(cfg.code || folderName).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      const slug = slugify(cfg.slug || `${code}-${cfg.title || folderName}`);

      // Upsert problem
      const existing = db.prepare('SELECT id FROM problems WHERE code = ? OR slug = ?').get(code, slug);
      let pid;
      if (existing) {
        pid = existing.id;
        db.prepare(`
          UPDATE problems SET title = ?, topic_id = ?, difficulty = ?, tags = ?, statement_md = ?,
            input_format = ?, output_format = ?, constraints_text = ?, samples_json = ?,
            time_limit_ms = ?, memory_limit_mb = ?, io_mode = ?, input_file = ?, output_file = ?,
            source_name = ?, source_platform = ?, source_url = ?, solution_cpp = ?, solution_py = ?,
            status = 'published', verified_by_judge = 1
          WHERE id = ?
        `).run(
          cfg.title || folderName,
          topicId,
          Number(cfg.difficulty) || 2,
          JSON.stringify(cfg.tags || []),
          statementMd,
          cfg.input_format || '',
          cfg.output_format || '',
          cfg.constraints || '',
          JSON.stringify(cfg.samples || []),
          Number(cfg.time_limit_ms || (cfg.time_limit ? cfg.time_limit * 1000 : 1000)),
          Number(cfg.memory_limit_mb || cfg.memory_limit || 256),
          cfg.io_mode || 'stdin',
          cfg.input_file || '',
          cfg.output_file || '',
          cfg.source_name || cfg.source || 'Bài tự biên soạn',
          cfg.source_platform || '',
          cfg.source_url || '',
          solCpp,
          solPy,
          pid
        );
      } else {
        const info = db.prepare(`
          INSERT INTO problems (
            code, slug, title, topic_id, difficulty, tags, statement_md, input_format, output_format,
            constraints_text, samples_json, time_limit_ms, memory_limit_mb, io_mode, input_file, output_file,
            source_name, source_platform, source_url, solution_cpp, solution_py, status, verified_by_judge
          ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'published',1)
        `).run(
          code,
          slug,
          cfg.title || folderName,
          topicId,
          Number(cfg.difficulty) || 2,
          JSON.stringify(cfg.tags || []),
          statementMd,
          cfg.input_format || '',
          cfg.output_format || '',
          cfg.constraints || '',
          JSON.stringify(cfg.samples || []),
          Number(cfg.time_limit_ms || (cfg.time_limit ? cfg.time_limit * 1000 : 1000)),
          Number(cfg.memory_limit_mb || cfg.memory_limit || 256),
          cfg.io_mode || 'stdin',
          cfg.input_file || '',
          cfg.output_file || '',
          cfg.source_name || cfg.source || 'Bài tự biên soạn',
          cfg.source_platform || '',
          cfg.source_url || '',
          solCpp,
          solPy
        );
        pid = Number(info.lastInsertRowid);
      }

      saveProblemTestsToDisk(pid, tcItems);

      if (cfg.week) {
        const wRow = db.prepare('SELECT id FROM weeks WHERE week_number = ?').get(Number(cfg.week));
        if (wRow) {
          db.prepare('INSERT OR REPLACE INTO week_problems (week_id, problem_id, is_required) VALUES (?, ?, ?)').run(
            wRow.id,
            pid,
            cfg.is_required !== false ? 1 : 0
          );
        }
      }

      imported.push({ id: pid, code, title: cfg.title || folderName, testCount: tcItems.length });
    }

    res.json({ ok: true, importedCount: imported.length, imported, errors });
  } catch (err) {
    res.status(500).json({ error: 'Lỗi giải nén và import .zip: ' + err.message });
  } finally {
    fs.rmSync(extractDir, { recursive: true, force: true });
  }
});

// GET /api/admin/problems-export-zip — Export entire Problem Bank + Tests + Solutions as .zip
router.get('/problems-export-zip', (req, res) => {
  const db = getDb();
  const zip = new AdmZip();
  const problems = db.prepare(`
    SELECT p.*, t.slug AS topic_slug FROM problems p LEFT JOIN topics t ON t.id = p.topic_id ORDER BY p.id ASC
  `).all();

  for (const p of problems) {
    const folder = p.code || `PROB_${p.id}`;
    const weekLink = db.prepare(`
      SELECT w.week_number, wp.is_required FROM week_problems wp JOIN weeks w ON w.id = wp.week_id WHERE wp.problem_id = ? LIMIT 1
    `).get(p.id);

    const cfg = {
      code: p.code,
      slug: p.slug,
      title: p.title,
      topic_slug: p.topic_slug || '',
      difficulty: p.difficulty,
      tags: JSON.parse(p.tags || '[]'),
      time_limit_ms: p.time_limit_ms,
      memory_limit_mb: p.memory_limit_mb,
      io_mode: p.io_mode,
      input_file: p.input_file,
      output_file: p.output_file,
      source_name: p.source_name,
      source_platform: p.source_platform,
      source_url: p.source_url,
      input_format: p.input_format,
      output_format: p.output_format,
      constraints: p.constraints_text,
      samples: JSON.parse(p.samples_json || '[]'),
      week: weekLink ? weekLink.week_number : null,
      is_required: weekLink ? Boolean(weekLink.is_required) : true,
    };

    zip.addFile(`${folder}/config.json`, Buffer.from(JSON.stringify(cfg, null, 2), 'utf8'));
    zip.addFile(`${folder}/problem.md`, Buffer.from(p.statement_md || '', 'utf8'));
    if (p.solution_cpp) zip.addFile(`${folder}/solution.cpp`, Buffer.from(p.solution_cpp, 'utf8'));
    if (p.solution_py) zip.addFile(`${folder}/solution.py`, Buffer.from(p.solution_py, 'utf8'));

    const tcs = db.prepare('SELECT * FROM testcases WHERE problem_id = ? ORDER BY test_index ASC').all(p.id);
    for (const tc of tcs) {
      const inp = tc.input_path && fs.existsSync(tc.input_path) ? fs.readFileSync(tc.input_path, 'utf8') : tc.input_preview;
      const out = tc.output_path && fs.existsSync(tc.output_path) ? fs.readFileSync(tc.output_path, 'utf8') : tc.output_preview;
      zip.addFile(`${folder}/tests/${tc.test_index}.in`, Buffer.from(inp || '', 'utf8'));
      zip.addFile(`${folder}/tests/${tc.test_index}.out`, Buffer.from(out || '', 'utf8'));
    }
  }

  const buf = zip.toBuffer();
  res.setHeader('Content-Disposition', 'attachment; filename="kho-de-phongdien-oj-backup.zip"');
  res.setHeader('Content-Type', 'application/zip');
  res.send(buf);
});

// =====================================================================
// 4. ASSIGNMENTS, ROADMAP WEEKS & CONTESTS MANAGEMENT
// =====================================================================
router.post('/assignments', (req, res) => {
  const { problemIds = [], classId = null, userId = null, weekNumber = null, isRequired = true, dueAt = null, hideSolutionUntilDue = true, note = '' } = req.body || {};
  if (!Array.isArray(problemIds) || problemIds.length === 0) {
    return res.status(400).json({ error: 'Vui lòng chọn ít nhất 1 bài tập để giao.' });
  }
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO assignments (problem_id, class_id, user_id, week_number, is_required, due_at, hide_solution_until_due, note, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const pid of problemIds) {
    stmt.run(
      Number(pid),
      classId ? Number(classId) : null,
      userId ? Number(userId) : null,
      weekNumber ? Number(weekNumber) : null,
      isRequired ? 1 : 0,
      dueAt || null,
      hideSolutionUntilDue ? 1 : 0,
      String(note),
      req.user.id
    );
    if (weekNumber) {
      const wRow = db.prepare('SELECT id FROM weeks WHERE week_number = ?').get(Number(weekNumber));
      if (wRow) {
        db.prepare('INSERT OR REPLACE INTO week_problems (week_id, problem_id, is_required) VALUES (?, ?, ?)').run(
          wRow.id,
          Number(pid),
          isRequired ? 1 : 0
        );
      }
    }
  }
  res.json({ ok: true, count: problemIds.length });
});

router.get('/weeks', (req, res) => {
  const db = getDb();
  const weeks = db.prepare('SELECT * FROM weeks ORDER BY week_number ASC').all().map((w) => ({
    ...w,
    problems: db.prepare(`
      SELECT p.id, p.code, p.title, p.difficulty, wp.is_required, wp.order_index
      FROM week_problems wp JOIN problems p ON p.id = wp.problem_id
      WHERE wp.week_id = ? ORDER BY wp.is_required DESC, p.difficulty ASC
    `).all(w.id),
  }));
  res.json({ weeks });
});

router.put('/weeks/:id', (req, res) => {
  const wid = Number(req.params.id);
  const { title, goal, theorySummary, isUnlockedDefault, requiredProblemIds, advancedProblemIds } = req.body || {};
  const db = getDb();
  const w = db.prepare('SELECT * FROM weeks WHERE id = ?').get(wid);
  if (!w) return res.status(404).json({ error: 'Không tìm thấy tuần.' });

  db.prepare(`
    UPDATE weeks SET title = ?, goal = ?, theory_summary = ?, is_unlocked_default = ? WHERE id = ?
  `).run(
    title ?? w.title,
    goal ?? w.goal,
    theorySummary ?? w.theory_summary,
    isUnlockedDefault !== undefined ? (isUnlockedDefault ? 1 : 0) : w.is_unlocked_default,
    wid
  );

  if (Array.isArray(requiredProblemIds) || Array.isArray(advancedProblemIds)) {
    db.prepare('DELETE FROM week_problems WHERE week_id = ?').run(wid);
    const ins = db.prepare('INSERT OR IGNORE INTO week_problems (week_id, problem_id, is_required, order_index) VALUES (?, ?, ?, ?)');
    (requiredProblemIds || []).forEach((pid, i) => ins.run(wid, Number(pid), 1, i + 1));
    (advancedProblemIds || []).forEach((pid, i) => ins.run(wid, Number(pid), 0, i + 1));
  }
  res.json({ ok: true });
});

router.post('/contests', (req, res) => {
  const { title, description = '', ruleType = 'OI', startTime, endTime, durationMinutes = 180, freezeMinutesBeforeEnd = 60, weekNumber = null, problems = [] } = req.body || {};
  if (!title || !startTime || !endTime) {
    return res.status(400).json({ error: 'Vui lòng nhập tên kỳ thi và thời gian bắt đầu/kết thúc.' });
  }
  const db = getDb();
  const slug = slugify(`${title}-${Date.now().toString().slice(-4)}`);
  const info = db.prepare(`
    INSERT INTO contests (slug, title, description, rule_type, start_time, end_time, duration_minutes, freeze_minutes_before_end, is_published, week_number)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(
    slug,
    String(title),
    String(description),
    ruleType === 'ICPC' ? 'ICPC' : 'OI',
    startTime,
    endTime,
    Number(durationMinutes) || 180,
    Number(freezeMinutesBeforeEnd) || 0,
    weekNumber ? Number(weekNumber) : null
  );
  const cid = Number(info.lastInsertRowid);

  const cpIns = db.prepare('INSERT INTO contest_problems (contest_id, problem_id, label, max_points, order_index) VALUES (?, ?, ?, ?, ?)');
  problems.forEach((p, idx) => {
    const label = p.label || String.fromCharCode(65 + idx);
    cpIns.run(cid, Number(p.problemId || p.id), label, Number(p.maxPoints || 100), idx + 1);
  });

  res.json({ ok: true, id: cid, slug });
});

router.delete('/contests/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM contests WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// =====================================================================
// 5. ZALO BOT RECIPIENTS, TEACHER_JOIN_CODE, LOCKED ATTEMPTS, LOGS (6.6)
// =====================================================================
router.get('/notifications/settings', (req, res) => {
  const db = getDb();
  const settingsRows = db.prepare('SELECT key, value FROM settings').all();
  const settings = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));
  const recipients = db.prepare(`
    SELECT r.*, c.name AS class_name FROM zalo_recipients r LEFT JOIN classes c ON c.id = r.class_id ORDER BY r.id ASC
  `).all();
  const holidays = db.prepare('SELECT * FROM holidays ORDER BY date_vn ASC').all();
  const logs = db.prepare('SELECT * FROM notification_logs ORDER BY id DESC LIMIT 100').all();
  const activePairCodes = db
    .prepare('SELECT * FROM zalo_pair_codes WHERE used_by_chat_id IS NULL AND expires_at > ? ORDER BY id DESC')
    .all(new Date().toISOString());
  const lockedAttempts = db
    .prepare('SELECT * FROM zalo_join_attempts WHERE fail_count > 0 ORDER BY updated_at DESC')
    .all();

  res.json({
    hasBotToken: Boolean(config.ZALO_BOT_TOKEN),
    botName: 'Bot Tin Học Thpt phong điền',
    effectiveJoinCode: notifier.getEffectiveTeacherJoinCode(db),
    joinCodeSource: (settings.teacher_join_code || '').trim().length >= 6 ? 'database' : 'env',
    settings,
    recipients,
    lockedAttempts,
    holidays,
    logs,
    activePairCodes,
  });
});

router.put('/notifications/settings', (req, res) => {
  const db = getDb();
  if (req.body.teacher_join_code !== undefined) {
    const cleanCode = String(req.body.teacher_join_code).trim();
    if (cleanCode.length > 0 && cleanCode.length < 6) {
      return res.status(400).json({ error: 'Mã TEACHER_JOIN_CODE phải có tối thiểu 6 ký tự.' });
    }
    setSetting(db, 'teacher_join_code', cleanCode);
  }
  const allowedKeys = [
    'daily_quota',
    'reminder_time',
    'report_time',
    'difficulty_gate_enabled',
    'difficulty_gate_percent',
    'zalo_enabled',
    'teacher_zalo_phone',
  ];
  for (const k of allowedKeys) {
    if (req.body[k] !== undefined) {
      setSetting(db, k, req.body[k]);
    }
  }
  res.json({ ok: true, effectiveJoinCode: notifier.getEffectiveTeacherJoinCode(db) });
});

// Generate 6-digit Zalo pairing code valid for 10 minutes
router.post('/notifications/pair-code', (req, res) => {
  const { labelName = 'Giáo viên nhận báo cáo', phone = '', classId = null } = req.body || {};
  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const db = getDb();
  db.prepare(`
    INSERT INTO zalo_pair_codes (code, label_name, phone, class_id, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(code, String(labelName), String(phone), classId ? Number(classId) : null, expiresAt);

  res.json({ ok: true, code, expiresAt });
});

router.post('/notifications/recipients', (req, res) => {
  const { name, phone = '', chatId, type = 'PRIVATE', classId = null } = req.body || {};
  if (!name || !chatId) return res.status(400).json({ error: 'Vui lòng nhập tên người/nhóm nhận và Chat ID Zalo.' });
  const normType = String(type).toUpperCase() === 'GROUP' ? 'GROUP' : 'PRIVATE';
  const db = getDb();
  db.prepare(`
    INSERT INTO zalo_recipients (name, phone, chat_id, type, class_id, is_active, active, is_blocked, created_by)
    VALUES (?, ?, ?, ?, ?, 1, 1, 0, 'admin')
    ON CONFLICT(chat_id) DO UPDATE SET
      name = excluded.name,
      phone = excluded.phone,
      type = excluded.type,
      class_id = excluded.class_id,
      is_active = 1,
      active = 1,
      is_blocked = 0
  `).run(String(name).trim(), String(phone).trim(), String(chatId).trim(), normType, classId ? Number(classId) : null);
  res.json({ ok: true });
});

// Pause / Resume / Block / Unblock a specific recipient or group
router.put('/notifications/recipients/:id', (req, res) => {
  const id = Number(req.params.id);
  const { active, isBlocked, name } = req.body || {};
  const db = getDb();
  const row = db.prepare('SELECT * FROM zalo_recipients WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy người nhận.' });

  const nextBlocked = isBlocked !== undefined ? (isBlocked ? 1 : 0) : row.is_blocked || 0;
  const nextActive = nextBlocked ? 0 : active !== undefined ? (active ? 1 : 0) : row.active;

  db.prepare(`
    UPDATE zalo_recipients
    SET name = ?, active = ?, is_active = ?, is_blocked = ?
    WHERE id = ?
  `).run(name !== undefined ? String(name).trim() : row.name, nextActive, nextActive, nextBlocked, id);
  res.json({ ok: true });
});

router.delete('/notifications/recipients/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM zalo_recipients WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Unlock a chat_id that was locked after >5 failed join code attempts
router.post('/notifications/locked/:chatId/unlock', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM zalo_join_attempts WHERE chat_id = ?').run(String(req.params.chatId));
  res.json({ ok: true });
});

router.post('/notifications/holidays', (req, res) => {
  const { dateVn, title } = req.body || {};
  if (!dateVn || !title) return res.status(400).json({ error: 'Vui lòng chọn ngày và nhập tên ngày nghỉ.' });
  const db = getDb();
  db.prepare('INSERT OR REPLACE INTO holidays (date_vn, title) VALUES (?, ?)').run(String(dateVn), String(title));
  res.json({ ok: true });
});

router.delete('/notifications/holidays/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM holidays WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Send test Zalo report to 1 specific recipient (recipientId) or ALL active recipients
router.post('/notifications/test-send', async (req, res) => {
  const { recipientId } = req.body || {};
  const db = getDb();
  let recipients = [];
  if (recipientId) {
    const one = db.prepare('SELECT * FROM zalo_recipients WHERE id = ?').get(Number(recipientId));
    if (!one) return res.status(404).json({ error: 'Không tìm thấy người nhận.' });
    recipients = [one];
  } else {
    recipients = db.prepare('SELECT * FROM zalo_recipients WHERE active = 1 AND is_blocked = 0').all();
  }
  if (recipients.length === 0) {
    return res.status(400).json({ error: 'Chưa có người nhận Zalo nào đang kích hoạt.' });
  }
  const previewContent = notifier.buildDailyReportMessage(getTodayVN(), null);
  const results = [];
  for (const r of recipients) {
    const out = await notifier.sendAndLog({
      recipientName: r.name,
      chatId: r.chat_id,
      content: `[TIN GỬI THỬ]\n${previewContent}`,
      reportType: 'test',
    });
    results.push({ recipient: r.name, ...out });
  }
  res.json({ ok: true, results });
});

// Broadcast custom teacher announcement to all active Zalo recipients & groups
router.post('/notifications/broadcast', async (req, res) => {
  const rawMessage = String(req.body?.message || '').trim();
  if (!rawMessage) {
    return res.status(400).json({ error: 'Vui lòng nhập nội dung thông báo.' });
  }
  const db = getDb();
  const recipients = db.prepare('SELECT * FROM zalo_recipients WHERE active = 1 AND is_blocked = 0').all();
  if (recipients.length === 0) {
    return res.status(400).json({ error: 'Chưa có người nhận hoặc nhóm Zalo nào đang kích hoạt.' });
  }
  const senderName = req.user?.fullName || 'Giáo viên';
  const text = `📢 THÔNG BÁO TỪ ${senderName.toUpperCase()}:\n\n${rawMessage}`;
  const results = [];
  for (const r of recipients) {
    const out = await notifier.sendAndLog({
      recipientName: r.name,
      chatId: r.chat_id,
      content: text,
      reportType: 'broadcast',
    });
    results.push({ recipient: r.name, ...out });
  }
  res.json({ ok: true, results });
});

// Resend a logged notification
router.post('/notifications/logs/:id/resend', async (req, res) => {
  const db = getDb();
  const log = db.prepare('SELECT * FROM notification_logs WHERE id = ?').get(Number(req.params.id));
  if (!log) return res.status(404).json({ error: 'Không tìm thấy bản ghi thông báo.' });
  const out = await notifier.sendAndLog({
    recipientName: log.recipient_name,
    chatId: log.recipient_target,
    content: log.content,
    reportType: log.report_type || 'resend',
  });
  res.json({ ok: out.ok, error: out.error });
});

// Trigger manual SQLite backup & list backups
router.get('/backups', (req, res) => {
  const files = fs
    .readdirSync(config.BACKUPS_DIR)
    .filter((f) => f.endsWith('.db'))
    .map((f) => {
      const st = fs.statSync(path.join(config.BACKUPS_DIR, f));
      return { name: f, sizeBytes: st.size, createdAt: st.mtime.toISOString() };
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  res.json({ backups: files });
});

router.post('/backups/run', (req, res) => {
  const r = performSqliteBackup();
  res.json(r);
});

module.exports = router;
