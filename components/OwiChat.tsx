"use client";
import React, { FormEvent, useCallback, useRef, useEffect, useState } from 'react';
import Image from 'next/image';
import { Send } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface OwiMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface OwiChatProps {
  messages: OwiMessage[];
  input: string;
  onInputChange: (v: string) => void;
  onSend: (text: string) => Promise<void> | void;
  disabled?: boolean;
  maxLength?: number;
  loading?: boolean;
  mascotSrc?: string;
  onTooLong?: (len: number, max: number) => void;
}

const DEFAULT_MAX = 500;

const AI_THINKING = [
  'Menganalisis instruksi terakhirmu…',
  'Memetakan perubahan roadmap terbaik…',
  'Menilai dampak ke milestone lain…',
  'Memilih referensi yang paling relevan…'
] as const;

const AssistantBubble = ({ content, mascotSrc }: { content: string; mascotSrc: string }) => (
  <div className="flex w-full justify-start">
    <div className="mr-2 mt-0.5 flex-shrink-0">
  <Image src={mascotSrc} alt="Owi" width={24} height={24} className="w-6 h-6 rounded-full ring-1 ring-slate-300 dark:ring-slate-600 object-cover" />
    </div>
    <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-[#dbeafe] dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-4 py-3 text-sm whitespace-pre-wrap shadow-sm border border-[#bfdbfe] dark:border-slate-700">
      {content}
    </div>
  </div>
);

const UserBubble = ({ content }: { content: string }) => (
  <div className="flex w-full justify-end">
    <div className="max-w-[80%] rounded-2xl rounded-br-md bg-[#bfdbfe] dark:bg-blue-900/30 text-slate-900 dark:text-slate-100 px-4 py-3 text-sm whitespace-pre-wrap shadow-sm border border-[#93c5fd] dark:border-blue-800">
      {content}
    </div>
  </div>
);

export function OwiChat({ messages, input, onInputChange, onSend, disabled, maxLength = DEFAULT_MAX, loading, mascotSrc = '/assets/mascot.webp', onTooLong }: OwiChatProps) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [thoughtIndex, setThoughtIndex] = useState(0);

  // Auto-scroll ketika pesan baru muncul
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    try { el.scrollTop = el.scrollHeight; } catch {}
  }, [messages, loading]);

  useEffect(() => {
    if (!loading) {
      setThoughtIndex(0);
      return;
    }
    setThoughtIndex(0);
    const id = window.setInterval(() => {
      setThoughtIndex((prev) => (prev + 1) % AI_THINKING.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [loading]);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (disabled || loading) return;
    const val = input.trim();
    if (!val) return;
    if (val.length > maxLength) {
      onTooLong?.(val.length, maxLength);
      return;
    }
    await onSend(val);
  }, [disabled, loading, input, maxLength, onSend, onTooLong]);

  return (
    <div className="flex flex-col h-full">
  <div ref={listRef} className="flex-1 overflow-y-auto px-2 py-4 space-y-4">
        {messages.length === 0 && !loading ? (
          <div className="text-xs text-slate-500 dark:text-slate-400">Ketik instruksi, misal: &quot;Tambahkan milestone untuk interview&quot; atau &quot;Selesaikan dalam 6 minggu&quot;.</div>
        ) : (
          messages.map((m, i) => m.role === 'assistant'
            ? <AssistantBubble key={i} content={m.content} mascotSrc={mascotSrc} />
            : <UserBubble key={i} content={m.content} />
          )
        )}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-[#dbeafe] dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-2xl rounded-bl-md px-4 py-3 text-sm shadow-sm border border-[#bfdbfe] dark:border-slate-700 flex flex-col gap-2">
              <span className="inline-flex gap-1">
                <span className="size-1.5 rounded-full bg-slate-500/80 dark:bg-slate-400/80 animate-pulse" />
                <span className="size-1.5 rounded-full bg-slate-500/80 dark:bg-slate-400/80 animate-pulse [animation-delay:120ms]" />
                <span className="size-1.5 rounded-full bg-slate-500/80 dark:bg-slate-400/80 animate-pulse [animation-delay:240ms]" />
              </span>
              <span className="ai-thought-text text-[11px] font-medium text-transparent bg-clip-text">
                {AI_THINKING[thoughtIndex] ?? AI_THINKING[0]}
              </span>
            </div>
          </div>
        )}
      </div>
      <form ref={formRef} onSubmit={handleSubmit} className="border-t border-slate-200 dark:border-slate-800 pt-3 flex items-center gap-2" aria-busy={loading}>
        <input
          ref={inputRef}
          value={input}
          onChange={(e)=>onInputChange(e.target.value)}
          placeholder="Tulis instruksi edit…"
          disabled={loading || disabled}
          maxLength={maxLength + 1}
          className={cn('flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60', input.length > maxLength && 'outline outline-red-400')}
        />
        <button type="submit" disabled={loading || disabled || !input.trim()} className="relative rounded-lg bg-blue-600 dark:bg-blue-700 text-white p-2 sm:p-2.5 flex items-center justify-center disabled:bg-slate-400 dark:disabled:bg-slate-700 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500" aria-label={loading ? 'Mengirim...' : 'Kirim pesan'}>
          {loading ? (
            <span className="h-4 w-4 rounded-full border-2 border-white/60 border-t-transparent animate-spin" aria-hidden />
          ) : (
            <Send className="h-4 w-4" aria-hidden />
          )}
        </button>
      </form>
      <div className="pt-1 pb-2 flex justify-end pr-1">
        <span className="text-[10px] text-slate-400 dark:text-slate-500 select-none">{input.length}/{maxLength}</span>
      </div>
      <style jsx>{`
        @keyframes ai-thought-shimmer {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .ai-thought-text {
          background-image: linear-gradient(90deg, #6b7280, #d1d5db, #6b7280);
          background-size: 200% 100%;
          animation: ai-thought-shimmer 3.2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

export default OwiChat;
