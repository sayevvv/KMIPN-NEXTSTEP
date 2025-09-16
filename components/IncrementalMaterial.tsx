"use client";
import React, { useEffect, useState, useCallback } from 'react';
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
  useEffect(() => {
    setMaterial(initialMaterial);
    setError(null);
    setLoading(!initialMaterial);
    setSources(null);
    setSourcesError(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, s, initialMaterial]);

  const fetchRoadmapAndExtract = useCallback(async () => {
    try {
      const res = await fetch(`/api/roadmaps/${roadmapId}`);
      if (!res.ok) throw new Error('Gagal memuat materi');
      const data = await res.json();
      const mats: any[][] = Array.isArray(data?.content?.materialsByMilestone) ? data.content.materialsByMilestone : [];
      const cur = mats?.[m]?.[s] || null;
      if (cur) setMaterial(cur);
      return mats;
    } catch (e: any) {
      setError(e.message || 'Gagal memuat materi');
      return [];
    }
  }, [roadmapId, m, s]);

  // Generate current node if missing
  useEffect(() => {
    let aborted = false;
    (async () => {
      if (material) return; // already present
      setLoading(true); setError(null);
      try {
        const res = await fetch(`/api/roadmaps/${roadmapId}/prepare-materials?m=${m}&s=${s}`, { method: 'POST' });
        if (!res.ok) {
          let msg = 'Gagal generate materi';
            try { const j = await res.json(); msg = j?.error || msg; } catch {}
          throw new Error(msg);
        }
        if (aborted) return;
        await fetchRoadmapAndExtract();
      } catch (e: any) {
        if (!aborted) setError(e.message || 'Gagal generate materi');
      } finally {
        if (!aborted) setLoading(false);
      }
    })();
    return () => { aborted = true; };
  }, [material, roadmapId, m, s, fetchRoadmapAndExtract]);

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
          body: JSON.stringify({ topic, details: bodyPreview })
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
  }, [material]);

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
      <div className="mt-2 whitespace-pre-wrap text-slate-700 leading-7">{material.body}</div>
      {Array.isArray(material.points) && material.points.length ? (
        <div className="mt-4">
          {material.points.map((p: string, pi: number) => (
            <div key={pi} className="font-semibold text-slate-800 mt-3">{p}</div>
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
      <div className="mt-10 flex items-center justify-between">
        <span />
        <a href={`/dashboard/roadmaps/${roadmapId}`} className="inline-flex items-center gap-2 text-slate-700 font-semibold">
          Kembali ke Roadmap
        </a>
      </div>
  {/* Background generation notice removed */}
    </article>
  );
}
