'use client';

import Image from 'next/image';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Bed, Bath, Ruler, MapPin, Building, LogIn, Calendar, CheckSquare, Hammer, Car, Building2, ChevronUp, Star, MessageSquare as MessageSquareIcon, Smile } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import BookingWidget from '@/components/property/BookingWidget';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { useFirestore, useUser } from '@/firebase';
import { useTranslations } from 'next-intl';
import { doc, onSnapshot, collection, query, orderBy } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Property, Rating } from '@/types';
import { useMemo, useEffect, useState } from 'react';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useCollection } from '@/firebase/firestore/use-collection';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

const RouteMap = dynamic(() => import('@/components/property/RouteMap'), {
  ssr: false,
  loading: () => <Skeleton className="h-[400px] w-full rounded-lg" />
});

function LoginPromptCard() {
  const t = useTranslations('PropertyDetail');
  return (
    <Card className="sticky top-24 shadow-lg bg-secondary/50 border-primary/20">
      <CardHeader className="text-center">
        <LogIn className="mx-auto h-10 w-10 text-primary mb-2" />
        <CardTitle className="font-headline">{t('loginPromptTitle') || t('joinCommunity') || t('loginPrompt')}</CardTitle>
        <CardDescription>
          {t('loginPrompt')}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Button asChild size="lg"><Link href="/login">{t('logInButton')}</Link></Button>
        <Button asChild variant="outline" size="lg"><Link href="/signup">{t('signUpButton')}</Link></Button>
      </CardContent>
    </Card>
  )
}

