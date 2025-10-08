/**
 * Endpoint: GET /api/roadmaps/:id/quiz
 * Purpose: Generate or retrieve milestone quiz (alternating MCQ / matching) based on generated materials.
 * Logic: Parity (milestone index even->mcq, odd->matching). Upgrades legacy stored formats; persists structured quiz data.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { PromptTemplate } from '@langchain/core/prompts';
import { githubChatCompletion } from '@/lib/ai/githubModels';
import { assertSameOrigin } from '@/lib/security';
import { deriveMatchingPairs } from '@/lib/quiz';

// Ensure JSON saved to Prisma doesn't contain undefined or sparse array holes
function sanitizeForJson(value: any): any {
  if (value === undefined) return null;
  if (Array.isArray(value)) {
    const arr: any[] = new Array(value.length);
    for (let i = 0; i < value.length; i++) arr[i] = sanitizeForJson(value[i]);
    return arr;
  }
  if (value && typeof value === 'object') {
    const out: any = {};
    for (const k of Object.keys(value)) out[k] = sanitizeForJson(value[k]);
    return out;
  }
  return value;
}

export async function GET(req: NextRequest, ctx: any) {
  const { id } = await (ctx as any).params;
  const session = (await getServerSession(authOptions as any)) as any;
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const url = new URL(req.url);
  const m = Number(url.searchParams.get('m') || '0');

  const roadmap = await (prisma as any).roadmap.findFirst({ where: { id, userId } });
  if (!roadmap) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const content: any = (roadmap as any).content || {};
  const byMilestone: any[][] = Array.isArray(content.materialsByMilestone) ? content.materialsByMilestone : [];
  const materials = byMilestone[m] || [];
  
  // Build comprehensive context from ALL content in this milestone's subbab materials
  const contextParts: string[] = materials.map((it, idx) => {
    const title = String(it.title || '').trim();
    const body = String(it.body || '').trim();
    
    // Include points/key takeaways
    let pointsSection = '';
    if (Array.isArray(it.points) && it.points.length) {
      pointsSection = `\n\nPoin-poin Penting:\n${it.points.map((p: string) => `- ${p}`).join('\n')}`;
    }
    
    // Include glossary/terms if available
    let glossarySection = '';
    if (Array.isArray(it.glossary) && it.glossary.length) {
      glossarySection = `\n\nIstilah Penting:\n${it.glossary.map((g: any) => `- ${g.term || g}: ${g.def || g.definition || ''}`).join('\n')}`;
    }
    
    // Include examples if available
    let examplesSection = '';
    if (Array.isArray(it.examples) && it.examples.length) {
      examplesSection = `\n\nContoh:\n${it.examples.map((ex: any, i: number) => `${i + 1}. ${typeof ex === 'string' ? ex : ex.description || ex.text || ''}`).join('\n')}`;
    }
    
    return `=== SUBBAB ${idx + 1}: ${title} ===\n\n${body}${pointsSection}${glossarySection}${examplesSection}\n`;
  });
  const context = contextParts.join('\n---\n\n');


  const storedQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? content.quizzesByMilestone : [];
  const parityType: 'mcq' | 'match' = (m % 2 === 0) ? 'mcq' : 'match';
  // Helper to build/persist matching from context (threshold >= 2)
  async function buildAndPersistMatchFromContext(): Promise<Array<{term:string;definition:string}>|null> {
    try {
      const prompt = new PromptTemplate({
        template: `Dari konteks materi berikut, buat 2-6 pasangan istilah dan definisi/singkatnya. Pastikan definisi dapat diverifikasi dari konteks.
Kembalikan HANYA JSON valid array berisi objek: {"term":"...","definition":"..."}.

Konteks Materi:
{context}`,
        inputVariables: ['context']
      });
      const p = await prompt.format({ context });
      let text = String(await githubChatCompletion([{ role: 'user', content: p } as any])).trim();
      if (text.startsWith('```')) {
        const first = text.indexOf('\n');
        const last = text.lastIndexOf('```');
        if (first !== -1 && last !== -1) text = text.slice(first + 1, last).trim();
      }
      const start = text.indexOf('[');
      const end = text.lastIndexOf(']');
      if (start !== -1 && end !== -1 && end > start) text = text.slice(start, end + 1);
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : [];
      let pairs = items
        .filter((it: any) => it && typeof it.term === 'string' && typeof it.definition === 'string')
        .map((it: any) => ({ term: String(it.term).slice(0, 120), definition: String(it.definition).slice(0, 240) }))
        .slice(0, 6);
      if (pairs.length < 2 && Array.isArray(materials) && materials.length) {
        const merged: any = { glossary: [], points: [], body: '' };
        for (const it of materials) {
          if (Array.isArray(it?.glossary)) merged.glossary.push(...it.glossary);
          if (Array.isArray(it?.points)) merged.points.push(...it.points);
          if (typeof it?.body === 'string') merged.body += (merged.body ? '\n\n' : '') + it.body;
        }
        const obj = deriveMatchingPairs(merged);
        pairs = Object.keys(obj).map(k => ({ term: k.slice(0,120), definition: String(obj[k]).slice(0,240) })).slice(0, 6);
      }
      if (pairs.length >= 2) {
  const newQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? [...content.quizzesByMilestone] : [];
  newQuizzes[m] = { type: 'match', data: pairs };
  const safeQuizzes = Array.from(newQuizzes, (x: any) => (x === undefined ? null : x));
  await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson({ ...(content || {}), quizzesByMilestone: safeQuizzes }) } });
        return pairs;
      }
    } catch {}
    return null;
  }

  // If stored quiz exists, return it — but if parity expects 'match' and stored is MCQ, try to upgrade to match once
  const stored = storedQuizzes[m];
  if (stored) {
    // Legacy array (assume MCQ)
    if (Array.isArray(stored) && stored.length) {
      if (parityType === 'match') {
        // Attempt upgrade to matching using context
        const upgraded = await buildAndPersistMatchFromContext();
        if (upgraded) return NextResponse.json({ type: 'match', pairs: upgraded });
      }
      return NextResponse.json({ type: 'mcq', questions: stored });
    }
    if (stored.type === 'mcq') {
      if (parityType === 'match') {
        const upgraded = await buildAndPersistMatchFromContext();
        if (upgraded) return NextResponse.json({ type: 'match', pairs: upgraded });
      }
      return NextResponse.json({ type: 'mcq', questions: stored.data || [] });
    }
    if (stored.type === 'match') {
      const pairs = Array.isArray(stored.data) ? stored.data : [];
      if (pairs.length >= 2) {
        return NextResponse.json({ type: 'match', pairs });
      }
      // Stored is empty or invalid; try to rebuild and persist
      const rebuilt = await buildAndPersistMatchFromContext();
      if (rebuilt && rebuilt.length >= 2) return NextResponse.json({ type: 'match', pairs: rebuilt });
      return NextResponse.json({ type: 'match', pairs: [] });
    }
  }
  if (!materials.length) {
    return NextResponse.json(parityType === 'mcq' ? { type: 'mcq', questions: [] } : { type: 'match', pairs: [] });
  }
  try {
    if (parityType === 'mcq') {
      const prompt = new PromptTemplate({
        template: `Buat PERSIS 5 soal pilihan ganda berbasis materi dari beberapa subbab di konteks berikut.
Kembalikan HANYA JSON valid dengan format:
[
 {"q":"...","choices":["A","B","C","D"],"answer":0}
]

PENTING - AMBIL ISI DARI SETIAP SUBBAB:
- Baca SEMUA subbab yang diberikan dalam konteks
- Buat soal yang menguji pemahaman ISI dari berbagai subbab
- Variasikan tipe soal: definisi, fungsi, cara kerja, perbedaan, penerapan
- Pastikan soal mencakup materi dari beberapa subbab yang berbeda (jangan hanya dari 1 subbab)

CONTOH SOAL YANG BAIK:
✅ "Apa yang dimaksud dengan X?" (jika X dijelaskan di subbab 1)
✅ "Bagaimana cara kerja Y?" (jika Y dijelaskan di subbab 2)
✅ "Apa perbedaan antara A dan B?" (jika A dan B dijelaskan di subbab berbeda)
✅ "Fungsi utama dari Z adalah..." (jika Z dijelaskan di subbab 3)
✅ "Kapan sebaiknya menggunakan metode X?" (jika X dijelaskan dalam konteks)

CONTOH SOAL YANG SALAH:
❌ "Subbab mana yang membahas tentang X?"
❌ "Di bagian mana dijelaskan tentang Y?"
❌ "Judul subbab yang membahas Z adalah..."
❌ "Materi X dibahas pada subbab nomor..."

ATURAN PENTING:
- Soal harus tentang ISI/KONTEN materi, bukan tentang lokasi/struktur pembahasan
- Gunakan informasi FAKTUAL dari konteks untuk membuat soal dan pilihan
- Setiap soal harus punya HANYA 1 jawaban benar
- Pilihan salah harus masuk akal (bisa dari subbab lain atau variasi konsep)
- 3-4 pilihan per soal
- Acak urutan pilihan
- Tingkat kesulitan pemula-menengah

Konteks Materi:
{context}
`,
        inputVariables: ['context']
      });
      const p = await prompt.format({ context });
      let text = String(await githubChatCompletion([{ role: 'user', content: p } as any])).trim();
      if (text.startsWith('```')) {
        const first = text.indexOf('\n');
        const last = text.lastIndexOf('```');
        if (first !== -1 && last !== -1) text = text.slice(first + 1, last).trim();
      }
      const start = text.indexOf('[');
      const end = text.lastIndexOf(']');
      if (start !== -1 && end !== -1 && end > start) text = text.slice(start, end + 1);
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : [];
      // Helper: shuffle choices while tracking correct index
      const shuffleWithAnswer = (choices: string[], answerIdx: number) => {
        const indexed = choices.map((c, i) => ({ c, i }));
        for (let i = indexed.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
        }
        const newChoices = indexed.map(x => x.c);
        const newAnswer = indexed.findIndex(x => x.i === answerIdx);
        return { newChoices, newAnswer: newAnswer >= 0 ? newAnswer : 0 };
      };
      const badStem = /subbab mana|bagian mana|judul subbab|judul bab|bagian berikut|di mana dibahas|materi mana|topik mana|pembahasan mana|dijelaskan di|dibahas pada|subbab yang|bagian yang membahas|termasuk dalam subbab|masuk ke subbab/i;
      const dedupe = new Set<string>();
      const cleaned = items
        .filter((it: any) => it && typeof it.q === 'string' && Array.isArray(it.choices) && typeof it.answer !== 'undefined')
        .map((it: any) => {
          const q = String(it.q).trim();
          let choices = it.choices.map((c: any) => String(c)).filter((s: string) => s && s.trim()).slice(0, 6);
          if (choices.length > 4) choices = choices.slice(0, 4);
          const rawAns = Math.max(0, Math.min((choices?.length || 1) - 1, Number(it.answer)));
          const { newChoices, newAnswer } = shuffleWithAnswer(choices, rawAns);
          return { q, choices: newChoices, answer: newAnswer };
        })
        .filter((it: any) => it.choices.length >= 3 && it.q.length >= 8 && !badStem.test(it.q))
        .filter((it: any) => {
          const key = it.q.toLowerCase();
          if (dedupe.has(key)) return false;
          dedupe.add(key);
          return true;
        })
        .slice(0, 5);
      if (cleaned.length) {
  const newQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? [...content.quizzesByMilestone] : [];
  newQuizzes[m] = { type: 'mcq', data: cleaned };
  const safeQuizzes = Array.from(newQuizzes, (x: any) => (x === undefined ? null : x));
  await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson({ ...(content || {}), quizzesByMilestone: safeQuizzes }) } });
        return NextResponse.json({ type: 'mcq', questions: cleaned });
      }
  } else {
      const prompt = new PromptTemplate({
    template: `Dari konteks materi berikut, buat 2-6 pasangan istilah dan definisi/singkatnya. Pastikan definisi dapat diverifikasi dari konteks.
Kembalikan HANYA JSON valid array berisi objek: {"term":"...","definition":"..."}.

Konteks Materi:
{context}`,
        inputVariables: ['context']
      });
      const p = await prompt.format({ context });
      let text = String(await githubChatCompletion([{ role: 'user', content: p } as any])).trim();
      if (text.startsWith('```')) {
        const first = text.indexOf('\n');
        const last = text.lastIndexOf('```');
        if (first !== -1 && last !== -1) text = text.slice(first + 1, last).trim();
      }
      const start = text.indexOf('[');
      const end = text.lastIndexOf(']');
      if (start !== -1 && end !== -1 && end > start) text = text.slice(start, end + 1);
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : [];
      const pairs = items
        .filter((it: any) => it && typeof it.term === 'string' && typeof it.definition === 'string')
        .map((it: any) => ({ term: String(it.term).slice(0, 120), definition: String(it.definition).slice(0, 240) }))
        .slice(0, 6);
      // Accept minimal viable 2+ pairs; if insufficient, fallback to deterministic derivation
      if (pairs.length >= 2) {
        const newQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? [...content.quizzesByMilestone] : [];
        newQuizzes[m] = { type: 'match', data: pairs };
        const safeQuizzes = Array.from(newQuizzes, (x: any) => (x === undefined ? null : x));
        await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson({ ...(content || {}), quizzesByMilestone: safeQuizzes }) } });
        return NextResponse.json({ type: 'match', pairs });
      }
      // Fallback: derive from materials when LLM doesn't provide enough pairs
      try {
        const merged: any = { glossary: [], points: [], body: '' };
        for (const it of materials) {
          if (Array.isArray(it?.glossary)) merged.glossary.push(...it.glossary);
          if (Array.isArray(it?.points)) merged.points.push(...it.points);
          if (typeof it?.body === 'string') merged.body += (merged.body ? '\n\n' : '') + it.body;
        }
        const obj = deriveMatchingPairs(merged);
        const dpairs = Object.keys(obj).map(k => ({ term: k.slice(0,120), definition: String(obj[k]).slice(0,240) })).slice(0, 6);
        if (dpairs.length >= 2) {
          const newQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? [...content.quizzesByMilestone] : [];
          newQuizzes[m] = { type: 'match', data: dpairs };
          const safeQuizzes = Array.from(newQuizzes, (x: any) => (x === undefined ? null : x));
          await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson({ ...(content || {}), quizzesByMilestone: safeQuizzes }) } });
          return NextResponse.json({ type: 'match', pairs: dpairs });
        }
        // Persist even single pair to avoid rework? Prefer minimum 2; else empty response.
      } catch {}
    }
  } catch {}
  // Default empty response respecting parity type
  return NextResponse.json(parityType === 'mcq' ? { type: 'mcq', questions: [] } : { type: 'match', pairs: [] });
}

export async function POST(req: NextRequest, ctx: any) {
  const { id } = await (ctx as any).params;
  const session = (await getServerSession(authOptions as any)) as any;
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try { assertSameOrigin(req as any); } catch (e: any) { return NextResponse.json({ error: 'Forbidden' }, { status: e?.status || 403 }); }
  const body = await req.json();
  const {
    milestoneIndex,
    score,
    passed,
    answers,
    attemptId,
  } = body as { milestoneIndex: number; score?: number; passed?: boolean; answers?: Record<string, any>; attemptId?: string };

  const roadmap = await (prisma as any).roadmap.findFirst({ where: { id, userId }, include: { progress: true } });
  if (!roadmap) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const safeMi = Math.max(0, Math.min(999, Number(milestoneIndex) || 0));
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const key = `quiz-m-${safeMi}`;
  const map = (roadmap as any).progress?.completedTasks || {};
  // Store last score and last answers; don't enforce pass gating here
  map[key] = {
    passed: !!passed, // kept for backward compatibility; UI no longer gates
    score: safeScore,
    answers: answers || null,
    attemptId: attemptId || null,
    updatedAt: new Date().toISOString(),
  };

  const updated = await (prisma as any).roadmapProgress.upsert({
    where: { roadmapId: id },
    create: { roadmapId: id, completedTasks: map, percent: (roadmap as any).progress?.percent || 0 },
    update: { completedTasks: map },
  });
  return NextResponse.json(updated);
}
