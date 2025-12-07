

'use client';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cities } from '@/lib/data';
import PropertySearch from '@/components/property/PropertySearch';
import PropertiesClientPage from './PropertiesClientPage';

export default function PropertiesPage() {
    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex-grow flex flex-col">
            <div className="bg-background z-30 w-full py-4 sticky top-16">
                <PropertySearch cities={cities} />
            </div>
            <div className="flex-grow py-4">
                 <Suspense fallback={<Skeleton className="h-[60vh] w-full" />}>
                    <PropertiesClientPage />
                </Suspense>
            </div>
        </div>
    );
}
