'use client';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { useFirestore, useUser } from '@/firebase';
import { collection, doc, query, where, getDocs, getDoc, deleteDoc, onSnapshot, orderBy, writeBatch, updateDoc, Timestamp, serverTimestamp, QueryConstraint } from 'firebase/firestore';
import { notFound, useParams, useRouter } from 'next/navigation';
import { Mail, Phone, Building, PlusCircle, Trash2, Calendar, User as UserIcon, Eye, Ban, ShieldAlert, Pencil, Briefcase, User, Landmark, Building2, Palmtree, ShoppingBag, KeyRound, CheckCircle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import PropertyCard from '@/components/property/PropertyCard';
import { Property, UserProfile, Booking, RentalMargins } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { FirestorePermissionError } from '@/firebase/errors';
import { errorEmitter } from '@/firebase/error-emitter';
import { cities } from '@/lib/data';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogTrigger,
    DialogFooter,
    DialogClose,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMemoFirebase } from '@/firebase/use-memo-firebase';
import { format, formatDistanceToNowStrict, addDays, differenceInDays, differenceInCalendarMonths, isPast } from 'date-fns';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { sendEmailVerification } from 'firebase/auth';
import { useCollection } from '@/firebase/firestore/use-collection';
import { useForm, SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';

const governorates = [...new Set(cities.map(c => c.governorate))];

const sellerAvatars: Record<string, React.FC<any>> = {
    briefcase: Briefcase,
    user: User,
    landmark: Landmark,
    building2: Building2,
    palmtree: Palmtree,
    'shopping-bag': ShoppingBag,
    'key-round': KeyRound,
    building: Building,
};

const editProfileSchema = z.object({
    firstName: z.string().min(2, 'First name is required.'),
    lastName: z.string().min(2, 'Last name is required.'),
    selectedAvatar: z.string().optional(),
});
type EditProfileFormValues = z.infer<typeof editProfileSchema>;

function EditProfileDialog({ sellerProfile, onUpdate }: { sellerProfile: UserProfile, onUpdate: (data: Partial<UserProfile>) => Promise<void> }) {
    const { toast } = useToast();
    const tProfile = useTranslations('SellerProfile');
    const [open, setOpen] = useState(false);
    const form = useForm<EditProfileFormValues>({
        resolver: zodResolver(editProfileSchema),
        defaultValues: {
            firstName: sellerProfile.firstName,
            lastName: sellerProfile.lastName,
            selectedAvatar: sellerProfile.selectedAvatar,
        },
    });

    const sixtyDaysAgo = addDays(new Date(), -60);
    const canChangeName = !sellerProfile.lastNameChangedAt || new Timestamp(sellerProfile.lastNameChangedAt.seconds, sellerProfile.lastNameChangedAt.nanoseconds).toDate() < sixtyDaysAgo;

    const daysLeft = sellerProfile.lastNameChangedAt
        ? 60 - parseInt(formatDistanceToNowStrict(new Timestamp(sellerProfile.lastNameChangedAt.seconds, sellerProfile.lastNameChangedAt.nanoseconds).toDate(), { unit: 'day' }).split(' ')[0])
        : 0;

    const onSubmit: SubmitHandler<EditProfileFormValues> = async (data) => {
        const updateData: Partial<UserProfile> = {
            selectedAvatar: data.selectedAvatar,
        };

        const nameChanged = data.firstName !== sellerProfile.firstName || data.lastName !== sellerProfile.lastName;

        if (nameChanged && canChangeName) {
            updateData.firstName = data.firstName;
            updateData.lastName = data.lastName;
            updateData.lastNameChangedAt = serverTimestamp() as Timestamp;
        }

        try {
            await onUpdate(updateData);
            toast({ title: tProfile('profileUpdated') });
            setOpen(false);
        } catch (error) {
            // Error is handled by the parent component
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon"><Pencil className="h-5 w-5 text-muted-foreground" /></Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{tProfile('editProfile')}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="space-y-4">
                            {!canChangeName && (
                                <Alert variant="destructive">
                                    <AlertTitle>{tProfile('nameChangeLimit')}</AlertTitle>
                                    <AlertDescription>
                                        {tProfile('nameChangeDaysLeft', { days: daysLeft })}
                                    </AlertDescription>
                                </Alert>
                            )}
                            <div className="grid grid-cols-2 gap-4">
                                <FormField name="firstName" control={form.control} render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{tProfile('firstName')}</FormLabel>
                                        <FormControl><Input {...field} disabled={!canChangeName} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                                <FormField name="lastName" control={form.control} render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{tProfile('lastName')}</FormLabel>
                                        <FormControl><Input {...field} disabled={!canChangeName} /></FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                            </div>
                        </div>

                        <FormField name="selectedAvatar" control={form.control} render={({ field }) => (
                            <FormItem>
                                <FormLabel>{tProfile('chooseAvatar')}</FormLabel>
                                <FormControl>
                                    <div className="grid grid-cols-4 gap-4">
                                        {Object.entries(sellerAvatars).map(([key, Icon]) => {
                                            const isSelected = field.value === key;
                                            return (
                                                <TooltipProvider key={key}>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="icon"
                                                                className={`h-16 w-16 ${isSelected ? 'ring-2 ring-primary' : ''}`}
                                                                onClick={() => field.onChange(key)}
                                                            >
                                                                <Icon className="h-8 w-8" />
                                                            </Button>
                                                        </TooltipTrigger>
                                                        <TooltipContent><p>{key.replace('-', ' ')}</p></TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            )
                                        })}
                                    </div>
                                </FormControl>
                            </FormItem>
                        )} />

                        <DialogFooter>
                            <DialogClose asChild><Button variant="ghost">{tProfile('cancel')}</Button></DialogClose>
                            <Button type="submit">{tProfile('saveChanges')}</Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}

function BookingDetailsDialog({ booking, property, rentalMargins }: { booking: Booking, property: Property, rentalMargins: RentalMargins | null }) {
    const t = useTranslations('Seller'); const getNetPrice = () => {
        if (!rentalMargins) return booking.totalPrice; // Fallback if margins not loaded

        let periodMargin = rentalMargins.daily;
        let duration = differenceInDays(booking.endDate.toDate(), booking.startDate.toDate()) + 1;

        switch (property.rentalPeriod) {
            case 'Weekly': periodMargin = rentalMargins.weekly; duration = Math.ceil(duration / 7); break;
            case 'Monthly': periodMargin = rentalMargins.monthly; duration = differenceInCalendarMonths(booking.endDate.toDate(), booking.startDate.toDate()) + 1; break;
            case 'Semi-Annually': periodMargin = rentalMargins.semiAnnually; duration = 1; break;
            case 'Yearly': periodMargin = rentalMargins.yearly; duration = 1; break;
            default: break;
        }

        const netPrice = booking.totalPrice / (1 + (periodMargin / 100));
        return netPrice;
    }

    const netPrice = getNetPrice();
    const currency = property.currency || 'USD';


    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Eye className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('bookingDetailsTitle')}</DialogTitle>
                    <DialogDescription>
                        {t('bookingDetailsDescription', { buyer: booking.buyerName })}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">{t('customer')}</span>
                        <span className="font-semibold">{booking.buyerName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">{t('phone')}</span>
                        <span className="font-semibold">{booking.buyerPhone}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">{t('checkIn')}</span>
                        <span className="font-semibold">{format(booking.startDate.toDate(), 'PPP')}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">{t('checkOut')}</span>
                        <span className="font-semibold">{format(booking.endDate.toDate(), 'PPP')}</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">{t('guests')}</span>
                        <span className="font-semibold">{booking.guests}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">{t('yourNetPrice')}</span>
                        <span className="font-semibold text-lg text-primary">{new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(netPrice)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground">{t('totalPricePaid')}</span>
                        <span className="font-semibold">{new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(booking.totalPrice)}</span>
                    </div>
                    <Separator />
                    <div className="space-y-2">
                        <span className="text-muted-foreground">{t('notes')}</span>
                        <p className="font-semibold p-3 bg-muted rounded-md">{booking.notes || t('noSpecialRequests')}</p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

function CancellationRequestDialog({ booking, property }: { booking: Booking; property: Property }) {
    const [reason, setReason] = useState('');
    const [open, setOpen] = useState(false);
    const firestore = useFirestore();
    const { toast } = useToast();
    const t = useTranslations('Seller');
    const tProfile = useTranslations('SellerProfile');

    const handleRequestCancellation = async () => {
        if (!firestore || !reason.trim()) {
            toast({ variant: 'destructive', title: t('reasonRequired'), description: 'Please provide a reason for cancellation.' });
            return;
        }

        const bookingRef = doc(firestore, 'properties', property.governorate, 'listings', property.id, 'bookings', booking.id);
        const updateData = {
            status: 'cancellation-requested',
            cancellationReason: reason
        };

        try {
            await updateDoc(bookingRef, updateData);
            toast({ title: t('success'), description: t('cancellationRequestSent') });
            setOpen(false);
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: bookingRef.path,
                operation: 'update',
                requestResourceData: updateData,
            }));
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-destructive border-destructive/50 hover:bg-destructive/10">
                    <Ban className="mr-2 h-4 w-4" /> {tProfile('requestCancellation')}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{tProfile('requestBookingCancellation')}</DialogTitle>
                    <DialogDescription>
                        {tProfile('cancellationDescription')}
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-2">
                    <Label htmlFor="cancellation-reason">{tProfile('cancellationReason')}</Label>
                    <Textarea
                        id="cancellation-reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={tProfile('cancellationReasonPlaceholder')}
                        rows={4}
                    />
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="ghost">{tProfile('cancel')}</Button>
                    </DialogClose>
                    <Button onClick={handleRequestCancellation} disabled={!reason.trim()}>
                        {tProfile('submitRequest')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function BookingsList({ property, rentalMargins }: { property: Property, rentalMargins: RentalMargins | null }) {
    const firestore = useFirestore();
    const { toast } = useToast();
    const tProfile = useTranslations('SellerProfile');

    const bookingsQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'properties', property.governorate, 'listings', property.id, 'bookings'), orderBy('startDate', 'desc'));
    }, [firestore, property.governorate, property.id]);

    const { data: bookings, loading } = useCollection(bookingsQuery);

    const handleMarkAsCompleted = async (booking: Booking) => {
        if (!firestore) return;
        const bookingRef = doc(firestore, 'properties', property.governorate, 'listings', property.id, 'bookings', booking.id);
        try {
            await updateDoc(bookingRef, { status: 'completed' });
            toast({ title: tProfile('bookingCompleted'), description: tProfile('bookingCompletedDesc') });
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: bookingRef.path,
                operation: 'update',
                requestResourceData: { status: 'completed' },
            }));
        }
    };


    if (loading) return <p>{tProfile('loadingBookings')}</p>;
    if (!bookings || bookings.length === 0) return <p className="text-sm text-muted-foreground">{tProfile('noBookings')}</p>;

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>{tProfile('customer')}</TableHead>
                    <TableHead>{tProfile('idNumber')}</TableHead>
                    <TableHead>{tProfile('dates')}</TableHead>
                    <TableHead>{tProfile('guests')}</TableHead>
                    <TableHead>{tProfile('phone')}</TableHead>
                    <TableHead>{tProfile('status')}</TableHead>
                    <TableHead className="text-right">{tProfile('actions')}</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {(bookings as Booking[]).map(booking => {
                    const isCancellable = booking.status === 'approved' || booking.status === 'pending';
                    const canBeCompleted = booking.status === 'approved' && isPast(booking.endDate.toDate());
                    return (
                        <TableRow key={booking.id}>
                            <TableCell>
                                <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={booking.buyerAvatar || undefined} />
                                        <AvatarFallback><UserIcon /></AvatarFallback>
                                    </Avatar>
                                    <span>{booking.buyerName || '(No name provided)'}</span>
                                </div>
                            </TableCell>
                            <TableCell>{booking.idNumber}</TableCell>
                            <TableCell>{format(booking.startDate.toDate(), 'dd/MM/yy')} - {format(booking.endDate.toDate(), 'dd/MM/yy')}</TableCell>
                            <TableCell>{booking.guests}</TableCell>
                            <TableCell>{booking.buyerPhone}</TableCell>
                            <TableCell>{booking.status}</TableCell>
                            <TableCell className="text-right flex items-center justify-end space-x-1">
                                <BookingDetailsDialog booking={booking} property={property} rentalMargins={rentalMargins} />
                                {isCancellable && <CancellationRequestDialog booking={booking} property={property} />}
                                {canBeCompleted && (
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button size="sm" variant="outline" onClick={() => handleMarkAsCompleted(booking)} >
                                                    <CheckCircle className="mr-2 h-4 w-4" /> {tProfile('markAsCompleted')}
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                <p>{tProfile('confirmCheckout')}</p>
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )}
                            </TableCell>
                        </TableRow>
                    )
                })}
            </TableBody>
        </Table>
    );
}


