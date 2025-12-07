'use client';

import { useUser, useFirestore } from '@/firebase';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useMemo } from 'react';
import { collection, collectionGroup, query, where, onSnapshot, getDoc, doc, writeBatch, Timestamp, getDocs } from 'firebase/firestore';
import type { Booking, Property, Rating } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Calendar, Building, MapPin, BadgeDollarSign, Users, FileText, CheckCircle, Clock, Ban, AlertTriangle, Info, Star } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import RatingModal from '@/components/property/RatingModal';
import { useToast } from '@/hooks/use-toast';


interface EnrichedBooking extends Booking {
    propertyDetails?: Property;
    isRated?: boolean;
}

const statusConfig = {
    pending: { icon: Clock, color: 'bg-amber-500', label: 'Pending' },
    approved: { icon: CheckCircle, color: 'bg-green-500', label: 'Approved' },
    cancelled: { icon: Ban, color: 'bg-destructive', label: 'Cancelled' },
    completed: { icon: CheckCircle, color: 'bg-blue-500', label: 'Completed' },
    'cancellation-requested': { icon: AlertTriangle, color: 'bg-orange-500', label: 'Cancellation Requested' },
};


function BookingCard({ booking, onRate }: { booking: EnrichedBooking, onRate: (booking: EnrichedBooking) => void }) {
    const t = useTranslations('MyBookings');

    if (!booking.propertyDetails) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        )
    }

    const p = booking.propertyDetails;
    const { from, to } = { from: booking.startDate.toDate(), to: booking.endDate.toDate() };
    const StatusIcon = statusConfig[booking.status]?.icon || Clock;
    const statusColor = statusConfig[booking.status]?.color || 'bg-gray-500';
    const defaultPropertyImage = placeholderImages.find(img => img.id === 'property-1');
    const propertyImage = p.images?.[0] || defaultPropertyImage?.imageUrl;

    return (
        <Card className="overflow-hidden flex flex-col">
            <div className="relative h-48 w-full">
                <Image src={propertyImage!} alt={p.title} fill className="object-cover" />
                <Badge className={`absolute top-2 right-2 ${statusColor} text-white`}>
                    <StatusIcon className="h-4 w-4 mr-1.5" />
                    {t(`status.${booking.status === 'cancellation-requested' ? 'cancellationRequested' : booking.status}`)}
                </Badge>
            </div>
            <CardHeader>
                <CardTitle className="font-headline">{p.title}</CardTitle>
                <CardDescription className="flex items-center gap-2 pt-1">
                    <MapPin className="h-4 w-4" />
                    {p.city}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 flex-grow">
                {booking.status === 'cancellation-requested' && booking.cancellationReason && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>{t('cancellationReason')}</AlertTitle>
                        <AlertDescription>{booking.cancellationReason}</AlertDescription>
                    </Alert>
                )}
                {booking.status === 'cancelled' && (
                    <Alert variant="destructive">
                        <Info className="h-4 w-4" />
                        <AlertTitle>{t('bookingCancelledTitle')}</AlertTitle>
                        <AlertDescription className="flex flex-wrap items-center gap-1">
                            <span>{t('bookingCancelledDescBefore')}</span>
                            <Link href="/contact" className="underline font-semibold hover:text-foreground">
                                {t('bookingCancelledDescLink')}
                            </Link>
                            <span>{t('bookingCancelledDescAfter')}</span>
                        </AlertDescription>
                    </Alert>
                )}
                <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-muted-foreground">{t('checkIn')}</span>
                    <span>{format(from, 'EEE, MMM dd, yyyy')}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                    <span className="font-semibold text-muted-foreground">{t('checkOut')}</span>
                    <span>{format(to, 'EEE, MMM dd, yyyy')}</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm pt-2 border-t">
                    <div className="flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> <span>{booking.guests} {t('guests')}</span></div>
                    <div className="flex items-center gap-2"><BadgeDollarSign className="h-4 w-4 text-primary" /> <span>{new Intl.NumberFormat().format(booking.totalPrice)} {p.currency}</span></div>
                </div>
                {booking.notes && (
                    <div className="space-y-1 text-sm pt-2 border-t">
                        <p className="font-semibold flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> {t('yourNotes')}</p>
                        <p className="text-muted-foreground bg-secondary/50 p-2 rounded-md">{booking.notes}</p>
                    </div>
                )}
            </CardContent>
            <CardFooter className="bg-muted/50 p-3 flex flex-col gap-2">
                <Button asChild variant="outline" className="w-full">
                    <Link href={`/properties/${p.governorate}_${p.id}`}>{t('viewDetails')}</Link>
                </Button>
                {booking.status === 'completed' && (
                    booking.isRated ? (
                        <Button variant="secondary" className="w-full cursor-not-allowed">
                            <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                            {t('ratedSuccessfully')}
                        </Button>
                    ) : (
                        <Button className="w-full" onClick={() => onRate(booking)}>
                            <Star className="h-4 w-4 mr-2" />
                            {t('rateStay')}
                        </Button>
                    )
                )}
            </CardFooter>
        </Card>
    );
}


