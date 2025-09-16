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
import { explanationParser, archetypePrompts, resolveArchetype } from "@/lib/prompts";
import { search } from "@/lib/search";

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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { topic, details } = body;

    if (!topic || !details) {
      return NextResponse.json({ error: "Topic and details are required" }, { status: 400 });
    }

    // Archetype classification
    const archetype = classifyTopic(topic, details);
    const promptTemplate = archetypePrompts[archetype];
    
    const model = new ChatGoogleGenerativeAI({
      model: "gemini-1.5-flash-latest",
      apiKey: process.env.GOOGLE_API_KEY,
      temperature: 0.7, // Beri sedikit lebih banyak kreativitas untuk penjelasan
    });
    
    const chain = promptTemplate.pipe(model).pipe(explanationParser);
    let explanationRaw: string = '';
    try {
      const result = await chain.invoke({ topic, details });
      explanationRaw = result.explanation || '';
    } catch (e: any) {
      // Fallback: model mungkin mengembalikan JSON terbungkus blok ```json ... ``` sehingga parser gagal.
      const llmOutput: string | undefined = e?.llmOutput || e?.output || e?.message;
  // Note: variable 'recovered' removed (was unused). Lint: prefer-const.
      if (llmOutput) {
        try {
          // Strip triple backticks dan bahasa
            const stripped = llmOutput
              .replace(/^```[a-zA-Z]*\n?/,'')
              .replace(/```\s*$/,'')
              // Potong teks sebelum JSON pertama
              .replace(/^[^\{]*({[\s\S]*?)$/,'$1');
          // Ambil substring JSON object pertama dengan simple brace matcher
          const jsonObj = extractFirstJsonObject(stripped);
          if (jsonObj) {
            const parsed = JSON.parse(jsonObj);
            if (parsed && typeof parsed.explanation === 'string') {
              explanationRaw = parsed.explanation;
            }
          }
        } catch (inner) {
          console.warn('Fallback JSON recovery failed', inner);
        }
      }
      if (!explanationRaw) {
        console.error('Structured parsing failed and fallback unrecoverable', e);
        throw e; // biarkan handler luar mengirim 500
      }
    }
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
      sources = ranked.filter(r => !!r.link).slice(0,3).map(r => ({ title: (r.title || 'Sumber').trim(), url: r.link }));
    } catch (e) {
      console.warn('Search enrichment failed', e);
    }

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