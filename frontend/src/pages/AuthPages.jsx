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
    <div className="min-h-screen flex items-center justify-center bg-[#FFFFCC] dark:bg-[#181712] px-4">
      <div className="w-full max-w-sm bg-[#FFFDF2] dark:bg-[#222018] border border-[#DFD8AC] dark:border-[#353124] rounded-xl p-7 text-[#2B2618] dark:text-[#EFEAD8] shadow-sm">
        <div className="mb-6">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#1F4D3A] text-[#FFFFCC] font-mono text-sm font-bold mb-3">
            PĐ
          </div>
          <h1 className="text-lg font-semibold tracking-tight">THPT Phong Điền OJ</h1>
          <p className="text-xs text-[#6E6548] dark:text-[#B5AD94] mt-0.5">
            Luyện thi HSG Tin học, Tin học trẻ &amp; ICPC
          </p>
        </div>

        {err && (
          <div className="mb-4 px-3 py-2.5 rounded-lg bg-rose-600/10 border border-rose-600/25 text-rose-700 dark:text-rose-400 text-xs">
            {err}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#4A422B] dark:text-[#D5CEB8] mb-1.5">Tên đăng nhập</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#857B5A] absolute left-3 top-2.5" />
              <input
                type="text"
                autoFocus
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Tên đăng nhập"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFFE6] dark:bg-[#181712] border border-[#DDD5A5] dark:border-[#3A3628] text-sm focus:outline-none focus:border-[#1F4D3A] dark:focus:border-[#6EE7B7] transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A422B] dark:text-[#D5CEB8] mb-1.5">Mật khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#857B5A] absolute left-3 top-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FFFFE6] dark:bg-[#181712] border border-[#DDD5A5] dark:border-[#3A3628] text-sm focus:outline-none focus:border-[#1F4D3A] dark:focus:border-[#6EE7B7] transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-lg bg-[#1F4D3A] hover:bg-[#173B2C] disabled:opacity-50 font-medium text-sm text-[#FFFFCC] transition-colors"
          >
            {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-[#EAE4BE] dark:border-[#332F23] text-[11px] text-[#6E6548] dark:text-[#A8A088] flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#1F4D3A] dark:text-[#6EE7B7] shrink-0" />
          <span>Tài khoản do giáo viên phụ trách cấp.</span>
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
