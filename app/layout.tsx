// app/layout.tsx
import type { Metadata } from "next";
// Impor font baru dari Google Fonts
import { Space_Grotesk, Crimson_Pro } from "next/font/google";
import "./globals.css";
import React from 'react';
import { Providers } from "./providers";

// Konfigurasi font Space Grotesk untuk teks utama (sans-serif)
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
});

// Konfigurasi font Crimson Pro untuk judul (serif)
const crimsonPro = Crimson_Pro({
  subsets: ["latin"],
  weight: ['400', '700'], // Impor ketebalan yang dibutuhkan
  variable: "--font-crimson-pro",
});

export const metadata: Metadata = {
  title: "Next Step - Rencana Belajar Personal",
  description: "Buat jalur belajar terstruktur dengan AI",
  icons: {
  // Favicon / app icons - prefer PNG for broad support, keep webp as secondary (version bump)
  icon: [
    { url: "/logo/logolearnup.png?v=3", type: "image/png" },
    { url: "/logo/logolearnup.webp?v=3", type: "image/webp" },
  ],
  shortcut: [
    { url: "/logo/logolearnup.png?v=3", type: "image/png" },
    { url: "/logo/logolearnup.webp?v=3", type: "image/webp" },
  ],
  apple: { url: "/logo/logolearnup.png?v=3", type: "image/png" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
  <link rel="preload" as="image" href="/assets/login.jpg" />
  <link rel="preload" as="image" href="/assets/login.webp" type="image/webp" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => { try { const saved = localStorage.getItem('theme'); const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches; const enableDark = saved ? saved === 'dark' : prefersDark; const el = document.documentElement; if (enableDark) el.classList.add('dark'); else el.classList.remove('dark'); } catch {} })();`,
          }}
        />
  {/* Cache-bust the favicon links as well */}
  <link rel="icon" href="/logo/logolearnup.png?v=3" type="image/png" sizes="32x32" />
  <link rel="icon" href="/logo/logolearnup.png?v=3" type="image/png" sizes="16x16" />
  <link rel="icon" href="/logo/logolearnup.webp?v=3" type="image/webp" />
  <link rel="apple-touch-icon" href="/logo/logolearnup.png?v=3" />
  <link rel="preconnect" href="https://picsum.photos" crossOrigin="" />
  <link rel="dns-prefetch" href="https://picsum.photos" />
  <link rel="preconnect" href="https://images.unsplash.com" crossOrigin="" />
  <link rel="dns-prefetch" href="https://images.unsplash.com" />
  {/* Preload critical Google Fonts (Space Grotesk & Crimson Pro) */}
  <link
    rel="preload"
    as="font"
    type="font/woff2"
    href="https://fonts.gstatic.com/s/spacegrotesk/v15/V8mQoQDjQSkFtoMM3T6r8B0NnA.woff2"
    crossOrigin="anonymous"
  />
  <link
    rel="preload"
    as="font"
    type="font/woff2"
    href="https://fonts.gstatic.com/s/crimsonpro/v22/q5uHsoqtKftx74K9Q0t2.woff2"
    crossOrigin="anonymous"
  />
      </head>
      {/* Terapkan variabel font ke tag body */}
  <body className={`${spaceGrotesk.variable} ${crimsonPro.variable} font-sans antialiased bg-white text-slate-900 dark:bg-black dark:text-neutral-200`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
