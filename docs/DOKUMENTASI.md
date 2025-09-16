# LearnUp – Dokumentasi Teknis Lengkap

> Hak Cipta (c) 2025 Tim LoginSek — Abdullah Shamil Basayev, Dwi Ahmad Khairy, Yefta Octavianus Santo. Seluruh hak cipta dilindungi undang‑undang. Dilarang memperbanyak sebagian atau seluruh isi tanpa izin tertulis dari pemilik.

---
## 1. Ringkasan Produk
LearnUp adalah platform pembelajaran terstruktur yang sudah berjalan dan membantu pengguna mempelajari topik melalui:
- Roadmap terkurasi & dinamis (dapat di‑generate / diverifikasi).
- Materi incremental (penjelasan, poin penting, flashcards, MCQ, mindmap).
- Pelacakan progres & rating roadmap.
- Integrasi AI (pembuatan penjelasan, quiz, ringkasan sumber, mindmap, judul, dsb).

Tujuan utama: Mempercepat proses belajar dengan alur “roadmap → konsumsi materi → latihan / quiz → evaluasi → lanjut milestone”.

---
## 2. Arsitektur Tingkat Tinggi

```
Browser (Next.js App Router + Client Components)
        │
        │  (fetch / actions / streaming)
        ▼
Next.js Server (Route Handlers di /app/api/*)
        │
        ├─ Auth (NextAuth + Prisma Adapter)
        ├─ AI Providers (OpenAI / Azure / LangChain)
        ├─ Business Logic (lib/*.ts)
        │
        ▼
Prisma ORM ⇄ Database (PostgreSQL/MySQL/PlanetScale/Supabase)
        │
        ▼
Object/Data (Base64 avatar inline untuk kesederhanaan deployment)
```

Karakteristik:
- App Router (Next.js 15) dengan kombinasi Server Components & Client Components.
- Route Handlers (`app/api/.../route.ts`) bertindak sebagai thin controllers → memanggil service/helper di `lib/*`.
- Prisma sebagai data access layer (schema di `prisma/schema.prisma`).
- AI logic / prompt engineering terpusat di `lib/prompts.ts` & folder terkait.
- State UI minimal, banyak logika berada di server untuk kesederhanaan & keamanan.

---
## 3. Tumpukan Teknologi (Tech Stack)
| Layer          | Teknologi                 | Catatan                                           |
| -------------- | ------------------------- | ------------------------------------------------- |
| UI Framework   | Next.js (App Router)      | SSR, RSC, Route Handlers                          |
| Bahasa         | TypeScript                | Strict typing untuk stabilitas                    |
| Styling        | Tailwind CSS v4           | Utility-first, diimport di `app/globals.css`      |
| Auth           | NextAuth                  | Session-based, adapter Prisma                     |
| DB ORM         | Prisma                    | Migrations & schema versioning                    |
| DB             | (Tergantung lingkungan)   | Postgres disarankan                               |
| AI             | OpenAI / Azure / LangChain| Abstraksi di `lib/ai` & `lib/prompts`             |
| Icon           | lucide-react, tabler      | Hanya subset dipakai                              |
| Graph / Flow   | reactflow + dagre         | Visualisasi roadmap                               |
| Security Utils | Custom (`lib/security.ts`)| Rate limit, origin check, IP extraction           |
| Deployment     | Vercel                    | Build otomatis + environment vars                 |

---
## 4. Struktur Direktori (Ringkasan)
```
app/
  layout.tsx, page.tsx, providers.tsx
  api/...(endpoint AI, user, roadmap, quiz, topik)
  dashboard/... (UI pengguna login)
  r/[slug] (public / share)
components/ (komponen UI reusable & domain)
lib/ (prisma, prompts, quiz, search, security, utils)
prisma/ (schema, seed, migrations)
public/ (asset statis)
```

---
## 5. Alur Fungsional Utama
### 5.1 Roadmap
1. Generate / pilih roadmap → tersimpan di DB.
2. Pengguna membuka detail / membaca materi per milestone.
3. Pengguna menandai progres & memberi rating.
4. Roadmap dapat diverifikasi (AI + heuristik) untuk kualitas.

### 5.2 Materi Incremental
- Tiap bagian: Judul, penjelasan ringkas, poin penting, sumber, flashcards, quiz ringan.
- Dihasilkan AI berdasar topik / milestone.

