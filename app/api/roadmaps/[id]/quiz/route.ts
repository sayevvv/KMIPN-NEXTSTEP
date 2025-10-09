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
import { QuizPayload } from '@/lib/quizServer';

type McqQuestion = { q: string; choices: string[]; answer: number };

const BAD_STEM_REGEX = /(subbab|bagian|materi|topik)\s+(mana|apa|berapa)|judul\s+subbab|dibahas\s+pada|terdapat\s+di\s+subbab|termasuk\s+subbab|bagian\s+ini\s+membahas/i;

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function sanitizeSentence(text: string, maxLength = 220): string {
  const clean = String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/[\t\r\n]+/g, ' ')
    .trim();
  return clean.length > maxLength ? clean.slice(0, maxLength - 1) + '…' : clean;
}

function isLowQualityMcq(questions: McqQuestion[] | undefined): boolean {
  if (!Array.isArray(questions) || questions.length < 3) return true;
  let banned = 0;
  const stems = new Set<string>();
  for (const q of questions) {
    if (!q || typeof q.q !== 'string' || !Array.isArray(q.choices) || q.choices.length < 3) {
      banned++;
      continue;
    }
    if (BAD_STEM_REGEX.test(q.q)) banned++;
    const key = q.q.slice(0, 24).toLowerCase();
    stems.add(key);
  }
  const usable = questions.length - banned;
  if (usable < 3) return true;
  if (stems.size < Math.max(2, Math.ceil(questions.length / 2))) return true;
  return false;
}

function extractFactsForFallback(materials: any[]): Array<{ title: string; statement: string; sourceIdx: number }> {
  const facts: Array<{ title: string; statement: string; sourceIdx: number }> = [];
  materials.forEach((material, idx) => {
    const title = sanitizeSentence(material?.title || `Subbab ${idx + 1}`, 80);
    const seen = new Set<string>();
    const pushFact = (statement?: string) => {
      const clean = sanitizeSentence(statement || '', 180);
      if (!clean || clean.length < 12) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      facts.push({ title, statement: clean, sourceIdx: idx });
    };
    if (Array.isArray(material?.points)) {
      material.points.slice(0, 6).forEach((pt: any) => pushFact(typeof pt === 'string' ? pt : String(pt)));
    }
    if (Array.isArray(material?.glossary)) {
      material.glossary.slice(0, 4).forEach((g: any) => {
        if (!g) return;
        const term = sanitizeSentence(g.term || g.name || '', 60);
        const def = sanitizeSentence(g.def || g.definition || g.description || '', 120);
        if (term && def) pushFact(`${term} adalah ${def}`);
      });
    }
    if (typeof material?.body === 'string') {
      const sentences = material.body
        .split(/(?<=[.!?])\s+/)
        .map((s: string) => sanitizeSentence(s, 200))
        .filter(Boolean);
  sentences.slice(0, 4).forEach((s: string) => pushFact(s));
    }
    if (Array.isArray(material?.examples)) {
      material.examples.slice(0, 2).forEach((ex: any) => {
        const txt = typeof ex === 'string' ? ex : ex?.description || ex?.text;
        pushFact(txt);
      });
    }
  });
  return facts;
}

function buildFallbackQuestions(materials: any[], desired = 5): McqQuestion[] {
  const facts = extractFactsForFallback(materials);
  if (!facts.length) return [];
  const questions: McqQuestion[] = [];
  const templates = [
    (title: string) => `Pernyataan mana yang paling tepat menggambarkan ${title}?`,
    (title: string) => `Apa yang benar mengenai ${title}?`,
    (title: string) => `Fakta berikut terkait ${title}, manakah yang benar?`,
    (title: string) => `Manakah yang sesuai dengan pembahasan ${title}?`,
  ];
  const shuffledFacts = shuffleArray(facts);
  for (const fact of shuffledFacts) {
    if (questions.length >= desired) break;
    const distractors = shuffleArray(
      facts.filter((f) => f.statement !== fact.statement)
    );
    if (distractors.length < 3) continue;
    const picks = distractors.slice(0, 3).map((d) => d.statement);
    const questionText = templates[questions.length % templates.length](fact.title);
    const choices = shuffleArray([fact.statement, ...picks]);
    const answer = choices.findIndex((c) => c === fact.statement);
    if (answer < 0) continue;
    const normalized: McqQuestion = {
      q: questionText,
      choices,
      answer,
    };
    if (!BAD_STEM_REGEX.test(normalized.q)) questions.push(normalized);
  }
  return questions.slice(0, desired);
}

