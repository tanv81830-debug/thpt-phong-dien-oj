const express = require('express');
const fs = require('fs');
const config = require('../config');
const { getDb, getSetting, getTodayVN } = require('../db');
const { requireAuth } = require('../middleware/auth');
const judge = require('../judge/engine');
const { getCurrentTimeHHMM } = require('../services/scheduler');

const router = express.Router();

// Protect all student/OJ routes with requireAuth (returns 401 if unauthenticated)
router.use(requireAuth);

function computeDifficultyUnlockedMap(db, userId, isAdmin) {
  const unlocked = { 1: true, 2: true, 3: true, 4: true, 5: true };
  if (isAdmin) return { unlocked, stats: {} };

  const gateEnabled = getSetting(db, 'difficulty_gate_enabled', '1') === '1';
  const gatePercent = parseInt(getSetting(db, 'difficulty_gate_percent', '70'), 10) || 70;

  const totals = db.prepare(`
    SELECT difficulty, COUNT(*) AS total
    FROM problems
    WHERE status = 'published' AND (publish_at IS NULL OR publish_at <= CURRENT_TIMESTAMP)
    GROUP BY difficulty
  `).all();

  const acRows = db.prepare(`
    SELECT p.difficulty, COUNT(DISTINCT p.id) AS ac_cnt
    FROM problems p
    JOIN submissions s ON s.problem_id = p.id
    WHERE s.user_id = ? AND s.verdict = 'AC' AND p.status = 'published'
    GROUP BY p.difficulty
  `).all(userId);

  const totalByDiff = {};
  const acByDiff = {};
  for (let d = 1; d <= 5; d++) {
    totalByDiff[d] = 0;
    acByDiff[d] = 0;
  }
  for (const r of totals) totalByDiff[r.difficulty] = Number(r.total);
  for (const r of acRows) acByDiff[r.difficulty] = Number(r.ac_cnt);

  const stats = {};
  for (let d = 1; d <= 5; d++) {
    const tot = totalByDiff[d];
    const ac = acByDiff[d];
    const pct = tot > 0 ? Math.round((ac / tot) * 100) : 100;
    stats[d] = { total: tot, ac, pct };
  }

  if (gateEnabled) {
    unlocked[1] = true;
    for (let d = 2; d <= 5; d++) {
      const prev = stats[d - 1];
      unlocked[d] = unlocked[d - 1] && (prev.total === 0 || prev.pct >= gatePercent);
    }
  }
  return { unlocked, stats, gateEnabled, gatePercent };
}

function getUnlockedWeeksForStudent(db, user) {
  if (user.role === 'admin') {
    return new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  }
  const weeks = db.prepare('SELECT week_number, is_unlocked_default FROM weeks').all();
  const overrides = db.prepare('SELECT week_number, is_unlocked FROM student_week_locks WHERE user_id = ?').all(user.id);
  const overrideMap = new Map(overrides.map((o) => [o.week_number, Boolean(o.is_unlocked)]));

  const set = new Set();
  for (const w of weeks) {
    if (overrideMap.has(w.week_number)) {
      if (overrideMap.get(w.week_number)) set.add(w.week_number);
    } else if (w.is_unlocked_default || w.week_number <= (user.current_week || 1)) {
      set.add(w.week_number);
    }
  }
  return set;
}

function calculateStreak(db, userId, quota, holidaysSet) {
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
      // Today not finished yet -> keep checking yesterday
      continue;
    } else if (holidaysSet.has(dStr)) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

