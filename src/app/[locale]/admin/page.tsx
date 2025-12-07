
'use client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, Building, ShieldCheck, Check, X, CreditCard, Banknote, Landmark, MoreHorizontal, UserX, KeyRound, Trash2, MessageSquare, ShieldAlert, Undo2, FileWarning, Wallet, Percent, Save, Pencil, CheckCircle, Star, Filter, CalendarDays, Hourglass, Globe, UserCheck, Wifi, WifiOff, CalendarCheck, Sparkles, ChevronDown } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth, useUser, useFirestore, useDoc, useDatabase } from "@/firebase";
import { collection, doc, query, updateDoc, getDocs, orderBy, where, writeBatch, getDoc, deleteDoc, collectionGroup, setDoc, Timestamp, serverTimestamp, addDoc, onSnapshot } from "firebase/firestore";
import type { Property, UserProfile, Payment, Booking, Chat, RentalMargins, FeatureRequest, FeaturePricing } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { Loader2 } from "lucide-react";
import { FirestorePermissionError } from "@/firebase/errors";
import { errorEmitter } from "@/firebase/error-emitter";
import { cities } from "@/lib/data";
import { format, formatDistanceToNow, differenceInDays, differenceInCalendarMonths } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import { sendPasswordResetEmail } from "firebase/auth";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TooltipContent } from "@radix-ui/react-tooltip";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ref, onValue } from 'firebase/database';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type EnrichedPayment = Payment & { booking?: Booking, property?: Property };
type EnrichedBooking = Booking & { property?: Property };
const governorates = [...new Set(cities.map(c => c.governorate))];

const rentalMarginsSchema = z.object({
    hourly: z.coerce.number().min(0).max(100),
    daily: z.coerce.number().min(0).max(100),
    weekly: z.coerce.number().min(0).max(100),
    monthly: z.coerce.number().min(0).max(100),
    semiAnnually: z.coerce.number().min(0).max(100),
    yearly: z.coerce.number().min(0).max(100),
});

const featurePricingSchema = z.object({
    priceFor1Day: z.coerce.number().min(0),
    priceFor7Days: z.coerce.number().min(0),
    priceFor30Days: z.coerce.number().min(0),
});

// Presence Types
interface UserStatus {
    state: 'online' | 'offline';
    last_changed: number;
    name: string;
    role: 'buyer' | 'seller' | 'admin';
}

function RejectPropertyDialog({ onConfirm }: { onConfirm: (reason: string) => void }) {
    const [reason, setReason] = useState('');
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant="destructive" size="sm"><X className="mr-2 h-4 w-4"/> Reject</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Reject Property</DialogTitle>
                    <DialogDescription>
                        Provide a reason for rejecting this property. This will be shown to the seller.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <Label htmlFor="rejection-reason" className="sr-only">Rejection Reason</Label>
                    <Textarea 
                        id="rejection-reason" 
                        value={reason} 
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="e.g., Images are not clear, description is missing details, etc."
                    />
                </div>
                <DialogFooter>
                    <Button variant="ghost">Cancel</Button>
                    <Button variant="destructive" onClick={() => onConfirm(reason)} disabled={!reason.trim()}>
                        Confirm Rejection
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function RentalMarginsForm() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const marginsRef = useMemo(() => firestore ? doc(firestore, 'settings', 'rentalMargins') : null, [firestore]);
    const { data: margins, loading: marginsLoading } = useDoc(marginsRef);

    const form = useForm<z.infer<typeof rentalMarginsSchema>>({
        resolver: zodResolver(rentalMarginsSchema),
        defaultValues: {
            hourly: 15,
            daily: 12,
            weekly: 10,
            monthly: 8,
            semiAnnually: 7,
            yearly: 5,
        }
    });

    useEffect(() => {
        if (margins) {
            form.reset(margins as RentalMargins);
        }
    }, [margins, form]);

    const onSubmit: SubmitHandler<RentalMargins> = async (data) => {
        if (!marginsRef) return;
        try {
            await setDoc(marginsRef, data, { merge: true });
            toast({ title: 'Success', description: 'Rental margins have been updated.' });
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: marginsRef.path,
                operation: 'update',
                requestResourceData: data,
            }));
        }
    };
    
    if (marginsLoading) {
        return <Loader2 className="mx-auto h-8 w-8 animate-spin" />;
    }

    return (
         <Card>
            <CardHeader>
                <CardTitle>Rental Profit Margins</CardTitle>
                <CardDescription>Set the percentage service fee for different rental periods. This is the cut the platform takes.</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                             <FormField
                                control={form.control}
                                name="hourly"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Hourly (Day Use)</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input type="number" {...field} className="pl-3 pr-8" />
                                                <Percent className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="daily"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Daily</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input type="number" {...field} className="pl-3 pr-8" />
                                                <Percent className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                             <FormField
                                control={form.control}
                                name="weekly"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Weekly</FormLabel>
                                        <FormControl>
                                             <div className="relative">
                                                <Input type="number" {...field} className="pl-3 pr-8" />
                                                <Percent className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="monthly"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Monthly</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input type="number" {...field} className="pl-3 pr-8" />
                                                <Percent className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="semiAnnually"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Semi-Annually</FormLabel>
                                        <FormControl>
                                             <div className="relative">
                                                <Input type="number" {...field} className="pl-3 pr-8" />
                                                <Percent className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="yearly"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Yearly</FormLabel>
                                        <FormControl>
                                             <div className="relative">
                                                <Input type="number" {...field} className="pl-3 pr-8" />
                                                <Percent className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                         <Button type="submit" disabled={form.formState.isSubmitting}>
                            {form.formState.isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : <><Save className="mr-2 h-4 w-4" />Save Margins</>}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    )
}

