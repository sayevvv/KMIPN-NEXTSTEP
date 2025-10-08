// app/api/generate-explanation/route.ts
/**
 * Endpoint: POST /api/generate-explanation
 * Tujuan: Generate penjelasan panjang terstruktur untuk sebuah topik.
 * Input JSON: { topic: string, details?: string }
 * Output JSON: { explanation: string, sources?: {title,url}[] }
 * Parser: `explanationParser` (lihat lib/prompts.ts)
 * Catatan: Archetype dipilih heuristik via classifyTopic(); RAG ringan menambah sumber.
 */

import { NextRequest, NextResponse } from "next/server";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { explanationSchema, archetypePrompts, resolveArchetype } from "@/lib/prompts";
import { search } from "@/lib/search";
import { prisma } from "@/lib/prisma";

// Removed unused explanationSchema (parser enforces structure)

// Light text normalization post-generation
function cleanText(raw: string): string {
  let txt = raw
    // Hilangkan label umum yang sering bocor
    .replace(/^\s*Body\s*:?/i, '')
    .replace(/^\s*Penjelasan\s*:?/i, '')
    // Hilangkan bullet salah format seperti '* *'
    .replace(/\*\s*\*/g, '')
    // Normalisasi bold markdown yang rusak (misal ** kata **)
    .replace(/\*\*\s+/g, '**')
    .replace(/\s+\*\*/g, '**')
    // Hilangkan bold kosong
    .replace(/\*\*\s*\*\*/g, '')
    // Spasi berlebih
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  // Jika masih diawali tanda kutip atau backtick aneh, bersihkan ringan
  txt = txt.replace(/^"+/, '').replace(/"+$/, '');
  return txt.trim();
}

// Helper to sanitize JSON string by escaping control characters
function sanitizeJsonString(str: string): string {
  return str
    .replace(/\\/g, '\\\\')  // Escape backslashes first
    .replace(/\n/g, '\\n')   // Escape newlines
    .replace(/\r/g, '\\r')   // Escape carriage returns
    .replace(/\t/g, '\\t')   // Escape tabs
    .replace(/\f/g, '\\f')   // Escape form feeds
    .replace(/\b/g, '\\b')   // Escape backspaces
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ''); // Remove other control chars
}

// Try to parse JSON with sanitization
function safeJsonParse(text: string): any {
  try {
    // First attempt: direct parse
    return JSON.parse(text);
  } catch (e1) {
    try {
      // Second attempt: sanitize and parse
      const sanitized = sanitizeJsonString(text);
      return JSON.parse(sanitized);
    } catch (e2) {
      try {
        // Third attempt: extract explanation value manually with regex
        const match = text.match(/"explanation"\s*:\s*"((?:[^"\\]|\\[\s\S])*)"/);
        if (match && match[1]) {
          return { explanation: match[1].replace(/\\n/g, '\n').replace(/\\"/g, '"') };
        }
      } catch (e3) {
        // All methods failed
      }
    }
  }
  return null;
}

