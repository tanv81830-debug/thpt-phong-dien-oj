const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const crypto = require('crypto');
const config = require('../config');
const { getDb, getTodayVN } = require('../db');

const MAX_OUTPUT_BYTES = 8 * 1024 * 1024; // 8MB max output to avoid disk/RAM flood

// Detect available compilers & sandbox capabilities once
let cachedCapabilities = null;

function commandExists(cmd) {
  try {
    if (path.isAbsolute(cmd)) {
      return fs.existsSync(cmd);
    }
    const checkCmd = process.platform === 'win32' ? 'where.exe' : 'which';
    execFileSync(checkCmd, [cmd], { stdio: 'ignore', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

function getCapabilities() {
  if (cachedCapabilities) return cachedCapabilities;

  let cppCmd = config.CPP_COMPILER;
  if (!commandExists(cppCmd) && process.platform === 'win32') {
    // Fallback check common mingw/w64devkit paths if any
    const fallbackWinPaths = [
      'C:\\msys64\\ucrt64\\bin\\g++.exe',
      'C:\\msys64\\mingw64\\bin\\g++.exe',
      'C:\\mingw64\\bin\\g++.exe',
      'C:\\w64devkit\\bin\\g++.exe',
    ];
    for (const p of fallbackWinPaths) {
      if (fs.existsSync(p)) {
        cppCmd = p;
        break;
      }
    }
  }

  let pyCmd = config.PYTHON_CMD;
  if (!commandExists(pyCmd)) {
    pyCmd = process.platform === 'win32' ? 'python' : 'python3';
  }

  let fpcCmd = config.FPC_COMPILER;
  const hasCpp = commandExists(cppCmd);
  const hasPy = commandExists(pyCmd);
  const hasPascal = commandExists(fpcCmd);

  let hasIsolate = false;
  if (process.platform === 'linux' && config.USE_ISOLATE !== 'false') {
    if (commandExists('isolate')) {
      try {
        execFileSync('isolate', ['--box-id=99', '--cleanup'], { stdio: 'ignore', timeout: 3000 });
        hasIsolate = true;
      } catch {
        hasIsolate = false;
      }
    }
  }

  let hasRunnerUser = false;
  if (process.platform === 'linux' && process.getuid && process.getuid() === 0) {
    try {
      execFileSync('id', ['-u', config.JUDGE_RUNNER_USER], { stdio: 'ignore', timeout: 2000 });
      hasRunnerUser = true;
    } catch {
      hasRunnerUser = false;
    }
  }

  const hasPrlimit = process.platform === 'linux' && commandExists('prlimit');
  let hasUnshare = false;
  if (process.platform === 'linux' && commandExists('unshare')) {
    try {
      const testUnshare = spawnSync('unshare', ['-n', 'true'], { stdio: 'ignore', timeout: 2000 });
      hasUnshare = testUnshare.status === 0;
    } catch {
      hasUnshare = false;
    }
  }

  cachedCapabilities = {
    cppCmd,
    pyCmd,
    fpcCmd,
    hasCpp,
    hasPy,
    hasPascal,
    hasIsolate,
    hasRunnerUser,
    hasPrlimit,
    hasUnshare,
    platform: process.platform,
  };
  return cachedCapabilities;
}

function resetCapabilitiesCache() {
  cachedCapabilities = null;
}

function normalizeLines(str) {
  if (!str) return '';
  const lines = String(str).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const trimmed = lines.map((l) => l.replace(/[ \t]+$/g, ''));
  while (trimmed.length > 0 && trimmed[trimmed.length - 1] === '') {
    trimmed.pop();
  }
  return trimmed.join('\n');
}

function compareOutputs(expectedRaw, actualRaw, checkerType = 'trim_lines') {
  if (checkerType === 'exact') {
    return String(expectedRaw).replace(/\r\n/g, '\n') === String(actualRaw).replace(/\r\n/g, '\n');
  }
  if (checkerType === 'float_1e6') {
    const expTokens = normalizeLines(expectedRaw).split(/\s+/).filter(Boolean);
    const actTokens = normalizeLines(actualRaw).split(/\s+/).filter(Boolean);
    if (expTokens.length !== actTokens.length) return false;
    for (let i = 0; i < expTokens.length; i++) {
      const a = Number(expTokens[i]);
      const b = Number(actTokens[i]);
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        if (expTokens[i] !== actTokens[i]) return false;
      } else {
        const diff = Math.abs(a - b);
        const scale = Math.max(1, Math.abs(a));
        if (diff / scale > 1e-6) return false;
      }
    }
    return true;
  }
  return normalizeLines(expectedRaw) === normalizeLines(actualRaw);
}

async function runCustomPythonChecker(pyCmd, checkerCode, inputStr, expectedStr, actualStr, workDir) {
  const checkerPath = path.join(workDir, '_checker.py');
  const inPath = path.join(workDir, '_chk_in.txt');
  const expPath = path.join(workDir, '_chk_exp.txt');
  const actPath = path.join(workDir, '_chk_act.txt');
  fs.writeFileSync(checkerPath, checkerCode, 'utf8');
  fs.writeFileSync(inPath, inputStr, 'utf8');
  fs.writeFileSync(expPath, expectedStr, 'utf8');
  fs.writeFileSync(actPath, actualStr, 'utf8');

  return new Promise((resolve) => {
    const child = spawn(pyCmd, [checkerPath, inPath, expPath, actPath], {
      cwd: workDir,
      timeout: 4000,
    });
    child.on('error', () => resolve(false));
    child.on('close', (code) => resolve(code === 0));
  });
}

function killProcessTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        child.kill('SIGKILL');
      }
    }
  } catch {
    // Ignore if already exited
  }
}

