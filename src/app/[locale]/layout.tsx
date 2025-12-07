import type { Metadata } from 'next';
import '../globals.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Toaster } from '@/components/ui/toaster';
import { Providers } from '@/components/Providers';
import { ChatProvider } from '@/context/ChatContext';
import ChatWidget from '@/components/chat/ChatWidget';
import { Suspense } from 'react';
import Loading from './loading';
import { PresenceManager } from '@/components/auth/PresenceManager';
import { NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';


export const metadata: Metadata = {
  title: 'Aqarat Baladi - Find, Buy, or Rent Properties in Palestine',
  description: 'The leading real estate platform in Palestine. Search for apartments, houses, land, and commercial properties for sale and rent across all governorates.',
  keywords: ['Palestine Real Estate', 'Ramallah Apartments', 'Gaza Homes', 'West Bank Property', 'Buy House Palestine', 'Rent Apartment Ramallah', 'Aqarat Baladi', 'عقارات فلسطين', 'شقق رام الله', 'اراضي للبيع'],
  openGraph: {
    title: 'Aqarat Baladi - Find Your Home in Palestine',
    description: 'Discover the best properties for sale and rent in Palestine. From Ramallah to Nablus, find your perfect home with Aqarat Baladi.',
    url: 'https://aqaratbaladi.com',
    siteName: 'Aqarat Baladi',
    images: [
      {
        url: '/og-image.jpg', // Ensure this image exists or use a placeholder
        width: 1200,
        height: 630,
        alt: 'Aqarat Baladi - Palestinian Real Estate',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aqarat Baladi - Real Estate in Palestine',
    description: 'Find your dream home in Palestine. Browse thousands of listings for sale and rent.',
    images: ['/og-image.jpg'],
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-icon.png',
  },
  alternates: {
    canonical: 'https://aqaratbaladi.com',
  },
};

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Validate that the incoming `locale` parameter is valid
  if (!['ar', 'en'].includes(locale as any)) notFound();

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  // Load messages for the detected locale from /messages/<locale>.json
  let messages;
  try {
    // Importing messages for the locale
    messages = (await import(`../../../messages/${locale}.json`)).default;
  } catch (err) {
    notFound();
  }

  return (
    <html lang={locale} dir={dir}>
      <head>
        {locale === 'ar' && (
          <link rel="stylesheet" href="/styles/globals.rtl.css" />
        )}
        {/* JSON‑LD Structured Data */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "url": "https://aqaratbaladi.com",
            "name": "Aqarat Baladi",
            "potentialAction": {
              "@type": "SearchAction",
              "target": "https://aqaratbaladi.com/search?q={search_term_string}",
              "query-input": "required name=search_term_string"
            }
          })
        }} />
      </head>
      <body className="font-body antialiased bg-background text-foreground">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>
            <PresenceManager />
            <ChatProvider>
              <div className="flex flex-col min-h-screen">
                <Header />
                <main className="flex-grow">
                  <Suspense fallback={<Loading />}>
                    {children}
                  </Suspense>
                </main>
                <Footer />
              </div>
              <ChatWidget />
              <Toaster />
            </ChatProvider>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