async function generateExplanationWithRetries(
  model: ChatGoogleGenerativeAI,
  promptTemplate: any,
  topic: string,
  details: string
): Promise<string> {
  const maxAttempts = 3;
  let lastError: any = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const formatted = await promptTemplate.format({ topic, details });
      try {
        const structured = await model.withStructuredOutput(explanationSchema).invoke(
          [{ role: 'user', content: formatted }] as any
        );
        if (structured && typeof structured.explanation === 'string') {
          return structured.explanation;
        }
      } catch (structuredError: any) {
        console.warn('⚠️ Structured output attempt failed:', structuredError?.message || structuredError);
      }

      const response = await model.invoke([{ role: 'user', content: formatted }] as any);
      const rawText = extractTextFromResponse(response);
      const explanation = extractExplanationFromText(rawText);
      if (explanation) {
        return explanation;
      }

      throw new Error('No valid explanation field found');
    } catch (err: any) {
      lastError = err;
      console.warn(`⚠️ Explanation generation attempt ${attempt} failed:`, err?.message || err);
      await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
    }
  }

  throw new Error(`Failed to extract explanation after ${maxAttempts} attempts: ${lastError?.message || lastError}`);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { topic, details, roadmapId, milestoneIdx, subbabIdx } = body;

    if (!topic || !details) {
      return NextResponse.json({ error: "Topic and details are required" }, { status: 400 });
    }

    // Check if sources already exist in database
    // TODO: Uncomment after running `npx prisma generate` and `npx prisma migrate dev`
    /*
    if (roadmapId && typeof milestoneIdx === 'number' && typeof subbabIdx === 'number') {
      try {
        const existing = await prisma.roadmapMaterialSource.findUnique({
          where: {
            roadmapId_milestoneIdx_subbabIdx: {
              roadmapId,
              milestoneIdx,
              subbabIdx,
            }
          }
        });

        if (existing) {
          console.log(`Cache hit: sources for roadmap ${roadmapId}, m${milestoneIdx}, s${subbabIdx}`);
          return NextResponse.json({ 
            sources: existing.sources as { title: string; url: string }[],
            cached: true 
          }, { status: 200 });
        }
      } catch (e) {
        console.warn('Failed to check cached sources', e);
      }
    }
    */

    // Archetype classification
    const archetype = classifyTopic(topic, details);
    const promptTemplate = archetypePrompts[archetype];

    const model = new ChatGoogleGenerativeAI({
      model: "gemini-2.5-pro",
      apiKey: process.env.GOOGLE_API_KEY,
      temperature: 0.7,
    });

    const explanationRaw = await generateExplanationWithRetries(model, promptTemplate, topic, details);
    const explanation = cleanText(explanationRaw || '');

    // Refined search query
    const refinedQuery = buildSearchQuery(topic);
    let sources: { title: string; url: string }[] = [];
    try {
      const rawResults = await search(refinedQuery, { limit: 6 });
      const authorityHosts = ['wikipedia.org','developer.mozilla.org','khanacademy.org','coursera.org','edx.org','harvard.edu','stanford.edu','mit.edu'];
      const ranked = rawResults.map(r => {
        const url = r.link || '';
        const authorityScore = authorityHosts.some(h => url.includes(h)) ? 3 : /\b(blog|medium|dev.to)\b/i.test(url) ? 1 : 0;
        const brevityBonus = url.length < 90 ? 0.5 : 0;
        return { ...r, _score: authorityScore + brevityBonus };
      }).sort((a,b) => b._score - a._score);
      const seen = new Set<string>();
      const unique = [] as { title: string; url: string }[];
      for (const item of ranked) {
        if (!item.link) continue;
        try {
          const normalized = new URL(item.link);
          normalized.hash = '';
          const key = normalized.toString();
          if (seen.has(key)) continue;
          seen.add(key);
          unique.push({ title: (item.title || 'Sumber').trim(), url: key });
        } catch {
          const fallbackUrl = item.link.trim();
          if (!fallbackUrl || seen.has(fallbackUrl)) continue;
          seen.add(fallbackUrl);
          unique.push({ title: (item.title || 'Sumber').trim(), url: fallbackUrl });
        }
        if (unique.length >= 3) break;
      }
      sources = unique;
    } catch (e) {
      console.warn('Search enrichment failed', e);
    }

    // Save sources to database if roadmap context provided
    // TODO: Uncomment after running `npx prisma generate` and `npx prisma migrate dev`
    /*
    if (roadmapId && typeof milestoneIdx === 'number' && typeof subbabIdx === 'number' && sources.length > 0) {
      try {
        await prisma.roadmapMaterialSource.upsert({
          where: {
            roadmapId_milestoneIdx_subbabIdx: {
              roadmapId,
              milestoneIdx,
              subbabIdx,
            }
          },
          create: {
            roadmapId,
            milestoneIdx,
            subbabIdx,
            topic,
            sources: sources as any,
          },
          update: {
            topic,
            sources: sources as any,
            updatedAt: new Date(),
          }
        });
        console.log(`Saved sources for roadmap ${roadmapId}, m${milestoneIdx}, s${subbabIdx}`);
      } catch (e) {
        console.warn('Failed to save sources to database', e);
      }
    }
    */

    return NextResponse.json({ explanation, sources }, { status: 200 });

  } catch (error) {
    console.error("Error generating explanation:", error);
    return NextResponse.json({ error: "Failed to generate explanation." }, { status: 500 });
  }
}

