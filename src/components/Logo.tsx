'use client';

import Link from 'next/link';
import { Home } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function Logo({ className }: { className?: string }) {
  const t = useTranslations('Common');

  // Fallback in case translation doesn't load
  const siteName = t('siteName') === 'Common.siteName' ? 'Aqarat Baladi' : t('siteName');

  return (
    <Link href="/" className={`flex items-center gap-2 text-xl font-bold font-headline ${className}`}>
      <div className="p-2 bg-primary text-primary-foreground rounded-lg">
        <Home className="h-5 w-5" />
      </div>
      <span>{siteName}</span>
    </Link>
  );
}
