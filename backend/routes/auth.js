const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb, getTodayVN } = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' });
  }
  const db = getDb();
  const user = db
    .prepare('SELECT * FROM users WHERE username = ?')
    .get(String(username).trim());

  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
  }
  if (user.is_locked) {
    return res.status(403).json({ error: 'Tài khoản đã bị khóa. Vui lòng liên hệ Giáo viên phụ trách.' });
  }

  const nowIso = new Date().toISOString();
  const todayVN = getTodayVN();
  db.prepare('UPDATE users SET last_login_at = ?, last_active_at = ? WHERE id = ?').run(nowIso, nowIso, user.id);
  db.prepare(`
    INSERT INTO user_daily_activity (user_id, date_vn, active_seconds)
    VALUES (?, ?, 10)
    ON CONFLICT(user_id, date_vn) DO UPDATE SET active_seconds = active_seconds + 10
  `).run(user.id, todayVN);

  const token = signToken(user);
  return res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role,
      classId: user.class_id,
      currentWeek: user.current_week,
      mustChangePassword: Boolean(user.must_change_password),
    },
  });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  const u = req.user;
  res.json({
    user: {
      id: u.id,
      username: u.username,
      fullName: u.full_name,
      role: u.role,
      classId: u.class_id,
      currentWeek: u.current_week,
      mustChangePassword: Boolean(u.must_change_password),
    },
  });
});

// POST /api/auth/change-password
router.post('/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
  }
  const db = getDb();
  const fullUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!fullUser) {
    return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  }
  if (!bcrypt.compareSync(String(currentPassword || ''), fullUser.password_hash)) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }
  const newHash = bcrypt.hashSync(String(newPassword), 10);
  const nextTv = (fullUser.token_version || 1) + 1;
  db.prepare('UPDATE users SET password_hash = ?, must_change_password = 0, token_version = ? WHERE id = ?').run(
    newHash,
    nextTv,
    fullUser.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(fullUser.id);
  const newToken = signToken(updated);
  res.json({ ok: true, token: newToken, message: 'Đổi mật khẩu thành công!' });
});

module.exports = router;