// Ekstrak objek JSON pertama dari string (naif tetapi cukup untuk kasus ini)
function extractFirstJsonObject(text: string): string | null {
  let depth = 0; let start = -1;
  for (let i=0;i<text.length;i++) {
    const ch = text[i];
    if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        return text.slice(start, i+1);
      }
    }
  }
  return null;
}

// Simple heuristic topic classifier -> archetype key
function classifyTopic(topic: string, details: string): ReturnType<typeof resolveArchetype> {
  try {
    const text = `${topic} ${details}`.toLowerCase();
    const has = (arr: string[]) => arr.some(k => text.includes(k));

    if (has(['analisis','analysis','studi kasus','study case','evaluasi','kajian','interpretasi','swot','porters','pestel','pestle'])) return 'analytical';
    if (has(['daftar','list','garis waktu','timeline','tabel','table','urutan','chronology','kronologi','rangking','ranking'])) return 'factual_list';
    if (has(['cara','tutorial','langkah','step','panduan','how to','praktik','praktek','latihan','membuat','membangun','implementasi','kode','coding','program','script','install','konfigurasi','setup','gitar','piano','menulis','public speaking','fingerstyle'])) return 'practical_skill';
    // default fallback
    return 'conceptual';
  } catch {
    return 'conceptual';
  }
}

function buildSearchQuery(topic: string): string {
  const base = topic.trim();
  const lower = base.toLowerCase();
  if (/cara|tutorial|langkah|step|how to|panduan/.test(lower)) return `${base} panduan pemula`;
  if (/analisis|analysis|studi kasus|swot|pestel|pestle|porters/.test(lower)) return `${base} analisis mendalam`; 
  if (/daftar|list|garis waktu|timeline|tabel|table/.test(lower)) return `${base} referensi ringkas`; 
  return `${base} penjelasan dasar`;
}

function extractTextFromResponse(response: any): string {
  if (!response) return '';
  const content = (response as any).content ?? response;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (!part) return '';
        if (typeof part === 'string') return part;
        if (typeof part.text === 'string') return part.text;
        if (typeof part.content === 'string') return part.content;
        if (typeof part.json === 'string') return part.json;
        if (typeof part.json === 'object') return JSON.stringify(part.json);
        return '';
      })
      .join('')
      .trim();
  }
  if (typeof content === 'object') {
    if (typeof content.text === 'string') return content.text.trim();
    if (typeof content.response === 'string') return content.response.trim();
    if (content.json) {
      return typeof content.json === 'string' ? content.json.trim() : JSON.stringify(content.json);
    }
  }
  return String(content ?? '').trim();
}

function extractExplanationFromText(rawText: string): string | null {
  if (!rawText) return null;
  const candidates: string[] = [];
  const codeBlock = rawText.match(/```json\s*([\s\S]*?)```/i);
  if (codeBlock && codeBlock[1]) candidates.push(codeBlock[1]);
  const firstObject = extractFirstJsonObject(rawText);
  if (firstObject) candidates.push(firstObject);
  candidates.push(rawText);

  for (const candidate of candidates) {
    const parsed = safeJsonParse(candidate);
    if (parsed && typeof parsed.explanation === 'string') {
      return parsed.explanation;
    }
  }

  return null;
}