// GET /api/dashboard — Student (or Admin) personal dashboard
router.get('/dashboard', (req, res) => {
  const db = getDb();
  const u = req.user;
  const todayVN = getTodayVN();

  const defaultQuota = parseInt(getSetting(db, 'daily_quota', String(config.DAILY_QUOTA)), 10) || 5;
  const classRow = u.class_id ? db.prepare('SELECT name, daily_quota FROM classes WHERE id = ?').get(u.class_id) : null;
  const quota = u.daily_quota ?? classRow?.daily_quota ?? defaultQuota;

  const acToday = db
    .prepare('SELECT COUNT(DISTINCT problem_id) AS c FROM submissions WHERE user_id = ? AND is_first_ac = 1 AND ac_date_vn = ?')
    .get(u.id, todayVN).c;

  const totalAc = db
    .prepare("SELECT COUNT(DISTINCT problem_id) AS c FROM submissions WHERE user_id = ? AND verdict = 'AC'")
    .get(u.id).c;

  const totalSub = db
    .prepare('SELECT COUNT(*) AS c FROM submissions WHERE user_id = ?')
    .get(u.id).c;

  const holidays = new Set(db.prepare('SELECT date_vn FROM holidays').all().map((h) => h.date_vn));
  const isHolidayToday = holidays.has(todayVN);
  const streak = calculateStreak(db, u.id, quota, holidays);

  const reminderTime = getSetting(db, 'reminder_time', config.REMINDER_TIME || '20:00');
  const nowHHMM = getCurrentTimeHHMM();
  const showEveningReminder = !isHolidayToday && acToday < quota && nowHHMM >= reminderTime;

  // Heatmap last 90 days
  const heatmapRows = db.prepare(`
    SELECT date_vn, submit_count, first_ac_count, active_seconds
    FROM user_daily_activity
    WHERE user_id = ?
    ORDER BY date_vn DESC
    LIMIT 120
  `).all(u.id);

  // Radar stats per topic
  const topicRadar = db.prepare(`
    SELECT t.id, t.slug, t.title,
           COUNT(DISTINCT p.id) AS total_problems,
           COUNT(DISTINCT CASE WHEN s.verdict = 'AC' THEN p.id END) AS ac_problems
    FROM topics t
    LEFT JOIN problems p ON p.topic_id = t.id AND p.status = 'published'
    LEFT JOIN submissions s ON s.problem_id = p.id AND s.user_id = ? AND s.verdict = 'AC'
    GROUP BY t.id
    ORDER BY t.order_index ASC
  `).all(u.id);

  // Assigned problems for student or class
  const assigned = db.prepare(`
    SELECT a.id AS assignment_id, a.week_number, a.is_required, a.due_at, a.note, a.created_at,
           p.id AS problem_id, p.code, p.slug, p.title, p.difficulty, p.source_name,
           CASE WHEN ar.user_id IS NULL THEN 1 ELSE 0 END AS is_new,
           EXISTS(SELECT 1 FROM submissions s WHERE s.user_id = ? AND s.problem_id = p.id AND s.verdict = 'AC') AS is_ac
    FROM assignments a
    JOIN problems p ON p.id = a.problem_id
    LEFT JOIN assignment_Reads ar ON ar.assignment_id = a.id AND ar.user_id = ?
    WHERE (a.user_id = ? OR (a.user_id IS NULL AND (a.class_id = ? OR a.class_id IS NULL)))
      AND p.status = 'published'
    ORDER BY a.created_at DESC
    LIMIT 30
  `).all(u.id, u.id, u.id, u.class_id || -1);

  // Current week recommended problems
  const curWeek = db.prepare('SELECT * FROM weeks WHERE week_number = ?').get(u.current_week || 1);
  let currentWeekProblems = [];
  if (curWeek) {
    currentWeekProblems = db.prepare(`
      SELECT p.id, p.code, p.slug, p.title, p.difficulty, p.source_name, wp.is_required,
             EXISTS(SELECT 1 FROM submissions s WHERE s.user_id = ? AND s.problem_id = p.id AND s.verdict = 'AC') AS is_ac
      FROM week_problems wp
      JOIN problems p ON p.id = wp.problem_id
      WHERE wp.week_id = ? AND p.status = 'published'
      ORDER BY wp.is_required DESC, p.difficulty ASC, wp.order_index ASC
    `).all(u.id, curWeek.id);
  }

  const diffGate = computeDifficultyUnlockedMap(db, u.id, u.role === 'admin');
  const fullUser = db.prepare('SELECT teacher_note, active_seconds FROM users WHERE id = ?').get(u.id);

  res.json({
    todayVN,
    quota,
    acToday,
    isHolidayToday,
    streak,
    showEveningReminder,
    reminderTime,
    totalAc,
    totalSub,
    activeSeconds: fullUser?.active_seconds || 0,
    teacherNote: fullUser?.teacher_note || '',
    className: classRow?.name || 'Đội tuyển THPT Phong Điền',
    currentWeek: curWeek || { week_number: u.current_week || 1, title: `Tuần ${u.current_week || 1}` },
    currentWeekProblems,
    assigned,
    heatmap: heatmapRows,
    topicRadar: topicRadar.map((r) => ({
      ...r,
      rate: r.total_problems > 0 ? Math.round((r.ac_problems / r.total_problems) * 100) : 0,
    })),
    difficultyGate: diffGate,
    judgeCapabilities: judge.getCapabilities(),
  });
});

