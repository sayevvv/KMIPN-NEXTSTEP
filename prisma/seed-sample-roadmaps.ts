import { PrismaClient, Role } from '@prisma/client';
import argon2 from 'argon2';

/*
  This seed creates multiple demo users, each with one or more example roadmaps
  representing different learning paths. It is idempotent (safe to re-run).

  Run (PowerShell):
    npm run db:seed && npx tsx prisma/seed-sample-roadmaps.ts

  Environment overrides (optional):
    SEED_PASSWORD   -> shared password for all demo users (default: demo12345)
*/

const prisma = new PrismaClient();

interface MilestoneSpec {
  timeframe: string;
  topic: string;
  subbab: string[];
}

interface RoadmapSpec {
  slug: string;
  title: string;
  description: string;
  topics: { slug: string; primary?: boolean; confidence?: number }[];
  milestones: MilestoneSpec[];
  published?: boolean;
}

interface UserSpec {
  email: string;
  name: string;
  role?: Role;
  roadmaps: RoadmapSpec[];
}

const SHARED_PASSWORD = process.env.SEED_PASSWORD || 'demo12345';

// ---------------------------------------------------------------------------
// Master data definitions
// ---------------------------------------------------------------------------
const USERS: UserSpec[] = [
  {
    email: 'frontend.demo@example.com',
    name: 'Frida Frontend',
    roadmaps: [
      {
        slug: 'frontend-beginner-path',
        title: 'Frontend Beginner Path',
        description: 'Dasar menjadi Frontend Developer modern dengan HTML, CSS, dan JavaScript.',
        topics: [
          { slug: 'frontend', primary: true, confidence: 0.9 },
          { slug: 'programming', confidence: 0.6 }
        ],
        milestones: [
          { timeframe: 'Minggu 1', topic: 'HTML Dasar', subbab: ['Struktur dokumen', 'Teks & Link', 'List & Table', 'Media (img, video)', 'Semantic tags'] },
          { timeframe: 'Minggu 2', topic: 'CSS Fundamental', subbab: ['Selector & Spesifisitas', 'Box Model', 'Flexbox', 'Typography', 'Color & Units'] },
          { timeframe: 'Minggu 3', topic: 'Responsive Layout', subbab: ['Media Query', 'Grid dasar', 'Mobile first', 'Responsive images', 'Tailwind pengenalan'] },
          { timeframe: 'Minggu 4', topic: 'JavaScript Dasar', subbab: ['Variabel & Tipe', 'Operator & Kondisi', 'Loop', 'Fungsi', 'DOM & Events'] },
        ],
        published: true,
      }
    ]
  },
  {
    email: 'fullstack.demo@example.com',
    name: 'Budi Fullstack',
    roadmaps: [
      {
        slug: 'fullstack-foundations',
        title: 'Fullstack Foundations',
        description: 'Fondasi membangun aplikasi end-to-end dengan frontend, backend, dan database.',
        topics: [
          { slug: 'frontend', primary: true, confidence: 0.7 },
          { slug: 'backend', confidence: 0.8 },
          { slug: 'programming', confidence: 0.6 }
        ],
        milestones: [
          { timeframe: 'Minggu 1', topic: 'Frontend Basic', subbab: ['HTML Semantic', 'CSS Layout', 'JS DOM', 'Fetch API', 'Responsiveness'] },
          { timeframe: 'Minggu 2', topic: 'Backend Intro', subbab: ['HTTP & REST', 'Node.js dasar', 'Express / Next API Route', 'Middleware', 'Error handling'] },
          { timeframe: 'Minggu 3', topic: 'Database & ORM', subbab: ['Relational vs Non-Relational', 'PostgreSQL dasar', 'Schema design', 'Prisma dasar', 'CRUD operations'] },
          { timeframe: 'Minggu 4', topic: 'Integrasi & Auth', subbab: ['Auth konsep', 'Session vs Token', 'NextAuth dasar', 'Protected API', 'Deployment konsep'] },
        ],
        published: true,
      }
    ]
  },
  {
    email: 'data.demo@example.com',
    name: 'Dara Data',
    roadmaps: [
      {
        slug: 'data-analytics-starter',
        title: 'Data Analytics Starter',
        description: 'Jalur awal untuk memahami analisis data praktis.',
        topics: [
          { slug: 'data', primary: true, confidence: 0.85 },
          { slug: 'programming', confidence: 0.5 }
        ],
        milestones: [
          { timeframe: 'Minggu 1', topic: 'Dasar Data & Spreadsheet', subbab: ['Tipe data', 'Spreadsheet formula', 'Cleaning sederhana', 'Pivot Table', 'Chart dasar'] },
          { timeframe: 'Minggu 2', topic: 'SQL Fundamental', subbab: ['SELECT & WHERE', 'JOIN dasar', 'Aggregasi', 'Filter & Sort', 'Subquery konsep'] },
          { timeframe: 'Minggu 3', topic: 'Python untuk Data', subbab: ['Setup lingkungan', 'Pandas dasar', 'DataFrame transform', 'Visualisasi (Matplotlib)', 'Export & Report'] },
          { timeframe: 'Minggu 4', topic: 'Analisis Praktis', subbab: ['Exploratory analysis', 'Metric bisnis dasar', 'Cohort sederhana', 'Dashboard konsep', 'Storytelling data'] },
        ],
        published: true,
      }
    ]
  },
  {
    email: 'devops.demo@example.com',
    name: 'Omar Ops',
    roadmaps: [
      {
        slug: 'devops-foundation',
        title: 'DevOps Foundation',
        description: 'Memahami pipeline pengiriman software modern dan automation.',
        topics: [
          { slug: 'devops', primary: true, confidence: 0.9 },
          { slug: 'backend', confidence: 0.5 }
        ],
        milestones: [
          { timeframe: 'Minggu 1', topic: 'Konsep Dasar', subbab: ['CI vs CD', 'Version control workflow', 'Artifact & Build', 'Infrastructure dasar', 'Observability konsep'] },
          { timeframe: 'Minggu 2', topic: 'Containerization', subbab: ['Docker image', 'Dockerfile best practice', 'Volume & Network', 'Compose dasar', 'Registry penggunaan'] },
          { timeframe: 'Minggu 3', topic: 'Pipeline Automation', subbab: ['YAML pipeline', 'GitHub Actions dasar', 'Build & Test automation', 'Cache build', 'Artifact publishing'] },
          { timeframe: 'Minggu 4', topic: 'Deploy & Monitoring', subbab: ['Preview environment', 'Basic monitoring', 'Log aggregation', 'Alert dasar', 'Post-mortem konsep'] },
        ],
        published: true,
      }
    ]
  },
  {
    email: 'mobile.demo@example.com',
    name: 'Mila Mobile',
    roadmaps: [
      {
        slug: 'mobile-react-native-start',
        title: 'Mobile React Native Start',
        description: 'Membangun aplikasi mobile cross-platform dengan React Native.',
        topics: [
          { slug: 'mobile', primary: true, confidence: 0.85 },
          { slug: 'frontend', confidence: 0.5 }
        ],
        milestones: [
          { timeframe: 'Minggu 1', topic: 'Fundamental React', subbab: ['Komponen & Props', 'State & Event', 'Hooks dasar', 'Style & Layout', 'Navigation konsep'] },
          { timeframe: 'Minggu 2', topic: 'React Native Dasar', subbab: ['Core components', 'Flexbox layout', 'Platform difference', 'Image & Asset', 'Basic Forms'] },
          { timeframe: 'Minggu 3', topic: 'Data & API', subbab: ['Fetch & Async', 'State management ringan', 'Caching konsep', 'Error & Loading UI', 'Optimasi list'] },
          { timeframe: 'Minggu 4', topic: 'Build & Release', subbab: ['Debugging', 'Performance dasar', 'Build Android', 'Build iOS konsep', 'Store readiness'] },
        ],
        published: true,
      }
    ]
  }
];

