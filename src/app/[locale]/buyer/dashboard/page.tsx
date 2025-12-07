'use client';

import { useUser, useFirestore } from '@/firebase';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import PropertyCard from '@/components/property/PropertyCard';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { collection, query, getDoc, doc, onSnapshot } from 'firebase/firestore';
import { Property } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

export default function BuyerDashboard() {
  const t = useTranslations('BuyerDashboard');
  const { user, userProfile } = useUser();
  const firestore = useFirestore();

  const [favProperties, setFavProperties] = useState<Property[]>([]);
  const [loadingFavs, setLoadingFavs] = useState(true);

  // Fetch details of favorite properties efficiently
  useEffect(() => {
    if (!firestore || !user) {
      setLoadingFavs(false); // Stop loading if no user/firestore
      return;
    }

    setLoadingFavs(true);
    const favsRef = collection(firestore, 'users', user.uid, 'favorites');
    const unsubscribe = onSnapshot(favsRef, async (snapshot) => {
      if (snapshot.empty) {
        setFavProperties([]);
        setLoadingFavs(false);
        return;
      }

      const propertyPromises = snapshot.docs.map(async (favDoc) => {
        const compositeId = favDoc.id;
        if (!compositeId.includes('_')) {
          console.warn(`Invalid favorite property ID: ${compositeId}`);
          return null;
        }

        const parts = compositeId.split('_');
        const propId = parts.pop()!;
        const governorate = decodeURIComponent(parts.join('_'));

        try {
          const propRef = doc(firestore, 'properties', governorate, 'listings', propId);
          const propSnap = await getDoc(propRef);

          if (propSnap.exists()) {
            const propertyData = propSnap.data() as Omit<Property, 'id' | 'governorate'>;
            return { ...propertyData, id: propSnap.id, governorate } as Property;
          }
        } catch (e) {
          console.error(`Error fetching property ${compositeId}:`, e);
        }
        return null;
      });

      try {
        const props = (await Promise.all(propertyPromises)).filter((p): p is Property => p !== null);
        setFavProperties(props);
      } catch (err) {
        console.error("Error resolving favorite properties:", err);
      } finally {
        setLoadingFavs(false);
      }

    }, (error) => {
      console.error("Error listening to favorites collection:", error);
      setLoadingFavs(false);
    });

    return () => unsubscribe();
  }, [firestore, user]);


  // Loading UI
  if (loadingFavs) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold font-headline mb-8">{t('title')}</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-96" />)}
        </div>
      </div>
    );
  }

  // Final UI
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold font-headline mb-8">{t('title')}</h1>
      {favProperties.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {favProperties.map(property => (
            <PropertyCard key={`${property.governorate}_${property.id}`} property={property} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border-2 border-dashed rounded-lg">
          <h2 className="text-xl font-semibold">{t('noFavorites')}</h2>
          <p className="text-muted-foreground mt-2 mb-4">
            {t('startExploring')}
          </p>
          <Button asChild>
            <Link href="/properties">{t('findProperties')}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