async function generateModelMcq(context: string, materials: any[]): Promise<McqQuestion[]> {
  const structure = materials.map((it, idx) => ({
    index: idx + 1,
    title: sanitizeSentence(it?.title || `Subbab ${idx + 1}`, 80),
    summary: sanitizeSentence(it?.body || '', 260),
    keyIdeas: Array.isArray(it?.points) ? it.points.slice(0, 5).map((p: any) => sanitizeSentence(p, 140)) : [],
    glossary: Array.isArray(it?.glossary)
      ? it.glossary.slice(0, 4).map((g: any) => ({
          term: sanitizeSentence(g?.term || g?.name || '', 60),
          meaning: sanitizeSentence(g?.def || g?.definition || g?.description || '', 160),
        }))
      : [],
  }));
  const prompt = new PromptTemplate({
    template: `Konteks materi belajar:
{context}

Ringkasan terstruktur per subbab (gunakan untuk memastikan variasi):
{structure}

Buat PERSIS 5 soal pilihan ganda. Format JSON valid:
[
  {
    "q": "...",
    "choices": ["A", "B", "C", "D"],
    "answer": 0,
    "focus": "definisi|fungsi|perbedaan|aplikasi|proses"
  }
]

Aturan penting:
- Variasikan fokus soal: setidaknya ada kombinasi dari definisi, fungsi/penggunaan, langkah/proses, perbedaan, dan analisis kasus.
- Gunakan konten substansi setiap subbab, jangan menanyakan lokasi atau nomor subbab.
- Hindari kata-kata seperti "subbab mana", "bagian mana", atau pertanyaan tentang struktur dokumen.
- Pastikan pilihan salah tetap logis dan berasal dari konsep lain pada konteks.
- Index jawaban benar berdasarkan indeks array choices (0-based).
- Gunakan bahasa Indonesia dan gaya profesional.
`,
    inputVariables: ['context', 'structure'],
  });
  const formatted = await prompt.format({ context, structure: JSON.stringify(structure, null, 2) });
  let text = String(
    await githubChatCompletion([
      { role: 'system', content: 'Anda adalah asisten instruksional yang ahli membuat soal pilihan ganda berkualitas tinggi.' } as any,
      { role: 'user', content: formatted } as any,
    ])
  ).trim();
  if (text.startsWith('```')) {
    const first = text.indexOf('\n');
    const last = text.lastIndexOf('```');
    if (first !== -1 && last !== -1) text = text.slice(first + 1, last).trim();
  }
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start !== -1 && end !== -1 && end > start) text = text.slice(start, end + 1);
  let parsed: any = [];
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = [];
  }
  const items = Array.isArray(parsed) ? parsed : [];
  const dedupe = new Set<string>();
  const normalized: McqQuestion[] = [];
  for (const raw of items) {
    if (!raw || typeof raw.q !== 'string' || !Array.isArray(raw.choices)) continue;
    const stem = sanitizeSentence(raw.q, 200);
    if (!stem || BAD_STEM_REGEX.test(stem)) continue;
    const choices = (raw.choices as any[])
      .map((choice: any) => sanitizeSentence(choice, 160))
      .filter(Boolean)
      .slice(0, 4);
    if (choices.length < 3) continue;
    const answerIdx = Number(raw.answer);
    const clamped = Math.max(0, Math.min(choices.length - 1, Number.isFinite(answerIdx) ? answerIdx : 0));
    const shuffled = shuffleArray(choices);
    const answer = shuffled.findIndex((c) => c === choices[clamped]);
    if (answer < 0) continue;
    const key = stem.toLowerCase();
    if (dedupe.has(key)) continue;
    dedupe.add(key);
    normalized.push({ q: stem, choices: shuffled, answer });
    if (normalized.length >= 5) break;
  }
  return normalized.slice(0, 5);
}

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
  const force = url.searchParams.get('force') === '1';
  const parityType: 'mcq' | 'match' = m % 2 === 0 ? 'mcq' : 'match';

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
  const stored = storedQuizzes[m];

  const respondWithPayload = (payload: QuizPayload) => NextResponse.json({ type: 'mcq', questions: payload.data });

  async function persistQuiz(payload: QuizPayload) {
    const newQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? [...content.quizzesByMilestone] : [];
    newQuizzes[m] = payload;
    const safeQuizzes = Array.from(newQuizzes, (x: any) => (x === undefined ? null : x));
    await (prisma as any).roadmap.update({
      where: { id: roadmap.id },
      data: { content: sanitizeForJson({ ...(content || {}), quizzesByMilestone: safeQuizzes }) },
    });
  }

  let existingPayload: QuizPayload | null = null;
  if (Array.isArray(stored) && stored.length) {
    existingPayload = { type: 'mcq', data: stored as McqQuestion[] };
  } else if (stored && stored.type === 'mcq' && Array.isArray(stored.data)) {
    existingPayload = { type: 'mcq', data: stored.data as McqQuestion[] };
  }

  if (existingPayload) {
    if (!isLowQualityMcq(existingPayload.data)) {
      if (Array.isArray(stored)) {
        await persistQuiz(existingPayload);
      }
      return respondWithPayload(existingPayload);
    }
  }
  if (!materials.length) {
    return NextResponse.json(parityType === 'mcq' ? { type: 'mcq', questions: [] } : { type: 'match', pairs: [] });
  }
  try {
    if (parityType === 'mcq') {
      let generated: McqQuestion[] = [];
      for (let attempt = 0; attempt < 2; attempt++) {
        generated = await generateModelMcq(context, materials);
        if (!isLowQualityMcq(generated)) break;
        generated = [];
      }
      if (!generated.length) {
        generated = buildFallbackQuestions(materials, 5);
      }
      if (!generated.length) {
        return NextResponse.json({ type: 'mcq', questions: [] });
      }
      const newQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? [...content.quizzesByMilestone] : [];
      newQuizzes[m] = { type: 'mcq', data: generated };
      const safeQuizzes = Array.from(newQuizzes, (x: any) => (x === undefined ? null : x));
      await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson({ ...(content || {}), quizzesByMilestone: safeQuizzes }) } });
      return NextResponse.json({ type: 'mcq', questions: generated });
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
