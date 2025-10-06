// Public Landing Page – consistent with app theme and features
// Uses existing UI components to match styling and behavior across the app.
import LandingHeader from '@/components/LandingHeader';
import { StartLearningCTA } from '@/components/StartLearningCTA';
import Link from 'next/link';
import Image from 'next/image';
import { Map, Layers, Brain, BookOpen, Sparkles, Target, ShieldCheck, MessageSquare, ArrowRight, Zap, TrendingUp } from 'lucide-react';

export default function Page() {
  return (
    <>
      <LandingHeader />
      <main className="pt-28 overflow-x-hidden">{/* offset for fixed header */}
        {/* Hero */}
        <section className="relative min-h-[85vh] flex items-center bg-white dark:bg-black">
          {/* Blue mesh gradient from right - partial coverage */}
          <div className="absolute right-0 top-0 bottom-0 w-[60%] -z-10">
            <div className="absolute inset-0 bg-gradient-to-l from-blue-50 via-blue-50/40 to-transparent dark:from-blue-950/30 dark:via-blue-950/10 dark:to-transparent" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_40%,rgba(59,130,246,0.12),transparent_60%)] dark:bg-[radial-gradient(circle_at_80%_40%,rgba(59,130,246,0.2),transparent_60%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_70%,rgba(147,51,234,0.08),transparent_50%)] dark:bg-[radial-gradient(circle_at_70%_70%,rgba(147,51,234,0.15),transparent_50%)]" />
          </div>
          
          <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full">
            <div className="grid lg:grid-cols-[45fr_55fr] gap-12 items-center">
              {/* Left: Typography */}
              <div className="py-8 animate-fade-in">
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/60 px-4 py-1.5 text-xs font-semibold text-blue-700 bg-gradient-to-r from-blue-50 to-sky-50/80 shadow-sm dark:border-sky-500/40 dark:text-sky-300 dark:from-sky-500/10 dark:to-blue-500/10 backdrop-blur-sm">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                  Next Step – Belajar lebih terarah
                </div>
                <h1 className="mt-5 text-4xl md:text-6xl font-extrabold tracking-tight leading-tight">
                  <span className="bg-gradient-to-r from-slate-900 via-blue-800 to-slate-900 bg-clip-text text-transparent dark:from-white dark:via-sky-200 dark:to-white">
                    Rencana belajar personal
                  </span>
                  <br />
                  <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent dark:from-sky-400 dark:to-purple-400">
                    berbasis AI
                  </span>
                </h1>
                <p className="mt-5 text-base md:text-xl text-slate-600 dark:text-neutral-300 max-w-2xl leading-relaxed">
                  Susun roadmap, konsumsi materi per subbab, tanya asisten kontekstual, dan uji pemahaman dengan kuis & flashcards.
                  <span className="block mt-2 font-medium text-slate-700 dark:text-neutral-200">Semua disusun bertahap agar progres belajar lebih fokus dan terukur.</span>
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <StartLearningCTA className="group rounded-xl bg-gradient-to-r from-slate-900 to-slate-700 px-6 py-3 text-base font-semibold text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 dark:from-blue-600 dark:to-blue-500 flex items-center gap-2" />
                  <Link href="#features" className="group rounded-xl border-2 border-slate-300 px-6 py-3 text-base font-semibold text-slate-700 hover:bg-white hover:border-slate-400 transition-all dark:border-white/20 dark:text-neutral-200 dark:hover:bg-white/10 dark:hover:border-white/30 flex items-center gap-2">
                    Lihat Fitur
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
                {/* Social proof badges */}
                <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-neutral-400">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-yellow-500" />
                    <span className="font-medium">AI-Powered</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    <span className="font-medium">Progress Tracking</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-blue-500" />
                    <span className="font-medium">Verified Sources</span>
                  </div>
                </div>
              </div>

              {/* Right: Hero Image */}
              <div className="py-8 relative animate-fade-in-delay">
                <div className="relative w-full h-[500px] lg:h-[650px]">
                  <Image
                    src="/assets/hero.webp"
                    alt="Next Step - Platform pembelajaran berbasis AI"
                    fill
                    className="object-contain"
                    priority
                    sizes="(max-width: 1024px) 100vw, 55vw"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-16 md:py-24 relative">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-50/50 to-transparent dark:via-slate-900/30" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/60 px-4 py-1.5 text-xs font-semibold text-purple-700 bg-gradient-to-r from-purple-50 to-pink-50/80 shadow-sm dark:border-purple-500/40 dark:text-purple-300 dark:from-purple-500/10 dark:to-pink-500/10 backdrop-blur-sm mb-4">
                <Target className="h-4 w-4" />
                Fitur Lengkap
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent dark:from-white dark:to-neutral-300">
                Fitur Utama
              </h2>
              <p className="mt-3 text-base md:text-lg text-slate-600 dark:text-neutral-300 max-w-2xl mx-auto">
                Fokus pada alur belajar yang jelas: dari perencanaan hingga evaluasi, dengan sumber referensi yang transparan.
              </p>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <FeatureCard Icon={Map} title="Roadmap Adaptif" desc="Buat roadmap multi-milestone yang disesuaikan dengan level dan tujuanmu." gradient="from-blue-500 to-cyan-500" />
              <FeatureCard Icon={Layers} title="Materi Incremental" desc="Materi ringkas per subbab, dihasilkan on-demand agar cepat diakses." gradient="from-purple-500 to-pink-500" />
              <FeatureCard Icon={Brain} title="Asisten Kontekstual" desc="Tanya Owi, asisten yang memahami materi aktif tanpa perlu kirim ulang semua konteks." gradient="from-orange-500 to-red-500" />
              <FeatureCard Icon={BookOpen} title="Quiz & Flashcards" desc="Uji pemahaman per milestone dengan MCQ/matching dan flashcards ringkas." gradient="from-green-500 to-emerald-500" />
              <FeatureCard Icon={Target} title="Gating & Progress" desc="Lanjut ke tahap berikutnya setelah menyelesaikan materi & kuis sebelumnya." gradient="from-indigo-500 to-blue-500" />
              <FeatureCard Icon={ShieldCheck} title="Referensi Terbuka" desc="Sumber eksternal ringan ditampilkan agar kamu bisa mengecek dan memperdalam." gradient="from-teal-500 to-cyan-500" />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-16 md:py-24 relative">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50/30 dark:from-blue-950/20 dark:via-black dark:to-purple-950/20" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/60 px-4 py-1.5 text-xs font-semibold text-blue-700 bg-gradient-to-r from-blue-50 to-cyan-50/80 shadow-sm dark:border-blue-500/40 dark:text-blue-300 dark:from-blue-500/10 dark:to-cyan-500/10 backdrop-blur-sm mb-4">
                <Sparkles className="h-4 w-4" />
                Langkah Mudah
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent dark:from-white dark:to-neutral-300">
                Alur Belajar
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-neutral-300 max-w-xl mx-auto">
                Empat langkah sederhana untuk mencapai target belajarmu dengan efektif
              </p>
            </div>
            <ol className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              <StepCard no={1} title="Buat Roadmap" body="Masukkan topik/tujuan. Sistem menyusun milestone dan subbab yang relevan." color="blue" />
              <StepCard no={2} title="Baca per Subbab" body="Materi ringkas + poin inti. Prefetch membuat navigasi maju terasa instan." color="purple" />
              <StepCard no={3} title="Tanya Owi" body="Asisten terhubung ke materi aktif. Jawaban ringkas dan sesuai konteks." color="orange" />
              <StepCard no={4} title="Uji & Lacak" body="Kuis tiap milestone dan pelacakan progress memastikan belajar terarah." color="green" />
            </ol>
          </div>
        </section>

        {/* Callout */}
        <section className="py-16 md:py-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="relative rounded-3xl border border-slate-200/70 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-8 md:p-10 shadow-xl overflow-hidden dark:border-white/10 dark:from-slate-900/50 dark:via-black dark:to-blue-950/30">
              {/* Decorative blobs */}
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-gradient-to-tr from-purple-400/20 to-pink-400/20 rounded-full blur-3xl" />
              
              <div className="relative flex flex-col md:flex-row items-center gap-6">
                <div className="flex-1 text-center md:text-left">
                  <h3 className="text-2xl md:text-3xl font-extrabold bg-gradient-to-r from-slate-900 to-blue-800 bg-clip-text text-transparent dark:from-white dark:to-blue-200">
                    Siap mulai langkah pertama?
                  </h3>
                  <p className="mt-3 text-base text-slate-600 dark:text-neutral-300 max-w-lg">
                    Bangun rencana belajar personalmu sekarang dan capai target yang spesifik dengan panduan AI yang terarah.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <StartLearningCTA className="group rounded-xl bg-gradient-to-r from-slate-900 to-slate-700 px-6 py-3 text-base font-semibold text-white shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 dark:from-blue-600 dark:to-blue-500 flex items-center gap-2" />
                  <Link href="/dashboard/browse" className="group rounded-xl border-2 border-slate-300 px-6 py-3 text-base font-semibold text-slate-700 hover:bg-white hover:border-slate-400 transition-all dark:border-white/20 dark:text-neutral-200 dark:hover:bg-white/10 dark:hover:border-white/30 flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" /> 
                    Jelajahi Publik
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-12 border-t border-slate-200/70 dark:border-white/10 bg-slate-50/50 dark:bg-slate-900/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="text-center md:text-left">
                <div className="text-lg font-bold bg-gradient-to-r from-slate-900 to-blue-700 bg-clip-text text-transparent dark:from-white dark:to-blue-300">
                  Next Step
                </div>
                <div className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
                  © {new Date().getFullYear()} Dibuat untuk pembelajaran yang terarah.
                </div>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <Link href="#features" className="text-slate-600 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors">
                  Fitur
                </Link>
                <Link href="#how-it-works" className="text-slate-600 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors">
                  Alur
                </Link>
                <Link href="/login" className="text-slate-600 hover:text-slate-900 dark:text-neutral-400 dark:hover:text-neutral-200 transition-colors">
                  Masuk
                </Link>
                <Link href="/signup" className="rounded-lg bg-slate-900 px-4 py-2 text-white font-medium hover:bg-slate-800 transition-colors dark:bg-blue-600 dark:hover:bg-blue-500">
                  Daftar
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}

