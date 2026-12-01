const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const compression = require('compression');

// Automatically wire portable w64devkit g++ if running locally on Windows dev environment
const localWinGpp = 'C:\\Users\\Windows\\.gemini\\antigravity\\brain\\11e48b0d-0f4d-4c4c-919e-bc4c6a930e2f\\scratch\\tools\\w64devkit\\bin\\g++.exe';
if (process.platform === 'win32' && !process.env.CPP_COMPILER && fs.existsSync(localWinGpp)) {
  process.env.CPP_COMPILER = localWinGpp;
}

const config = require('./config');
const { getDb } = require('./db');
const authRoutes = require('./routes/auth');
const ojRoutes = require('./routes/oj');
const adminRoutes = require('./routes/admin');
const notifier = require('./services/notifier');
const scheduler = require('./services/scheduler');
const cloudSync = require('./services/cloud_sync');

const app = express();
app.disable('x-powered-by');
app.use(compression());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Lazy-init DB inside routes / startup so cloud restore runs first if configured
app.use((req, res, next) => {
  getDb();
  next();
});

// Public health endpoint (does NOT expose any student data or secrets)
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'THPT Phong Điền Online Judge', tz: config.TZ });
});

// Optional Zalo Bot Webhook endpoint (verifies header secret_token in constant-time; returns 403 on mismatch)
app.post('/api/webhook/zalo', async (req, res) => {
  if (config.ZALO_WEBHOOK_SECRET) {
    const headerSecret = String(
      req.headers['x-bot-api-secret-token'] || req.headers['x-zalo-secret-token'] || ''
    );
    if (!notifier.constantTimeVerifyCode(headerSecret, config.ZALO_WEBHOOK_SECRET)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
  }
  res.json({ ok: true });
  try {
    await notifier.handleIncomingZaloUpdate(req.body);
  } catch (err) {
    console.error('[ZaloWebhook]', notifier.sanitizeError(err));
  }
});

// Auth & Protected API routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/external', require('./routes/external'));
app.use('/api', ojRoutes);

// Uploaded problem attachments (protected by auth token via query or header)
const { requireAuth } = require('./middleware/auth');
app.use('/uploads', requireAuth, express.static(config.UPLOADS_DIR));

// Serve static React frontend from dist/
const distDir = path.join(config.ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1h' }));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API endpoint không tồn tại.' });
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('THPT Phong Điền OJ Backend đang chạy. Chạy `npm run build` để build giao diện frontend ra dist/.');
  });
}

function startServer(port = config.PORT) {
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`============================================================`);
    console.log(`🚀 THPT Phong Điền OJ đang chạy tại: http://localhost:${port}`);
    console.log(`🕒 Múi giờ: ${config.TZ} | Giờ báo cáo Zalo: ${config.REPORT_TIME}`);
    console.log(`============================================================`);
  });

  scheduler.startSchedulers();
  if (process.env.DISABLE_ZALO_POLLING !== '1') {
    notifier.startZaloPolling();
  }
  return server;
}

if (require.main === module) {
  (async () => {
    await cloudSync.restoreDbFromCloudIfNeeded();
    const { runSeed } = require('./seed/seed');
    runSeed({ forceRebuildTests: false });
    startServer();
    // Sync SQLite snapshot to private HF Dataset every 5 minutes if configured
    setInterval(() => {
      cloudSync.pushDbSnapshotToCloud();
    }, 5 * 60 * 1000);
  })();
}

module.exports = { app, startServer };
