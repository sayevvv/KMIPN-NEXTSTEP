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
      model: "gemini-2.5-flash",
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
      console.warn('⚠️ StructuredOutputParser failed, trying manual extraction:', e.message);
      
      const llmOutput: string | undefined = e?.llmOutput || e?.output || e?.message;
      
      if (llmOutput) {
        // Try safe JSON parse with sanitization
        const parsed = safeJsonParse(llmOutput);
        if (parsed && typeof parsed.explanation === 'string') {
          explanationRaw = parsed.explanation;
          console.log('✅ Recovered explanation from error output via safeJsonParse');
        } else {
          // Try to strip markdown code blocks
          const stripped = llmOutput
            .replace(/^```[a-zA-Z]*\n?/,'')
            .replace(/```\s*$/,'')
            .replace(/^[^\{]*({[\s\S]*?)$/,'$1')
            .trim();
          
          const parsedStripped = safeJsonParse(stripped);
          if (parsedStripped && typeof parsedStripped.explanation === 'string') {
            explanationRaw = parsedStripped.explanation;
            console.log('✅ Recovered explanation from stripped output via safeJsonParse');
          } else {
            // Extract JSON object manually
            const jsonObj = extractFirstJsonObject(stripped);
            if (jsonObj) {
              const parsedObj = safeJsonParse(jsonObj);
              if (parsedObj && typeof parsedObj.explanation === 'string') {
                explanationRaw = parsedObj.explanation;
                console.log('✅ Recovered explanation from extracted JSON object');
              }
            }
          }
        }
      }
      
      // Final fallback: invoke model directly
      if (!explanationRaw) {
        console.warn('⚠️ All parsing methods failed, invoking model directly...');
        try {
          const directResponse = await model.invoke([
            { role: 'user', content: await promptTemplate.format({ topic, details }) }
          ]);
          const rawText = String(directResponse.content || '').trim();
          
          const parsedDirect = safeJsonParse(rawText);
          if (parsedDirect && typeof parsedDirect.explanation === 'string') {
            explanationRaw = parsedDirect.explanation;
            console.log('✅ Recovered explanation from direct invocation');
          } else {
            // Try code block extraction
            const jsonMatch = rawText.match(/```json\s*(\{[\s\S]*?\})\s*```/) || 
                             rawText.match(/\{[\s\S]*"explanation"[\s\S]*?\}/);
            if (jsonMatch) {
              const jsonStr = jsonMatch[1] || jsonMatch[0];
              const parsedMatch = safeJsonParse(jsonStr);
              if (parsedMatch && typeof parsedMatch.explanation === 'string') {
                explanationRaw = parsedMatch.explanation;
                console.log('✅ Recovered explanation from code block extraction');
              }
            }
          }
        } catch (directError) {
          console.error('❌ Direct model invocation also failed', directError);
        }
      }
      
      if (!explanationRaw) {
        console.error('❌ All recovery methods failed');
        throw new Error('Failed to extract explanation from LLM response');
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