'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';

type Props = {
  seed: string;               // base seed (roadmap title/slug)
  width?: number;             // target width
  height?: number;            // target height
  className?: string;         // wrapper classes
  priority?: boolean;         // mark as priority for Next.js
  preloadId?: string;         // unique id to inject <link rel="preload">
  fallbackSrc?: string;       // local final fallback asset
  tries?: number;             // max distinct remote attempts before local fallback
};

export default function ReaderHeroImage({
  seed,
  width = 1200,
  height = 480,
  className,
  priority = false,
  preloadId,
  fallbackSrc = '/assets/heroimg.jpg',
  tries = 3,
}: Props) {
  // Internal state
  const [attempt, setAttempt] = useState(0);           // which remote attempt index
  const [loaded, setLoaded] = useState(false);        // remote (or fallback) image loaded
  const [failing, setFailing] = useState(false);      // remote chain exhausted – use local fallback

  // 1. Sanitize seed (remove punctuation that may cause high entropy or 404)
  const base = useMemo(() => {
    const cleaned = (seed || 'roadmap')
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9-_]/g, '')
      .toLowerCase()
      .slice(0, 48) || 'roadmap';
    return cleaned;
  }, [seed]);

  // 2. Derive a deterministic short hash for the seed to broaden collision domain
  const hash = useMemo(() => {
    let h = 0;
    for (let i = 0; i < base.length; i++) h = (h * 31 + base.charCodeAt(i)) >>> 0;
    return h.toString(16);
  }, [base]);

  // 3. Remote fallback seed list – rotate if picsum gives 404 for a specific hash/seed
  const fallbackSeeds = useMemo(() => [base, hash, 'learning', 'study-path', 'education', 'focus', 'abstract-shapes'], [base, hash]);

  // Current seed index limited by attempts
  const effectiveSeed = fallbackSeeds[Math.min(attempt, fallbackSeeds.length - 1)];
  const remoteUrl = `https://picsum.photos/seed/${encodeURIComponent(effectiveSeed)}/${width}/${height}`;

  // 4. Preload deterministic first remote (only once) if priority
  useEffect(() => {
    if (!priority || !preloadId) return;
    const id = `hero-preload-${preloadId}`;
    if (document.getElementById(id)) return;
    try {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'preload';
      link.as = 'image';
      link.href = remoteUrl; // first attempt URL
      document.head.appendChild(link);
    } catch {}
  }, [priority, preloadId, remoteUrl]);

  // 5. If all attempts exhausted -> mark failing for local fallback
  useEffect(() => {
    if (attempt >= tries) setFailing(true);
  }, [attempt, tries]);

  return (
    <div className={`rounded-xl overflow-hidden bg-slate-100 ${className || ''}`}>
      {!loaded && <div className="h-40 md:h-56 w-full animate-pulse bg-slate-200" />}
      {!failing && (
        <Image
          key={remoteUrl}
          src={remoteUrl}
          alt="Gambar materi"
          width={width}
          height={height}
            sizes="(max-width: 768px) 100vw, 768px"
          className={`w-full h-40 md:h-56 object-cover ${loaded ? '' : 'hidden'}`}
          priority={priority}
          onLoad={() => setLoaded(true)}
          onError={() => setAttempt((a) => (a + 1))}
          unoptimized={false}
        />
      )}
      {failing && (
        <Image
          src={fallbackSrc}
          alt="Gambar materi (fallback)"
          width={width}
          height={height}
          sizes="(max-width: 768px) 100vw, 768px"
          className="w-full h-40 md:h-56 object-cover"
          priority={priority}
        />
      )}
    </div>
  );
}
