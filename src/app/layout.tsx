import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import '@/styles/index.css';

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://dev-vault-solve-x7.vercel.app').replace(/\/$/, '');
const title = 'DEVVAULT – Everything Developers Need. One Vault.';
const description =
  'DEVVAULT is your developer resource hub. Discover programming tools, GitHub repositories, courses, books, PDFs, tutorials, and essential resources to accelerate your development journey.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  applicationName: 'DEVVAULT',
  robots: { index: true, follow: true, 'max-image-preview': 'large' },
  alternates: { canonical: siteUrl },
  openGraph: {
    type: 'website',
    siteName: 'DEVVAULT',
    title,
    description,
    url: siteUrl,
    images: [
      {
        url: '/og-preview.png',
        width: 1200,
        height: 630,
        alt: title,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description:
      'Your developer resource hub for tools, repositories, courses, books, PDFs, tutorials, and essential learning resources.',
    images: [{ url: '/og-preview.png', alt: title }],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'DEVVAULT',
  url: siteUrl,
  description,
  inLanguage: 'en',
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=localStorage.getItem('devvault_theme_v1');m=m?JSON.parse(m):'system';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.dataset.theme=d?'dark':'light';r.style.colorScheme=d?'dark':'light';r.style.backgroundColor=d?'#000000':'#FFFFFF';}catch(e){}})();`,
          }}
        />
        <link rel="alternate icon" href="/favicon.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" />
        <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" media="print" />
        <noscript><link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" /></noscript>
        <script
          nonce={nonce}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-[#FFFFFF] text-[#000000] antialiased selection:bg-black/10 selection:text-[#000000] dark:bg-[#000000] dark:text-[#FFFFFF] dark:selection:bg-white/20 dark:selection:text-[#FFFFFF]">
        {children}
      </body>
    </html>
  );
}


