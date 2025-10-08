// Public Landing Page – consistent with app theme and features
// Uses existing UI components to match styling and behavior across the app.
'use client';

import LandingHeader from '@/components/LandingHeader';
import { StartLearningCTA } from '@/components/StartLearningCTA';
import CardSwap, { Card as SwapCard } from '@/components/ui/CardSwap';
import Link from 'next/link';
import Image from 'next/image';
import { Map, Layers, Brain, BookOpen, Sparkles, Target, ShieldCheck, MessageSquare, ArrowRight, Zap, TrendingUp, ChevronDown, Phone, Mail, MapPin, Linkedin, Twitter, Youtube, Github } from 'lucide-react';
import { useState } from 'react';

export default function Page() {
  const currentYear = new Date().getFullYear();
  const footerColumns = [
    {
      title: 'Produk',
      items: ['Roadmap Adaptif', 'Materi Incremental', 'Owi Assistant', 'Kuis & Flashcards'],
    },
    {
      title: 'Solusi',
      items: ['Tim Pembelajaran', 'Bootcamp & Komunitas', 'Perguruan Tinggi', 'Corporate Upskilling'],
    },
    {
      title: 'Sumber Daya',
      items: ['Dokumentasi', 'Status Layanan', 'Panduan Pricing', 'Changelog'],
    },
    {
      title: 'Perusahaan',
      items: ['Tentang Next Step', 'Karier', 'Kemitraan', 'Hubungi Kami'],
    },
  ];
  const socialProfiles = [
    { name: 'LinkedIn', Icon: Linkedin },
    { name: 'Twitter', Icon: Twitter },
    { name: 'YouTube', Icon: Youtube },
    { name: 'GitHub', Icon: Github },
  ];
  const complianceLinks = ['Kebijakan Privasi', 'Syarat & Ketentuan', 'Pusat Bantuan'];

  return (
    <>
      <LandingHeader />
      <main className="pt-28 overflow-x-hidden">{/* offset for fixed header */}
        {/* Hero */}
  <section className="relative min-h-[85vh] flex items-center overflow-hidden bg-white dark:bg-black">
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

              {/* Right: Card Swap Showcase */}
              <div className="relative flex min-h-[60vh] items-end justify-center py-12 animate-fade-in-delay">
                <div className="relative mx-auto h-[70vh] min-h-[520px] w-full max-w-[780px]">
                  <CardSwap
                    width="60vh"
                    height="70vh"
                    cardDistance={96}
                    verticalDistance={86}
                    delay={5200}
                    pauseOnHover
                    className="bottom-[-24%] right-[-18%] translate-x-0 translate-y-[32%] lg:scale-[1.22] xl:scale-[1.28] max-lg:right-auto max-lg:left-1/2 max-lg:translate-x-[-50%] max-lg:translate-y-[40%] max-lg:bottom-[-18%] max-lg:scale-[1] max-md:scale-[0.9] max-sm:scale-[0.8]"
                  >
                    <SwapCard className="bg-gradient-to-br from-slate-900 via-slate-950 to-black text-slate-100 border-white/20 shadow-2xl">
                      <div className="flex h-full w-full flex-col justify-start gap-6 p-8">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-200">
                          <Sparkles className="h-3.5 w-3.5" />
                          Personal Plan
                        </div>
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <h3 className="text-2xl font-semibold leading-snug">Roadmap Belajar Adaptif</h3>
                            <p className="text-sm text-slate-300 leading-relaxed">
                              Susun jalur belajar yang dipersonalisasi: milestone, subbab, dan estimasi waktu dikurasi otomatis sesuai tujuanmu.
                            </p>
                          </div>
                          <div className="grid grid-cols-3 gap-3 text-xs text-slate-200/85">
                            <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                              <p className="text-[11px] uppercase tracking-wider text-slate-200/70">Milestone</p>
                              <p className="mt-2 text-lg font-semibold text-sky-300">12 tahap</p>
                            </div>
                            <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                              <p className="text-[11px] uppercase tracking-wider text-slate-200/70">Subbab</p>
                              <p className="mt-2 text-lg font-semibold text-sky-300">48 materi</p>
                            </div>
                            <div className="rounded-xl border border-white/15 bg-white/5 p-3">
                              <p className="text-[11px] uppercase tracking-wider text-slate-200/70">Estimasi</p>
                              <p className="mt-2 text-lg font-semibold text-sky-300">6 minggu</p>
                            </div>
                          </div>
                        </div>
                        <div className="mt-auto flex items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-slate-200/85">
                          <div>
                            <p className="text-[11px] uppercase tracking-widest text-slate-200/70">Langkah berikutnya</p>
                            <p className="mt-1 font-semibold">Mulai dengan overview kurikulum</p>
                          </div>
                          <div className="inline-flex items-center gap-2 text-sky-300">
                            Lihat detail
                            <ArrowRight className="h-4 w-4" />
                          </div>
                        </div>
                      </div>
                    </SwapCard>

                    <SwapCard className="bg-gradient-to-br from-sky-700 via-sky-800 to-slate-900 text-slate-100 border-white/10 shadow-2xl">
                      <div className="flex h-full w-full flex-col gap-6 p-8">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-100/90">
                          <MessageSquare className="h-3.5 w-3.5" />
                          Owi Assistant
                        </div>
                        <div className="space-y-3">
                          <h3 className="text-2xl font-semibold leading-snug">Jawaban Kontekstual Instan</h3>
                          <p className="text-sm text-slate-100/85 leading-relaxed">
                            Owi terhubung langsung dengan materi aktif—cukup tanya, dapatkan penjelasan dan referensi tanpa copy paste ulang.
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-xs font-medium text-slate-100/75">
                          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                            <p className="text-[11px] uppercase tracking-wider text-white/70">Waktu respons</p>
                            <p className="mt-1 text-lg font-semibold text-white">{'< 5 detik'}</p>
                          </div>
                          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                            <p className="text-[11px] uppercase tracking-wider text-white/70">Sumber</p>
                            <p className="mt-1 text-lg font-semibold text-white">Terverifikasi</p>
                          </div>
                        </div>
                      </div>
                    </SwapCard>

                    <SwapCard className="bg-gradient-to-br from-sky-900 via-indigo-900 to-purple-900 text-slate-100 border-white/15 shadow-2xl">
                      <div className="flex h-full w-full flex-col gap-6 p-8">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-slate-100/90">
                          <Target className="h-3.5 w-3.5" />
                          Fokus Progress
                        </div>
                        <div className="space-y-3">
                          <h3 className="text-2xl font-semibold leading-snug">Materi, Kuis, dan Insight</h3>
                          <p className="text-sm text-slate-100/85 leading-relaxed">
                            Pantau milestone yang sudah dicapai, lanjutkan materi berikutnya, dan perkuat pemahaman dengan kuis & flashcards.
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-100/75">
                          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                            <p className="text-[11px] uppercase tracking-wider text-white/70">Milestone</p>
                            <p className="mt-1 text-lg font-semibold text-white">12 tahap</p>
                          </div>
                          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                            <p className="text-[11px] uppercase tracking-wider text-white/70">Quiz</p>
                            <p className="mt-1 text-lg font-semibold text-white">40 soal</p>
                          </div>
                          <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                            <p className="text-[11px] uppercase tracking-wider text-white/70">Insight</p>
                            <p className="mt-1 text-lg font-semibold text-white">Realtime</p>
                          </div>
                        </div>
                      </div>
                    </SwapCard>
                  </CardSwap>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Trusted By - Marquee */}
        <section className="py-16 bg-slate-50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <p className="text-center text-sm font-medium text-slate-500 dark:text-slate-400 mb-8 uppercase tracking-wider">
              Powered by
            </p>
            <div className="relative overflow-hidden">
              {/* Gradient overlays for fade effect */}
              <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-slate-50 to-transparent dark:from-black dark:via-black/70 dark:to-transparent z-10"></div>
              <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-slate-50 to-transparent dark:from-black dark:via-black/70 dark:to-transparent z-10"></div>
              
              {/* Marquee container */}
              <div className="flex animate-marquee">
                {/* First set of logos */}
                <div className="flex items-center gap-12 min-w-max px-4 sm:px-6">
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <Brain className="h-8 w-8" />
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">Google Gemini</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <svg className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                    </svg>
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">GitHub Models</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <Target className="h-8 w-8" />
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">Azure AI</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <Layers className="h-8 w-8" />
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">LangChain</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <svg className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M11.572 0c-.176 0-.31.001-.358.007a19.76 19.76 0 0 1-.364.033C7.443.346 4.25 2.185 2.228 5.012a11.875 11.875 0 0 0-2.119 5.243c-.096.659-.108.854-.108 1.747s.012 1.089.108 1.748c.652 4.506 3.86 8.292 8.209 9.695.779.25 1.6.422 2.534.525.363.04 1.935.04 2.299 0 1.611-.178 2.977-.577 4.323-1.264.207-.106.247-.134.219-.158-.02-.013-.9-1.193-1.955-2.62l-1.919-2.592-2.404-3.558a338.739 338.739 0 0 0-2.422-3.556c-.009-.002-.018 1.579-.023 3.51-.007 3.38-.01 3.515-.052 3.595a.426.426 0 0 1-.206.214c-.075.037-.14.044-.495.044H7.81l-.108-.068a.438.438 0 0 1-.157-.171l-.05-.106.006-4.703.007-4.705.072-.092a.645.645 0 0 1 .174-.143c.096-.047.134-.051.54-.051.478 0 .558.018.682.154.035.038 1.337 1.999 2.895 4.361a10760.433 10760.433 0 0 0 4.735 7.17l1.9 2.879.096-.063a12.317 12.317 0 0 0 2.466-2.163 11.944 11.944 0 0 0 2.824-6.134c.096-.66.108-.854.108-1.748 0-.893-.012-1.088-.108-1.747-.652-4.506-3.859-8.292-8.208-9.695a12.597 12.597 0 0 0-2.499-.523A33.119 33.119 0 0 0 11.573 0zm4.069 7.217c.347 0 .408.005.486.047a.473.473 0 0 1 .237.277c.018.06.023 1.365.018 4.304l-.006 4.218-.744-1.14-.746-1.14v-3.066c0-1.982.01-3.097.023-3.15a.478.478 0 0 1 .233-.296c.096-.05.13-.054.5-.054z"/>
                    </svg>
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">Next.js</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <ShieldCheck className="h-8 w-8" />
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">PostgreSQL</span>
                  </div>
                </div>
                
                {/* Duplicate set for seamless loop */}
                <div className="flex items-center gap-12 min-w-max px-4 sm:px-6">
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <Brain className="h-8 w-8" />
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">Google Gemini</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <svg className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                    </svg>
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">GitHub Models</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <Target className="h-8 w-8" />
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">Azure AI</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <Layers className="h-8 w-8" />
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">LangChain</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <svg className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M11.572 0c-.176 0-.31.001-.358.007a19.76 19.76 0 0 1-.364.033C7.443.346 4.25 2.185 2.228 5.012a11.875 11.875 0 0 0-2.119 5.243c-.096.659-.108.854-.108 1.747s.012 1.089.108 1.748c.652 4.506 3.86 8.292 8.209 9.695.779.25 1.6.422 2.534.525.363.04 1.935.04 2.299 0 1.611-.178 2.977-.577 4.323-1.264.207-.106.247-.134.219-.158-.02-.013-.9-1.193-1.955-2.62l-1.919-2.592-2.404-3.558a338.739 338.739 0 0 0-2.422-3.556c-.009-.002-.018 1.579-.023 3.51-.007 3.38-.01 3.515-.052 3.595a.426.426 0 0 1-.206.214c-.075.037-.14.044-.495.044H7.81l-.108-.068a.438.438 0 0 1-.157-.171l-.05-.106.006-4.703.007-4.705.072-.092a.645.645 0 0 1 .174-.143c.096-.047.134-.051.54-.051.478 0 .558.018.682.154.035.038 1.337 1.999 2.895 4.361a10760.433 10760.433 0 0 0 4.735 7.17l1.9 2.879.096-.063a12.317 12.317 0 0 0 2.466-2.163 11.944 11.944 0 0 0 2.824-6.134c.096-.66.108-.854.108-1.748 0-.893-.012-1.088-.108-1.747-.652-4.506-3.859-8.292-8.208-9.695a12.597 12.597 0 0 0-2.499-.523A33.119 33.119 0 0 0 11.573 0zm4.069 7.217c.347 0 .408.005.486.047a.473.473 0 0 1 .237.277c.018.06.023 1.365.018 4.304l-.006 4.218-.744-1.14-.746-1.14v-3.066c0-1.982.01-3.097.023-3.15a.478.478 0 0 1 .233-.296c.096-.05.13-.054.5-.054z"/>
                    </svg>
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">Next.js</span>
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                    <ShieldCheck className="h-8 w-8" />
                    <span className="text-lg font-normal tracking-tight [font-family:var(--font-space-grotesk)]">PostgreSQL</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-24 md:py-32 bg-white dark:bg-black">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
                Fitur Utama
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                Platform pembelajaran AI dengan pendekatan terstruktur dan terukur
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <FeatureCard 
                Icon={Map} 
                title="Roadmap Adaptif" 
                desc="Buat roadmap multi-milestone yang disesuaikan dengan level dan tujuan belajarmu secara otomatis." 
              />
              <FeatureCard 
                Icon={Layers} 
                title="Materi Incremental" 
                desc="Materi ringkas per subbab yang dihasilkan on-demand untuk akses cepat dan efisien." 
              />
              <FeatureCard 
                Icon={Brain} 
                title="Asisten Kontekstual" 
                desc="Tanya Owi, asisten AI yang memahami materi aktifmu tanpa perlu mengirim ulang konteks." 
              />
              <FeatureCard 
                Icon={BookOpen} 
                title="Quiz & Flashcards" 
                desc="Uji pemahaman per milestone dengan multiple choice dan flashcards interaktif." 
              />
              <FeatureCard 
                Icon={Target} 
                title="Progress Tracking" 
                desc="Lanjut ke tahap berikutnya setelah menyelesaikan materi dan kuis sebelumnya." 
              />
              <FeatureCard 
                Icon={ShieldCheck} 
                title="Referensi Terbuka" 
                desc="Sumber eksternal ditampilkan transparan agar kamu bisa mengecek dan memperdalam." 
              />
            </div>
          </div>
        </section>

        {/* How it Works */}
        <section id="how-it-works" className="py-24 md:py-32 bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/20 dark:to-black">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
                Cara Kerja
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                Empat langkah sederhana untuk mencapai target belajar dengan efektif
              </p>
            </div>
            
            <ol className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
              <StepCard 
                no={1} 
                title="Buat Roadmap" 
                body="Masukkan topik atau tujuan belajar. Sistem menyusun milestone dan subbab relevan secara otomatis."
                image="/assets/landingpage/BuatRoadmap.webp"
              />
              <StepCard 
                no={2} 
                title="Baca Materi" 
                body="Konsumsi materi ringkas per subbab dengan poin-poin inti yang jelas dan terstruktur."
                image="/assets/landingpage/Materi.webp"
              />
              <StepCard 
                no={3} 
                title="Tanya Owi" 
                body="Asisten AI terhubung ke materi aktif siap menjawab pertanyaanmu dengan konteks yang tepat."
                image="/assets/landingpage/Chatbot.webp"
              />
              <StepCard 
                no={4} 
                title="Uji Pemahaman" 
                body="Kerjakan kuis tiap milestone dan lacak progress untuk memastikan belajar terarah."
                image="/assets/landingpage/Kuis.webp"
              />
            </ol>
          </div>
        </section>

        {/* Benefits */}
        <section className="py-24 md:py-32 bg-white dark:bg-black">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
                Mengapa Next Step?
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                Belajar yang lebih terstruktur dengan panduan AI yang personal
              </p>
            </div>

            <div className="space-y-24">
              {/* Benefit 1 */}
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div>
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-sm mb-6">
                    <Layers className="h-4 w-4" />
                    Pembelajaran Bertahap
                  </div>
                  <h3 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-4">
                    Materi yang mudah dicerna
                  </h3>
                  <p className="text-lg text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
                    Setiap subbab disajikan dalam bentuk ringkas dengan poin-poin inti yang jelas. Fokus pada satu konsep di satu waktu tanpa kewalahan informasi.
                  </p>
                  <ul className="space-y-4">
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Navigasi instan dengan prefetching cerdas</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Mindmap visual untuk gambaran menyeluruh</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Sumber referensi untuk eksplorasi lebih dalam</span>
                    </li>
                  </ul>
                </div>
                <div className="relative lg:order-last">
                  <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden h-full flex flex-col">
                    {/* Image Header */}
                    <div className="relative h-64 bg-gradient-to-br from-blue-500 to-blue-700 dark:from-blue-800 dark:to-blue-950">
                      <Image
                        src="/assets/landingpage/Mengapa_nextsep_1.webp"
                        alt="Materi Pembelajaran"
                        fill
                        className="object-cover"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      {/* Icon badge - bottom left */}
                      <div className="absolute bottom-0 left-0">
                        <div className="px-5 py-4 bg-white/20 dark:bg-black/30 backdrop-blur-md border-t border-r border-white/30 dark:border-white/10 shadow-2xl rounded-tr-2xl">
                          <BookOpen className="h-8 w-8 text-white drop-shadow-lg" />
                        </div>
                      </div>
                    </div>
                    {/* Content */}
                    <div className="p-8 flex-1">
                      <p className="text-lg text-slate-900 dark:text-white mb-3">
                        Dari roadmap langsung ke materi
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">
                        Setiap milestone punya materi terstruktur yang langsung bisa dipelajari tanpa mencari sendiri.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Benefit 2 */}
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div className="relative">
                  <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden h-full flex flex-col">
                    {/* Image Header */}
                    <div className="relative h-64 bg-gradient-to-br from-blue-500 to-blue-700 dark:from-blue-800 dark:to-blue-950">
                      <Image
                        src="/assets/landingpage/Mengapa_nextsep_2.webp"
                        alt="AI Assistant"
                        fill
                        className="object-cover"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      {/* Icon badge - bottom left */}
                      <div className="absolute bottom-0 left-0">
                        <div className="px-5 py-4 bg-white/20 dark:bg-black/30 backdrop-blur-md border-t border-r border-white/30 dark:border-white/10 shadow-2xl rounded-tr-2xl">
                          <MessageSquare className="h-8 w-8 text-white drop-shadow-lg" />
                        </div>
                      </div>
                    </div>
                    {/* Content */}
                    <div className="p-8 flex-1">
                      <p className="text-lg text-slate-900 dark:text-white mb-3">
                        Tanya tanpa kirim konteks berulang
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">
                        Asisten AI yang sudah tahu materi yang sedang kamu pelajari—langsung tanya, langsung dijawab.
                      </p>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-sm mb-6">
                    <Brain className="h-4 w-4" />
                    Asisten Kontekstual
                  </div>
                  <h3 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-4">
                    AI yang paham konteksmu
                  </h3>
                  <p className="text-lg text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
                    Owi terhubung langsung ke materi yang sedang kamu baca. Tidak perlu copy-paste atau kirim konteks berulang kali—cukup tanya saja.
                  </p>
                  <ul className="space-y-4">
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Jawaban ringkas sesuai materi aktif</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Bubble assistant selalu siap di samping konten</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Powered by GitHub Models untuk akurasi</span>
                    </li>
                  </ul>
                </div>
              </div>

              {/* Benefit 3 */}
              <div className="grid lg:grid-cols-2 gap-12 items-center">
                <div>
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-sm mb-6">
                    <Target className="h-4 w-4" />
                    Sistem Gating
                  </div>
                  <h3 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-4">
                    Progress yang terukur
                  </h3>
                  <p className="text-lg text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
                    Sistem gating memastikan pemahaman sebelum lanjut ke tahap berikutnya. Selesaikan materi dan kuis untuk unlock konten selanjutnya.
                  </p>
                  <ul className="space-y-4">
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Quiz dan matching game untuk tiap milestone</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Flashcards untuk refresh materi dengan cepat</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-600 dark:bg-blue-500 flex items-center justify-center mt-1">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span className="text-slate-700 dark:text-slate-300">Dashboard pelacakan progress keseluruhan</span>
                    </li>
                  </ul>
                </div>
                <div className="relative lg:order-last">
                  <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden h-full flex flex-col">
                    {/* Image Header */}
                    <div className="relative h-64 bg-gradient-to-br from-blue-500 to-blue-700 dark:from-blue-800 dark:to-blue-950">
                      <Image
                        src="/assets/landingpage/Mengapa_nextstep_3.webp"
                        alt="Progress Tracking"
                        fill
                        className="object-cover"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                      {/* Icon badge - bottom left */}
                      <div className="absolute bottom-0 left-0">
                        <div className="px-5 py-4 bg-white/20 dark:bg-black/30 backdrop-blur-md border-t border-r border-white/30 dark:border-white/10 shadow-2xl rounded-tr-2xl">
                          <Target className="h-8 w-8 text-white drop-shadow-lg" />
                        </div>
                      </div>
                    </div>
                    {/* Content */}
                    <div className="p-8 flex-1">
                      <p className="text-lg text-slate-900 dark:text-white mb-3">
                        Belajar secara progresif
                      </p>
                      <p className="text-slate-600 dark:text-slate-400">
                        Tidak bisa loncat materi sebelum menguasai dasar-dasarnya terlebih dahulu dengan sistem unlock otomatis.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-24 md:py-32 bg-gradient-to-b from-white to-slate-50 dark:from-black dark:to-slate-900/50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
                Pertanyaan Umum
              </h2>
              <p className="text-lg text-slate-600 dark:text-slate-400">
                Temukan jawaban untuk pertanyaan yang sering diajukan
              </p>
            </div>

            <div className="space-y-4">
              <FAQItem 
                question="Apa itu Next Step?"
                answer="Next Step adalah platform pembelajaran berbasis AI yang membantu kamu membuat rencana belajar personal. Dengan roadmap terstruktur, materi bertahap, asisten AI kontekstual, dan sistem tracking progress, kamu bisa belajar lebih terarah dan efektif."
              />
              <FAQItem 
                question="Bagaimana cara kerja roadmap adaptif?"
                answer="Kamu cukup masukkan topik atau tujuan belajar, kemudian sistem AI kami (powered by Google Gemini) akan menyusun roadmap multi-milestone yang disesuaikan dengan kebutuhanmu. Setiap milestone dipecah menjadi subbab-subbab yang terstruktur dan mudah dipelajari."
              />
              <FAQItem 
                question="Apakah saya bisa loncat ke materi selanjutnya?"
                answer="Tidak. Next Step menggunakan sistem gating untuk memastikan pemahaman yang solid. Kamu harus menyelesaikan materi dan kuis di milestone sebelumnya untuk unlock konten selanjutnya. Ini memastikan belajar yang progresif dan terukur."
              />
              <FAQItem 
                question="Apa itu Owi dan bagaimana cara kerjanya?"
                answer="Owi adalah asisten AI kontekstual yang terhubung langsung ke materi yang sedang kamu pelajari. Kamu tidak perlu copy-paste atau kirim konteks berulang kali—cukup tanya, dan Owi siap memberikan jawaban ringkas yang sesuai dengan materi aktifmu. Powered by GitHub Models untuk response yang akurat."
              />
              <FAQItem 
                question="Apakah Next Step gratis?"
                answer="Ya, Next Step dapat digunakan secara gratis dengan fitur-fitur utama seperti pembuatan roadmap, akses materi, asisten Owi, kuis, dan flashcards. Kamu bisa langsung mulai belajar tanpa biaya."
              />
              <FAQItem 
                question="Dari mana sumber materi pembelajaran?"
                answer="Materi dihasilkan oleh AI (Google Gemini & LangChain) dengan referensi ke sumber-sumber eksternal yang kredibel. Kami menampilkan sumber referensi secara transparan agar kamu bisa mengecek dan memperdalam materi dari sumber aslinya."
              />
              <FAQItem 
                question="Apakah saya bisa membuat roadmap untuk topik apa saja?"
                answer="Ya! Next Step fleksibel dan dapat membuat roadmap untuk berbagai topik pembelajaran—mulai dari programming, design, marketing, hingga skill personal development. Sistem AI kami akan menyesuaikan struktur roadmap dengan topik yang kamu pilih."
              />
              <FAQItem 
                question="Bagaimana cara melacak progress belajar saya?"
                answer="Setiap roadmap memiliki dashboard progress tracking yang menampilkan milestone mana yang sudah selesai, sedang dikerjakan, atau masih terkunci. Kamu juga bisa melihat hasil kuis dan statistik pembelajaran untuk mengukur perkembanganmu."
              />
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 md:py-32 bg-gradient-to-b from-blue-600 to-blue-700 dark:from-blue-900 dark:to-blue-950">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Siap mulai langkah pertama?
            </h2>
            <p className="text-lg text-blue-100 mb-10 max-w-2xl mx-auto">
              Bangun rencana belajar personalmu sekarang dan capai target dengan panduan AI yang terarah
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <StartLearningCTA className="px-8 py-4 bg-white text-blue-700 rounded-xl font-medium hover:bg-blue-50 transition-colors shadow-lg" />
              <Link 
                href="/dashboard/browse" 
                className="px-8 py-4 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-400 transition-colors border-2 border-blue-400"
              >
                Jelajahi Roadmap Publik
              </Link>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-white/10 bg-slate-950 text-slate-100 dark:bg-black dark:text-neutral-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 space-y-16">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/80 via-slate-950/60 to-black/60 px-8 py-10 sm:px-10 lg:px-14 lg:py-12 shadow-[0_40px_80px_-60px_rgba(15,23,42,0.9)]">
              <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-white/80">
                    <Sparkles className="h-3.5 w-3.5" />
                    Enterprise Ready
                  </div>
                  <h3 className="text-3xl font-semibold leading-tight text-white md:text-4xl">
                    Skala Next Step untuk transformasi pembelajaran tim Anda
                  </h3>
                  <p className="text-sm text-slate-300 md:text-base">
                    Wujudkan onboarding, pembelajaran berkelanjutan, dan peningkatan skill dengan pengalaman belajar adaptif yang konsisten.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                  <button
                    type="button"
                    className="h-11 rounded-xl bg-white px-6 text-sm font-semibold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-200 hover:shadow-xl"
                  >
                    Request Demo
                  </button>
                  <button
                    type="button"
                    className="h-11 rounded-xl border border-white/40 px-6 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:border-white/70 hover:bg-white/10"
                  >
                    Hubungi Sales
                  </button>
                </div>
              </div>
            </div>

            <div className="grid gap-12 lg:grid-cols-[1.6fr_repeat(4,1fr)]">
              <div className="space-y-8">
                <div>
                  <div className="text-2xl font-semibold tracking-tight text-white">
                    Next Step
                  </div>
                  <p className="mt-3 text-sm text-slate-300">
                    Platform pembelajaran adaptif berbasis AI yang membantu tim merancang roadmap, mengelola materi, dan mengukur progres secara end-to-end.
                  </p>
                </div>
                <div className="space-y-3 text-sm text-slate-300">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 text-slate-500" />
                    <span>
                      Jl. Senopati Raya No. 12<br />
                      Jakarta Selatan, 12190
                    </span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-5 w-5 text-slate-500" />
                    <span>+62 21 5555 1234</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-5 w-5 text-slate-500" />
                    <span>enterprise@nextstep.id</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {socialProfiles.map(({ name, Icon }) => (
                    <button
                      key={name}
                      type="button"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/70 transition hover:-translate-y-0.5 hover:border-white/40 hover:text-white"
                    >
                      <Icon className="h-5 w-5" />
                      <span className="sr-only">{name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {footerColumns.map((column) => (
                <div key={column.title} className="space-y-4">
                  <h4 className="text-sm font-semibold uppercase tracking-[0.28em] text-white/70">
                    {column.title}
                  </h4>
                  <div className="space-y-2.5">
                    {column.items.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className="group flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2 text-left text-sm font-medium text-slate-300 transition-all duration-200 hover:-translate-y-[2px] hover:border-white/10 hover:bg-white/5 hover:text-white"
                      >
                        <span>{item}</span>
                        <ArrowRight className="h-4 w-4 text-slate-500 opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100 group-hover:text-white" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 pt-8">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <p className="text-xs text-slate-400">
                  © {currentYear} Next Step. Seluruh hak cipta dilindungi.
                </p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-slate-400">
                  {complianceLinks.map((label) => (
                    <button
                      key={label}
                      type="button"
                      className="transition hover:text-white"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}

function FeatureCard({ Icon, title, desc }: { Icon: React.ElementType; title: string; desc: string }) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-8 transition-all duration-300 hover:border-blue-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-blue-700">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 dark:bg-blue-500 mb-6">
        <Icon className="h-6 w-6 text-white" />
      </div>
      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">{title}</h3>
      <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}

function StepCard({ no, title, body, image }: { no: number; title: string; body: string; image?: string }) {
  return (
    <li className="group relative rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:border-blue-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-blue-700 overflow-hidden">
      {/* Image Header with Overlay */}
      <div className="relative h-48 overflow-hidden bg-gradient-to-br from-blue-500 to-blue-700 dark:from-blue-800 dark:to-blue-950">
        {image && (
          <Image
            src={image}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        )}
        
        {/* Abstract pattern overlay */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-300 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2"></div>
        </div>
        
        {/* Glass blur badge for number - bottom left corner */}
        <div className="absolute bottom-0 left-0">
          <div className="px-6 py-4 bg-white/20 dark:bg-black/30 backdrop-blur-md border-t border-r border-white/30 dark:border-white/10 shadow-2xl rounded-tr-2xl">
            <span className="text-3xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
              {no}
            </span>
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="p-8">
        <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-3">{title}</h4>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{body}</p>
      </div>
      
      {/* Arrow connector */}
      {no < 4 && (
        <div className="hidden lg:block absolute top-1/2 -translate-y-1/2 -right-6 z-20">
          <div className="bg-white dark:bg-black p-1.5 rounded-full shadow-md">
            <ArrowRight className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
      )}
    </li>
  );
}

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <span className="text-lg font-medium text-slate-900 dark:text-white pr-4">
          {question}
        </span>
        <ChevronDown 
          className={`h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0 transition-transform duration-300 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div 
        className={`overflow-hidden transition-all duration-300 ${
          isOpen ? 'max-h-96' : 'max-h-0'
        }`}
      >
        <div className="px-6 pb-5 pt-2">
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
}
