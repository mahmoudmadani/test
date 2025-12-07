

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cities } from '@/lib/data';
import PropertySearch from '@/components/property/PropertySearch';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { getFirestore, collection, query, where, limit, getDocs, orderBy, Timestamp, QueryConstraint, collectionGroup } from 'firebase/firestore';
import { initializeServerApp } from '@/lib/firebase-admin';
import type { Property } from '@/types';
import Link from 'next/link';
import PropertyCard from '@/components/property/PropertyCard';
import FeaturedPropertiesSection from '@/components/property/FeaturedPropertiesSection';
import { getTranslations } from 'next-intl/server';

export const revalidate = 60; // Revalidate at most once every 60 seconds

// Initialize Firebase for server-side usage
const { firestore } = initializeServerApp();

// Helper function to safely stringify Timestamps
function serializeFirestoreTimestamps(obj: any): any {
  if (!obj) return obj;
  if (obj instanceof Timestamp) {
    return obj.toDate().toISOString();
  }
  if (Array.isArray(obj)) {
    return obj.map(serializeFirestoreTimestamps);
  }
  if (typeof obj === 'object') {
    const newObj: { [key: string]: any } = {};
    for (const key in obj) {
      newObj[key] = serializeFirestoreTimestamps(obj[key]);
    }
    return newObj;
  }
  return obj;
}

async function getProperties(constraints: QueryConstraint[], propertyLimit: number): Promise<Property[]> {
  try {
    // Use a Collection Group query to fetch from all 'listings' subcollections at once.
    const listingsGroupRef = collectionGroup(firestore, 'listings');

    // Apply the constraints (like 'where' and 'orderBy') to the collection group query.
    const q = query(listingsGroupRef, ...constraints, limit(propertyLimit));

    const querySnapshot = await getDocs(q);

    const allProperties = querySnapshot.docs.map(doc => {
      // The governorate is the ID of the parent document of the 'listings' subcollection.
      const governorate = doc.ref.parent.parent!.id;
      return {
        id: doc.id,
        governorate,
        ...doc.data()
      } as Property;
    });

    // Note: With Collection Group queries, complex sorting is best handled client-side if needed,
    // but for 'createdAt', Firestore's ordering is usually sufficient.
    // The 'limit' is now applied at the query level, making it more efficient.

    return allProperties.map(serializeFirestoreTimestamps);

  } catch (error) {
    console.error("Error fetching properties on server:", error);
    // In case of error, return an empty array to prevent the page from crashing.
    return [];
  }
}


function PropertiesSection({
  title,
  properties,
  viewAllLink,
  exploreMoreText,
  noPropertiesText,
  checkBackText
}: {
  title: string;
  properties: Property[];
  viewAllLink?: string;
  exploreMoreText: string;
  noPropertiesText: string;
  checkBackText: string;
}) {
  if (!properties || properties.length === 0) {
    return (
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold font-headline">{title}</h2>
          {viewAllLink && (
            <Button size="lg" variant="outline" asChild>
              <Link href={viewAllLink}>{exploreMoreText}</Link>
            </Button>
          )}
        </div>
        <div className="text-center py-12 border-2 border-dashed rounded-lg">
          <h3 className="text-xl font-semibold text-muted-foreground">{noPropertiesText}</h3>
          <p className="text-muted-foreground mt-2">{checkBackText}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-bold font-headline">{title}</h2>
        {viewAllLink && (
          <Button size="lg" variant="outline" asChild>
            <Link href={viewAllLink}>{exploreMoreText}</Link>
          </Button>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {properties.map(property => (
          <PropertyCard key={`${property.governorate}_${property.id}`} property={property} />
        ))}
      </div>
    </section>
  );
}

export default async function Home() {
  const t = await getTranslations('Home');
  const tCommon = await getTranslations('Common');
  const heroImage = placeholderImages.find(img => img.id === 'hero-palestine');

  const now = new Date();

  // Fetch all listings marked as featured
  const allFeaturedProperties = await getProperties(
    [where('isFeatured', '==', true)],
    50 // Fetch a larger batch to filter in-memory
  );

  // Filter for active and sort in code
  const featuredProperties = allFeaturedProperties
    .filter(p => {
      if (!p.featuredUntil) return false;
      // Handle both Timestamp and ISO string dates
      const featuredUntilDate = p.featuredUntil instanceof Timestamp
        ? p.featuredUntil.toDate()
        : new Date(p.featuredUntil as any);
      return featuredUntilDate > now;
    })
    .sort((a, b) => {
      const aTime = a.featuredUntil instanceof Timestamp ? a.featuredUntil.toMillis() : new Date(a.featuredUntil as any).getTime();
      const bTime = b.featuredUntil instanceof Timestamp ? b.featuredUntil.toMillis() : new Date(b.featuredUntil as any).getTime();
      return bTime - aTime;
    })
    .slice(0, 8); // Take the final number to display


  const recentProperties = await getProperties(
    [where('status', '==', 'approved'), orderBy('createdAt', 'desc')],
    8
  );


  return (
    <div className="flex flex-col items-center">
      <section className="relative w-full h-[50vh] md:h-[60vh] flex items-center justify-center text-center text-white overflow-hidden">
        <Image
          src={heroImage?.imageUrl || "https://picsum.photos/seed/hero/1600/900"}
          alt={heroImage?.description || t('heroTitle')}
          fill
          className="object-cover"
          priority
          quality={100}
          data-ai-hint={heroImage?.imageHint}
        />
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative z-10 flex flex-col items-center gap-6 px-4">
          <h1 className="text-4xl md:text-6xl font-headline font-bold drop-shadow-lg">
            {t('heroTitle')}
          </h1>
          <p className="max-w-2xl text-lg md:text-xl text-neutral-200 drop-shadow">
            {t('heroSubtitle')}
          </p>
        </div>
      </section>

      <div className="w-full max-w-4xl -mt-12 px-4 sticky top-20 z-30">
        <Card className="bg-background/80 backdrop-blur-sm border-border shadow-lg">
          <CardContent className="p-2 md:p-4">
            <PropertySearch cities={cities} />
          </CardContent>
        </Card>
      </div>


      <FeaturedPropertiesSection properties={featuredProperties} />

      <PropertiesSection
        title={t('recentlyAdded')}
        properties={recentProperties}
        viewAllLink="/properties"
        exploreMoreText={tCommon('exploreMore')}
        noPropertiesText={tCommon('noProperties')}
        checkBackText={tCommon('checkBack')}
      />
    </div>
  );
}
