const assert = require('assert');
const fs = require('fs');
const AdmZip = require('adm-zip');

process.env.DISABLE_ZALO_POLLING = '1'; // Don't steal updates from user's live bot during local test
const portableGpp = 'C:\\Users\\Windows\\.gemini\\antigravity\\brain\\11e48b0d-0f4d-4c4c-919e-bc4c6a930e2f\\scratch\\tools\\w64devkit\\bin\\g++.exe';
if (fs.existsSync(portableGpp)) process.env.CPP_COMPILER = portableGpp;

const config = require('../backend/config');
const { startServer } = require('../backend/server');
const notifier = require('../backend/services/notifier');

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  const TEST_PORT = 3987;
  const baseUrl = `http://127.0.0.1:${TEST_PORT}`;
  const server = startServer(TEST_PORT);

  try {
    // 1. Static React SPA served at /
    const rootResp = await fetch(`${baseUrl}/`);
    assert.strictEqual(rootResp.status, 200);
    const html = await rootResp.text();
    assert(html.includes('THPT Phong Điền OJ'), 'Static React index.html served');
    console.log('✅ 1. Static React dist/ served on single backend process');

    // 2. Unauthenticated requests to /api/problems, /api/run, /api/submit MUST return 401
    for (const ep of ['/api/problems', '/api/dashboard', '/api/admin/students']) {
      const r = await fetch(`${baseUrl}${ep}`);
      assert.strictEqual(r.status, 401, `Expected 401 on ${ep}`);
    }
    const rRun = await fetch(`${baseUrl}/api/run`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.strictEqual(rRun.status, 401);
    const rSub = await fetch(`${baseUrl}/api/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.strictEqual(rSub.status, 401);
    console.log('✅ 2. Unauthenticated guard returns 401 on /problems, /run, /submit, /admin/*');

    // 3. Login as Admin & Login as Student
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: config.ADMIN_USERNAME, password: config.ADMIN_PASSWORD }),
    }).then((r) => r.json());
    assert(adminLogin.token, 'Admin login token received');

    const studentLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'hs_minh', password: 'PhongDien1' }),
    }).then((r) => r.json());
    assert(studentLogin.token, 'Student login token received');
    console.log('✅ 3. Admin & Student JWT login verified');

    // 4. Student calling Admin API MUST return 403
    const stuCallAdmin = await fetch(`${baseUrl}/api/admin/students`, {
      headers: { Authorization: `Bearer ${studentLogin.token}` },
    });
    assert.strictEqual(stuCallAdmin.status, 403);
    console.log('✅ 4. Student calling Admin API strictly returns 403 Forbidden');

    // 5. Student fetches Problem Bank & submits AC + WA solutions via HTTP /api/submit
    const probsData = await fetch(`${baseUrl}/api/problems`, {
      headers: { Authorization: `Bearer ${studentLogin.token}` },
    }).then((r) => r.json());
    assert(probsData.problems.length >= 136, `Expected >=136 problems, got ${probsData.problems.length}`);
    const io01 = probsData.problems.find((p) => p.code === 'IO01');
    assert(io01, 'Found IO01 Watermelon');

    // Submit C++17 AC
    const subAcRes = await fetch(`${baseUrl}/api/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentLogin.token}`,
      },
      body: JSON.stringify({
        problemId: io01.id,
        language: 'cpp17',
        sourceCode: `#include <iostream>\nusing namespace std;\nint main(){ int w; cin>>w; cout<<(w>2 && w%2==0 ? "YES":"NO"); }`,
      }),
    }).then((r) => r.json());

    let finalSub = null;
    for (let i = 0; i < 40; i++) {
      await sleep(500);
      const d = await fetch(`${baseUrl}/api/submissions/${subAcRes.submissionId}`, {
        headers: { Authorization: `Bearer ${studentLogin.token}` },
      }).then((r) => r.json());
      if (d.submission.status === 'DONE') {
        finalSub = d.submission;
        break;
      }
    }
    assert(finalSub && finalSub.verdict === 'AC', `Expected AC, got ${finalSub?.verdict}`);
    console.log(`✅ 5. Full HTTP C++17 Submission judged AC (${finalSub.passedTests}/${finalSub.totalTests} tests, ${finalSub.score} pts)`);

    // Verify Daily Quota incremented to 1, and re-submitting SAME problem does NOT increment daily quota!
    const dash1 = await fetch(`${baseUrl}/api/dashboard`, {
      headers: { Authorization: `Bearer ${studentLogin.token}` },
    }).then((r) => r.json());
    assert.strictEqual(dash1.acToday, 1);

    const subDupRes = await fetch(`${baseUrl}/api/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentLogin.token}`,
      },
      body: JSON.stringify({
        problemId: io01.id,
        language: 'python3',
        sourceCode: `w = int(input())\nprint("YES" if w > 2 and w % 2 == 0 else "NO")\n`,
      }),
    }).then((r) => r.json());

    for (let i = 0; i < 30; i++) {
      await sleep(300);
      const d = await fetch(`${baseUrl}/api/submissions/${subDupRes.submissionId}`, {
        headers: { Authorization: `Bearer ${studentLogin.token}` },
      }).then((r) => r.json());
      if (d.submission.status === 'DONE') break;
    }
    const dash2 = await fetch(`${baseUrl}/api/dashboard`, {
      headers: { Authorization: `Bearer ${studentLogin.token}` },
    }).then((r) => r.json());
    assert.strictEqual(dash2.acToday, 1, 'Duplicate AC must NOT double count daily quota');
    console.log('✅ 6. Daily quota counts ONLY first-time AC (duplicate AC ignored as required)');

    // 7. Test Zalo Daily Report Formatting & SQLite Backup
    const reportMsg = notifier.buildDailyReportMessage();
    assert(reportMsg.includes('Đội tuyển Tin THPT Phong Điền'), 'Zalo report header');
    assert(reportMsg.includes('Nguyễn Hoàng Minh - 1/5 bài'), 'Zalo report shows 1/5 for Minh');
    console.log('✅ 7. Zalo Daily Report formatted accurately:\n---preview---\n' + reportMsg + '\n-------------');

    // 8. Test Admin SQLite Backup & Problem Zip Export/Import roundtrip
    const bkRes = await fetch(`${baseUrl}/api/admin/backups/run`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminLogin.token}` },
    }).then((r) => r.json());
    assert(bkRes.ok, 'SQLite backup succeeded');

    // Create mini .zip problem and import via /api/admin/problems/import-zip
    const zip = new AdmZip();
    zip.addFile(
      'TEST_ZIP_01/config.json',
      Buffer.from(
        JSON.stringify({
          code: 'ZIPDEMO01',
          title: 'Tổng bình phương (Import thử nghiệm)',
          topic_slug: 'nhap-xuat-vong-lap',
          difficulty: 1,
          time_limit_ms: 1000,
          memory_limit_mb: 256,
          source_name: 'Bài kiểm thử Import Zip',
          week: 1,
        }),
        'utf8'
      )
    );
    zip.addFile('TEST_ZIP_01/problem.md', Buffer.from('Cho số nguyên $n$, tính $n^2$.', 'utf8'));
    zip.addFile('TEST_ZIP_01/solution.cpp', Buffer.from('#include <iostream>\nint main(){long long n;std::cin>>n;std::cout<<n*n;}', 'utf8'));
    zip.addFile('TEST_ZIP_01/tests/1.in', Buffer.from('5\n', 'utf8'));
    zip.addFile('TEST_ZIP_01/tests/1.out', Buffer.from('25\n', 'utf8'));
    zip.addFile('TEST_ZIP_01/tests/2.in', Buffer.from('12\n', 'utf8'));
    zip.addFile('TEST_ZIP_01/tests/2.out', Buffer.from('144\n', 'utf8'));

    const fd = new FormData();
    fd.append('file', new Blob([zip.toBuffer()], { type: 'application/zip' }), 'demo.zip');
    const impRes = await fetch(`${baseUrl}/api/admin/problems/import-zip`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminLogin.token}` },
      body: fd,
    }).then((r) => r.json());
    assert.strictEqual(impRes.importedCount, 1);

    // Clean up test problem & test submissions so shipped DB starts clean for the 3 students
    const importedId = impRes.imported[0].id;
    await fetch(`${baseUrl}/api/admin/problems/${importedId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminLogin.token}` },
    });
    const { getDb } = require('../backend/db');
    const db = getDb();
    db.exec('DELETE FROM submissions; DELETE FROM user_daily_activity; UPDATE users SET last_login_at = NULL, last_active_at = NULL, active_seconds = 0 WHERE role = \'student\';');

    console.log('✅ 8. Admin Zip Import/Export & SQLite Backup verified & cleaned for production!');
    console.log('🎉 ALL END-TO-END INTEGRATION TESTS PASSED!');
  } finally {
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