// POST /api/assignments/:id/seen
router.post('/assignments/:id/seen', (req, res) => {
  const db = getDb();
  db.prepare('INSERT OR IGNORE INTO assignment_Reads (user_id, assignment_id) VALUES (?, ?)').run(
    req.user.id,
    Number(req.params.id)
  );
  res.json({ ok: true });
});

// GET /api/topics — All 16 topics + Theory pages
router.get('/topics', (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT t.*,
           COUNT(DISTINCT p.id) AS problem_count,
           COUNT(DISTINCT CASE WHEN s.verdict = 'AC' THEN p.id END) AS solved_count
    FROM topics t
    LEFT JOIN problems p ON p.topic_id = t.id AND p.status = 'published'
    LEFT JOIN submissions s ON s.problem_id = p.id AND s.user_id = ? AND s.verdict = 'AC'
    GROUP BY t.id
    ORDER BY t.order_index ASC
  `).all(req.user.id);
  res.json({ topics: rows });
});

router.get('/topics/:slug', (req, res) => {
  const db = getDb();
  const topic = db.prepare('SELECT * FROM topics WHERE slug = ?').get(req.params.slug);
  if (!topic) return res.status(404).json({ error: 'Không tìm thấy chuyên đề.' });

  const diffGate = computeDifficultyUnlockedMap(db, req.user.id, req.user.role === 'admin');
  const problems = db.prepare(`
    SELECT p.id, p.code, p.slug, p.title, p.difficulty, p.tags, p.time_limit_ms, p.memory_limit_mb,
           p.source_name, p.source_platform, p.source_url,
           (SELECT COUNT(DISTINCT s2.user_id) FROM submissions s2 WHERE s2.problem_id = p.id AND s2.verdict = 'AC') AS ac_users,
           (SELECT COUNT(*) FROM submissions s3 WHERE s3.problem_id = p.id) AS total_subs,
           (SELECT COUNT(*) FROM submissions s4 WHERE s4.problem_id = p.id AND s4.verdict = 'AC') AS ac_subs,
           EXISTS(SELECT 1 FROM submissions s WHERE s.user_id = ? AND s.problem_id = p.id AND s.verdict = 'AC') AS my_ac
    FROM problems p
    WHERE p.topic_id = ? AND p.status = 'published' AND (p.publish_at IS NULL OR p.publish_at <= CURRENT_TIMESTAMP)
    ORDER BY p.difficulty ASC, p.order_in_topic ASC, p.id ASC
  `).all(req.user.id, topic.id);

  res.json({
    topic,
    problems: problems.map((p) => ({
      ...p,
      tags: JSON.parse(p.tags || '[]'),
      isLockedByDifficulty: !diffGate.unlocked[p.difficulty],
      acRate: p.total_subs > 0 ? Math.round((p.ac_subs / p.total_subs) * 100) : 0,
    })),
    difficultyGate: diffGate,
  });
});

// GET /api/problems — Problem Bank list with filters
router.get('/problems', (req, res) => {
  const db = getDb();
  const { topic, difficulty, status, q } = req.query;
  const diffGate = computeDifficultyUnlockedMap(db, req.user.id, req.user.role === 'admin');

  let sql = `
    SELECT p.id, p.code, p.slug, p.title, p.topic_id, t.title AS topic_title, t.slug AS topic_slug,
           p.difficulty, p.tags, p.io_mode, p.input_file, p.output_file,
           p.time_limit_ms, p.memory_limit_mb, p.scoring_mode,
           p.source_name, p.source_platform, p.source_year, p.source_url,
           (SELECT COUNT(DISTINCT s2.user_id) FROM submissions s2 WHERE s2.problem_id = p.id AND s2.verdict = 'AC') AS ac_users,
           (SELECT COUNT(*) FROM submissions s3 WHERE s3.problem_id = p.id) AS total_subs,
           (SELECT COUNT(*) FROM submissions s4 WHERE s4.problem_id = p.id AND s4.verdict = 'AC') AS ac_subs,
           EXISTS(SELECT 1 FROM submissions s WHERE s.user_id = ? AND s.problem_id = p.id AND s.verdict = 'AC') AS my_ac,
           EXISTS(SELECT 1 FROM submissions s WHERE s.user_id = ? AND s.problem_id = p.id AND s.verdict != 'AC') AS my_tried
    FROM problems p
    LEFT JOIN topics t ON t.id = p.topic_id
    WHERE p.status = 'published' AND (p.publish_at IS NULL OR p.publish_at <= CURRENT_TIMESTAMP)
  `;
  const params = [req.user.id, req.user.id];

  if (topic) {
    sql += ' AND t.slug = ?';
    params.push(String(topic));
  }
  if (difficulty) {
    sql += ' AND p.difficulty = ?';
    params.push(Number(difficulty));
  }
  if (q) {
    sql += ' AND (p.title LIKE ? OR p.code LIKE ? OR p.source_name LIKE ? OR p.tags LIKE ?)';
    const like = `%${String(q).trim()}%`;
    params.push(like, like, like, like);
  }

  sql += ' ORDER BY t.order_index ASC, p.difficulty ASC, p.order_in_topic ASC, p.id ASC';

  let rows = db.prepare(sql).all(...params);
  if (status === 'ac') rows = rows.filter((r) => r.my_ac);
  if (status === 'unsolved') rows = rows.filter((r) => !r.my_ac);
  if (status === 'tried') rows = rows.filter((r) => !r.my_ac && r.my_tried);

  res.json({
    problems: rows.map((p) => ({
      ...p,
      tags: JSON.parse(p.tags || '[]'),
      isLockedByDifficulty: !diffGate.unlocked[p.difficulty],
      acRate: p.total_subs > 0 ? Math.round((p.ac_subs / p.total_subs) * 100) : 0,
    })),
    difficultyGate: diffGate,
  });
});

// GET /api/problems/:slug — Problem detail
router.get('/problems/:slug', (req, res) => {
  const db = getDb();
  const isAdmin = req.user.role === 'admin';
  const param = req.params.slug;

  const p = db
    .prepare('SELECT p.*, t.title AS topic_title, t.slug AS topic_slug FROM problems p LEFT JOIN topics t ON t.id = p.topic_id WHERE p.slug = ? OR p.code = ?')
    .get(param, param);

  if (!p) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  if (!isAdmin) {
    if (p.status !== 'published') return res.status(403).json({ error: 'Bài tập chưa được xuất bản.' });
    if (p.publish_at && new Date(p.publish_at) > new Date()) {
      return res.status(403).json({ error: 'Đề bài chưa đến giờ mở.' });
    }
    const diffGate = computeDifficultyUnlockedMap(db, req.user.id, false);
    if (!diffGate.unlocked[p.difficulty]) {
      return res.status(403).json({
        error: `Bạn cần hoàn thành tối thiểu ${diffGate.gatePercent}% số bài ở mức ${p.difficulty - 1} ⭐ để mở khóa mức ${p.difficulty} ⭐.`,
      });
    }
    // Check if problem belongs strictly to a locked week
    const weekLinks = db.prepare(`
      SELECT w.week_number FROM week_problems wp JOIN weeks w ON w.id = wp.week_id WHERE wp.problem_id = ?
    `).all(p.id);
    if (weekLinks.length > 0) {
      const unlockedWeeks = getUnlockedWeeksForStudent(db, req.user);
      const anyOpen = weekLinks.some((wl) => unlockedWeeks.has(wl.week_number));
      if (!anyOpen) {
        return res.status(403).json({ error: `Bài tập thuộc Tuần ${weekLinks[0].week_number} đang khóa. Hãy liên hệ Giáo viên để mở khóa tuần.` });
      }
    }
  }

  const myAc = Boolean(
    db.prepare("SELECT 1 FROM submissions WHERE user_id = ? AND problem_id = ? AND verdict = 'AC' LIMIT 1").get(req.user.id, p.id)
  );

  // Check if editorial/reference solution is allowed to be viewed
  let canViewEditorial = isAdmin || myAc;
  if (!isAdmin) {
    if (p.hide_editorial_until && new Date(p.hide_editorial_until) > new Date()) {
      canViewEditorial = false;
    }
    // Also hide if an active assignment hides solution until due_at
    const activeAssign = db.prepare(`
      SELECT due_at FROM assignments
      WHERE problem_id = ? AND hide_solution_until_due = 1 AND due_at IS NOT NULL
    `).all(p.id);
    if (activeAssign.some((a) => new Date(a.due_at) > new Date())) {
      canViewEditorial = false;
    }
  }

  const testCount = db.prepare('SELECT COUNT(*) AS c FROM testcases WHERE problem_id = ?').get(p.id).c;
  const acUsers = db.prepare("SELECT COUNT(DISTINCT user_id) AS c FROM submissions WHERE problem_id = ? AND verdict = 'AC'").get(p.id).c;
  const totalSubs = db.prepare('SELECT COUNT(*) AS c FROM submissions WHERE problem_id = ?').get(p.id).c;

  res.json({
    problem: {
      id: p.id,
      code: p.code,
      slug: p.slug,
      title: p.title,
      topicId: p.topic_id,
      topicTitle: p.topic_title,
      topicSlug: p.topic_slug,
      difficulty: p.difficulty,
      tags: JSON.parse(p.tags || '[]'),
      statementMd: p.statement_md,
      inputFormat: p.input_format,
      outputFormat: p.output_format,
      constraintsText: p.constraints_text,
      samples: JSON.parse(p.samples_json || '[]'),
      attachmentUrl: p.attachment_url,
      timeLimitMs: p.time_limit_ms,
      memoryLimitMb: p.memory_limit_mb,
      ioMode: p.io_mode,
      inputFile: p.input_file,
      outputFile: p.output_file,
      scoringMode: p.scoring_mode,
      subtasks: JSON.parse(p.subtasks_json || '[]'),
      sourceName: p.source_name,
      sourcePlatform: p.source_platform,
      sourceYear: p.source_year,
      sourceCode: p.source_code,
      sourceUrl: p.source_url,
      testCount,
      acUsers,
      totalSubs,
      myAc,
      canViewEditorial,
      editorialMd: canViewEditorial ? p.editorial_md : '',
      solutionCpp: canViewEditorial ? p.solution_cpp : '',
      solutionPy: canViewEditorial ? p.solution_py : '',
    },
  });
});

// GET /api/roadmap — 8-week learning timeline
router.get('/roadmap', (req, res) => {
  const db = getDb();
  const unlockedSet = getUnlockedWeeksForStudent(db, req.user);
  const diffGate = computeDifficultyUnlockedMap(db, req.user.id, req.user.role === 'admin');
  const weeks = db.prepare('SELECT * FROM weeks ORDER BY week_number ASC').all();

  const result = weeks.map((w) => {
    const isUnlocked = unlockedSet.has(w.week_number);
    const items = db.prepare(`
      SELECT p.id, p.code, p.slug, p.title, p.difficulty, p.source_name, p.source_url,
             wp.is_required, wp.order_index,
             EXISTS(SELECT 1 FROM submissions s WHERE s.user_id = ? AND s.problem_id = p.id AND s.verdict = 'AC') AS my_ac
      FROM week_problems wp
      JOIN problems p ON p.id = wp.problem_id
      WHERE wp.week_id = ? AND p.status = 'published'
      ORDER BY wp.is_required DESC, p.difficulty ASC, wp.order_index ASC
    `).all(req.user.id, w.id);

    const requiredItems = items.filter((i) => i.is_required);
    const advancedItems = items.filter((i) => !i.is_required);
    const reqSolved = requiredItems.filter((i) => i.my_ac).length;
    const completedRequired = requiredItems.length > 0 && reqSolved === requiredItems.length;

    let weekendContest = null;
    if (w.weekend_contest_id) {
      weekendContest = db.prepare('SELECT id, slug, title, rule_type, duration_minutes, start_time, end_time FROM contests WHERE id = ?').get(w.weekend_contest_id);
    } else {
      weekendContest = db.prepare('SELECT id, slug, title, rule_type, duration_minutes, start_time, end_time FROM contests WHERE week_number = ? LIMIT 1').get(w.week_number);
    }

    return {
      id: w.id,
      weekNumber: w.week_number,
      title: w.title,
      goal: w.goal,
      theorySummary: w.theory_summary,
      topicSlugs: JSON.parse(w.topic_slugs || '[]'),
      isUnlocked,
      completedRequired,
      requiredSolved: reqSolved,
      requiredTotal: requiredItems.length,
      progressPercent: requiredItems.length > 0 ? Math.round((reqSolved / requiredItems.length) * 100) : 0,
      requiredProblems: requiredItems.map((i) => ({ ...i, isLockedByDifficulty: !diffGate.unlocked[i.difficulty] })),
      advancedProblems: advancedItems.map((i) => ({ ...i, isLockedByDifficulty: !diffGate.unlocked[i.difficulty] })),
      weekendContest,
    };
  });

  res.json({ weeks: result, currentWeek: req.user.current_week || 1 });
});

// POST /api/run — Run custom input ("Chạy thử")
router.post('/run', async (req, res) => {
  try {
    const { language, sourceCode, customInput = '', problemId } = req.body || {};
    if (!language || !sourceCode || String(sourceCode).trim().length === 0) {
      return res.status(400).json({ error: 'Vui lòng nhập code trước khi chạy thử.' });
    }
    if (String(sourceCode).length > 128000) {
      return res.status(400).json({ error: 'Mã nguồn quá dài (tối đa 128KB).' });
    }

    const db = getDb();
    let timeLimitMs = 2000;
    let memoryLimitMb = 256;
    let ioMode = 'stdin';
    let inputFile = '';
    let outputFile = '';

    if (problemId) {
      const p = db.prepare('SELECT time_limit_ms, memory_limit_mb, io_mode, input_file, output_file FROM problems WHERE id = ?').get(Number(problemId));
      if (p) {
        timeLimitMs = p.time_limit_ms;
        memoryLimitMb = p.memory_limit_mb;
        ioMode = p.io_mode;
        inputFile = p.input_file;
        outputFile = p.output_file;
      }
    }

    const runResult = await judge.enqueueCustomRun({
      language,
      sourceCode: String(sourceCode),
      customInput: String(customInput).slice(0, 262144),
      timeLimitMs,
      memoryLimitMb,
      ioMode,
      inputFile,
      outputFile,
    });

    res.json(runResult);
  } catch (err) {
    res.status(500).json({ error: 'Lỗi chạy thử: ' + err.message });
  }
});

// POST /api/submit — Submit full hidden tests ("Nộp bài")
router.post('/submit', (req, res) => {
  const { problemId, language, sourceCode, contestId = null } = req.body || {};
  if (!problemId || !language || !sourceCode || !String(sourceCode).trim()) {
    return res.status(400).json({ error: 'Thiếu thông tin bài tập, ngôn ngữ hoặc mã nguồn.' });
  }
  if (!['cpp17', 'python3', 'pascal'].includes(language)) {
    return res.status(400).json({ error: 'Ngôn ngữ không hợp lệ.' });
  }
  if (String(sourceCode).length > 128000) {
    return res.status(400).json({ error: 'Mã nguồn vượt quá 128KB.' });
  }

  const db = getDb();
  const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(Number(problemId));
  if (!problem || (problem.status !== 'published' && req.user.role !== 'admin')) {
    return res.status(404).json({ error: 'Bài tập không tồn tại hoặc chưa mở.' });
  }

  if (contestId) {
    const contest = db.prepare('SELECT * FROM contests WHERE id = ?').get(Number(contestId));
    if (!contest) return res.status(404).json({ error: 'Kỳ thi không tồn tại.' });
    const now = new Date();
    if (req.user.role !== 'admin') {
      if (now < new Date(contest.start_time)) {
        return res.status(403).json({ error: 'Kỳ thi chưa bắt đầu.' });
      }
      if (now > new Date(contest.end_time)) {
        return res.status(403).json({ error: 'Kỳ thi đã kết thúc.' });
      }
    }
  }

  const tcCount = db.prepare('SELECT COUNT(*) AS c FROM testcases WHERE problem_id = ?').get(problem.id).c;
  const info = db.prepare(`
    INSERT INTO submissions (user_id, problem_id, contest_id, language, source_code, status, verdict, total_tests)
    VALUES (?, ?, ?, ?, ?, 'PENDING', 'PENDING', ?)
  `).run(req.user.id, problem.id, contestId ? Number(contestId) : null, language, String(sourceCode), tcCount);

  const subId = Number(info.lastInsertRowid);
  judge.enqueueSubmission(subId);

  res.json({
    submissionId: subId,
    queuePosition: judge.getQueueLength(),
  });
});

// GET /api/submissions — Student views ONLY their own submissions (Admin can filter all)
router.get('/submissions', (req, res) => {
  const db = getDb();
  const { problemId, contestId, userId, limit = 50 } = req.query;
  const isAdmin = req.user.role === 'admin';

  let sql = `
    SELECT s.id, s.user_id, u.username, u.full_name, s.problem_id, p.code AS problem_code, p.slug AS problem_slug, p.title AS problem_title,
           s.contest_id, s.language, s.status, s.verdict, s.score, s.max_score,
           s.passed_tests, s.total_tests, s.exec_time_ms, s.memory_kb, s.created_at
    FROM submissions s
    JOIN users u ON u.id = s.user_id
    JOIN problems p ON p.id = s.problem_id
    WHERE 1=1
  `;
  const params = [];

  if (!isAdmin) {
    // Students strictly only see their own submissions
    sql += ' AND s.user_id = ?';
    params.push(req.user.id);
  } else if (userId) {
    sql += ' AND s.user_id = ?';
    params.push(Number(userId));
  }

  if (problemId) {
    sql += ' AND s.problem_id = ?';
    params.push(Number(problemId));
  }
  if (contestId) {
    sql += ' AND s.contest_id = ?';
    params.push(Number(contestId));
  }

  sql += ' ORDER BY s.id DESC LIMIT ?';
  params.push(Math.min(Number(limit) || 50, 200));

  const rows = db.prepare(sql).all(...params);
  res.json({ submissions: rows });
});

// GET /api/submissions/:id — Submission detail + code + per-test table
router.get('/submissions/:id', (req, res) => {
  const db = getDb();
  const sub = db.prepare(`
    SELECT s.*, u.username, u.full_name, p.code AS problem_code, p.slug AS problem_slug, p.title AS problem_title
    FROM submissions s
    JOIN users u ON u.id = s.user_id
    JOIN problems p ON p.id = s.problem_id
    WHERE s.id = ?
  `).get(Number(req.params.id));

  if (!sub) return res.status(404).json({ error: 'Không tìm thấy lượt nộp.' });
  if (req.user.role !== 'admin' && sub.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Bạn chỉ được xem bài nộp của chính mình.' });
  }

  res.json({
    submission: {
      id: sub.id,
      userId: sub.user_id,
      username: sub.username,
      fullName: sub.full_name,
      problemId: sub.problem_id,
      problemCode: sub.problem_code,
      problemSlug: sub.problem_slug,
      problemTitle: sub.problem_title,
      contestId: sub.contest_id,
      language: sub.language,
      sourceCode: sub.source_code,
      status: sub.status,
      verdict: sub.verdict,
      score: sub.score,
      maxScore: sub.max_score,
      passedTests: sub.passed_tests,
      totalTests: sub.total_tests,
      execTimeMs: sub.exec_time_ms,
      memoryKb: sub.memory_kb,
      compileOutput: sub.compile_output,
      details: JSON.parse(sub.details_json || '[]'),
      subtasks: JSON.parse(sub.subtask_json || '[]'),
      createdAt: sub.created_at,
    },
  });
});

// =====================================================================
// CONTESTS & SCOREBOARD (ICPC & OI + Scoreboard Freeze)
// =====================================================================
router.get('/contests', (req, res) => {
  const db = getDb();
  const isAdmin = req.user.role === 'admin';
  const rows = db
    .prepare(
      `SELECT c.*, (SELECT COUNT(*) FROM contest_problems cp WHERE cp.contest_id = c.id) AS problem_count
       FROM contests c
       ${isAdmin ? '' : 'WHERE c.is_published = 1'}
       ORDER BY c.start_time DESC`
    )
    .all();
  res.json({ contests: rows });
});

router.get('/contests/:slug', (req, res) => {
  const db = getDb();
  const param = req.params.slug;
  const contest = db.prepare('SELECT * FROM contests WHERE slug = ? OR id = ?').get(param, Number(param) || -1);
  if (!contest || (!contest.is_published && req.user.role !== 'admin')) {
    return res.status(404).json({ error: 'Không tìm thấy kỳ thi.' });
  }

  const now = new Date();
  const started = now >= new Date(contest.start_time) || req.user.role === 'admin';

  let problems = [];
  if (started) {
    problems = db.prepare(`
      SELECT cp.label, cp.max_points, p.id, p.code, p.slug, p.title, p.difficulty, p.time_limit_ms, p.memory_limit_mb,
             (SELECT MAX(s.score) FROM submissions s WHERE s.contest_id = cp.contest_id AND s.problem_id = p.id AND s.user_id = ?) AS my_best_score,
             EXISTS(SELECT 1 FROM submissions s WHERE s.contest_id = cp.contest_id AND s.problem_id = p.id AND s.user_id = ? AND s.verdict = 'AC') AS my_ac
      FROM contest_problems cp
      JOIN problems p ON p.id = cp.problem_id
      WHERE cp.contest_id = ?
      ORDER BY cp.order_index ASC, cp.label ASC
    `).all(req.user.id, req.user.id, contest.id);
  }

  res.json({ contest, started, problems, serverTime: now.toISOString() });
});

router.get('/contests/:slug/scoreboard', (req, res) => {
  const db = getDb();
  const param = req.params.slug;
  const contest = db.prepare('SELECT * FROM contests WHERE slug = ? OR id = ?').get(param, Number(param) || -1);
  if (!contest) return res.status(404).json({ error: 'Không tìm thấy kỳ thi.' });

  const cProblems = db.prepare(`
    SELECT cp.problem_id, cp.label, cp.max_points, p.slug, p.title
    FROM contest_problems cp
    JOIN problems p ON p.id = cp.problem_id
    WHERE cp.contest_id = ?
    ORDER BY cp.order_index ASC, cp.label ASC
  `).all(contest.id);

  const startMs = new Date(contest.start_time).getTime();
  const endMs = new Date(contest.end_time).getTime();
  const freezeMs =
    contest.freeze_minutes_before_end > 0
      ? endMs - contest.freeze_minutes_before_end * 60000
      : endMs + 1;
  const nowMs = Date.now();
  const isAdmin = req.user.role === 'admin';
  const isFrozenForViewer = !isAdmin && contest.freeze_minutes_before_end > 0 && nowMs >= freezeMs && nowMs <= endMs;

  const subs = db.prepare(`
    SELECT s.id, s.user_id, u.username, u.full_name, s.problem_id, s.verdict, s.score, s.max_score, s.created_at
    FROM submissions s
    JOIN users u ON u.id = s.user_id
    WHERE s.contest_id = ? AND u.role = 'student'
    ORDER BY s.id ASC
  `).all(contest.id);

  // Include all active students on scoreboard so team sees full roster
  const allStudents = db.prepare("SELECT id, username, full_name FROM users WHERE role = 'student' AND is_locked = 0").all();
  const userMap = new Map();
  for (const st of allStudents) {
    userMap.set(st.id, {
      userId: st.id,
      username: st.username,
      fullName: st.full_name,
      cells: {},
      totalSolved: 0,
      totalPenalty: 0,
      totalPoints: 0,
    });
  }

  for (const s of subs) {
    const subTimeMs = new Date(s.created_at).getTime();
    if (subTimeMs > endMs) continue;
    // If frozen and submission belongs to someone else after freeze time, hide result as FROZEN
    const hideFrozen = isFrozenForViewer && subTimeMs >= freezeMs && s.user_id !== req.user.id;

    if (!userMap.has(s.user_id)) {
      userMap.set(s.user_id, {
        userId: s.user_id,
        username: s.username,
        fullName: s.full_name,
        cells: {},
        totalSolved: 0,
        totalPenalty: 0,
        totalPoints: 0,
      });
    }
    const row = userMap.get(s.user_id);
    if (!row.cells[s.problem_id]) {
      row.cells[s.problem_id] = {
        ac: false,
        acMinute: 0,
        wrongTries: 0,
        frozenTries: 0,
        bestPoints: 0,
      };
    }
    const cell = row.cells[s.problem_id];
    if (hideFrozen) {
      cell.frozenTries++;
      continue;
    }

    if (contest.rule_type === 'ICPC') {
      if (!cell.ac) {
        if (s.verdict === 'AC') {
          cell.ac = true;
          cell.acMinute = Math.max(0, Math.floor((subTimeMs - startMs) / 60000));
        } else if (s.verdict !== 'CE' && s.verdict !== 'PENDING' && s.verdict !== 'JUDGING') {
          cell.wrongTries++;
        }
      }
    } else {
      // OI rule: scale score to contest problem max_points
      const cp = cProblems.find((x) => x.problem_id === s.problem_id);
      const scaleMax = cp ? cp.max_points : 100;
      const earned = s.max_score > 0 ? Math.round((s.score / s.max_score) * scaleMax * 100) / 100 : 0;
      if (earned > cell.bestPoints) {
        cell.bestPoints = earned;
        cell.acMinute = Math.max(0, Math.floor((subTimeMs - startMs) / 60000));
      }
      if (s.verdict === 'AC') cell.ac = true;
      cell.wrongTries++;
    }
  }

  const standings = Array.from(userMap.values()).map((r) => {
    for (const cp of cProblems) {
      const c = r.cells[cp.problem_id];
      if (!c) continue;
      if (contest.rule_type === 'ICPC') {
        if (c.ac) {
          r.totalSolved++;
          r.totalPenalty += c.acMinute + c.wrongTries * 20;
        }
      } else {
        r.totalPoints = Math.round((r.totalPoints + c.bestPoints) * 100) / 100;
        if (c.ac) r.totalSolved++;
        r.totalPenalty += c.acMinute;
      }
    }
    return r;
  });

  standings.sort((a, b) => {
    if (contest.rule_type === 'ICPC') {
      if (b.totalSolved !== a.totalSolved) return b.totalSolved - a.totalSolved;
      return a.totalPenalty - b.totalPenalty;
    } else {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return a.totalPenalty - b.totalPenalty;
    }
  });

  standings.forEach((r, idx) => {
    r.rank = idx + 1;
  });

  res.json({
    ruleType: contest.rule_type,
    isFrozen: isFrozenForViewer,
    freezeMinutesBeforeEnd: contest.freeze_minutes_before_end,
    problems: cProblems,
    standings,
  });
});

module.exports = router;
