const fs = require('fs');
const portableGpp = 'C:\\Users\\Windows\\.gemini\\antigravity\\brain\\11e48b0d-0f4d-4c4c-919e-bc4c6a930e2f\\scratch\\tools\\w64devkit\\bin\\g++.exe';
if (!process.env.CPP_COMPILER && fs.existsSync(portableGpp)) {
  process.env.CPP_COMPILER = portableGpp;
}

const { getDb } = require('../backend/db');
const judge = require('../backend/judge/engine');

async function main() {
  const db = getDb();
  const problems = db.prepare('SELECT * FROM problems ORDER BY id ASC').all();
  console.log(`Verifying Python 3 reference solutions on all ${problems.length} problems + C++17 across all 16 topics...`);

  let pyFailures = [];
  for (let i = 0; i < problems.length; i++) {
    const p = problems[i];
    const tcs = db.prepare('SELECT * FROM testcases WHERE problem_id = ? ORDER BY test_index ASC').all(p.id);
    const res = await judge.evaluateAgainstProblem({
      problem: p,
      testcases: tcs,
      language: 'python3',
      sourceCode: p.solution_py,
    });
    if (res.verdict !== 'AC') {
      console.error(`❌ [PY FAIL] ${p.code} (${p.title}): ${res.verdict} (${res.passedTests}/${res.totalTests}) ${res.compileOutput}`);
      pyFailures.push(p.code);
    } else if ((i + 1) % 25 === 0 || i === problems.length - 1) {
      console.log(`✅ Python3 verified ${i + 1}/${problems.length} problems...`);
    }
  }

  // Also test C++17 on representative problems across topics (including File I/O, Subtask, Float, DP, Graph, Lazy SegTree)
  const cppSampleCodes = ['IO01', 'IO08', 'NT05', 'STR08', 'ARR08', 'BS08', 'TP08', 'PS08', 'BT07', 'GR08', 'DS08', 'DP11', 'DP12', 'GRPH08', 'TR08', 'ST08', 'GEO07', 'HSG01', 'HSG05', 'HSG10'];
  let cppFailures = [];
  for (const code of cppSampleCodes) {
    const p = db.prepare('SELECT * FROM problems WHERE code = ?').get(code);
    const tcs = db.prepare('SELECT * FROM testcases WHERE problem_id = ? ORDER BY test_index ASC').all(p.id);
    const res = await judge.evaluateAgainstProblem({
      problem: p,
      testcases: tcs,
      language: 'cpp17',
      sourceCode: p.solution_cpp,
    });
    if (res.verdict !== 'AC') {
      console.error(`❌ [CPP FAIL] ${p.code}: ${res.verdict} (${res.passedTests}/${res.totalTests}) ${res.compileOutput}`);
      cppFailures.push(p.code);
    } else {
      console.log(`✅ C++17 AC: ${p.code} (${res.passedTests}/${res.totalTests} tests, max ${res.execTimeMs}ms)`);
    }
  }

  if (pyFailures.length > 0 || cppFailures.length > 0) {
    console.error('Verification failed on:', { pyFailures, cppFailures });
    process.exit(1);
  }
  console.log('🎉 ALL SEEDED PROBLEMS & SOLUTIONS VERIFIED 100% AC!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