function FeaturePricingForm() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const pricingRef = useMemo(() => firestore ? doc(firestore, 'settings', 'featurePricing') : null, [firestore]);
    const { data: pricing, loading: pricingLoading } = useDoc(pricingRef);

    const form = useForm<z.infer<typeof featurePricingSchema>>({
        resolver: zodResolver(featurePricingSchema),
        defaultValues: {
            priceFor1Day: 3,
            priceFor7Days: 18,
            priceFor30Days: 60,
        }
    });

    useEffect(() => {
        if (pricing) {
            form.reset(pricing as FeaturePricing);
        }
    }, [pricing, form]);

    const onSubmit: SubmitHandler<FeaturePricing> = async (data) => {
        if (!pricingRef) return;
        try {
            await setDoc(pricingRef, data, { merge: true });
            toast({ title: 'Success', description: 'Feature pricing has been updated.' });
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: pricingRef.path,
                operation: 'update',
                requestResourceData: data,
            }));
        }
    };
    
    if (pricingLoading) {
        return <Loader2 className="mx-auto h-8 w-8 animate-spin" />;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Feature Pricing</CardTitle>
                <CardDescription>Set the price in USD for different property feature durations.</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <FormField
                                control={form.control}
                                name="priceFor1Day"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Price for 1 Day</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                                                <Input type="number" {...field} className="pl-6" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="priceFor7Days"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Price for 7 Days</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                                                <Input type="number" {...field} className="pl-6" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="priceFor30Days"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Price for 30 Days</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                                                <Input type="number" {...field} className="pl-6" />
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <Button type="submit" disabled={form.formState.isSubmitting}>
                            {form.formState.isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : <><Save className="mr-2 h-4 w-4" />Save Prices</>}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}

