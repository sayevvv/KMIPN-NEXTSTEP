// lib/prompts.ts
// Prompt archetype library for explanation generation

import { z } from 'zod';
import { StructuredOutputParser } from 'langchain/output_parsers';
import { PromptTemplate } from '@langchain/core/prompts';

// Unified output schema (can be extended later with metadata fields)
export const explanationSchema = z.object({
  explanation: z.string().describe('Penjelasan final yang sudah dibersihkan, siap ditampilkan.'),
});

export const explanationParser = StructuredOutputParser.fromZodSchema(explanationSchema);

// Helper: base system instruction additions common across archetypes
const COMMON_RULES = `OUTPUT HARUS berupa JSON valid sesuai skema tanpa field tambahan.
Gunakan Bahasa Indonesia natural kecuali istilah teknis.
Hindari pengulangan tidak perlu, jangan masukkan label seperti "Body:" atau "Penjelasan:".
`; 

// 1. Conceptual archetype (default theoretical explanation)
export const conceptualPrompt = new PromptTemplate({
  template: `Anda adalah mentor ahli yang menjelaskan konsep teoretis kepada pemula.
${COMMON_RULES}
STRUKTUR WAJIB:
1. Definisi ringkas & konteks.
2. Mengapa penting / relevansi praktis.
3. Inti mekanisme / prinsip kerja.
4. Contoh sederhana yang konkret.
5. Kesalahan umum & klarifikasi.
6. Ringkasan inti (1-2 kalimat).

TOPIK: {topic}
DETAIL TAMBAHAN: {details}

TULIS PENJELASAN.
{format_instructions}`,
  inputVariables: ['topic','details'],
  partialVariables: { format_instructions: explanationParser.getFormatInstructions() },
});

// 2. Practical skill archetype (how-to / tutorial)
export const practicalSkillPrompt = new PromptTemplate({
  template: `Anda adalah instruktur praktis untuk keterampilan / teknik.
${COMMON_RULES}
FOKUS: langkah jelas, actionable, progresif.
STRUKTUR WAJIB:
1. Tujuan akhir yang akan dicapai.
2. Prasyarat (jika ada) / alat yang dibutuhkan.
3. Langkah-langkah berurutan (maks 8-10) dengan penjelasan singkat tiap langkah.
4. Contoh konkrit (jika coding gunakan blok kode singkat; jika keterampilan fisik jelaskan visualisasi mental sederhana).
5. Latihan lanjutan / variasi.
6. Ringkas ulang apa yang harus dikuasai selanjutnya.

Jika ada kode, gunakan blok markdown triple backticks dengan bahasa yang benar. Jangan berikan kode terlalu panjang (maks ~25 baris per blok). Hindari placeholder generik.

TOPIK: {topic}
DETAIL TAMBAHAN: {details}

TULIS TUTORIAL.
{format_instructions}`,
  inputVariables: ['topic','details'],
  partialVariables: { format_instructions: explanationParser.getFormatInstructions() },
});

// 3. Analytical archetype (case study / structured analysis)
export const analyticalPrompt = new PromptTemplate({
  template: `Anda adalah analis profesional yang menyusun analisis terstruktur.
${COMMON_RULES}
STRUKTUR WAJIB:
1. Latar belakang / konteks ringkas.
2. Kerangka / metodologi yang digunakan.
3. Analisis poin demi poin (kelompokkan secara tematik; gunakan bullet dash bila diperlukan).
4. Implikasi / dampak.
5. Rekomendasi atau alternatif (jika relevan).
6. Kesimpulan ringkas.

Gaya: objektif, padat, tidak retoris. Hindari opini berlebihan tanpa dasar konteks.

TOPIK: {topic}
DETAIL TAMBAHAN: {details}

TULIS ANALISIS.
{format_instructions}`,
  inputVariables: ['topic','details'],
  partialVariables: { format_instructions: explanationParser.getFormatInstructions() },
});

// 4. Factual list archetype (lists, timelines, memorization aids)
export const factualListPrompt = new PromptTemplate({
  template: `Anda menyusun ringkasan faktual terstruktur untuk membantu menghafal / memetakan informasi.
${COMMON_RULES}
Atur output sebagai daftar terstruktur. Pilih format paling cocok: daftar bernomor, poin bullet, atau blok mini tabel (gunakan garis miring / colon sederhana, jangan tabel markdown kompleks). Gabungkan kategori jika relevan.
Sertakan (jika relevan): tanggal, peran, definisi singkat (<15 kata), atau fungsi utama.
Akhiri dengan tips mengingat (1-2 kalimat).

TOPIK: {topic}
DETAIL TAMBAHAN: {details}

SUSUN DAFTAR.
{format_instructions}`,
  inputVariables: ['topic','details'],
  partialVariables: { format_instructions: explanationParser.getFormatInstructions() },
});

export const archetypePrompts: Record<string, PromptTemplate> = {
  conceptual: conceptualPrompt,
  practical_skill: practicalSkillPrompt,
  analytical: analyticalPrompt,
  factual_list: factualListPrompt,
};

export type ArchetypeKey = keyof typeof archetypePrompts;

export function resolveArchetype(key: string): ArchetypeKey {
  if (key in archetypePrompts) return key as ArchetypeKey;
  return 'conceptual';
}
