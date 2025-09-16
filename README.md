## LEARNUP
AI-assisted personalized roadmap & incremental learning platform.

Alur: Roadmaps ➜ Incremental Materials ➜ Context-Aware Assistant ➜ Practice (Flashcards & Quiz) ➜ Progress & Rating.

---

## ✨ Ringkasan
LearnUp adalah aplikasi pembelajaran terstruktur yang menghasilkan dan menyajikan materi secara bertahap (milestone ➜ subbab) dengan dukungan AI untuk penjelasan tambahan, sumber referensi, dan tanya-jawab kontekstual. Fokus utama: alur belajar fokus, progresif, cepat diakses, dan tetap transparan (menyediakan referensi & kontrol pengguna).

## 🎯 Tujuan Utama
- Memecah skill / topik besar menjadi roadmap multi-milestone.
- Menyediakan konten granular (subbab) yang bisa dihasilkan atau disempurnakan secara incremental.
- Memberikan asisten (Owi) yang memahami konteks materi aktif tanpa harus mengirim seluruh histori setiap kali.
- Mempercepat navigasi antar subbab dengan prefetch & background generation.
- Menyediakan evaluasi pembelajaran (quiz & flashcards) serta pelacakan progres.

## 🧩 Fitur Utama
- Roadmap builder & viewer (milestone + subbab).
- Incremental material generation (POST /prepare-materials) hanya saat diperlukan.
- Skeleton loading adaptif & prefetch materi berikutnya.
- Hero image dinamis dengan fallback cerdas (picsum + hash + local fallback).
- AI Explanation: structured JSON output + fallback parser untuk output fenced.
- AI Assistant (Owi) dengan event-driven context injection (`reader:context`).
- Referensi sumber otomatis (pencarian ringan + ranking authority host).
- Quiz per milestone & flashcards inline.
- Progress tracking + gating (milestone berikut butuh milestone sebelumnya selesai + quiz).
- UX optimizations: scroll reset, dynamic code-splitting, delayed load untuk heavy widgets.

## 🏗 Arsitektur Tingkat Tinggi
```
Client (App Router Components)
	├─ Layout / Providers
	├─ Dashboard / Roadmaps
	│    └─ Read Page (Server Component)
	│         ├─ IncrementalMaterial (Client)
	│         ├─ ReaderHeroImage (Server/Client hybrid)
	│         ├─ ReaderAssistantBubble (Client)
	│         └─ Progress / TOC / Quiz Links
	└─ Auth Pages / Signup / Login

API Routes (app/api/*)
	├─ roadmaps/* (fetch, prepare-materials, generation)
	├─ generate-explanation (AI structured output)
	├─ generate-title / generate-roadmap / generate-mindmap
	├─ reader/ask (assistant Q&A)
	└─ get-resources / topics / user

Lib Layer (lib/*)
	├─ prisma.ts (DB connection)
	├─ prompts.ts (Zod + PromptTemplate + parser)
	├─ search.ts (lightweight search + ranking)
	├─ utils / security helpers

Persistence
	└─ PostgreSQL (via Prisma schema)

External
	├─ Google Generative AI (Gemini) for explanation & generation
	├─ Image CDN (picsum.photos etc.)
	└─ Authentication (next-auth)
```

### Alur Data (Contoh Membaca Satu Subbab)
1. User membuka `/dashboard/roadmaps/:id/read?m=X&s=Y`.
2. Server component `read/page.tsx` mengambil roadmap + content (milestone/subbab) via Prisma.
3. `IncrementalMaterial` menerima `initialMaterial` (jika sudah ada) dan langsung render tanpa delay.
4. Jika subbab belum pernah di-generate: client men-trigger POST `prepare-materials` → setelah sukses fetch ulang struktur dan set materi.
5. Setelah materi siap: 
	 - Dispatch event `reader:context` ➜ Owi bubble update konteks.
	 - Trigger background prefetch/generate node berikutnya.
	 - Fetch AI explanation + sumber (non-blocking).
6. User dapat bertanya ke Owi → `/api/reader/ask` memakai konteks + history.

### Simple RAG (Retrieval Augmented Generation)
Walau belum menggunakan vektor store penuh, pendekatan yang dipakai bersifat RAG sederhana:
1. Sumber dasar: materi roadmap (milestone + subbab) yang sudah ada.
2. Ketika user bertanya, konteks aktif (title + cuplikan body + points) dikirimkan.
3. (Opsional ringan) Sumber eksternal ringkas (search ranking) menambah referensi.
4. Prompt AI dibentuk dari: konteks aktif + pertanyaan user + gaya jawaban ringkas.
5. Output dibersihkan (cleanText) & ditampilkan.

