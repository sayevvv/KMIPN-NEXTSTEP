"use client";
import React, { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
// Lazy load flashcards to avoid blocking initial material paint
const FlashcardsInline = dynamic(() => import('@/components/FlashcardsInline'), {
  loading: () => (
    <div className="mt-10 space-y-3" aria-hidden>
      <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
      <div className="h-3 w-full bg-slate-200 rounded animate-pulse" />
      <div className="h-3 w-5/6 bg-slate-200 rounded animate-pulse" />
      <div className="h-3 w-2/3 bg-slate-200 rounded animate-pulse" />
    </div>
  )
});
// Removed NextMaterialLink navigation (simplified return link only)

// Helper function to parse inline markdown formatting
function parseMarkdown(text: string): string {
  if (!text) return '';
  
  let result = text;
  
  // Parse **bold** → <strong>
  result = result.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-slate-900">$1</strong>');
  
  // Parse *italic* → <em>
  result = result.replace(/\*([^*]+)\*/g, '<em class="italic text-slate-700">$1</em>');
  
  // Parse _italic_ → <em>
  result = result.replace(/_([^_]+)_/g, '<em class="italic text-slate-700">$1</em>');
  
  // Parse __bold__ → <strong>
  result = result.replace(/__([^_]+)__/g, '<strong class="font-bold text-slate-900">$1</strong>');
  
  // Parse `code` → <code>
  result = result.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded text-sm font-mono">$1</code>');
  
  return result;
}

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
  useEffect(() => {
    let aborted = false;
    (async () => {
      if (!material) return; // need material context
      // Build lightweight topic + detail for explanation endpoint
      const topic = material.title?.slice(0, 120) || 'Materi';
      const bodyPreview = (material.body || '').split(/\n+/).slice(0,4).join('\n').slice(0, 600);
      setSourcesLoading(true); setSourcesError(null);
      try {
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
        if (!aborted && Array.isArray(j?.sources)) {
          setSources(j.sources.filter((s: any) => s && s.title && s.url));
        }
      } catch (e: any) {
        if (!aborted) setSourcesError(e.message || 'Gagal memuat sumber');
      } finally {
        if (!aborted) setSourcesLoading(false);
      }
    })();
    return () => { aborted = true; };
  }, [material, roadmapId, m, s]);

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
        <div className="w-full h-48 md:h-56 rounded-lg bg-slate-200 animate-pulse" />
        {/* Title */}
        <div className="mt-6 h-6 w-2/3 max-w-xl bg-slate-200 rounded animate-pulse" />
        {/* Body lines */}
        <div className="mt-4 space-y-2">
          <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-11/12 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-5/6 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-2/3 bg-slate-200 rounded animate-pulse" />
        </div>
        {/* Points placeholder */}
        <div className="mt-6 space-y-3">
          <div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-52 bg-slate-200 rounded animate-pulse" />
          <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
        </div>
        {/* Sources placeholder */}
        <div className="mt-8 border-t border-slate-200 pt-6 space-y-3">
          <div className="h-4 w-44 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-3/4 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-2/3 bg-slate-200 rounded animate-pulse" />
        </div>
        {/* Flashcards placeholder via dynamic loader already handled */}
        <div className="mt-10 space-y-3" aria-hidden>
          <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-full bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-5/6 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-2/3 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="mt-4 text-xs text-slate-500">Menyiapkan materi…</div>
      </article>
    );
  }
  if (error) {
    return <div className="text-sm text-red-600">{error}</div>;
  }
  if (!material) {
    return <div className="text-sm text-slate-500">Materi belum tersedia.</div>;
  }

  // Navigation state (next material / quiz) removed; parent component manages broader flow now.

  return (
    <article className="mb-10" key={`${roadmapId}-${m}-${s}`}>
  {/* Hero image removed (previously ReaderHeroImageServer) */}
      <h2 className="mt-6 text-lg font-bold text-slate-900">{material.title}</h2>
      <div 
        className="mt-2 whitespace-pre-wrap text-slate-700 leading-7"
        dangerouslySetInnerHTML={{ __html: parseMarkdown(stripLeadingBodyLabel(material.body)) }}
      />
      {Array.isArray(material.points) && material.points.length ? (
        <div className="mt-4">
          {material.points.map((p: string, pi: number) => (
            <div 
              key={pi} 
              className="font-semibold text-slate-800 mt-3"
              dangerouslySetInnerHTML={{ __html: parseMarkdown(p) }}
            />
          ))}
        </div>
      ) : null}
      {/* Sources (Sumber Referensi) */}
      <div className="mt-8 border-t border-slate-200 pt-6">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">Sumber Referensi
          {sourcesLoading ? <span className="text-xs font-normal text-slate-500">(memuat…)</span> : null}
        </h3>
        {sourcesError && !sourcesLoading ? (
          <div className="mt-2 text-xs text-red-600">{sourcesError}</div>
        ) : null}
        {!sourcesLoading && (!sources || !sources.length) && !sourcesError ? (
          <div className="mt-2 text-xs text-slate-500">Belum ada sumber ditemukan.</div>
        ) : null}
        <ul className="mt-3 space-y-2">
          {sources?.map((sRef, idx) => (
            <li key={idx} className="group">
              <a
                href={sRef.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-700 hover:text-blue-900 underline decoration-blue-300 hover:decoration-blue-500 break-words"
              >{sRef.title}</a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[11px] text-slate-500 leading-relaxed">Sumber diambil otomatis untuk memberi referensi lanjutan. Verifikasi informasi jika digunakan untuk keputusan penting.</p>
      </div>
      <FlashcardsInline initialCtx={{ title: material?.title || '', body: material?.body || '', points: Array.isArray(material?.points) ? material.points : [], roadmapId, m, s }} />
      {/* Removed explicit back link; header already provides navigation. */}
  {/* Background generation notice removed */}
    </article>
  );
}
