"use client";

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type ThemeMode = 'light' | 'dark';

export default function ThemeToggle({ className = "", expanded = false }: { className?: string; expanded?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [mounted, setMounted] = useState(false);

  function apply(next: ThemeMode) {
    setMode(next);
    try { localStorage.setItem('theme', next); } catch {}
    const root = document.documentElement;
    root.classList.toggle('dark', next === 'dark');
    root.style.colorScheme = next;
  }

  const toggle = () => apply(mode === 'dark' ? 'light' : 'dark');

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem('theme') as ThemeMode | null;
      let initial: ThemeMode | null = (saved === 'light' || saved === 'dark') ? saved : null;
      if (!initial) {
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        initial = prefersDark ? 'dark' : 'light';
      }
      apply(initial);
    } catch {
      apply('light');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!mounted) {
    return <button aria-label="Toggle theme" className={`flex ${expanded ? 'h-10 px-3 w-auto' : 'h-12 w-12'} items-center justify-center rounded-lg ${className}`} />;
  }

  // EXPANDED: segmented control (light/dark) styled like nav buttons
  if (expanded) {
    return (
      <div
        className={`inline-flex h-10 w-full items-stretch rounded-lg border border-slate-200 dark:border-[#1f1f1f] bg-white dark:bg-black overflow-hidden divide-x divide-slate-200 dark:divide-[#1f1f1f] shadow-sm ${className}`}
        role="group"
        aria-label="Pilih tema"
      >
        <button
          type="button"
          onClick={() => apply('light')}
          aria-pressed={mode === 'light'}
          className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black transition-colors ${mode === 'light'
            ? 'bg-slate-100 dark:bg-[#0f0f0f] text-slate-900 dark:text-white'
            : 'text-slate-500 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-[#0f0f0f]'}
        `}
          title="Mode terang"
        >
          <Sun className="h-5 w-5" />
          <span className="hidden xl:inline">Terang</span>
        </button>
        <button
          type="button"
          onClick={() => apply('dark')}
          aria-pressed={mode === 'dark'}
          className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black transition-colors ${mode === 'dark'
            ? 'bg-slate-100 dark:bg-[#0f0f0f] text-slate-900 dark:text-white'
            : 'text-slate-500 dark:text-neutral-400 hover:bg-slate-100 dark:hover:bg-[#0f0f0f]'}
        `}
          title="Mode gelap"
        >
          <Moon className="h-5 w-5" />
          <span className="hidden xl:inline">Gelap</span>
        </button>
      </div>
    );
  }

  // COLLAPSED: single toggle button matching sidebar icon buttons
  const Icon = mode === 'dark' ? Sun : Moon;
  const label = mode === 'dark' ? 'Switch to light' : 'Switch to dark';
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`flex h-12 w-12 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black ${mode === 'dark'
        ? 'text-slate-300 hover:bg-[#0f0f0f]' : 'text-slate-500 hover:bg-slate-100 dark:text-neutral-400 dark:hover:bg-[#0f0f0f]'} ${className}`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}
