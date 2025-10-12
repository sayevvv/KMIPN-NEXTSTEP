"use client";

import React from "react";
import { Lightbulb, ArrowRight } from "lucide-react";
import { Dialog, Transition } from "@headlessui/react";
import { Fragment } from "react";

type Question = {
  q: string;
  choices: string[];
  answer: number;
};

type ChoiceEntry = { index: number; text: string; isCorrect: boolean };

type QuizClientProps = {
  roadmapId: string;
  milestoneIndex: number;
  topic: string;
  nextHref?: string;
  nextTopic?: string;
};

export default function QuizClient({ roadmapId, milestoneIndex, topic: _topic, nextHref, nextTopic }: QuizClientProps) {
  const [loading, setLoading] = React.useState(true);
  const [questions, setQuestions] = React.useState<Question[]>([]);
  const [answers, setAnswers] = React.useState<Record<number, number>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [score, setScore] = React.useState<number | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const [lastSavedScore, setLastSavedScore] = React.useState<number | null>(null);
  const [explanations, setExplanations] = React.useState<string[] | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [analysisLoading, setAnalysisLoading] = React.useState(false);
  const [analysisText, setAnalysisText] = React.useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [locked, setLocked] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [attemptId] = React.useState(() => crypto.randomUUID());

  const storageKey = React.useMemo(() => `quizState:${roadmapId}:${milestoneIndex}`, [roadmapId, milestoneIndex]);
  const restoredRef = React.useRef(false);
  const analysisRef = React.useRef<HTMLDivElement | null>(null);

  const MAX_WORDS = 120;
  const truncateWords = React.useCallback((text: string, maxWords = MAX_WORDS) => {
    const words = text.trim().split(/\s+/);
    if (words.length <= maxWords) return text.trim();
    return words.slice(0, maxWords).join(" ") + "…";
  }, []);

  const stripChoicePrefix = React.useCallback((text: string) => {
    const trimmed = String(text ?? "").trim();
    if (!trimmed) return "";
    const withoutPrefix = trimmed
      .replace(/^\s*([A-Za-z]|[0-9])[\.\)\-:]\s+/, "")
      .replace(/^\s*([A-Za-z]|[0-9])\s{2,}/, "")
      .trim();
    return withoutPrefix || trimmed;
  }, []);

  const buildAnalysisMCQ = React.useCallback((qs: Question[], ans: Record<number, number>, exps: string[] | null, sc: number) => {
    const total = qs.length;
    const correctIdx: number[] = [];
    const wrongIdx: number[] = [];
    qs.forEach((q, i) => {
      if (ans[i] === q.answer) correctIdx.push(i);
      else wrongIdx.push(i);
    });
    const parts: string[] = [];
    parts.push(`Ringkasan: kamu menjawab ${correctIdx.length}/${total} benar (${sc}%).`);
    if (correctIdx.length) parts.push(`Tepat pada nomor: ${correctIdx.map((i) => i + 1).join(", ")}.`);
    if (wrongIdx.length) {
      const hints = wrongIdx.slice(0, 3).map((i) => {
        const stem = qs[i]?.q || "";
        const hint = exps && exps[i] ? exps[i] : "";
        const stemShort = stem.replace(/\s+/g, " ").slice(0, 80);
        const hintShort = hint ? " — " + hint.replace(/\s+/g, " ").slice(0, 120) : "";
        return `(${i + 1}) ${stemShort}${hintShort}`;
      });
      parts.push(`Perlu ditinjau: ${hints.join("; ")}.`);
    }
    parts.push("Saran: fokus pada konsep dasar yang keliru, lalu ulangi kuis untuk menguatkan pemahaman.");
    return truncateWords(parts.join(" "), MAX_WORDS);
  }, [truncateWords]);

  const resetAll = React.useCallback(() => {
    setSubmitted(false);
    setScore(null);
    setExplanations(null);
    setAnalysisText(null);
    setAnalysisLoading(false);
    setLocked(false);
    setAnswers({});
    setToast(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {}
  }, [storageKey]);

  const loadQuiz = React.useCallback(async ({ force = false }: { force?: boolean } = {}) => {
    if (force) {
      resetAll();
      restoredRef.current = false;
    }
    setLoading(true);
    setError(null);
    setToast(null);
    try {
      const params = new URLSearchParams({ m: String(milestoneIndex) });
      if (force) params.set("force", "1");
      const res = await fetch(`/api/roadmaps/${roadmapId}/quiz?${params.toString()}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Gagal membuat kuis");
      }
      const normalized: Question[] = Array.isArray(data?.questions)
        ? data.questions
            .filter((item: any) => item && typeof item.q === "string" && Array.isArray(item.choices) && typeof item.answer === "number")
            .map((item: any) => {
              const rawAnswer = Math.max(0, Math.min(Array.isArray(item.choices) ? item.choices.length - 1 : 0, Number(item.answer) || 0));
              const entries: ChoiceEntry[] = Array.isArray(item.choices)
                ? item.choices
                    .map((choice: any, idx: number): ChoiceEntry => ({ index: idx, text: stripChoicePrefix(choice), isCorrect: idx === rawAnswer }))
                    .filter((entry: ChoiceEntry) => Boolean(entry.text))
                : [];
              if (entries.length < 3) return null;
              let trimmed: ChoiceEntry[] = entries.slice(0, 4);
              if (!trimmed.some((entry: ChoiceEntry) => entry.isCorrect)) {
                const correctEntry = entries.find((entry: ChoiceEntry) => entry.isCorrect);
                if (correctEntry) {
                  const others = entries.filter((entry: ChoiceEntry) => entry.index !== correctEntry.index);
                  trimmed = [correctEntry, ...others.slice(0, 3)];
                  trimmed.sort((a: ChoiceEntry, b: ChoiceEntry) => a.index - b.index);
                }
              }
              const answer = trimmed.findIndex((entry: ChoiceEntry) => entry.isCorrect);
              if (answer < 0) return null;
              return {
                q: String(item.q).trim(),
                choices: trimmed.map((entry: ChoiceEntry) => entry.text),
                answer,
              };
            })
            .filter(Boolean) as Question[]
        : [];
      setQuestions(normalized);

      // Attempt to restore previous state from storage (once)
      try {
        if (!restoredRef.current) {
          const raw = typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
          if (raw) {
            const saved = JSON.parse(raw);
            if (saved && typeof saved === "object") {
              setAnswers(saved.answers || {});
              if (saved.submitted) {
                setSubmitted(true);
                setLocked(true);
                const sc = typeof saved.score === "number" ? saved.score : 0;
                setScore(sc);
                try {
                  setAnalysisText(buildAnalysisMCQ(normalized, saved.answers || {}, null, sc));
                } catch {}
                setAnalysisLoading(false);
              }
            }
          }
        }
      } catch {}
      restoredRef.current = true;

      // Load previous score if exists on progress
      try {
        const prog = await fetch(`/api/roadmaps/${roadmapId}/progress`);
        if (prog.ok) {
          const pj = await prog.json();
          const prev = pj?.completedTasks?.[`quiz-m-${milestoneIndex}`]?.score;
          if (typeof prev === "number") setLastSavedScore(prev);
        }
      } catch {}
    } catch (e: any) {
      setQuestions([]);
      setError(e?.message || "Gagal memuat kuis");
    } finally {
      setLoading(false);
    }
  }, [buildAnalysisMCQ, milestoneIndex, resetAll, roadmapId, storageKey, stripChoicePrefix]);

  const allAnswered = React.useMemo(() => {
    if (!questions.length) return false;
    for (let i = 0; i < questions.length; i++) {
      if (typeof answers[i] !== "number") return false;
    }
    return true;
  }, [answers, questions]);

  const handleRegenerate = React.useCallback(() => {
    loadQuiz({ force: true });
  }, [loadQuiz]);

  React.useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  // Persist state changes to localStorage
  React.useEffect(() => {
    if (loading) return;
    try {
      const payload = { answers, submitted, locked, score };
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {}
  }, [answers, submitted, locked, score, storageKey, loading]);

  const submit = async () => {
    if (submitting) return;
    if (!allAnswered) {
      setToast("Jawab semua pertanyaan terlebih dahulu.");
      return;
    }
    setSubmitting(true);
    setAnalysisText(null);
    setAnalysisLoading(true);
    setLocked(true); // lock answers as soon as submit is confirmed

    const total = questions.length || 0;
    let correct = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.answer) correct += 1;
    });
    const sc = total ? Math.round((correct / total) * 100) : 0;
    setScore(sc);
    setSubmitted(true);
    // Show initial analysis immediately (without per-question explanations)
    try {
      setAnalysisText(buildAnalysisMCQ(questions, answers, null, sc));
    } catch {}

    // Scroll to analysis section smoothly
    setTimeout(() => {
      if (analysisRef.current) {
        analysisRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);

    // Save answers and score (no pass gating)
    try {
      const resp = await fetch(`/api/roadmaps/${roadmapId}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneIndex, score: sc, passed: true, answers, attemptId }),
      });
      if (resp?.ok) setLastSavedScore(sc);
    } catch {}

    // Fetch explanations for MCQ using Gemini
    try {
      const ex = await fetch(`/api/roadmaps/${roadmapId}/quiz/explanations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneIndex }),
      });
      if (ex.ok) {
        const ej = await ex.json();
        if (Array.isArray(ej?.explanations)) {
          setExplanations(ej.explanations);
          setAnalysisText(buildAnalysisMCQ(questions, answers, ej.explanations, sc));
        }
      }
    } catch {}
    finally {
      setAnalysisLoading(false);
      setSubmitting(false);
    }
  };

  if (loading) return <div className="text-slate-500 dark:text-slate-400">Membuat kuis…</div>;
  if (error) {
    return (
      <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4 text-red-700 dark:text-red-400">
        <p className="font-semibold">{error}</p>
        <p className="mt-1 text-sm">Klik generate ulang untuk mencoba membuat kuis baru.</p>
        <button onClick={handleRegenerate} className="mt-4 inline-flex items-center rounded-md bg-red-600 dark:bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 dark:hover:bg-red-600" disabled={loading}>
          Generate Ulang
        </button>
      </div>
    );
  }
  if (!questions.length) {
    return (
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-4 text-slate-700 dark:text-slate-300">
        <p className="font-medium">Kuis belum tersedia untuk milestone ini.</p>
        <p className="mt-1 text-sm">Coba generate ulang jika materi sudah lengkap.</p>
        <button onClick={handleRegenerate} className="mt-4 inline-flex items-center rounded-md bg-blue-600 dark:bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 dark:hover:bg-blue-600" disabled={loading}>
          Generate Ulang
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Confirm Submit Modal */}
      <Transition.Root show={confirmOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={setConfirmOpen}>
          <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-150" leaveFrom="opacity-100" leaveTo="opacity-0">
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child as={Fragment} enter="ease-out duration-200" enterFrom="opacity-0 translate-y-2 sm:translate-y-0 sm:scale-95" enterTo="opacity-100 translate-y-0 sm:scale-100" leave="ease-in duration-150" leaveFrom="opacity-100 translate-y-0 sm:scale-100" leaveTo="opacity-0 translate-y-2 sm:translate-y-0 sm:scale-95">
                <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 text-left align-middle shadow-xl transition-all dark:border-white/10 dark:bg-[#0b0b0b]">
                  <Dialog.Title className="text-base font-semibold text-slate-900 dark:text-white">Kumpulkan Jawaban?</Dialog.Title>
                  <div className="mt-2 text-sm text-slate-600 dark:text-neutral-300">
                    Menekan Submit akan mengunci jawabanmu, menampilkan hasil kuis, dan menonaktifkan pilihan jawaban.
                  </div>
                  <div className="mt-5 flex justify-end gap-2">
                    <button onClick={() => setConfirmOpen(false)} className="rounded-md px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-neutral-200 dark:hover:bg-white/5">
                      Batal
                    </button>
                    <button onClick={() => { setConfirmOpen(false); submit(); }} className="rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                      Submit
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition.Root>

      {toast && (
        <div className="mb-4 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          {toast}
        </div>
      )}

      {submitted && (
        <div className="mb-6" ref={analysisRef}>
          {analysisLoading ? (
            <div className="rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 via-slate-100 to-slate-50 p-4 dark:border-white/10 dark:from-white/5 dark:via-white/10 dark:to-white/5">
              <div className="animate-pulse space-y-3">
                <div className="h-4 w-32 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-3 w-full rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-3 w-11/12 rounded bg-slate-200 dark:bg-white/10" />
                <div className="h-3 w-10/12 rounded bg-slate-200 dark:bg-white/10" />
              </div>
            </div>
          ) : analysisText ? (
            <div className="rounded-xl border border-slate-200 p-4 shadow-sm bg-white/90 dark:border-white/10 dark:bg-white/5">
              <div className="mb-2 inline-flex items-center gap-2 text-slate-900 dark:text-white">
                <Lightbulb className="h-4 w-4 text-amber-500" />
                <span className="text-sm font-semibold">Analisis Ringkas</span>
              </div>
              <p className="text-sm leading-6 text-slate-700 dark:text-neutral-300">{analysisText}</p>
            </div>
          ) : null}
        </div>
      )}

      <ol className="space-y-6">
        {questions.map((q, i) => (
          <li key={i} className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 bg-white dark:bg-[#0b0b0b]">
            <div className="font-medium text-slate-800 dark:text-white">
              {i + 1}. {q.q}
            </div>
            <div className="mt-3 grid gap-2">
              {q.choices.map((c, ci) => (
                <label
                  key={ci}
                  className={`flex items-center gap-2 rounded-lg border p-2 ${locked || submitted ? "opacity-70 cursor-not-allowed" : "cursor-pointer"} ${answers[i] === ci ? "border-blue-500 dark:border-blue-600 bg-blue-50 dark:bg-blue-900/30" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-900"}`}
                >
                  <input
                    type="radio"
                    name={`q-${i}`}
                    className="accent-blue-600"
                    checked={answers[i] === ci}
                    disabled={locked || submitted}
                    onChange={() => setAnswers((prev) => ({ ...prev, [i]: ci }))}
                  />
                  <span className="dark:text-slate-200">{stripChoicePrefix(c)}</span>
                </label>
              ))}
            </div>
            {submitted && (
              (() => {
                const isCorrect = answers[i] === q.answer;
                const scheme = isCorrect ? "bg-green-50 dark:bg-green-950/30 text-green-800 dark:text-green-400 border-green-200 dark:border-green-900" : "bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-400 border-red-200 dark:border-red-900";
                const correctChoice = stripChoicePrefix(q.choices[q.answer] ?? "");
                return (
                  <div className={`mt-3 rounded-md border p-3 text-sm ${scheme}`}>
                    <div className="font-semibold mb-1">{isCorrect ? "Benar" : "Salah"}</div>
                    <p className="mb-1">
                      <span className="font-medium">Kunci:</span> {correctChoice}
                    </p>
                    {explanations && explanations[i] && <p>{explanations[i]}</p>}
                  </div>
                );
              })()
            )}
          </li>
        ))}
      </ol>

      <div className="mt-6 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          {!submitted && (
            <button
              onClick={() => {
                if (allAnswered) {
                  setConfirmOpen(true);
                  setToast(null);
                } else {
                  setToast("Jawab semua pertanyaan terlebih dahulu.");
                }
              }}
              disabled={submitting || !allAnswered}
              className="rounded-lg bg-blue-600 dark:bg-blue-700 text-white px-4 py-2 text-sm font-semibold hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-60"
            >
              Selesai
            </button>
          )}
          {submitted && (
            <button onClick={resetAll} className="rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white px-4 py-2 text-sm font-semibold hover:bg-slate-300 dark:hover:bg-slate-600">
              Coba Lagi
            </button>
          )}
          {submitted && score !== null && <div className={`text-sm font-semibold ${score >= 60 ? "text-green-600 dark:text-green-400" : "text-slate-700 dark:text-slate-300"}`}>Skor: {score}%</div>}
          {!submitted && lastSavedScore !== null && <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">Skor Terakhir: {lastSavedScore}%</div>}
          {!submitted && !allAnswered && questions.length > 0 && <div className="text-xs font-medium text-amber-600 dark:text-amber-400">Jawab semua pertanyaan untuk melanjutkan.</div>}
        </div>
        <div className="shrink-0">
          {nextHref && (
            <a href={nextHref} className="group inline-flex items-center gap-2 rounded-lg bg-green-600 dark:bg-green-700 text-white px-4 py-2 text-sm font-semibold hover:bg-green-700 dark:hover:bg-green-600">
              <span>Ke Materi {nextTopic ? nextTopic : "Berikutnya"}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
