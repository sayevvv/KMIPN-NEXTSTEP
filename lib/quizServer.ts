import { PromptTemplate } from '@langchain/core/prompts';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HarmBlockThreshold, HarmCategory } from '@google/generative-ai';
import { githubChatCompletion } from '@/lib/ai/githubModels';

export type McqQuestion = { q: string; choices: string[]; answer: number };
export type QuizPayload = { type: 'mcq'; data: McqQuestion[] };

const BAD_STEM_REGEX = /(subbab|bagian|materi|topik)\s+(mana|apa|berapa)|judul\s+subbab|dibahas\s+pada|terdapat\s+di\s+subbab|termasuk\s+subbab|bagian\s+ini\s+membahas/i;

let geminiClient: ChatGoogleGenerativeAI | null = null;

function getGeminiClient(): ChatGoogleGenerativeAI | null {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) return null;
  if (!geminiClient) {
    geminiClient = new ChatGoogleGenerativeAI({
      model: 'gemini-2.5-flash',
      apiKey,
      temperature: 0.35,
      safetySettings: [
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
      ],
    });
  }
  return geminiClient;
}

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

function normalizeChoiceText(raw: unknown, maxLength = 160): string {
  const sanitized = sanitizeSentence(raw, maxLength);
  if (!sanitized) return '';
  const stripped = sanitized
    .replace(/^\s*([A-Za-z]|[0-9])[\.)\-:]{1}\s+/, '')
    .replace(/^\s*([A-Za-z]|[0-9])\s{2,}/, '')
    .trim();
  return stripped || sanitized;
}

function prepareChoices(rawChoices: unknown[], correctIndex: number, maxLength = 160): { choices: string[]; answer: number } | null {
  const entries = rawChoices
    .map((choice, idx) => ({ text: normalizeChoiceText(choice, maxLength), isCorrect: idx === correctIndex }))
    .filter((entry) => Boolean(entry.text));

  const correct = entries.find((entry) => entry.isCorrect);
  if (!correct) return null;

  const distractors = entries.filter((entry) => !entry.isCorrect);
  if (distractors.length < 2) return null;

  const limited = [correct, ...distractors.slice(0, 3)];
  const shuffled = shuffleArray(limited);
  const answer = shuffled.findIndex((entry) => entry.isCorrect);
  if (answer < 0) return null;

  return {
    choices: shuffled.map((entry) => entry.text),
    answer,
  };
}

type KeywordSeeds = { seeds: string[]; contextHints: string[] };

export function extractKeywordSeeds(materials: any[]): KeywordSeeds {
  const seedMap = new Map<string, string>();
  const hints: string[] = [];

  const pushSeed = (value: unknown) => {
    const cleaned = sanitizeSentence(value, 80);
    if (!cleaned) return;
    const key = cleaned.toLowerCase();
    if (seedMap.has(key)) return;
    seedMap.set(key, cleaned);
  };

  materials.forEach((material: any, idx: number) => {
    const title = sanitizeSentence(material?.title || `Subbab ${idx + 1}`, 80);
    if (title) {
      pushSeed(title);
      hints.push(`${idx + 1}. ${title}`);
    }
    if (Array.isArray(material?.points)) {
      material.points.slice(0, 2).forEach((pt: any) => {
        const text = sanitizeSentence(pt, 100);
        if (text) {
          pushSeed(text.split(/[,:\-]/)[0]);
          hints.push(`• ${title}: ${text}`);
        }
      });
    }
  });

  return {
    seeds: Array.from(seedMap.values()).slice(0, 12),
    contextHints: hints.slice(0, 12),
  };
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
    const prepared = prepareChoices([fact.statement, ...incorrect], 0, 160);
    if (!prepared) continue;
    const { choices, answer } = prepared;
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

async function generateGeminiFlashMcq(materials: any[]): Promise<McqQuestion[]> {
  const client = getGeminiClient();
  if (!client) return [];
  const { seeds, contextHints } = extractKeywordSeeds(materials);
  if (!seeds.length) return [];

  const keywordList = seeds.map((seed) => `- ${seed}`).join('\n');
  const hintList = contextHints.length ? `\nCatatan tambahan:\n${contextHints.map((h) => `- ${h}`).join('\n')}` : '';
  const instructions = `Buat 5 soal pilihan ganda ringan tentang topik Node.js berikut.

Kata kunci:
${keywordList}
${hintList}

Aturan penting:
- Soal harus singkat dan mudah dipahami pemula.
- Variasikan jenis soal: definisi, fungsi, contoh penggunaan, konsekuensi salah, dan penalaran sederhana.
- Setiap soal memiliki 3 atau 4 pilihan jawaban.
- Tepat satu jawaban benar. Pastikan semua pilihan relevan dan terkait kata kunci.

Format keluaran JSON:
[
  {"q": "pertanyaan", "choices": ["A", "B", "C"], "answer": 1}
]

Jangan tambahkan teks di luar JSON.`;

  try {
    const response = await client.invoke([{ role: 'user', content: instructions }] as any);
    let text = (response as any)?.content?.[0]?.text || (response as any)?.content || '';
    text = String(text).trim();
    if (text.startsWith('```')) {
      const first = text.indexOf('\n');
      const last = text.lastIndexOf('```');
      if (first !== -1 && last !== -1) text = text.slice(first + 1, last).trim();
    }
    const start = text.indexOf('[');
    const end = text.lastIndexOf(']');
    if (start !== -1 && end !== -1 && end > start) text = text.slice(start, end + 1);
    const parsed = JSON.parse(text);
    const dedupe = new Set<string>();
    const questions: McqQuestion[] = [];
    for (const raw of Array.isArray(parsed) ? parsed : []) {
      if (!raw || typeof raw.q !== 'string' || !Array.isArray(raw.choices)) continue;
      const stem = sanitizeSentence(raw.q, 180);
      if (!stem || BAD_STEM_REGEX.test(stem)) continue;
      const answerIdx = Math.max(0, Math.min(Array.isArray(raw.choices) ? raw.choices.length - 1 : 0, Number(raw.answer) || 0));
      const prepared = Array.isArray(raw.choices) ? prepareChoices(raw.choices, answerIdx, 120) : null;
      if (!prepared) continue;
      const { choices, answer } = prepared;
      const key = stem.toLowerCase();
      if (dedupe.has(key)) continue;
      dedupe.add(key);
      questions.push({ q: stem, choices, answer });
      if (questions.length >= 5) break;
    }
    return questions;
  } catch (error) {
    console.error('[quizServer] gemini-flash-mcq-failed', {
      message: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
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
    const answerIdx = Math.max(0, Math.min(Array.isArray(raw.choices) ? raw.choices.length - 1 : 0, Number(raw.answer) || 0));
    const prepared = Array.isArray(raw.choices) ? prepareChoices(raw.choices, answerIdx, 160) : null;
    if (!prepared) continue;
    const { choices, answer } = prepared;
    const key = stem.toLowerCase();
    if (dedupe.has(key)) continue;
    dedupe.add(key);
    questions.push({ q: stem, choices, answer });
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
  const minMcq = options?.minimumMcq ?? 3;

  let questions = await generateGeminiFlashMcq(safeMaterials);
  if (isLowQualityMcq(questions)) {
    const context = buildQuizContext(safeMaterials);
    questions = await generateModelMcq(safeMaterials, context);
  }
  if (isLowQualityMcq(questions)) {
    questions = buildFallbackQuestions(safeMaterials);
  }
  if (!isLowQualityMcq(questions) && questions.length >= minMcq) {
    return { type: 'mcq', data: questions.slice(0, 5) };
  }

  return null;
}

export { buildQuizContext };