### 5.3 Quiz & Flashcards
- Quiz MCQ/flashcards dihasilkan on-demand → menguji retensi.
- State jawaban dikelola client; penyimpanan skor opsional (dapat diperluas).

### 5.4 Avatar Upload
- Menerima URL https atau dataUrl.
- Optimasi opsional dengan `sharp` (fallback jika tidak tersedia).

---
## 6. Model Data (Ringkasan Konseptual)
Catatan: Lihat lengkap di `prisma/schema.prisma`.

Entitas inti (per desain domain tipikal):
- User: profil, image, preferences JSON.
- Roadmap: meta, relasi ke user (pemilik / publikasi / rating).
- Milestone: bagian roadmap.
- Material: konten pembelajaran (text / structured fields / sumber).
- Quiz / Question / Flashcard (bisa inline atau derived).
- Tracking / Progress: penanda posisi & status selesai.

(Implementasi spesifik dapat berubah — sesuaikan bila schema telah berevolusi.)

---
## 7. Keamanan & Praktik
| Aspek            | Implementasi                                                        |
| ---------------- | ------------------------------------------------------------------- |
| Auth             | NextAuth session server-side check tiap endpoint sensitif           |
| Rate Limit       | `rateLimit()` di `lib/security` (avatar, aksi intensif)             |
| Origin Check     | `isSameOrigin()` untuk POST penting                                 |
| Input Validasi   | Zod / manual sanitasi (perluasan disarankan)                        |
| Error Policy     | Try/catch minimalis; tidak bocorkan stack ke klien                  |
| AI Safety        | Prompt di-review; batasi injeksi prompt via sanitasi dasar          |
| Resource Limits  | Ukuran avatar, jumlah request / menit                               |

Catatan keamanan: Pendekatan minimalis namun efektif—komponen kompleks (audit log, verifikasi email) tidak ditampilkan karena scope kompetisi menekankan fungsional inti.

---
## 8. Integrasi AI
| Fitur               | Endpoint / Lokasi                      | Deskripsi                     |
| ------------------- | -------------------------------------- | ----------------------------- |
| Generate Penjelasan | `app/api/generate-explanation`         | Ringkasan & daftar sumber     |
| Mindmap             | `app/api/generate-mindmap`             | Struktur konsep relasional    |
| Roadmap             | `app/api/generate-roadmap*`            | Pembuatan langkah belajar     |
| Quiz                | `app/api/dashboard/.../quiz`           | Pertanyaan MCQ / flashcards   |
| Judul / Ringkas     | `app/api/generate-title` / short explanation | Konten singkat          |

Abstraksi prompt & parameter terpusat: `lib/prompts.ts` dan modul turunan (`lib/ai/*`).

### 8.1 Retrieval-Augmented Generation (RAG)
Pendekatan RAG yang digunakan bersifat ringan (low overhead) dan sudah berfungsi untuk memperkaya jawaban AI dengan sumber eksternal yang relevan.

Komponen:
- Retrieval eksternal: fungsi `search(query)` di `lib/search.ts` (menggunakan Serper API bila `SERPER_API_KEY` tersedia, fallback dummy sumber edukatif saat kunci tidak ada).
- Seleksi sumber: hasil dibatasi (default 3–5) dan dipotong ke snippet pendek untuk mencegah prompt overflow.
- Prompt injection: sumber dimasukkan sebagai blok referensi (list URL + ringkas snippet) sebelum instruksi utama model.
- Normalisasi: fallback hasil dummy selalu diberi penanda `source: fallback` agar bisa difilter atau diberi label di UI.

Alur Ringkas:
1. User memicu generasi (contoh: penjelasan topik).  
2. Sistem membangun query ringkas (topik + kata kunci turunan).  
3. `search()` dipanggil → mengembalikan daftar {title, link, snippet}.  
4. Top-N hasil (misal 3) diformat jadi bagian "SOURCES:" di awal prompt.  
5. Model menyusun keluaran dengan memanfaatkan konteks referensi tersebut.  
6. (Opsional) UI dapat menampilkan daftar sumber mentah agar transparan.

Karakteristik Desain:
- Tanpa indeks vektor: menghindari overhead embedding store (cukup untuk tahap ini).
- Deterministik ringan: limit hasil eksplisit → mengontrol panjang prompt & biaya.
- Graceful degradation: fallback lokal memastikan fitur tetap berfungsi di lingkungan dev tanpa API key eksternal.
- Mudah diekstensikan: dapat ditukar ke strategi multi-pass (misal: refine query) tanpa mengubah kontrak output `search()`.

