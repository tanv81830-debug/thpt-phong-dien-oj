const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const config = require('../config');
const { getDb } = require('../db');
const topicsData = require('./topics_data');
const part1 = require('./problems_part1');
const part2Obj = require('./problems_part2');
const part3 = require('./problems_part3');
const part4 = require('./problems_part4');
const part5 = require('./problems_part5');
const part6 = require('./problems_part6');

// Patch NT05 clean C++ & Python solutions
const nt05 = part1.find((p) => p.code === 'NT05');
if (nt05) {
  nt05.solution_cpp = part2Obj.patchNT05Cpp;
  nt05.solution_py = part2Obj.patchNT05Py;
}

const ALL_PROBLEMS = [
  ...part1,
  ...part2Obj.problems,
  ...part3,
  ...part4,
  ...part5,
  ...part6,
];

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

const WEEKS_PLAN = [
  {
    week_number: 1,
    title: 'Tuần 1: Nhập xuất, Rẽ nhánh, Vòng lặp, Mảng 1–2D & Xâu cơ bản',
    goal: 'Thành thạo Fast I/O, tránh tràn số 64-bit, thao tác mảng 1–2 chiều và chuẩn hóa xâu ký tự.',
    theory_summary: 'Đọc kỹ Lý thuyết Chuyên đề 1, 3 và 4. Chú ý kiểu dữ liệu `long long` trong C++17 và `sys.stdin.read().split()` trong Python 3.',
    topic_slugs: ['nhap-xuat-vong-lap', 'mang-ma-tran', 'xu-ly-xau'],
  },
  {
    week_number: 2,
    title: 'Tuần 2: Số học, Sàng nguyên tố, Modulo, Lũy thừa nhanh & Tổ hợp',
    goal: 'Làm chủ ước bội, sàng Eratosthenes O(N log log N), lũy thừa nhị phân, Định lý Fermat nhỏ, hệ số nhị thức C(n,k) và hình học cơ bản.',
    theory_summary: 'Đọc Lý thuyết Chuyên đề 2 và 15. Ghi nhớ công thức nghịch đảo modulo `pow(a, MOD-2, MOD)`.',
    topic_slugs: ['so-hoc', 'hinh-hoc-to-hop-xac-suat'],
  },
  {
    week_number: 3,
    title: 'Tuần 3: Sắp xếp, Chặt nhị phân kết quả, Prefix Sum 1D/2D & Hai con trỏ',
    goal: 'Tối ưu thuật toán từ O(N²) xuống O(N log N) và O(N) bằng chặt nhị phân trên tập kết quả, mảng cộng dồn, mảng hiệu và cửa sổ trượt.',
    theory_summary: 'Đọc Lý thuyết Chuyên đề 5, 6 và 7.',
    topic_slugs: ['sap-xep-tim-kiem-nhi-phan', 'hai-con-tro', 'mang-cong-don'],
  },
  {
    week_number: 4,
    title: 'Tuần 4: Đệ quy, Quay lui, Tham lam, Cấu trúc dữ liệu STL + Thi thử Giữa kỳ',
    goal: 'Vận dụng nhuần nhuyễn quay lui cắt nhánh, chiến lược tham lam đoạn thẳng, Monotonic Stack, Priority Queue, Multiset và làm đề Thi thử Giữa kỳ 180 phút.',
    theory_summary: 'Đọc Lý thuyết Chuyên đề 8, 9 và 10.',
    topic_slugs: ['de-quy-quay-lui', 'tham-lam', 'cau-truc-du-lieu-stl'],
  },
  {
    week_number: 5,
    title: 'Tuần 5: Quy hoạch động toàn diện (Cái túi, LIS, LCS/Edit, Lưới, Đoạn, Bitmask, Chữ số)',
    goal: 'Xây dựng công thức truy hồi và tối ưu không gian nhớ cho toàn bộ các dạng Quy hoạch động trọng tâm từ AtCoder DP & CSES.',
    theory_summary: 'Đọc Lý thuyết Chuyên đề 11.',
    topic_slugs: ['quy-hoach-dong'],
  },
  {
    week_number: 6,
    title: 'Tuần 6: Lý thuyết Đồ thị (DFS, BFS, Liên thông, Tô-pô, Dijkstra, Floyd, DSU, MST)',
    goal: 'Nhận diện mô hình đồ thị, cài đặt chuẩn xác BFS mê cung, Dijkstra hàng đợi ưu tiên, Floyd-Warshall và cây khung nhỏ nhất Kruskal.',
    theory_summary: 'Đọc Lý thuyết Chuyên đề 12.',
    topic_slugs: ['do-thi'],
  },
  {
    week_number: 7,
    title: 'Tuần 7: Thuật toán trên Cây (LCA, DP Cây), Segment Tree, Fenwick BIT & KMP/Z',
    goal: 'Làm chủ Binary Lifting LCA, quy hoạch động đổi gốc trên cây, cấu trúc dữ liệu Fenwick BIT / Segment Tree Lazy và xử lý xâu nâng cao.',
    theory_summary: 'Đọc Lý thuyết Chuyên đề 13, 14 và phần KMP/Z ở Chuyên đề 3.',
    topic_slugs: ['cay-lca-dp', 'segment-tree-bit', 'xu-ly-xau'],
  },
  {
    week_number: 8,
    title: 'Tuần 8: Tổng ôn thực chiến & Thi thử Cuối kỳ (HSG Tỉnh, VOI, Tin học trẻ, ICPC)',
    goal: 'Rèn kỹ năng đọc/ghi file .INP/.OUT, chiến thuật ăn điểm từng Subtask và phân bổ thời gian 180 phút trong phòng thi thật.',
    theory_summary: 'Đọc Lý thuyết Chuyên đề 16 về chiến thuật phòng thi HSG.',
    topic_slugs: ['de-thi-tong-hop', 'hinh-hoc-to-hop-xac-suat'],
  },
];