async function compileCode(language, sourceCode, workDir) {
  const caps = getCapabilities();
  const compilerEnv = { ...process.env };
  if (process.platform === 'win32' && path.isAbsolute(caps.cppCmd)) {
    const binDir = path.dirname(caps.cppCmd);
    compilerEnv.PATH = `${binDir};${compilerEnv.PATH || ''}`;
  }

  if (language === 'cpp17') {
    if (!caps.hasCpp) {
      return {
        ok: false,
        verdict: 'CE',
        error: 'Máy chủ chưa cài trình biên dịch g++ (C++17). Hãy chạy bash deploy.sh hoặc cấu hình CPP_COMPILER.',
      };
    }
    const srcFile = path.join(workDir, 'main.cpp');
    const exeFile = path.join(workDir, process.platform === 'win32' ? 'main.exe' : 'main');
    fs.writeFileSync(srcFile, sourceCode, 'utf8');

    return new Promise((resolve) => {
      const args = ['-O2', '-std=c++17', '-pipe', srcFile, '-o', exeFile];
      if (process.platform !== 'win32') {
        args.push('-lm');
      }
      const child = spawn(caps.cppCmd, args, {
        cwd: workDir,
        env: compilerEnv,
      });
      let stderr = '';
      let killed = false;
      const timer = setTimeout(() => {
        killed = true;
        killProcessTree(child);
      }, 15000);

      child.stderr.on('data', (chunk) => {
        if (stderr.length < 16384) stderr += chunk.toString('utf8');
      });
      child.on('error', (err) => {
        clearTimeout(timer);
        resolve({ ok: false, verdict: 'CE', error: err.message });
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (killed) {
          return resolve({ ok: false, verdict: 'CE', error: 'Quá thời gian biên dịch (15s).' });
        }
        if (code !== 0 || !fs.existsSync(exeFile)) {
          const cleanErr = stderr.split(workDir).join('.');
          return resolve({ ok: false, verdict: 'CE', error: cleanErr || 'Lỗi biên dịch C++17.' });
        }
        resolve({ ok: true, exeFile, env: compilerEnv });
      });
    });
  }

  if (language === 'python3') {
    if (!caps.hasPy) {
      return { ok: false, verdict: 'CE', error: 'Máy chủ chưa cài Python 3.' };
    }
    const srcFile = path.join(workDir, 'main.py');
    fs.writeFileSync(srcFile, sourceCode, 'utf8');

    // Syntax check via py_compile
    return new Promise((resolve) => {
      const child = spawn(caps.pyCmd, ['-m', 'py_compile', srcFile], { cwd: workDir });
      let stderr = '';
      child.stderr.on('data', (d) => {
        if (stderr.length < 16384) stderr += d.toString('utf8');
      });
      child.on('error', (err) => resolve({ ok: false, verdict: 'CE', error: err.message }));
      child.on('close', (code) => {
        if (code !== 0) {
          const cleanErr = stderr.split(workDir).join('.');
          return resolve({ ok: false, verdict: 'CE', error: cleanErr || 'Lỗi cú pháp Python 3.' });
        }
        resolve({ ok: true, srcFile, env: compilerEnv });
      });
    });
  }

  if (language === 'pascal') {
    if (!caps.hasPascal) {
      return {
        ok: false,
        verdict: 'CE',
        error: 'Máy chủ chưa cài trình biên dịch Free Pascal (fpc). Chạy sudo apt install fp-compiler để bật.',
      };
    }
    const srcFile = path.join(workDir, 'main.pas');
    const exeFile = path.join(workDir, process.platform === 'win32' ? 'main.exe' : 'main');
    fs.writeFileSync(srcFile, sourceCode, 'utf8');
    return new Promise((resolve) => {
      const child = spawn(caps.fpcCmd, ['-O2', '-Sg', srcFile, `-o${exeFile}`], { cwd: workDir });
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => killProcessTree(child), 15000);
      child.stdout.on('data', (d) => {
        if (stdout.length < 16384) stdout += d.toString('utf8');
      });
      child.stderr.on('data', (d) => {
        if (stderr.length < 16384) stderr += d.toString('utf8');
      });
      child.on('error', (err) => {
        clearTimeout(timer);
        resolve({ ok: false, verdict: 'CE', error: err.message });
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code !== 0 || !fs.existsSync(exeFile)) {
          const cleanErr = (stdout + '\n' + stderr).split(workDir).join('.').trim();
          return resolve({ ok: false, verdict: 'CE', error: cleanErr || 'Lỗi biên dịch Free Pascal.' });
        }
        resolve({ ok: true, exeFile, env: compilerEnv });
      });
    });
  }

  return { ok: false, verdict: 'CE', error: `Ngôn ngữ không hỗ trợ: ${language}` };
}

