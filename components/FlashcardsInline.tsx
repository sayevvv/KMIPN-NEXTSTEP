"use client";
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Shuffle } from "lucide-react";

type ReaderCtx = { title: string; body: string; points?: string[]; roadmapId?: string; m?: number; s?: number } | null;
type Card = { front: string; back: string };

export default function FlashcardsInline({ initialCtx }: { initialCtx?: ReaderCtx }) {
  const [ctx, setCtx] = useState<ReaderCtx>(initialCtx || null);
  const [loading, setLoading] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);

  // hydrate context from reader dispatcher as user navigates
  useEffect(() => {
    function onCtx(e: any) { if (e?.detail) setCtx(e.detail as ReaderCtx); }
    window.addEventListener('reader:context', onCtx as any);
    return () => window.removeEventListener('reader:context', onCtx as any);
  }, []);

  // fetch cards when context changes (title/body) or identifiers
  useEffect(() => {
    const title = ctx?.title || '';
    const body = ctx?.body || '';
    let abort = false;
    (async () => {
      try {
        setLoading(true);
        // derive identifiers for server fallback
        let rid = ctx?.roadmapId, m = ctx?.m, s = ctx?.s;
        try {
          const url = new URL(window.location.href);
          if (!rid) {
            const match = url.pathname.match(/\/dashboard\/roadmaps\/([^/]+)/);
            rid = match?.[1];
          }
          if (typeof m !== 'number') m = Number(url.searchParams.get('m') || '0') || 0;
          if (typeof s !== 'number') s = Number(url.searchParams.get('s') || '0') || 0;
        } catch {}
        // If there is no context text and also no identifiers, clear and stop
        if (!title && !body && (!rid || m == null || s == null)) {
          if (!abort) { setCards([]); setIndex(0); setShowBack(false); setLoading(false); }
          return;
        }
        const res = await fetch('/api/reader/flashcards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ context: ctx, limit: 5, roadmapId: rid, m, s })
        });
        const data = await res.json().catch(() => ({}));
        if (abort) return;
        const arr: Card[] = Array.isArray(data?.cards) ? data.cards.filter((c: any) => c?.front && c?.back).slice(0, 5) : [];
        setCards(arr);
        setIndex(0);
        setShowBack(false);
      } catch {
        if (abort) return;
        setCards([]);
      } finally { if (!abort) setLoading(false); }
    })();
    return () => { abort = true; };
  }, [ctx?.title, ctx?.body]);

  const current = cards[index] as Card | undefined;

  function next() {
    if (!cards.length) return;
    setShowBack(false);
    setIndex((i) => (i + 1 < cards.length ? i + 1 : 0));
  }

  function prev() {
    if (!cards.length) return;
    setShowBack(false);
    setIndex((i) => (i - 1 >= 0 ? i - 1 : cards.length - 1));
  }

  function randomize() {
    if (cards.length <= 1) return;
    setShowBack(false);
    setIndex((i) => {
      let nextIndex = Math.floor(Math.random() * cards.length);
      if (nextIndex === i) {
        nextIndex = (nextIndex + 1) % cards.length;
      }
      return nextIndex;
    });
  }

  return (
    <section aria-label="Flashcards" className="mt-8">
  {/* Title */}
  <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">Flashcard</div>
  <div className="relative mx-auto w-full max-w-[18rem] sm:max-w-[20rem] md:max-w-[20rem] [perspective:1000px]">
        {/* Blue thick drop behind the card */}
  <div aria-hidden className="pointer-events-none absolute inset-0 translate-x-3 translate-y-3 sm:translate-x-4 sm:translate-y-4 rounded-[28px] bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 dark:from-blue-600 dark:via-blue-700 dark:to-blue-800"></div>
        {/* Foreground card with flip */}
        <div className="relative z-10">
          {loading ? (
            <div className="rounded-[28px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 h-[22rem] sm:h-[24rem] md:h-[28rem] flex items-center justify-center text-center px-6 shadow-sm">
              <div className="text-sm text-slate-600 dark:text-slate-400">Menyiapkan kartu…</div>
            </div>
          ) : current ? (
            <div
              className={`relative h-[22rem] sm:h-[24rem] md:h-[28rem] rounded-[28px] transition-transform duration-700 [transform-style:preserve-3d] ${showBack ? '[transform:rotateY(180deg)]' : ''} cursor-pointer`}
              role="button"
              tabIndex={0}
              aria-label={showBack ? 'Lihat pertanyaan' : 'Lihat jawaban'}
              aria-pressed={showBack}
              onClick={() => setShowBack(v => !v)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowBack(v => !v); } }}
            >
              {/* Front */}
              <div className="absolute inset-0 rounded-[28px] border border-slate-200 dark:border-slate-700 bg-gradient-to-br from-blue-50 via-white to-blue-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center text-center px-6 shadow-sm [backface-visibility:hidden]">
                <div className="absolute bottom-4 left-4 z-10">
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); randomize(); }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 dark:bg-blue-700 text-white shadow-sm hover:bg-blue-700 dark:hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
                    aria-label="Acak pertanyaan"
                  >
                    <Shuffle className="h-4 w-4" />
                  </button>
                </div>
                <div className="text-slate-900 dark:text-white whitespace-pre-wrap text-base sm:text-lg leading-relaxed">{current.front}</div>
              </div>
              {/* Back */}
              <div className="absolute inset-0 rounded-[28px] border border-slate-200 dark:border-slate-700 bg-gradient-to-br from-blue-50 via-white to-blue-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center text-center px-6 shadow-sm [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <div className="absolute top-4 right-4">
                  <span className="inline-flex items-center rounded-full bg-blue-600/10 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[11px] font-semibold px-3 py-1 uppercase tracking-wide">Jawaban</span>
                </div>
                <div className="text-slate-900 dark:text-white whitespace-pre-wrap text-base sm:text-lg leading-relaxed">{current.back}</div>
              </div>
            </div>
          ) : (
            <div className="rounded-[28px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 h-[22rem] sm:h-[24rem] md:h-[28rem] flex items-center justify-center text-center px-6 shadow-sm">
              <div className="text-sm text-slate-600 dark:text-slate-400">Belum ada kartu untuk materi ini.</div>
            </div>
          )}
        </div>
      </div>
      {current && cards.length > 0 && (
        <div className="mt-8 flex items-center justify-center gap-6">
          <button
            onClick={prev}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400/60"
            aria-label="Kartu sebelumnya"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="text-sm font-semibold text-slate-600 dark:text-slate-300">{index + 1}/{cards.length}</div>
          <button
            onClick={next}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400/60"
            aria-label="Kartu berikutnya"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </section>
  );
}
