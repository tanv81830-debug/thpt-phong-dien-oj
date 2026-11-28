const { DatabaseSync } = require('node:sqlite');
const bcrypt = require('bcryptjs');
const config = require('./config');

let dbInstance = null;

function getTodayVN(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: config.TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(date); // YYYY-MM-DD
}

function getNowVNISO() {
  return new Date().toISOString();
}

function getDb() {
  if (dbInstance) return dbInstance;
  const db = new DatabaseSync(config.DB_PATH);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      daily_quota INTEGER DEFAULT 5,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'student')),
      class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
      daily_quota INTEGER DEFAULT NULL,
      current_week INTEGER DEFAULT 1,
      is_locked INTEGER DEFAULT 0,
      must_change_password INTEGER DEFAULT 0,
      token_version INTEGER DEFAULT 1,
      teacher_note TEXT DEFAULT '',
      active_seconds INTEGER DEFAULT 0,
      last_login_at TEXT DEFAULT NULL,
      last_active_at TEXT DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      order_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      short_desc TEXT DEFAULT '',
      theory_markdown TEXT DEFAULT '',
      cpp_template TEXT DEFAULT '',
      python_template TEXT DEFAULT '',
      complexity_notes TEXT DEFAULT '',
      common_pitfalls TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
      difficulty INTEGER NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 5),
      tags TEXT DEFAULT '[]',
      statement_md TEXT NOT NULL,
      input_format TEXT DEFAULT '',
      output_format TEXT DEFAULT '',
      constraints_text TEXT DEFAULT '',
      samples_json TEXT DEFAULT '[]',
      attachment_url TEXT DEFAULT '',
      time_limit_ms INTEGER NOT NULL DEFAULT 1000,
      memory_limit_mb INTEGER NOT NULL DEFAULT 256,
      io_mode TEXT NOT NULL DEFAULT 'stdin' CHECK (io_mode IN ('stdin', 'file')),
      input_file TEXT DEFAULT '',
      output_file TEXT DEFAULT '',
      checker_type TEXT NOT NULL DEFAULT 'trim_lines' CHECK (checker_type IN ('trim_lines', 'exact', 'float_1e6', 'custom_py')),
      custom_checker_code TEXT DEFAULT '',
      scoring_mode TEXT NOT NULL DEFAULT 'sum' CHECK (scoring_mode IN ('sum', 'subtask')),
      subtasks_json TEXT DEFAULT '[]',
      source_name TEXT NOT NULL DEFAULT '',
      source_platform TEXT NOT NULL DEFAULT '',
      source_year TEXT DEFAULT '',
      source_code TEXT DEFAULT '',
      source_url TEXT DEFAULT '',
      solution_cpp TEXT DEFAULT '',
      solution_py TEXT DEFAULT '',
      editorial_md TEXT DEFAULT '',
      generator_code TEXT DEFAULT '',
      hide_editorial_until TEXT DEFAULT NULL,
      publish_at TEXT DEFAULT NULL,
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'hidden')),
      verified_by_judge INTEGER DEFAULT 0,
      order_in_topic INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS testcases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      test_index INTEGER NOT NULL,
      subtask_id INTEGER DEFAULT 1,
      points REAL DEFAULT 10,
      is_sample INTEGER DEFAULT 0,
      input_path TEXT DEFAULT '',
      output_path TEXT DEFAULT '',
      input_preview TEXT DEFAULT '',
      output_preview TEXT DEFAULT '',
      note TEXT DEFAULT '',
      UNIQUE(problem_id, test_index)
    );

    CREATE TABLE IF NOT EXISTS weeks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_number INTEGER UNIQUE NOT NULL,
      title TEXT NOT NULL,
      goal TEXT DEFAULT '',
      theory_summary TEXT DEFAULT '',
      topic_slugs TEXT DEFAULT '[]',
      is_unlocked_default INTEGER DEFAULT 1,
      weekend_contest_id INTEGER DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS week_problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_id INTEGER NOT NULL REFERENCES weeks(id) ON DELETE CASCADE,
      problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      is_required INTEGER NOT NULL DEFAULT 1,
      order_index INTEGER DEFAULT 0,
      UNIQUE(week_id, problem_id)
    );

    CREATE TABLE IF NOT EXISTS student_week_locks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      week_number INTEGER NOT NULL,
      is_unlocked INTEGER NOT NULL DEFAULT 1,
      UNIQUE(user_id, week_number)
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      class_id INTEGER REFERENCES classes(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      week_number INTEGER DEFAULT NULL,
      is_required INTEGER DEFAULT 1,
      due_at TEXT DEFAULT NULL,
      hide_solution_until_due INTEGER DEFAULT 1,
      note TEXT DEFAULT '',
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS assignment_Reads (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      seen_at TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, assignment_id)
    );

    CREATE TABLE IF NOT EXISTS contests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      rule_type TEXT NOT NULL DEFAULT 'OI' CHECK (rule_type IN ('ICPC', 'OI')),
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      duration_minutes INTEGER DEFAULT 180,
      freeze_minutes_before_end INTEGER DEFAULT 60,
      is_published INTEGER DEFAULT 1,
      week_number INTEGER DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS contest_problems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      contest_id INTEGER NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
      problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      label TEXT NOT NULL DEFAULT 'A',
      max_points REAL DEFAULT 100,
      order_index INTEGER DEFAULT 0,
      UNIQUE(contest_id, problem_id)
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      problem_id INTEGER NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
      contest_id INTEGER REFERENCES contests(id) ON DELETE SET NULL,
      language TEXT NOT NULL CHECK (language IN ('cpp17', 'python3', 'pascal')),
      source_code TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING',
      verdict TEXT NOT NULL DEFAULT 'PENDING',
      score REAL DEFAULT 0,
      max_score REAL DEFAULT 100,
      passed_tests INTEGER DEFAULT 0,
      total_tests INTEGER DEFAULT 0,
      exec_time_ms INTEGER DEFAULT 0,
      memory_kb INTEGER DEFAULT 0,
      compile_output TEXT DEFAULT '',
      details_json TEXT DEFAULT '[]',
      subtask_json TEXT DEFAULT '[]',
      is_first_ac INTEGER DEFAULT 0,
      ac_date_vn TEXT DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_submissions_user_prob ON submissions(user_id, problem_id);
    CREATE INDEX IF NOT EXISTS idx_submissions_ac_date ON submissions(user_id, is_first_ac, ac_date_vn);
    CREATE INDEX IF NOT EXISTS idx_submissions_contest ON submissions(contest_id, user_id);

    CREATE TABLE IF NOT EXISTS user_daily_activity (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      date_vn TEXT NOT NULL,
      submit_count INTEGER DEFAULT 0,
      first_ac_count INTEGER DEFAULT 0,
      active_seconds INTEGER DEFAULT 0,
      PRIMARY KEY (user_id, date_vn)
    );

    CREATE TABLE IF NOT EXISTS zalo_recipients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      chat_id TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL DEFAULT 'PRIVATE' CHECK (type IN ('PRIVATE', 'GROUP')),
      class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
      is_active INTEGER DEFAULT 1,
      active INTEGER DEFAULT 1,
      is_blocked INTEGER DEFAULT 0,
      created_by TEXT DEFAULT 'admin',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS zalo_join_attempts (
      chat_id TEXT PRIMARY KEY,
      fail_count INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT DEFAULT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS zalo_processed_messages (
      message_id TEXT PRIMARY KEY,
      chat_id TEXT DEFAULT '',
      processed_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS zalo_pair_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      label_name TEXT DEFAULT 'Giáo viên',
      phone TEXT DEFAULT '',
      class_id INTEGER DEFAULT NULL,
      expires_at TEXT NOT NULL,
      used_by_chat_id TEXT DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS holidays (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date_vn TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS notification_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel TEXT NOT NULL DEFAULT 'zalo',
      recipient_name TEXT DEFAULT '',
      recipient_target TEXT DEFAULT '',
      report_type TEXT DEFAULT 'daily',
      content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      error_message TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  runMigrations(db);
  initDefaultData(db);
  dbInstance = db;
  return db;
}

function runMigrations(db) {
  // Safely add new columns to zalo_recipients on existing databases without losing data
  const cols = new Set(db.prepare('PRAGMA table_info(zalo_recipients)').all().map((c) => c.name));
  if (!cols.has('type')) {
    db.exec("ALTER TABLE zalo_recipients ADD COLUMN type TEXT NOT NULL DEFAULT 'PRIVATE'");
  }
  if (!cols.has('active')) {
    db.exec('ALTER TABLE zalo_recipients ADD COLUMN active INTEGER DEFAULT 1');
    db.exec('UPDATE zalo_recipients SET active = is_active');
  }
  if (!cols.has('is_blocked')) {
    db.exec('ALTER TABLE zalo_recipients ADD COLUMN is_blocked INTEGER DEFAULT 0');
  }
  if (!cols.has('created_by')) {
    db.exec("ALTER TABLE zalo_recipients ADD COLUMN created_by TEXT DEFAULT 'admin'");
    if (config.TEACHER_ZALO_CHAT_ID) {
      db.prepare("UPDATE zalo_recipients SET created_by = 'env' WHERE chat_id = ?").run(config.TEACHER_ZALO_CHAT_ID);
    }
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS zalo_join_attempts (
      chat_id TEXT PRIMARY KEY,
      fail_count INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT DEFAULT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS zalo_processed_messages (
      message_id TEXT PRIMARY KEY,
      chat_id TEXT DEFAULT '',
      processed_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function closeDb() {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {}
    dbInstance = null;
  }
}

function getSetting(db, key, fallback = '') {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setSetting(db, key, value) {
  db.prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
  `).run(key, String(value));
}

function initDefaultData(db) {
  const defaultSettings = {
    site_title: 'THPT Phong Điền OJ – Đội tuyển Tin học',
    daily_quota: String(config.DAILY_QUOTA),
    reminder_time: config.REMINDER_TIME,
    report_time: config.REPORT_TIME,
    difficulty_gate_enabled: '1', // Require >=70% AC of previous difficulty to unlock next
    difficulty_gate_percent: '70',
    zalo_enabled: '1',
    zalo_polling_offset: '0',
    teacher_zalo_phone: config.TEACHER_ZALO_PHONE,
    total_weeks: '8',
  };

  for (const [k, v] of Object.entries(defaultSettings)) {
    db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').run(k, v);
  }

  // Default class for THPT Phong Điền
  db.prepare(`
    INSERT OR IGNORE INTO classes (id, name, description, daily_quota)
    VALUES (1, 'Đội tuyển HSG Tin THPT Phong Điền', 'Lớp bồi dưỡng đội tuyển Học sinh giỏi & Tin học trẻ THPT Phong Điền', ?)
  `).run(config.DAILY_QUOTA);

  // Default Admin from .env
  const existingAdmin = db.prepare('SELECT id FROM users WHERE username = ?').get(config.ADMIN_USERNAME);
  if (!existingAdmin) {
    const anyAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
    if (!anyAdmin) {
      const hash = bcrypt.hashSync(config.ADMIN_PASSWORD, 10);
      db.prepare(`
        INSERT INTO users (username, password_hash, full_name, role, must_change_password)
        VALUES (?, ?, ?, 'admin', 1)
      `).run(config.ADMIN_USERNAME, hash, config.ADMIN_FULLNAME);
    }
  }

  // Seed default Zalo recipient if TEACHER_ZALO_CHAT_ID is present in .env (created_by = 'env', no duplicates)
  if (config.TEACHER_ZALO_CHAT_ID) {
    db.prepare(`
      INSERT INTO zalo_recipients (name, phone, chat_id, type, class_id, is_active, active, is_blocked, created_by)
      VALUES (?, ?, ?, 'PRIVATE', NULL, 1, 1, 0, 'env')
      ON CONFLICT(chat_id) DO NOTHING
    `).run('Giáo viên phụ trách (Mặc định)', config.TEACHER_ZALO_PHONE, config.TEACHER_ZALO_CHAT_ID);
  }
}

module.exports = {
  getDb,
  closeDb,
  runMigrations,
  getSetting,
  setSetting,
  getTodayVN,
  getNowVNISO,
};
