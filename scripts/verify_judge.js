const path = require('path');
const fs = require('fs');
const assert = require('assert');

// Allow injecting portable w64devkit g++ if present in scratch/tools
const portableGpp = 'C:\\Users\\Windows\\.gemini\\antigravity\\brain\\11e48b0d-0f4d-4c4c-919e-bc4c6a930e2f\\scratch\\tools\\w64devkit\\bin\\g++.exe';
if (!process.env.CPP_COMPILER && fs.existsSync(portableGpp)) {
  process.env.CPP_COMPILER = portableGpp;
}

const judge = require('../backend/judge/engine');

async function main() {
  judge.resetCapabilitiesCache();
  const caps = judge.getCapabilities();
  console.log('=== JUDGE CAPABILITIES ===', caps);

  const sampleProblem = {
    id: 999,
    time_limit_ms: 800,
    memory_limit_mb: 128,
    io_mode: 'stdin',
    checker_type: 'trim_lines',
    scoring_mode: 'subtask',
    subtasks_json: JSON.stringify([
      { id: 1, points: 40, description: 'N <= 1000' },
      { id: 2, points: 60, description: 'N <= 200000' },
    ]),
  };

  const testcases = [
    { test_index: 1, subtask_id: 1, points: 20, inputContent: '3 5\n', outputContent: '8\n' },
    { test_index: 2, subtask_id: 1, points: 20, inputContent: '100 250\n', outputContent: '350   \n\n' },
    { test_index: 3, subtask_id: 2, points: 60, inputContent: '1000000000 2000000000\n', outputContent: '3000000000\n' },
  ];

  // 1. C++17 AC
  const cppAC = await judge.evaluateAgainstProblem({
    problem: sampleProblem,
    testcases,
    language: 'cpp17',
    sourceCode: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){ long long a,b; if(cin>>a>>b) cout<<a+b<<"\\n"; return 0; }`,
  });
  console.log('1. C++17 AC ->', cppAC.verdict, `${cppAC.score}/${cppAC.maxScore}`, `${cppAC.execTimeMs}ms`);
  assert.strictEqual(cppAC.verdict, 'AC');
  assert.strictEqual(cppAC.score, 100);

  // 2. C++17 Subtask partial (32-bit int overflow on test 3 -> WA on subtask 2, AC on subtask 1 = 40 pts)
  const cppPartial = await judge.evaluateAgainstProblem({
    problem: sampleProblem,
    testcases,
    language: 'cpp17',
    sourceCode: `#include <iostream>\nusing namespace std;\nint main(){ int a,b; cin>>a>>b; cout<<(int)(a+b)<<"\\n"; return 0; }`,
  });
  console.log('2. C++17 Subtask WA ->', cppPartial.verdict, `${cppPartial.score}/${cppPartial.maxScore}`);
  assert.strictEqual(cppPartial.verdict, 'WA');
  assert.strictEqual(cppPartial.score, 40);

  // 3. C++17 TLE
  const cppTLE = await judge.evaluateAgainstProblem({
    problem: sampleProblem,
    testcases: [testcases[0]],
    language: 'cpp17',
    sourceCode: `#include <iostream>\nint main(){ volatile long long x=0; while(true){ x++; } return 0; }`,
  });
  console.log('3. C++17 TLE ->', cppTLE.verdict, `${cppTLE.execTimeMs}ms`);
  assert.strictEqual(cppTLE.verdict, 'TLE');

  // 4. C++17 CE
  const cppCE = await judge.evaluateAgainstProblem({
    problem: sampleProblem,
    testcases: [testcases[0]],
    language: 'cpp17',
    sourceCode: `#include <iostream>\nint main(){ syntax_error_here }`,
  });
  console.log('4. C++17 CE ->', cppCE.verdict, cppCE.compileOutput.slice(0, 80).replace(/\n/g, ' '));
  assert.strictEqual(cppCE.verdict, 'CE');

  // 5. Python 3 AC & RE
  const pyAC = await judge.evaluateAgainstProblem({
    problem: sampleProblem,
    testcases,
    language: 'python3',
    sourceCode: `import sys\na, b = map(int, sys.stdin.read().split())\nprint(a + b)\n`,
  });
  console.log('5. Python3 AC ->', pyAC.verdict, `${pyAC.score}/${pyAC.maxScore}`, `${pyAC.execTimeMs}ms`);
  assert.strictEqual(pyAC.verdict, 'AC');

  const pyRE = await judge.evaluateAgainstProblem({
    problem: sampleProblem,
    testcases: [testcases[0]],
    language: 'python3',
    sourceCode: `print(1 / 0)\n`,
  });
  console.log('6. Python3 RE ->', pyRE.verdict);
  assert.strictEqual(pyRE.verdict, 'RE');

  // 6. File I/O (BAI.INP / BAI.OUT) like HSG Vietnam
  const fileProblem = {
    ...sampleProblem,
    io_mode: 'file',
    input_file: 'TONG.INP',
    output_file: 'TONG.OUT',
    scoring_mode: 'sum',
  };
  const cppFileAC = await judge.evaluateAgainstProblem({
    problem: fileProblem,
    testcases: [testcases[0], testcases[2]],
    language: 'cpp17',
    sourceCode: `#include <bits/stdc++.h>\nusing namespace std;\nint main(){\n  freopen("TONG.INP","r",stdin);\n  freopen("TONG.OUT","w",stdout);\n  long long a,b; cin>>a>>b; cout<<a+b;\n  return 0;\n}`,
  });
  console.log('7. HSG File I/O (TONG.INP/TONG.OUT) ->', cppFileAC.verdict, `${cppFileAC.score}/${cppFileAC.maxScore}`);
  assert.strictEqual(cppFileAC.verdict, 'AC');

  console.log('ALL JUDGE SELF-TESTS PASSED 100%!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
