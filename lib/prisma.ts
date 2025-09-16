/**
 * lib/prisma.ts
 * Inisialisasi Prisma Client tunggal (singleton) untuk mencegah multiple instance di dev hot-reload.
 * Mendukung beberapa nama env var agar fleksibel di berbagai platform hosting.
 */

import { PrismaClient } from '@prisma/client'

// Deklarasi global agar TypeScript tidak mengira variabel hilang saat hot-reload
declare global {
  var prisma: PrismaClient | undefined
}

// Bangun instance prisma; preferensi urutan env var dijelaskan di bawah.
const dbUrl =
  process.env.PRISMA_DATABASE_URL ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL

export const prisma =
  global.prisma ||
  new PrismaClient(
    dbUrl
      ? {
          datasources: {
            db: { url: dbUrl },
          },
        }
      : undefined
  )

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma
}