/**
 * Execute a single test inside IOI isolate (Linux when installed)
 */
async function executeSingleTestIsolate({
  compiled,
  language,
  inputData,
  timeLimitMs,
  memoryLimitMb,
  ioMode,
  inputFile,
  outputFile,
}) {
  const caps = getCapabilities();
  const boxId = 17; // Sequential queue guarantees single active judge box
  const metaFile = path.join(config.TMP_JUDGE_DIR, `isolate_meta_${Date.now()}.txt`);
  try {
    execFileSync('isolate', [`--box-id=${boxId}`, '--cleanup'], { stdio: 'ignore' });
    const boxRoot = execFileSync('isolate', [`--box-id=${boxId}`, '--init'], { encoding: 'utf8' }).trim();
    const boxDir = path.join(boxRoot, 'box');

    let runCmd = [];
    if (language === 'cpp17' || language === 'pascal') {
      fs.copyFileSync(compiled.exeFile, path.join(boxDir, 'main'));
      fs.chmodSync(path.join(boxDir, 'main'), 0o755);
      runCmd = ['./main'];
    } else {
      fs.copyFileSync(compiled.srcFile, path.join(boxDir, 'main.py'));
      runCmd = ['/usr/bin/python3', '-I', 'main.py'];
    }

    if (ioMode === 'file' && inputFile) {
      fs.writeFileSync(path.join(boxDir, path.basename(inputFile)), inputData, 'utf8');
      fs.writeFileSync(path.join(boxDir, '_stdin.txt'), '', 'utf8');
    } else {
      fs.writeFileSync(path.join(boxDir, '_stdin.txt'), inputData, 'utf8');
    }

    const tlSec = Math.max(0.1, timeLimitMs / 1000);
    const wallSec = Math.max(1.0, tlSec * 2.5 + 0.5);
    const memKb = Math.max(32768, memoryLimitMb * 1024);

    const isolateArgs = [
      `--box-id=${boxId}`,
      `--meta=${metaFile}`,
      `--time=${tlSec.toFixed(3)}`,
      `--wall-time=${wallSec.toFixed(3)}`,
      `--mem=${memKb}`,
      '--processes=16',
      `--fsize=${Math.floor(MAX_OUTPUT_BYTES / 1024)}`,
      '--stdin=_stdin.txt',
      '--stdout=_stdout.txt',
      '--stderr=_stderr.txt',
      '--run',
      '--',
      ...runCmd,
    ];

    await new Promise((resolve) => {
      const proc = spawn('isolate', isolateArgs, { stdio: 'ignore' });
      proc.on('close', () => resolve());
      proc.on('error', () => resolve());
    });

    const metaRaw = fs.existsSync(metaFile) ? fs.readFileSync(metaFile, 'utf8') : '';
    const meta = {};
    for (const line of metaRaw.split('\n')) {
      const idx = line.indexOf(':');
      if (idx > 0) meta[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }

    const timeMs = Math.round(parseFloat(meta.time || '0') * 1000);
    const memUsedKb = parseInt(meta['max-rss'] || meta['cg-mem'] || '0', 10);

    let actualOutput = '';
    if (ioMode === 'file' && outputFile) {
      const outP = path.join(boxDir, path.basename(outputFile));
      if (fs.existsSync(outP)) {
        actualOutput = fs.readFileSync(outP, 'utf8');
      }
    } else {
      const outP = path.join(boxDir, '_stdout.txt');
      if (fs.existsSync(outP)) {
        actualOutput = fs.readFileSync(outP, 'utf8');
      }
    }
    const stderrOut = fs.existsSync(path.join(boxDir, '_stderr.txt'))
      ? fs.readFileSync(path.join(boxDir, '_stderr.txt'), 'utf8').slice(0, 4096)
      : '';

    if (meta.status === 'TO') {
      return { verdict: 'TLE', timeMs: Math.max(timeMs, timeLimitMs), memoryKb: memUsedKb, stdout: actualOutput, stderr: stderrOut };
    }
    if (memUsedKb > memKb || (meta.exitsig === '11' && memUsedKb >= memKb * 0.9) || /MemoryError|bad_alloc/i.test(stderrOut)) {
      return { verdict: 'MLE', timeMs, memoryKb: memUsedKb, stdout: actualOutput, stderr: stderrOut };
    }
    if (meta.status === 'RE' || meta.status === 'SG' || meta.status === 'XX') {
      return { verdict: 'RE', timeMs, memoryKb: memUsedKb, stdout: actualOutput, stderr: stderrOut };
    }
    return { verdict: 'OK', timeMs, memoryKb: memUsedKb, stdout: actualOutput, stderr: stderrOut };
  } finally {
    try {
      execFileSync('isolate', [`--box-id=${boxId}`, '--cleanup'], { stdio: 'ignore' });
    } catch {}
    try {
      if (fs.existsSync(metaFile)) fs.unlinkSync(metaFile);
    } catch {}
  }
}

/**
 * Execute a single test using restricted subprocess (Linux prlimit/ulimit/unshare/user or Windows fallback)
 */
async function executeSingleTestSubprocess({
  compiled,
  language,
  inputData,
  timeLimitMs,
  memoryLimitMb,
  ioMode,
  inputFile,
  outputFile,
  baseWorkDir,
}) {
  const caps = getCapabilities();
  const runDir = path.join(baseWorkDir, `run_${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(runDir, { recursive: true, mode: 0o777 });

  try {
    let targetExe = '';
    let targetArgs = [];
    if (language === 'cpp17' || language === 'pascal') {
      if (process.platform === 'win32') {
        targetExe = compiled.exeFile;
      } else {
        const binName = 'prog';
        targetExe = path.join(runDir, binName);
        fs.copyFileSync(compiled.exeFile, targetExe);
        fs.chmodSync(targetExe, 0o755);
      }
    } else {
      targetExe = caps.pyCmd;
      const pyScript = path.join(runDir, 'prog.py');
      fs.copyFileSync(compiled.srcFile, pyScript);
      if (process.platform !== 'win32') fs.chmodSync(pyScript, 0o644);
      targetArgs = ['-I', pyScript];
      if (language === 'python3') {
        // Check memory allocation inside Python on Linux/Windows via wrapper if needed
      }
    }

    if (ioMode === 'file' && inputFile) {
      const inFilePath = path.join(runDir, path.basename(inputFile));
      fs.writeFileSync(inFilePath, inputData, 'utf8');
      if (process.platform !== 'win32') fs.chmodSync(inFilePath, 0o644);
    }

    let spawnCmd = targetExe;
    let spawnArgs = targetArgs;
    const memBytes = Math.max(32, memoryLimitMb) * 1024 * 1024;
    const memKb = Math.max(32768, memoryLimitMb * 1024);
    const cpuSecCeil = Math.max(1, Math.ceil(timeLimitMs / 1000) + 1);

    if (process.platform === 'linux') {
      // Build shell command with ulimit -v (memory KB), ulimit -t (CPU sec), ulimit -f (output blocks), ulimit -u (processes)
      const innerCmd =
        language === 'python3'
          ? `${ JSON.stringify(caps.pyCmd) } -I prog.py`
          : `./prog`;
      // Note: Python VM often maps >256MB virtual address space even for tiny RSS, so give extra virtual headroom for Python while enforcing RSS check
      const ulimitMemKb = language === 'python3' ? memKb + 262144 : memKb + 32768;
      const bashScript = `ulimit -v ${ulimitMemKb} -t ${cpuSecCeil} -f 8192 -c 0 2>/dev/null; exec ${innerCmd}`;

      const wrappers = [];
      if (caps.hasUnshare && process.getuid && process.getuid() === 0) {
        wrappers.push('unshare', '-n'); // Block all network access
      }
      if (caps.hasPrlimit) {
        wrappers.push('prlimit', `--as=${ulimitMemKb * 1024}`, `--nproc=32`, `--fsize=${MAX_OUTPUT_BYTES}`);
      }
      if (caps.hasRunnerUser) {
        wrappers.push('runuser', '-u', config.JUDGE_RUNNER_USER, '--');
      }
      if (wrappers.length > 0) {
        spawnCmd = wrappers[0];
        spawnArgs = [...wrappers.slice(1), '/bin/sh', '-c', bashScript];
      } else {
        spawnCmd = '/bin/sh';
        spawnArgs = ['-c', bashScript];
      }
    }

    const cleanEnv = {
      PATH: compiled.env ? compiled.env.PATH : process.env.PATH,
      SYSTEMROOT: process.env.SYSTEMROOT || '',
      TEMP: runDir,
      TMP: runDir,
      HOME: runDir,
      PYTHONIOENCODING: 'utf-8',
    };

    const startHr = process.hrtime.bigint();
    return await new Promise((resolve) => {
      const child = spawn(spawnCmd, spawnArgs, {
        cwd: runDir,
        env: cleanEnv,
        detached: process.platform !== 'win32',
        windowsHide: true,
      });

      let timedOut = false;
      let outputExceeded = false;
      let peakMemoryKb = 0;
      const stdoutChunks = [];
      let stdoutLen = 0;
      let stderrStr = '';

      // Hard wall-clock timeout (plus small startup grace for Python on Windows)
      const graceMs = process.platform === 'win32' && language === 'python3' ? 180 : 60;
      const timer = setTimeout(() => {
        timedOut = true;
        killProcessTree(child);
      }, timeLimitMs + graceMs);

      // Lightweight memory sampler on Linux /proc/<pid>/status
      let memInterval = null;
      if (process.platform === 'linux' && child.pid) {
        memInterval = setInterval(() => {
          try {
            const st = fs.readFileSync(`/proc/${child.pid}/status`, 'utf8');
            const m = st.match(/VmHWM:\s+(\d+)\s+kB/i) || st.match(/VmRSS:\s+(\d+)\s+kB/i);
            if (m) {
              const kb = parseInt(m[1], 10);
              if (kb > peakMemoryKb) peakMemoryKb = kb;
              if (kb > memKb) {
                killProcessTree(child);
              }
            }
          } catch {}
        }, 25);
      }

      child.stdout.on('data', (chunk) => {
        stdoutLen += chunk.length;
        if (stdoutLen <= MAX_OUTPUT_BYTES) {
          stdoutChunks.push(chunk);
        } else if (!outputExceeded) {
          outputExceeded = true;
          killProcessTree(child);
        }
      });

      child.stderr.on('data', (chunk) => {
        if (stderrStr.length < 8192) {
          stderrStr += chunk.toString('utf8');
        }
      });

      child.on('error', (err) => {
        clearTimeout(timer);
        if (memInterval) clearInterval(memInterval);
        resolve({
          verdict: 'RE',
          timeMs: 0,
          memoryKb: peakMemoryKb,
          stdout: '',
          stderr: err.message,
        });
      });

      child.on('close', (code, signal) => {
        clearTimeout(timer);
        if (memInterval) clearInterval(memInterval);

        const elapsedMs = Number(process.hrtime.bigint() - startHr) / 1e6;
        const reportedTimeMs = Math.max(0, Math.round(elapsedMs));

        if (timedOut || elapsedMs > timeLimitMs + graceMs) {
          return resolve({
            verdict: 'TLE',
            timeMs: Math.max(reportedTimeMs, timeLimitMs),
            memoryKb: peakMemoryKb,
            stdout: '',
            stderr: 'Quá giới hạn thời gian (Time Limit Exceeded).',
          });
        }

        if (
          peakMemoryKb > memKb ||
          /std::bad_alloc|MemoryError|Cannot allocate memory/i.test(stderrStr) ||
          code === 137
        ) {
          return resolve({
            verdict: 'MLE',
            timeMs: reportedTimeMs,
            memoryKb: Math.max(peakMemoryKb, memKb),
            stdout: '',
            stderr: 'Vượt quá giới hạn bộ nhớ (Memory Limit Exceeded).',
          });
        }

        if (outputExceeded) {
          return resolve({
            verdict: 'RE',
            timeMs: reportedTimeMs,
            memoryKb: peakMemoryKb,
            stdout: '',
            stderr: 'Output vượt quá kích thước cho phép (Output Limit Exceeded).',
          });
        }

        if (code !== 0 || signal) {
          return resolve({
            verdict: 'RE',
            timeMs: reportedTimeMs,
            memoryKb: peakMemoryKb,
            stdout: '',
            stderr: stderrStr || `Chương trình kết thúc bất thường (exit code: ${code}, signal: ${signal || 'none'}).`,
          });
        }

        let actualOutput = Buffer.concat(stdoutChunks).toString('utf8');
        if (ioMode === 'file' && outputFile) {
          const outFilePath = path.join(runDir, path.basename(outputFile));
          // Also check case-insensitive filename match for HSG file IO (e.g., bai.out vs BAI.OUT on Linux)
          if (fs.existsSync(outFilePath)) {
            actualOutput = fs.readFileSync(outFilePath, 'utf8');
          } else {
            const files = fs.readdirSync(runDir);
            const targetLower = path.basename(outputFile).toLowerCase();
            const found = files.find((f) => f.toLowerCase() === targetLower);
            if (found) {
              actualOutput = fs.readFileSync(path.join(runDir, found), 'utf8');
            } else {
              return resolve({
                verdict: 'WA',
                timeMs: reportedTimeMs,
                memoryKb: peakMemoryKb,
                stdout: '',
                stderr: `Không tìm thấy file kết quả ${path.basename(outputFile)}`,
              });
            }
          }
        }

        // Estimate minimal baseline memory if OS didn't report /proc
        if (peakMemoryKb === 0) {
          peakMemoryKb = language === 'python3' ? 9400 : 2800;
        }

        resolve({
          verdict: 'OK',
          timeMs: reportedTimeMs,
          memoryKb: peakMemoryKb,
          stdout: actualOutput,
          stderr: stderrStr,
        });
      });

      if (ioMode !== 'file') {
        child.stdin.on('error', () => {});
        child.stdin.write(inputData || '');
      }
      child.stdin.end();
    });
  } finally {
    try {
      fs.rmSync(runDir, { recursive: true, force: true });
    } catch {}
  }
}

async function runSingleTest(opts) {
  const caps = getCapabilities();
  if (caps.hasIsolate) {
    return executeSingleTestIsolate(opts);
  }
  return executeSingleTestSubprocess(opts);
}

/**
 * Run custom input ("Chạy thử")
 */
async function runCustomCode({ language, sourceCode, customInput = '', timeLimitMs = 2000, memoryLimitMb = 256, ioMode = 'stdin', inputFile = '', outputFile = '' }) {
  const workDir = path.join(config.TMP_JUDGE_DIR, `custom_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(workDir, { recursive: true });

  try {
    const compiled = await compileCode(language, sourceCode, workDir);
    if (!compiled.ok) {
      return {
        verdict: 'CE',
        timeMs: 0,
        memoryKb: 0,
        stdout: '',
        stderr: compiled.error,
        compileOutput: compiled.error,
      };
    }
    if (process.platform === 'win32' && compiled.exeFile && fs.existsSync(compiled.exeFile)) {
      await new Promise((resolve) => {
        const warm = spawn(compiled.exeFile, [], { cwd: workDir, env: compiled.env, windowsHide: true });
        const wt = setTimeout(() => killProcessTree(warm), 30000);
        warm.stdin.on('error', () => {});
        warm.stdin.end();
        warm.on('close', () => { clearTimeout(wt); resolve(); });
        warm.on('error', () => { clearTimeout(wt); resolve(); });
      });
    }

    const res = await runSingleTest({
      compiled,
      language,
      inputData: customInput,
      timeLimitMs: Math.min(Math.max(timeLimitMs, 500), 5000),
      memoryLimitMb: Math.min(Math.max(memoryLimitMb, 32), 512),
      ioMode,
      inputFile,
      outputFile,
      baseWorkDir: workDir,
    });

    return {
      verdict: res.verdict === 'OK' ? 'FINISHED' : res.verdict,
      timeMs: res.timeMs,
      memoryKb: res.memoryKb,
      stdout: res.stdout.slice(0, 32768),
      stderr: res.stderr.slice(0, 8192),
      compileOutput: '',
    };
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {}
  }
}

/**
 * Judge a problem's test suite against source code (used for both Submissions and Admin Solution Verification)
 */
async function evaluateAgainstProblem({ problem, testcases, language, sourceCode, onProgress }) {
  const caps = getCapabilities();
  const workDir = path.join(config.TMP_JUDGE_DIR, `sub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(workDir, { recursive: true });

  try {
    const compiled = await compileCode(language, sourceCode, workDir);
    if (!compiled.ok) {
      return {
        verdict: 'CE',
        score: 0,
        maxScore: 100,
        passedTests: 0,
        totalTests: testcases.length,
        execTimeMs: 0,
        memoryKb: 0,
        compileOutput: compiled.error,
        details: [],
        subtaskResults: [],
      };
    }
    if (process.platform === 'win32' && compiled.exeFile && fs.existsSync(compiled.exeFile)) {
      await new Promise((resolve) => {
        const warm = spawn(compiled.exeFile, [], { cwd: workDir, env: compiled.env, windowsHide: true });
        const wt = setTimeout(() => killProcessTree(warm), 30000);
        warm.stdin.on('error', () => {});
        warm.stdin.end();
        warm.on('close', () => { clearTimeout(wt); resolve(); });
        warm.on('error', () => { clearTimeout(wt); resolve(); });
      });
    }

    const details = [];
    let passedTests = 0;
    let maxTimeMs = 0;
    let maxMemKb = 0;
    let firstFailVerdict = null;

    for (let i = 0; i < testcases.length; i++) {
      const tc = testcases[i];
      if (onProgress) onProgress(i + 1, testcases.length);

      const inputStr = tc.inputContent !== undefined
        ? tc.inputContent
        : (tc.input_path && fs.existsSync(tc.input_path) ? fs.readFileSync(tc.input_path, 'utf8') : tc.input_preview || '');
      const expectedStr = tc.outputContent !== undefined
        ? tc.outputContent
        : (tc.output_path && fs.existsSync(tc.output_path) ? fs.readFileSync(tc.output_path, 'utf8') : tc.output_preview || '');

      const execRes = await runSingleTest({
        compiled,
        language,
        inputData: inputStr,
        timeLimitMs: problem.time_limit_ms || 1000,
        memoryLimitMb: problem.memory_limit_mb || 256,
        ioMode: problem.io_mode || 'stdin',
        inputFile: problem.input_file || '',
        outputFile: problem.output_file || '',
        baseWorkDir: workDir,
      });

      if (execRes.timeMs > maxTimeMs) maxTimeMs = execRes.timeMs;
      if (execRes.memoryKb > maxMemKb) maxMemKb = execRes.memoryKb;

      let tcVerdict = execRes.verdict;
      if (tcVerdict === 'OK') {
        let matched = false;
        if (problem.checker_type === 'custom_py' && problem.custom_checker_code) {
          matched = await runCustomPythonChecker(
            caps.pyCmd,
            problem.custom_checker_code,
            inputStr,
            expectedStr,
            execRes.stdout,
            workDir
          );
        } else {
          matched = compareOutputs(expectedStr, execRes.stdout, problem.checker_type || 'trim_lines');
        }
        tcVerdict = matched ? 'AC' : 'WA';
      }

      if (tcVerdict === 'AC') {
        passedTests++;
      } else if (!firstFailVerdict) {
        firstFailVerdict = tcVerdict;
      }

      details.push({
        testIndex: tc.test_index || i + 1,
        subtaskId: tc.subtask_id || 1,
        points: tc.points ?? 10,
        verdict: tcVerdict,
        timeMs: execRes.timeMs,
        memoryKb: execRes.memoryKb,
        isSample: Boolean(tc.is_sample),
      });
    }

    // Calculate score: either sum of passed tests or subtask all-or-nothing
    let score = 0;
    let maxScore = 0;
    const subtaskResults = [];

    let subtasksDef = [];
    try {
      subtasksDef = JSON.parse(problem.subtasks_json || '[]');
    } catch {
      subtasksDef = [];
    }

    if (problem.scoring_mode === 'subtask' && subtasksDef.length > 0) {
      for (const st of subtasksDef) {
        const stId = Number(st.id);
        const stPoints = Number(st.points || 0);
        maxScore += stPoints;
        const stTests = details.filter((d) => Number(d.subtaskId) === stId);
        const allPass = stTests.length > 0 && stTests.every((d) => d.verdict === 'AC');
        const earned = allPass ? stPoints : 0;
        score += earned;
        subtaskResults.push({
          id: stId,
          description: st.description || `Subtask ${stId}`,
          maxPoints: stPoints,
          earnedPoints: earned,
          passed: stTests.filter((d) => d.verdict === 'AC').length,
          total: stTests.length,
          status: allPass ? 'AC' : 'FAILED',
        });
      }
    } else {
      for (const d of details) {
        const pts = Number(d.points ?? 10);
        maxScore += pts;
        if (d.verdict === 'AC') score += pts;
      }
      if (maxScore === 0 && testcases.length > 0) {
        maxScore = 100;
        score = Math.round((passedTests / testcases.length) * 100 * 100) / 100;
      } else if (Math.abs(maxScore - 100) < 0.25) {
        maxScore = 100;
        if (passedTests === testcases.length) score = 100;
      }
    }

    score = Math.round(score * 100) / 100;
    maxScore = Math.round(maxScore * 100) / 100;

    const finalVerdict = passedTests === testcases.length && testcases.length > 0 ? 'AC' : firstFailVerdict || 'WA';

    return {
      verdict: finalVerdict,
      score,
      maxScore,
      passedTests,
      totalTests: testcases.length,
      execTimeMs: maxTimeMs,
      memoryKb: maxMemKb,
      compileOutput: '',
      details,
      subtaskResults,
    };
  } finally {
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {}
  }
}

// =====================================================================
// SEQUENTIAL JUDGE QUEUE (1 submission at a time to protect 1GB RAM)
// =====================================================================
const judgeQueue = [];
let isProcessingQueue = false;

function enqueueTask(taskFn) {
  return new Promise((resolve, reject) => {
    judgeQueue.push({ taskFn, resolve, reject });
    processNextInQueue();
  });
}

async function processNextInQueue() {
  if (isProcessingQueue || judgeQueue.length === 0) return;
  isProcessingQueue = true;
  const item = judgeQueue.shift();
  try {
    const res = await item.taskFn();
    item.resolve(res);
  } catch (err) {
    item.reject(err);
  } finally {
    isProcessingQueue = false;
    if (judgeQueue.length > 0) {
      setImmediate(processNextInQueue);
    }
  }
}

function enqueueSubmission(submissionId) {
  enqueueTask(async () => {
    const db = getDb();
    const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(submissionId);
    if (!sub) return;

    db.prepare("UPDATE submissions SET status = 'JUDGING', verdict = 'JUDGING' WHERE id = ?").run(submissionId);

    const problem = db.prepare('SELECT * FROM problems WHERE id = ?').get(sub.problem_id);
    if (!problem) {
      db.prepare("UPDATE submissions SET status = 'DONE', verdict = 'RE', compile_output = 'Không tìm thấy đề bài.' WHERE id = ?").run(submissionId);
      return;
    }

    const testcases = db
      .prepare('SELECT * FROM testcases WHERE problem_id = ? ORDER BY test_index ASC')
      .all(problem.id);

    const result = await evaluateAgainstProblem({
      problem,
      testcases,
      language: sub.language,
      sourceCode: sub.source_code,
      onProgress: (cur, tot) => {
        db.prepare('UPDATE submissions SET passed_tests = ?, total_tests = ? WHERE id = ?').run(cur - 1, tot, submissionId);
      },
    });

    const todayVN = getTodayVN();
    let isFirstAc = 0;
    let acDateVn = null;

    if (result.verdict === 'AC') {
      const prevAc = db
        .prepare("SELECT id FROM submissions WHERE user_id = ? AND problem_id = ? AND verdict = 'AC' AND id != ? LIMIT 1")
        .get(sub.user_id, sub.problem_id, submissionId);
      if (!prevAc) {
        isFirstAc = 1;
        acDateVn = todayVN;
      }
    }

    db.prepare(`
      UPDATE submissions
      SET status = 'DONE',
          verdict = ?,
          score = ?,
          max_score = ?,
          passed_tests = ?,
          total_tests = ?,
          exec_time_ms = ?,
          memory_kb = ?,
          compile_output = ?,
          details_json = ?,
          subtask_json = ?,
          is_first_ac = ?,
          ac_date_vn = ?
      WHERE id = ?
    `).run(
      result.verdict,
      result.score,
      result.maxScore,
      result.passedTests,
      result.totalTests,
      result.execTimeMs,
      result.memoryKb,
      result.compileOutput || '',
      JSON.stringify(result.details),
      JSON.stringify(result.subtaskResults),
      isFirstAc,
      acDateVn,
      submissionId
    );

    // Update daily activity counters
    db.prepare(`
      INSERT INTO user_daily_activity (user_id, date_vn, submit_count, first_ac_count)
      VALUES (?, ?, 1, ?)
      ON CONFLICT(user_id, date_vn) DO UPDATE SET
        submit_count = submit_count + 1,
        first_ac_count = first_ac_count + excluded.first_ac_count
    `).run(sub.user_id, todayVN, isFirstAc);
  }).catch((err) => {
    console.error('[JudgeQueue Error]', err.message);
    try {
      const db = getDb();
      db.prepare("UPDATE submissions SET status = 'DONE', verdict = 'RE', compile_output = ? WHERE id = ?").run(
        'Lỗi hệ thống chấm: ' + err.message,
        submissionId
      );
    } catch {}
  });
}

function enqueueCustomRun(params) {
  return enqueueTask(() => runCustomCode(params));
}

function enqueueAdminVerify(params) {
  return enqueueTask(() => evaluateAgainstProblem(params));
}

function getQueueLength() {
  return judgeQueue.length + (isProcessingQueue ? 1 : 0);
}

module.exports = {
  getCapabilities,
  resetCapabilitiesCache,
  compileCode,
  runSingleTest,
  evaluateAgainstProblem,
  enqueueSubmission,
  enqueueCustomRun,
  enqueueAdminVerify,
  getQueueLength,
  normalizeLines,
};
