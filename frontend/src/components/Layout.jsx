import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Code2, LayoutDashboard, BookOpen, Map, Trophy, History, Shield, Sun, Moon, LogOut, KeyRound, Menu, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children, fullWidth = false }) {
  const { user, logout, dark, setDark } = useAuth();
  const loc = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/roadmap', label: 'Lộ trình 8 tuần', icon: Map },
    { to: '/problems', label: 'Kho đề', icon: Code2 },
    { to: '/topics', label: 'Lý thuyết', icon: BookOpen },
    { to: '/contests', label: 'Kỳ thi', icon: Trophy },
    { to: '/submissions', label: 'Lịch sử nộp', icon: History },
  ];

  if (user?.role === 'admin') {
    navItems.push({ to: '/admin', label: 'Quản trị Giáo viên', icon: Shield });
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-40 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur">
        <div className="max-w-[1600px] mx-auto h-full px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-mono text-sm font-extrabold">
                PĐ
              </div>
              <div className="leading-tight">
                <div className="text-sm font-bold text-slate-900 dark:text-white">THPT Phong Điền OJ</div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">Đội tuyển HSG Tin học</div>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((it) => {
                const Icon = it.icon;
                const active = it.to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(it.to);
                return (
                  <Link
                    key={it.to}
                    to={it.to}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{it.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setDark(!dark)}
              title="Đổi giao diện Sáng/Tối"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {user && (
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                <div className="text-right">
                  <div className="text-xs font-semibold">{user.fullName}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    @{user.username} · {user.role === 'admin' ? 'Giáo viên Admin' : `Tuần ${user.currentWeek || 1}`}
                  </div>
                </div>
                <Link
                  to="/change-password"
                  title="Đổi mật khẩu"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <KeyRound className="w-4 h-4" />
                </Link>
                <button
                  onClick={logout}
                  title="Đăng xuất"
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1">
            {navItems.map((it) => {
              const Icon = it.icon;
              return (
                <Link
                  key={it.to}
                  to={it.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Icon className="w-4 h-4" />
                  <span>{it.label}</span>
                </Link>
              );
            })}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <Link to="/change-password" onClick={() => setMobileOpen(false)} className="text-xs text-indigo-500">
                Đổi mật khẩu
              </Link>
              <button onClick={logout} className="text-xs text-rose-500 font-semibold">
                Đăng xuất
              </button>
            </div>
          </div>
        )}
      </header>

      <main className={`flex-1 ${fullWidth ? '' : 'max-w-[1440px] w-full mx-auto px-4 py-6'}`}>{children}</main>
    </div>
  );
}
