
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Phone, Building2 } from "lucide-react";
import Image from 'next/image';
import { placeholderImages } from '@/lib/placeholder-images.json';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export const metadata: Metadata = {
  title: 'Contact Us | Aqarat Baladi',
  description: 'Get in touch with the Aqarat Baladi team. We are here to help with any questions about buying, selling, or renting properties in Palestine.',
};


export default async function ContactPage() {
    const t = await getTranslations('Contact');
    const contactImage = placeholderImages.find(img => img.id === 'hero-palestine');

  return (
    <div>
        <section className="relative w-full h-64 bg-secondary flex items-center justify-center text-center">
            <Image
                src={contactImage?.imageUrl || "https://picsum.photos/seed/contact/1600/400"}
                alt={contactImage?.description || "Palestinian cityscape"}
                fill
                className="object-cover"
                data-ai-hint={contactImage?.imageHint}
            />
            <div className="absolute inset-0 bg-black/50" />
            <div className="relative z-10">
                <h1 className="text-5xl font-bold font-headline text-white">{t('title')}</h1>
                <p className="text-xl text-neutral-200 mt-2">{t('subtitle')}</p>
            </div>
      </section>

      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-12">
            <div>
                <h2 className="text-3xl font-bold font-headline mb-4">{t('getInTouch')}</h2>
                <p className="text-muted-foreground leading-relaxed mb-8">
                    {t('helpText')}
                </p>
                <div className="space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="bg-primary/10 text-primary p-3 rounded-full">
                            <Mail className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-lg">{t('emailUs')}</h3>
                            <a href="mailto:support@aqaratbaladi.com" className="text-muted-foreground hover:text-primary transition-colors">{t('email')}</a>
                        </div>
                    </div>
                     <div className="flex items-center gap-4">
                        <div className="bg-primary/10 text-primary p-3 rounded-full">
                            <Phone className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-lg">{t('callUs')}</h3>
                            <p className="text-muted-foreground">{t('phone')}</p>
                        </div>
                    </div>
                     <div className="flex items-center gap-4">
                        <div className="bg-primary/10 text-primary p-3 rounded-full">
                           <Building2 className="h-6 w-6" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-lg">{t('visitUs')}</h3>
                            {/* <p className="text-muted-foreground">{t('address')}</p> */}
                             <p className="text-muted-foreground">No physical location at the moment.</p>
                        </div>
                    </div>
                </div>
            </div>
            <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline">Business Hours</CardTitle>
                    <CardDescription>Our team is available during these hours to support you.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-muted-foreground">
                    <div className="flex justify-between"><span>Sunday - Thursday</span> <span className="font-semibold">9:00 AM - 5:00 PM</span></div>
                    <div className="flex justify-between"><span>Friday</span> <span className="font-semibold text-destructive">Closed</span></div>
                    <div className="flex justify-between"><span>Saturday</span> <span className="font-semibold">10:00 AM - 2:00 PM</span></div>
                </CardContent>
            </Card>
        </div>
      </section>
    </div>
  );
}

    
