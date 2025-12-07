
'use client';

import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import Autoplay from "embla-carousel-autoplay"
import type { Property } from '@/types';
import PropertyCard from './PropertyCard';
import { useTranslations } from 'next-intl';

export default function FeaturedPropertiesSection({ properties }: { properties: Property[] }) {
    const t = useTranslations('Home');
    if (!properties || properties.length === 0) {
        return null;
    }

    return (
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <h2 className="text-3xl font-bold font-headline mb-8">{t('featuredProperties')}</h2>
            <Carousel
                opts={{
                    align: "start",
                    loop: true,
                }}
                 plugins={[
                    Autoplay({
                      delay: 5000,
                      stopOnInteraction: true,
                    }),
                  ]}
                className="w-full"
            >
                <CarouselContent>
                    {properties.map((property) => (
                        <CarouselItem key={`${property.governorate}_${property.id}`} className="md:basis-1/2 lg:basis-1/3">
                            <div className="p-1">
                                <PropertyCard property={property} />
                            </div>
                        </CarouselItem>
                    ))}
                </CarouselContent>
                <CarouselPrevious />
                <CarouselNext />
            </Carousel>
        </section>
    );
}