function FeatureCard({ Icon, title, desc, gradient }: { Icon: React.ElementType; title: string; desc: string; gradient: string }) {
  return (
    <div className="group relative rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1 dark:border-white/10 dark:bg-slate-900/50 overflow-hidden">
      {/* Gradient accent on hover */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
      
      <div className="relative">
        <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} shadow-lg`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h3>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed dark:text-neutral-400">{desc}</p>
      </div>
      
      {/* Animated border on hover */}
      <div className={`absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-gradient-to-br ${gradient} blur-xl -z-10`} />
    </div>
  );
}

const colorMap = {
  blue: 'from-blue-600 to-cyan-600',
  purple: 'from-purple-600 to-pink-600',
  orange: 'from-orange-600 to-red-600',
  green: 'from-green-600 to-emerald-600',
};

function StepCard({ no, title, body, color }: { no: number; title: string; body: string; color: keyof typeof colorMap }) {
  const gradient = colorMap[color];
  
  return (
    <li className="group relative rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1 dark:border-white/10 dark:bg-slate-900/50 overflow-hidden">
      {/* Decorative gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
      
      <div className="relative">
        <div className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-white text-xl font-extrabold shadow-lg`}>
          {no}
        </div>
        <h4 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h4>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed dark:text-neutral-300">{body}</p>
      </div>
      
      {/* Arrow connector (except last item) */}
      {no < 4 && (
        <div className="hidden lg:block absolute top-1/2 -right-3 z-10">
          <ArrowRight className="h-6 w-6 text-slate-300 dark:text-slate-700" />
        </div>
      )}
    </li>
  );
}
