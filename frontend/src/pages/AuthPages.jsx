import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, User, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, setToken } from '../api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirectTo = params.get('redirect') || '/';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const u = await login(username, password);
      if (u.mustChangePassword) {
        navigate('/change-password?first=1');
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-4">
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl p-8 text-slate-100">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center font-mono text-xl font-extrabold text-white shadow-lg mb-3">
            PĐ
          </div>
          <h1 className="text-xl font-bold">Hệ thống Luyện thi Tin học</h1>
          <p className="text-xs text-indigo-300 mt-1">Đội tuyển HSG Tin học · Tin học trẻ · ICPC — THPT Phong Điền</p>
        </div>

        {err && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {err}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Tên đăng nhập</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                autoFocus
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập username được Giáo viên cấp"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Mật khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 font-semibold text-sm text-white transition shadow-lg"
          >
            {busy ? 'Đang xác thực...' : 'Đăng nhập vào hệ thống'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-800 text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>Hệ thống nội bộ đội tuyển — Tài khoản do Giáo viên phụ trách cấp.</span>
        </div>
      </div>
    </div>
  );
}

export function ChangePasswordPage() {
  const { user, reloadUser } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isFirst = params.get('first') === '1' || user?.mustChangePassword;

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    if (newPassword.length < 6) {
      return setErr('Mật khẩu mới phải có ít nhất 6 ký tự.');
    }
    if (newPassword !== confirmPassword) {
      return setErr('Mật khẩu xác nhận không khớp.');
    }
    setBusy(true);
    try {
      const data = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setToken(data.token);
      await reloadUser();
      setMsg('Đổi mật khẩu thành công!');
      setTimeout(() => navigate('/'), 900);
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow">
      <h2 className="text-lg font-bold mb-1">Đổi mật khẩu tài khoản</h2>
      <p className="text-xs text-slate-500 mb-4">
        Tên đăng nhập cố định: <strong className="font-mono">@{user?.username}</strong>
      </p>

      {isFirst && (
        <div className="mb-4 p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs">
          Vì lý do bảo mật, vui lòng đổi mật khẩu mặc định trong lần đăng nhập đầu tiên!
        </div>
      )}
      {err && <div className="mb-3 p-3 rounded-lg bg-rose-500/15 text-rose-500 text-xs">{err}</div>}
      {msg && <div className="mb-3 p-3 rounded-lg bg-emerald-500/15 text-emerald-500 text-xs">{msg}</div>}

      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-medium mb-1">Mật khẩu hiện tại</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Mật khẩu mới (≥ 6 ký tự)</label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Nhập lại mật khẩu mới</label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
        >
          {busy ? 'Đang lưu...' : 'Cập nhật mật khẩu'}
        </button>
      </form>
    </div>
  );
}
