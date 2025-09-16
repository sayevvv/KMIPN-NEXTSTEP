# Pedoman Dokumentasi & Komentar Kode

Tujuan: Menjaga konsistensi, memudahkan onboarding tim, dan memastikan setiap modul inti mudah dipahami serta diextend.

## 1. Prinsip Umum
- Komentar menjawab: *"Kenapa keputusan ini diambil?"* bukan hanya *"Apa yang kode ini lakukan"* bila sudah jelas dari sintaks.
- Hindari komentar basi / usang: update bersamaan saat mengubah perilaku.
- Gunakan Bahasa Indonesia yang ringkas; istilah teknis biarkan dalam Bahasa Inggris jika lazim.
- Hindari menyalin ulang nama variabel dalam komentar (redundan).

## 2. Struktur TSDoc untuk Fungsi / Modul
Contoh blok modul (pada baris teratas file):
```
/**
 * lib/security.ts
 * Ringkasan 1–2 baris tentang tujuan modul.
 * Detail tambahan (opsional): batasan, trade-off, hal yang belum di-handle.
 */
```

Contoh fungsi:
```
/**
 * Menggabungkan class Tailwind dengan aman.
 * @param inputs Variadic daftar kelas / kondisi.
 * @returns String kelas final siap dipakai di elemen.
 */
function cn(...inputs: ClassValue[]): string { ... }
```

Gunakan tag umum:
- `@param` jelaskan maksud semantik (bukan tipe ulang)
- `@returns` jelaskan bentuk / kontrak penting
- `@throws` jika ada error domain spesifik

## 3. API Route Doc Block
Letakkan di paling atas file `route.ts`:
```
/**
 * Route: POST /api/generate-roadmap-gh
 * Deskripsi: <Ringkasan>.
 * Body (JSON): { ... }
 * Response 200: <bentuk>
 * Response 4xx/5xx: <error umum>
 * Catatan Keamanan: <jika ada, misal tanpa DB write / perlu rate-limit>
 */
```

## 4. Kapan Tidak Perlu Komentar
- Kode ekspresif & self-documenting (misal: pemanggilan helper jelas).
- Type/interface yang sudah sangat deskriptif.

## 5. Kapan WAJIB Komentar
- Algoritme dengan beberapa tahap transformasi.
- Heuristik / regex kompleks / parsing.
- Trade-off keputusan desain (misal: in-memory rate limiter).
- Fallback / graceful degradation (contoh: optional dependency `sharp`).

## 6. Penamaan
- Hindari prefix Hungarian (jangan `strName`).
- Gunakan kata penuh (misal: `duration`, `remaining`), kecuali loop indeks (`i`).
- Konstanta config UPPER_SNAKE_CASE bila benar-benar global penting.

## 7. Catatan Khusus AI / Prompt
- Pisahkan aturan umum ke konstanta (`COMMON_RULES`).
- Jelaskan struktur output wajib di komentarnya atau skema Zod.
- Jika ada fallback provider, beri catatan di header modul.

## 8. Contoh Singkat (Complete)
```
/**
 * Rate limit sederhana in-memory berbasis key.
 * @param key Kombinasi unik (userId|resource|bucket)
 * @param limit Batas maksimum request per window
 * @param windowMs Durasi window (ms)
 * @returns { allowed, remaining, resetAt }
 */
```

## 9. Anti-Pattern
- Komentar yang hanya mengulang kode: `// increment i`.
- Menyimpan TODO besar berbulan-bulan (pindahkan ke issue tracker).
- Menaruh contoh output panjang > 30 baris → simpan di docs/.

## 10. Review Checklist (Pull Request)
- [ ] Modul baru punya header blok.
- [ ] Fungsi publik kritikal punya TSDoc.
- [ ] Tidak ada komentar usang.
- [ ] Prompt AI punya catatan struktur output.
- [ ] Error throw diberi konteks jelas.

---
Dokumen ini dapat diperluas sesuai kebutuhan tim.
