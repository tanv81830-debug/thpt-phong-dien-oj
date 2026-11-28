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
    { to: '/', label: 'Tổng quan', icon: LayoutDashboard },
    { to: '/roadmap', label: 'Lộ trình', icon: Map },
    { to: '/problems', label: 'Bài tập', icon: Code2 },
    { to: '/topics', label: 'Lý thuyết', icon: BookOpen },
    { to: '/contests', label: 'Kỳ thi', icon: Trophy },
    { to: '/submissions', label: 'Bài nộp', icon: History },
  ];

  if (user?.role === 'admin') {
    navItems.push({ to: '/admin', label: 'Quản trị', icon: Shield });
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <header className="sticky top-0 z-40 h-14 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur">
        <div className="max-w-[1600px] mx-auto h-full px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-mono text-xs font-bold">
                PĐ
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">THPT Phong Điền OJ</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-normal">Đội tuyển Tin học</div>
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
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{it.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setDark(!dark)}
              title="Đổi giao diện Sáng/Tối"
              className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {user && (
              <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-zinc-200 dark:border-zinc-800">
                <div className="text-right">
                  <div className="text-xs font-medium">{user.fullName}</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    @{user.username} · {user.role === 'admin' ? 'Giáo viên' : `Tuần ${user.currentWeek || 1}`}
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
