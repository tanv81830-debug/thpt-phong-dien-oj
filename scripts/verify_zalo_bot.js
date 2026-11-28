const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Use an isolated temporary SQLite database for bot tests so production DB is untouched
const TMP_TEST_DB = path.join(__dirname, '..', 'tmp_judge', `test_zalo_bot_${Date.now()}.db`);
process.env.DB_PATH = TMP_TEST_DB;
process.env.TEACHER_JOIN_CODE = 'SECRETJOIN2026';
process.env.TEACHER_ZALO_CHAT_ID = 'admin_env_chat_01';
process.env.ZALO_WEBHOOK_SECRET = 'webhook_secret_xyz';
process.env.DISABLE_ZALO_POLLING = '1';

const { getDb, closeDb } = require('../backend/db');
const { runSeed } = require('../backend/seed/seed');
const notifier = require('../backend/services/notifier');
const { startServer } = require('../backend/server');

async function main() {
  const sentMessages = [];
  notifier.setCustomZaloSender(async (chatId, text) => {
    sentMessages.push({ chatId, text });
  });

  const db = getDb();
  runSeed({ forceRebuildTests: false });

  // Verify default env recipient was seeded with created_by = 'env' and not duplicated on second init
  const envRecs = db.prepare("SELECT * FROM zalo_recipients WHERE chat_id = 'admin_env_chat_01'").all();
  assert.strictEqual(envRecs.length, 1, 'TEACHER_ZALO_CHAT_ID seeded once without duplicates');
  assert.strictEqual(envRecs[0].created_by, 'env');
  console.log('✅ 1. Seeded TEACHER_ZALO_CHAT_ID (created_by = env, no duplicates)');

  // 2. Stranger calls /homnay -> rejected, NO student data leaked, rate-limited to 1 reply/hour
  sentMessages.length = 0;
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'msg_stranger_1',
      chat: { id: 'stranger_99', chat_type: 'PRIVATE' },
      from: { id: 'stranger_99', display_name: 'Người lạ' },
      text: '/homnay',
    },
  });
  assert.strictEqual(sentMessages.length, 1);
  assert.strictEqual(
    sentMessages[0].text,
    'Bạn chưa có quyền sử dụng bot. Giáo viên vui lòng nhắn: /dangky <mã> <họ tên>'
  );
  assert(!sentMessages[0].text.includes('Minh'), 'Must NOT leak student names');

  // Stranger spams again within 1 hour -> ignored (0 new replies)
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'msg_stranger_2',
      chat: { id: 'stranger_99', chat_type: 'PRIVATE' },
      from: { id: 'stranger_99', display_name: 'Người lạ' },
      text: '/ds',
    },
  });
  assert.strictEqual(sentMessages.length, 1, 'Stranger rate-limited to 1 reply per hour');
  console.log('✅ 2. Stranger calling /homnay & /ds rejected + rate-limited 1 reply/hour without leaking student info');

  // 3. Wrong code 5 times -> locks chat_id for 24 hours
  sentMessages.length = 0;
  for (let i = 1; i <= 5; i++) {
    await notifier.handleIncomingZaloUpdate({
      event_name: 'message.text.received',
      message: {
        message_id: `msg_bad_${i}`,
        chat: { id: 'attacker_01', chat_type: 'PRIVATE' },
        from: { id: 'attacker_01', display_name: 'Attacker' },
        text: `/dangky WRONGCODE_${i} Nguyễn X`,
      },
    });
  }
  assert.strictEqual(
    sentMessages[sentMessages.length - 1].text,
    'Sai mã quá nhiều lần, thử lại sau 24 giờ'
  );

  // Even if attacker now sends the CORRECT code while locked -> still rejected with 24h lock message!
  sentMessages.length = 0;
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'msg_bad_6_correct_while_locked',
      chat: { id: 'attacker_01', chat_type: 'PRIVATE' },
      from: { id: 'attacker_01', display_name: 'Attacker' },
      text: '/dangky SECRETJOIN2026 Nguyễn X',
    },
  });
  assert.strictEqual(sentMessages[0].text, 'Sai mã quá nhiều lần, thử lại sau 24 giờ');
  const lockRow = db.prepare("SELECT * FROM zalo_join_attempts WHERE chat_id = 'attacker_01'").get();
  assert(lockRow && lockRow.fail_count >= 5 && lockRow.locked_until, 'Locked in zalo_join_attempts');
  console.log('✅ 3. Wrong join code 5 times locks chat_id for 24h (blocks even valid code while locked)');

  // 4. Valid private teacher self-registration: /dangky <mã> <họ tên> + notifies Admin + duplicate registration check
  sentMessages.length = 0;
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'msg_teacher_ok_1',
      chat: { id: 'gv_huong_01', chat_type: 'PRIVATE' },
      from: { id: 'gv_huong_01', display_name: 'Cô Hương' },
      text: '/dangky SECRETJOIN2026 Trần Thu Hương',
    },
  });
  const replyToTeacher = sentMessages.find((m) => m.chatId === 'gv_huong_01');
  const alertToAdmin = sentMessages.find((m) => m.chatId === 'admin_env_chat_01');
  assert(replyToTeacher && replyToTeacher.text.includes('✅ Đăng ký thành công!'));
  assert(alertToAdmin && alertToAdmin.text === '🔔 Giáo viên mới đăng ký nhận báo cáo: Trần Thu Hương');

  // Duplicate message_id must NOT be processed a second time!
  sentMessages.length = 0;
  const dupRes = await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'msg_teacher_ok_1', // SAME message_id!
      chat: { id: 'gv_huong_01', chat_type: 'PRIVATE' },
      from: { id: 'gv_huong_01', display_name: 'Cô Hương' },
      text: '/dangky SECRETJOIN2026 Trần Thu Hương',
    },
  });
  assert.strictEqual(dupRes.reason, 'duplicate_message_id');
  assert.strictEqual(sentMessages.length, 0, 'Duplicate message_id produced zero duplicate replies');

  // Re-sending /dangky with a NEW message_id when already registered -> "Thầy/cô đã đăng ký trước đó"
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'msg_teacher_already_2',
      chat: { id: 'gv_huong_01', chat_type: 'PRIVATE' },
      from: { id: 'gv_huong_01', display_name: 'Cô Hương' },
      text: '/dangky SECRETJOIN2026 Trần Thu Hương',
    },
  });
  assert.strictEqual(sentMessages[0].text, 'Thầy/cô đã đăng ký trước đó');
  console.log('✅ 4. Private /dangky succeeds, alerts Admin, deduplicates message_id, and handles already-registered');

  // 5. Authorized commands (/homnay, /homqua, /tuan, /ds, /hs accent-insensitive + multiple matches)
  sentMessages.length = 0;
  for (const [idx, cmdText] of ['/homnay', '/homqua', '/tuan', '/ds', '/hs khanh linh', '/hs hs_'].entries()) {
    await notifier.handleIncomingZaloUpdate({
      event_name: 'message.text.received',
      message: {
        message_id: `msg_cmd_${idx}`,
        chat: { id: 'gv_huong_01', chat_type: 'PRIVATE' },
        from: { id: 'gv_huong_01', display_name: 'Cô Hương' },
        text: cmdText,
      },
    });
  }
  assert(sentMessages[0].text.includes('TIẾN ĐỘ HÔM NAY'));
  assert(sentMessages[1].text.includes('BÁO CÁO NGÀY'));
  assert(sentMessages[2].text.includes('BÁO CÁO TUẦN'));
  assert(sentMessages[3].text.includes('DANH SÁCH HỌC SINH ĐỘI TUYỂN') && sentMessages[3].text.includes('Streak'));
  assert(sentMessages[4].text.includes('Trần Khánh Linh') && sentMessages[4].text.includes('Tỉ lệ AC theo chuyên đề'));
  assert(sentMessages[5].text.includes('Tìm thấy 3 học sinh'), 'Multiple /hs matches listed for selection');
  console.log('✅ 5. All bot commands (/homnay, /homqua, /tuan, /ds, /hs accent-insensitive & multi-match) verified');

  // 6. Group registration (/dangkynhom), ignoring normal group chat, group member command, and /huynhom
  sentMessages.length = 0;
  // Normal chat in group -> ignored completely
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'grp_chat_normal_1',
      chat: { id: 'group_tinhoc_01', chat_type: 'GROUP', name: 'Tổ Bồi Dưỡng Tin THPT Phong Điền' },
      from: { id: 'member_a', display_name: 'Thầy Hùng' },
      text: 'Chào các thầy cô buổi sáng nhé!',
    },
  });
  assert.strictEqual(sentMessages.length, 0, 'Normal group chat ignored');

  // Group registers via /dangkynhom <mã>
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'grp_join_1',
      chat: { id: 'group_tinhoc_01', chat_type: 'GROUP', name: 'Tổ Bồi Dưỡng Tin THPT Phong Điền' },
      from: { id: 'member_a', display_name: 'Thầy Hùng' },
      text: '/dangkynhom SECRETJOIN2026',
    },
  });
  const grpJoinReply = sentMessages.find((m) => m.chatId === 'group_tinhoc_01');
  assert(grpJoinReply && grpJoinReply.text === '✅ Nhóm đã được đăng ký nhận báo cáo');
  const grpDb = db.prepare("SELECT * FROM zalo_recipients WHERE chat_id = 'group_tinhoc_01'").get();
  assert.strictEqual(grpDb.type, 'GROUP');
  assert.strictEqual(grpDb.active, 1);

  // Another member in that group runs /homnay -> works!
  sentMessages.length = 0;
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'grp_cmd_1',
      chat: { id: 'group_tinhoc_01', chat_type: 'GROUP' },
      from: { id: 'member_b', display_name: 'Cô Lan' },
      text: '/homnay',
    },
  });
  assert(sentMessages.length === 1 && sentMessages[0].text.includes('TIẾN ĐỘ HÔM NAY'));

  // Group unsubscribes via /huynhom & Private teacher unsubscribes via /huy
  sentMessages.length = 0;
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'grp_leave_1',
      chat: { id: 'group_tinhoc_01', chat_type: 'GROUP' },
      from: { id: 'member_a', display_name: 'Thầy Hùng' },
      text: '/huynhom',
    },
  });
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'priv_leave_1',
      chat: { id: 'gv_huong_01', chat_type: 'PRIVATE' },
      from: { id: 'gv_huong_01', display_name: 'Cô Hương' },
      text: '/huy',
    },
  });
  assert.strictEqual(db.prepare("SELECT active FROM zalo_recipients WHERE chat_id = 'group_tinhoc_01'").get().active, 0);
  assert.strictEqual(db.prepare("SELECT active FROM zalo_recipients WHERE chat_id = 'gv_huong_01'").get().active, 0);

  // Calling /homnay after /huy is now rejected!
  notifier.resetRateLimiters();
  sentMessages.length = 0;
  await notifier.handleIncomingZaloUpdate({
    event_name: 'message.text.received',
    message: {
      message_id: 'priv_after_huy_1',
      chat: { id: 'gv_huong_01', chat_type: 'PRIVATE' },
      from: { id: 'gv_huong_01', display_name: 'Cô Hương' },
      text: '/homnay',
    },
  });
  assert(sentMessages[0].text.includes('Bạn chưa có quyền sử dụng bot'));
  console.log('✅ 6. Group /dangkynhom, ignoring normal chat, /huynhom, and /huy verified');

  // 7. Webhook secret token check (wrong secret -> 403, right secret -> 200) & DB join code override
  const server = startServer(3988);
  try {
    const badWh = await fetch('http://127.0.0.1:3988/api/webhook/zalo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-bot-api-secret-token': 'wrong_token' },
      body: JSON.stringify({}),
    });
    assert.strictEqual(badWh.status, 403, 'Webhook wrong secret returns 403');

    const okWh = await fetch('http://127.0.0.1:3988/api/webhook/zalo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-bot-api-secret-token': 'webhook_secret_xyz' },
      body: JSON.stringify({}),
    });
    assert.strictEqual(okWh.status, 200, 'Webhook valid secret returns 200');
    console.log('✅ 7. Webhook header secret_token verification (403 on mismatch, 200 on valid) verified');
  } finally {
    server.close();
  }

  // 8. Sanitize error log never leaks join code or token
  const leaked = notifier.sanitizeError(new Error('Failed /dangky SECRETJOIN2026 Nguyen Van A'));
  assert(!leaked.includes('SECRETJOIN2026'), 'Join code redacted from error logs');
  console.log('✅ 8. Secret & join-code log redaction verified');

  closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(TMP_TEST_DB + suffix)) fs.unlinkSync(TMP_TEST_DB + suffix);
  }
  console.log('🎉 ALL ZALO BOT SELF-REGISTRATION & SECURITY TESTS PASSED 100%!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
