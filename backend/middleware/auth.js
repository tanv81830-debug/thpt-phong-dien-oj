const jwt = require('jsonwebtoken');
const config = require('../config');
const { getDb, getTodayVN } = require('../db');

function signToken(user) {
  return jwt.sign(
    {
      uid: user.id,
      username: user.username,
      role: user.role,
      tv: user.token_version || 1,
    },
    config.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    let token = '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.query && req.query.token) {
      token = String(req.query.token);
    }
    if (!token) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
    }
    const decoded = jwt.verify(token, config.JWT_SECRET);
    const db = getDb();
    const user = db
      .prepare(
        'SELECT id, username, full_name, role, class_id, daily_quota, current_week, is_locked, must_change_password, token_version, last_active_at FROM users WHERE id = ?'
      )
      .get(decoded.uid);

    if (!user) {
      return res.status(401).json({ error: 'Tài khoản không tồn tại.' });
    }
    if (user.is_locked) {
      return res.status(401).json({ error: 'Tài khoản đã bị khóa bởi Giáo viên.' });
    }
    if ((user.token_version || 1) !== (decoded.tv || 1)) {
      return res.status(401).json({ error: 'Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.' });
    }

    // Track light activity pulse (at most once per 60 seconds)
    const now = Date.now();
    const lastActive = user.last_active_at ? new Date(user.last_active_at).getTime() : 0;
    if (now - lastActive >= 60000) {
      const deltaSec = lastActive > 0 && now - lastActive <= 300000 ? Math.round((now - lastActive) / 1000) : 60;
      const nowIso = new Date(now).toISOString();
      const todayVN = getTodayVN();
      db.prepare('UPDATE users SET last_active_at = ?, active_seconds = active_seconds + ? WHERE id = ?').run(
        nowIso,
        deltaSec,
        user.id
      );
      db.prepare(`
        INSERT INTO user_daily_activity (user_id, date_vn, active_seconds)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, date_vn) DO UPDATE SET active_seconds = active_seconds + excluded.active_seconds
      `).run(user.id, todayVN, deltaSec);
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn (7 ngày).' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Chỉ Giáo viên Quản trị (Admin) mới có quyền thực hiện thao tác này.' });
  }
  next();
}

module.exports = {
  signToken,
  requireAuth,
  requireAdmin,
};