async function ensureTopics(slugs: string[]) {
  const existing = await prisma.topic.findMany({ where: { slug: { in: slugs } } });
  const existingSet = new Set(existing.map(t => t.slug));
  const missing = slugs.filter(s => !existingSet.has(s));
  if (missing.length) {
    for (const slug of missing) {
      await prisma.topic.create({ data: { slug, name: slug.replace(/[-_]/g, ' '), aliases: [] } });
    }
    console.log('Created missing topics:', missing);
  }
}

async function upsertUser(spec: UserSpec, passwordHash: string) {
  let user = await prisma.user.findUnique({ where: { email: spec.email } });
  if (!user) {
    user = await prisma.user.create({ data: { email: spec.email, name: spec.name, role: spec.role || 'USER', passwordHash } });
    console.log(`User created: ${spec.email}`);
  } else {
    // Light update of name only (avoid overriding password)
    if (user.name !== spec.name) {
      await prisma.user.update({ where: { id: user.id }, data: { name: spec.name } });
    }
    console.log(`User exists: ${spec.email}`);
  }
  return user;
}

async function upsertRoadmap(userId: string, spec: RoadmapSpec) {
  const existing = await prisma.roadmap.findUnique({ where: { slug: spec.slug } });
  if (existing) {
    console.log(`  Roadmap exists: ${spec.slug}`);
    return existing;
  }
  const content = {
    version: 1,
    title: spec.title,
    description: spec.description,
    milestones: spec.milestones.map(m => ({ timeframe: m.timeframe, topic: m.topic, subbab: m.subbab }))
  };
  const created = await prisma.roadmap.create({
    data: {
      title: spec.title,
      slug: spec.slug,
      userId,
      content,
      published: spec.published ?? true,
      publishedAt: new Date(),
    }
  });
  console.log(`  Roadmap created: ${spec.slug}`);

  // Link topics
  for (const t of spec.topics) {
    const topic = await prisma.topic.findUnique({ where: { slug: t.slug } });
    if (!topic) continue;
    await prisma.roadmapTopic.create({
      data: {
        roadmapId: created.id,
        topicId: topic.id,
        isPrimary: !!t.primary,
        confidence: t.confidence ?? 0.5,
        source: 'seed'
      }
    });
  }
  return created;
}

async function main() {
  const pwHash = await argon2.hash(SHARED_PASSWORD);

  // Collect all referenced topic slugs
  const allTopicSlugs = Array.from(new Set(USERS.flatMap(u => u.roadmaps.flatMap(r => r.topics.map(t => t.slug)))));
  await ensureTopics(allTopicSlugs);

  for (const userSpec of USERS) {
    const user = await upsertUser(userSpec, pwHash);
    for (const roadmap of userSpec.roadmaps) {
      await upsertRoadmap(user.id, roadmap);
    }
  }

  console.log('\nMulti-user roadmap seed complete.');
  console.log('All demo users share password:', SHARED_PASSWORD);
}

main().catch(e => {
  console.error(e);
  process.exit(1);
}).finally(async () => prisma.$disconnect());
