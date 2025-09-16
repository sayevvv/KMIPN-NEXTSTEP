import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
const prisma = new PrismaClient();

const TOPICS = [
  { slug: 'programming', name: 'Programming', aliases: ['coding','pemrograman','software development'] },
  { slug: 'frontend', name: 'Frontend', aliases: ['ui','ux','react','next.js','html','css','tailwind'] },
  { slug: 'backend', name: 'Backend', aliases: ['api','node.js','server','database','sql','authentication'] },
  { slug: 'data', name: 'Data', aliases: ['data science','analysis','analytics','etl','bi'] },
  { slug: 'devops', name: 'DevOps', aliases: ['ci/cd','docker','kubernetes','infra','observability'] },
  { slug: 'ai-ml', name: 'AI/ML', aliases: ['machine learning','deep learning','nlp','computer vision','llm','genai'] },
  { slug: 'mobile', name: 'Mobile', aliases: ['android','ios','react native','flutter','kotlin','swift'] },
  { slug: 'design', name: 'Design', aliases: ['ui design','ux design','figma','typography'] },
  { slug: 'business', name: 'Business', aliases: ['startup','strategy','marketing','sales'] },
  { slug: 'finance', name: 'Finance', aliases: ['investment','trading','akuntansi','financial'] },
  { slug: 'agriculture', name: 'Agriculture', aliases: ['pertanian','agri','hortikultura','agro'] },
  { slug: 'health', name: 'Health', aliases: ['kesehatan','medis','nutrition','fitness'] },
  { slug: 'education', name: 'Education', aliases: ['pengajaran','pedagogi','kurikulum'] },
  { slug: 'soft-skills', name: 'Soft Skills', aliases: ['komunikasi','leadership','manajemen waktu'] },
  { slug: 'other', name: 'Other', aliases: [] },
];

