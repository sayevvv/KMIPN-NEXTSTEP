import { PromptTemplate } from '@langchain/core/prompts';
import { githubChatCompletion } from '@/lib/ai/githubModels';

export type McqQuestion = { q: string; choices: string[]; answer: number };
export type QuizPayload = { type: 'mcq'; data: McqQuestion[] };

const BAD_STEM_REGEX = /(subbab|bagian|materi|topik)\s+(mana|apa|berapa)|judul\s+subbab|dibahas\s+pada|terdapat\s+di\s+subbab|termasuk\s+subbab|bagian\s+ini\s+membahas/i;

function sanitizeSentence(text: unknown, maxLength = 220): string {
  const clean = String(text ?? '')
    .replace(/[\t\n\r]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return clean.length > maxLength ? `${clean.slice(0, maxLength - 1)}…` : clean;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isLowQualityMcq(questions: McqQuestion[] | undefined): boolean {
  if (!Array.isArray(questions) || questions.length < 3) return true;
  let unusable = 0;
  const seen = new Set<string>();
  for (const q of questions) {
    if (!q || typeof q.q !== 'string' || !Array.isArray(q.choices) || q.choices.length < 3) {
      unusable++;
      continue;
    }
    if (BAD_STEM_REGEX.test(q.q)) unusable++;
    seen.add(q.q.slice(0, 32).toLowerCase());
  }
  const usable = questions.length - unusable;
  if (usable < 3) return true;
  if (seen.size < Math.max(2, Math.ceil(questions.length / 2))) return true;
  return false;
}

function extractFacts(materials: any[]): Array<{ title: string; statement: string }> {
  const facts: Array<{ title: string; statement: string }> = [];
  materials.forEach((material, idx) => {
    const title = sanitizeSentence(material?.title || `Subbab ${idx + 1}`, 80);
    const seen = new Set<string>();
    const pushFact = (raw?: unknown) => {
      const statement = sanitizeSentence(raw, 180);
      if (!statement || statement.length < 12) return;
      const key = statement.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      facts.push({ title, statement });
    };

    if (Array.isArray(material?.points)) {
      material.points.slice(0, 6).forEach((pt: unknown) => pushFact(pt));
    }
    if (Array.isArray(material?.glossary)) {
      material.glossary.slice(0, 4).forEach((g: any) => {
        const term = sanitizeSentence(g?.term || g?.name, 60);
        const def = sanitizeSentence(g?.def || g?.definition || g?.description, 120);
        if (term && def) pushFact(`${term} adalah ${def}`);
      });
    }
    if (typeof material?.body === 'string') {
      material.body
        .split(/(?<=[.!?])\s+/)
        .slice(0, 6)
        .forEach((sentence: string) => pushFact(sentence));
    }
    if (Array.isArray(material?.examples)) {
      material.examples.slice(0, 2).forEach((ex: any) => pushFact(typeof ex === 'string' ? ex : ex?.description || ex?.text));
    }
  });
  return facts;
}

function buildFallbackQuestions(materials: any[], desired = 5): McqQuestion[] {
  const facts = extractFacts(materials);
  if (facts.length < 4) return [];
  const questions: McqQuestion[] = [];
  const templates = [
    (title: string) => `Pernyataan mana yang paling tepat menggambarkan ${title}?`,
    (title: string) => `Apa yang benar mengenai ${title}?`,
    (title: string) => `Fakta berikut terkait ${title}. Manakah yang sesuai?`,
    (title: string) => `Manakah pernyataan yang konsisten dengan pembahasan ${title}?`,
  ];

  const shuffledFacts = shuffleArray(facts);
  for (const fact of shuffledFacts) {
    if (questions.length >= desired) break;
    const distractors = shuffleArray(facts.filter((f) => f !== fact));
    if (distractors.length < 3) continue;
    const incorrect = distractors.slice(0, 3).map((d) => d.statement);
    const choices = shuffleArray([fact.statement, ...incorrect]);
    const answer = choices.findIndex((choice) => choice === fact.statement);
    if (answer < 0) continue;
    const questionText = templates[questions.length % templates.length](fact.title);
    if (BAD_STEM_REGEX.test(questionText)) continue;
    questions.push({ q: questionText, choices, answer });
  }

  return questions.slice(0, desired);
}

function buildQuizContext(materials: any[]): string {
  const chunks = (materials || []).map((material: any, idx: number) => {
    const title = sanitizeSentence(material?.title || `Subbab ${idx + 1}`, 100);
    const body = sanitizeSentence(material?.body || '', 2000);
    const points = Array.isArray(material?.points) && material.points.length
      ? `\nPoin:\n- ${material.points.map((pt: any) => sanitizeSentence(pt, 120)).join('\n- ')}`
      : '';
    const glossary = Array.isArray(material?.glossary) && material.glossary.length
      ? `\nIstilah:\n- ${material.glossary
          .map((g: any) => `${sanitizeSentence(g?.term || g?.name, 60)}: ${sanitizeSentence(g?.def || g?.definition || g?.description, 140)}`)
          .join('\n- ')}`
      : '';
    return `Subbab ${idx + 1}: ${title}\nBody:\n${body}${points}${glossary}`;
  });
  return chunks.join('\n\n---\n\n');
}

async function generateModelMcq(materials: any[], context: string): Promise<McqQuestion[]> {
  const structure = materials.map((it: any, idx: number) => ({
    index: idx + 1,
    title: sanitizeSentence(it?.title || `Subbab ${idx + 1}`, 80),
    summary: sanitizeSentence(it?.body || '', 260),
    keyIdeas: Array.isArray(it?.points)
      ? it.points.slice(0, 5).map((p: any) => sanitizeSentence(p, 140))
      : [],
    glossary: Array.isArray(it?.glossary)
      ? it.glossary.slice(0, 4).map((g: any) => ({
          term: sanitizeSentence(g?.term || g?.name, 60),
          meaning: sanitizeSentence(g?.def || g?.definition || g?.description, 160),
        }))
      : [],
  }));

  const prompt = new PromptTemplate({
    template: `Konteks materi belajar:\n{context}\n\nRingkasan per subbab:\n{structure}\n\nBuat PERSIS 5 soal pilihan ganda. Format JSON valid:\n[\n  {\n    "q": "...",\n    "choices": ["A", "B", "C", "D"],\n    "answer": 0\n  }\n]\n\nAturan:\n- Variasikan fokus soal (definisi, fungsi, proses, perbedaan, aplikasi).\n- Pertanyaan harus berbasis isi, bukan lokasi subbab.\n- Pilihan salah tetap relevan dan berasal dari konteks.\n- Gunakan bahasa Indonesia.\n`,
    inputVariables: ['context', 'structure'],
  });

  const formatted = await prompt.format({ context, structure: JSON.stringify(structure, null, 2) });
  let text = String(
    await githubChatCompletion([
      { role: 'system', content: 'Anda adalah asisten instruksional yang membuat soal pilihan ganda berkualitas tinggi.' } as any,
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

  const dedupe = new Set<string>();
  const questions: McqQuestion[] = [];
  for (const raw of Array.isArray(parsed) ? parsed : []) {
    if (!raw || typeof raw.q !== 'string' || !Array.isArray(raw.choices)) continue;
    const stem = sanitizeSentence(raw.q, 200);
    if (!stem || BAD_STEM_REGEX.test(stem)) continue;
    const choices: string[] = (raw.choices as any[])
      .map((choice: any) => sanitizeSentence(choice, 160))
      .filter(Boolean)
      .slice(0, 4);
    if (choices.length < 3) continue;
    const answerIdx = Number(raw.answer);
    const clamped = Math.max(0, Math.min(choices.length - 1, Number.isFinite(answerIdx) ? answerIdx : 0));
    const shuffled = shuffleArray<string>(choices);
    const answer = shuffled.findIndex((choice) => choice === choices[clamped]);
    if (answer < 0) continue;
    const key = stem.toLowerCase();
    if (dedupe.has(key)) continue;
    dedupe.add(key);
    questions.push({ q: stem, choices: shuffled, answer });
    if (questions.length >= 5) break;
  }
  return questions;
}

export async function generateQuizFromMaterials(
  materials: any[],
  options?: { minimumMcq?: number }
): Promise<QuizPayload | null> {
  const safeMaterials = Array.isArray(materials) ? materials : [];
  if (!safeMaterials.length) return null;
  const context = buildQuizContext(safeMaterials);
  const minMcq = options?.minimumMcq ?? 3;

  let questions = await generateModelMcq(safeMaterials, context);
  if (isLowQualityMcq(questions)) {
    questions = buildFallbackQuestions(safeMaterials);
  }
  if (!isLowQualityMcq(questions) && questions.length >= minMcq) {
    return { type: 'mcq', data: questions.slice(0, 5) };
  }

  return null;
}

export { buildQuizContext };
