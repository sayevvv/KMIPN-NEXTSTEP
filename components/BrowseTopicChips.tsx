"use client";
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';

interface Topic {
  slug: string;
  name: string;
}

interface BrowseTopicChipsProps {
  topics: Topic[];
  currentTopic: string;
  q: string;
  sort: string;
  pageSize: string;
}

export default function BrowseTopicChips({ topics, currentTopic, q, sort, pageSize }: BrowseTopicChipsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const [targetTopic, setTargetTopic] = useState<string | null>(null);
  // pending state purely visual disable; skeleton handled by Hydrator

  // Clear pending when URL search params reflect the topic we navigated to
  useEffect(() => {
    const activeTopic = searchParams.get('topic') || '';
    if (!pending) return;
    if (targetTopic === activeTopic) {
      // ensure minimal skeleton visible
      const t = setTimeout(() => {
        setPending(false);
        setTargetTopic(null);
      }, 120);
      return () => clearTimeout(t);
    }
  }, [searchParams, pending, targetTopic]);

  const navigate = useCallback((topicSlug: string | null) => {
    if (pending) return; // ignore rapid clicks
    setPending(true);
    setTargetTopic(topicSlug || '');
    const params = new URLSearchParams(Array.from(searchParams.entries()));
    if (topicSlug) params.set('topic', topicSlug); else params.delete('topic');
    params.set('page', '1'); // reset page
    // keep q, sort, pageSize
    if (!params.get('q') && q) params.set('q', q); // ensure q remains if passed as prop
    if (!params.get('sort') && sort) params.set('sort', sort);
    if (!params.get('pageSize') && pageSize) params.set('pageSize', pageSize);
    const qs = params.toString();
    router.push(`${pathname}?${qs}`);
  }, [pending, searchParams, router, pathname, q, sort, pageSize]);

  const Chip = ({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={pending && !active}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${active ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50'} ${pending && !active ? 'cursor-not-allowed' : ''}`}
      aria-pressed={active}
      aria-current={active ? 'true' : undefined}
    >{children}</button>
  );

  const listRef = useRef<HTMLUListElement | null>(null);

  const scrollBy = (dir: number) => {
    const el = listRef.current; if (!el) return;
    el.scrollBy({ left: dir * 160, behavior: 'smooth' });
  };

  return (
  <div className="relative group" aria-live="polite">
      <ul ref={listRef} className="flex justify-center md:justify-start items-center gap-2 overflow-x-auto overflow-y-hidden px-1 pr-8 py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-smooth" role="list">
        <li>
          <Chip active={!currentTopic} onClick={() => navigate(null)}>Semua</Chip>
        </li>
        {topics.map(t => (
          <li key={t.slug}>
            <Chip active={currentTopic === t.slug} onClick={() => navigate(t.slug)}>{t.name}</Chip>
          </li>
        ))}
      </ul>
      {/* Fades */}
      <div className="pointer-events-none absolute top-0 right-0 h-full w-10 bg-gradient-to-l from-white dark:from-slate-900 to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute top-0 left-0 h-full w-6 bg-gradient-to-r from-white dark:from-slate-900 to-transparent" aria-hidden="true" />
      {/* Arrows */}
      <button
        type="button"
        onClick={() => scrollBy(-1)}
        className="hidden md:flex items-center justify-center absolute left-0 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-sm text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition opacity-0 group-hover:opacity-100"
        aria-label="Scroll kiri"
      >
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
      </button>
      <button
        type="button"
        onClick={() => scrollBy(1)}
        className="hidden md:flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 shadow-sm text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition opacity-0 group-hover:opacity-100"
        aria-label="Scroll kanan"
      >
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
      </button>
      {pending && (
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true" />
      )}
    </div>
  );
}
