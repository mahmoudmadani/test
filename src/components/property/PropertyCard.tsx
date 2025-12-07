
'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bed, Bath, Ruler, MapPin, Heart, ShieldAlert, Clock, CheckCircle, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Property } from '@/types';
import { cn } from '@/lib/utils';
import { useUser, useFirestore } from '@/firebase';
import { useTranslations } from 'next-intl';
import { doc, setDoc, deleteDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState, useMemo } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { placeholderImages } from '@/lib/placeholder-images.json';

interface PropertyCardProps {
  property: Property;
  className?: string;
}

export default function PropertyCard({ property, className }: PropertyCardProps) {
  const defaultPropertyImage = placeholderImages.find(img => img.id === 'property-1');
  const propertyImage =
    property.images && property.images.length > 0 && property.images[0]?.startsWith('http')
      ? property.images[0]
      : defaultPropertyImage?.imageUrl;

  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const t = useTranslations('Properties');
  const tCities = useTranslations('Cities');
  const [isFavorite, setIsFavorite] = useState(false);
  const [processingFavorite, setProcessingFavorite] = useState(true); // Start as true

  // The pure ID is what's stored in the doc, governorate is attached.
  const purePropertyId = property.id;
  const governorate = property.governorate;

  const compositeId = useMemo(() => {
    if (!governorate || !purePropertyId) return null;
    return `${governorate}_${purePropertyId}`;
  }, [governorate, purePropertyId]);

  const propertyUrl = `/properties/${compositeId}`;
  const isOwner = user?.uid === property.seller.uid;

  useEffect(() => {
    if (!user || !firestore || !compositeId) {
      setIsFavorite(false);
      setProcessingFavorite(false);
      return;
    }

    let isMounted = true;
    setProcessingFavorite(true);

    const favoriteRef = doc(firestore, `users/${user.uid}/favorites`, compositeId);

    getDoc(favoriteRef)
      .then(docSnap => {
        if (isMounted) {
          setIsFavorite(docSnap.exists());
        }
      })
      .catch(e => {
        console.error("Failed to check favorite status", e);
      })
      .finally(() => {
        if (isMounted) {
          setProcessingFavorite(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [user, firestore, compositeId]);


  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user || !firestore) {
      toast({
        variant: "destructive",
        title: t('pleaseLogInTitle'),
        description: t('pleaseLogInDescription'),
      });
      return;
    }

    if (!compositeId) {
      toast({
        variant: "destructive",
        title: t('favoriteErrorTitle'),
        description: t('favoriteErrorDescription'),
      });
      return;
    }

    setProcessingFavorite(true);

    const favoriteRef = doc(firestore, `users/${user.uid}/favorites`, compositeId);

    if (isFavorite) {
      deleteDoc(favoriteRef)
        .then(() => {
          setIsFavorite(false);
          toast({ title: t('removedFromFavorites') });
        })
        .catch(async (serverError) => {
          const permissionError = new FirestorePermissionError({
            path: favoriteRef.path,
            operation: 'delete',
          });
          errorEmitter.emit('permission-error', permissionError);
        })
        .finally(() => setProcessingFavorite(false));

    } else {
      const favoriteData = { propertyId: purePropertyId, addedAt: serverTimestamp() };
      setDoc(favoriteRef, favoriteData)
        .then(() => {
          setIsFavorite(true);
          toast({ title: t('addedToFavorites') });
        })
        .catch(async (serverError) => {
          const permissionError = new FirestorePermissionError({
            path: favoriteRef.path,
            operation: 'create',
            requestResourceData: favoriteData,
          });
          errorEmitter.emit('permission-error', permissionError);
        })
        .finally(() => setProcessingFavorite(false));
    }
  };

  const getRentalPeriodLabel = () => {
    if (!property.rentalPeriod) return '';
    switch (property.rentalPeriod) {
      case 'Daily': return t('perDay');
      case 'Monthly': return t('perMonth');
      case 'Yearly': return t('perYear');
      default: return '';
    }
  };

  const statusBadges = {
    pending: (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-amber-500/90 p-2 text-xs font-semibold text-white">
              <Clock className="h-5 w-5" />
              <span>{t('pendingApproval')}</span>
            </div>
          </TooltipTrigger>
          <TooltipContent><p>This property is awaiting admin review.</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>
    ),
    rejected: isOwner ? (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-destructive/90 p-2 text-xs font-semibold text-destructive-foreground">
              <ShieldAlert className="h-5 w-5" />
              <span className="truncate">{t('rejectedLabel')}: {property.rejectionReason || t('reasonNotProvided')}</span>
            </div>
          </TooltipTrigger>
          <TooltipContent><p>{property.rejectionReason || 'Please review our terms of service.'}</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>
    ) : null,
    sold: (
      <div className="absolute inset-x-0 top-0 z-20 flex items-center gap-2 bg-foreground/80 p-2 text-xs font-semibold text-background">
        <CheckCircle className="h-5 w-5" />
        <span>{t('sold')}</span>
      </div>
    )
  }

  return (
    <Card className={cn("overflow-hidden rounded-xl shadow-md hover:shadow-xl transition-shadow duration-300 group w-full", className)}>
      <CardContent className="p-0">
        <div className="relative">
          {isOwner && statusBadges[property.status as keyof typeof statusBadges]}
          <Link href={propertyUrl}>
            <Image
              src={propertyImage || `https://picsum.photos/seed/${property.id}/400/300`}
              alt={property.title}
              width={400}
              height={300}
              className={cn(
                "object-cover w-full h-52 group-hover:scale-105 transition-transform duration-300",
                (property.status !== 'approved') && 'opacity-50'
              )}
            />
          </Link>
          {user && !isOwner && property.status === 'approved' && (
            <Button
              size="icon"
              variant="ghost"
              onClick={handleFavoriteToggle}
              disabled={processingFavorite}
              className={cn(
                "absolute top-3 right-3 z-20 bg-white/70 hover:bg-white rounded-full text-rose-500",
              )}
            >
              <Heart className={cn(isFavorite && "fill-current text-rose-500")} />
              <span className="sr-only">Favorite</span>
            </Button>
          )}
          <Badge className="absolute bottom-3 left-3 z-20" variant={property.for === 'Sale' ? 'default' : 'secondary'}>
            {property.for === 'Sale' ? t('forSale') : t('forRent')}
          </Badge>
          {property.averageRating && property.averageRating > 0 && (
            <Badge className="absolute bottom-3 right-3 z-20" variant="outline">
              <Star className="h-4 w-4 mr-1.5 fill-amber-400 text-amber-500" />
              {property.averageRating.toFixed(1)}
            </Badge>
          )}
        </div>
        <div className="p-4 space-y-3">
          <Link href={propertyUrl}>
            <h3 className="font-headline font-semibold text-lg truncate hover:text-primary transition-colors">{property.title}</h3>
          </Link>
          <div className="flex items-center text-sm text-muted-foreground gap-1">
            <MapPin className="h-4 w-4 shrink-0" />
            <span>{tCities(property.city)}</span>
          </div>
          <div className="text-xl font-bold text-primary flex items-baseline gap-2">
            <span>
              {new Intl.NumberFormat('en-US', { style: 'currency', currency: property.currency, minimumFractionDigits: 0 }).format(property.price)}
            </span>
            {property.originalPrice && property.for === 'Sale' && (
              <span className="text-sm font-normal text-muted-foreground line-through">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: property.currency, minimumFractionDigits: 0 }).format(property.originalPrice)}
              </span>
            )}
            {property.for === 'Rent' && <span className="text-sm font-normal text-muted-foreground">{getRentalPeriodLabel()}</span>}
          </div>
          {property.type !== 'Land' && (
            <div className="flex items-center justify-between text-sm text-muted-foreground border-t pt-3">
              <div className="flex items-center gap-2">
                <Bed className="h-4 w-4" />
                <span>{property.bedrooms}</span>
              </div>
              <div className="flex items-center gap-2">
                <Bath className="h-4 w-4" />
                <span>{property.bathrooms}</span>
              </div>
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4" />
                <span>{property.area} m²</span>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