Diagram ringkas:
```
User Question → (Konteks Lokal + Cuplikan) → Prompt → Model → Post-process → Jawaban + (opsional) Referensi
```
Ini dapat ditingkatkan ke full RAG dengan: embedding + vector similarity untuk memilih subbab relevan lintas milestone.

### Event Konteks Asisten
CustomEvent: `reader:context` dengan payload:
```ts
{
	title: string;
	body: string;        // truncated
	points: string[];    // truncated
	roadmapId: string;
	m: number;
	s: number;
}
```
Listener di `ReaderAssistantBubble` melakukan shallow compare & update state hanya jika berubah.

## 🔐 Keamanan & Pembatasan
- Gating milestone: tidak bisa loncat sebelum milestone sebelumnya lengkap + quiz selesai.
- Input sanitization ringan (seed hero image disanitasi & hashed).
- Hindari bocor API key: hanya di server routes.
- Fallback parser membatasi parsing JSON terkontrol (brace match sederhana).

## ⚙️ Instalasi & Menjalankan
### Prasyarat
- Node.js 18+ (disarankan LTS)
- PostgreSQL database
- API key Google Generative AI (GOOGLE_API_KEY)

### Langkah Setup
```bash
git clone <repo-url>
cd learn-up
cp .env.example .env   # (jika tersedia, atau buat manual)

# Install dependencies
npm install

# Jalankan migrasi Prisma
npx prisma migrate deploy

# (Opsional) Seed data sample
npx tsx prisma/seed-sample-roadmaps.ts

# Development
npm run dev

# Production build
npm run build
npm run start
```

### Variabel Lingkungan (contoh)
```
DATABASE_URL=postgresql://user:pass@host:5432/db
GOOGLE_API_KEY=xxxxxxxxxxxxxxxx
NEXTAUTH_SECRET=some-long-random
NEXTAUTH_URL=http://localhost:3000
```

## 🚀 Optimisasi Performa yang Sudah Ada
- Prefetch next material (background) → navigasi lebih cepat.
- Lazy load flashcards (dynamic import).
- Removal delay skeleton saat materi sudah ada.
- Hero image preload + fallback deterministic.
- Kecilkan payload event konteks (truncate body & points).

## 📈 Potensi Peningkatan Selanjutnya
- Multi-level prefetch (next 2 subbab sekaligus).
- AbortController untuk cancel fetch/generate saat switching cepat.
- Caching roadmap structure di client (Context atau SWR) untuk kurangi fetch berulang.
- Summarization step sebelum kirim konteks ke AI (lebih ringan token usage).
- Rate limiting untuk endpoint AI.
- Telemetry (waktu generate, latensi fetch, success rate fallback parser).

## 🗃 Struktur Direktori (ringkas)
```
app/
	api/
		generate-explanation/route.ts
		roadmaps/... prepare-materials dll
	dashboard/roadmaps/[id]/read/page.tsx
components/
	IncrementalMaterial.tsx
	ReaderAssistantBubble.tsx
	ReaderHeroImage.tsx
	NextMaterialLink.tsx
	FlashcardsInline.tsx
lib/
	prompts.ts
	search.ts
	prisma.ts
prisma/
	schema.prisma
```

## 🧠 Desain Kunci
| Area | Pendekatan | Alasan |
|------|------------|--------|
| Incremental Material | Generate on-demand + prefetch forward | Minimalkan cold-start saat user maju |
| Assistant Context | CustomEvent dari material -> bubble | Hindari prop drilling & global store kompleks |
| AI Output Parsing | Zod StructuredOutput + fallback fence stripping | Reliabilitas tinggi walau model kadang menambah ```json |
| Image Strategy | Deterministic picsum + fallback seeds + local asset | Stabil, cegah 404, estetika konsisten |
| Milestone Gating | Server redirect rules | Pastikan progres linear & terukur |
| UX Perception | Skeleton hanya ketika perlu | Kurangi latency terasa, loading lebih jujur |

## ❓ FAQ Singkat
**Kenapa masih ada skeleton kadang?** Karena node belum pernah dihasilkan (perlu generate pertama). Setelah itu cepat.

**Apa yang terjadi kalau AI return JSON pakai ```json?** Fallback parser strip fence & ekstrak objek pertama.

**Apakah Owi mengirim semua body tiap chat?** Tidak—hanya konteks awal + history. Bisa dioptimasi ke ringkasan ke depan.

## 📜 Lisensi & Hak Cipta
Hak cipta © Tim LoginSek. Seluruh kode, konten, dan desain dilindungi. Penggunaan di luar tim inti memerlukan izin.

---
Made with focus on incremental learning & pragmatic AI.