function RejectFeatureRequestDialog({ request, onConfirm }: { request: FeatureRequest, onConfirm: (reason: string) => void }) {
    const [reason, setReason] = useState('');
    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button size="sm" variant="destructive"><X className="mr-2 h-4 w-4" /> Reject</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Reject Feature Request & Notify Seller</DialogTitle>
                    <DialogDescription>Please provide a reason for rejecting this request. This will be sent as a message to the seller.</DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <Label htmlFor="rejection-reason" className="sr-only">Rejection Reason</Label>
                    <Textarea id="rejection-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g., Transaction code is invalid." />
                </div>
                <DialogFooter>
                    <Button variant="ghost">Cancel</Button>
                    <Button variant="destructive" onClick={() => onConfirm(reason)} disabled={!reason.trim()}>Confirm Rejection</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function AdminPage() {
    const { user, userProfile } = useUser();
    const firestore = useFirestore();
    const database = useDatabase();
    const auth = useAuth();
    const { toast } = useToast();

    // Data states
    const [allProperties, setAllProperties] = useState<Property[]>([]);
    const [allPayments, setAllPayments] = useState<EnrichedPayment[]>([]);
    const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
    const [allChats, setAllChats] = useState<Chat[]>([]);
    const [cancellationRequests, setCancellationRequests] = useState<Booking[]>([]);
    const [featureRequests, setFeatureRequests] = useState<FeatureRequest[]>([]);
    const [allBookings, setAllBookings] = useState<Booking[]>([]);
    
    // Summary Counts
    const [totalUsersCount, setTotalUsersCount] = useState(0);
    const [totalBookingsCount, setTotalBookingsCount] = useState(0);
    const [pendingListingsCount, setPendingListingsCount] = useState(0);
    const [pendingPaymentsCount, setPendingPaymentsCount] = useState(0);
    const [pendingFeatureRequestsCount, setPendingFeatureRequestsCount] = useState(0);


    // Loading states
    const [dataLoading, setDataLoading] = useState(false);

    // Active Tab
    const [activeTab, setActiveTab] = useState("online-users");

    // Presence State
    const [onlineUsers, setOnlineUsers] = useState<Record<string, UserStatus>>({});

    // Search and filter states
    const [userSearchTerm, setUserSearchTerm] = useState('');
    const [propertySearchTerm, setPropertySearchTerm] = useState('');
    const [chatSearchTerm, setChatSearchTerm] = useState('');
    const [paymentSearchTerm, setPaymentSearchTerm] = useState('');
    const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
    const [bookingSearchTerm, setBookingSearchTerm] = useState('');
    const [bookingStatusFilter, setBookingStatusFilter] = useState('all');

    // Fetch online users from Realtime Database (lightweight, always on)
    useEffect(() => {
        if (!database) return;
        const statusRef = ref(database, 'status');
        const unsubscribe = onValue(statusRef, (snapshot) => {
            const statuses = snapshot.val() || {};
            setOnlineUsers(statuses);
        });
        return () => unsubscribe();
    }, [database]);

    // Fetch summary counts (lightweight, always on)
     useEffect(() => {
        if (!firestore) return;

        const cleanupFunctions: (() => void)[] = [];

        // Total Users
        const usersQuery = query(collection(firestore, 'users'));
        cleanupFunctions.push(onSnapshot(usersQuery, snapshot => setTotalUsersCount(snapshot.size)));
        
        // Total Bookings
        const bookingsQuery = query(collectionGroup(firestore, 'bookings'));
        cleanupFunctions.push(onSnapshot(bookingsQuery, snapshot => setTotalBookingsCount(snapshot.size)));

        // Pending Listings
        const pendingListingsQuery = query(collectionGroup(firestore, 'listings'), where('status', '==', 'pending'));
        cleanupFunctions.push(onSnapshot(pendingListingsQuery, snapshot => setPendingListingsCount(snapshot.size)));

        // Pending Payments
        const pendingPaymentsQuery = query(collection(firestore, 'payments'), where('status', '==', 'pending'));
        cleanupFunctions.push(onSnapshot(pendingPaymentsQuery, snapshot => setPendingPaymentsCount(snapshot.size)));
        
        // Pending Feature Requests
        const pendingFeaturesQuery = query(collection(firestore, 'featureRequests'), where('status', '==', 'pending'));
        cleanupFunctions.push(onSnapshot(pendingFeaturesQuery, snapshot => setPendingFeatureRequestsCount(snapshot.size)));


        return () => cleanupFunctions.forEach(fn => fn());
    }, [firestore]);


    // Selective data fetching based on active tab
    useEffect(() => {
        if (!firestore || !user || !userProfile) return;

        const fetchAllUsers = async () => {
            setDataLoading(true);
            try {
                const usersQuery = query(collection(firestore, 'users'), orderBy('createdAt', 'desc'));
                const usersSnap = await getDocs(usersQuery);
                const usersList = usersSnap.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
                setAllUsers(usersList);
            } catch (error) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: '/users', operation: 'list' })); }
            finally { setDataLoading(false); }
        };

        const fetchAllProperties = async () => {
             setDataLoading(true);
            const allProps: Property[] = [];
            try {
                // Correct way for admin to fetch all properties, respecting broad rules
                const queries = governorates.map(gov => {
                    const listingsColRef = collection(firestore, 'properties', gov, 'listings');
                    return getDocs(query(listingsColRef, orderBy('createdAt', 'desc')));
                });

                const querySnapshots = await Promise.all(queries);

                querySnapshots.forEach(snapshot => {
                    snapshot.forEach(doc => {
                        const governorate = doc.ref.parent.parent!.id;
                        allProps.push({ id: doc.id, governorate, ...doc.data() } as Property);
                    });
                });

                setAllProperties(allProps.sort((a, b) => (b.createdAt as Timestamp).toMillis() - (a.createdAt as Timestamp).toMillis()));
            } catch (error: any) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: '/properties/{governorate}/listings', operation: 'list' })); }
            finally { setDataLoading(false); }
        };

        const fetchAllPayments = async () => {
            setDataLoading(true);
            try {
                const paymentsQuery = query(collection(firestore, 'payments'), orderBy('createdAt', 'desc'));
                const querySnapshot = await getDocs(paymentsQuery);
                
                const paymentPromises = querySnapshot.docs.map(async (paymentDoc) => {
                    const payment = { id: paymentDoc.id, ...paymentDoc.data() } as Payment;
                    let enrichedPayment: EnrichedPayment = payment;

                    if (payment.bookingId && payment.propertyId && payment.governorate) {
                        try {
                            const bookingRef = doc(firestore, `properties/${payment.governorate}/listings/${payment.propertyId}/bookings/${payment.bookingId}`);
                            const propertyRef = doc(firestore, `properties/${payment.governorate}/listings/${payment.propertyId}`);
                            const [bookingSnap, propertySnap] = await Promise.all([getDoc(bookingRef), getDoc(propertyRef)]);
                            if (bookingSnap.exists()) enrichedPayment.booking = bookingSnap.data() as Booking;
                            if(propertySnap.exists()) enrichedPayment.property = propertySnap.data() as Property;
                        } catch (e) { console.error(`Failed to fetch details for payment ${payment.id}`, e); }
                    }
                    return enrichedPayment;
                });
                const resolvedPayments = (await Promise.all(paymentPromises)).filter((p): p is EnrichedPayment => !!p);
                setAllPayments(resolvedPayments);
            } catch (error: any) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: '/payments', operation: 'list' }));} 
            finally { setDataLoading(false); }
        };
        
         const fetchAllBookings = async () => {
            setDataLoading(true);
            try {
                const q = query(collectionGroup(firestore, 'bookings'), orderBy('createdAt', 'desc'));
                const querySnapshot = await getDocs(q);
                const bookingsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Booking));
                setAllBookings(bookingsList);
            } catch (error) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'bookings collection group', operation: 'list' })); }
            finally { setDataLoading(false); }
        };
        
        const fetchAllChats = async () => {
             setDataLoading(true);
            try {
                const q = query(collection(firestore, 'chats'), orderBy('updatedAt', 'desc'));
                const querySnapshot = await getDocs(q);
                const chatsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
                setAllChats(chatsList);
            } catch (error: any) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: '/chats', operation: 'list' })); }
            finally { setDataLoading(false); }
        };


        let unsubscribe: (() => void) | null = null;
        if (activeTab === 'users') fetchAllUsers();
        if (activeTab === 'all-listings' || activeTab === 'pending-listings') fetchAllProperties();
        if (activeTab === 'all-payments') fetchAllPayments();
        if (activeTab === 'all-bookings') fetchAllBookings();
        if (activeTab === 'chats') fetchAllChats();
        
        if (activeTab === 'feature-requests') {
            setDataLoading(true);
            const q = query(collection(firestore, 'featureRequests'), orderBy('createdAt', 'desc'));
            unsubscribe = onSnapshot(q, (snap) => {
                setFeatureRequests(snap.docs.map(d => ({ id: d.id, ...d.data() } as FeatureRequest)));
                setDataLoading(false);
            }, (err) => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({ path: '/featureRequests', operation: 'list'}));
                setDataLoading(false);
            });
        }
        
        if (activeTab === 'cancellations') {
            setDataLoading(true);
            const q = query(collectionGroup(firestore, 'bookings'), where('status', '==', 'cancellation-requested'));
             unsubscribe = onSnapshot(q, (snap) => {
                setCancellationRequests(snap.docs.map(d => ({ id: d.id, ...d.data() } as Booking)));
                setDataLoading(false);
            }, (err) => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'bookings collection group', operation: 'list' }));
                setDataLoading(false);
            });
        }


        return () => {
            if (unsubscribe) unsubscribe();
        };

    }, [firestore, user, userProfile, activeTab]);

    const onlineRegisteredUsers = Object.values(onlineUsers).filter(u => u.state === 'online' && u.name);
    const totalGuests = Object.values(onlineUsers).filter(u => u.state === 'online' && !u.name).length;
    
    // --- Handlers ---
    const handlePropertyApproval = (property: Property) => {
        if (!firestore) return;
        const propertyRef = doc(firestore, 'properties', property.governorate, 'listings', property.id);
        updateDoc(propertyRef, { status: 'approved' })
            .then(() => {
                toast({ title: 'Success!', description: `Property has been approved.` });
                setAllProperties(prev => prev.map(p => p.id === property.id ? { ...p, status: 'approved' } : p));
            })
            .catch(() => errorEmitter.emit('permission-error', new FirestorePermissionError({ path: propertyRef.path, operation: 'update', requestResourceData: { status: 'approved' } })));
    };
    
    const handlePropertyRejection = (property: Property, reason: string) => {
        if (!firestore) return;
        const cityData = cities.find(c => c.name.toLowerCase() === property.city.toLowerCase());
        if (!cityData || !property.id) return;
        
        const propertyRef = doc(firestore, 'properties', cityData.governorate, 'listings', property.id);
        const updateData = { status: 'rejected', rejectionReason: reason };
    
        updateDoc(propertyRef, updateData)
            .then(() => {
                toast({ title: 'Property Rejected', description: `The property has been marked as rejected.` });
                setAllProperties(prev => prev.map(p => p.id === property.id ? { ...p, status: 'rejected', rejectionReason: reason } : p));
            })
            .catch(() => errorEmitter.emit('permission-error', new FirestorePermissionError({ path: propertyRef.path, operation: 'update', requestResourceData: updateData })));
    };

    const handlePropertyDelete = async (property: Property) => {
        if (!firestore || !property.governorate || !property.id) return;
        const propertyRef = doc(firestore, "properties", property.governorate, "listings", property.id);
        const bookingsRef = collection(propertyRef, 'bookings');
        try {
            const bookingsSnapshot = await getDocs(bookingsRef);
            const batch = writeBatch(firestore);
            bookingsSnapshot.forEach(doc => batch.delete(doc.ref));
            batch.delete(propertyRef);
            await batch.commit();
            toast({ title: "Success", description: "Property and its bookings have been deleted." });
            setAllProperties(prev => prev.filter(p => p.id !== property.id));
        } catch (error) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: propertyRef.path, operation: 'delete' })); }
    };

    const handlePaymentStatus = async (payment: Payment, decision: 'approve' | 'reject') => {
        if (!firestore || !payment.id || !payment.bookingId || !payment.governorate || !payment.propertyId) return;
        const paymentStatus = decision === 'approve' ? 'paid' : 'failed';
        const bookingStatus = decision === 'approve' ? 'approved' : 'cancelled';
        try {
            const batch = writeBatch(firestore);
            const paymentRef = doc(firestore, 'payments', payment.id);
            batch.update(paymentRef, { status: paymentStatus });
            const bookingDocRef = doc(firestore, `properties/${payment.governorate}/listings/${payment.propertyId}/bookings/${payment.bookingId}`);
            batch.update(bookingDocRef, { status: bookingStatus });
            await batch.commit();
            toast({ title: `Payment ${decision === 'approve' ? 'Approved' : 'Rejected'}`, description: `Booking has been ${bookingStatus}.` });
             setAllPayments(prev => prev.map(p => p.id === payment.id ? { ...p, status: paymentStatus } : p));
        } catch (error) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: `/payments/${payment.id} or its corresponding booking`, operation: 'update'})); }
    };
    
    const handleCancellationRequest = async (booking: Booking, decision: 'approve' | 'reject') => {
        if (!firestore) return;
        const bookingRef = doc(firestore, 'properties', booking.governorate, 'listings', booking.propertyId, 'bookings', booking.id);
        const newBookingStatus = decision === 'approve' ? 'cancelled' : 'approved';
        try {
            const batch = writeBatch(firestore);
            batch.update(bookingRef, { status: newBookingStatus });
            if (decision === 'approve') {
                const paymentsQuery = query(collection(firestore, 'payments'), where('bookingId', '==', booking.id), where('userId', '==', booking.buyerId), where('status', '==', 'paid'));
                const paymentSnapshot = await getDocs(paymentsQuery);
                if (!paymentSnapshot.empty) {
                    batch.update(paymentSnapshot.docs[0].ref, { status: 'refund' });
                }
            }
            await batch.commit();
            toast({ title: 'Request Processed', description: `Booking cancellation has been ${decision === 'approve' ? 'approved' : 'rejected'}.` });
            setCancellationRequests(prev => prev.filter(req => req.id !== booking.id));
        } catch (error) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: bookingRef.path, operation: 'update' })); }
    };
    
     const handleFeatureRequest = async (request: FeatureRequest, decision: 'approve' | 'reject', reason?: string) => {
        if (!firestore || !user || !userProfile || !request.governorate || !request.propertyId) return;
        const requestRef = doc(firestore, 'featureRequests', request.id);
        const propertyRef = doc(firestore, 'properties', request.governorate, 'listings', request.propertyId);
        try {
            const batch = writeBatch(firestore);
            if (decision === 'approve') {
                const featuredUntil = Timestamp.fromMillis(Date.now() + request.durationDays * 24 * 60 * 60 * 1000);
                batch.update(propertyRef, { isFeatured: true, featuredUntil });
                batch.update(requestRef, { status: 'approved', processedAt: serverTimestamp() });
            } else {
                batch.update(requestRef, { status: 'rejected', rejectionReason: reason || 'Payment not confirmed.', processedAt: serverTimestamp() });
                const chatId = [user.uid, request.userId].sort().join('_') + `_feature_rejection_${request.id}`;
                const chatRef = doc(firestore, 'chats', chatId);
                const sellerProfileSnap = await getDoc(doc(firestore, 'users', request.userId));
                if (sellerProfileSnap.exists()) {
                    const sellerData = sellerProfileSnap.data();
                    const newChatData = {
                        propertyId: request.propertyId, propertyTitle: `Regarding Feature Request for: ${request.propertyTitle}`, propertyImage: '', participantIds: [user.uid, request.userId],
                        participants: { [user.uid]: { uid: user.uid, name: `${userProfile.firstName} ${userProfile.lastName} (Admin)`, avatar: userProfile.photoURL || '' }, [request.userId]: { uid: request.userId, name: `${sellerData.firstName} ${sellerData.lastName}`, avatar: sellerData.photoURL || '' } },
                        unreadCounts: { [user.uid]: 0, [request.userId]: 1 }, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), lastMessage: { text: reason, senderId: user.uid, timestamp: serverTimestamp() }
                    };
                    batch.set(chatRef, newChatData);
                    const messagesColRef = collection(firestore, 'chats', chatId, 'messages');
                    batch.set(doc(messagesColRef), { senderId: user.uid, text: reason, timestamp: serverTimestamp() });
                }
            }
            await batch.commit();
            toast({ title: 'Success', description: `Feature request has been ${decision}d.` });
        } catch (error) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: `featureRequests/${request.id} or related documents`, operation: 'write' })); }
    };
    
    const handleBlockUser = async (targetUser: UserProfile, block: boolean) => {
        if (!firestore) return;
        const userRef = doc(firestore, 'users', targetUser.uid);
        try {
            await updateDoc(userRef, { disabled: block });
            toast({ title: 'Success', description: `User ${targetUser.firstName} has been ${block ? 'blocked' : 'unblocked'}.` });
            setAllUsers(prev => prev.map(u => u.uid === targetUser.uid ? { ...u, disabled: block } : u));
        } catch (error) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: userRef.path, operation: 'update', requestResourceData: { disabled: block } })); }
    };

    const handleDeleteUser = async (targetUser: UserProfile) => {
        if (!firestore) return;
        const batch = writeBatch(firestore);
        try {
            if (targetUser.role === 'seller') {
                const queries = governorates.map(gov => getDocs(query(collection(firestore, 'properties', gov, 'listings'), where('seller.uid', '==', targetUser.uid))));
                const querySnapshots = await Promise.all(queries);
                for (const snapshot of querySnapshots) {
                    for (const propertyDoc of snapshot.docs) {
                        const bookingsSnapshot = await getDocs(collection(propertyDoc.ref, 'bookings'));
                        bookingsSnapshot.forEach(bookingDoc => batch.delete(bookingDoc.ref));
                        batch.delete(propertyDoc.ref);
                    }
                }
            }
            batch.delete(doc(firestore, 'users', targetUser.uid));
            await batch.commit();
            toast({ title: 'User Deleted', description: `User ${targetUser.firstName} and all their data have been removed. Their Auth account still exists.` });
            setAllUsers(prev => prev.filter(u => u.uid !== targetUser.uid));
        } catch (error) { errorEmitter.emit('permission-error', new FirestorePermissionError({ path: `data for user ${targetUser.uid}`, operation: 'delete' })); }
    };

    const handleSendPasswordReset = async (email: string | null | undefined) => {
        if (!auth || !email) return;
        try {
            await sendPasswordResetEmail(auth, email);
            toast({ title: 'Password Reset Email Sent', description: `An email has been sent to ${email}.` });
        } catch (error) { toast({ variant: 'destructive', title: 'Failed to Send Email' }); }
    };
    
    // --- Memoized Filters ---
    const pendingProperties = useMemo(() => allProperties.filter(p => p.status === 'pending'), [allProperties]);
    const filteredUsers = useMemo(() => allUsers.filter(user => userSearchTerm ? `${user.firstName} ${user.lastName} ${user.email}`.toLowerCase().includes(userSearchTerm.toLowerCase()) : true), [allUsers, userSearchTerm]);
    const filteredProperties = useMemo(() => allProperties.filter(prop => propertySearchTerm ? `${prop.title} ${prop.seller.name} ${prop.city}`.toLowerCase().includes(propertySearchTerm.toLowerCase()) : true), [allProperties, propertySearchTerm]);
    const filteredChats = useMemo(() => allChats.filter(chat => chatSearchTerm ? `${chat.propertyTitle} ${Object.values(chat.participants).map(p => p.name).join(' ')}`.toLowerCase().includes(chatSearchTerm.toLowerCase()) : true), [allChats, chatSearchTerm]);
    const filteredPayments = useMemo(() => allPayments.filter(p => (paymentStatusFilter === 'all' || p.status === paymentStatusFilter) && (paymentSearchTerm ? `${p.booking?.buyerName} ${p.propertyTitle} ${p.transactionCode}`.toLowerCase().includes(paymentSearchTerm.toLowerCase()) : true)), [allPayments, paymentSearchTerm, paymentStatusFilter]);
    const filteredBookings = useMemo(() => allBookings.filter(b => (bookingStatusFilter === 'all' || b.status === bookingStatusFilter) && (bookingSearchTerm ? `${b.buyerName} ${b.propertyTitle}`.toLowerCase().includes(bookingSearchTerm.toLowerCase()) : true)), [allBookings, bookingSearchTerm, bookingStatusFilter]);


    const statusBadgeMap: Record<string, string> = {
        approved: "bg-green-500", pending: "bg-amber-500", rejected: "bg-red-500", sold: "bg-gray-500", archived: "bg-blue-500",
        paid: "bg-green-500", failed: "bg-red-500", refund: "bg-blue-500", completed: "bg-blue-500", cancelled: "bg-red-500", 'cancellation-requested': "bg-orange-500",
    };

    const TABS = [
        { value: "online-users", label: "Online Users", count: Object.keys(onlineUsers).length, icon: Globe },
        { value: "all-payments", label: "Payments", count: pendingPaymentsCount, icon: CreditCard },
        { value: "all-bookings", label: "Bookings", icon: CalendarCheck },
        { value: "feature-requests", label: "Feature Requests", count: pendingFeatureRequestsCount, icon: Sparkles },
        { value: "pending-listings", label: "Pending Listings", count: pendingListingsCount, icon: Hourglass },
        { value: "all-listings", label: "All Listings", icon: Building },
        { value: "cancellations", label: "Cancellations", count: cancellationRequests.length, icon: FileWarning },
        { value: "users", label: "Users", icon: Users },
        { value: "chats", label: "Chats", icon: MessageSquare },
        { value: "settings", label: "Settings", icon: ShieldCheck }
    ];
    
    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            <h1 className="text-3xl font-bold font-headline">Admin Dashboard</h1>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Online Now</CardTitle><Globe className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{Object.values(onlineUsers).filter(u => u.state === 'online').length}</div><p className="text-xs text-muted-foreground">{onlineRegisteredUsers.length} users, {totalGuests} guests</p></CardContent></Card>
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Total Users</CardTitle><Users className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{totalUsersCount}</div></CardContent></Card>
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Total Bookings</CardTitle><CalendarCheck className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{totalBookingsCount}</div></CardContent></Card>
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Pending Listings</CardTitle><Building className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{pendingListingsCount}</div></CardContent></Card>
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Pending Payments</CardTitle><CreditCard className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{pendingPaymentsCount}</div></CardContent></Card>
                <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Feature Requests</CardTitle><Sparkles className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{pendingFeatureRequestsCount}</div></CardContent></Card>
            </div>
            
            <Tabs defaultValue="online-users" value={activeTab} onValueChange={setActiveTab}>
                <div className="md:hidden mb-4">
                    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" className="w-full justify-between"><span>{TABS.find(tab => tab.value === activeTab)?.label}</span><ChevronDown /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[--radix-dropdown-menu-trigger-width]">
                            <DropdownMenuRadioGroup value={activeTab} onValueChange={setActiveTab}>
                                {TABS.map(tab => <DropdownMenuRadioItem key={tab.value} value={tab.value} className="flex justify-between">{tab.label}{tab.count !== undefined && <Badge variant={tab.count > 0 ? "default" : "secondary"} className="ml-2">{tab.count}</Badge>}</DropdownMenuRadioItem>)}
                            </DropdownMenuRadioGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <TabsList className="hidden md:flex flex-wrap h-auto justify-start">
                    {TABS.map(tab => (
                        <TabsTrigger key={tab.value} value={tab.value}>
                            {tab.label}
                            {tab.count !== undefined && tab.count > 0 && <Badge variant="default" className="ml-2">{tab.count}</Badge>}
                        </TabsTrigger>
                    ))}
                </TabsList>
                
                <TabsContent value="online-users">
                     <Card><CardHeader><CardTitle>Online Users</CardTitle><CardDescription>Users and guests currently active on the platform.</CardDescription></CardHeader>
                        <CardContent>
                            <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Last Seen</TableHead></TableRow></TableHeader>
                                <TableBody>
                                     {Object.entries(onlineUsers).filter(([,status]) => status.state === 'online').length > 0 ? (Object.entries(onlineUsers).filter(([,status]) => status.state === 'online').map(([uid, status]) => (
                                        <TableRow key={uid}>
                                            <TableCell><div className="flex items-center gap-2">{status.name ? <Avatar className="h-8 w-8"><AvatarFallback>{status.name.charAt(0)}</AvatarFallback></Avatar> : <Avatar className="h-8 w-8 bg-gray-200"><UserCheck className="h-4 w-4 text-gray-500 m-auto"/></Avatar>}<span>{status.name || 'Guest'}</span></div></TableCell>
                                            <TableCell><Badge variant={status.role === 'admin' ? 'destructive' : (status.name ? 'secondary' : 'outline')}>{status.role || 'guest'}</Badge></TableCell>
                                            <TableCell><Badge variant={status.state === 'online' ? 'default' : 'outline'} className='bg-green-500 hover:bg-green-500 text-white'><Wifi className="mr-2"/>Online</Badge></TableCell>
                                            <TableCell>{formatDistanceToNow(new Date(status.last_changed), { addSuffix: true })}</TableCell>
                                        </TableRow>
                                    ))) : <TableRow><TableCell colSpan={4} className="text-center">No users online.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="all-payments">
                     <Card><CardHeader><CardTitle>All Payments</CardTitle><CardDescription>Review and manage all payment transactions.</CardDescription>
                             <div className="pt-4 flex items-center gap-4"><Input placeholder="Search by customer, property, or code..." value={paymentSearchTerm} onChange={(e) => setPaymentSearchTerm(e.target.value)} />
                                <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline"><Filter className="mr-2 h-4 w-4" /> Filter Status</Button></DropdownMenuTrigger>
                                    <DropdownMenuContent><DropdownMenuLabel>Filter by Status</DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => setPaymentStatusFilter('all')}>All</DropdownMenuItem><DropdownMenuItem onSelect={() => setPaymentStatusFilter('pending')}>Pending</DropdownMenuItem><DropdownMenuItem onSelect={() => setPaymentStatusFilter('paid')}>Paid</DropdownMenuItem><DropdownMenuItem onSelect={() => setPaymentStatusFilter('failed')}>Failed</DropdownMenuItem><DropdownMenuItem onSelect={() => setPaymentStatusFilter('refund')}>Refund</DropdownMenuItem></DropdownMenuContent>
                                </DropdownMenu>
                             </div>
                        </CardHeader>
                        <CardContent>
                            <Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Customer</TableHead><TableHead>Property</TableHead><TableHead>Amount</TableHead><TableHead>Payment</TableHead><TableHead>Code</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {dataLoading ? <TableRow><TableCell colSpan={8} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                                    : filteredPayments.length > 0 ? filteredPayments.map(payment => (
                                        <TableRow key={payment.id}>
                                            <TableCell>{payment.createdAt ? format(payment.createdAt.toDate(), 'dd MMM, yyyy') : 'N/A'}</TableCell><TableCell>{payment.booking?.buyerName || 'N/A'}</TableCell><TableCell>{payment.propertyTitle || 'N/A'}</TableCell>
                                            <TableCell>{new Intl.NumberFormat().format(payment.amount)} {payment.currency}</TableCell><TableCell>{payment.method}</TableCell><TableCell className="font-mono">{payment.transactionCode}</TableCell>
                                            <TableCell><Badge variant={statusBadgeMap[payment.status] ? 'default' : 'secondary'} className={statusBadgeMap[payment.status] || ''}>{payment.status}</Badge></TableCell>
                                            <TableCell className="text-right space-x-2">{payment.status === 'pending' && (<><Button size="sm" variant="outline" className="text-green-600 border-green-400 hover:bg-green-50" onClick={() => handlePaymentStatus(payment, 'approve')}><Check className="mr-2 h-4 w-4" /> Approve</Button><Button size="sm" variant="destructive" onClick={() => handlePaymentStatus(payment, 'reject')}><X className="mr-2 h-4 w-4" /> Reject</Button></>)}</TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={8} className="text-center">No payments match your criteria.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="all-bookings">
                    <Card><CardHeader><CardTitle>All Bookings</CardTitle><CardDescription>Review and manage all property bookings.</CardDescription>
                            <div className="pt-4 flex items-center gap-4"><Input placeholder="Search by customer or property title..." value={bookingSearchTerm} onChange={(e) => setBookingSearchTerm(e.target.value)} />
                                <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline"><Filter className="mr-2 h-4 w-4" /> Filter Status</Button></DropdownMenuTrigger>
                                    <DropdownMenuContent><DropdownMenuLabel>Filter by Status</DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => setBookingStatusFilter('all')}>All</DropdownMenuItem><DropdownMenuItem onSelect={() => setBookingStatusFilter('pending')}>Pending</DropdownMenuItem><DropdownMenuItem onSelect={() => setBookingStatusFilter('approved')}>Approved</DropdownMenuItem><DropdownMenuItem onSelect={() => setBookingStatusFilter('cancelled')}>Cancelled</DropdownMenuItem><DropdownMenuItem onSelect={() => setBookingStatusFilter('completed')}>Completed</DropdownMenuItem><DropdownMenuItem onSelect={() => setBookingStatusFilter('cancellation-requested')}>Cancellation Requested</DropdownMenuItem></DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <Table><TableHeader><TableRow><TableHead>Booking Date</TableHead><TableHead>Customer</TableHead><TableHead>Property</TableHead><TableHead>Dates</TableHead><TableHead>Total Price</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {dataLoading ? <TableRow><TableCell colSpan={6} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                                    : filteredBookings.length > 0 ? filteredBookings.map(booking => (
                                        <TableRow key={booking.id}><TableCell>{format(booking.createdAt.toDate(), 'dd MMM, yyyy')}</TableCell><TableCell>{booking.buyerName}</TableCell><TableCell>{booking.propertyTitle}</TableCell>
                                            <TableCell>{format(booking.startDate.toDate(), 'dd/MM/yy')} - {format(booking.endDate.toDate(), 'dd/MM/yy')}</TableCell><TableCell>{new Intl.NumberFormat().format(booking.totalPrice)}</TableCell>
                                            <TableCell><Badge variant={statusBadgeMap[booking.status] ? 'default' : 'secondary'} className={statusBadgeMap[booking.status] || ''}>{booking.status}</Badge></TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={6} className="text-center">No bookings match your criteria.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="feature-requests">
                    <Card><CardHeader><CardTitle>Feature Requests</CardTitle><CardDescription>Review and approve requests to feature properties.</CardDescription></CardHeader>
                        <CardContent>
                            <Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Property</TableHead><TableHead>Duration</TableHead><TableHead>Price</TableHead><TableHead>Payment</TableHead><TableHead>Code</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {dataLoading ? <TableRow><TableCell colSpan={8} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                                    : featureRequests.length > 0 ? featureRequests.map(request => (
                                        <TableRow key={request.id}><TableCell>{format(request.createdAt.toDate(), 'dd MMM, yyyy')}</TableCell><TableCell>{request.propertyTitle}</TableCell><TableCell>{request.durationDays} days</TableCell>
                                            <TableCell>{new Intl.NumberFormat().format(request.calculatedPrice)} {request.currency}</TableCell><TableCell>{request.paymentMethod}</TableCell><TableCell className="font-mono">{request.transactionCode}</TableCell>
                                            <TableCell><Badge variant={request.status === 'pending' ? 'secondary' : request.status === 'approved' ? 'default' : 'destructive'} className={statusBadgeMap[request.status]}>{request.status}</Badge></TableCell>
                                            <TableCell className="text-right space-x-2">{request.status === 'pending' && (<><Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleFeatureRequest(request, 'approve')}><Check className="mr-2 h-4 w-4" /> Approve</Button><RejectFeatureRequestDialog request={request} onConfirm={(reason) => handleFeatureRequest(request, 'reject', reason)} /></>)}</TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={8} className="text-center">No feature requests found.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="pending-listings">
                     <Card><CardHeader><CardTitle>Pending Listings</CardTitle></CardHeader>
                        <CardContent>
                             <Table><TableHeader><TableRow><TableHead>Property</TableHead><TableHead>Seller</TableHead><TableHead>City</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {dataLoading ? <TableRow><TableCell colSpan={4} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                                    : pendingProperties.length > 0 ? pendingProperties.map(prop => (
                                        <TableRow key={prop.id}><TableCell>{prop.title}</TableCell><TableCell>{prop.seller.name}</TableCell><TableCell>{prop.city}</TableCell>
                                            <TableCell className="space-x-2"><Button variant="outline" size="sm" className="bg-green-100 text-green-800 border-green-300 hover:bg-green-200" onClick={() => handlePropertyApproval(prop)}><Check className="mr-2 h-4 w-4"/> Approve</Button><RejectPropertyDialog onConfirm={(reason) => handlePropertyRejection(prop, reason)} /></TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={4} className="text-center">No pending listings.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="all-listings">
                    <Card><CardHeader><CardTitle>All Property Listings</CardTitle><div className="pt-4"><Input placeholder="Search by title, seller, or city..." value={propertySearchTerm} onChange={(e) => setPropertySearchTerm(e.target.value)} /></div></CardHeader>
                        <CardContent>
                             <Table><TableHeader><TableRow><TableHead>Property</TableHead><TableHead>Seller</TableHead><TableHead>City</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {dataLoading ? <TableRow><TableCell colSpan={5} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                                    : filteredProperties.length > 0 ? filteredProperties.map(prop => (
                                        <TableRow key={prop.id}><TableCell>{prop.title}</TableCell><TableCell>{prop.seller.name}</TableCell><TableCell>{prop.city}</TableCell>
                                            <TableCell><Badge variant={prop.status === 'approved' ? 'default' : prop.status === 'pending' ? 'secondary' : 'destructive'} className={statusBadgeMap[prop.status] || ''}>{prop.status}</Badge></TableCell>
                                            <TableCell className="text-right space-x-2">
                                                 <Button variant="ghost" size="icon" asChild><Link href={`/properties/edit/${encodeURIComponent(prop.governorate)}/${prop.id}`}><Pencil className="h-4 w-4" /></Link></Button>
                                                <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                                    <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete this property and all associated data like bookings.</AlertDialogDescription></AlertDialogHeader>
                                                        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handlePropertyDelete(prop)}>Delete</AlertDialogAction></AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            </TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={5} className="text-center">No listings found.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="cancellations">
                     <Card><CardHeader><CardTitle>Booking Cancellation Requests</CardTitle><CardDescription>Review and process cancellation requests from sellers.</CardDescription></CardHeader>
                        <CardContent>
                             <Table><TableHeader><TableRow><TableHead>Property</TableHead><TableHead>Tenant</TableHead><TableHead>Booking Dates</TableHead><TableHead>Reason</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {dataLoading ? <TableRow><TableCell colSpan={5} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                                    : cancellationRequests.length > 0 ? cancellationRequests.map(booking => (
                                        <TableRow key={booking.id}><TableCell>{booking.propertyTitle}</TableCell><TableCell>{booking.buyerName}</TableCell><TableCell>{format(booking.startDate.toDate(), 'dd/MM/yy')} - {format(booking.endDate.toDate(), 'dd/MM/yy')}</TableCell>
                                            <TableCell><TooltipProvider><Tooltip><TooltipTrigger className="max-w-xs truncate block text-left">{booking.cancellationReason}</TooltipTrigger><TooltipContent><p className="max-w-sm">{booking.cancellationReason}</p></TooltipContent></Tooltip></TooltipProvider></TableCell>
                                            <TableCell className="text-right space-x-2"><Button size="sm" variant="outline" className="text-green-600 border-green-400 hover:bg-green-50" onClick={() => handleCancellationRequest(booking, 'approve')}><Check className="mr-2 h-4 w-4" /> Approve </Button><Button size="sm" variant="destructive" onClick={() => handleCancellationRequest(booking, 'reject')}><Undo2 className="mr-2 h-4 w-4" /> Reject</Button></TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={5} className="text-center">No cancellation requests.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="users">
                    <Card><CardHeader><CardTitle>User Management</CardTitle><div className="pt-4"><Input placeholder="Search by name or email..." value={userSearchTerm} onChange={(e) => setUserSearchTerm(e.target.value)} /></div></CardHeader>
                        <CardContent>
                            <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {dataLoading ? <TableRow><TableCell colSpan={5} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                                    : filteredUsers.map(u => (
                                        <TableRow key={u.uid} className={u.disabled ? 'bg-muted/50' : ''}><TableCell>{u.firstName} {u.lastName}</TableCell><TableCell>{u.email || 'N/A'}</TableCell><TableCell><Badge variant={u.role === 'admin' ? 'destructive' : 'secondary'}>{u.role}</Badge></TableCell>
                                            <TableCell><Badge variant={u.disabled ? 'destructive' : 'default'} className={u.disabled ? '' : 'bg-green-500'}>{u.disabled ? 'Blocked' : 'Active'}</Badge></TableCell>
                                            <TableCell className="text-right">{user?.uid !== u.uid && (
                                                     <AlertDialog><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-8 w-8 p-0"><span className="sr-only">Open menu</span><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end"><DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                                <DropdownMenuItem onClick={() => handleBlockUser(u, !u.disabled)}><UserX className="mr-2 h-4 w-4" />{u.disabled ? 'Unblock User' : 'Block User'}</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => handleSendPasswordReset(u.email)}><KeyRound className="mr-2 h-4 w-4" />Send Password Reset</DropdownMenuItem>
                                                                <DropdownMenuSeparator /><AlertDialogTrigger asChild><DropdownMenuItem className="text-destructive"><Trash2 className="mr-2 h-4 w-4" />Delete User</DropdownMenuItem></AlertDialogTrigger>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone. This will permanently delete the user's data from Firestore, but their authentication record will remain. Are you sure you want to proceed?</AlertDialogDescription></AlertDialogHeader>
                                                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDeleteUser(u)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction></AlertDialogFooter>
                                                        </AlertDialogContent>
                                                     </AlertDialog>
                                                )}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                 <TabsContent value="chats">
                    <Card><CardHeader><CardTitle>Chat Rooms</CardTitle><CardDescription>Review and moderate user conversations.</CardDescription><div className="pt-4"><Input placeholder="Search by property title or participant name..." value={chatSearchTerm} onChange={(e) => setChatSearchTerm(e.target.value)} /></div></CardHeader>
                        <CardContent>
                            <Table><TableHeader><TableRow><TableHead>Property</TableHead><TableHead>Participants</TableHead><TableHead>Last Message</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                                <TableBody>
                                    {dataLoading ? <TableRow><TableCell colSpan={4} className="text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></TableCell></TableRow>
                                    : filteredChats.length > 0 ? filteredChats.map(chat => (
                                        <TableRow key={chat.id}><TableCell className="flex items-center gap-2">{chat.hasViolation && <ShieldAlert className="h-5 w-5 text-destructive" />}{chat.propertyTitle}</TableCell>
                                            <TableCell>{Object.values(chat.participants).map(p => p.name).join(' & ')}</TableCell>
                                            <TableCell className="text-muted-foreground">{chat.lastMessage ? <div className="flex flex-col"><span className="truncate">{chat.lastMessage.text}</span><span className="text-xs">{formatDistanceToNow(chat.lastMessage.timestamp.toDate(), { addSuffix: true })}</span></div> : "No messages yet"}</TableCell>
                                            <TableCell className="text-right"><Button variant="outline" asChild size="sm"><Link href={`/chats/${chat.id}`}><MessageSquare className="mr-2" />View Chat</Link></Button></TableCell>
                                        </TableRow>
                                    )) : <TableRow><TableCell colSpan={4} className="text-center">No chats found.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="settings">
                    <div className="space-y-8">
                        <RentalMarginsForm />
                        <FeaturePricingForm />
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
