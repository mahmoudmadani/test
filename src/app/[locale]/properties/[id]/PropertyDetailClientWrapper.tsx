'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';


const PropertyDetailView = dynamic(
  () => import('./PropertyDetailView'),
  { 
    ssr: false,
    loading: () => <PropertyDetailsSkeleton />
  }
);

// This is a client-side only skeleton to avoid layout shifts.
function PropertyDetailsSkeleton() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <Skeleton className="h-10 w-3/4 mb-2" />
        <Skeleton className="h-5 w-1/4" />
      </div>
      <Skeleton className="w-full h-96 mb-8 rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <Skeleton className="h-8 w-1/2" />
          <div className="flex items-center gap-8">
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-24" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-6 w-1/4 mb-4" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-3/4" />
          </div>
        </div>
        <div className="lg:col-span-1">
          <Skeleton className="h-[400px] w-full" />
        </div>
      </div>
    </div>
  );
}


export default function PropertyDetailClientWrapper({ compositeId }: { compositeId: string }) {
  return <PropertyDetailView compositeId={compositeId} />;
}
