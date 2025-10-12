"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';
import { RotateCcw } from 'lucide-react';
// Lazy load flashcards to avoid blocking initial material paint
const FlashcardsInline = dynamic(() => import('@/components/FlashcardsInline'), {
  loading: () => (
    <div className="mt-10 space-y-3" aria-hidden>
      <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
      <div className="h-3 w-full bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
      <div className="h-3 w-5/6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
      <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
    </div>
  )
});
// Removed NextMaterialLink navigation (simplified return link only)

// Remove leading labels like "Body:" or "Penjelasan:" from generated text
function stripLeadingBodyLabel(text: string): string {
  if (!text) return '';
  let t = String(text);
  // Remove label at the very start of the content
  t = t.replace(/^\s*(Body|Penjelasan)\s*:?\s*/i, '');
  // Also handle accidental quotes/backticks around the label
  t = t.replace(/^\s*["'`]+\s*(Body|Penjelasan)\s*:?\s*/i, '');
  return t;
}

function createMarkdownComponents(paragraphClass: string, paragraphTag: 'p' | 'span' = 'p'): Components {
  const Paragraph: any = paragraphTag === 'span' ? 'span' : 'p';
  return {
    p: ({ children }) => <Paragraph className={paragraphClass}>{children}</Paragraph>,
    strong: ({ children }) => <strong className="font-semibold text-slate-900 dark:text-white">{children}</strong>,
    em: ({ children }) => <em className="italic text-slate-700 dark:text-slate-300">{children}</em>,
    img: ({ className, ...props }) => {
      const merged = [
        'mt-4 rounded-lg w-full max-w-full object-contain pr-4 sm:pr-6 lg:pr-10',
        typeof className === 'string' ? className : ''
      ].join(' ').trim();
      return <img className={merged} {...props} />;
    },
    code: ({ inline, className, children, ...props }: any) => {
      const content = String(children).replace(/\n$/, '');
      if (inline) {
        return (
          <code className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-sm font-mono text-slate-800 dark:text-slate-200" {...props}>
            {content}
          </code>
        );
      }
      const languageClass = className ? className : '';
      return (
        <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-900 dark:bg-slate-950 text-slate-100 text-sm">
          <code className={`block px-4 py-3 font-mono ${languageClass}`.trim()} {...props}>
            {content}
          </code>
        </pre>
      );
    },
    ul: ({ children }) => <ul className="mt-3 ml-5 list-disc space-y-1 text-slate-700 dark:text-slate-300 pr-4 sm:pr-6 lg:pr-10 text-justify">{children}</ul>,
    ol: ({ children }) => <ol className="mt-3 ml-5 list-decimal space-y-1 text-slate-700 dark:text-slate-300 pr-4 sm:pr-6 lg:pr-10 text-justify">{children}</ol>,
    li: ({ children }) => <li className="leading-6 text-slate-700 dark:text-slate-300 pr-2 sm:pr-6 lg:pr-10 text-justify">{children}</li>,
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-slate-200 dark:border-slate-700 pl-4 pr-4 sm:pr-6 lg:pr-10 italic text-slate-600 dark:text-slate-400 text-justify">{children}</blockquote>
    ),
    h2: ({ children }) => <h2 className="mt-6 text-lg font-semibold text-slate-900 dark:text-white pr-4 sm:pr-6 lg:pr-10">{children}</h2>,
    h3: ({ children }) => <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white pr-4 sm:pr-6 lg:pr-10">{children}</h3>,
    hr: () => <hr className="my-6 border-slate-200 dark:border-slate-700" />,
  } as Components;
}

const bodyMarkdownComponents = createMarkdownComponents('mb-4 leading-7 text-slate-700 dark:text-slate-300 text-justify pr-4 sm:pr-6 lg:pr-10');
const pointMarkdownComponents = createMarkdownComponents('font-semibold text-slate-800 dark:text-slate-200', 'span');

interface MaterialNode {
  milestoneIndex: number;
  subIndex: number;
  title: string;
  body: string;
  points: string[];
  heroImage?: string;
}

interface IncrementalMaterialProps {
  roadmapId: string;
  m: number;
  s: number;
  initialMaterial: MaterialNode | null;
  // Note: navigation/link logic for next material or quiz is now handled by parent.
}

export default function IncrementalMaterial({ roadmapId, m, s, initialMaterial }: IncrementalMaterialProps) {
  const [material, setMaterial] = useState<MaterialNode | null>(initialMaterial);
  const [loading, setLoading] = useState(!initialMaterial);
  const [error, setError] = useState<string | null>(null);
  const [sources, setSources] = useState<{ title: string; url: string }[] | null>(null);
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [sourcesError, setSourcesError] = useState<string | null>(null);
  const latestFetchKeyRef = useRef('');
  // Background generation disabled per new flow (only first node auto, others manual)
  // const [backgroundGen, setBackgroundGen] = useState(false);
  // Reset state when navigation (m,s) changes.
  // If initialMaterial exists, show it immediately (no artificial delay). Otherwise show skeleton until generation/fetch completes.
  useEffect(() => {
    setError(null);
    setSources(null);
    setSourcesError(null);
    if (initialMaterial) {
      setMaterial(initialMaterial);
      setLoading(false);
      return;
    }
    // No initial material: clear and show skeleton until generation/fetch provides it.
    setMaterial(null);
    setLoading(true);
  }, [m, s, initialMaterial]);

  // Keep a ref of the prop initialMaterial to avoid changing dependency array length
  const initialMaterialRef = useRef<MaterialNode | null>(initialMaterial);
  useEffect(() => { initialMaterialRef.current = initialMaterial; }, [initialMaterial]);

  const bodyContent = useMemo(() => stripLeadingBodyLabel(material?.body || '').trim(), [material?.body]);
  const pointItems = useMemo(() => {
    if (!Array.isArray(material?.points)) return [] as string[];
    return (material?.points as string[])
      .map((p) => String(p ?? '').trim())
      .filter((p) => p.length > 0);
  }, [material?.points]);

  // Generate current node if missing
  useEffect(() => {
    let aborted = false;
    (async () => {
      // Skip if we already have material, or an initialMaterial prop exists (even if skeleton delay not yet applied)
      if (material || initialMaterialRef.current) return;
      setLoading(true); setError(null);
      try {
        const res = await fetch(`/api/roadmaps/${roadmapId}/prepare-materials?m=${m}&s=${s}`, { method: 'POST' });
        if (!res.ok) {
          let msg = 'Gagal generate materi';
          try { const j = await res.json(); msg = j?.error || msg; } catch {}
          throw new Error(msg);
        }
        if (aborted) return;
        // Fetch roadmap to extract the freshly generated node
        try {
          const res2 = await fetch(`/api/roadmaps/${roadmapId}`);
          if (res2.ok) {
            const data = await res2.json();
            const mats: any[][] = Array.isArray(data?.content?.materialsByMilestone) ? data.content.materialsByMilestone : [];
            const cur = mats?.[m]?.[s] || null;
            if (!aborted && cur) setMaterial(cur);
          }
        } catch (e2: any) {
          if (!aborted) setError(e2.message || 'Gagal memuat materi');
        }
      } catch (e: any) {
        if (!aborted) setError(e.message || 'Gagal generate materi');
      } finally {
        if (!aborted) setLoading(false);
      }
    })();
    return () => { aborted = true; };
  // Stable dependency list; we intentionally exclude initialMaterial prop to avoid changing array length when it transitions null->object
  }, [material, roadmapId, m, s]);

  // Fetch enriched explanation sources once material is available (do not block main material render)
  const fetchSources = useCallback(async () => {
    if (!material) return;
    const fetchKey = `${roadmapId}-${m}-${s}-${material.title ?? ''}`;
    latestFetchKeyRef.current = fetchKey;
    setSourcesLoading(true);
    setSourcesError(null);
    try {
      const topic = material.title?.slice(0, 120) || 'Materi';
      const bodyPreview = (material.body || '').split(/\n+/).slice(0, 4).join('\n').slice(0, 600);
      const res = await fetch('/api/generate-explanation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          details: bodyPreview,
          roadmapId,
          milestoneIdx: m,
          subbabIdx: s,
        })
      });
      if (!res.ok) {
        throw new Error('Gagal memuat sumber');
      }
      const j = await res.json();
      if (latestFetchKeyRef.current === fetchKey && Array.isArray(j?.sources)) {
        setSources(j.sources.filter((s: any) => s && s.title && s.url));
      }
    } catch (e: any) {
      if (latestFetchKeyRef.current === fetchKey) setSourcesError(e.message || 'Gagal memuat sumber');
    } finally {
      if (latestFetchKeyRef.current === fetchKey) setSourcesLoading(false);
    }
  }, [material, roadmapId, m, s]);

  useEffect(() => {
    if (!material) return;
    fetchSources();
  }, [material, fetchSources]);

  // Dispatch context to assistant when material changes (and is available)
  useEffect(() => {
    if (!material) return;
    try {
      const payload = {
        title: material.title || '',
        body: (material.body || '').slice(0, 4000), // safeguard size
        points: Array.isArray(material.points) ? material.points.slice(0, 12) : [],
        roadmapId,
        m,
        s,
      };
      window.dispatchEvent(new CustomEvent('reader:context', { detail: payload }));
    } catch {}
  }, [material, roadmapId, m, s]);

  // Background prefetch next material (if exists) to make forward navigation instant
  useEffect(() => {
    if (!material) return; // only after current ready
    let aborted = false;
    (async () => {
      try {
        // Fetch roadmap structure
        const res = await fetch(`/api/roadmaps/${roadmapId}`);
        if (!res.ok) return;
        const data = await res.json();
        const mats: any[][] = Array.isArray(data?.content?.materialsByMilestone) ? data.content.materialsByMilestone : [];
        const curMilestone = mats?.[m] || [];
        let nextM = m, nextS = s + 1;
        if (nextS >= curMilestone.length) { nextM = m + 1; nextS = 0; }
        if (nextM >= mats.length) return; // no next
        const target = mats?.[nextM]?.[nextS];
        if (target) return; // already exists
        // Trigger generation for next node without blocking UI
        await fetch(`/api/roadmaps/${roadmapId}/prepare-materials?m=${nextM}&s=${nextS}`, { method: 'POST' });
      } catch { /* silent */ }
    })();
    return () => { aborted = true; };
  }, [material, roadmapId, m, s]);

  // Removed background generation logic.

  if (loading) {
    return (
      <article className="mb-10" aria-busy="true" aria-label="Memuat materi">
        {/* Hero image placeholder */}
        <div className="w-full h-48 md:h-56 rounded-lg bg-slate-200 dark:bg-slate-700 animate-pulse" />
        {/* Title */}
        <div className="mt-6 h-6 w-2/3 max-w-xl bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        {/* Body lines */}
        <div className="mt-4 space-y-2">
          <div className="h-4 w-full bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-4 w-11/12 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-4 w-5/6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-4 w-2/3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        </div>
        {/* Points placeholder */}
        <div className="mt-6 space-y-3">
          <div className="h-4 w-40 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-4 w-52 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        </div>
        {/* Sources placeholder */}
        <div className="mt-8 border-t border-slate-200 dark:border-slate-700 pt-6 space-y-3">
          <div className="h-4 w-44 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-3 w-3/4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        </div>
        {/* Flashcards placeholder via dynamic loader already handled */}
        <div className="mt-10 space-y-3" aria-hidden>
          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-3 w-full bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-3 w-5/6 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        </div>
        <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">Menyiapkan materi…</div>
      </article>
    );
  }
  if (error) {
    return <div className="text-sm text-red-600 dark:text-red-400">{error}</div>;
  }
  if (!material) {
    return <div className="text-sm text-slate-500 dark:text-slate-400">Materi belum tersedia.</div>;
  }

  // Navigation state (next material / quiz) removed; parent component manages broader flow now.

  return (
    <article className="mb-10" key={`${roadmapId}-${m}-${s}`}>
  {/* Hero image removed (previously ReaderHeroImageServer) */}
      <h2 className="mt-6 text-lg font-bold text-slate-900 dark:text-white">{material.title}</h2>
      {bodyContent ? (
        <div className="mt-2">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={bodyMarkdownComponents}
          >
            {bodyContent}
          </ReactMarkdown>
        </div>
      ) : null}
      {pointItems.length ? (
        <ul className="mt-4 space-y-2 list-disc list-inside text-slate-800 dark:text-slate-200">
          {pointItems.map((p: string, pi: number) => (
            <li key={pi} className="leading-6">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={pointMarkdownComponents}
              >
                {p}
              </ReactMarkdown>
            </li>
          ))}
        </ul>
      ) : null}
      {/* Sources (Sumber Referensi) */}
      <div className="mt-8 border-t border-slate-200 dark:border-slate-700 pt-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">Sumber Referensi
            {sourcesLoading ? <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(memuat…)</span> : null}
          </h3>
          {(sources?.length || sourcesError) ? (
            <button
              type="button"
              onClick={() => fetchSources()}
              disabled={sourcesLoading}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 transition hover:bg-slate-100 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
              title="Cari ulang sumber referensi"
              aria-label="Cari ulang sumber referensi"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden sm:inline">Muat ulang</span>
            </button>
          ) : null}
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Gunakan tautan berikut untuk pendalaman materi. Jelajahi halaman sumber agar pembelajaranmu berlanjut lebih jauh.</p>
        {sourcesError && !sourcesLoading ? (
          <div className="mt-2 text-xs text-red-600 dark:text-red-400">{sourcesError}</div>
        ) : null}
        {!sourcesLoading && (!sources || !sources.length) && !sourcesError ? (
          <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">Belum ada sumber ditemukan.</div>
        ) : null}
        <ul className="mt-3 space-y-2">
          {sources?.map((sRef, idx) => (
            <li key={idx} className="group">
              <a
                href={sRef.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 underline decoration-blue-300 dark:decoration-blue-700 hover:decoration-blue-500 dark:hover:decoration-blue-500 break-words"
              >{sRef.title}</a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">Sumber diambil otomatis sebagai pijakan belajar lanjutan. Selalu verifikasi keandalan link sebelum dijadikan acuan utama.</p>
      </div>
      <FlashcardsInline initialCtx={{ title: material?.title || '', body: material?.body || '', points: Array.isArray(material?.points) ? material.points : [], roadmapId, m, s }} />
      {/* Removed explicit back link; header already provides navigation. */}
  {/* Background generation notice removed */}
    </article>
  );
}
