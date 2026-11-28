import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame, CheckCircle2, AlertTriangle, ArrowRight, Sparkles, Search, Lock, ExternalLink, BookOpen, CalendarCheck
} from 'lucide-react';
import { apiFetch } from '../api';
import { DifficultyStars } from '../components/MarkdownMath';
import { ActivityHeatmap, TopicRadarChart } from '../components/Charts';
import MarkdownMath from '../components/MarkdownMath';

export function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/dashboard')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const markSeen = async (aid) => {
    try {
      await apiFetch(`/api/assignments/${aid}/seen`, { method: 'POST' });
    } catch {}
  };

  if (loading || !data) {
    return <div className="text-sm text-zinc-500 py-12 text-center">Đang tải...</div>;
  }

  const pctQuota = Math.min(100, Math.round((data.acToday / Math.max(1, data.quota)) * 100));

  return (
    <div className="space-y-6">
      {/* Evening 20:00 Reminder Banner */}
      {data.showEveningReminder && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <div className="font-semibold text-sm text-amber-800 dark:text-amber-300">
                Hôm nay mới đạt {data.acToday}/{data.quota} bài AC
              </div>
              <div className="text-xs text-amber-700/80 dark:text-amber-200/80">
                Báo cáo sẽ gửi qua Zalo lúc 22:00.
              </div>
            </div>
          </div>
          <Link to="/problems?status=unsolved" className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 font-medium text-xs shrink-0">
            Làm bài ngay
          </Link>
        </div>
      )}

      {data.teacherNote && (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-[#BEDEFF] dark:border-slate-800 text-xs shadow-sm">
          <span className="font-semibold text-[#2396AE] dark:text-[#3EBED8]">Nhận xét giáo viên: </span>
          <span className="text-slate-700 dark:text-slate-300">{data.teacherNote}</span>
        </div>
      )}

      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 p-5 rounded-xl bg-white dark:bg-slate-900 border border-[#BEDEFF] dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-xs text-slate-500">Chỉ tiêu hôm nay ({data.todayVN})</div>
              <div className="text-2xl font-bold tracking-tight mt-0.5">
                {data.acToday}/{data.quota} <span className="text-sm font-normal text-slate-500">bài AC</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#BEDEFF]/55 text-slate-900 font-semibold text-xs border border-[#BEDEFF]">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
              <span>{data.streak} ngày</span>
            </div>
          </div>
          <div className="w-full h-2 rounded-full bg-[#F9F5F6] dark:bg-slate-800 overflow-hidden mt-3">
            <div
              className={`h-full transition-all duration-500 ${
                data.acToday >= data.quota ? 'bg-emerald-500' : 'bg-[#3EBED8]'
              }`}
              style={{ width: `${pctQuota}%` }}
            />
          </div>
          <div className="mt-2 text-[11px] text-slate-500">
            {data.isHolidayToday
              ? 'Hôm nay nghỉ lễ, không tính chỉ tiêu.'
              : 'Chỉ tính bài AC lần đầu trong ngày.'}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-[#BEDEFF] dark:border-slate-800 shadow-sm">
          <div className="text-xs text-slate-500">Tích lũy toàn khóa</div>
          <div className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 mt-1">{data.totalAc} bài AC</div>
          <div className="text-xs text-slate-500 mt-2">
            Lượt nộp: <strong className="text-slate-900 dark:text-white">{data.totalSub}</strong> · Học: <strong className="text-slate-900 dark:text-white">{Math.round((data.activeSeconds || 0) / 60)} phút</strong>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-500">Lộ trình hiện tại</div>
            <div className="text-base font-bold mt-1 line-clamp-2">{data.currentWeek?.title}</div>
          </div>
          <Link to="/roadmap" className="inline-flex items-center gap-1 text-xs font-semibold text-[#2396AE] dark:text-[#2396AE] mt-3">
            <span>Mở timeline 8 tuần</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Assigned Problems & Current Week */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {data.assigned?.length > 0 && (
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 font-bold text-sm mb-3">
                <Sparkles className="w-4 h-4 text-[#2396AE]" />
                <span>Bài tập Giáo viên giao</span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.assigned.map((a) => (
                  <div key={a.assignment_id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <Link
                        to={`/problems/${a.slug}`}
                        onClick={() => a.is_new && markSeen(a.assignment_id)}
                        className="font-semibold text-sm hover:text-[#2396AE] flex items-center gap-2"
                      >
                        <span className="font-mono text-xs text-slate-400">{a.code}</span>
                        <span>{a.title}</span>
                        {Boolean(a.is_new) && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-rose-500 text-white">MỚI</span>
                        )}
                      </Link>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {a.is_required ? 'Bắt buộc' : 'Nâng cao'}
                        {a.due_at ? ` · Hạn nộp: ${new Date(a.due_at).toLocaleString('vi-VN')}` : ''}
                        {a.note ? ` · Ghi chú: ${a.note}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <DifficultyStars level={a.difficulty} />
                      {a.is_ac ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <div className="font-bold text-sm flex items-center gap-2">
                <CalendarCheck className="w-4 h-4 text-[#2396AE]" />
                <span>Bài tập trọng tâm {data.currentWeek?.title}</span>
              </div>
              <Link to="/roadmap" className="text-xs text-[#2396AE] hover:underline">
                Xem đầy đủ
              </Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
              {data.currentWeekProblems?.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {p.is_ac ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-700 shrink-0" />
                    )}
                    <Link to={`/problems/${p.slug}`} className="text-sm font-medium hover:text-[#2396AE] truncate">
                      <span className="font-mono text-xs text-slate-400 mr-1.5">{p.code}</span>
                      {p.title}
                    </Link>
                    {!p.is_required && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-500 shrink-0">Nâng cao</span>
                    )}
                  </div>
                  <DifficultyStars level={p.difficulty} />
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="font-bold text-sm mb-3">Biểu đồ ngày luyện tập (Heatmap)</div>
            <ActivityHeatmap data={data.heatmap} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="font-bold text-sm mb-2">Năng lực theo 16 chuyên đề (Radar)</div>
            <TopicRadarChart items={data.topicRadar} />
            <div className="mt-3 space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {data.topicRadar.map((t) => (
                <div key={t.id} className="flex items-center justify-between">
                  <Link to={`/topics/${t.slug}`} className="truncate hover:text-[#2396AE] pr-2">
                    {t.title}
                  </Link>
                  <span className="font-mono text-slate-500 shrink-0">
                    {t.ac_problems}/{t.total_problems} ({t.rate}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProblemsListPage() {
  const [topics, setTopics] = useState([]);
  const [problems, setProblems] = useState([]);
  const [diffGate, setDiffGate] = useState(null);
  const [filters, setFilters] = useState({ topic: '', difficulty: '', status: '', q: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/topics').then((d) => setTopics(d.topics || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (filters.topic) qs.set('topic', filters.topic);
    if (filters.difficulty) qs.set('difficulty', filters.difficulty);
    if (filters.status) qs.set('status', filters.status);
    if (filters.q) qs.set('q', filters.q);
    apiFetch(`/api/problems?${qs.toString()}`)
      .then((d) => {
        setProblems(d.problems || []);
        setDiffGate(d.difficultyGate);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Kho đề luyện thi theo chuyên đề ({problems.length} bài)</h1>
          <p className="text-xs text-slate-500">
            Mỗi bài đều có nguồn đối chiếu rõ ràng, 10–15 test ẩn và lời giải chuẩn C++17 & Python 3.
          </p>
        </div>
        {diffGate?.gateEnabled && (
          <div className="text-xs px-3 py-1.5 rounded-lg bg-[#3EBED8]/10 text-[#2396AE] dark:text-[#2396AE] border border-[#3EBED8]/20">
            Cơ chế mở khóa cấp độ: Cần AC ≥ {diffGate.gatePercent}% mức ⭐ trước để mở mức ⭐ tiếp theo.
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Tìm tên bài, mã bài, CSES, VOI..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
          />
        </div>
        <select
          value={filters.topic}
          onChange={(e) => setFilters({ ...filters, topic: e.target.value })}
          className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
        >
          <option value="">Tất cả 16 chuyên đề</option>
          {topics.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.title} ({t.problem_count})
            </option>
          ))}
        </select>
        <select
          value={filters.difficulty}
          onChange={(e) => setFilters({ ...filters, difficulty: e.target.value })}
          className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
        >
          <option value="">Mọi độ khó (⭐ → ⭐⭐⭐⭐⭐)</option>
          <option value="1">⭐ Rất dễ (CF 800 / ABC A)</option>
          <option value="2">⭐⭐ Dễ (CF 900–1100 / ABC B)</option>
          <option value="3">⭐⭐⭐ Trung bình (CF 1200–1400 / ABC C)</option>
          <option value="4">⭐⭐⭐⭐ Khó (CF 1500–1800 / HSG Tỉnh)</option>
          <option value="5">⭐⭐⭐⭐⭐ Rất khó (CF 1900+ / VOI)</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="unsolved">Chưa giải được</option>
          <option value="ac">Đã giải đúng (AC)</option>
          <option value="tried">Đã nộp nhưng chưa AC</option>
        </select>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4 w-12">TT</th>
                <th className="py-3 px-3">Mã</th>
                <th className="py-3 px-3">Tên bài & Nguồn gốc</th>
                <th className="py-3 px-3">Chuyên đề / Tag</th>
                <th className="py-3 px-3">Độ khó</th>
                <th className="py-3 px-3 text-right">Đã AC / Tỉ lệ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Đang tải danh sách bài tập...
                  </td>
                </tr>
              ) : (
                problems.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4">
                      {p.my_ac ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : p.isLockedByDifficulty ? (
                        <Lock className="w-4 h-4 text-slate-400" title="Cần AC ≥70% mức trước" />
                      ) : null}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#2396AE] dark:text-[#2396AE]">{p.code}</td>
                    <td className="py-3 px-3">
                      {p.isLockedByDifficulty ? (
                        <span className="font-semibold text-slate-400">{p.title} (Đang khóa cấp độ)</span>
                      ) : (
                        <Link to={`/problems/${p.slug}`} className="font-semibold text-sm hover:text-[#2396AE]">
                          {p.title}
                        </Link>
                      )}
                      {p.io_mode === 'file' && (
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] font-mono rounded bg-amber-500/15 text-amber-500">
                          {p.input_file}
                        </span>
                      )}
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <span>Nguồn: {p.source_name}</span>
                        {p.source_url && (
                          <a href={p.source_url} target="_blank" rel="noreferrer" className="text-[#2396AE] hover:underline inline-flex items-center gap-0.5">
                            <span>Link gốc</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-slate-700 dark:text-slate-300 font-medium">{p.topic_title}</div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {(p.tags || []).map((tg, idx) => (
                          <span key={idx} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-500">
                            {tg}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <DifficultyStars level={p.difficulty} />
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      <div>{p.ac_users} người</div>
                      <div className="text-[10px] text-slate-500">{p.acRate}% AC</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TopicsListPage() {
  const [topics, setTopics] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    apiFetch('/api/topics').then((d) => {
      setTopics(d.topics || []);
      if (d.topics?.length > 0) loadTopic(d.topics[0].slug);
    });
  }, []);

  const loadTopic = async (slug) => {
    const d = await apiFetch(`/api/topics/${slug}`);
    setSelected(d);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 h-fit space-y-1">
        <div className="px-2 py-1.5 font-bold text-sm flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#2396AE]" />
          <span>16 Chuyên đề Lý thuyết</span>
        </div>
        {topics.map((t) => (
          <button
            key={t.slug}
            onClick={() => loadTopic(t.slug)}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs transition flex items-center justify-between gap-2 ${
              selected?.topic?.slug === t.slug
                ? 'bg-[#3EBED8] text-white font-semibold'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <span className="truncate">{t.title}</span>
            <span className="font-mono text-[10px] opacity-80 shrink-0">
              {t.solved_count}/{t.problem_count}
            </span>
          </button>
        ))}
      </div>

      <div className="lg:col-span-3 space-y-6">
        {selected && (
          <>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div>
                <h1 className="text-xl font-bold">{selected.topic.title}</h1>
                <p className="text-xs text-slate-500 mt-1">{selected.topic.short_desc}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <div className="font-bold text-emerald-600 dark:text-emerald-400 mb-1">Độ phức tạp chuẩn</div>
                  <div>{selected.topic.complexity_notes}</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <div className="font-bold text-amber-600 dark:text-amber-400 mb-1">Lỗi thường gặp khi thi</div>
                  <div>{selected.topic.common_pitfalls}</div>
                </div>
              </div>

              <MarkdownMath content={selected.topic.theory_markdown} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div>
                  <div className="text-xs font-bold mb-1.5">Code mẫu C++17</div>
                  <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto">
                    {selected.topic.cpp_template}
                  </pre>
                </div>
                <div>
                  <div className="text-xs font-bold mb-1.5">Code mẫu Python 3</div>
                  <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto">
                    {selected.topic.python_template}
                  </pre>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <h3 className="font-bold text-sm mb-3">Danh sách bài tập thực hành ({selected.problems.length} bài từ Dễ → Khó)</h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {selected.problems.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      {p.my_ac ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <span className="w-4 h-4" />}
                      <Link to={`/problems/${p.slug}`} className="font-semibold text-sm hover:text-[#2396AE]">
                        <span className="font-mono text-xs text-slate-400 mr-1.5">{p.code}</span>
                        {p.title}
                      </Link>
                    </div>
                    <DifficultyStars level={p.difficulty} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function RoadmapPage() {
  const [weeks, setWeeks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/roadmap')
      .then((d) => setWeeks(d.weeks || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-center py-10 text-xs text-slate-500">Đang tải lộ trình 8 tuần...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Lộ trình bồi dưỡng đội tuyển 8 Tuần</h1>
        <p className="text-xs text-slate-500 mt-1">
          Mỗi ngày luyện 2–3 giờ (tối thiểu 5 bài AC/ngày). Hoàn thành 100% bài bắt buộc để nhận dấu hoàn thành tuần.
        </p>
      </div>

      <div className="relative border-l-2 border-[#3EBED8]/40 ml-3 pl-6 space-y-6">
        {weeks.map((w) => (
          <div
            key={w.id}
            className={`relative rounded-2xl border p-5 bg-white dark:bg-slate-900 ${
              w.completedRequired
                ? 'border-emerald-500/50'
                : w.isUnlocked
                ? 'border-slate-200 dark:border-slate-800'
                : 'border-slate-200 dark:border-slate-800 opacity-65'
            }`}
          >
            <div
              className={`absolute -left-[35px] top-6 w-4 h-4 rounded-full border-2 ${
                w.completedRequired
                  ? 'bg-emerald-500 border-emerald-300'
                  : w.isUnlocked
                  ? 'bg-[#3EBED8] border-[#3EBED8]'
                  : 'bg-slate-600 border-slate-500'
              }`}
            />

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold">{w.title}</h2>
                  {w.completedRequired && <span className="text-xs font-bold text-emerald-500">Đã hoàn thành bắt buộc</span>}
                  {!w.isUnlocked && (
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded bg-slate-500/20 text-slate-400">
                      <Lock className="w-3 h-3" /> Giáo viên đang khóa
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">{w.goal}</p>
                <p className="text-xs text-[#2396AE] mt-0.5">{w.theorySummary}</p>
              </div>

              <div className="text-right shrink-0">
                <div className="text-sm font-bold text-[#2396AE] dark:text-[#2396AE]">
                  {w.requiredSolved}/{w.requiredTotal} bài bắt buộc ({w.progressPercent}%)
                </div>
                {w.weekendContest && w.isUnlocked && (
                  <Link
                    to={`/contests/${w.weekendContest.slug}`}
                    className="inline-block mt-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/25"
                  >
                    {w.weekendContest.title}
                  </Link>
                )}
              </div>
            </div>

            {w.isUnlocked && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-xs font-bold uppercase text-slate-500 mb-2">
                    Bài tập bắt buộc ({w.requiredProblems.length} bài)
                  </div>
                  <div className="space-y-1.5">
                    {w.requiredProblems.map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-xs py-1">
                        <Link to={`/problems/${p.slug}`} className="flex items-center gap-1.5 hover:text-[#2396AE] truncate pr-2">
                          {p.my_ac ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <span className="w-3.5 h-3.5 rounded-full border border-slate-400 shrink-0" />
                          )}
                          <span className="font-mono text-slate-400">{p.code}</span>
                          <span className="truncate font-medium">{p.title}</span>
                        </Link>
                        <DifficultyStars level={p.difficulty} />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold uppercase text-purple-500 mb-2">
                    Bài tập nâng cao ({w.advancedProblems.length} bài)
                  </div>
                  <div className="space-y-1.5">
                    {w.advancedProblems.map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-xs py-1">
                        <Link to={`/problems/${p.slug}`} className="flex items-center gap-1.5 hover:text-[#2396AE] truncate pr-2">
                          {p.my_ac ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <span className="w-3.5 h-3.5 rounded-full border border-purple-400/50 shrink-0" />
                          )}
                          <span className="font-mono text-slate-400">{p.code}</span>
                          <span className="truncate font-medium">{p.title}</span>
                        </Link>
                        <DifficultyStars level={p.difficulty} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
