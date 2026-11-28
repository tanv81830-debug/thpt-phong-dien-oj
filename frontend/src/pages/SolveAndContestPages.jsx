import React, { useEffect, useState, useRef } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Play, Send, Copy, Check, ExternalLink, Clock, Cpu, FileText, History, Lightbulb, Trophy, Lock
} from 'lucide-react';
import { apiFetch, getToken } from '../api';
import { useAuth } from '../context/AuthContext';
import MarkdownMath, { DifficultyStars, VerdictBadge } from '../components/MarkdownMath';

const DEFAULT_TEMPLATES = {
  cpp17: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    
    return 0;
}
`,
  python3: `import sys

def solve():
    data = sys.stdin.read().split()
    if not data:
        return
    
if __name__ == "__main__":
    solve()
`,
  pascal: `program Main;
var
  n: Int64;
begin
  ReadLn(n);
  WriteLn(n);
end.
`,
};

export function ProblemSolvePage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const contestId = searchParams.get('contestId');
  const { dark } = useAuth();

  const [problem, setProblem] = useState(null);
  const [error, setError] = useState('');
  const [leftTab, setLeftTab] = useState('statement'); // statement | history | editorial
  const [language, setLanguage] = useState(() => localStorage.getItem('pd_oj_lang') || 'cpp17');
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [bottomTab, setBottomTab] = useState('run'); // run | verdict
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeSub, setActiveSub] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [copiedIdx, setCopiedIdx] = useState(-1);
  const pollRef = useRef(null);

  const draftKey = (probId, lang) => `pd_draft_${probId}_${lang}`;

  const loadProblem = async () => {
    setError('');
    try {
      const d = await apiFetch(`/api/problems/${slug}`);
      setProblem(d.problem);
      if (d.problem.samples?.length > 0) {
        setCustomInput(d.problem.samples[0].input || '');
      }
      const saved = localStorage.getItem(draftKey(d.problem.id, language));
      if (saved) {
        setCode(saved);
      } else if (d.problem.ioMode === 'file' && language === 'cpp17') {
        setCode(`#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    freopen("${d.problem.inputFile}", "r", stdin);\n    freopen("${d.problem.outputFile}", "w", stdout);\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    \n    return 0;\n}\n`);
      } else {
        setCode(DEFAULT_TEMPLATES[language]);
      }
      loadHistory(d.problem.id);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadHistory = async (pid) => {
    try {
      const d = await apiFetch(`/api/submissions?problemId=${pid}&limit=25`);
      setHistoryList(d.submissions || []);
    } catch {}
  };

  useEffect(() => {
    loadProblem();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [slug]);

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    localStorage.setItem('pd_oj_lang', nextLang);
    if (problem) {
      const saved = localStorage.getItem(draftKey(problem.id, nextLang));
      setCode(saved || DEFAULT_TEMPLATES[nextLang]);
    }
  };

  const handleCodeChange = (val) => {
    const next = val ?? '';
    setCode(next);
    if (problem) {
      localStorage.setItem(draftKey(problem.id, language), next);
    }
  };

  const handleRunCustom = async () => {
    setBottomTab('run');
    setRunning(true);
    setRunResult(null);
    try {
      const res = await apiFetch('/api/run', {
        method: 'POST',
        body: JSON.stringify({
          problemId: problem?.id,
          language,
          sourceCode: code,
          customInput,
        }),
      });
      setRunResult(res);
    } catch (err) {
      setRunResult({ verdict: 'RE', stderr: err.message });
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!problem) return;
    setBottomTab('verdict');
    setSubmitting(true);
    setActiveSub({ status: 'JUDGING', verdict: 'JUDGING', passedTests: 0, totalTests: problem.testCount || 12, details: [] });

    try {
      const { submissionId } = await apiFetch('/api/submit', {
        method: 'POST',
        body: JSON.stringify({
          problemId: problem.id,
          contestId: contestId ? Number(contestId) : null,
          language,
          sourceCode: code,
        }),
      });

      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        try {
          const d = await apiFetch(`/api/submissions/${submissionId}`);
          setActiveSub(d.submission);
          if (d.submission.status === 'DONE') {
            clearInterval(pollRef.current);
            setSubmitting(false);
            loadHistory(problem.id);
            if (d.submission.verdict === 'AC') {
              // Refresh problem so Editorial unlocks right away!
              const refreshed = await apiFetch(`/api/problems/${slug}`);
              setProblem(refreshed.problem);
            }
          }
        } catch {
          clearInterval(pollRef.current);
          setSubmitting(false);
        }
      }, 650);
    } catch (err) {
      setSubmitting(false);
      setActiveSub({ status: 'DONE', verdict: 'RE', compileOutput: err.message, details: [] });
    }
  };

  const loadOldSubmission = async (subId) => {
    const d = await apiFetch(`/api/submissions/${subId}`);
    setActiveSub(d.submission);
    setBottomTab('verdict');
    setLanguage(d.submission.language);
    setCode(d.submission.sourceCode);
  };

  if (error) {
    return (
      <div className="max-w-xl mx-auto mt-16 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-rose-500/30 text-center space-y-3">
        <Lock className="w-8 h-8 text-rose-500 mx-auto" />
        <div className="font-bold text-base">{error}</div>
        <Link to="/problems" className="inline-block px-4 py-2 rounded-lg bg-[#3EBED8] text-white text-xs font-semibold">
          Quay lại Kho đề
        </Link>
      </div>
    );
  }

  if (!problem) {
    return <div className="text-center py-12 text-xs text-slate-500">Đang tải đề bài...</div>;
  }

  const monacoLang = language === 'cpp17' ? 'cpp' : language === 'python3' ? 'python' : 'pascal';

  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col lg:flex-row overflow-hidden">
      {/* LEFT PANE: Problem Statement + Samples + History + Reference Editorial */}
      <div className="lg:w-1/2 h-1/2 lg:h-full flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setLeftTab('statement')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                leftTab === 'statement' ? 'bg-[#3EBED8] text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Đề bài
            </button>
            <button
              onClick={() => setLeftTab('history')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                leftTab === 'history' ? 'bg-[#3EBED8] text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Lịch sử ({historyList.length})
            </button>
            <button
              onClick={() => setLeftTab('editorial')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                leftTab === 'editorial' ? 'bg-[#3EBED8] text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" /> Lời giải mẫu
            </button>
          </div>

          {contestId && (
            <Link to={`/contests/${contestId}`} className="text-xs font-semibold text-amber-500 hover:underline">
              ← Quay về Kỳ thi
            </Link>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {leftTab === 'statement' && (
            <>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#3EBED8]/15 text-[#2396AE] font-bold">
                    {problem.code}
                  </span>
                  <DifficultyStars level={problem.difficulty} />
                  {problem.myAc && <span className="text-xs font-bold text-emerald-500">Đã AC</span>}
                </div>
                <h1 className="text-xl font-bold">{problem.title}</h1>

                <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Giới hạn thời gian: <strong>{(problem.timeLimitMs / 1000).toFixed(2)}s</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5" /> Bộ nhớ: <strong>{problem.memoryLimitMb} MB</strong>
                  </span>
                  <span>
                    Vào/Ra:{' '}
                    <strong className="font-mono text-[#2396AE]">
                      {problem.ioMode === 'file' ? `${problem.inputFile} / ${problem.outputFile}` : 'stdin / stdout'}
                    </strong>
                  </span>
                </div>

                <div className="mt-2 p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/70 text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span>Nguồn: <strong>{problem.sourceName}</strong></span>
                  {problem.sourceUrl && (
                    <a href={problem.sourceUrl} target="_blank" rel="noreferrer" className="text-[#2396AE] hover:underline inline-flex items-center gap-1">
                      Xem đề gốc <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {problem.attachmentUrl && (
                <div className="p-3 rounded-xl border border-[#3EBED8]/30 bg-[#3EBED8]/5">
                  <a
                    href={`${problem.attachmentUrl}?token=${getToken()}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#2396AE] hover:underline"
                  >
                    Mở file đề đính kèm (PDF / Ảnh đề thi gốc)
                  </a>
                </div>
              )}

              <MarkdownMath content={problem.statementMd} />

              {problem.inputFormat && (
                <div>
                  <h3 className="font-bold text-sm mb-1">Dữ liệu vào (Input)</h3>
                  <MarkdownMath content={problem.inputFormat} />
                </div>
              )}

              {problem.outputFormat && (
                <div>
                  <h3 className="font-bold text-sm mb-1">Kết quả ra (Output)</h3>
                  <MarkdownMath content={problem.outputFormat} />
                </div>
              )}

              {problem.constraintsText && (
                <div>
                  <h3 className="font-bold text-sm mb-1">Ràng buộc & Subtask</h3>
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 font-mono text-xs">
                    {problem.constraintsText}
                  </div>
                </div>
              )}

              {problem.samples?.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-bold text-sm">Ví dụ mẫu</h3>
                  {problem.samples.map((sp, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
                        <div className="p-3">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                            <span>Input #{idx + 1}</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(sp.input);
                                setCustomInput(sp.input);
                                setCopiedIdx(idx);
                                setTimeout(() => setCopiedIdx(-1), 1200);
                              }}
                              className="inline-flex items-center gap-1 text-[#2396AE] hover:underline"
                            >
                              {copiedIdx === idx ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              <span>Copy & Đưa vào chạy thử</span>
                            </button>
                          </div>
                          <pre className="font-mono text-xs whitespace-pre-wrap bg-slate-50 dark:bg-slate-950 p-2 rounded">{sp.input}</pre>
                        </div>
                        <div className="p-3">
                          <div className="text-[11px] font-bold text-slate-500 mb-1">Output #{idx + 1}</div>
                          <pre className="font-mono text-xs whitespace-pre-wrap bg-slate-50 dark:bg-slate-950 p-2 rounded">{sp.output}</pre>
                        </div>
                      </div>
                      {sp.explanation && (
                        <div className="px-3 py-2 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800">
                          <strong>Giải thích:</strong> {sp.explanation}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {leftTab === 'history' && (
            <div className="space-y-2">
              <h3 className="font-bold text-sm mb-2">Lịch sử nộp bài của bạn ở bài này</h3>
              {historyList.length === 0 ? (
                <div className="text-xs text-slate-500">Bạn chưa nộp bài nào cho bài tập này.</div>
              ) : (
                historyList.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => loadOldSubmission(s.id)}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#3EBED8] cursor-pointer flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <VerdictBadge verdict={s.verdict} />
                      <span className="font-mono font-bold">{s.score}/{s.max_score}đ</span>
                      <span className="text-slate-500">({s.passed_tests}/{s.total_tests} test · {s.exec_time_ms}ms)</span>
                    </div>
                    <div className="text-slate-400 font-mono text-[11px]">
                      {s.language.toUpperCase()} · {new Date(s.created_at).toLocaleString('vi-VN')}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {leftTab === 'editorial' && (
            <div className="space-y-4">
              {!problem.canViewEditorial ? (
                <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-300">
                  Lời giải tham khảo sẽ mở khóa sau khi bạn giải đúng (AC) bài tập này (hoặc sau khi hết hạn bài giao). Hãy tự suy nghĩ và thử sức trước nhé!
                </div>
              ) : (
                <>
                  <MarkdownMath content={problem.editorialMd} />
                  {problem.solutionCpp && (
                    <div>
                      <div className="font-bold text-xs mb-1">Lời giải chuẩn C++17</div>
                      <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto">{problem.solutionCpp}</pre>
                    </div>
                  )}
                  {problem.solutionPy && (
                    <div>
                      <div className="font-bold text-xs mb-1">Lời giải chuẩn Python 3</div>
                      <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto">{problem.solutionPy}</pre>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANE: Monaco Editor + Custom Run + Test Results Table */}
      <div className="lg:w-1/2 h-1/2 lg:h-full flex flex-col bg-slate-50 dark:bg-slate-950">
        <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold border border-slate-200 dark:border-slate-700"
            >
              <option value="cpp17">C++17 (g++ -O2)</option>
              <option value="python3">Python 3</option>
              <option value="pascal">Free Pascal (fpc)</option>
            </select>
            <span className="text-[11px] text-slate-400 hidden sm:inline">Tự lưu nháp localStorage</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunCustom}
              disabled={running || submitting}
              className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-emerald-500" />
              <span>{running ? 'Đang chạy...' : 'Chạy thử'}</span>
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-4 py-1.5 rounded-lg bg-[#3EBED8] hover:bg-[#3EBED8] text-white text-xs font-bold flex items-center gap-1.5 shadow disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Đang chấm...' : 'Nộp bài'}</span>
            </button>
          </div>
        </div>

        {/* Monaco Code Editor */}
        <div className="flex-1 min-h-[200px]">
          <Editor
            height="100%"
            language={monacoLang}
            theme={dark ? 'vs-dark' : 'light'}
            value={code}
            onChange={handleCodeChange}
            options={{
              fontSize: 13,
              fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
              minimap: { enabled: false },
              automaticLayout: true,
              scrollBeyondLastLine: false,
              tabSize: 4,
            }}
          />
        </div>

        {/* Bottom Console: Custom Input/Output & Detailed Per-Test Verdict Table */}
        <div className="h-64 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0">
          <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3 text-xs">
            <button
              onClick={() => setBottomTab('run')}
              className={`font-semibold pb-1 border-b-2 ${
                bottomTab === 'run' ? 'border-[#3EBED8] text-[#2396AE]' : 'border-transparent text-slate-500'
              }`}
            >
              Chạy thử Input tự nhập
            </button>
            <button
              onClick={() => setBottomTab('verdict')}
              className={`font-semibold pb-1 border-b-2 ${
                bottomTab === 'verdict' ? 'border-[#3EBED8] text-[#2396AE]' : 'border-transparent text-slate-500'
              }`}
            >
              Kết quả chấm test ẩn {activeSub ? `(${activeSub.verdict})` : ''}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 text-xs">
            {bottomTab === 'run' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
                <div className="flex flex-col">
                  <div className="text-[11px] font-semibold text-slate-500 mb-1">
                    Input chạy thử {problem.ioMode === 'file' ? `(sẽ tự ghi vào ${problem.inputFile})` : '(stdin)'}
                  </div>
                  <textarea
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    className="flex-1 w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs resize-none"
                    placeholder="Nhập dữ liệu test vào đây..."
                  />
                </div>
                <div className="flex flex-col">
                  <div className="text-[11px] font-semibold text-slate-500 mb-1">
                    Kết quả đầu ra {runResult ? `(${runResult.verdict} · ${runResult.timeMs || 0}ms)` : ''}
                  </div>
                  <pre className="flex-1 p-2 rounded-lg bg-slate-950 text-slate-100 font-mono text-xs overflow-auto whitespace-pre-wrap">
                    {running
                      ? 'Đang biên dịch và chạy thử...'
                      : runResult
                      ? runResult.compileOutput || runResult.stderr || runResult.stdout || '(Không có dữ liệu in ra)'
                      : 'Bấm "Chạy thử" để kiểm tra với input bên trái.'}
                  </pre>
                </div>
              </div>
            ) : !activeSub ? (
              <div className="text-slate-500 py-6 text-center">Bấm "Nộp bài" để chấm toàn bộ bộ test ẩn của đề.</div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70">
                  <div className="flex items-center gap-3">
                    <VerdictBadge verdict={activeSub.verdict} />
                    <span className="font-bold text-sm">
                      Điểm: {activeSub.score ?? 0} / {activeSub.maxScore ?? 100}
                    </span>
                    <span className="text-slate-500">
                      Đúng {activeSub.passedTests || 0}/{activeSub.totalTests || 0} test
                    </span>
                  </div>
                  <div className="font-mono text-slate-500">
                    Max Time: {((activeSub.execTimeMs || 0) / 1000).toFixed(3)}s · Mem: {((activeSub.memoryKb || 0) / 1024).toFixed(1)} MB
                  </div>
                </div>

                {activeSub.compileOutput && (
                  <pre className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/30 text-rose-200 font-mono text-xs whitespace-pre-wrap">
                    {activeSub.compileOutput}
                  </pre>
                )}

                {activeSub.subtasks?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeSub.subtasks.map((st) => (
                      <div key={st.id} className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <span>Subtask {st.id} ({st.description}):</span>
                        <strong className={st.status === 'AC' ? 'text-emerald-500' : 'text-rose-500'}>
                          {st.earnedPoints}/{st.maxPoints} điểm ({st.passed}/{st.total} test)
                        </strong>
                      </div>
                    ))}
                  </div>
                )}

                {activeSub.details?.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {activeSub.details.map((tc) => (
                      <div
                        key={tc.testIndex}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold">Test {tc.testIndex}</div>
                          <div className="text-[10px] text-slate-500 font-mono">
                            {(tc.timeMs / 1000).toFixed(2)}s · {Math.max(1, Math.round(tc.memoryKb / 1024))}MB
                          </div>
                        </div>
                        <VerdictBadge verdict={tc.verdict} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SubmissionsPage() {
  const [subs, setSubs] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    apiFetch('/api/submissions?limit=80').then((d) => setSubs(d.submissions || []));
  }, []);

  const openDetail = async (id) => {
    const d = await apiFetch(`/api/submissions/${id}`);
    setSelected(d.submission);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Lịch sử nộp bài cá nhân</h1>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100 dark:bg-slate-800/70 text-[11px] uppercase">
            <tr>
              <th className="py-3 px-4">#ID</th>
              <th className="py-3 px-3">Bài tập</th>
              <th className="py-3 px-3">Ngôn ngữ</th>
              <th className="py-3 px-3">Kết quả</th>
              <th className="py-3 px-3">Điểm / Test</th>
              <th className="py-3 px-3">Thời gian chạy</th>
              <th className="py-3 px-3">Thời điểm nộp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {subs.map((s) => (
              <tr key={s.id} onClick={() => openDetail(s.id)} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer">
                <td className="py-2.5 px-4 font-mono">#{s.id}</td>
                <td className="py-2.5 px-3 font-semibold text-[#2396AE]">
                  <Link to={`/problems/${s.problem_slug}`} onClick={(e) => e.stopPropagation()}>
                    {s.problem_code} – {s.problem_title}
                  </Link>
                </td>
                <td className="py-2.5 px-3 font-mono uppercase">{s.language}</td>
                <td className="py-2.5 px-3"><VerdictBadge verdict={s.verdict} /></td>
                <td className="py-2.5 px-3 font-mono">{s.score}/{s.max_score} ({s.passed_tests}/{s.total_tests})</td>
                <td className="py-2.5 px-3 font-mono">{s.exec_time_ms}ms · {Math.round(s.memory_kb / 1024)}MB</td>
                <td className="py-2.5 px-3 text-slate-500">{new Date(s.created_at).toLocaleString('vi-VN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">
                Chi tiết bài nộp #{selected.id} — {selected.problemCode} ({selected.verdict})
              </h3>
              <button onClick={() => setSelected(null)} className="text-xs text-slate-500 hover:text-rose-500">Đóng </button>
            </div>
            {selected.compileOutput && (
              <pre className="p-3 rounded-lg bg-rose-950 text-rose-200 text-xs font-mono whitespace-pre-wrap">{selected.compileOutput}</pre>
            )}
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-xs">
              {selected.details?.map((d) => (
                <div key={d.testIndex} className="p-2 rounded border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span>T{d.testIndex} ({d.timeMs}ms)</span>
                  <VerdictBadge verdict={d.verdict} />
                </div>
              ))}
            </div>
            <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto">{selected.sourceCode}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

export function ContestsListPage() {
  const [contests, setContests] = useState([]);

  useEffect(() => {
    apiFetch('/api/contests').then((d) => setContests(d.contests || []));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">Kỳ thi & Kiểm tra định kỳ (ICPC & OI)</h1>
        <p className="text-xs text-slate-500 mt-1">
          Hỗ trợ đồng hồ đếm ngược, bảng xếp hạng realtime theo chuẩn ICPC (số bài + penalty) và OI (tổng điểm test), tự động đóng băng giờ cuối.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {contests.map((c) => (
          <Link
            key={c.id}
            to={`/contests/${c.slug}`}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#3EBED8] transition space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`px-2 py-0.5 rounded text-xs font-bold ${c.rule_type === 'ICPC' ? 'bg-sky-500/15 text-sky-500' : 'bg-amber-500/15 text-amber-500'}`}>
                Thể thức {c.rule_type}
              </span>
              <span className="text-xs text-slate-500">{c.problem_count} bài · {c.duration_minutes} phút</span>
            </div>
            <h2 className="font-bold text-base">{c.title}</h2>
            <p className="text-xs text-slate-500 line-clamp-2">{c.description}</p>
            <div className="text-[11px] text-slate-400 pt-1">
              Đóng băng BXH: {c.freeze_minutes_before_end} phút cuối
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ContestDetailPage() {
  const { slug } = useParams();
  const [info, setInfo] = useState(null);
  const [board, setBoard] = useState(null);
  const [remainText, setRemainText] = useState('');

  const load = async () => {
    const [d1, d2] = await Promise.all([
      apiFetch(`/api/contests/${slug}`),
      apiFetch(`/api/contests/${slug}/scoreboard`),
    ]);
    setInfo(d1);
    setBoard(d2);
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 10000);
    return () => clearInterval(iv);
  }, [slug]);

  useEffect(() => {
    if (!info?.contest) return;
    const tick = () => {
      const endMs = new Date(info.contest.end_time).getTime();
      const diff = endMs - Date.now();
      if (diff <= 0) {
        setRemainText('Đã kết thúc');
      } else {
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        setRemainText(`${h}h ${m}m ${s}s`);
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [info]);

  if (!info || !board) return <div className="text-center py-10 text-xs text-slate-500">Đang tải phòng thi...</div>;

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-bold text-[#2396AE]">LUẬT THI {info.contest.rule_type}</span>
            {board.isFrozen && (
              <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 text-xs font-bold">
                Bảng xếp hạng đang đóng băng
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold">{info.contest.title}</h1>
          <p className="text-xs text-slate-500 mt-1">{info.contest.description}</p>
        </div>
        <div className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-right shrink-0">
          <div className="text-[11px] text-slate-500">Thời gian còn lại</div>
          <div className="font-mono text-lg font-extrabold text-[#2396AE] dark:text-[#2396AE]">{remainText}</div>
        </div>
      </div>

      {/* Problem List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="font-bold text-sm mb-3">Danh sách đề thi</h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {info.problems.map((p) => (
            <div key={p.id} className="py-3 flex items-center justify-between text-xs">
              <Link
                to={`/problems/${p.slug}?contestId=${info.contest.id}`}
                className="font-semibold text-sm hover:text-[#2396AE] flex items-center gap-3"
              >
                <span className="w-7 h-7 rounded-lg bg-[#3EBED8]/15 text-[#2396AE] font-mono font-bold flex items-center justify-center">
                  {p.label}
                </span>
                <span>{p.title}</span>
              </Link>
              <div className="flex items-center gap-3">
                <DifficultyStars level={p.difficulty} />
                <span className="font-mono font-bold text-emerald-500">
                  {p.my_best_score !== null ? `${p.my_best_score}/${p.max_points}đ` : `0/${p.max_points}đ`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Realtime Scoreboard */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 overflow-x-auto">
        <h3 className="font-bold text-sm mb-3">Bảng xếp hạng Realtime ({board.ruleType})</h3>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 dark:bg-slate-800/70">
            <tr>
              <th className="py-2.5 px-3">Hạng</th>
              <th className="py-2.5 px-3">Thí sinh</th>
              <th className="py-2.5 px-3 text-center">{board.ruleType === 'ICPC' ? 'AC (Penalty)' : 'Tổng điểm'}</th>
              {board.problems.map((p) => (
                <th key={p.problem_id} className="py-2.5 px-3 text-center font-mono">{p.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {board.standings.map((row) => (
              <tr key={row.userId}>
                <td className="py-2.5 px-3 font-bold">#{row.rank}</td>
                <td className="py-2.5 px-3 font-semibold">{row.fullName} <span className="text-slate-400 font-normal">(@{row.username})</span></td>
                <td className="py-2.5 px-3 text-center font-mono font-bold text-[#2396AE]">
                  {board.ruleType === 'ICPC' ? `${row.totalSolved} (${row.totalPenalty})` : `${row.totalPoints}đ`}
                </td>
                {board.problems.map((p) => {
                  const c = row.cells[p.problem_id];
                  if (!c) return <td key={p.problem_id} className="py-2.5 px-3 text-center text-slate-400">-</td>;
                  if (c.frozenTries > 0 && !c.ac) {
                    return <td key={p.problem_id} className="py-2.5 px-3 text-center font-mono text-sky-400">? ({c.frozenTries})</td>;
                  }
                  if (board.ruleType === 'ICPC') {
                    return (
                      <td key={p.problem_id} className={`py-2.5 px-3 text-center font-mono ${c.ac ? 'text-emerald-500 font-bold' : 'text-rose-500'}`}>
                        {c.ac ? `+${c.wrongTries || ''} (${c.acMinute}')` : `-${c.wrongTries}`}
                      </td>
                    );
                  }
                  return (
                    <td key={p.problem_id} className={`py-2.5 px-3 text-center font-mono ${c.ac ? 'text-emerald-500 font-bold' : 'text-amber-500'}`}>
                      {c.bestPoints}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