function RatingsSection({ property }: { property: Property }) {
  const firestore = useFirestore();
  const ratingsQuery = useMemo(() => firestore ? query(collection(firestore, `properties/${property.governorate}/listings/${property.id}/ratings`), orderBy('createdAt', 'desc')) : null, [firestore, property]);
  const { data: ratings, loading } = useCollection(ratingsQuery);
  const t = useTranslations('PropertyDetail');

  if (loading) {
    return <Skeleton className="h-48 w-full" />
  }

  if (!ratings || ratings.length === 0) {
    return (
      <div className="text-center py-8 border rounded-lg bg-muted/50">
        <Smile className="mx-auto h-10 w-10 text-muted-foreground" />
        <p className="mt-4 text-muted-foreground">{t('noRatingsYet') || 'No ratings yet. Be the first to rate this property after your stay!'}</p>
      </div>
    );
  }

  const validRatings = ratings.filter(r => r.rating > 0);
  const averageRating = validRatings.reduce((acc, r) => acc + r.rating, 0) / validRatings.length;

  return (
    <div>
      <h3 className="text-xl font-semibold font-headline mb-4">{t('ratingsTitle') || 'Ratings & Reviews'}</h3>
      <div className="flex items-center gap-4 mb-6 p-4 border rounded-lg">
        <div className="text-5xl font-bold text-primary">{averageRating.toFixed(1)}</div>
        <div className="flex flex-col">
          <div className="flex">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className={cn("h-6 w-6", i < Math.round(averageRating) ? "text-amber-400 fill-amber-400" : "text-muted-foreground")} />
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{t('basedOnReviews', { count: validRatings.length })}</p>
        </div>
      </div>

      <div className="space-y-6">
        {(ratings as Rating[]).slice(0, 5).map(rating => rating.comment && (
          <div key={rating.id} className="border-b pb-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={cn("h-4 w-4", i < rating.rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground/50")} />
                ))}
              </div>
            </div>
            <p className="text-muted-foreground">{rating.comment}</p>
            <p className="text-xs text-muted-foreground/80 mt-2">{formatDistanceToNow(rating.createdAt.toDate(), { addSuffix: true })}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function PropertyDetailView({ compositeId }: { compositeId: string }) {
  const router = useRouter();
  const tDetails = useTranslations('PropertyDetails');
  const tTypes = useTranslations('PropertyTypes');
  const tCities = useTranslations('Cities');

  const { governorate, propertyId } = useMemo(() => {
    if (!compositeId || !compositeId.includes('_')) {
      return { governorate: null, propertyId: null };
    }
    const idParts = compositeId.split('_');
    const propId = idParts.pop() || '';
    const gov = decodeURIComponent(idParts.join('_'));
    return { governorate: gov, propertyId: propId };
  }, [compositeId]);

  const firestore = useFirestore();
  const { user, loading: userLoading } = useUser();
  const [propertyData, setPropertyData] = useState<Property | null>(null);
  const [propertyLoading, setPropertyLoading] = useState(true);

  useEffect(() => {
    if (!firestore || !governorate || !propertyId) {
      setPropertyLoading(false);
      router.push('/not-found');
      return;
    }

    setPropertyLoading(true);
    const propertyRef = doc(firestore, 'properties', governorate, 'listings', propertyId);

    const unsubscribe = onSnapshot(propertyRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setPropertyData({
          id: docSnap.id,
          governorate: governorate,
          ...data,
        } as Property);
      } else {
        setPropertyData(null);
        router.push('/not-found');
      }
      setPropertyLoading(false);
    }, (error) => {
      const permissionError = new FirestorePermissionError({
        path: propertyRef.path,
        operation: 'get',
      });
      errorEmitter.emit('permission-error', permissionError);
      setPropertyLoading(false);
    });

    return () => unsubscribe();

  }, [firestore, governorate, propertyId, router]);


  if (userLoading || propertyLoading) {
    // A skeleton is shown by the wrapper, so we can return null here.
    return null;
  }

  if (!propertyData) {
    // This case should be handled by the redirect in useEffect, but as a fallback:
    return null;
  }

  const p = propertyData;
  const sellerUrl = `/seller/${p.seller.uid}`;

  const defaultPropertyImage = placeholderImages.find(img => img.id === 'property-6');

  const propertyImages = (p.images && p.images.length > 0)
    ? p.images.filter(img => img && img.startsWith('http'))
    : [];

  if (propertyImages.length === 0 && defaultPropertyImage) {
    propertyImages.push(defaultPropertyImage.imageUrl);
  }

  const details = [
    { key: 'bedrooms', label: tDetails('bedrooms'), value: p.bedrooms, icon: Bed, show: p.type !== 'Land' && p.type !== 'Plot' },
    { key: 'bathrooms', label: tDetails('bathrooms'), value: p.bathrooms, icon: Bath, show: p.type !== 'Land' && p.type !== 'Plot' },
    { key: 'area', label: tDetails('area'), value: `${p.area} m²`, icon: Ruler, show: true },
    { key: 'constructionYear', label: tDetails('builtYear'), value: p.constructionYear, icon: Calendar, show: p.type !== 'Land' && p.type !== 'Plot' && p.constructionYear },
    { key: 'finishingStatus', label: tDetails('finishing'), value: p.finishingStatus ? tDetails(p.finishingStatus as any) : '', icon: Hammer, show: p.type !== 'Land' && p.type !== 'Plot' && p.finishingStatus },
    { key: 'floorNumber', label: tDetails('floor'), value: p.floorNumber, icon: Building2, show: p.type !== 'Land' && p.type !== 'Plot' && p.floorNumber !== undefined },
    { key: 'elevator', label: tDetails('elevator'), value: p.elevator ? tDetails('elevator') : '', icon: ChevronUp, show: p.type !== 'Land' && p.type !== 'Plot' && p.elevator !== undefined },
    { key: 'parkingSpots', label: tDetails('parking'), value: p.parkingSpots, icon: Car, show: p.type !== 'Land' && p.type !== 'Plot' && p.parkingSpots !== undefined },
  ].filter(d => d.show && d.value);


  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold font-headline">{p.title}</h1>
        <div className="flex items-center text-muted-foreground mt-2">
          <MapPin className="h-5 w-5 mr-2" />
          <span>{tCities(p.city)}</span>
        </div>
      </div>

      <Carousel className="w-full mb-8 rounded-xl overflow-hidden shadow-lg">
        <CarouselContent>
          {propertyImages.length > 0 ? propertyImages.map((imgUrl, index) => (
            <CarouselItem key={index}>
              <div className="relative h-64 md:h-96">
                <Image
                  src={imgUrl}
                  alt={`${p.title} - image ${index + 1}`}
                  fill
                  className="object-cover"
                />
              </div>
            </CarouselItem>
          )) : (
            <CarouselItem>
              <div className="relative h-64 md:h-96 bg-muted flex items-center justify-center">
                <p className="text-muted-foreground">No image available</p>
              </div>
            </CarouselItem>
          )}
        </CarouselContent>
        <CarouselPrevious className="left-4" />
        <CarouselNext className="right-4" />
      </Carousel>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold font-headline">{tTypes(p.type)} {p.for === 'Sale' ? tDetails('forSale') : tDetails('forRent')}</h2>
            <Badge variant={p.isFeatured ? "default" : "secondary"}>{p.isFeatured ? 'Featured' : 'Standard'}</Badge>
          </div>

          <Separator />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {details.map(detail => (
              <div key={detail.key} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
                <detail.icon className="h-6 w-6 text-primary" />
                <div>
                  <p className="font-semibold">{detail.label}</p>
                  <p className="text-muted-foreground">{detail.value}</p>
                </div>
              </div>
            ))}
          </div>

          <Separator />

          <div>
            <h3 className="text-xl font-semibold font-headline mb-4">{tDetails('description') || 'Description'}</h3>
            <p className="text-muted-foreground leading-relaxed">{p.description}</p>
          </div>

          <Separator />

          <RatingsSection property={p} />

          <Separator />

          <Link href={sellerUrl} className="block pt-2">
            <Card className="hover:bg-accent transition-colors">
              <CardHeader className="flex flex-row items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={p.seller.avatar || undefined} alt={p.seller.name} />
                  <AvatarFallback><Building /></AvatarFallback>
                </Avatar>
                <div>
                  <CardTitle className="text-xl">Sold by {p.seller.name}</CardTitle>
                  <CardDescription>View seller's profile and other listings</CardDescription>
                </div>
              </CardHeader>
            </Card>
          </Link>

          {user && (
            <>
              <Separator />
              <div>
                <h3 className="text-xl font-semibold font-headline mb-4">Route to Property</h3>
                <RouteMap propertyLocation={p.location} />
              </div>
            </>
          )}

        </div>

        <div className="lg:col-span-1">
          {user ? (
            <BookingWidget
              property={p}
            />
          ) : (
            <LoginPromptCard />
          )}
        </div>
      </div>
    </div>
  );
}