export default function MyBookingsPage() {
    const t = useTranslations('MyBookings');
    const { user, userProfile } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();

    const [bookings, setBookings] = useState<EnrichedBooking[]>([]);
    const [loading, setLoading] = useState(true);
    const [ratingBooking, setRatingBooking] = useState<EnrichedBooking | null>(null);


    // Fetch bookings and check their rating status
    useEffect(() => {
        if (!firestore || !user) {
            setLoading(false);
            return;
        }

        setLoading(true);

        const bookingsQuery = query(
            collectionGroup(firestore, 'bookings'),
            where('buyerId', '==', user.uid)
        );

        const unsubscribeBookings = onSnapshot(bookingsQuery, async (snapshot) => {
            const bookingsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));

            const enrichedBookings = await Promise.all(bookingsData.map(async (booking) => {
                let enrichedBooking: EnrichedBooking = { ...booking, isRated: false };

                // Fetch property details for all bookings
                if (booking.governorate && booking.propertyId) {
                    try {
                        const propRef = doc(firestore, 'properties', booking.governorate, 'listings', booking.propertyId);
                        const propSnap = await getDoc(propRef);
                        if (propSnap.exists()) {
                            enrichedBooking.propertyDetails = { id: propSnap.id, governorate: booking.governorate, ...propSnap.data() } as Property;
                        }
                    } catch (e) {
                        console.error(`Could not fetch property for booking ${booking.id}:`, e);
                    }
                }

                // If the booking is completed, check if it has been rated
                if (booking.status === 'completed') {
                    try {
                        const ratingsQuery = query(
                            collection(firestore, 'properties', booking.governorate, 'listings', booking.propertyId, 'ratings'),
                            where('bookingId', '==', booking.id),
                            where('userId', '==', user.uid)
                        );
                        const ratingSnapshot = await getDocs(ratingsQuery);
                        if (!ratingSnapshot.empty) {
                            enrichedBooking.isRated = true;
                        }
                    } catch (e) {
                        // This might fail if user doesn't have list access, but that's okay.
                        // The button will just appear, and the create rule will prevent duplicates.
                        console.warn(`Could not check rating for booking ${booking.id}:`, e);
                    }
                }

                return enrichedBooking;
            }));

            enrichedBookings.sort((a, b) => b.startDate.toMillis() - a.startDate.toMillis());
            setBookings(enrichedBookings);
            setLoading(false);

        }, (error) => {
            console.error("Error fetching user bookings:", error);
            errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'bookings collection group', operation: 'list' }));
            setLoading(false);
        });

        return () => unsubscribeBookings();

    }, [firestore, user]);

    const handleOpenRatingModal = (booking: EnrichedBooking) => {
        setRatingBooking(booking);
    };

    const handleRatingSubmit = async (ratingValue: number, comment?: string) => {
        if (!firestore || !user || !ratingBooking || !ratingBooking.propertyDetails) {
            toast({ variant: 'destructive', title: t('error'), description: t('ratingError') });
            return;
        }

        const { id: bookingId, governorate, propertyId } = ratingBooking;
        const { propertyDetails } = ratingBooking;

        const batch = writeBatch(firestore);

        const ratingsCollectionRef = collection(firestore, `properties/${governorate}/listings/${propertyId}/ratings`);
        const newRatingRef = doc(ratingsCollectionRef);

        batch.set(newRatingRef, {
            rating: ratingValue,
            comment: comment || '',
            userId: user.uid,
            propertyId: propertyId,
            bookingId: bookingId,
            governorate: governorate,
            createdAt: Timestamp.now(),
        });

        // const propertyRef = doc(firestore, `properties/${governorate}/listings/${propertyId}`);
        // const newRatingCount = (propertyDetails.ratingCount || 0) + 1;
        // const newAverageRating = ((propertyDetails.averageRating || 0) * (propertyDetails.ratingCount || 0) + ratingValue) / newRatingCount;

        // batch.update(propertyRef, {
        //     ratingCount: newRatingCount,
        //     averageRating: newAverageRating
        // });

        try {
            await batch.commit();
            setRatingBooking(null);
            toast({ title: t('ratingSubmitted'), description: t('ratingThankYou') });
        } catch (error) {
            console.error("Error submitting rating:", error);
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: `ratings subcollection for property ${propertyId}`,
                operation: 'create',
            }));
        }
    };


    if (loading) {
        return (
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <h1 className="text-3xl font-bold font-headline mb-8">{t('title')}</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-96" />)}
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <h1 className="text-3xl font-bold font-headline mb-8">{t('title')}</h1>
                {bookings.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                        {bookings.map(booking => (
                            <BookingCard key={booking.id} booking={booking} onRate={handleOpenRatingModal} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 border-2 border-dashed rounded-lg">
                        <Calendar className="mx-auto h-16 w-16 text-muted-foreground" />
                        <h2 className="text-xl font-semibold mt-4">{t('noBookings')}</h2>
                        <p className="text-muted-foreground mt-2 mb-4">
                            {t('findGetaway')}
                        </p>
                        <Button asChild>
                            <Link href="/properties">{t('exploreProperties')}</Link>
                        </Button>
                    </div>
                )}
            </div>
            {ratingBooking && ratingBooking.propertyDetails && (
                <RatingModal
                    isOpen={!!ratingBooking}
                    property={ratingBooking.propertyDetails}
                    onClose={() => setRatingBooking(null)}
                    onSubmit={handleRatingSubmit}
                />
            )}
        </>
    );
}
