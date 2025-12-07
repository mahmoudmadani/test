"use client";

import { Logo } from "@/components/Logo";
import { Facebook, Instagram } from "lucide-react";
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export function Footer() {
  const t = useTranslations('Footer');

  return (
    <footer className="border-t bg-secondary">
      <div className="container py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Logo />
            <p className="text-sm text-muted-foreground">
              {t ? t('tagline') : 'Your gateway to Palestinian properties.'}
            </p>
          </div>
          <div>
            <h4 className="font-semibold font-headline mb-4">{t ? t('quickLinks') : 'Quick Links'}</h4>
            <ul className="space-y-2">
              <li><Link href="/properties" className="text-sm text-muted-foreground hover:text-primary">{t ? t('propertyTypes') : 'Properties'}</Link></li>
              <li><Link href="/about" className="text-sm text-muted-foreground hover:text-primary">{t ? t('about') : 'About Us'}</Link></li>
              <li><Link href="/contact" className="text-sm text-muted-foreground hover:text-primary">{t ? t('contact') : 'Contact'}</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold font-headline mb-4">{t ? t('propertyTypes') : 'Property Types'}</h4>
            <ul className="space-y-2">
              <li><Link href="/properties?type=Apartment" className="text-sm text-muted-foreground hover:text-primary">{t ? t('apartments') : 'Apartments'}</Link></li>
              <li><Link href="/properties?type=House" className="text-sm text-muted-foreground hover:text-primary">{t ? t('houses') : 'Houses'}</Link></li>
              <li><Link href="/properties?type=Land" className="text-sm text-muted-foreground hover:text-primary">{t ? t('land') : 'Land'}</Link></li>
              <li><Link href="/properties?type=Chalet" className="text-sm text-muted-foreground hover:text-primary">{t ? t('chalets') : 'Chalets'}</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold font-headline mb-4">{t ? t('followUs') : 'Follow Us'}</h4>
            <div className="flex items-center gap-4">
              <a href="https://www.facebook.com/profile.php?id=61584768359753&mibextid=wwXIfr&rdid=qqXoWlIUNJZ8ra6c&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1GZZv7FijN%2F%3Fmibextid%3DwwXIfr#" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary" aria-label="Facebook"><Facebook /></a>
              <a href="https://www.tiktok.com/@aqarat.baladi?_r=1&_t=ZS-921CD1g1FTD" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary" aria-label="TikTok">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" /></svg>
              </a>
              <a href="https://www.instagram.com/aqaratbaladi/?igsh=MTByMzRtaXU1MXA0eQ%3D%3D&utm_source=qr#" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary" aria-label="Instagram"><Instagram /></a>
            </div>
          </div>
        </div>
        <div className="mt-8 border-t pt-6 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Aqarat Baladi. {t ? t('rights') : 'All rights reserved.'}</p>
        </div>
      </div>
    </footer>
  );
}

