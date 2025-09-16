/**
 * Endpoint: POST /api/roadmaps/analyze-input
 * Purpose: Heuristically + LLM-augmented validation of a user topic request before roadmap generation.
 * Input: { rawInput: string; mode?: string; details?: string; level?: string; goal?: string }
 * Output: { status: 'valid'|'invalid'; reason: string; suggestion: string; cleaned_topic?: string }
 * Logic: Local quick heuristics (length, generic term filters, gibberish detection) short‑circuit; otherwise Gemini parses & classifies.
 * Fallback: If model fails, treat as valid with advisory suggestion unless trivially empty already handled.
 */
// app/api/roadmaps/analyze-input/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { StructuredOutputParser } from 'langchain/output_parsers';
import { PromptTemplate } from '@langchain/core/prompts';
import { HarmBlockThreshold, HarmCategory } from '@google/generative-ai';

const analysisSchema = z.object({
  status: z.enum(['valid','invalid']).describe('valid jika input cukup jelas & relevan; invalid jika tidak.'),
  reason: z.string().describe('Alasan singkat penilaian.'),
  suggestion: z.string().describe('Saran konkret untuk memperbaiki input (Bahasa Indonesia).'),
  cleaned_topic: z.string().optional().describe('Topik utama yang dinormalisasi (jika dapat diambil dengan jelas).')
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { rawInput, mode, details, level, goal } = body || {};
    const text = (rawInput || '').toString().trim();

    if (!text) {
      return NextResponse.json({ status: 'invalid', reason: 'Input kosong.', suggestion: 'Tuliskan apa yang ingin kamu pelajari beserta konteks atau tujuanmu.' }, { status: 200 });
    }

    // Heuristik validasi cepat
    const words = text.split(/\s+/).filter(Boolean);
    const lower = text.toLowerCase();
    const veryShort = words.length === 0;
    const ultraShort = words.length === 1 && text.length < 4;
    if (veryShort || ultraShort) {
      return NextResponse.json({
        status: 'invalid',
        reason: 'Input terlalu pendek (hanya 1 kata sangat pendek).',
        suggestion: 'Tuliskan minimal satu frasa bermakna, contoh: "Belajar dasar Python untuk analisis data".'
      }, { status: 200 });
    }

    // Kata tunggal generic yang terlalu luas tanpa konteks
    const genericOnly = new Set([
      'belajar','learning','study','studying','programming','pemrograman','coding','code','help','tolong','bantu','bantuan'
    ]);

    // Pola domain umum lintas bidang (non-IT termasuk) untuk mendeteksi topik sah
    const universalDomainRegex = new RegExp(
      [
        // Teknologi & sains
        'python','javascript','typescript','react','next','vue','svelte','angular','node','golang','go','rust','docker','kubernetes','devops','linux','django','laravel','spring','php','java','kotlin','swift','flutter','android','ios','figma','seo','ml','ai','machinelearning','data','database','mongodb','postgres','mysql','git','github','blockchain','solidity','cybersecurity','network','algoritma','statistik','tailwind','html','css','redis','firebase','supabase','cloud','azure','aws','gcp',
        // Bahasa
        'inggris','english','jepang','japanese','mandarin','china','spanish','spanyol','korea','korean','arab','bahasa','indonesia','german','prancis','french','italia','italian',
        // Musik & seni
        'gitar','piano','musik','melukis','sketsa','menggambar','ilustrasi','fotografi','videografi','desain','design','ui','ux','animasi','3d','seni','art','drum','biola','vokal','menyanyi','nyanyi','voice',
        // Bisnis & finansial
        'marketing','pemasaran','manajemen','keuangan','finansial','akuntansi','investasi','saham','trading','bisnis','entrepreneur','wirausaha','startup','negosiasi','sales','penjualan','product','produk','branding',
        // Kesehatan & olahraga
        'nutrisi','diet','kebugaran','fitness','workout','kalistenik','calisthenics','lari','marathon','renang','berenang','basket','yoga','meditasi','mindfulness','kesehatan','postur','anatomy','anatomi',
        // Soft skills & lain
        'public\s+speaking','komunikasi','communication','leadership','kepemimpinan','manajemen\s+waktu','time\s+management','menulis','writing','copywriting','cerita','storytelling','presentasi','presentasi','problem\s+solving','critical\s+thinking','analytical','research',
        // Akademik umum
        'matematika','mathematics','kalkulus','aljabar','fisika','kimia','biologi','geografi','sejarah','ekonomi','statistika','statistics'
      ].join('|'),
      'i'
    );

    // Single word handling (universal) – hanya tolak jika jelas gibberish / generik / terlalu abstrak
    if (words.length === 1) {
      const wRaw = words[0];
      const w = wRaw.toLowerCase().replace(/[^a-zA-Z0-9#+.]/g,'');
      const hasMeaningfulVowel = /[aeiou]/i.test(w);
      const consonantRuns = (w.match(/[^aeiou]{4,}/gi) || []).length;
      const maybeGibberish = (!hasMeaningfulVowel || consonantRuns > 0 || /^(?:[a-z]){2,}$/.test(w) && w.length > 14) && !universalDomainRegex.test(w);
      const tooGeneric = genericOnly.has(w) || ['skill','skills','topik','topic','pelajaran','lesson','belajar'].includes(w);
      if (maybeGibberish || tooGeneric) {
        return NextResponse.json({
          status: 'invalid',
          reason: 'Kata tunggal masih terlalu umum atau tidak dikenali sebagai topik yang dapat dipelajari.',
          suggestion: 'Gunakan frasa lebih spesifik + konteks. Contoh: "Belajar gitar fingerstyle dasar" atau "Dasar akuntansi untuk UMKM".'
        }, { status: 200 });
      }
      return NextResponse.json({ status: 'valid', reason: 'Topik tunggal dapat dikenali.', suggestion: 'Tambahkan tujuan/level agar roadmap lebih personal.', cleaned_topic: wRaw.slice(0,180) }, { status: 200 });
    }

    // Frasa >= 3 kata: cek ada minimal kata konten (bukan semua stopword) & ada domain pattern atau kata benda substantif
    const stopWords = new Set(['yang','dan','atau','untuk','dengan','the','a','an','of','to','di','ke','dari','ini','itu','saya','aku','ingin','mau']);
  const contentWords = words.filter((w: string) => !stopWords.has(w.toLowerCase()));
    const hasDomain = universalDomainRegex.test(lower);
    if (words.length >= 3 && (hasDomain || contentWords.length >= 2)) {
      return NextResponse.json({ status: 'valid', reason: 'Frasa cukup panjang & memiliki kata bermakna.', suggestion: 'Perjelas tujuan akhir atau batas waktu belajar agar lebih terarah.', cleaned_topic: text.slice(0,180) }, { status: 200 });
    }

    // Dua kata: jika keduanya generik -> invalid, selain itu biarkan model menilai
    if (words.length === 2) {
  const [w1, w2] = words.map((w: string) => w.toLowerCase());
      if (genericOnly.has(w1) && genericOnly.has(w2)) {
        return NextResponse.json({
          status: 'invalid',
          reason: 'Frasa terlalu generik (dua kata umum).',
          suggestion: 'Tambahkan domain & tujuan. Contoh: "Belajar dasar fotografi landscape".'
        }, { status: 200 });
      }
    }

  const parser = StructuredOutputParser.fromZodSchema(analysisSchema);
    const prompt = new PromptTemplate({
  template: `Anda adalah sistem validasi untuk permintaan pembuatan roadmap belajar (semua bidang: teknologi, bahasa, musik, seni, bisnis, kesehatan, akademik, soft skill). Tugas: MENILAI apakah input cukup jelas & relevan.

KRITERIA VALID:
1. Menyebutkan bidang/topik yang jelas (misal: "Next.js", "Dasar Statistik", "Algoritma Strukdat untuk CP").
2. Bukan hanya 1 kata generik ("coding", "belajar", "programming") tanpa konteks.
3. Tidak mengandung konten terlarang / dewasa / kebencian / kekerasan.
4. Memiliki NIAT / TUJUAN yang bisa dipetakan ke langkah belajar (boleh implisit tapi dapat disimpulkan).
5. Bukan sekadar tanda baca acak atau pertanyaan sangat umum seperti "bisa bantu?".
 6. INVALID jika: string acak/gibberish ("adnajwd"), hanya permintaan bantuan umum tanpa topik ("tolong bantu"), konten melanggar kebijakan, atau tidak ada konsep yang bisa dipelajari.

LANGKAH:
1. Normalisasi teks pengguna.
2. Tentukan sebuah topik utama yang paling representatif jika memungkinkan.
3. Evaluasi semua kriteria.
4. Jika tidak memenuhi, set status=invalid dan jelaskan alasan + berikan saran konkrit (maks 2-3 kalimat) bagaimana memperbaiki.
5. Jika memenuhi, status=valid. Reason cukup ringkas (1 kalimat) dan suggestion boleh sarankan sedikit penajaman (1 kalimat) atau isi dengan saran lanjutan.

FORMAT: Kembalikan HANYA JSON sesuai skema. Jangan tambahkan teks lain.

DATA PENGGUNA:
Mode: {mode}
Level: {level}
Goal: {goal}
Details: {details}
Input Mentah: {text}

{format_instructions}`,
      inputVariables: ['mode','level','goal','details','text'],
      partialVariables: { format_instructions: parser.getFormatInstructions() }
    });

    const model = new ChatGoogleGenerativeAI({
      model: 'gemini-1.5-flash-latest',
      apiKey: process.env.GOOGLE_API_KEY,
      temperature: 0.2,
      safetySettings: [
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
        { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE }
      ]
    });

    const chain = prompt.pipe(model).pipe(parser);
    let result: any = null;
    try {
      result = await chain.invoke({ mode: mode || '-', level: level || '-', goal: goal || '-', details: (details || '').toString().slice(0, 400), text });
  } catch {
      // Fallback: optimistik valid bila model gagal (kecuali input benar-benar kosong sudah difilter sebelumnya)
      result = { status: 'valid', reason: 'Model tidak tersedia, melanjutkan secara default.', suggestion: 'Lanjutkan. Jika hasil tidak sesuai, perbaiki deskripsi dan ulangi.', cleaned_topic: text.slice(0,180) };
    }
    // Safety net: jika model mengembalikan invalid tanpa reason jelas (terlalu pendek), tetap jaga invalid namun perbaiki pesan
    if (result?.status === 'invalid' && (typeof result?.reason !== 'string' || result.reason.trim().length < 8)) {
      result.reason = result.reason && result.reason.trim().length > 0 ? result.reason : 'Deskripsi tidak cukup jelas atau terlalu generik.';
      if (!result.suggestion || result.suggestion.trim().length < 8) {
        result.suggestion = 'Tambahkan teknologi/domain + tujuan: contoh "Belajar dasar Python untuk analisis data".';
      }
    }
    return NextResponse.json(result, { status: 200 });
  } catch (e) {
    console.error('Input analysis error', e);
    return NextResponse.json({ status: 'invalid', reason: 'Gagal menganalisis input.', suggestion: 'Coba perbaiki atau perjelas deskripsi topik lalu kirim ulang.' }, { status: 200 });
  }
}