function runSeed({ forceRebuildTests = false } = {}) {
  const db = getDb();
  console.log(`[Seed] Bắt đầu khởi tạo dữ liệu kho đề (${ALL_PROBLEMS.length} bài / 16 chuyên đề / 8 tuần)...`);

  // 1. Seed 3 default student accounts for THPT Phong Điền team if no students exist yet
  const studentCount = db.prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'").get().c;
  if (studentCount === 0) {
    const defaultStudents = [
      { username: 'hs_minh', fullName: 'Nguyễn Hoàng Minh', pass: 'PhongDien1' },
      { username: 'hs_linh', fullName: 'Trần Khánh Linh', pass: 'PhongDien2' },
      { username: 'hs_nam', fullName: 'Lê Văn Nam', pass: 'PhongDien3' },
    ];
    const insUser = db.prepare(`
      INSERT INTO users (username, password_hash, full_name, role, class_id, daily_quota, current_week)
      VALUES (?, ?, ?, 'student', 1, 5, 1)
    `);
    for (const st of defaultStudents) {
      insUser.run(st.username, bcrypt.hashSync(st.pass, 10), st.fullName);
    }
    console.log('[Seed] Đã tạo sẵn 3 tài khoản học sinh đội tuyển: hs_minh, hs_linh, hs_nam.');
  }

  // 2. Upsert 16 Topics + Theory
  const upsertTopic = db.prepare(`
    INSERT INTO topics (slug, order_index, title, short_desc, theory_markdown, cpp_template, python_template, complexity_notes, common_pitfalls)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      order_index = excluded.order_index,
      title = excluded.title,
      short_desc = excluded.short_desc,
      theory_markdown = excluded.theory_markdown,
      cpp_template = excluded.cpp_template,
      python_template = excluded.python_template,
      complexity_notes = excluded.complexity_notes,
      common_pitfalls = excluded.common_pitfalls
  `);

  const topicIdBySlug = new Map();
  for (const t of topicsData) {
    upsertTopic.run(
      t.slug,
      t.order_index,
      t.title,
      t.short_desc,
      t.theory_markdown,
      t.cpp_template,
      t.python_template,
      t.complexity_notes,
      t.common_pitfalls
    );
    const row = db.prepare('SELECT id FROM topics WHERE slug = ?').get(t.slug);
    topicIdBySlug.set(t.slug, row.id);
  }

  // 3. Upsert 8 Weeks
  const upsertWeek = db.prepare(`
    INSERT INTO weeks (week_number, title, goal, theory_summary, topic_slugs, is_unlocked_default)
    VALUES (?, ?, ?, ?, ?, 1)
    ON CONFLICT(week_number) DO UPDATE SET
      title = excluded.title,
      goal = excluded.goal,
      theory_summary = excluded.theory_summary,
      topic_slugs = excluded.topic_slugs
  `);
  const weekIdByNum = new Map();
  for (const w of WEEKS_PLAN) {
    upsertWeek.run(w.week_number, w.title, w.goal, w.theory_summary, JSON.stringify(w.topic_slugs));
    const row = db.prepare('SELECT id FROM weeks WHERE week_number = ?').get(w.week_number);
    weekIdByNum.set(w.week_number, row.id);
  }

  // 4. Upsert All Problems + Generate 10-12 Hidden Tests per Problem
  const upsertProblem = db.prepare(`
    INSERT INTO problems (
      code, slug, title, topic_id, difficulty, tags, statement_md, input_format, output_format,
      constraints_text, samples_json, time_limit_ms, memory_limit_mb,
      io_mode, input_file, output_file, checker_type, scoring_mode, subtasks_json,
      source_name, source_platform, source_url, solution_cpp, solution_py, editorial_md,
      status, verified_by_judge, order_in_topic
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'published',1,?)
    ON CONFLICT(code) DO UPDATE SET
      title = excluded.title,
      topic_id = excluded.topic_id,
      difficulty = excluded.difficulty,
      tags = excluded.tags,
      statement_md = excluded.statement_md,
      input_format = excluded.input_format,
      output_format = excluded.output_format,
      constraints_text = excluded.constraints_text,
      samples_json = excluded.samples_json,
      time_limit_ms = excluded.time_limit_ms,
      memory_limit_mb = excluded.memory_limit_mb,
      io_mode = excluded.io_mode,
      input_file = excluded.input_file,
      output_file = excluded.output_file,
      checker_type = excluded.checker_type,
      scoring_mode = excluded.scoring_mode,
      subtasks_json = excluded.subtasks_json,
      source_name = excluded.source_name,
      source_platform = excluded.source_platform,
      source_url = excluded.source_url,
      solution_cpp = excluded.solution_cpp,
      solution_py = excluded.solution_py,
      editorial_md = excluded.editorial_md,
      order_in_topic = excluded.order_in_topic
  `);

  const insTc = db.prepare(`
    INSERT INTO testcases (problem_id, test_index, subtask_id, points, is_sample, input_path, output_path, input_preview, output_preview)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insWeekProb = db.prepare(`
    INSERT OR REPLACE INTO week_problems (week_id, problem_id, is_required, order_index)
    VALUES (?, ?, ?, ?)
  `);

  const problemIdByCode = new Map();
  let totalGeneratedTests = 0;

  ALL_PROBLEMS.forEach((p, idx) => {
    const slug = slugify(`${p.code}-${p.title}`);
    const topicId = topicIdBySlug.get(p.topic_slug) || null;
    const editorial =
      p.editorial_md ||
      `### Hướng dẫn giải (${p.code} – ${p.title})\n- **Chuyên đề**: ${(p.tags || []).join(', ')}\n- **Nguồn tham khảo gốc**: ${p.source_name}${p.source_url ? ` (${p.source_url})` : ''}\n- Xem chi tiết hai bản cài đặt mẫu chuẩn **C++17** và **Python 3** ở khung bên dưới.`;

    upsertProblem.run(
      p.code,
      slug,
      p.title,
      topicId,
      p.difficulty,
      JSON.stringify(p.tags || []),
      p.statement_md,
      p.input_format || '',
      p.output_format || '',
      p.constraints_text || '',
      JSON.stringify(p.samples || []),
      p.time_limit_ms || 1500,
      p.memory_limit_mb || 256,
      p.io_mode || 'stdin',
      p.input_file || '',
      p.output_file || '',
      p.checker_type || 'trim_lines',
      p.scoring_mode || 'sum',
      JSON.stringify(p.subtasks || []),
      p.source_name,
      p.source_platform || '',
      p.source_url || '',
      p.solution_cpp || '',
      p.solution_py || '',
      editorial,
      idx + 1
    );

    const probRow = db.prepare('SELECT id FROM problems WHERE code = ?').get(p.code);
    const pid = probRow.id;
    problemIdByCode.set(p.code, pid);

    const existingTc = db.prepare('SELECT input_path FROM testcases WHERE problem_id = ? ORDER BY test_index ASC LIMIT 1').get(pid);
    const missingOnDisk = !existingTc || !existingTc.input_path || !fs.existsSync(existingTc.input_path);
    if (missingOnDisk || forceRebuildTests) {
      const tcs = p.genTests();
      const probDir = path.join(config.PROBLEMS_STORAGE_DIR, String(pid));
      fs.rmSync(probDir, { recursive: true, force: true });
      fs.mkdirSync(probDir, { recursive: true });
      db.prepare('DELETE FROM testcases WHERE problem_id = ?').run(pid);

      const ptsEach = Math.round((100 / tcs.length) * 100) / 100;
      tcs.forEach((tc, tIdx) => {
        const num = tIdx + 1;
        const inPath = path.join(probDir, `${num}.in`);
        const outPath = path.join(probDir, `${num}.out`);
        fs.writeFileSync(inPath, tc.input, 'utf8');
        fs.writeFileSync(outPath, tc.output, 'utf8');
        insTc.run(
          pid,
          num,
          tc.subtask_id || 1,
          tc.points || ptsEach,
          tIdx === 0 ? 1 : 0,
          inPath,
          outPath,
          tc.input.slice(0, 250),
          tc.output.slice(0, 250)
        );
        totalGeneratedTests++;
      });
    }

    if (p.week && weekIdByNum.has(p.week)) {
      insWeekProb.run(weekIdByNum.get(p.week), pid, p.is_required !== false ? 1 : 0, idx + 1);
    }
  });

  // Top up each week so every week has ~18-22 rich problems (15 required + 4-6 advanced)
  // Week 1..8 supplementary cross-topic review links
  const extraWeekLinks = [
    { week: 1, codes: ['NT01', 'GEO01', 'BS01', 'TP01', 'PS01', 'DS01', 'GR01'], reqCount: 3 },
    { week: 2, codes: ['IO05', 'IO06', 'IO07', 'IO08', 'PS05', 'HSG01', 'HSG02'], reqCount: 5 },
    { week: 3, codes: ['ARR06', 'ARR07', 'ARR08'], reqCount: 1 },
    { week: 4, codes: ['TP05', 'TP08', 'PS08'], reqCount: 2 },
    { week: 5, codes: ['GEO07', 'HSG06', 'HSG08', 'BT04', 'ARR06', 'PS08', 'GR05', 'DS08'], reqCount: 5 },
    { week: 6, codes: ['TR01', 'TR02', 'HSG07', 'BT06', 'DS03', 'DS06', 'GR04', 'GR07', 'HSG04'], reqCount: 7 },
    { week: 7, codes: ['HSG09', 'PS02', 'PS06'], reqCount: 2 },
    { week: 8, codes: ['DP10', 'DP11', 'DP12', 'GRPH09', 'GRPH10', 'TR08', 'ST07', 'ST08', 'BT08'], reqCount: 6 },
  ];

  for (const grp of extraWeekLinks) {
    const wid = weekIdByNum.get(grp.week);
    grp.codes.forEach((code, idx) => {
      const pid = problemIdByCode.get(code);
      if (wid && pid) {
        const exists = db.prepare('SELECT id FROM week_problems WHERE week_id = ? AND problem_id = ?').get(wid, pid);
        if (!exists) {
          insWeekProb.run(wid, pid, idx < grp.reqCount ? 1 : 0, 500 + idx);
        }
      }
    });
  }

  // 5. Seed Mock Contests (Midterm Week 4, Provincial HSG OI Mock Week 8, ICPC Vietnam Mock Week 8, Weekend Tests)
  const now = Date.now();
  const startActive = new Date(now - 2 * 3600 * 1000).toISOString();
  const endLong = new Date(now + 60 * 86400 * 1000).toISOString();

  const contestsSeed = [
    {
      slug: 'kiem-tra-cuoi-tuan-1',
      title: 'Kiểm tra Chủ nhật Tuần 1 – Cơ bản, Mảng & Xâu',
      description: 'Bài kiểm tra định kỳ cuối Tuần 1 (3 bài, 90 phút, thể thức OI tính điểm từng test).',
      rule_type: 'OI',
      duration_minutes: 90,
      freeze_minutes: 15,
      week_number: 1,
      codes: ['IO04', 'STR04', 'ARR05'],
    },
    {
      slug: 'kiem-tra-cuoi-tuan-2',
      title: 'Kiểm tra Chủ nhật Tuần 2 – Số học & Tổ hợp Modulo',
      description: 'Bài kiểm tra định kỳ cuối Tuần 2 (3 bài, 120 phút, thể thức OI).',
      rule_type: 'OI',
      duration_minutes: 120,
      freeze_minutes: 30,
      week_number: 2,
      codes: ['NT05', 'NT06', 'NT07'],
    },
    {
      slug: 'kiem-tra-cuoi-tuan-3',
      title: 'Kiểm tra Chủ nhật Tuần 3 – Chặt nhị phân & Prefix Sum',
      description: 'Đề kiểm tra cuối Tuần 3 rèn kỹ năng tối ưu độ phức tạp (4 bài, 120 phút).',
      rule_type: 'ICPC',
      duration_minutes: 120,
      freeze_minutes: 30,
      week_number: 3,
      codes: ['BS05', 'BS06', 'PS04', 'PS06'],
    },
    {
      slug: 'thi-thu-giua-ky-tuan-4',
      title: 'Kỳ thi thử Giữa kỳ (Tuần 4) – Quay lui, Tham lam & STL',
      description: 'Đề thi thử Giữa kỳ lộ trình 8 tuần gồm 4 bài trong 180 phút, đóng băng bảng xếp hạng 60 phút cuối.',
      rule_type: 'OI',
      duration_minutes: 180,
      freeze_minutes: 60,
      week_number: 4,
      codes: ['BT06', 'GR04', 'DS05', 'TP05'],
    },
    {
      slug: 'kiem-tra-cuoi-tuan-5-dp',
      title: 'Kiểm tra Chủ nhật Tuần 5 – Quy hoạch động trọng tâm',
      description: 'Kiểm tra tổng hợp Quy hoạch động Cái túi, LIS, Đoạn & Bitmask (4 bài, 150 phút).',
      rule_type: 'OI',
      duration_minutes: 150,
      freeze_minutes: 30,
      week_number: 5,
      codes: ['DP06', 'DP08', 'DP09', 'DP11'],
    },
    {
      slug: 'kiem-tra-cuoi-tuan-6-graph',
      title: 'Kiểm tra Chủ nhật Tuần 6 – Đồ thị & Đường đi ngắn nhất',
      description: 'Kiểm tra BFS, Topo, Dijkstra & Cây khung nhỏ nhất (4 bài, 150 phút).',
      rule_type: 'ICPC',
      duration_minutes: 150,
      freeze_minutes: 30,
      week_number: 6,
      codes: ['GRPH04', 'GRPH06', 'GRPH07', 'GRPH09'],
    },
    {
      slug: 'kiem-tra-cuoi-tuan-7-tree-seg',
      title: 'Kiểm tra Chủ nhật Tuần 7 – Cây LCA, Segment Tree & Xâu KMP',
      description: 'Kiểm tra chuyên đề nâng cao Tuần 7 (4 bài, 150 phút).',
      rule_type: 'OI',
      duration_minutes: 150,
      freeze_minutes: 30,
      week_number: 7,
      codes: ['TR06', 'ST03', 'ST06', 'STR05'],
    },
    {
      slug: 'thi-thu-hsg-tinh-voi-de-1',
      title: 'Thi thử Cuối kỳ Đề 1 – Mô phỏng HSG Cấp Tỉnh & VOI (5 bài, 180 phút, OI)',
      description: 'Đề thi tổng hợp mô phỏng kỳ thi chọn HSG Tỉnh / Quốc gia (hỗ trợ đọc/ghi file .INP/.OUT và chấm điểm từng phần theo Subtask).',
      rule_type: 'OI',
      duration_minutes: 180,
      freeze_minutes: 60,
      week_number: 8,
      codes: ['HSG01', 'HSG03', 'HSG05', 'HSG06', 'HSG10'],
    },
    {
      slug: 'thi-thu-icpc-tin-hoc-tre-de-2',
      title: 'Thi thử Cuối kỳ Đề 2 – Mô phỏng Tin Học Trẻ & ICPC Vietnam (5 bài, 180 phút, ICPC)',
      description: 'Đề thi thử chuẩn luật ICPC (tính số bài AC + thời gian + phạt 20 phút/lần nộp sai, đóng băng 1 giờ cuối).',
      rule_type: 'ICPC',
      duration_minutes: 180,
      freeze_minutes: 60,
      week_number: 8,
      codes: ['HSG02', 'HSG04', 'HSG07', 'HSG08', 'HSG09'],
    },
  ];

  const upsertContest = db.prepare(`
    INSERT INTO contests (slug, title, description, rule_type, start_time, end_time, duration_minutes, freeze_minutes_before_end, is_published, week_number)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title,
      description = excluded.description,
      rule_type = excluded.rule_type,
      duration_minutes = excluded.duration_minutes,
      freeze_minutes_before_end = excluded.freeze_minutes_before_end,
      week_number = excluded.week_number
  `);

  const insCp = db.prepare(`
    INSERT OR REPLACE INTO contest_problems (contest_id, problem_id, label, max_points, order_index)
    VALUES (?, ?, ?, 100, ?)
  `);

  for (const c of contestsSeed) {
    upsertContest.run(
      c.slug,
      c.title,
      c.description,
      c.rule_type,
      startActive,
      endLong,
      c.duration_minutes,
      c.freeze_minutes,
      c.week_number
    );
    const cRow = db.prepare('SELECT id FROM contests WHERE slug = ?').get(c.slug);
    c.codes.forEach((code, idx) => {
      const pid = problemIdByCode.get(code);
      if (pid) insCp.run(cRow.id, pid, String.fromCharCode(65 + idx), idx + 1);
    });
    if (c.week_number && weekIdByNum.has(c.week_number)) {
      db.prepare('UPDATE weeks SET weekend_contest_id = ? WHERE id = ?').run(cRow.id, weekIdByNum.get(c.week_number));
    }
  }

  // 6. Seed default Vietnamese public holidays
  const defaultHolidays = [
    ['2026-01-01', 'Tết Dương lịch'],
    ['2026-04-30', 'Ngày Giải phóng miền Nam 30/4'],
    ['2026-05-01', 'Ngày Quốc tế Lao động 1/5'],
    ['2026-09-02', 'Quốc khánh 2/9'],
  ];
  for (const [d, title] of defaultHolidays) {
    db.prepare('INSERT OR IGNORE INTO holidays (date_vn, title) VALUES (?, ?)').run(d, title);
  }

  const finalProbCount = db.prepare('SELECT COUNT(*) AS c FROM problems').get().c;
  const finalTcCount = db.prepare('SELECT COUNT(*) AS c FROM testcases').get().c;
  console.log(`[Seed] Hoàn tất! Đã nạp ${finalProbCount} bài tập, ${finalTcCount} test ẩn (mới sinh ${totalGeneratedTests}), 16 trang lý thuyết, 8 tuần & ${contestsSeed.length} kỳ thi.`);
  return { problems: finalProbCount, testcases: finalTcCount };
}

if (require.main === module) {
  runSeed({ forceRebuildTests: process.argv.includes('--rebuild') });
}

module.exports = { runSeed, ALL_PROBLEMS };
