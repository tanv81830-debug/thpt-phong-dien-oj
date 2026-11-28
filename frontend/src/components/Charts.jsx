import React from 'react';

// Pure SVG Radar Chart for Topic AC Rates (lightweight, zero external chart bloat)
export function TopicRadarChart({ items = [] }) {
  if (!items || items.length === 0) return null;
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 92;
  const n = items.length;

  const getPoint = (idx, pct) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    const r = (radius * Math.max(4, pct)) / 100;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const polyPoints = items.map((it, i) => getPoint(i, it.rate || 0).join(',')).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[290px] overflow-visible">
        {[25, 50, 75, 100].map((lvl) => (
          <polygon
            key={lvl}
            points={items.map((_, i) => getPoint(i, lvl).join(',')).join(' ')}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="1"
          />
        ))}
        {items.map((it, i) => {
          const [ex, ey] = getPoint(i, 100);
          const [lx, ly] = getPoint(i, 118);
          return (
            <g key={it.id || i}>
              <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[8px] font-medium"
              >
                CĐ {i + 1} ({it.rate}%)
              </text>
            </g>
          );
        })}
        <polygon
          points={polyPoints}
          className="fill-[#3EBED8]/25 stroke-[#3EBED8]"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

// 90-day GitHub/Codeforces-style Activity Heatmap
export function ActivityHeatmap({ data = [] }) {
  const map = new Map(data.map((d) => [d.date_vn, d.first_ac_count || d.submit_count || 0]));
  const days = [];
  const now = new Date();
  for (let i = 83; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const iso = d.toLocaleDateString('en-CA');
    days.push({ date: iso, count: map.get(iso) || 0 });
  }

  const colorFor = (cnt) => {
    if (cnt === 0) return 'bg-slate-200/80 dark:bg-slate-800';
    if (cnt <= 2) return 'bg-emerald-300 dark:bg-emerald-900';
    if (cnt <= 4) return 'bg-emerald-400 dark:bg-emerald-700';
    return 'bg-emerald-600 dark:bg-emerald-500';
  };

  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-fit">
        {days.map((d) => (
          <div
            key={d.date}
            title={`${d.date}: ${d.count} bài AC mới`}
            className={`w-3.5 h-3.5 rounded-sm ${colorFor(d.count)}`}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
        <span>12 tuần gần nhất:</span>
        <span className="inline-block w-3 h-3 rounded-sm bg-slate-200 dark:bg-slate-800" /> 0
        <span className="inline-block w-3 h-3 rounded-sm bg-emerald-400 dark:bg-emerald-700" /> 1–4
        <span className="inline-block w-3 h-3 rounded-sm bg-emerald-600 dark:bg-emerald-500" /> ≥5 bài (Đạt chỉ tiêu)
      </div>
    </div>
  );
}

// Export Student Login Card as downloadable PNG image for Teacher to send via Zalo
export function downloadCredentialCardPng({ fullName, username, password, loginUrl }) {
  const canvas = document.createElement('canvas');
  canvas.width = 680;
  canvas.height = 380;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 680, 380);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(1, '#312e81');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 680, 380);

  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 644, 344);

  ctx.fillStyle = '#a5b4fc';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('ĐỘI TUYỂN TIN HỌC THPT PHONG ĐIỀN — THẺ TÀI KHOẢN LUYỆN THI', 42, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(`Học sinh: ${fullName}`, 42, 115);

  ctx.fillStyle = '#e0e7ff';
  ctx.font = '20px monospace';
  ctx.fillText(`Trang web : ${loginUrl}`, 42, 178);
  ctx.fillText(`Tài khoản : ${username}`, 42, 222);
  ctx.fillText(`Mật khẩu  : ${password}`, 42, 266);

  ctx.fillStyle = '#fde68a';
  ctx.font = '15px sans-serif';
  ctx.fillText('Chỉ tiêu mỗi ngày: Tối thiểu 5 bài AC mới. Đăng nhập và đổi mật khẩu sau khi nhận thẻ!', 42, 326);

  const link = document.createElement('a');
  link.download = `the-tai-khoan-${username}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
