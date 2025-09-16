/**
 * lib/search.ts
 * Abstraksi pencarian sederhana untuk mendukung RAG ringan.
 * - Jika SERPER_API_KEY tersedia → panggil Serper (Google hasil organik)
 * - Jika tidak → kembalikan fallback deterministik untuk dev.
 * Pastikan caller membatasi jumlah hasil agar prompt AI tidak membengkak.
 */

/** Hasil pencarian generik yang diperlukan untuk penyusunan blok referensi AI */
export interface SearchResultItem {
  title: string;
  link: string;
  snippet?: string;
  source?: string;
}

/**
 * Melakukan pencarian web (atau fallback) dan mengembalikan daftar hasil terpotong.
 * @param query Kata kunci (harap sudah disanitasi / diringkas oleh caller)
 * @param opts.limit Batas maksimum hasil (default 5, dipangkas ke ≤10 untuk API)
 */
export async function search(query: string, opts: { limit?: number } = {}): Promise<SearchResultItem[]> {
  const limit = opts.limit ?? 5;
  const apiKey = process.env.SERPER_API_KEY;

  if (!apiKey) {
    // Fallback dummy results (local dev) – caller should filter to top 2-3
    return [
      { title: `Informasi terkait: ${query}`, link: 'https://id.wikipedia.org', snippet: 'Wikipedia umum (fallback dev)', source: 'fallback' },
      { title: 'Belajar Dasar Topik', link: 'https://www.khanacademy.org', snippet: 'Khan Academy (fallback dev)', source: 'fallback' },
      { title: 'Dokumentasi Resmi', link: 'https://developer.mozilla.org', snippet: 'MDN Docs (fallback dev)', source: 'fallback' },
    ].slice(0, limit);
  }

  try {
    const res = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ q: query, num: Math.min(limit, 10) })
    });
    if (!res.ok) throw new Error('Search API error');
    const data = await res.json();
    const organic: any[] = Array.isArray(data.organic) ? data.organic : [];
    return organic.slice(0, limit).map(item => ({
      title: item.title || item.link || 'Sumber',
      link: item.link,
      snippet: item.snippet,
      source: item.source || 'web'
    })).filter(r => !!r.link);
  } catch (e) {
    console.error('Search fallback due to error:', e);
    return [
      { title: `Informasi terkait: ${query}`, link: 'https://id.wikipedia.org', source: 'fallback' },
      { title: 'MDN Docs', link: 'https://developer.mozilla.org', source: 'fallback' },
      { title: 'Khan Academy', link: 'https://www.khanacademy.org', source: 'fallback' },
    ].slice(0, limit);
  }
}
