import Image from 'next/image';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { Building, Target, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'About Us | Aqarat Baladi',
  description: 'Learn about the mission, vision, and values of Aqarat Baladi, your gateway to real estate in Palestine.',
};


export default async function AboutPage() {
  const t = await getTranslations('About');
  const aboutImage = placeholderImages.find(img => img.id === 'hero-palestine');

  return (
    <div>
      <section className="relative w-full h-64 bg-secondary flex items-center justify-center text-center">
         <Image
          src={aboutImage?.imageUrl || "https://picsum.photos/seed/about/1600/400"}
          alt={aboutImage?.description || "Palestinian cityscape"}
          fill
          className="object-cover"
          data-ai-hint={aboutImage?.imageHint}
        />
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative z-10">
          <h1 className="text-5xl font-bold font-headline text-white">{t('title')}</h1>
          <p className="text-xl text-neutral-200 mt-2">{t('subtitle')}</p>
        </div>
      </section>

      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto text-lg text-center">
            <h2 className="text-3xl font-bold font-headline mb-4">{t('storyTitle')}</h2>
            <p className="text-muted-foreground leading-relaxed">
              {t('storyContent')}
            </p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 mt-16 text-center">
            <Card>
                <CardHeader>
                    <div className="mx-auto bg-primary text-primary-foreground rounded-full h-12 w-12 flex items-center justify-center">
                        <Target className="h-6 w-6" />
                    </div>
                    <CardTitle className="font-headline mt-4">{t('missionTitle')}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                    {t('missionContent')}
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <div className="mx-auto bg-primary text-primary-foreground rounded-full h-12 w-12 flex items-center justify-center">
                        <Eye className="h-6 w-6" />
                    </div>
                    <CardTitle className="font-headline mt-4">{t('visionTitle')}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                    {t('visionContent')}
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <div className="mx-auto bg-primary text-primary-foreground rounded-full h-12 w-12 flex items-center justify-center">
                        <Building className="h-6 w-6" />
                    </div>
                    <CardTitle className="font-headline mt-4">{t('valuesTitle')}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                    {t('valuesContent')}
                </CardContent>
            </Card>
        </div>

      </section>
    </div>
  );
}