async function main() {
  // Ensure admin
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const password = process.env.SEED_ADMIN_PASSWORD || 'admin123';
  const name = process.env.SEED_ADMIN_NAME || 'Admin';
  const hash = await argon2.hash(password);
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if ((existing as any).role !== 'ADMIN') {
      await (prisma as any).user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
    }
    if (!existing.passwordHash) {
      await prisma.user.update({ where: { id: existing.id }, data: { passwordHash: hash } });
    }
    console.log(`Admin ensured: ${email}`);
  } else {
  await (prisma as any).user.create({ data: { email, name, passwordHash: hash, role: 'ADMIN' } });
    console.log(`Admin created: ${email} / ${password}`);
  }

  // Seed topics
  for (const t of TOPICS) {
  await (prisma as any).topic.upsert({
      where: { slug: t.slug },
      update: { name: t.name, aliases: t.aliases },
      create: { slug: t.slug, name: t.name, aliases: t.aliases },
    });
  }
  console.log('Seeded topics:', TOPICS.length);

  // ------------------------------------------------------------------
  // Demo learner user + Frontend Developer Roadmap (idempotent)
  // ------------------------------------------------------------------
  const learnerEmail = process.env.SEED_LEARNER_EMAIL || 'learner@example.com';
  const learnerPassword = process.env.SEED_LEARNER_PASSWORD || 'password123';
  const learnerHash = await argon2.hash(learnerPassword);
  let learner = await prisma.user.findUnique({ where: { email: learnerEmail } });
  if (!learner) {
    learner = await prisma.user.create({ data: { email: learnerEmail, name: 'Sample Learner', passwordHash: learnerHash, role: 'USER' } });
    console.log(`Learner created: ${learnerEmail} / ${learnerPassword}`);
  } else {
    console.log(`Learner exists: ${learnerEmail}`);
  }

  const roadmapSlug = 'frontend-developer-roadmap';
  const existingRoadmap = await prisma.roadmap.findUnique({ where: { slug: roadmapSlug } });
  if (!existingRoadmap) {
    // Fetch topic ids for associations
    const frontendTopic = await prisma.topic.findUnique({ where: { slug: 'frontend' } });
    const programmingTopic = await prisma.topic.findUnique({ where: { slug: 'programming' } });

    const roadmapContent = {
      version: 1,
      title: 'Frontend Developer Path',
      description: 'Langkah terstruktur menjadi Frontend Developer modern mulai dari dasar web hingga deployment production.',
      milestones: [
        {
          timeframe: 'Minggu 1',
          topic: 'Dasar Web & HTML',
          subbab: [
            'Cara kerja Web (Client/Server, HTTP)',
            'Struktur HTML dasar & semantic tags',
            'Teks, link, image, list, table',
            'Form & input validation dasar',
            'Best practice aksesibilitas dasar'
          ]
        },
        {
          timeframe: 'Minggu 2',
          topic: 'CSS Fundamental',
          subbab: [
            'Cascade & Spesifisitas',
            'Box Model & Display',
            'Positioning & Z-index',
            'Color, Typography, Units',
            'Flexbox dasar'
          ]
        },
        {
          timeframe: 'Minggu 3',
          topic: 'Layout Modern & Responsive',
          subbab: [
            'Media Query & Breakpoints',
            'Grid Layout dasar',
            'Responsive images',
            'Mobile-first mindset',
            'Utility-first (Tailwind CSS) pengenalan'
          ]
        },
        {
          timeframe: 'Minggu 4',
          topic: 'JavaScript Fundamental',
          subbab: [
            'Variabel (let/const) & Scope',
            'Tipe data & Operator',
            'Control Flow & Loop',
            'Function & Parameter',
            'DOM Selection & Events'
          ]
        },
        {
          timeframe: 'Minggu 5',
          topic: 'JavaScript Lanjutan',
          subbab: [
            'Array & Object Deep Dive',
            'Asynchronous (Callback, Promise, Async/Await)',
            'Fetch API & JSON',
            'Error Handling',
            'Modular JS (ES Modules)'
          ]
        },
        {
          timeframe: 'Minggu 6',
          topic: 'Version Control & Kolaborasi',
          subbab: [
            'Konsep Git (repo, commit, branch)',
            'GitHub Workflow (PR, Issues)',
            'Branching Strategy sederhana',
            'Resolving Merge Conflicts',
            'Commit message yang baik'
          ]
        },
        {
          timeframe: 'Minggu 7',
          topic: 'Tooling & Build System',
          subbab: [
            'NPM & Package.json',
            'Bundler & Transpiler konsep',
            'Module Resolution',
            'Environment Variables',
            'Linting & Formatting (ESLint, Prettier)'
          ]
        },
        {
          timeframe: 'Minggu 8',
          topic: 'Framework Modern (React Dasar)',
          subbab: [
            'Komponen & JSX',
            'Props & State',
            'Event Handling',
            'Conditional Rendering',
            'List & Keys'
          ]
        },
        {
          timeframe: 'Minggu 9',
          topic: 'React Lanjutan & Next.js',
          subbab: [
            'Hooks utama (useState, useEffect)',
            'Routing & Layout (Next.js App Router)',
            'Data Fetching (SSR, SSG, ISR)',
            'Optimasi Image & Font',
            'Env & Deployment Preview'
          ]
        },
        {
          timeframe: 'Minggu 10',
          topic: 'State Management & Data Layer',
          subbab: [
            'Context API',
            'Server Action konsep',
            'SWR / React Query pengenalan',
            'Optimistic Update dasar',
            'Error & Loading State UX'
          ]
        },
        {
          timeframe: 'Minggu 11',
          topic: 'TypeScript Dasar',
          subbab: [
            'Tipe Primitif & Interface',
            'Fungsi & Generic dasar',
            'Union / Intersection',
            'Narrowing & Assertion',
            'Integrasi React + TS'
          ]
        },
        {
          timeframe: 'Minggu 12',
          topic: 'Testing & Kualitas',
          subbab: [
            'Unit vs Integration',
            'Testing React dasar (RTL)',
            'Snapshot Test',
            'Mocking konsep',
            'CI sederhana untuk test'
          ]
        },
        {
          timeframe: 'Minggu 13',
          topic: 'Performance & Optimasi',
          subbab: [
            'Lighthouse metric dasar',
            'Code Splitting & Lazy Loading',
            'Memoization (useMemo/useCallback)',
            'Network & Bundle analysis',
            'Caching strategi simple'
          ]
        },
        {
          timeframe: 'Minggu 14',
          topic: 'Aksesibilitas & SEO',
          subbab: [
            'Aria & Semantik lanjutan',
            'Keyboard & Focus management',
            'Meta Tags & Open Graph',
            'Structured Data overview',
            'Core Web Vitals awareness'
          ]
        },
        {
          timeframe: 'Minggu 15',
          topic: 'Deployment & CI/CD',
          subbab: [
            'Build & Output Next.js',
            'Vercel Deployment dasar',
            'Env Production & Secret',
            'Monitoring sederhana',
            'Iterasi & Improvement'
          ]
        }
      ]
    };

    const createdRoadmap = await prisma.roadmap.create({
      data: {
        title: 'Frontend Developer Path',
        userId: learner.id,
        content: roadmapContent,
        slug: roadmapSlug,
        published: true,
        publishedAt: new Date(),
        verified: false
      }
    });
    console.log(`Roadmap created: ${createdRoadmap.slug}`);

    // Link topics if available
    if (frontendTopic) {
      await prisma.roadmapTopic.create({ data: { roadmapId: createdRoadmap.id, topicId: frontendTopic.id, isPrimary: true, confidence: 0.9, source: 'seed' } });
    }
    if (programmingTopic) {
      await prisma.roadmapTopic.create({ data: { roadmapId: createdRoadmap.id, topicId: programmingTopic.id, isPrimary: false, confidence: 0.7, source: 'seed' } });
    }
  } else {
    console.log(`Roadmap already exists: ${roadmapSlug}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => prisma.$disconnect());
