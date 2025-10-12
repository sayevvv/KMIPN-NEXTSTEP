"use client";
import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { Send } from 'lucide-react';

type ReaderContext = { title: string; body: string; points?: string[]; roadmapId?: string; m?: number; s?: number } | null;

export default function ReaderAssistantBubble() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [a, setA] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [ctx, setCtx] = useState<ReaderContext>(null);
  const [slideIn, setSlideIn] = useState(false);
  const [showNotice, setShowNotice] = useState(true);
  const [suspended, setSuspended] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const composingRef = useRef(false);

  // Personalization for empty state greeting
  const firstName = useMemo(() => {
    const nm = session?.user?.name || '';
    const f = nm.trim().split(/\s+/)[0];
    return f || 'Kamu';
  }, [session?.user?.name]);
  const basePhrase = 'Jangan malu buat tanya!';

  // Listen for context updates from reader page
  useEffect(() => {
    function onCtx(e: any) {
      if (!e?.detail) return;
      const incoming = e.detail as ReaderContext;
      if (!incoming) return;
      setCtx(prev => {
        if (!prev) return incoming;
        // Shallow compare key fields to avoid unnecessary state updates
        if (
          prev.title === incoming.title &&
          prev.body === incoming.body &&
          prev.m === incoming.m &&
          prev.s === incoming.s &&
          prev.roadmapId === incoming.roadmapId
        ) return prev;
        return { ...prev, ...incoming };
      });
    }
    window.addEventListener('reader:context', onCtx as any);
    return () => window.removeEventListener('reader:context', onCtx as any);
  }, []);

  // External open trigger (right panel button)
  useEffect(() => {
    function onOpenReq(e: any) {
      if (e?.detail === 'open') setOpen(true);
    }
    window.addEventListener('owi:open', onOpenReq as any);
    return () => window.removeEventListener('owi:open', onOpenReq as any);
  }, []);

  useEffect(() => {
    function onOutlineToggle(e: any) {
      const openOverlay = Boolean(e?.detail?.open);
      setSuspended(openOverlay);
      if (openOverlay) setOpen(false);
    }
    window.addEventListener('reader:outline-toggle', onOutlineToggle as any);
    return () => window.removeEventListener('reader:outline-toggle', onOutlineToggle as any);
  }, []);

  // Trigger slide-in animation when opening
  useEffect(() => {
    if (open) {
      const id = requestAnimationFrame(() => setSlideIn(true));
      return () => cancelAnimationFrame(id);
    }
    setSlideIn(false);
  }, [open]);

  async function ask() {
    const question = q.trim();
    if (!question || loading) return;
    setLoading(true);
    setHistory((h) => [...h, { role: 'user', content: question }]);
    setQ(''); // Clear input immediately after send
    
    try {
      // Build robust context: prefer received reader context; otherwise parse from URL
      let payloadContext: ReaderContext = ctx;
      try {
        const url = new URL(window.location.href);
        const sp = url.searchParams;
        const mParam = Number(sp.get('m') || '0') || 0;
        const sParam = Number(sp.get('s') || '0') || 0;
        const match = url.pathname.match(/\/dashboard\/roadmaps\/([^/]+)/);
        const rid = match?.[1];
        if (!payloadContext) payloadContext = { title: '', body: '', points: [], roadmapId: rid, m: mParam, s: sParam };
        else {
          // Augment identifiers if missing
          if (!payloadContext.roadmapId && rid) payloadContext.roadmapId = rid;
          if (typeof payloadContext.m !== 'number') payloadContext.m = mParam;
          if (typeof payloadContext.s !== 'number') payloadContext.s = sParam;
        }
      } catch {}

      const res = await fetch('/api/reader/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, context: payloadContext, history }),
      });
      const data = await res.json().catch(() => ({}));
      const answer = data?.answer || 'Maaf, saya tidak menemukan jawabannya pada materi ini.';
      setA(answer);
      setHistory((h) => [...h, { role: 'assistant', content: answer }]);
      // reset input height
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
          textareaRef.current.focus();
        }
      });
  } catch {
      setA('Terjadi kesalahan. Coba lagi nanti.');
    } finally {
      setLoading(false);
    }
  }

  // Auto-resize textarea with content
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 192) + 'px'; // cap ~12rem
  }, [q]);

  return (
    <>
      {/* Launcher */}
      {!suspended && !open && (
        <div className="fixed z-50" style={{ bottom: 'calc(1.5rem + env(safe-area-inset-bottom,0px))', right: 'calc(1.5rem + env(safe-area-inset-right,0px))' }}>
          <button
            onClick={() => setOpen(true)}
            aria-label="Buka Owi"
            className="group relative h-16 w-16 rounded-full shadow-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center hover:shadow-xl transition-all"
          >
            <Image src="/assets/mascot.webp" alt="Owi" width={64} height={64} className="object-contain" />
            <div className="absolute right-full top-1/2 -translate-y-1/2 -translate-x-3 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md rounded-2xl px-4 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">Bingung? Tanya Owi!</div>
            </div>
          </button>
        </div>
      )}
      {/* Unified adaptive panel */}
  {!suspended && open && (
        <div className="fixed inset-0 z-50 flex items-end justify-end pointer-events-none p-3 sm:p-6">
          {/* Backdrop small screens */}
          <div className="absolute inset-0 bg-black/10 sm:bg-transparent" onClick={() => setOpen(false)} />
          <div className={`relative w-full sm:w-[22rem] md:w-[22rem] max-h-[88vh] h-[540px] sm:h-[560px] rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b0b0b] flex flex-col pointer-events-auto overflow-hidden transform transition-all duration-300 ${slideIn ? 'translate-y-0 sm:translate-x-0 opacity-100' : 'translate-y-2 sm:translate-y-4 sm:translate-x-4 opacity-0'} ml-auto`}> 
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-white to-slate-50 dark:from-[#0b0b0b] dark:to-slate-900">
              <div className="relative w-10 h-10 flex-shrink-0">
                <Image src="/assets/mascot.webp" alt="Owi" fill sizes="40px" className="object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-800 dark:text-white leading-tight">Owi – Asisten Belajarmu</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Bingung? Tanya Owi!</div>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Tutup" className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800">
                ×
              </button>
            </div>
            {showNotice && (
              <div className="px-4 pt-2 pb-2 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0b0b0b]/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:supports-[backdrop-filter]:bg-[#0b0b0b]/60 text-[11px]">
                <div className="flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex-shrink-0">AI</span>
                  <p className="leading-snug flex-1">Ini konten AI generated, jangan lupa belajar dari sumber lain juga & cek sumber ya!</p>
                  <button
                    type="button"
                    onClick={() => setShowNotice(false)}
                    className="ml-2 mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Sembunyikan peringatan"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
            <div className="relative flex-1 overflow-y-auto p-4 space-y-3 bg-gradient-to-b from-white to-slate-50/40 dark:from-[#0b0b0b] dark:to-slate-900/40 flex flex-col" role="log" aria-live="polite" aria-relevant="additions" aria-atomic="false">
              {history.length === 0 && !a && (
                <div className="flex flex-col items-center justify-center text-center gap-4 w-full max-w-xs mx-auto flex-1 py-6">
                  <div>
                    <div className="text-lg font-extrabold leading-snug text-slate-700 dark:text-white">{firstName},</div>
                    <div className="mt-1 text-[13px] text-slate-600 dark:text-slate-300">Tanya apa saja tentang bagian materi ini.</div>
                  </div>
                  <div className="text-[11px] text-slate-400 dark:text-slate-500 max-w-[14rem] leading-snug">Privasi terjaga. Konteks hanya materi aktif & riwayat tanya sebelumnya.</div>
                </div>
              )}
              {history.map((m,i)=>(
                <div key={i} className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap shadow-sm ${m.role==='user' ? 'ml-auto bg-blue-600 text-white rounded-br-md' : 'mr-auto bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-md border border-slate-200 dark:border-slate-700'}`}>{m.content}</div>
              ))}
              {a && history.length===0 && (
                <div className="max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap shadow-sm mr-auto bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-md border border-slate-200 dark:border-slate-700">{a}</div>
              )}
            </div>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b0b0b]">
              <form
                onSubmit={(e)=>{ e.preventDefault(); ask(); }}
                className="border border-slate-200 dark:border-slate-700 rounded-lg flex items-center gap-2 focus-within:ring-2 focus-within:ring-blue-500/60 bg-white dark:bg-slate-900"
                aria-label="Kirim pertanyaan ke Owi"
              >
                <label htmlFor="owi-chat-input" className="sr-only">Pertanyaan</label>
                <textarea
                  id="owi-chat-input"
                  ref={textareaRef}
                  value={q}
                  onChange={(e)=>setQ(e.target.value)}
                  onCompositionStart={()=>{ composingRef.current = true; }}
                  onCompositionEnd={()=>{ composingRef.current = false; }}
                  onKeyDown={(e)=>{ if(e.key==='Enter' && !e.shiftKey && !composingRef.current){ e.preventDefault(); ask(); } }}
                  placeholder="Tulis pertanyaan tentang materi ini…"
                  className="flex-1 max-h-48 overflow-hidden resize-none border-none outline-none focus:outline-none bg-transparent dark:text-white px-3 py-2 text-sm leading-5"
                  rows={1}
                  autoComplete="off"
                  enterKeyHint="send"
                  spellCheck
                  maxLength={1000}
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || q.trim().length===0}
                  className="flex-shrink-0 rounded-lg bg-blue-600 dark:bg-blue-700 text-white p-2 sm:p-2.5 mr-1.5 my-1.5 flex items-center justify-center disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
                  aria-label="Kirim pertanyaan"
                >
                  {loading ? (
                    <span className="h-4 w-4 rounded-full border-2 border-white/60 border-t-transparent animate-spin" aria-hidden />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden />
                  )}
                </button>
              </form>
              {ctx ? <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 truncate">Konteks: {ctx.title}</div> : <div className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">Konteks materi belum dimuat</div>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
