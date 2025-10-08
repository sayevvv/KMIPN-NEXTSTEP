# Migration Instructions for Material Sources Feature

## Overview
Menambahkan sistem caching sumber referensi materi roadmap ke database untuk menghindari regenerate yang sama berulang kali.

## Schema Changes
- **New Table**: `RoadmapMaterialSource`
  - Menyimpan sources untuk setiap materi (roadmapId, milestoneIdx, subbabIdx)
  - Unique constraint pada kombinasi (roadmapId, milestoneIdx, subbabIdx)
  - Cascade delete saat roadmap dihapus
  - JSON field untuk array sources {title, url}[]

## Steps to Apply

### 1. Generate and Apply Migration
```bash
npx prisma migrate dev --name add_material_sources
```

### 2. Generate Prisma Client
```bash
npx prisma generate
```

### 3. Restart Dev Server
```bash
npm run dev
```

## What Changed

### Database (prisma/schema.prisma)
- Added `RoadmapMaterialSource` model
- Added relation `materialSources` to `Roadmap` model

### API (app/api/generate-explanation/route.ts)
- Added cache check: Cek database sebelum generate sources baru
- Added save logic: Simpan sources ke database setelah di-generate
- Added request parameters: `roadmapId`, `milestoneIdx`, `subbabIdx`
- Uses `upsert` for create/update logic

### Frontend (components/IncrementalMaterial.tsx)
- Updated fetch request to include roadmap context
- Dependencies updated: `[material, roadmapId, m, s]`

## Benefits
✅ **Performance**: Sources hanya di-generate sekali per materi
✅ **Cost Saving**: Mengurangi API calls ke search endpoint
✅ **Consistency**: Semua user melihat sources yang sama untuk materi yang sama
✅ **Caching**: Instant load untuk sources yang sudah pernah di-generate

## Testing

### 1. Test Cache Miss (First Time)
1. Buka materi roadmap yang belum pernah dibuka
2. Lihat console log: "Saved sources for roadmap..."
3. Sources akan muncul setelah loading

### 2. Test Cache Hit (Second Time)
1. Buka materi yang sama lagi (refresh atau navigate away and back)
2. Lihat console log: "Cache hit: sources for roadmap..."
3. Sources akan muncul instant tanpa loading

### 3. Verify Database
```sql
SELECT * FROM roadmap_material_sources;
```

## Rollback (if needed)
```bash
npx prisma migrate dev --name rollback_material_sources
```

Then manually remove the model from schema.prisma and run:
```bash
npx prisma generate
```
