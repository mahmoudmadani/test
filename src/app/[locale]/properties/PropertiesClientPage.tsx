
'use client';
import { useSearchParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirestore } from '@/firebase';
import { collection, query, where, type QueryConstraint, getDocs, orderBy, Timestamp } from 'firebase/firestore';
import type { Property } from '@/types';
import { useState, useEffect, Suspense } from 'react';
import PropertyCard from '@/components/property/PropertyCard';
import { SearchX, List, Map as MapIcon } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useIsMobile } from '@/hooks/use-mobile';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { propertyCategories, cities } from '@/lib/data';
import PropertySearch from '@/components/property/PropertySearch';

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


const governorates = [...new Set(cities.map(c => c.governorate))];

const PropertiesMap = dynamic(() => import('@/components/property/PropertiesMap'), {
  ssr: false,
  loading: () => <Skeleton className="w-full h-full rounded-lg" />,
});


function PropertyListContent({ properties, loading }: { properties: Property[], loading: boolean }) {
  const router = useRouter();
  const t = useTranslations('Properties');

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-80" />
        ))}
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="text-center py-16 col-span-full flex flex-col items-center">
        <SearchX className="mx-auto h-20 w-20 text-muted-foreground" />
        <h2 className="mt-6 text-2xl font-semibold">{t('noPropertiesTitle')}</h2>
        <p className="text-muted-foreground mt-2 max-w-md">
          {t('noPropertiesDescription')}
        </p>
        <Button variant="outline" className="mt-6" onClick={() => router.push('/properties')}>
          {t('clearFilters')}
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      {properties.map((property) => (
        <PropertyCard key={`${property.governorate}_${property.id}`} property={property} />
      ))}
    </div>
  );
}


export default function PropertiesClientPage() {
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const router = useRouter();
  const t = useTranslations('Properties');

  const city = searchParams.get('city') || 'all';
  const type = searchParams.get('type') || 'all';
  const q = searchParams.get('q') || '';

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firestore) return;

    const fetchProperties = async () => {
      setLoading(true);
      try {
        let constraints: QueryConstraint[] = [where('status', '==', 'approved')];

        if (type !== 'all') {
          const categoryTypes = Object.values(propertyCategories).flat();
          if (categoryTypes.includes(type as any)) {
            if (propertyCategories[type as keyof typeof propertyCategories]) {
              const subTypes = propertyCategories[type as keyof typeof propertyCategories];
              if (subTypes.length > 0) {
                constraints.push(where('type', 'in', subTypes));
              }
            } else {
              constraints.push(where('type', '==', type));
            }
          }
        }

        const targetGovernorates = city !== 'all'
          ? [cities.find(c => c.name === city)?.governorate].filter(Boolean) as string[]
          : governorates;

        if (targetGovernorates.length === 0 && city !== 'all') {
          setProperties([]);
          setLoading(false);
          return;
        }

        const allProperties: any[] = [];
        const queries = targetGovernorates.map(gov => {
          const listingsRef = collection(firestore, 'properties', gov, 'listings');
          return getDocs(query(listingsRef, ...constraints));
        });

        const querySnapshots = await Promise.all(queries);

        querySnapshots.forEach(snapshot => {
          snapshot.forEach(doc => {
            const governorate = doc.ref.parent.parent!.id;
            allProperties.push({
              id: doc.id,
              governorate,
              ...doc.data()
            });
          });
        });

        let cityFiltered = (city !== 'all' && targetGovernorates.length > 0)
          ? allProperties.filter(p => p.city === city)
          : allProperties;

        let keywordFiltered = cityFiltered;
        if (q) {
          const searchTerm = q.toLowerCase();
          keywordFiltered = cityFiltered.filter(p =>
            p.title?.toLowerCase().includes(searchTerm) ||
            p.description?.toLowerCase().includes(searchTerm)
          );
        }

        const sortedProperties = keywordFiltered.sort((a, b) => {
          if (a.createdAt && b.createdAt) {
            const aTime = a.createdAt instanceof Timestamp ? a.createdAt.toMillis() : new Date(a.createdAt).getTime();
            const bTime = b.createdAt instanceof Timestamp ? b.createdAt.toMillis() : new Date(b.createdAt).getTime();
            return bTime - aTime;
          }
          return 0;
        });

        const serializableProperties = sortedProperties.map(serializeFirestoreTimestamps);
        setProperties(serializableProperties as Property[]);

      } catch (error) {
        console.error("Error fetching properties:", error);
        setProperties([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, [firestore, city, type, q]);


  const isMobile = useIsMobile();

  if (isMobile) {
    return (
      <Tabs defaultValue="list" className="w-full">
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40">
          <TabsList>
            <TabsTrigger value="list"><List className="mr-2" />{t('list')}</TabsTrigger>
            <TabsTrigger value="map"><MapIcon className="mr-2" />{t('map')}</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="list" className="pt-4 pb-20">
          <PropertyListContent properties={properties} loading={loading} />
        </TabsContent>
        <TabsContent value="map" className="h-[calc(100vh-220px)] -mx-4 -mb-8">
          <PropertiesMap properties={properties} />
        </TabsContent>
      </Tabs>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">
      <div className="h-full overflow-y-auto pr-4">
        <PropertyListContent properties={properties} loading={loading} />
      </div>
      <div className="hidden lg:block h-full sticky top-24">
        <PropertiesMap properties={properties} />
      </div>
    </div>
  );
}
