<div align="center">

<img src="public/logo/logonextstep.png" alt="NEXTSTEP Logo" width="200" />

# NEXTSTEP

_AI-assisted personalized roadmap & incremental learning platform._

Roadmaps ➜ Incremental Materials ➜ Context-Aware Assistant ➜ Practice ➜ Progress & Rating.

[🌐 Live Demo](https://nextstep-kmipn.vercel.app)
Disarankan untuk login menggunakan *Google* untuk performa maksimal

</div>

---

Halo juri KMIPN 2025! Terima kasih sudah meluangkan waktu meninjau NEXTSTEP; kami sangat antusias menunjukkan bagaimana platform ini membantu talenta Indonesia bertumbuh melalui pengalaman belajar yang adaptif, transparan, dan penuh kendali di tangan pengguna.

## Daftar Isi

- [NEXTSTEP](#nextstep)
  - [Daftar Isi](#daftar-isi)
  - [Ringkasan Singkat](#ringkasan-singkat)
  - [Fitur Utama](#fitur-utama)
  - [Teknologi yang Digunakan](#teknologi-yang-digunakan)
  - [Arsitektur \& Alur Data](#arsitektur--alur-data)
    - [Alur Belajar (Subbab)](#alur-belajar-subbab)
    - [Event Konteks Asisten](#event-konteks-asisten)
  - [Kemampuan AI](#kemampuan-ai)
  - [Memulai Pengembangan](#memulai-pengembangan)
    - [Prasyarat](#prasyarat)
    - [Langkah Instalasi](#langkah-instalasi)
  - [Variabel Lingkungan](#variabel-lingkungan)
  - [Perintah NPM](#perintah-npm)
  - [Struktur Proyek Ringkas](#struktur-proyek-ringkas)
  - [Modul Penting](#modul-penting)
  - [Keamanan \& Praktik Baik](#keamanan--praktik-baik)
  - [Troubleshooting](#troubleshooting)
  - [Roadmap Pengembangan](#roadmap-pengembangan)
  - [Lisensi](#lisensi)

---

## Ringkasan Singkat

NEXTSTEP adalah aplikasi pembelajaran terstruktur yang memecah skill besar menjadi roadmap multi-milestone. Materi disajikan bertahap (milestone ➜ subbab) dengan dukungan AI untuk penjelasan tambahan, sumber referensi, dan tanya-jawab kontekstual. Fokus utama: alur belajar fokus, progresif, cepat diakses, serta transparan dengan kontrol penuh di tangan pengguna.

## Fitur Utama

- **Roadmap builder & viewer** dengan milestone dan subbab granular.
- **Generation on-demand**: materi hanya dihasilkan ketika pengguna memicu aksi (tanpa auto-generate saat membuka roadmap).
- **Prefetch & skeleton adaptif** untuk menjaga pengalaman belajar tetap mulus.
- **Owi, kontekstual AI assistant** yang selalu tahu konteks subbab aktif.
- **AI explanation parser** berbasis Zod + fallback ketika model mengeluarkan fenced JSON.
- **Quiz & flashcards** per milestone untuk evaluasi pembelajaran dengan ikon status jelas di seluruh TOC.
- **Progress tracking fleksibel**: milestone kini dapat diakses tanpa gating berlapis, namun progress tetap tersimpan otomatis.
- **Hero image dinamis** dengan fallback deterministik dan cache-friendly.
- **Public/private roadmap** beserta rating & berbagi referensi sumber secara otomatis.

## Teknologi yang Digunakan

| Lapisan | Teknologi |
| --- | --- |
| Frontend | Next.js 15 App Router, React 19, TailwindCSS 4, Framer Motion/GSAP untuk animasi |
| Backend | Next.js server actions & API Route Handler, Prisma ORM, PostgreSQL |
| Authentication | NextAuth (Google OAuth + Credentials) |
| AI & LLM | Google Gemini (Generative AI), GitHub Models (Azure AI Inference), LangChain, Zod Structured Output |
| Utilities | React Flow, Lucide Icons, Headless UI |

## Arsitektur & Alur Data

```
Client (App Router)
├─ layout.tsx / providers.tsx
├─ dashboard/
│   ├─ roadmaps/
│   │   ├─ [id]/page.tsx (overview)
│   │   └─ [id]/read/page.tsx (server component)
│   │        ├─ IncrementalMaterial (client)
│   │        ├─ ReaderHeroImage (server/client hybrid)
│   │        └─ ReaderAssistantBubble (client)
│   └─ new/, profile/, settings/, dll
└─ auth pages (login, signup, callback)

API Routes (app/api/*)
├─ roadmaps/*        → CRUD, progress, prepare-materials, publish, verify
├─ reader/*          → assistant chat (Owi)
├─ generate-*        → judul, roadmap, mindmap, explanation
├─ public/*          → konten publik & pencarian
└─ user/*            → profil, preferensi, penghapusan akun

Lib Layer (lib/*)
├─ prisma.ts         → singleton Prisma client (menghindari pool timeout)
├─ prompts.ts        → definisi prompt archetype + parser Zod
├─ ai/githubModels.ts→ wrapper GitHub Models / Azure AI Inference
├─ search.ts         → lightweight SERP ranking
└─ utils.ts, security.ts, topics/*

Persistence
└─ PostgreSQL (Prisma schema + migrasi)

Eksternal
├─ Google Generative AI (Gemini) untuk penjelasan dan generation
├─ GitHub Models (GPT-5 Mini) untuk alternatif/completion tertentu
└─ Image CDN picsum.photos dan asset lokal
```

### Alur Belajar (Subbab)

1. Pengguna membuka `dashboard/roadmaps/:id/read?m=<milestone>&s=<subbab>`.
2. Server component memuat roadmap + materi awal dari database.
3. Komponen `IncrementalMaterial` merender materi jika sudah tersedia.
4. Jika materi belum ada, pengguna menekan tombol “Generate Milestone” ➜ POST `prepare-materials?m=0/1/...`.
5. Setelah sukses, roadmap direfresh, event `reader:context` dipancarkan, dan prefetch subbab berikutnya dijalankan di background.
6. Pengguna dapat bertanya ke Owi (API `/api/reader/ask`) dengan konteks yang sudah disiapkan.

### Event Konteks Asisten

```ts
{
  title: string;
  body: string;      // dipotong untuk efisiensi token
  points: string[];  // poin penting
  roadmapId: string;
  m: number;
  s: number;
}
```

Listener di `ReaderAssistantBubble` melakukan shallow compare dan hanya memperbarui state bila konteks berubah.

## Kemampuan AI

- **Structured explanations**: output JSON mengikuti skema `explanationSchema` (Zod) untuk render konsisten.
- **Multi-archetype prompt**: conceptual, practical skill, analytical, factual list.
- **Lightweight RAG**: menggunakan materi roadmap aktif + referensi SERP ringan sebagai konteks tambahan.
- **Fallback parser**: menghapus fence ```json untuk menangani output yang tidak bersih.
- **Manual generation**: milestone hanya diproduksi ketika pengguna men-trigger aksi agar penggunaan kuota AI terkendali.

Diagram ringkas RAG:

```
Pertanyaan Pengguna → (Konteks Lokal + Referensi) → Prompt → Model → Post-process → Jawaban + Referensi
```

## Memulai Pengembangan

### Prasyarat

- Node.js 18.x atau lebih baru (disarankan LTS).
- PostgreSQL running instance.
- API key untuk Google Generative AI dan GitHub Models (via Azure AI Inference).

### Langkah Instalasi

```powershell
git clone <repo-url>
cd nextstep
cp .env.example .env    # Jika belum ada, buat file .env manual

npm install             # Install dependensi
npx prisma migrate deploy

# (Opsional) seed roadmap contoh
npm run db:seed

# Jalankan pengembangan (menggunakan Turbopack)
npm run dev

# Build & jalankan produksi
npm run build
npm run start
```

Perintah di atas ditulis untuk PowerShell (Windows). Sesuaikan bila memakai shell lain.

## Variabel Lingkungan

| Key | Deskripsi | Contoh |
| --- | --- | --- |
| `DATABASE_URL` | Koneksi PostgreSQL untuk Prisma | `postgresql://user:pass@localhost:5432/nextstep` |
| `GOOGLE_API_KEY` | Token Google Generative AI (Gemini) | `ya29...` |
| `GITHUB_TOKEN` | Token GitHub Models (Azure AI Inference) | `ghp_xxx` |
| `GITHUB_MODELS_ENDPOINT` | Endpoint inference GitHub (opsional) | `https://models.github.ai/inference` |
| `AUTH_GOOGLE_ID` | Client ID Google OAuth | *lihat Google Cloud Console* |
| `AUTH_GOOGLE_SECRET` | Client Secret Google OAuth | *lihat Google Cloud Console* |
| `AUTH_SECRET` | Secret NextAuth untuk signing session | `base64-encoded-secret` |
| `NEXTAUTH_URL` | Origin aplikasi untuk callback NextAuth | `http://localhost:3000` |

> Tambahkan variabel lain sesuai integrasi tambahan (misal `AZURE_OPENAI_*` bila digunakan). Pastikan tidak commit file `.env` ke repository publik.

## Perintah NPM

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server Next.js dengan Turbopack (development) |
| `npm run build` | Generate Prisma client lalu build Next.js untuk produksi |
| `npm run start` | Menjalankan build produksi |
| `npm run lint` | Menjalankan ESLint (`next lint`) |
| `npm run db:seed` | Menjalankan seed data (`prisma/seed.ts`) |
| `npm run prisma:generate` | Membuat ulang Prisma client |

## Struktur Proyek Ringkas

```
app/
  api/
    roadmaps/...
    reader/...
    generate-*/...
  dashboard/
    roadmaps/[id]/read/page.tsx   # entry halaman membaca roadmap
components/
  IncrementalMaterial.tsx         # render + trigger generate materi
  RoadmapTracker.tsx              # progress, akses milestone bebas, manual generation
  ReaderAssistantBubble.tsx       # UI asisten Owi
  ...
lib/
  prisma.ts                       # Prisma singleton
  prompts.ts                      # kumpulan prompt & parser Zod
  ai/githubModels.ts              # wrapper GitHub Models
prisma/
  schema.prisma                   # definisi database
  migrations/                     # riwayat migrasi
public/                           # asset statis
```

## Modul Penting

- `components/RoadmapTracker.tsx` – mengelola status roadmap, publish, trigger generate milestone secara manual, dan membuka akses ke semua milestone tanpa penguncian berjenjang.
- `components/IncrementalMaterial.tsx` – menampilkan materi subbab, mengirim event konteks, dan prefetch materi berikut.
- `app/api/roadmaps/[id]/prepare-materials/route.ts` – orchestrator penyiapan materi, logging error terstruktur, dan integrasi AI.
- `app/api/reader/ask/route.ts` – endpoint tanya-jawab Owi dengan konteks lokal + referensi eksternal.
- `lib/prisma.ts` – pengaturan Prisma singleton untuk mencegah error `Timed out fetching a connection`.
- `lib/prompts.ts` – definisi archetype prompt AI terstruktur.

## Keamanan & Praktik Baik

- Progress tracker mencatat penyelesaian materi dan kuis tanpa memaksa gating, sehingga pengguna tetap bebas menjelajah sambil menjaga histori belajar.
- Seluruh secret tetap di sisi server (API routes) dan tidak terekspos di client.
- Hero image dan konten lainnya dibersihkan agar aman dari injection (sanitasi slug, hashing seed).
- Audit log dan error logging pada endpoint `prepare-materials` membantu debug kegagalan AI.
- Gunakan HTTPS & proxy yang aman saat deployment.

## Troubleshooting

| Gejala | Penyebab Umum | Solusi |
| --- | --- | --- |
| `Timed out fetching a new connection from the connection pool` | Prisma membuat banyak instance | Pastikan hanya menggunakan `lib/prisma.ts` singleton & jalankan `npm run build` setelah update .env |
| Materi tidak muncul setelah generate | Job AI gagal / dibatalkan | Cek log server (`prepare-materials`), manfaatkan tombol “Coba Lagi” pada UI |
| Login Google gagal | Variabel OAuth kosong / callback mismatch | Pastikan `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, dan `NEXTAUTH_URL` terisi benar |
| Output AI bukan JSON valid | Model menambahkan ```json fence | Parser fallback akan mencoba memperbaiki; jika gagal, ulangi prompt atau cek quota |

Tips tambahan:
- Jalankan `npm run lint` sebelum commit.
- Gunakan `npm run db:seed` untuk mengisi contoh data cepat.
- Cek kuota API (Gemini & GitHub) bila generation berulang gagal.

## Roadmap Pengembangan

- Multi-level prefetch (2+ subbab sekaligus).
- AbortController saat pengguna berpindah subbab cepat.
- Caching struktur roadmap di client (Context/SWR).
- Ringkasan otomatis sebelum mengirim konteks ke AI (efisiensi token).
- Rate limiting & telemetry untuk endpoint AI.
- Integrasi vector store untuk full RAG.

## Lisensi

Hak cipta © Tim LoginSek. Seluruh kode, konten, dan desain dilindungi. Penggunaan di luar tim inti memerlukan izin tertulis.

---

Made by Abdullah Shamil Basayev, Dwi Ahmad Khairy, dan Yefta Octavianus Santo.

Made with focus on incremental learning & pragmatic AI.
