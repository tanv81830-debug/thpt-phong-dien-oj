import React, { useEffect, useState } from 'react';
import {
  Users, BarChart3, FileCode2, Trophy, Bell, Database, Plus, Download, Upload, Copy, Image as ImageIcon,
  Lock, Unlock, RefreshCw, Trash2, CheckCircle2, AlertTriangle, Send
} from 'lucide-react';
import { apiFetch, downloadWithAuth } from '../api';
import MarkdownMath, { DifficultyStars, VerdictBadge } from '../components/MarkdownMath';
import { ActivityHeatmap, TopicRadarChart, downloadCredentialCardPng } from '../components/Charts';

export function AdminPortalPage() {
  const [tab, setTab] = useState('progress'); // progress | students | problems | contests | zalo | backups

  const tabs = [
    { id: 'progress', label: 'Tiến độ', icon: BarChart3 },
    { id: 'students', label: 'Học sinh', icon: Users },
    { id: 'problems', label: 'Bài tập', icon: FileCode2 },
    { id: 'contests', label: 'Kỳ thi', icon: Trophy },
    { id: 'zalo', label: 'Zalo', icon: Bell },
    { id: 'backups', label: 'Sao lưu', icon: Database },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#BEDEFF] pb-2.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-[#3EBED8] text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-[#BEDEFF] hover:bg-[#BEDEFF]/30 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'progress' && <AdminProgressTab />}
      {tab === 'students' && <AdminStudentsTab />}
      {tab === 'problems' && <AdminProblemsTab />}
      {tab === 'contests' && <AdminContestsTab />}
      {tab === 'zalo' && <AdminZaloTab />}
      {tab === 'backups' && <AdminBackupsTab />}
    </div>
  );
}

