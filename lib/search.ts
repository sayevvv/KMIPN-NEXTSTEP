/**
 * lib/search.ts
 * Abstraksi pencarian sederhana untuk mendukung RAG ringan.
 * - Jika SERPER_API_KEY tersedia → panggil Serper (Google hasil organik)
 * - Jika tidak → kembalikan fallback deterministik untuk dev.
 * Pastikan caller membatasi jumlah hasil agar prompt AI tidak membengkak.
 */

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

/** Hasil pencarian generik yang diperlukan untuk penyusunan blok referensi AI */
export interface SearchResultItem {
  title: string;
  link: string;
  snippet?: string;
  source?: string;
}

const STATIC_FALLBACK: SearchResultItem[] = [
  { title: "Wikipedia", link: "https://id.wikipedia.org", snippet: "Fallback sumber umum", source: "fallback" },
  { title: "MDN Docs", link: "https://developer.mozilla.org", snippet: "Fallback referensi dokumentasi", source: "fallback" },
  { title: "Khan Academy", link: "https://www.khanacademy.org", snippet: "Fallback materi belajar", source: "fallback" },
];

/**
 * Melakukan pencarian web (atau fallback) dan mengembalikan daftar hasil terpotong.
 * @param query Kata kunci (harap sudah disanitasi / diringkas oleh caller)
 * @param opts.limit Batas maksimum hasil (default 5, dipangkas ke ≤10 untuk API)
 */
export async function search(query: string, opts: { limit?: number } = {}): Promise<SearchResultItem[]> {
  const limit = Math.max(1, Math.min(opts.limit ?? 5, 10));

  const geminiResults = await searchWithGemini(query, limit);
  if (geminiResults.length) {
    return geminiResults;
  }

  return dedupeResults(STATIC_FALLBACK, limit);
}

function dedupeResults(items: SearchResultItem[], limit: number): SearchResultItem[] {
  const seen = new Set<string>();
  const unique: SearchResultItem[] = [];
  for (const item of items) {
    const url = normalizeUrl(item.link);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    unique.push({ ...item, link: url });
    if (unique.length >= limit) break;
  }
  return unique;
}

function normalizeUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return url.trim() || null;
  }
}

async function searchWithGemini(query: string, limit: number): Promise<SearchResultItem[]> {
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) return [];
  try {
    const model = new ChatGoogleGenerativeAI({
      model: 'gemini-2.5-pro',
      apiKey,
      temperature: 0.2,
    });
    const prompt = `Anda adalah asisten riset yang mencari sumber terpercaya.
Pertanyaan pengguna: "${query}"
Kembalikan hanya JSON valid dengan format:
{"sources":[{"title":"nama sumber","url":"https://...","snippet":"ringkasan 1 kalimat"}]}
Aturan:
- Sertakan hanya URL yang benar-benar dapat diakses (hindari placeholder).
- Prioritaskan situs tepercaya (dokumentasi resmi, universitas, lembaga industri).
- Hindari mengulang judul atau URL yang sama.
- Maksimum ${limit} item.`;
    const response = await model.invoke([{ role: 'user', content: prompt } as any]);
    const raw = String((response as any)?.content ?? '').trim();
    const parsed = parseJsonObject(raw);
    const items = Array.isArray(parsed?.sources) ? parsed.sources : [];
    const mapped: SearchResultItem[] = items.map((item: any): SearchResultItem => ({
      title: String(item?.title || '').trim() || 'Sumber',
      link: String(item?.url || '').trim(),
      snippet: item?.snippet ? String(item.snippet).trim() : undefined,
      source: 'gemini'
    }));
    const filtered = mapped.filter((entry) => !!entry.link);
    return dedupeResults(filtered, limit);
  } catch (e) {
    console.warn('Gemini search fallback failed:', e);
    return [];
  }
}

function parseJsonObject(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    try {
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        return JSON.parse(match[0]);
      }
    } catch {}
  }
  return null;
}
