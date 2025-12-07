'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser, useFirestore } from '@/firebase';
import { doc, collection, writeBatch, serverTimestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { format, parseISO } from 'date-fns';
import { Banknote, Landmark, Wallet, CheckCircle, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import Link from 'next/link';
import { Separator } from '@/components/ui/separator';
import { useTranslations } from 'next-intl';

type PaymentMethod = 'PalPay' | 'Jawwal Pay' | 'Bank Transfer';

function PaymentPageSkeleton() {
    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-4xl">
            <Skeleton className="h-10 w-2/3 mb-4" />
            <Skeleton className="h-6 w-1/2 mb-8" />
            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-6">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-48 w-full" />
                </div>
                <div className="md:col-span-1">
                    <Skeleton className="h-64 w-full" />
                </div>
            </div>
        </div>
    )
}

function NewPaymentPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const t = useTranslations('PaymentPage');

    // --- Booking Details from URL ---
    const propertyId = searchParams.get('propertyId');
    const governorate = searchParams.get('governorate');
    const propertyTitle = searchParams.get('propertyTitle');
    const price = searchParams.get('price');
    const currency = searchParams.get('currency');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const guests = searchParams.get('guests');
    const notes = searchParams.get('notes');
    const buyerName = searchParams.get('buyerName');
    const buyerPhone = searchParams.get('buyerPhone');
    const idNumber = searchParams.get('idNumber');
    const birthDate = searchParams.get('birthDate');
    const bookingType = searchParams.get('bookingType');


    const { user, userProfile, loading: userLoading } = useUser();
    const firestore = useFirestore();

    const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | undefined>(undefined);
    const [transactionCode, setTransactionCode] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [paymentSuccess, setPaymentSuccess] = useState(false);

    useEffect(() => {
        if (!userLoading && !user) {
            router.push('/login');
            return;
        }
        if (!userLoading && (!propertyId || !governorate || !price || !startDate || !endDate || !idNumber || !birthDate)) {
            toast({ variant: 'destructive', title: 'Missing Booking Information', description: 'Could not load booking details. Please try again.' });
            router.push('/');
        }
    }, [user, userLoading, router, propertyId, governorate, price, startDate, endDate, idNumber, birthDate, toast]);

    const handlePaymentSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !userProfile || !firestore || !selectedMethod || !transactionCode || !propertyId || !governorate || !price || !startDate || !endDate || !guests || !buyerName || !buyerPhone || !currency || !idNumber || !birthDate) {
            toast({ variant: 'destructive', title: t('missingInfoTitle'), description: t('missingInfoDesc') });
            return;
        }

        setIsSubmitting(true);

        const batch = writeBatch(firestore);

        // 1. Create Booking Document
        const bookingRef = doc(collection(firestore, 'properties', governorate, 'listings', propertyId, 'bookings'));
        const newBookingData: any = {
            buyerId: user.uid,
            buyerName: buyerName,
            buyerAvatar: userProfile.photoURL || '',
            buyerPhone: buyerPhone,
            idNumber: idNumber,
            birthDate: birthDate,
            propertyId: propertyId,
            governorate: governorate,
            propertyTitle: propertyTitle,
            startDate: parseISO(startDate),
            endDate: parseISO(endDate),
            totalPrice: parseFloat(price),
            guests: parseInt(guests),
            notes: notes || '',
            status: 'pending' as const,
            createdAt: serverTimestamp(),
        };

        if (bookingType) {
            newBookingData.bookingType = bookingType;
        }

        batch.set(bookingRef, newBookingData);

        // 2. Create Payment Document
        const paymentRef = doc(collection(firestore, 'payments'));
        const paymentData = {
            userId: user.uid,
            bookingId: bookingRef.id,
            propertyId: propertyId,
            governorate: governorate,
            amount: parseFloat(price),
            currency: currency,
            method: selectedMethod,
            transactionCode: transactionCode,
            status: 'pending' as const,
            createdAt: serverTimestamp(),
            propertyTitle: propertyTitle || 'N/A'
        };
        batch.set(paymentRef, paymentData);

        try {
            await batch.commit();
            setPaymentSuccess(true);
            toast({
                title: t('paymentSubmittedTitle'),
                description: t('paymentSubmittedDesc'),
            });
        } catch (error) {
            console.error("Error submitting payment and booking:", error);
            const permissionError = new FirestorePermissionError({
                path: 'properties or payments collection',
                operation: 'create',
                requestResourceData: { booking: newBookingData, payment: paymentData },
            });
            errorEmitter.emit('permission-error', permissionError);
        } finally {
            setIsSubmitting(false);
        }
    };


    if (userLoading || !propertyId || !price || !startDate || !endDate) {
        return <PaymentPageSkeleton />;
    }

    if (paymentSuccess) {
        return (
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-2xl text-center">
                <CheckCircle className="h-20 w-20 text-green-500 mx-auto mb-6" />
                <h1 className="text-3xl font-bold font-headline mb-4">{t('successTitle')}</h1>
                <p className="text-muted-foreground text-lg mb-8">
                    {t('successDesc')}
                </p>
                <div className="flex gap-4 justify-center">
                    <Button asChild><Link href="/buyer/my-bookings">{t('viewBookings')}</Link></Button>
                    <Button asChild variant="outline"><Link href="/properties">{t('exploreProperties')}</Link></Button>
                </div>
            </div>
        )
    }


    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-4xl">
            <h1 className="text-3xl md:text-4xl font-bold font-headline mb-2">{t('title')}</h1>
            <p className="text-muted-foreground text-lg mb-8">{t('subtitle')}</p>

            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>{t('methodsTitle')}</CardTitle>
                            <CardDescription>{t('methodsDesc')}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <RadioGroup value={selectedMethod} onValueChange={(val) => setSelectedMethod(val as PaymentMethod)}>
                                <div className="space-y-4">
                                    <Label htmlFor="palpay" className="flex flex-col items-start space-y-0 rounded-lg border bg-background p-4 hover:bg-accent has-[[data-state=checked]]:border-primary transition-all">
                                        <div className="flex w-full justify-between items-center mb-2">
                                            <div className="flex items-center gap-3">
                                                <RadioGroupItem value="PalPay" id="palpay" />
                                                <div className="flex items-center gap-3 font-semibold">
                                                    <Banknote className="h-6 w-6 text-[#DC186D]" />
                                                    <span className="text-lg">{t('methodPalPay')}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <p className="text-xs text-muted-foreground pl-8">{t('accountNumberNote')}</p>
                                    </Label>
                                    <Label htmlFor="jawwalpay" className="flex flex-col items-start space-y-0 rounded-lg border bg-background p-4 hover:bg-accent has-[[data-state=checked]]:border-primary transition-all">
                                        <div className="flex w-full justify-between items-center mb-2">
                                            <div className="flex items-center gap-3">
                                                <RadioGroupItem value="Jawwal Pay" id="jawwalpay" />
                                                <div className="flex items-center gap-3 font-semibold">
                                                    <Wallet className="h-6 w-6 text-[#93d500]" />
                                                    <span className="text-lg">{t('methodJawwalPay')}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <p className="text-xs text-muted-foreground pl-8">{t('accountNumberNote')}</p>
                                    </Label>
                                    <Label htmlFor="bank" className="flex flex-col items-start space-y-0 rounded-lg border bg-background p-4 hover:bg-accent has-[[data-state=checked]]:border-primary transition-all">
                                        <div className="flex w-full justify-between items-center mb-2">
                                            <div className="flex items-center gap-3">
                                                <RadioGroupItem value="Bank Transfer" id="bank" />
                                                <div className="flex items-center gap-2 font-semibold">
                                                    <Landmark className="h-6 w-6 text-[#1F50FF]" />
                                                    <span className="text-lg">{t('methodBankTransfer')}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <p className="text-xs text-muted-foreground pl-8">IBAN: PSXXXXXXXXXXXXXXXXXXXXXXXXX</p>
                                    </Label>
                                </div>
                            </RadioGroup>
                        </CardContent>
                    </Card>

                    {selectedMethod && (
                        <Card>
                            <CardContent className="pt-6">
                                <form onSubmit={handlePaymentSubmit}>
                                    <div className="space-y-2">
                                        <Label htmlFor="transactionCode" className="text-base font-semibold">{t('enterTransactionCode')}</Label>
                                        <p className="text-sm text-muted-foreground">
                                            {t('transactionCodeDesc')}
                                        </p>
                                        <Input
                                            id="transactionCode"
                                            value={transactionCode}
                                            onChange={(e) => setTransactionCode(e.target.value)}
                                            placeholder="e.g. 123456789"
                                            required
                                            className="mt-2 text-lg h-12 text-center font-mono tracking-widest"
                                        />
                                    </div>
                                    <Button type="submit" className="w-full mt-6" size="lg" disabled={isSubmitting || !transactionCode}>
                                        {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('confirming')}</> : t('confirmPayment')}
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )}
                </div>

                <div className="md:col-span-1">
                    <Card className="sticky top-24">
                        <CardHeader>
                            <CardTitle>{t('bookingSummary')}</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between font-bold text-lg">
                                <span>{t('totalAmount')}</span>
                                <span>{new Intl.NumberFormat().format(parseFloat(price))} {currency}</span>
                            </div>
                            <Separator />
                            <div className="space-y-2 text-sm text-muted-foreground">
                                <p><strong>{t('property')}</strong> {propertyTitle || 'N/A'}</p>
                                <p><strong>{t('checkIn')}</strong> {startDate ? format(parseISO(startDate), 'PPP') : ''}</p>
                                <p><strong>{t('checkOut')}</strong> {endDate ? format(parseISO(endDate), 'PPP') : ''}</p>
                                <p><strong>{t('guests')}</strong> {guests}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

// Use Suspense to handle client-side rendering of search params
export default function PaymentPage() {
    return (
        <Suspense fallback={<PaymentPageSkeleton />}>
            <NewPaymentPage />
        </Suspense>
    )
}