export default function SellerProfilePage() {
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const tProfile = useTranslations('SellerProfile');
    const id = params.id as string;
    const firestore = useFirestore();
    const { user: currentUser, emailVerified } = useUser();

    const [sellerProfile, setSellerProfile] = useState<UserProfile | null>(null);
    const [properties, setProperties] = useState<Property[]>([]);
    const [favorites, setFavorites] = useState<any[]>([]);
    const [favProperties, setFavProperties] = useState<Property[]>([]);
    const [loading, setLoading] = useState(true);
    const [favLoading, setFavLoading] = useState(true);
    const [loadingFavProps, setLoadingFavProps] = useState(true);
    const [rentalMargins, setRentalMargins] = useState<RentalMargins | null>(null);


    useEffect(() => {
        if (!currentUser) {
            return;
        }

        if (!firestore || !id) {
            setLoading(false);
            return;
        }
        const owner = currentUser.uid === id;
        const fetchSellerAndProperties = async () => {
            setLoading(true);
            try {
                const profileDocRef = doc(firestore, 'users', id);
                const marginsRef = doc(firestore, 'settings', 'rentalMargins');

                const [profileSnap, marginsSnap] = await Promise.all([
                    getDoc(profileDocRef),
                    getDoc(marginsRef)
                ]);

                if (!profileSnap.exists()) {
                    setLoading(false);
                    notFound();
                    return;
                }
                const profileData = profileSnap.data() as UserProfile;
                setSellerProfile(profileData);

                if (marginsSnap.exists()) {
                    setRentalMargins(marginsSnap.data() as RentalMargins);
                }


                const allProperties: Property[] = [];
                let constraints: QueryConstraint[] = [where('seller.uid', '==', id)];

                if (!owner) {
                    constraints.push(where('status', '==', 'approved'));
                }

                const queries = governorates.map(gov => {
                    const listingsColRef = collection(firestore, 'properties', gov, 'listings');
                    return getDocs(query(listingsColRef, ...constraints));
                });


                const querySnapshots = await Promise.all(queries);

                querySnapshots.forEach(snapshot => {
                    snapshot.forEach(doc => {
                        const governorate = doc.ref.parent.parent!.id;
                        allProperties.push({ id: doc.id, governorate, ...doc.data() } as Property);
                    });
                });

                setProperties(allProperties);

            } catch (error: any) {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: `users/${id} or seller's properties`,
                    operation: 'list',
                }));
                console.error("Error fetching seller data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchSellerAndProperties();
    }, [firestore, id, currentUser, router]);


    useEffect(() => {
        if (!currentUser || !firestore) {
            setFavLoading(false);
            return;
        }

        const isOwner = currentUser.uid === id;
        if (!isOwner) {
            setFavLoading(false);
            return;
        };

        const favRef = collection(firestore, 'users', currentUser.uid, 'favorites');
        const unsubscribe = onSnapshot(
            favRef,
            (snapshot) => {
                const favs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setFavorites(favs);
                setFavLoading(false);
            },
            (error) => {
                console.error("Error listening to favorites:", error);
                setFavLoading(false);
            }
        );

        return () => unsubscribe();
    }, [firestore, currentUser, id]);

    useEffect(() => {
        if (favLoading || !currentUser) {
            return;
        }

        if (!currentUser) {
            setLoadingFavProps(false);
            return;
        }

        const isOwner = currentUser.uid === id;
        if (!isOwner) {
            setLoadingFavProps(false);
            return;
        }

        if (!firestore || favorites.length === 0) {
            setFavProperties([]);
            setLoadingFavProps(false);
            return;
        };

        const fetchFavProperties = async () => {
            setLoadingFavProps(true);
            try {
                const propertyPromises = favorites.map(async (fav: any) => {
                    const compositeId = fav.id as string;
                    if (!compositeId || !compositeId.includes('_')) {
                        console.warn(`Invalid favorite property ID format: ${compositeId}`);
                        return null;
                    }

                    const idParts = compositeId.split('_');
                    const propId = idParts.pop() || '';
                    const governorate = decodeURIComponent(idParts.join('_'));

                    if (!governorate || !propId) {
                        console.warn(`Could not parse governorate or propId from: ${compositeId}`);
                        return null;
                    }

                    try {
                        const propRef = doc(firestore, 'properties', governorate, 'listings', propId);
                        const propSnap = await getDoc(propRef);
                        if (propSnap.exists()) {
                            const propertyData = propSnap.data() as Omit<Property, 'id' | 'governorate'>;
                            return { ...propertyData, id: propSnap.id, governorate } as Property;
                        }
                    } catch (e) {
                        errorEmitter.emit('permission-error', new FirestorePermissionError({
                            path: `properties/${governorate}/listings/${propId}`,
                            operation: 'get',
                        }));
                    }

                    return null;
                });

                const props = (await Promise.all(propertyPromises)).filter((p): p is Property => p !== null);
                setFavProperties(props);

            } catch (err: any) {
                console.error("An error occurred while fetching favorite properties:", err);
            } finally {
                setLoadingFavProps(false);
            }
        };

        fetchFavProperties();
    }, [firestore, currentUser, favorites, favLoading, id]);

    const sortedProperties = useMemo(() => {
        if (!currentUser) return [];
        const isOwner = currentUser.uid === id;
        if (isOwner) {
            const statusOrder: { [key: string]: number } = { 'pending': 1, 'rejected': 2, 'approved': 3, 'sold': 4 };
            return [...properties].sort((a, b) => {
                return (statusOrder[a.status] || 5) - (statusOrder[b.status] || 5);
            });
        }
        return properties;
    }, [properties, currentUser, id]);

    const rentalProperties = useMemo(() => {
        return sortedProperties.filter(p => p.for === 'Rent');
    }, [sortedProperties]);


    const handleDelete = (property: Property) => {
        if (!firestore || !property.governorate) return;

        const deletePropertyAndSubcollections = async () => {
            const propertyRef = doc(firestore, "properties", property.governorate, "listings", property.id);
            const bookingsRef = collection(propertyRef, 'bookings');

            try {
                const bookingsSnapshot = await getDocs(bookingsRef);
                if (!bookingsSnapshot.empty) {
                    const batch = writeBatch(firestore);
                    bookingsSnapshot.forEach(doc => {
                        batch.delete(doc.ref);
                    });
                    await batch.commit();
                }

                await deleteDoc(propertyRef);

                toast({
                    title: "Success",
                    description: "Property and its bookings have been deleted.",
                });
                setProperties(prev => prev.filter(p => p.id !== property.id));

            } catch (error) {
                console.error("Error deleting property:", error);
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: propertyRef.path,
                    operation: 'delete'
                }));
            }
        };

        deletePropertyAndSubcollections();
    };

    const handleMarkAsSold = async (property: Property) => {
        if (!firestore || !property.governorate) return;
        const propertyRef = doc(firestore, "properties", property.governorate, "listings", property.id);
        try {
            await updateDoc(propertyRef, { status: "sold" });
            toast({
                title: "Property Marked as Sold",
                description: "This property is now marked as sold and hidden from public view.",
            });
            setProperties(prev => prev.map(p => p.id === property.id ? { ...p, status: 'sold' } : p));
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: propertyRef.path,
                operation: 'update',
                requestResourceData: { status: 'sold' },
            }));
        }
    };


    const handleResendVerification = async () => {
        if (!currentUser) return;
        try {
            await sendEmailVerification(currentUser);
            toast({
                title: "Verification Email Sent",
                description: "Please check your inbox to verify your email address.",
            });
        } catch (error) {
            console.error("Error resending verification email:", error);
            toast({
                variant: "destructive",
                title: "Error",
                description: "Could not send verification email. Please try again later.",
            });
        }
    };

    const handleProfileUpdate = useCallback(async (data: Partial<UserProfile>) => {
        if (!firestore || !currentUser) return;
        const userRef = doc(firestore, 'users', currentUser.uid);
        try {
            await updateDoc(userRef, data);
            // Optimistically update the state.
            // Convert serverTimestamp sentinel to a client-side Timestamp for immediate UI feedback.
            const updatedData = { ...data };
            if (data.lastNameChangedAt) {
                updatedData.lastNameChangedAt = new Timestamp(Math.floor(Date.now() / 1000), 0);
            }
            setSellerProfile(prev => prev ? { ...prev, ...updatedData } as UserProfile : null);

        } catch (e) {
            console.error('Failed to update profile:', e);
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: userRef.path,
                operation: 'update',
                requestResourceData: data,
            }));
            throw e; // Re-throw to be caught by the dialog form
        }
    }, [firestore, currentUser]);


    const PropertyList = ({ items }: { items: Property[] }) => {
        if (!currentUser) return null;
        const isOwner = currentUser.uid === id;
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {items.map(property => {
                    const editUrl = property.governorate ? `/properties/edit/${encodeURIComponent(property.governorate)}/${property.id}` : '#';
                    const canBeSold = property.status === 'approved' && property.for === 'Sale';
                    const isSold = property.status === 'sold';
                    const isEditable = !isSold;

                    return (
                        isOwner ? (
                            <div key={`${property.governorate}_${property.id}`} className="relative group">
                                <PropertyCard property={property} />
                                {isEditable && (
                                    <div className="absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                        <Button variant="secondary" asChild><Link href={editUrl}>{tProfile('edit')}</Link></Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild><Button variant="destructive">{tProfile('delete')}</Button></AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>{tProfile('areYouSure')}</AlertDialogTitle>
                                                    <AlertDialogDescription>{tProfile('deleteWarning')}</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>{tProfile('cancel')}</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDelete(property)}>{tProfile('continue')}</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                        {canBeSold && (
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild><Button variant="default" className="bg-green-600 hover:bg-green-700">{tProfile('markAsSold')}</Button></AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>{tProfile('markAsSoldTitle')}</AlertDialogTitle>
                                                        <AlertDialogDescription>{tProfile('markAsSoldWarning')}</AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>{tProfile('cancel')}</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleMarkAsSold(property)} className="bg-green-600 hover:bg-green-700">{tProfile('confirm')}</AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <PropertyCard key={`${property.governorate}_${property.id}`} property={property} />
                        )
                    )
                })}
            </div>
        )
    };

    const EmptyState = ({ title, description, showButton = false }: { title: string, description: string, showButton?: boolean }) => (
        <div className="text-center py-16 border-2 border-dashed rounded-lg mt-8">
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="text-muted-foreground mt-2">{description}</p>
            {showButton && (
                <Button asChild className="mt-4">
                    <Link href="/properties/new">List a Property</Link>
                </Button>
            )}
        </div>
    );


    if (!sellerProfile || !currentUser) {
        // Should be handled by AuthGuard, but as a fallback
        return null;
    }

    const isOwner = currentUser.uid === id;
    const SelectedAvatar = sellerProfile.selectedAvatar ? sellerAvatars[sellerProfile.selectedAvatar] : null;

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {isOwner && emailVerified === false && (
                <Alert variant="destructive" className="mb-8">
                    <ShieldAlert className="h-4 w-4" />
                    <AlertTitle>Please Verify Your Email</AlertTitle>
                    <AlertDescription>
                        Your email address is not verified. Please check your inbox for the verification link. This helps secure your account.
                        <Button variant="link" className="p-0 h-auto ml-2" onClick={handleResendVerification}>
                            Resend verification email
                        </Button>
                    </AlertDescription>
                </Alert>
            )}
            <Card className="relative overflow-hidden mb-12 p-8 flex flex-col md:flex-row items-center gap-8 bg-secondary">
                <div className="absolute inset-0 bg-gradient-to-r from-background via-transparent to-background z-0"></div>
                <div
                    className="absolute inset-0 bg-no-repeat bg-right"
                    style={{
                        backgroundImage: 'radial-gradient(circle at 80% 50%, hsl(var(--primary) / 0.1), transparent 50%), radial-gradient(circle at 20% 50%, hsl(var(--primary) / 0.05), transparent 40%)',
                    }}
                ></div>
                <div
                    className="absolute inset-0 z-0"
                    style={{
                        backgroundImage: `
                    -webkit-gradient(linear, 0% 0%, 100% 100%, color-stop(0, hsl(var(--background))), color-stop(0.4, hsl(var(--secondary))), color-stop(0.6, hsl(var(--secondary))), color-stop(1, hsl(var(--background)))),
                    -webkit-gradient(linear, 0% 100%, 100% 0%, color-stop(0, hsl(var(--background))), color-stop(0.4, transparent), color-stop(0.6, transparent), color-stop(1, hsl(var(--background))))
                `,
                        backgroundSize: '100% 100%',
                        backgroundRepeat: 'no-repeat',
                    }}
                ></div>
                <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 w-full">
                    <Avatar className="h-32 w-32 border-4 border-background shadow-lg">
                        {SelectedAvatar ? (
                            <div className="flex h-full w-full items-center justify-center rounded-full bg-muted">
                                <SelectedAvatar className="h-16 w-16 text-muted-foreground" />
                            </div>
                        ) : (
                            <>
                                <AvatarImage src={sellerProfile.photoURL || undefined} alt={sellerProfile.firstName} />
                                <AvatarFallback className="text-4xl bg-muted">
                                    <Building className="w-12 h-12 text-muted-foreground" />
                                </AvatarFallback>
                            </>
                        )}
                    </Avatar>
                    <div className="text-center md:text-left">
                        <div className="flex items-center gap-2 justify-center md:justify-start">
                            <h1 className="text-4xl font-bold font-headline">{sellerProfile.firstName} {sellerProfile.lastName}</h1>
                            {isOwner && <EditProfileDialog sellerProfile={sellerProfile as UserProfile} onUpdate={handleProfileUpdate} />}
                        </div>
                        <p className="text-muted-foreground mt-2">{tProfile('sellerBadge')}</p>
                    </div>
                </div>
            </Card>

            {isOwner ? (
                <Tabs defaultValue="my-properties" className="w-full">
                    <div className="flex justify-between items-center mb-4">
                        <TabsList>
                            <TabsTrigger value="my-properties">{tProfile('myProperties')}</TabsTrigger>
                            <TabsTrigger value="my-bookings">{tProfile('myBookings')}</TabsTrigger>
                            <TabsTrigger value="my-favorites">{tProfile('myFavorites')}</TabsTrigger>
                        </TabsList>
                        <Button asChild>
                            <Link href="/properties/new">
                                <PlusCircle className="mr-2 h-4 w-4" /> {tProfile('addNewProperty')}
                            </Link>
                        </Button>
                    </div>
                    <TabsContent value="my-properties">
                        {sortedProperties.length > 0 ? (
                            <PropertyList items={sortedProperties} />
                        ) : (
                            <EmptyState
                                title="You haven't listed any properties yet."
                                description="Start by adding your first property to reach thousands of potential buyers."
                                showButton
                            />
                        )}
                    </TabsContent>
                    <TabsContent value="my-bookings">
                        <Card>
                            <CardHeader>
                                <CardTitle>{tProfile('manageBookings')}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                {rentalProperties.length > 0 ? (
                                    <Accordion type="single" collapsible className="w-full">
                                        {rentalProperties.map(prop => (
                                            <AccordionItem key={prop.id} value={prop.id}>
                                                <AccordionTrigger>
                                                    <div className="flex items-center gap-4">
                                                        <Calendar className="h-5 w-5 text-primary" />
                                                        <span className="font-semibold">{prop.title}</span>
                                                    </div>
                                                </AccordionTrigger>
                                                <AccordionContent>
                                                    <BookingsList property={prop} rentalMargins={rentalMargins} />
                                                </AccordionContent>
                                            </AccordionItem>
                                        ))}
                                    </Accordion>
                                ) : (
                                    <p className="text-center text-muted-foreground py-8">You have no properties listed for rent.</p>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                    <TabsContent value="my-favorites">
                        {loadingFavProps ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-96" />)}
                            </div>
                        ) : favProperties.length > 0 ? (
                            <PropertyList items={favProperties} />
                        ) : (
                            <EmptyState
                                title="You have no favorite properties yet."
                                description="Start exploring and click the heart icon to save properties you love."
                            />
                        )}
                    </TabsContent>
                </Tabs>
            ) : (
                <>
                    <h2 className="text-3xl font-bold font-headline mb-8">
                        Properties by {sellerProfile.firstName}
                    </h2>
                    {sortedProperties.length > 0 ? (
                        <PropertyList items={sortedProperties} />
                    ) : (
                        <EmptyState
                            title={`${sellerProfile.firstName} has no properties listed yet.`}
                            description="Check back later for new listings!"
                        />
                    )}
                </>
            )}

        </div>
    );
}