// =========================================================================
// TAB 1: CLASS PROGRESS MATRIX & INDIVIDUAL STUDENT INSPECTOR
// =========================================================================
function AdminProgressTab() {
  const [data, setData] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [subModal, setSubModal] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  const loadOverview = async () => {
    const d = await apiFetch('/api/admin/progress/overview');
    setData(d);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const inspectStudent = async (id) => {
    const d = await apiFetch(`/api/admin/progress/student/${id}`);
    setSelectedStudent(d);
    setNoteDraft(d.student.teacher_note || '');
  };

  const toggleWeekLock = async (studentId, weekNumber, nextUnlocked) => {
    await apiFetch(`/api/admin/progress/student/${studentId}/week-lock`, {
      method: 'POST',
      body: JSON.stringify({ weekNumber, isUnlocked: nextUnlocked }),
    });
    inspectStudent(studentId);
  };

  const saveTeacherNote = async () => {
    if (!selectedStudent) return;
    await apiFetch(`/api/admin/students/${selectedStudent.student.id}`, {
      method: 'PUT',
      body: JSON.stringify({ teacherNote: noteDraft }),
    });
    alert('Đã lưu nhận xét cho học sinh!');
  };

  const openSubCode = async (subId) => {
    const d = await apiFetch(`/api/submissions/${subId}`);
    setSubModal(d.submission);
  };

  if (!data) return <div className="text-xs text-slate-500">Đang tải bảng tổng quan tiến độ đội tuyển...</div>;

  const cellColor = (c) => {
    if (c === 'green') return 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
    if (c === 'red') return 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30';
    if (c === 'yellow') return 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30';
    return 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700';
  };

  return (
    <div className="space-y-6">
      {data.alerts?.length > 0 && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1.5">
          <div className="font-bold text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>Cảnh báo tiến độ học sinh cần đôn đốc ({data.alerts.length}):</span>
          </div>
          {data.alerts.map((al) => (
            <div key={al.studentId} className="text-xs text-slate-700 dark:text-slate-300">
              • <strong>{al.fullName}</strong> (@{al.username}):{' '}
              {al.neverSubmitted
                ? 'Chưa nộp bài nào'
                : al.daysInactive >= 3
                ? `Không nộp bài ${al.daysInactive} ngày gần đây`
                : ''}{' '}
              {al.behindSchedule ? '· Chậm hoàn thành tuần trước' : ''}
            </div>
          ))}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-base">Ma trận tiến độ cả lớp theo 8 Tuần (% bài bắt buộc đã AC)</h2>
            <p className="text-xs text-slate-500">Bấm vào một học sinh để xem biểu đồ Radar dạng bài yếu, Heatmap, Lịch sử code và Mở khóa tuần.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => downloadWithAuth('/api/admin/progress/export', 'bao-cao-tien-do-doi-tuyen.xlsx')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Xuất Excel
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
            >
              In / Lưu PDF
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-800/70">
              <tr>
                <th className="py-2.5 px-3">Học sinh</th>
                <th className="py-2.5 px-2 text-center">Tổng AC</th>
                {data.weeks.map((w) => (
                  <th key={w.week_number} className="py-2.5 px-2 text-center">Tuần {w.week_number}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.matrix.map((st) => (
                <tr
                  key={st.id}
                  onClick={() => inspectStudent(st.id)}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                >
                  <td className="py-3 px-3">
                    <div className="font-bold">{st.full_name}</div>
                    <div className="text-[11px] text-slate-500">@{st.username} · Đang ở Tuần {st.current_week}</div>
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-[#2396AE]">{st.total_ac}</td>
                  {st.weekCells.map((c) => (
                    <td key={c.weekNumber} className="py-3 px-1.5 text-center">
                      <span className={`inline-block w-full py-1 px-1.5 rounded-lg border font-mono font-bold text-[11px] ${cellColor(c.color)}`}>
                        {c.percent}% ({c.solved}/{c.total})
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedStudent && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-[#3EBED8]/40 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold">
                Hồ sơ chi tiết: {selectedStudent.student.full_name} (@{selectedStudent.student.username})
              </h3>
              <p className="text-xs text-slate-500">
                Đăng nhập gần nhất: {selectedStudent.student.last_login_at ? new Date(selectedStudent.student.last_login_at).toLocaleString('vi-VN') : 'Chưa đăng nhập'} · Tổng thời gian hoạt động: {Math.round((selectedStudent.student.active_seconds || 0) / 60)} phút
              </p>
            </div>
            <button onClick={() => setSelectedStudent(null)} className="text-xs text-slate-500 hover:text-rose-500">Đóng chi tiết </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div>
              <div className="font-bold text-xs mb-2">Biểu đồ Radar tỉ lệ AC theo dạng</div>
              <TopicRadarChart items={selectedStudent.topicRadar} />
            </div>
            <div className="lg:col-span-2 space-y-4">
              <div>
                <div className="font-bold text-xs mb-2">Heatmap ngày luyện tập</div>
                <ActivityHeatmap data={selectedStudent.heatmap} />
              </div>
              <div>
                <div className="font-bold text-xs mb-1">Nhận xét của Giáo viên gửi tới Dashboard học sinh</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Ví dụ: Em cần ôn kỹ thêm Quy hoạch động Cái túi ở Tuần 5..."
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                  <button onClick={saveTeacherNote} className="px-4 py-2 rounded-lg bg-[#3EBED8] text-white text-xs font-semibold">
                    Lưu nhận xét
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Per-week unlock/lock + problem status */}
          <div>
            <h4 className="font-bold text-sm mb-2">Quản lý Khóa / Mở khóa từng tuần cho học sinh này</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {selectedStudent.weeksDetail.map((w) => (
                <div key={w.weekNumber} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{w.title}</span>
                    <button
                      onClick={() => toggleWeekLock(selectedStudent.student.id, w.weekNumber, !w.isUnlocked)}
                      className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 ${
                        w.isUnlocked ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/20 text-slate-400'
                      }`}
                    >
                      {w.isUnlocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {w.isUnlocked ? 'Đang mở' : 'Đang khóa'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {w.problems.map((p) => (
                      <span
                        key={p.id}
                        title={p.title}
                        className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${
                          p.is_ac
                            ? 'bg-emerald-500/20 text-emerald-500'
                            : p.has_wrong
                            ? 'bg-rose-500/20 text-rose-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {p.code}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Student Recent Submissions */}
          <div>
            <h4 className="font-bold text-sm mb-2">Lịch sử nộp bài gần đây (Bấm để xem code & kết quả từng test)</h4>
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {selectedStudent.recentSubmissions.map((s) => (
                <div
                  key={s.id}
                  onClick={() => openSubCode(s.id)}
                  className="py-2 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <VerdictBadge verdict={s.verdict} />
                    <span className="font-semibold">{s.problem_code} – {s.problem_title}</span>
                  </div>
                  <span className="font-mono text-slate-500">
                    {s.score}/{s.max_score}đ · {s.language} · {new Date(s.created_at).toLocaleString('vi-VN')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setSubModal(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center">
              <div className="font-bold">Bài nộp #{subModal.id} của {subModal.fullName} ({subModal.verdict})</div>
              <button onClick={() => setSubModal(null)} className="text-xs text-rose-500">Đóng </button>
            </div>
            <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto">{subModal.sourceCode}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// TAB 2: STUDENT ACCOUNT CREATION, CREDENTIAL CARD, EXCEL IMPORT/EXPORT
// =========================================================================
function AdminStudentsTab() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState({ fullName: '', username: '', password: '', classId: 1, dailyQuota: 5, currentWeek: 1 });
  const [card, setCard] = useState(null);
  const [err, setErr] = useState('');

  const load = async () => {
    const [d1, d2] = await Promise.all([apiFetch('/api/admin/students'), apiFetch('/api/admin/classes')]);
    setStudents(d1.students || []);
    setClasses(d2.classes || []);
  };

  useEffect(() => {
    load();
  }, []);

  const genRandomPass = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
    setForm({ ...form, password: s });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const d = await apiFetch('/api/admin/students', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setCard(d.credentialCard);
      setForm({ fullName: '', username: '', password: '', classId: 1, dailyQuota: 5, currentWeek: 1 });
      load();
    } catch (error) {
      setErr(error.message);
    }
  };

  const handleBulkUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const d = await apiFetch('/api/admin/students/bulk', { method: 'POST', body: fd });
      alert(`Đã tạo thành công ${d.createdCount} tài khoản!${d.errors?.length ? '\nLỗi: ' + d.errors.join('; ') : ''}`);
      load();
    } catch (error) {
      alert(error.message);
    }
  };

  const toggleLock = async (st) => {
    await apiFetch(`/api/admin/students/${st.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isLocked: !st.is_locked }),
    });
    load();
  };

  const resetPass = async (st) => {
    const d = await apiFetch(`/api/admin/students/${st.id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    setCard(d.credentialCard);
  };

  const updateWeekOrQuota = async (st, field, val) => {
    await apiFetch(`/api/admin/students/${st.id}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: Number(val) }),
    });
    load();
  };

  const removeStudent = async (st) => {
    if (!confirm(`Xóa vĩnh viễn tài khoản ${st.full_name}?`)) return;
    await apiFetch(`/api/admin/students/${st.id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-6">
      {/* Create Form */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base">+ Tạo tài khoản học sinh mới (Chỉ Giáo viên Admin có quyền cấp)</h2>
          <div className="flex items-center gap-2">
            <label className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold cursor-pointer flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Nhập hàng loạt CSV/Excel
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkUpload} className="hidden" />
            </label>
            <button
              onClick={() => downloadWithAuth('/api/admin/students/export', 'danh-sach-tai-khoan-hoc-sinh.xlsx')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Xuất Excel danh sách
            </button>
          </div>
        </div>

        {err && <div className="p-3 rounded-lg bg-rose-500/15 text-rose-500 text-xs">{err}</div>}

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <input
            required
            placeholder="Họ và tên học sinh"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
          <input
            required
            placeholder="Username (vd: hs_khang)"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
          />
          <div className="flex gap-1">
            <input
              placeholder="Mật khẩu (≥6 ký tự)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
            />
            <button type="button" onClick={genRandomPass} title="Tự sinh mật khẩu" className="px-2 rounded-lg bg-slate-200 dark:bg-slate-800">
              </button>
          </div>
          <select
            value={form.classId}
            onChange={(e) => setForm({ ...form, classId: Number(e.target.value) })}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            max="30"
            value={form.dailyQuota}
            onChange={(e) => setForm({ ...form, dailyQuota: e.target.value })}
            title="Chỉ tiêu bài/ngày"
            placeholder="Chỉ tiêu/ngày"
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#3EBED8] hover:bg-[#3EBED8] text-white font-bold flex items-center justify-center gap-1">
            <Plus className="w-4 h-4" /> Tạo tài khoản
          </button>
        </form>

        {card && (
          <div className="p-4 rounded-xl bg-[#3EBED8] text-[#3EBED8] border border-[#3EBED8]/40 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 text-xs font-mono">
              <div className="font-sans font-bold text-sm text-white">Thẻ thông tin đăng nhập (Gửi qua Zalo cho học sinh)</div>
              <div>Họ tên: <strong>{card.fullName}</strong></div>
              <div>Link web: <strong>{card.loginUrl}</strong></div>
              <div>Username: <strong>{card.username}</strong> · Mật khẩu: <strong className="text-amber-300">{card.password}</strong></div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    `THPT Phong Điền OJ\nHọc sinh: ${card.fullName}\nLink: ${card.loginUrl}\nTài khoản: ${card.username}\nMật khẩu: ${card.password}`
                  );
                  alert('Đã copy thông tin đăng nhập!');
                }}
                className="px-3 py-2 rounded-lg bg-[#3EBED8] text-white text-xs font-semibold flex items-center gap-1"
              >
                <Copy className="w-3.5 h-3.5" /> Copy gửi Zalo
              </button>
              <button
                onClick={() => downloadCredentialCardPng(card)}
                className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"
              >
                <ImageIcon className="w-3.5 h-3.5" /> Tải ảnh thẻ PNG
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Students Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 dark:bg-slate-800/70">
            <tr>
              <th className="py-3 px-4">Họ tên & Username</th>
              <th className="py-3 px-3">Hôm nay / Chỉ tiêu</th>
              <th className="py-3 px-3">Tổng AC</th>
              <th className="py-3 px-3">Tuần hiện tại</th>
              <th className="py-3 px-3">Chỉ tiêu riêng</th>
              <th className="py-3 px-3">Trạng thái</th>
              <th className="py-3 px-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {students.map((st) => (
              <tr key={st.id}>
                <td className="py-3 px-4">
                  <div className="font-bold">{st.full_name}</div>
                  <div className="font-mono text-slate-400">@{st.username}</div>
                </td>
                <td className="py-3 px-3 font-mono font-bold">
                  <span className={st.ac_today >= st.effectiveQuota ? 'text-emerald-500' : 'text-amber-500'}>
                    {st.ac_today}/{st.effectiveQuota} bài
                  </span>
                </td>
                <td className="py-3 px-3 font-mono">{st.total_ac} AC ({st.total_subs} nộp)</td>
                <td className="py-3 px-3">
                  <select
                    value={st.current_week}
                    onChange={(e) => updateWeekOrQuota(st, 'currentWeek', e.target.value)}
                    className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
                      <option key={w} value={w}>Tuần {w}</option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-3">
                  <input
                    type="number"
                    min="1"
                    max="30"
                    defaultValue={st.effectiveQuota}
                    onBlur={(e) => updateWeekOrQuota(st, 'dailyQuota', e.target.value)}
                    className="w-16 px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-mono"
                  />
                </td>
                <td className="py-3 px-3">
                  {st.is_locked ? (
                    <span className="text-rose-500 font-bold">Đang khóa</span>
                  ) : (
                    <span className="text-emerald-500 font-bold">Hoạt động</span>
                  )}
                </td>
                <td className="py-3 px-3 text-right space-x-1">
                  <button onClick={() => toggleLock(st)} title="Khóa/Mở khóa" className="p-1.5 rounded bg-slate-100 dark:bg-slate-800">
                    {st.is_locked ? <Unlock className="w-3.5 h-3.5 text-emerald-500" /> : <Lock className="w-3.5 h-3.5 text-amber-500" />}
                  </button>
                  <button onClick={() => resetPass(st)} title="Reset mật khẩu" className="p-1.5 rounded bg-slate-100 dark:bg-slate-800">
                    <RefreshCw className="w-3.5 h-3.5 text-[#2396AE]" />
                  </button>
                  <button onClick={() => removeStudent(st)} title="Xóa" className="p-1.5 rounded bg-slate-100 dark:bg-slate-800">
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// =========================================================================
// TAB 3: PROBLEM AUTHORING, ZIP IMPORT/EXPORT, VERIFY & ASSIGNMENTS
// =========================================================================
function AdminProblemsTab() {
  const [problems, setProblems] = useState([]);
  const [topics, setTopics] = useState([]);
  const [students, setStudents] = useState([]);
  const [showEditor, setShowEditor] = useState(false);
  const [assignSelected, setAssignSelected] = useState([]);
  const [assignForm, setAssignForm] = useState({ userId: '', weekNumber: 1, dueAt: '', note: '', isRequired: true });
  const [verifyMsg, setVerifyMsg] = useState('');
  const [generatingSol, setGeneratingSol] = useState(false);

  const handleGenerateSolutions = async () => {
    if (!draft.statementMd?.trim()) return alert('Vui lòng nhập đề bài trước.');
    setGeneratingSol(true);
    try {
      const res = await apiFetch('/api/admin/problems/generate-solution', {
        method: 'POST',
        body: JSON.stringify({
          title: draft.title,
          statementMd: draft.statementMd,
          inputFormat: draft.inputFormat,
          outputFormat: draft.outputFormat,
          constraintsText: draft.constraintsText,
          ioMode: draft.ioMode,
          inputFile: draft.inputFile,
          outputFile: draft.outputFile,
        }),
      });
      setDraft((prev) => ({
        ...prev,
        solutionCpp: res.solutionCpp || prev.solutionCpp,
        solutionPy: res.solutionPy || prev.solutionPy,
      }));
      alert('Đã tự sinh lời giải chuẩn C++17 và Python 3!');
    } catch (err) {
      alert(err.message);
    } finally {
      setGeneratingSol(false);
    }
  };

  const emptyProb = {
    id: null,
    code: '',
    title: '',
    topicId: 1,
    difficulty: 2,
    statementMd: 'Mô tả bài toán hỗ trợ **Markdown** và công thức $a^2 + b^2 = c^2$.',
    inputFormat: 'Một dòng chứa hai số nguyên $a, b$.',
    outputFormat: 'Tổng $a + b$.',
    constraintsText: '1 ≤ a, b ≤ 10^9',
    timeLimitMs: 1000,
    memoryLimitMb: 256,
    ioMode: 'stdin',
    inputFile: '',
    outputFile: '',
    sourceName: 'Bài tự biên soạn – THPT Phong Điền',
    sourceUrl: '',
    attachmentUrl: '',
    solutionCpp: '#include <bits/stdc++.h>\nusing namespace std;\nint main(){ long long a,b; cin>>a>>b; cout<<a+b<<"\\n"; }',
    solutionPy: 'a, b = map(int, input().split())\nprint(a + b)\n',
    notifyZalo: true,
    samples: [{ input: '3 5', output: '8', explanation: '' }],
    testcases: [
      { test_index: 1, input: '3 5\n', output: '8\n', points: 50, subtask_id: 1 },
      { test_index: 2, input: '100 200\n', output: '300\n', points: 50, subtask_id: 1 },
    ],
  };
  const [draft, setDraft] = useState(emptyProb);

  const load = async () => {
    const [pData, tData, sData] = await Promise.all([
      apiFetch('/api/admin/problems'),
      apiFetch('/api/topics'),
      apiFetch('/api/admin/students'),
    ]);
    setProblems(pData.problems || []);
    setTopics(tData.topics || []);
    setStudents(sData.students || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleZipImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const d = await apiFetch('/api/admin/problems/import-zip', { method: 'POST', body: fd });
      alert(`Đã import ${d.importedCount} bài tập!${d.errors?.length ? '\nCảnh báo: ' + d.errors.join('\n') : ''}`);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAttachmentUpload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const fd = new FormData();
    fd.append('file', f);
    const d = await apiFetch('/api/admin/upload-attachment', { method: 'POST', body: fd });
    setDraft({ ...draft, attachmentUrl: d.url });
  };

  const saveDraftProblem = async () => {
    try {
      let pid = draft.id;
      if (pid) {
        await apiFetch(`/api/admin/problems/${pid}`, { method: 'PUT', body: JSON.stringify(draft) });
      } else {
        const res = await apiFetch('/api/admin/problems', { method: 'POST', body: JSON.stringify(draft) });
        pid = res.id;
        setDraft({ ...draft, id: pid });
      }
      setVerifyMsg('Đã lưu nháp đề bài! Hãy bấm "Chấm thử bằng lời giải chuẩn" để xác nhận AC 100% và Xuất bản.');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const autoGenerateOutputs = async () => {
    if (!draft.id) return alert('Hãy bấm "Lưu nháp" trước khi sinh output tự động.');
    const res = await apiFetch(`/api/admin/problems/${draft.id}/generate-outputs`, {
      method: 'POST',
      body: JSON.stringify({
        language: draft.solutionCpp ? 'cpp17' : 'python3',
        solutionCode: draft.solutionCpp || draft.solutionPy,
        inputs: draft.testcases.map((t) => t.input),
      }),
    });
    setDraft({ ...draft, testcases: res.testcases });
    setVerifyMsg(`Đã tự động chạy lời giải chuẩn sinh ${res.count} file .out thành công!`);
  };

  const verifyAndPublish = async () => {
    if (!draft.id) return alert('Hãy bấm "Lưu nháp" trước khi chấm thử.');
    setVerifyMsg('Đang chấm thử lời giải chuẩn trên toàn bộ bộ test...');
    const res = await apiFetch(`/api/admin/problems/${draft.id}/verify`, {
      method: 'POST',
      body: JSON.stringify({
        language: draft.solutionCpp ? 'cpp17' : 'python3',
        solutionCode: draft.solutionCpp || draft.solutionPy,
        autoPublish: true,
      }),
    });
    if (res.verified) {
      setVerifyMsg(`Lời giải chuẩn đạt AC (${res.result.passedTests}/${res.result.totalTests} test)! Đề bài đã được XUẤT BẢN.`);
      load();
    } else {
      setVerifyMsg(`Lời giải chuẩn chưa đạt AC (${res.result.verdict} - ${res.result.passedTests}/${res.result.totalTests}). Chưa thể xuất bản.`);
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (assignSelected.length === 0) return alert('Hãy tích chọn ít nhất 1 bài ở bảng dưới để giao!');
    await apiFetch('/api/admin/assignments', {
      method: 'POST',
      body: JSON.stringify({
        problemIds: assignSelected,
        userId: assignForm.userId || null,
        classId: assignForm.userId ? null : 1,
        weekNumber: assignForm.weekNumber,
        dueAt: assignForm.dueAt || null,
        note: assignForm.note,
        isRequired: assignForm.isRequired,
      }),
    });
    alert(`Đã giao ${assignSelected.length} bài tập thành công! Học sinh sẽ thấy huy hiệu "MỚI" trên Dashboard.`);
    setAssignSelected([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setDraft(emptyProb);
              setVerifyMsg('');
              setShowEditor(!showEditor);
            }}
            className="px-3.5 py-2 rounded-xl bg-[#3EBED8] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Soạn đề mới trên Web
          </button>

          <label className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold cursor-pointer flex items-center gap-1.5">
            <Upload className="w-4 h-4" /> Import đề từ .zip
            <input type="file" accept=".zip" onChange={handleZipImport} className="hidden" />
          </label>

          <button
            onClick={() => downloadWithAuth('/api/admin/problems-export-zip', 'kho-de-phongdien-oj-backup.zip')}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export toàn bộ kho đề (.zip)
          </button>
        </div>
        <span className="text-xs text-slate-500">Tổng số: <strong>{problems.length}</strong> bài</span>
      </div>

      {showEditor && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-[#3EBED8]/40 p-6 space-y-4 text-xs">
          <h3 className="text-base font-bold">Trình soạn Đề bài (Markdown + LaTeX + Bộ test + Kiểm chứng AC)</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              placeholder="Mã bài (VD: PD201)"
              value={draft.code}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
            />
            <input
              placeholder="Tiêu đề bài tập"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="md:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
            <select
              value={draft.difficulty}
              onChange={(e) => setDraft({ ...draft, difficulty: Number(e.target.value) })}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            >
              {[1, 2, 3, 4, 5].map((d) => (
                <option key={d} value={d}>{'⭐'.repeat(d)} (Mức {d})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <select
              value={draft.topicId || ''}
              onChange={(e) => setDraft({ ...draft, topicId: Number(e.target.value) })}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
            <input
              placeholder="Nguồn bài gốc (bắt buộc)"
              value={draft.sourceName}
              onChange={(e) => setDraft({ ...draft, sourceName: e.target.value })}
              className="md:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
            <input
              placeholder="Link bài gốc (nếu có)"
              value={draft.sourceUrl}
              onChange={(e) => setDraft({ ...draft, sourceUrl: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
            <select
              value={draft.ioMode}
              onChange={(e) => setDraft({ ...draft, ioMode: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            >
              <option value="stdin">Đọc/Ghi chuẩn (stdin/stdout)</option>
              <option value="file">Đọc/Ghi File (.INP / .OUT)</option>
            </select>
            {draft.ioMode === 'file' && (
              <>
                <input
                  placeholder="Tên file vào (VD: BAI.INP)"
                  value={draft.inputFile}
                  onChange={(e) => setDraft({ ...draft, inputFile: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
                <input
                  placeholder="Tên file ra (VD: BAI.OUT)"
                  value={draft.outputFile}
                  onChange={(e) => setDraft({ ...draft, outputFile: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
              </>
            )}
            <label className="px-3 py-2 rounded-lg bg-[#BEDEFF]/50 hover:bg-[#BEDEFF]/80 text-slate-900 font-medium cursor-pointer text-center">
              Đọc file đề (.docx / .txt / .md)
              <input
                type="file"
                accept=".docx,.txt,.md"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const fd = new FormData();
                  fd.append('file', file);
                  try {
                    const r = await apiFetch('/api/admin/problems/parse-file', { method: 'POST', body: fd });
                    setDraft((prev) => ({
                      ...prev,
                      title: prev.title || r.title || '',
                      statementMd: r.statementMd || prev.statementMd,
                    }));
                    alert('Đã đọc nội dung file đề vào khung soạn thảo!');
                  } catch (err) {
                    alert(err.message);
                  } finally {
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
            </label>
            <label className="px-3 py-2 rounded-lg bg-slate-100 cursor-pointer text-center">
              Đính kèm PDF/Ảnh đề scan {draft.attachmentUrl ? '' : ''}
              <input type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onChange={handleAttachmentUpload} className="hidden" />
            </label>
            {!draft.id && (
              <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.notifyZalo !== false}
                  onChange={(e) => setDraft({ ...draft, notifyZalo: e.target.checked })}
                />
                <span className="font-medium">Tự động báo bài mới lên Zalo Bot</span>
              </label>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="font-bold block mb-1">Nội dung đề bài (Markdown + KaTeX)</label>
              <textarea
                rows={6}
                value={draft.statementMd}
                onChange={(e) => setDraft({ ...draft, statementMd: e.target.value })}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Xem trước trực tiếp</label>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 min-h-[140px]">
                <MarkdownMath content={draft.statementMd} />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold">Lời giải chuẩn C++17 &amp; Python 3 (dùng để chấm thử trước khi Xuất bản)</label>
              <button
                type="button"
                onClick={handleGenerateSolutions}
                disabled={generatingSol}
                className="px-3 py-1.5 rounded-lg bg-[#3EBED8] hover:bg-[#2EAAC4] disabled:opacity-50 text-white font-semibold text-xs transition-colors"
              >
                {generatingSol ? 'Đang sinh lời giải...' : 'Tự sinh lời giải C++ & Python (AI)'}
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1">C++17</div>
                <textarea
                  rows={6}
                  value={draft.solutionCpp}
                  onChange={(e) => setDraft({ ...draft, solutionCpp: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs"
                />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1">Python 3</div>
                <textarea
                  rows={6}
                  value={draft.solutionPy}
                  onChange={(e) => setDraft({ ...draft, solutionPy: e.target.value })}
                  className="w-full p-3 rounded-xl bg-slate-950 text-slate-100 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          {/* Testcases list */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold">Danh sách Test ({draft.testcases.length} test)</span>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    testcases: [...draft.testcases, { test_index: draft.testcases.length + 1, input: '', output: '', points: 10 }],
                  })
                }
                className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 font-semibold"
              >
                + Thêm Test
              </button>
            </div>
            {draft.testcases.map((tc, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <textarea
                  rows={2}
                  placeholder={`Test #${idx + 1} Input`}
                  value={tc.input}
                  onChange={(e) => {
                    const next = [...draft.testcases];
                    next[idx] = { ...next[idx], input: e.target.value };
                    setDraft({ ...draft, testcases: next });
                  }}
                  className="p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
                <textarea
                  rows={2}
                  placeholder={`Test #${idx + 1} Output (có thể bấm Sinh output tự động)`}
                  value={tc.output}
                  onChange={(e) => {
                    const next = [...draft.testcases];
                    next[idx] = { ...next[idx], output: e.target.value };
                    setDraft({ ...draft, testcases: next });
                  }}
                  className="p-2 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
                />
              </div>
            ))}
          </div>

          {verifyMsg && <div className="p-3 rounded-xl bg-[#3EBED8]/15 text-[#2396AE] font-semibold">{verifyMsg}</div>}

          <div className="flex flex-wrap gap-2 pt-2">
            <button onClick={saveDraftProblem} className="px-4 py-2 rounded-xl bg-slate-700 text-white font-bold">
              1. Lưu Nháp
            </button>
            <button onClick={autoGenerateOutputs} className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold">
              2. Sinh Output tự động từ Lời giải chuẩn
            </button>
            <button onClick={verifyAndPublish} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">
              3. Chấm thử bằng Lời giải chuẩn & Xuất bản
            </button>
          </div>
        </div>
      )}

      {/* Quick Assignment Bar */}
      <form onSubmit={handleAssignSubmit} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center gap-3 text-xs">
        <span className="font-bold">Giao bài ({assignSelected.length} bài đã chọn):</span>
        <select
          value={assignForm.userId}
          onChange={(e) => setAssignForm({ ...assignForm, userId: e.target.value })}
          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          <option value="">Cả đội tuyển THPT Phong Điền</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>Riêng: {s.full_name}</option>
          ))}
        </select>
        <select
          value={assignForm.weekNumber}
          onChange={(e) => setAssignForm({ ...assignForm, weekNumber: Number(e.target.value) })}
          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
            <option key={w} value={w}>Gắn vào Tuần {w}</option>
          ))}
        </select>
        <input
          type="datetime-local"
          value={assignForm.dueAt}
          onChange={(e) => setAssignForm({ ...assignForm, dueAt: e.target.value })}
          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800"
        />
        <input
          placeholder="Ghi chú giao bài..."
          value={assignForm.note}
          onChange={(e) => setAssignForm({ ...assignForm, note: e.target.value })}
          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 flex-1 min-w-[160px]"
        />
        <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#3EBED8] text-white font-bold">
          Giao ngay
        </button>
      </form>

      {/* Problem Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto max-h-[520px] overflow-y-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 dark:bg-slate-800 sticky top-0">
            <tr>
              <th className="py-2.5 px-3 w-8">Chọn</th>
              <th className="py-2.5 px-3">Mã</th>
              <th className="py-2.5 px-3">Tên bài</th>
              <th className="py-2.5 px-3">Độ khó</th>
              <th className="py-2.5 px-3">Số test</th>
              <th className="py-2.5 px-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {problems.map((p) => (
              <tr key={p.id}>
                <td className="py-2 px-3">
                  <input
                    type="checkbox"
                    checked={assignSelected.includes(p.id)}
                    onChange={(e) =>
                      setAssignSelected(
                        e.target.checked ? [...assignSelected, p.id] : assignSelected.filter((x) => x !== p.id)
                      )
                    }
                  />
                </td>
                <td className="py-2 px-3 font-mono font-bold">{p.code}</td>
                <td className="py-2 px-3 font-semibold">{p.title}</td>
                <td className="py-2 px-3"><DifficultyStars level={p.difficulty} /></td>
                <td className="py-2 px-3 font-mono">{p.testcase_count} test</td>
                <td className="py-2 px-3">
                  <span className={`px-2 py-0.5 rounded font-bold ${p.status === 'published' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}`}>
                    {p.status === 'published' ? 'Đã xuất bản' : 'Nháp'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// =========================================================================
// TAB 4: CONTEST CREATOR
// =========================================================================
function AdminContestsTab() {
  const [contests, setContests] = useState([]);
  const [problems, setProblems] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    ruleType: 'OI',
    startTime: new Date().toISOString().slice(0, 16),
    endTime: new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 16),
    durationMinutes: 180,
    freezeMinutesBeforeEnd: 60,
    selectedIds: [],
  });

  const load = async () => {
    const [cData, pData] = await Promise.all([apiFetch('/api/contests'), apiFetch('/api/admin/problems')]);
    setContests(cData.contests || []);
    setProblems(pData.problems || []);
  };

  useEffect(() => {
    load();
  }, []);

  const createContest = async (e) => {
    e.preventDefault();
    if (form.selectedIds.length === 0) return alert('Hãy chọn ít nhất 1 bài tập cho kỳ thi.');
    await apiFetch('/api/admin/contests', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        problems: form.selectedIds.map((id, i) => ({ problemId: id, label: String.fromCharCode(65 + i), maxPoints: 100 })),
      }),
    });
    alert('Đã tạo kỳ thi mới!');
    setForm({ ...form, title: '', selectedIds: [] });
    load();
  };

  return (
    <div className="space-y-6 text-xs">
      <form onSubmit={createContest} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h3 className="font-bold text-base">+ Tạo Kỳ thi / Kiểm tra mới (ICPC hoặc OI)</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            required
            placeholder="Tên kỳ thi (VD: Thi thử HSG Tỉnh lần 2)"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="md:col-span-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
          <select
            value={form.ruleType}
            onChange={(e) => setForm({ ...form, ruleType: e.target.value })}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          >
            <option value="OI">Thể thức OI (Cộng điểm từng test)</option>
            <option value="ICPC">Thể thức ICPC (Số bài AC + Penalty 20p)</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Thời gian bắt đầu</label>
            <input
              type="datetime-local"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Thời gian kết thúc</label>
            <input
              type="datetime-local"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-500 mb-1">Đóng băng BXH trước khi kết thúc (phút)</label>
            <input
              type="number"
              value={form.freezeMinutesBeforeEnd}
              onChange={(e) => setForm({ ...form, freezeMinutesBeforeEnd: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
          </div>
        </div>

        <div>
          <label className="font-bold block mb-1">Chọn các bài đưa vào đề thi ({form.selectedIds.length} bài)</label>
          <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            {problems.map((p) => (
              <label key={p.id} className="flex items-center gap-1.5 truncate cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.selectedIds.includes(p.id)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      selectedIds: e.target.checked ? [...form.selectedIds, p.id] : form.selectedIds.filter((x) => x !== p.id),
                    })
                  }
                />
                <span className="font-mono text-[#2396AE]">{p.code}</span>
                <span className="truncate">{p.title}</span>
              </label>
            ))}
          </div>
        </div>

        <button type="submit" className="px-4 py-2 rounded-xl bg-[#3EBED8] text-white font-bold">
          Tạo Kỳ thi
        </button>
      </form>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-2">
        <h3 className="font-bold text-sm">Các kỳ thi hiện có ({contests.length})</h3>
        {contests.map((c) => (
          <div key={c.id} className="py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <span className="font-bold">{c.title}</span> ({c.rule_type} · {c.problem_count} bài)
            </div>
            <button
              onClick={async () => {
                if (!confirm('Xóa kỳ thi này?')) return;
                await apiFetch(`/api/admin/contests/${c.id}`, { method: 'DELETE' });
                load();
              }}
              className="text-rose-500 hover:underline"
            >
              Xóa
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// TAB 5: ZALO / RECIPIENTS MANAGEMENT, TEACHER_JOIN_CODE, LOCKED LIST & LOGS
// =========================================================================
function AdminZaloTab() {
  const [data, setData] = useState(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [showJoinCode, setShowJoinCode] = useState(false);
  const [holidayForm, setHolidayForm] = useState({ dateVn: '', title: '' });
  const [manualRec, setManualRec] = useState({ name: '', chatId: '', type: 'PRIVATE' });
  const [sendingTest, setSendingTest] = useState(false);
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const sendBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastMsg.trim()) return;
    setSendingBroadcast(true);
    try {
      const res = await apiFetch('/api/admin/notifications/broadcast', {
        method: 'POST',
        body: JSON.stringify({ message: broadcastMsg.trim() }),
      });
      const okCnt = (res.results || []).filter((x) => x.ok).length;
      alert(`Đã gửi thông báo tới ${res.results.length} người/nhóm nhận (Thành công: ${okCnt}).`);
      setBroadcastMsg('');
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSendingBroadcast(false);
    }
  };

  const load = async () => {
    const d = await apiFetch('/api/admin/notifications/settings');
    setData(d);
    setJoinCodeInput(d.effectiveJoinCode || '');
  };

  useEffect(() => {
    load();
  }, []);

  const saveSettings = async (patch) => {
    try {
      await apiFetch('/api/admin/notifications/settings', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveJoinCode = async (e) => {
    e.preventDefault();
    if (joinCodeInput.trim().length < 6) {
      return alert('Mã đăng ký TEACHER_JOIN_CODE phải có tối thiểu 6 ký tự!');
    }
    await saveSettings({ teacher_join_code: joinCodeInput.trim() });
    alert('Đã cập nhật mã TEACHER_JOIN_CODE mới! Các giáo viên/nhóm đã đăng ký trước đó vẫn giữ nguyên quyền nhận tin.');
  };

  const sendTestZalo = async (recipientId = null) => {
    setSendingTest(true);
    try {
      const res = await apiFetch('/api/admin/notifications/test-send', {
        method: 'POST',
        body: JSON.stringify(recipientId ? { recipientId } : {}),
      });
      const okCnt = res.results.filter((r) => r.ok).length;
      alert(`Đã gửi thử tới ${res.results.length} người/nhóm nhận (Thành công: ${okCnt}).`);
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSendingTest(false);
    }
  };

  const updateRecipient = async (id, body) => {
    await apiFetch(`/api/admin/notifications/recipients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
    load();
  };

  const deleteRecipient = async (id, name) => {
    if (!confirm(`Xóa "${name}" khỏi danh sách người nhận?`)) return;
    await apiFetch(`/api/admin/notifications/recipients/${id}`, { method: 'DELETE' });
    load();
  };

  const unlockChatId = async (chatId) => {
    await apiFetch(`/api/admin/notifications/locked/${encodeURIComponent(chatId)}/unlock`, { method: 'POST' });
    load();
  };

  const addManualRecipient = async (e) => {
    e.preventDefault();
    await apiFetch('/api/admin/notifications/recipients', {
      method: 'POST',
      body: JSON.stringify(manualRec),
    });
    setManualRec({ name: '', chatId: '', type: 'PRIVATE' });
    load();
  };

  const addHoliday = async (e) => {
    e.preventDefault();
    await apiFetch('/api/admin/notifications/holidays', {
      method: 'POST',
      body: JSON.stringify(holidayForm),
    });
    setHolidayForm({ dateVn: '', title: '' });
    load();
  };

  if (!data) return <div className="text-xs text-slate-500">Đang tải cấu hình Zalo Bot...</div>;

  const createdByLabel = (cb) => {
    if (cb === 'self') return 'Tự đăng ký (/dangky)';
    if (cb === 'env') return 'Mặc định (.env)';
    return 'Admin thêm';
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. TEACHER_JOIN_CODE Self-Registration Config */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base">Mã Giáo viên tự đăng ký (TEACHER_JOIN_CODE)</h3>
            <span className="px-2 py-0.5 rounded bg-[#3EBED8]/15 text-[#2396AE] font-mono text-[10px]">
              Nguồn ưu tiên: {data.joinCodeSource === 'database' ? 'Database (Web)' : '.env'}
            </span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            Giáo viên bồi dưỡng tự kết nối với <strong>"{data.botName}"</strong> mà không cần Admin thao tác:
            <br />• Chat riêng với bot: <code className="text-[#2396AE] font-bold">/dangky &lt;mã&gt; &lt;họ tên&gt;</code>
            <br />• Thêm bot vào nhóm Zalo giáo viên rồi nhắn: <code className="text-[#2396AE] font-bold">/dangkynhom &lt;mã&gt;</code>
            <br />• Đổi mã mới không ảnh hưởng các giáo viên/nhóm đã đăng ký trước đó. Nhập sai 5 lần tự khóa 24 giờ.
          </p>

          <form onSubmit={handleSaveJoinCode} className="flex flex-wrap items-center gap-2">
            <input
              type={showJoinCode ? 'text' : 'password'}
              minLength={6}
              required
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              placeholder="Nhập mã bí mật (≥ 6 ký tự)"
              className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
            />
            <button
              type="button"
              onClick={() => setShowJoinCode(!showJoinCode)}
              className="px-3 py-2 rounded-lg bg-slate-200 dark:bg-slate-800 font-semibold"
            >
              {showJoinCode ? 'Ẩn mã' : 'Hiện mã'}
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(joinCodeInput);
                alert('Đã copy mã TEACHER_JOIN_CODE!');
              }}
              className="px-3 py-2 rounded-lg bg-slate-200 dark:bg-slate-800 font-semibold flex items-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" /> Copy
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#3EBED8] text-white font-bold">
              Đổi mã
            </button>
          </form>
        </div>

        {/* 2. Quota & Schedule Settings */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="font-bold text-base">Cấu hình Chỉ tiêu hàng ngày & Giờ báo Zalo</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">Chỉ tiêu mặc định (bài AC mới/ngày)</label>
              <input
                type="number"
                defaultValue={data.settings.daily_quota || '5'}
                onBlur={(e) => saveSettings({ daily_quota: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Giờ gửi báo cáo Zalo tự động</label>
              <input
                type="time"
                defaultValue={data.settings.report_time || '22:00'}
                onBlur={(e) => saveSettings({ report_time: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Số Zalo Giáo viên mặc định</label>
              <input
                type="text"
                defaultValue={data.settings.teacher_zalo_phone || '0793723943'}
                onBlur={(e) => saveSettings({ teacher_zalo_phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Khóa độ khó ⭐ (cần AC ≥70% mức trước)</label>
              <select
                value={data.settings.difficulty_gate_enabled || '1'}
                onChange={(e) => saveSettings({ difficulty_gate_enabled: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                <option value="1">Bật (Khuyến nghị)</option>
                <option value="0">Tắt (Mở tự do mọi mức ⭐)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <span className="text-slate-500">
              Token Bot:{' '}
              <strong className={data.hasBotToken ? 'text-emerald-500' : 'text-rose-500'}>
                {data.hasBotToken ? 'Đã kết nối (.env)' : 'Chưa cấu hình'}
              </strong>
            </span>
            <button
              onClick={() => sendTestZalo(null)}
              disabled={sendingTest}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> {sendingTest ? 'Đang gửi...' : 'Gửi thử tới TẤT CẢ'}
            </button>
          </div>
        </div>
      </div>

      {/* 2.5. Custom Teacher Broadcast to Zalo Bot */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200/80 dark:border-slate-800 p-5 space-y-3 shadow-sm">
        <h3 className="font-bold text-base">Soạn &amp; gửi thông báo qua Zalo Bot</h3>
        <p className="text-xs text-slate-500">
          Gửi thông báo trực tiếp tới toàn bộ giáo viên và nhóm Zalo đang bật nhận tin.
        </p>
        <form onSubmit={sendBroadcast} className="space-y-3">
          <textarea
            rows={3}
            required
            value={broadcastMsg}
            onChange={(e) => setBroadcastMsg(e.target.value)}
            placeholder="Nhập nội dung thông báo (ví dụ: Lịch thi thử tối nay lúc 19:30, các em chuẩn bị...)"
            className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:border-slate-900 dark:focus:border-amber-400"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sendingBroadcast || !broadcastMsg.trim()}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-slate-950 disabled:opacity-50 text-[#FFFF99] font-semibold flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              {sendingBroadcast ? 'Đang gửi...' : 'Gửi thông báo tới tất cả'}
            </button>
          </div>
        </form>
      </div>

      {/* 3. Recipients Table (Name, Type PRIVATE/GROUP, Registration Method, Date, Status, Actions) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base">Danh sách Người & Nhóm nhận báo cáo Zalo ({data.recipients.length})</h3>
          <form onSubmit={addManualRecipient} className="flex flex-wrap items-center gap-2">
            <input
              required
              placeholder="Tên Giáo viên / Nhóm"
              value={manualRec.name}
              onChange={(e) => setManualRec({ ...manualRec, name: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            />
            <input
              required
              placeholder="chat_id Zalo"
              value={manualRec.chatId}
              onChange={(e) => setManualRec({ ...manualRec, chatId: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
            />
            <select
              value={manualRec.type}
              onChange={(e) => setManualRec({ ...manualRec, type: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
            >
              <option value="PRIVATE">Cá nhân</option>
              <option value="GROUP">Nhóm Zalo</option>
            </select>
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#3EBED8] text-white font-bold">
              + Thêm thủ công
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800/70">
              <tr>
                <th className="py-2.5 px-3">Tên người / Nhóm nhận</th>
                <th className="py-2.5 px-3">Loại</th>
                <th className="py-2.5 px-3">Cách đăng ký</th>
                <th className="py-2.5 px-3">Ngày đăng ký</th>
                <th className="py-2.5 px-3">Trạng thái</th>
                <th className="py-2.5 px-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recipients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">Chưa có người nhận nào.</td>
                </tr>
              ) : (
                data.recipients.map((r) => {
                  const isActive = Boolean(r.active && !r.is_blocked);
                  return (
                    <tr key={r.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-bold">{r.name}</div>
                        <div className="font-mono text-[10px] text-slate-400">chat_id: {r.chat_id}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded font-semibold ${r.type === 'GROUP' ? 'bg-purple-500/15 text-purple-500' : 'bg-sky-500/15 text-sky-500'}`}>
                          {r.type === 'GROUP' ? 'Nhóm Zalo' : 'Cá nhân'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {createdByLabel(r.created_by)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">
                        {r.created_at ? new Date(r.created_at).toLocaleString('vi-VN') : '-'}
                      </td>
                      <td className="py-2.5 px-3">
                        {r.is_blocked ? (
                          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-500 font-bold">Đã chặn</span>
                        ) : isActive ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-500 font-bold">Đang nhận tin</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 font-bold">Tạm dừng</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => sendTestZalo(r.id)}
                          disabled={sendingTest}
                          className="px-2.5 py-1 rounded bg-[#3EBED8]/15 text-[#2396AE] font-semibold hover:bg-[#3EBED8]/25"
                        >
                          Gửi thử
                        </button>
                        {!r.is_blocked && (
                          <button
                            onClick={() => updateRecipient(r.id, { active: !isActive })}
                            className="px-2.5 py-1 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold"
                          >
                            {isActive ? 'Tạm dừng' : 'Bật lại'}
                          </button>
                        )}
                        <button
                          onClick={() => updateRecipient(r.id, { isBlocked: !r.is_blocked, active: r.is_blocked ? 1 : 0 })}
                          className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 font-semibold"
                        >
                          {r.is_blocked ? 'Bỏ chặn' : 'Chặn'}
                        </button>
                        <button
                          onClick={() => deleteRecipient(r.id, r.name)}
                          className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-500 font-semibold"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Locked chat_ids due to wrong join code attempts */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h3 className="font-bold text-sm">Danh sách chat_id nhập sai mã đăng ký / đang bị khóa 24h</h3>
        {!data.lockedAttempts || data.lockedAttempts.length === 0 ? (
          <div className="text-slate-500">Không có chat_id nào đang bị khóa hoặc nhập sai mã.</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.lockedAttempts.map((att) => {
              const isLockedNow = att.locked_until && new Date(att.locked_until).getTime() > Date.now();
              return (
                <div key={att.chat_id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold">{att.chat_id}</span> — Sai <strong>{att.fail_count}</strong> lần
                    {isLockedNow ? (
                      <span className="ml-2 text-rose-500 font-semibold">
                        (Đang khóa đến {new Date(att.locked_until).toLocaleString('vi-VN')})
                      </span>
                    ) : (
                      <span className="ml-2 text-amber-500">(Chưa khóa)</span>
                    )}
                  </div>
                  <button
                    onClick={() => unlockChatId(att.chat_id)}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                  >
                    Mở khóa ngay
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Holidays Config */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h3 className="font-bold text-sm">Danh sách Ngày nghỉ (Lễ, Tết, Ngày thi — không tính phạt chỉ tiêu 5 bài/ngày)</h3>
        <form onSubmit={addHoliday} className="flex flex-wrap gap-2">
          <input
            type="date"
            required
            value={holidayForm.dateVn}
            onChange={(e) => setHolidayForm({ ...holidayForm, dateVn: e.target.value })}
            className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
          />
          <input
            type="text"
            required
            placeholder="Tên ngày nghỉ (VD: Nghỉ Tết Nguyên Đán)"
            value={holidayForm.title}
            onChange={(e) => setHolidayForm({ ...holidayForm, title: e.target.value })}
            className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 flex-1"
          />
          <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#3EBED8] text-white font-bold">+ Thêm ngày nghỉ</button>
        </form>
        <div className="flex flex-wrap gap-2">
          {data.holidays.map((h) => (
            <span key={h.id} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center gap-2">
              <strong className="font-mono">{h.date_vn}</strong>: {h.title}
              <button
                onClick={async () => {
                  await apiFetch(`/api/admin/notifications/holidays/${h.id}`, { method: 'DELETE' });
                  load();
                }}
                className="text-rose-500 font-bold"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* 6. Notification History Logs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h3 className="font-bold text-sm">Lịch sử gửi thông báo Zalo</h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
          {data.logs.length === 0 ? (
            <div className="text-slate-500 py-4">Chưa có lịch sử gửi tin nào.</div>
          ) : (
            data.logs.map((lg) => (
              <div key={lg.id} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded font-bold ${lg.status === 'success' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
                      {lg.status === 'success' ? 'THÀNH CÔNG' : 'THẤT BẠI'}
                    </span>
                    <span className="font-semibold">{lg.recipient_name}</span>
                    <span className="text-slate-400">{new Date(lg.created_at).toLocaleString('vi-VN')}</span>
                  </div>
                  <pre className="text-[11px] font-mono text-slate-600 dark:text-slate-300 whitespace-pre-wrap bg-slate-50 dark:bg-slate-950 p-2 rounded">
                    {lg.content}
                  </pre>
                  {lg.error_message && <div className="text-rose-500">Lỗi: {lg.error_message}</div>}
                </div>
                <button
                  onClick={async () => {
                    await apiFetch(`/api/admin/notifications/logs/${lg.id}/resend`, { method: 'POST' });
                    load();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 font-semibold shrink-0"
                >
                  Gửi lại
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// TAB 6: SQLITE AUTO-BACKUP (14 DAYS RETENTION)
// =========================================================================
function AdminBackupsTab() {
  const [backups, setBackups] = useState([]);

  const load = async () => {
    const d = await apiFetch('/api/admin/backups');
    setBackups(d.backups || []);
  };

  useEffect(() => {
    load();
  }, []);

  const triggerNow = async () => {
    await apiFetch('/api/admin/backups/run', { method: 'POST' });
    load();
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-base">Sao lưu tự động Cơ sở dữ liệu SQLite</h3>
          <p className="text-slate-500">Hệ thống tự động sao lưu lúc 02:00 sáng hàng ngày và giữ lại 14 bản gần nhất trong thư mục <code>backups/</code>.</p>
        </div>
        <button onClick={triggerNow} className="px-4 py-2 rounded-xl bg-[#3EBED8] text-white font-bold">
          Sao lưu ngay lập tức
        </button>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {backups.map((b) => (
          <div key={b.name} className="py-2.5 flex items-center justify-between font-mono">
            <span>{b.name}</span>
            <span className="text-slate-500">{(b.sizeBytes / 1024).toFixed(1)} KB · {new Date(b.createdAt).toLocaleString('vi-VN')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