Keunggulan Pendekatan Ini:
- Simple → rendah risiko kegagalan pipeline.
- Relevansi dasar tercapai cukup untuk topik edukatif umum.
- Biaya terkontrol (tidak ada penyimpanan embedding / re-indeks).

Catatan: Saat ini belum memakai re-ranking lanjutan atau chunking dokumen internal; pengayaan fokus pada sumber web umum yang sering cukup untuk konteks konsep.

---
## 9. Variabel Lingkungan (Contoh)
Buat file `.env` (jangan commit):
```
DATABASE_URL=postgresql://user:pass@host:5432/learnup
NEXTAUTH_SECRET=xxx
NEXTAUTH_URL=https://localhost:3000
OPENAI_API_KEY=sk-...
AVATAR_TRANSFORM=disabled   # jika ingin menonaktifkan sharp
```

---
## 10. Instalasi & Menjalankan Secara Lokal
### 10.1 Prasyarat
- Node.js 18+ (disarankan LTS terbaru)
- Paket manager (npm / pnpm / bun / yarn)
- Database Postgres (lokal atau managed)

### 10.2 Langkah
```
# Install dep
npm install

# Setup Prisma (generate client)
npm run prisma:generate

# (Opsional) Jalankan migrasi + seed
npx prisma migrate dev --name init
npm run db:seed

# Jalankan dev server
npm run dev
```
Akses: http://localhost:3000

### 10.3 Build Produksi
```
npm run build
npm start
```

---
## 11. Deployment (Vercel)
| Langkah           | Keterangan                                      |
| ----------------- | ----------------------------------------------- |
| Hubungkan Repo    | Import ke Vercel dashboard                      |
| Set Environment   | Masukkan semua variabel `.env`                  |
| Pilih Region      | Dekat mayoritas user                            |
| Build Command     | (default) `npm run build`                       |
| Output            | Next.js server (Node runtime)                   |
| Optimasi Avatar   | Install `sharp` hanya bila perlu (fallback ops.)|

Monitoring: Gunakan Vercel Logs + tambah logging struktural di endpoint penting.

---
## 12. Kinerja & Pengoptimalan
| Area                  | Taktik                              | Status              |
| --------------------- | ----------------------------------- | ------------------- |
| Bundle Size           | Hapus import ikon tak terpakai      | Berjalan            |
| Suspense / Skeleton   | Hydrator + mini skeleton            | Implemented (Browse)|
| Server Components     | Minimalkan client state             | Sedang berlangsung  |
| Lazy AI Calls         | Trigger on-demand                   | Aktif               |
| Edge Caching (future) | Revalidate fetch data publik        | Belum               |

---
## 13. Keunggulan Inti
- Generatif adaptif: Roadmap, penjelasan, quiz, dan mindmap dihasilkan on-demand oleh AI.
- Incremental learning: Materi dipecah menjadi bagian kecil dengan ringkasan, poin penting, flashcards, dan quiz.
- Visualisasi relasional: Mindmap & graph roadmap membantu orientasi konseptual.
- Fokus progres: Penandaan milestone & rating meningkatkan retensi dan feedback kurasi.
- Arsitektur ringan: App Router + server logic tipis memudahkan scaling awal dan audit cepat.
- Konsistensi gaya & aksesibilitas: Tailwind + pola komponen reusable.
- Optimasi opsional: Transformasi avatar tidak memblokir build (dependency opsional).

---
## 14. Lisensi Internal & Hak Cipta
Dokumen ini dan kode sumber terkait dilindungi hak cipta Tim LoginSek:
- Abdullah Shamil Basayev
- Dwi Ahmad Khairy
- Yefta Octavianus Santo

Penggunaan di luar tim membutuhkan persetujuan tertulis. Tidak dipublikasikan sebagai OSS secara eksplisit; jika hendak open source, tambahkan LICENSE yang sesuai (MIT / AGPL / dsb) dan sesuaikan watermark.

---
## 15. Watermark / Kredit
```
© 2025 LearnUp • Tim LoginSek
```

---
## 16. Kontak
Silakan hubungi anggota Tim LoginSek untuk koordinasi lanjutan atau perubahan arsitektur.

> Dokumen ini akan berkembang seiring iterasi fitur baru. Perbarui bagian yang terdampak setiap kali menambah modul besar.
