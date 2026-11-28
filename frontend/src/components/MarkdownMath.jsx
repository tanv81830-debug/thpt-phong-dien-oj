import React, { useMemo } from 'react';
import { marked } from 'marked';
import katex from 'katex';
import 'katex/dist/katex.min.css';

function renderMarkdownWithLatex(md) {
  if (!md) return '';
  const mathTokens = [];
  // Protect code blocks first so '$' inside code is untouched
  const codeBlocks = [];
  let text = String(md).replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => {
    const id = `@@CODE_${codeBlocks.length}@@`;
    codeBlocks.push(m);
    return id;
  });

  // Display math $$...$$
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
    const id = `@@MATH_${mathTokens.length}@@`;
    try {
      mathTokens.push(katex.renderToString(expr.trim(), { displayMode: true, throwOnError: false }));
    } catch {
      mathTokens.push(expr);
    }
    return id;
  });

  // Inline math $...$
  text = text.replace(/\$([^\$\n]+?)\$/g, (_, expr) => {
    const id = `@@MATH_${mathTokens.length}@@`;
    try {
      mathTokens.push(katex.renderToString(expr.trim(), { displayMode: false, throwOnError: false }));
    } catch {
      mathTokens.push(expr);
    }
    return id;
  });

  // Restore code blocks before Marked parses markdown
  text = text.replace(/@@CODE_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)]);

  let html = marked.parse(text, { breaks: true });
  html = html.replace(/@@MATH_(\d+)@@/g, (_, idx) => mathTokens[Number(idx)]);
  return html;
}

export default function MarkdownMath({ content, className = '' }) {
  const html = useMemo(() => renderMarkdownWithLatex(content), [content]);
  return <div className={`markdown-body ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function DifficultyStars({ level = 1 }) {
  const labels = {
    1: { text: 'Rất dễ', cls: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
    2: { text: 'Dễ', cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20' },
    3: { text: 'Trung bình', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
    4: { text: 'Khó', cls: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20' },
    5: { text: 'Rất khó', cls: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' },
  };
  const info = labels[level] || labels[1];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full border ${info.cls}`}>
      <span>{'⭐'.repeat(level)}</span>
      <span>{info.text}</span>
    </span>
  );
}

export function VerdictBadge({ verdict }) {
  const map = {
    AC: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    WA: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    TLE: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    MLE: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
    RE: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30',
    CE: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
    JUDGING: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30 animate-pulse',
    PENDING: 'bg-slate-500/15 text-slate-500 border-slate-500/30',
  };
  const cls = map[verdict] || map.PENDING;
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold border ${cls}`}>{verdict}</span>;
}
