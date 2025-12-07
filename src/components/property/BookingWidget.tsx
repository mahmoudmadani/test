
'use client';

import { useState, useMemo, useContext, useEffect, useCallback } from 'react';
import { format, formatISO, differenceInDays, addMonths, addYears, startOfMonth, endOfMonth, startOfYear, endOfYear, startOfDay, differenceInCalendarMonths, getYear, getMonth, isSameDay, areIntervalsOverlapping, eachDayOfInterval } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { Calendar as CalendarIcon, MessageSquare, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Property, Chat, RentalMargins, ChaletRentalType, HotelRentalType, Booking, RentalPeriod } from '@/types';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useMemoFirebase } from '@/firebase/use-memo-firebase';
import { useCollection } from '@/firebase/firestore/use-collection';
import { collection, query, where, getDocs, limit, serverTimestamp, setDoc, doc } from 'firebase/firestore';
import BookingForm, { BookingFormValues } from './BookingForm';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { ar, enUS } from 'date-fns/locale';
import { placeholderImages } from '@/lib/placeholder-images.json';
import { ChatContext } from '@/context/ChatContext';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';

interface BookingWidgetProps {
    property: Property;
}

// Sub-component for Daily/Weekly rentals
function DailyWeeklyBooking({ property, setDate, date, bookedDates }: { property: Property; setDate: (date: DateRange | undefined) => void; date?: DateRange; bookedDates: Date[] }) {
    const t = useTranslations('Booking');
    const locale = useLocale();

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    id="date"
                    variant={'outline'}
                    className={cn(
                        "w-full justify-start text-left font-normal",
                        !date && "text-muted-foreground"
                    )}
                >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date?.from ? (
                        date.to ? (
                            <>
                                {format(date.from, "LLL dd, y", { locale: locale === 'ar' ? ar : enUS })} -{" "}
                                {format(date.to, "LLL dd, y", { locale: locale === 'ar' ? ar : enUS })}
                            </>
                        ) : (
                            format(date.from, "LLL dd, y", { locale: locale === 'ar' ? ar : enUS })
                        )
                    ) : (
                        <span>{t('pickDates')}</span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={date?.from}
                    selected={date}
                    onSelect={setDate}
                    numberOfMonths={1}
                    disabled={[...bookedDates, { before: new Date() }]}
                    locale={locale === 'ar' ? ar : enUS}
                    dir={locale === 'ar' ? 'rtl' : 'ltr'}
                />
            </PopoverContent>
        </Popover>
    );
}

// Sub-component for Monthly rentals
function MonthlyBooking({ onDateChange, onDurationChange, onConflictChange, bookedDates }: { onDateChange: (date: DateRange | undefined) => void; onDurationChange: (duration: number) => void; onConflictChange: (error: string | null) => void; bookedDates: { from: Date, to: Date }[] }) {
    const t = useTranslations('Booking');
    const currentYear = getYear(new Date());
    const currentMonth = getMonth(new Date());

    const [startYear, setStartYear] = useState(currentYear);
    const [startMonth, setStartMonth] = useState(currentMonth);
    const [numMonths, setNumMonths] = useState(1);

    const years = Array.from({ length: 5 }, (_, i) => currentYear + i);
    const months = Array.from({ length: 12 }, (_, i) => ({
        value: i,
        name: format(new Date(currentYear, i), 'MMMM'),
    }));

    useEffect(() => {
        const from = startOfMonth(new Date(startYear, startMonth, 1));
        const to = endOfMonth(addMonths(from, numMonths - 1));

        onDateChange({ from, to });
        onDurationChange(numMonths);

        let conflict = false;
        for (let i = 0; i < numMonths; i++) {
            const currentMonthStart = startOfMonth(addMonths(from, i));
            const currentMonthEnd = endOfMonth(currentMonthStart);
            for (const bookedDate of bookedDates) {
                if (areIntervalsOverlapping({ start: currentMonthStart, end: currentMonthEnd }, { start: bookedDate.from, end: bookedDate.to })) {
                    conflict = true;
                    break;
                }
            }
            if (conflict) break;
        }

        if (conflict) {
            onConflictChange(t('bookingConflict'));
        } else {
            onConflictChange(null);
        }

    }, [startYear, startMonth, numMonths, bookedDates, onConflictChange, onDateChange, onDurationChange]);

    const isMonthBooked = (month: number, year: number) => {
        const monthStart = startOfMonth(new Date(year, month, 1));
        const monthEnd = endOfMonth(monthStart);
        return bookedDates.some(bookedInterval =>
            areIntervalsOverlapping({ start: monthStart, end: monthEnd }, { start: bookedInterval.from, end: bookedInterval.to })
        );
    }

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
                <Select onValueChange={(val) => setStartMonth(parseInt(val))} value={startMonth.toString()}>
                    <SelectTrigger><SelectValue placeholder="Start Month" /></SelectTrigger>
                    <SelectContent>
                        {months.map(month => (
                            <SelectItem
                                key={month.value}
                                value={month.value.toString()}
                                disabled={(startYear === currentYear && month.value < currentMonth) || isMonthBooked(month.value, startYear)}
                            >
                                {month.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Select onValueChange={(val) => setStartYear(parseInt(val))} value={startYear.toString()}>
                    <SelectTrigger><SelectValue placeholder="Start Year" /></SelectTrigger>
                    <SelectContent>{years.map(year => <SelectItem key={year} value={year.toString()}>{year}</SelectItem>)}</SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label>Number of Months</Label>
                <div className="flex items-center justify-center space-x-2 border rounded-md p-1">
                    <Button variant="ghost" size="icon" onClick={() => setNumMonths(m => Math.max(1, m - 1))}><Minus /></Button>
                    <span className="font-semibold text-lg">{numMonths}</span>
                    <Button variant="ghost" size="icon" onClick={() => setNumMonths(m => m + 1)}><Plus /></Button>
                </div>
            </div>
        </div>
    );
}

// Sub-component for Yearly/Semi-Annually rentals
function BulkBooking({ period, onDateChange, bookedDates }: { period: 'Yearly' | 'Semi-Annually'; onDateChange: (date: DateRange | undefined) => void; bookedDates: { from: Date; to: Date; }[]; }) {
    const t = useTranslations('Booking');
    const currentYear = new Date().getFullYear();
    const [startYear, setStartYear] = useState(currentYear);
    const [duration, setDuration] = useState(1);
    const [semiAnnualPart, setSemiAnnualPart] = useState<'h1' | 'h2'>('h1');
    const years = Array.from({ length: 10 }, (_, i) => currentYear + i);

    useEffect(() => {
        let from, to;
        if (period === 'Yearly') {
            from = startOfYear(new Date(startYear, 0, 1));
            to = endOfYear(addYears(from, duration - 1));
        } else { // Semi-Annually
            if (semiAnnualPart === 'h1') {
                from = startOfYear(new Date(startYear, 0, 1));
                to = endOfMonth(addMonths(from, 5));
            } else {
                from = startOfMonth(new Date(startYear, 6, 1));
                to = endOfYear(from);
            }
        }
        onDateChange({ from, to });
    }, [startYear, duration, semiAnnualPart, period, onDateChange]);

    const isPeriodBooked = (year: number, part: 'h1' | 'h2' | 'full') => {
        let periodStart, periodEnd;
        if (part === 'full') {
            periodStart = startOfYear(new Date(year, 0, 1));
            periodEnd = endOfYear(periodStart);
        } else if (part === 'h1') {
            periodStart = startOfYear(new Date(year, 0, 1));
            periodEnd = endOfMonth(addMonths(periodStart, 5));
        } else { // h2
            periodStart = startOfMonth(new Date(year, 6, 1));
            periodEnd = endOfYear(periodStart);
        }

        return bookedDates.some(bookedInterval =>
            areIntervalsOverlapping({ start: periodStart, end: periodEnd }, { start: bookedInterval.from, end: bookedInterval.to })
        );
    }

    return (
        <div className="space-y-4">
            <Select onValueChange={(val) => setStartYear(parseInt(val))} value={startYear.toString()}>
                <SelectTrigger>
                    <SelectValue placeholder="Start Year" />
                </SelectTrigger>
                <SelectContent>
                    {years.map(year => <SelectItem key={year} value={year.toString()} disabled={period === 'Yearly' && isPeriodBooked(year, 'full')}>{year}</SelectItem>)}
                </SelectContent>
            </Select>
            {period === 'Semi-Annually' && (
                <Select onValueChange={(val: 'h1' | 'h2') => setSemiAnnualPart(val)} value={semiAnnualPart}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select period" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="h1" disabled={isPeriodBooked(startYear, 'h1')}>First Half (Jan - Jun)</SelectItem>
                        <SelectItem value="h2" disabled={isPeriodBooked(startYear, 'h2')}>Second Half (Jul - Dec)</SelectItem>
                    </SelectContent>
                </Select>
            )}
            {period === 'Yearly' && (
                <div className="flex items-center justify-center space-x-2 border rounded-md p-1">
                    <Button variant="ghost" size="icon" onClick={() => setDuration(d => Math.max(1, d - 1))}><Minus /></Button>
                    <span className="font-semibold">{duration} Year(s)</span>
                    <Button variant="ghost" size="icon" onClick={() => setDuration(d => d + 1)}><Plus /></Button>
                </div>
            )}
        </div>
    );
}

// Sub-component for Chalet rentals
function ChaletBooking({ property, setDate, date, bookedDates, setBookingType, setDayUseHours, onConflictChange }: { property: Property, setDate: (date: DateRange | undefined) => void, date?: DateRange, bookedDates: { from: Date, to: Date, type?: ChaletRentalType }[], setBookingType: (type: ChaletRentalType | undefined) => void, setDayUseHours: (hours: number) => void, onConflictChange: (error: string | null) => void }) {
    const t = useTranslations('Booking');
    const [localBookingType, setLocalBookingType] = useState<ChaletRentalType | 'not-selected'>('not-selected');

    const handleDateSelect = (selectedDate: Date | undefined) => {
        if (selectedDate) {
            const day = startOfDay(selectedDate);
            setDate({ from: day, to: day });
        }
    };

    useEffect(() => {
        if (localBookingType === 'not-selected' || !date?.from) {
            onConflictChange(null);
            return;
        }

        const selectedDayBookings = bookedDates.filter(b => isSameDay(b.from, date.from!));
        let conflict = false;

        if (selectedDayBookings.some(b => b.type === 'Daily')) {
            conflict = true;
        } else if (localBookingType === 'Daily') {
            if (selectedDayBookings.length > 0) {
                conflict = true;
            }
        } else {
            if (selectedDayBookings.some(b => b.type === localBookingType)) {
                conflict = true;
            }
        }

        if (conflict) {
            onConflictChange(t('bookingConflict'));
        } else {
            onConflictChange(null);
        }

    }, [localBookingType, date, bookedDates, onConflictChange]);


    const isSingleDayPicker = localBookingType === 'Morning Shift' || localBookingType === 'Night Shift' || localBookingType === 'Daily';
    const locale = useLocale();

    if (!property.chaletPricing) return null;
    const { daily, dailyDescription, morningShift, morningShiftDescription, nightShift, nightShiftDescription, dayUse, dayUseDescription } = property.chaletPricing;

    // Get a flat list of fully booked days
    const fullyBookedDays = bookedDates
        .filter(b => b.type === 'Daily' || !isSameDay(b.from, b.to))
        .flatMap(b => eachDayOfInterval({ start: b.from, end: b.to }));


    return (
        <div className="space-y-4">
            <Select onValueChange={(v) => {
                const newType = v as ChaletRentalType;
                setLocalBookingType(newType);
                setBookingType(newType);
                setDate(undefined);
            }}>
                <SelectTrigger><SelectValue placeholder={t('selectBookingType')} /></SelectTrigger>
                <SelectContent>
                    {daily ? <SelectItem value="Daily">{t('fullDay')} {dailyDescription && <span className="text-xs text-muted-foreground ml-2">({dailyDescription})</span>}</SelectItem> : null}
                    {morningShift ? <SelectItem value="Morning Shift">{t('morningShift')} {morningShiftDescription && <span className="text-xs text-muted-foreground ml-2">({morningShiftDescription})</span>}</SelectItem> : null}
                    {nightShift ? <SelectItem value="Night Shift">{t('nightShift')} {nightShiftDescription && <span className="text-xs text-muted-foreground ml-2">({nightShiftDescription})</span>}</SelectItem> : null}
                    {dayUse ? <SelectItem value="Day Use">{t('dayUse')} {dayUseDescription && <span className="text-xs text-muted-foreground ml-2">({dayUseDescription})</span>}</SelectItem> : null}
                </SelectContent>
            </Select>

            {(localBookingType !== 'not-selected' && localBookingType !== 'Day Use') && (
                <Popover>
                    <PopoverTrigger asChild>
                        <Button
                            variant={'outline'}
                            className={cn("w-full justify-start text-left font-normal", !date?.from && "text-muted-foreground")}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {date?.from ? format(date.from, "PPP", { locale: locale === 'ar' ? ar : enUS }) : <span>{t('pickDate')}</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <Calendar
                            mode="single"
                            selected={date?.from}
                            onSelect={handleDateSelect}
                            disabled={[...fullyBookedDays, { before: new Date() }]}
                            initialFocus
                            locale={locale === 'ar' ? ar : enUS}
                            dir={locale === 'ar' ? 'rtl' : 'ltr'}
                        />
                    </PopoverContent>
                </Popover>
            )}

            {localBookingType === 'Day Use' && (
                <div className="space-y-4">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                variant={'outline'}
                                className={cn("w-full justify-start text-left font-normal", !date?.from && "text-muted-foreground")}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date?.from ? format(date.from, "PPP", { locale: locale === 'ar' ? ar : enUS }) : <span>{t('pickDate')}</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={date?.from}
                                onSelect={handleDateSelect}
                                disabled={[...fullyBookedDays, { before: new Date() }]}
                                initialFocus
                                locale={locale === 'ar' ? ar : enUS}
                                dir={locale === 'ar' ? 'rtl' : 'ltr'}
                            />
                        </PopoverContent>
                    </Popover>
                    <div className='space-y-2'>
                        <Label htmlFor='day-use-hours'>{t('numberOfHours')}</Label>
                        <Input id="day-use-hours" type="number" min="1" placeholder="e.g., 4" onChange={(e) => setDayUseHours(parseInt(e.target.value) || 0)} />
                    </div>
                </div>
            )}
        </div>
    );
}

// Sub-component for Hotel rentals
function HotelBooking({ property, setDate, date, bookedDates, setBookingType, setDayUseHours }: { property: Property, setDate: (date: DateRange | undefined) => void, date?: DateRange, bookedDates: any[], setBookingType: (type: HotelRentalType | undefined) => void, setDayUseHours: (hours: number) => void }) {
    const t = useTranslations('Booking');
    const locale = useLocale();
    const [localBookingType, setLocalBookingType] = useState<HotelRentalType | 'not-selected'>('not-selected');

    const handleDateSelect = (selectedDate: Date | undefined) => {
        if (selectedDate) {
            const day = startOfDay(selectedDate);
            setDate({ from: day, to: day });
        }
    };

    if (!property.hotelPricing) return null;

    const { regularNight, regularNightDescription, overnight, overnightDescription, dayUse, dayUseDescription, weekly, monthly } = property.hotelPricing;

    const isSingleDayPicker = localBookingType === 'Overnight';
    const isRangePicker = localBookingType === 'Regular Night' || localBookingType === 'Weekly' || localBookingType === 'Monthly';
    const allBookedDays = bookedDates.flatMap(b => eachDayOfInterval({ start: b.from, end: b.to }));


    return (
        <div className="space-y-4">
            <Select onValueChange={(v) => { setLocalBookingType(v as HotelRentalType); setBookingType(v as HotelRentalType); setDate(undefined); }}>
                <SelectTrigger><SelectValue placeholder={t('selectBookingType')} /></SelectTrigger>
                <SelectContent>
                    {regularNight ? <SelectItem value="Regular Night">{t('regularNight')} {regularNightDescription && <span className="text-xs text-muted-foreground ml-2">({regularNightDescription})</span>}</SelectItem> : null}
                    {overnight ? <SelectItem value="Overnight">{t('overnight')} {overnightDescription && <span className="text-xs text-muted-foreground ml-2">({overnightDescription})</span>}</SelectItem> : null}
                    {dayUse ? <SelectItem value="Day Use">{t('dayUse')} {dayUseDescription && <span className="text-xs text-muted-foreground ml-2">({dayUseDescription})</span>}</SelectItem> : null}
                    {weekly ? <SelectItem value="Weekly">{t('weekly')}</SelectItem> : null}
                    {monthly ? <SelectItem value="Monthly">{t('monthly')}</SelectItem> : null}
                </SelectContent>
            </Select>

            {isRangePicker && (
                <DailyWeeklyBooking property={property} setDate={setDate} date={date} bookedDates={allBookedDays} />
            )}

            {isSingleDayPicker && (
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant={'outline'} className={cn("w-full justify-start text-left font-normal", !date?.from && "text-muted-foreground")}>
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {date?.from ? format(date.from, "PPP", { locale: locale === 'ar' ? ar : enUS }) : <span>{t('pickDate')}</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <Calendar mode="single" selected={date?.from} onSelect={handleDateSelect} disabled={[{ before: new Date() }, ...allBookedDays]} initialFocus locale={locale === 'ar' ? ar : enUS} dir={locale === 'ar' ? 'rtl' : 'ltr'} />
                    </PopoverContent>
                </Popover>
            )}

            {localBookingType === 'Day Use' && (
                <div className="space-y-4">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant={'outline'} className={cn("w-full justify-start text-left font-normal", !date?.from && "text-muted-foreground")}>
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date?.from ? format(date.from, "PPP", { locale: locale === 'ar' ? ar : enUS }) : <span>{t('pickDate')}</span>}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar mode="single" selected={date?.from} onSelect={handleDateSelect} disabled={[{ before: new Date() }, ...allBookedDays]} initialFocus locale={locale === 'ar' ? ar : enUS} dir={locale === 'ar' ? 'rtl' : 'ltr'} />
                        </PopoverContent>
                    </Popover>
                    <div className='space-y-2'>
                        <Label htmlFor='day-use-hours-hotel'>{t('numberOfHours')}</Label>
                        <Input id="day-use-hours-hotel" type="number" min="1" placeholder="e.g., 6" onChange={(e) => setDayUseHours(parseInt(e.target.value) || 0)} />
                    </div>
                </div>
            )}
        </div>
    );
}

export default function BookingWidget({ property }: BookingWidgetProps) {
    const { user, userProfile } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const router = useRouter();
    const t = useTranslations('Booking');
    const [date, setDate] = useState<DateRange | undefined>(undefined);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isCreatingChat, setIsCreatingChat] = useState(false);
    const { openChat } = useContext(ChatContext);

    // States for specialized rentals
    const [chaletBookingType, setChaletBookingType] = useState<ChaletRentalType | undefined>();
    const [hotelBookingType, setHotelBookingType] = useState<HotelRentalType | undefined>();
    const [dayUseHours, setDayUseHours] = useState<number>(0);
    const [monthlyDuration, setMonthlyDuration] = useState(1);
    const [conflictError, setConflictError] = useState<string | null>(null);

    const marginsRef = useMemoFirebase(() => firestore ? doc(firestore, 'settings', 'rentalMargins') : null, [firestore]);
    const { data: rentalMargins, loading: marginsLoading } = useDoc(marginsRef);

    const { governorate, propertyId } = useMemo(() => {
        return { governorate: property.governorate, propertyId: property.id };
    }, [property.governorate, property.id]);

    const isOwner = user?.uid === property.seller.uid;
    const isForRent = property.for === 'Rent';

    const bookingsQuery = useMemoFirebase(() =>
        firestore && isForRent && governorate && propertyId
            ? query(
                collection(firestore, 'properties', governorate, 'listings', propertyId, 'bookings'),
                where('status', '==', 'approved')
            )
            : null
        , [firestore, governorate, propertyId, isForRent]);

    const { data: bookings } = useCollection(bookingsQuery);

    const bookedDateInfo = useMemo(() => {
        if (!bookings) return [];
        return (bookings as Booking[]).map(b => ({
            from: (b.startDate as any).toDate(),
            to: (b.endDate as any).toDate(),
            type: b.bookingType
        }));
    }, [bookings]);

    const flatBookedDates = useMemo(() => {
        if (!bookings) return [];
        return (bookings as Booking[]).flatMap(b => {
            const start = (b.startDate as any).toDate();
            const end = (b.endDate as any).toDate();
            return eachDayOfInterval({ start, end });
        });
    }, [bookings]);


    const { pricePerPeriod, duration, totalPrice, serviceFee, finalPrice, priceLabel } = useMemo(() => {
        let label = ``;
        let priceLabel = '';

        if (!isForRent) return { pricePerPeriod: property.price, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: '' };

        const margins = rentalMargins as RentalMargins | null;
        let price = property.price;
        let calculatedDuration = 0;
        let periodMargin = margins?.daily ?? 12;

        if (property.type === 'Chalet' && property.chaletPricing) {
            if (!chaletBookingType) return { pricePerPeriod: 0, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: 'Select type' };
            if (!date?.from) return { pricePerPeriod: 0, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: 'Select date' };

            switch (chaletBookingType) {
                case 'Daily': price = property.chaletPricing.daily || 0; calculatedDuration = date.to ? differenceInDays(date.to, date.from) + 1 : 1; label = '/ night'; periodMargin = margins?.daily ?? 12; break;
                case 'Morning Shift': price = property.chaletPricing.morningShift || 0; calculatedDuration = 1; label = '/ morning'; periodMargin = margins?.hourly ?? 15; break;
                case 'Night Shift': price = property.chaletPricing.nightShift || 0; calculatedDuration = 1; label = '/ night'; periodMargin = margins?.hourly ?? 15; break;
                case 'Day Use': price = property.chaletPricing.dayUse || 0; calculatedDuration = dayUseHours; label = '/ hour'; periodMargin = margins?.hourly ?? 15; break;
            }
        } else if (property.type === 'Hotel' && property.hotelPricing) {
            if (!hotelBookingType) return { pricePerPeriod: 0, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: 'Select type' };
            if (!date?.from) return { pricePerPeriod: 0, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: 'Select date' };

            switch (hotelBookingType) {
                case 'Regular Night': price = property.hotelPricing.regularNight || 0; calculatedDuration = date.to ? differenceInDays(date.to, date.from) + 1 : 1; label = '/ night'; periodMargin = margins?.daily ?? 12; break;
                case 'Overnight': price = property.hotelPricing.overnight || 0; calculatedDuration = 1; label = '/ night'; periodMargin = margins?.daily ?? 12; break;
                case 'Weekly': price = property.hotelPricing.weekly || 0; calculatedDuration = date.to ? Math.ceil((differenceInDays(date.to, date.from) + 1) / 7) : 1; label = '/ week'; periodMargin = margins?.weekly ?? 10; break;
                case 'Monthly': price = property.hotelPricing.monthly || 0; calculatedDuration = monthlyDuration; label = '/ month'; periodMargin = margins?.monthly ?? 8; break;
                case 'Day Use': price = property.hotelPricing.dayUse || 0; calculatedDuration = dayUseHours; label = '/ hour'; periodMargin = margins?.hourly ?? 15; break;
            }
        } else {
            label = `/${(property.rentalPeriod || '').toLowerCase().replace('ly', '')}`;
            switch (property.rentalPeriod) {
                case 'Daily':
                    if (!date?.from || !date?.to) return { pricePerPeriod: property.price, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: label };
                    calculatedDuration = differenceInDays(date.to, date.from) + 1; periodMargin = margins?.daily ?? 12; break;
                case 'Weekly':
                    if (!date?.from || !date?.to) return { pricePerPeriod: property.price, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: label };
                    calculatedDuration = Math.ceil((differenceInDays(date.to, date.from) + 1) / 7); periodMargin = margins?.weekly ?? 10; break;
                case 'Monthly':
                    if (!date?.from || !date?.to) return { pricePerPeriod: property.price, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: label };
                    calculatedDuration = monthlyDuration; periodMargin = margins?.monthly ?? 8; break;
                case 'Semi-Annually':
                    calculatedDuration = 1; periodMargin = margins?.semiAnnually ?? 7; break;
                case 'Yearly':
                    if (!date?.from || !date?.to) return { pricePerPeriod: property.price, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: label };
                    calculatedDuration = Math.round(differenceInDays(date.to, date.from) / 365) || 1; periodMargin = margins?.yearly ?? 5; break;
                default:
                    if (!date?.from || !date?.to) return { pricePerPeriod: property.price, duration: 0, totalPrice: NaN, serviceFee: NaN, finalPrice: NaN, priceLabel: label };
                    calculatedDuration = differenceInDays(date.to, date.from);
            }
        }

        const calculatedTotalPrice = calculatedDuration * price;
        const fee = calculatedTotalPrice * (periodMargin / 100);

        return { pricePerPeriod: price, duration: calculatedDuration, totalPrice: calculatedTotalPrice, serviceFee: fee, finalPrice: calculatedTotalPrice + fee, priceLabel: label };

    }, [date, property, isForRent, rentalMargins, chaletBookingType, hotelBookingType, dayUseHours, monthlyDuration]);


    const getRentalPeriodLabel = (plural: boolean = false) => {
        const period = property.rentalPeriod;
        const chaletType = chaletBookingType;
        const hotelType = hotelBookingType;

        if (property.type === 'Chalet' && property.chaletPricing) {
            if (!chaletType) return '';
            if (plural) {
                switch (chaletType) {
                    case 'Daily': return duration > 1 ? t('nights') : t('night');
                    case 'Morning Shift': return t('morningShift');
                    case 'Night Shift': return t('nightShift');
                    case 'Day Use': return duration > 1 ? t('hours') : t('hour');
                }
            }
            return priceLabel;
        }

        if (property.type === 'Hotel' && property.hotelPricing) {
            if (!hotelType) return '';
            if (plural) {
                switch (hotelType) {
                    case 'Regular Night':
                    case 'Overnight': return duration > 1 ? t('nights') : t('night');
                    case 'Day Use': return duration > 1 ? t('hours') : t('hour');
                    case 'Weekly': return duration > 1 ? t('weeks') : t('week');
                    case 'Monthly': return duration > 1 ? t('months') : t('month');
                }
            }
            return priceLabel;
        }

        if (!period) return '';
        if (plural) {
            if (period === 'Monthly') return duration > 1 ? t('months') : t('month');
            if (period === 'Daily') return duration > 1 ? t('days') : t('day');
            if (period === 'Weekly') return duration > 1 ? t('weeks') : t('week');
            if (period === 'Yearly') return duration > 1 ? t('years') : t('year');
            return (period.toLowerCase().replace('ly', '') + 's').replace('ss', 's');
        }
        return priceLabel;
    }

    const handleReserveClick = () => {
        if (!user) {
            toast({ variant: 'destructive', title: t('pleaseLogIn'), description: t('loginRequired') });
            return;
        }
        if (!date || !date.from) {
            toast({ variant: 'destructive', title: t('selectDates'), description: t('selectDatesDesc') });
            return;
        }
        if (conflictError) {
            toast({ variant: 'destructive', title: t('bookingConflict'), description: conflictError });
            return;
        }
        if ((property.type === 'Chalet' || property.type === 'Hotel') && (chaletBookingType === 'Day Use' || hotelBookingType === 'Day Use') && dayUseHours <= 0) {
            toast({ variant: 'destructive', title: t('enterHours'), description: t('enterHoursDesc') });
            return;
        }

        setIsFormOpen(true);
    };

    const handleBookingSuccess = (bookingDetails: BookingFormValues) => {
        if (!date?.from) return;

        const endDate = date.to || date.from;

        const bookingType = property.type === 'Chalet' ? chaletBookingType : property.type === 'Hotel' ? hotelBookingType : property.rentalPeriod;

        const params = new URLSearchParams({
            propertyId: property.id,
            governorate: property.governorate,
            propertyTitle: property.title,
            price: finalPrice.toString(),
            currency: property.currency,
            startDate: formatISO(date.from),
            endDate: formatISO(endDate),
            guests: bookingDetails.guests.toString(),
            notes: bookingDetails.notes || '',
            buyerName: bookingDetails.fullName,
            buyerPhone: bookingDetails.phone,
            idNumber: bookingDetails.idNumber,
            birthDate: bookingDetails.birthDate,
        });
        if (bookingType) {
            params.set('bookingType', bookingType);
        }

        router.push(`/payment/new?${params.toString()}`);
        setDate(undefined);
        setIsFormOpen(false);
    }

    const handleContactSeller = async () => {
        if (!user || !userProfile || !firestore) {
            toast({ variant: 'destructive', title: t('pleaseLogIn'), description: t('loginRequired') });
            return;
        }
        setIsCreatingChat(true);

        try {
            const chatId = [user.uid, property.seller.uid].sort().join('_') + `_${property.id}`;

            const chatsQuery = query(
                collection(firestore, 'chats'),
                where('participantIds', 'array-contains', user.uid),
                where('propertyId', '==', property.id)
            );

            const existingChats = await getDocs(chatsQuery);

            let existingChat: Chat | null = null;
            for (const doc of existingChats.docs) {
                const chat = doc.data() as Chat;
                if (chat.participantIds.includes(property.seller.uid)) {
                    existingChat = { ...chat, id: doc.id };
                    break;
                }
            }

            if (existingChat) {
                openChat(existingChat.id);
            } else {
                const chatRef = doc(firestore, 'chats', chatId);
                const defaultPropertyImage = placeholderImages.find(img => img.id === 'property-1');

                const newChatData = {
                    propertyId: property.id,
                    propertyTitle: property.title,
                    propertyImage: property.images?.[0] || defaultPropertyImage?.imageUrl,
                    participantIds: [user.uid, property.seller.uid],
                    participants: {
                        [user.uid]: {
                            uid: user.uid,
                            name: `${userProfile.firstName} ${userProfile.lastName}`,
                            avatar: userProfile.photoURL || user.photoURL || '',
                        },
                        [property.seller.uid]: {
                            uid: property.seller.uid,
                            name: property.seller.name,
                            avatar: property.seller.avatar || '',
                        }
                    },
                    unreadCounts: {
                        [user.uid]: 0,
                        [property.seller.uid]: 0,
                    },
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };

                await setDoc(chatRef, newChatData);
                openChat(chatId);
            }
        } catch (error) {
            console.error("Error creating or navigating to chat:", error);
            toast({ variant: 'destructive', title: "Error", description: "Could not start chat. Please try again." });
        } finally {
            setIsCreatingChat(false);
        }
    };

    const handleDateChange = useCallback((range: DateRange | undefined) => {
        setDate(range);
    }, []);

    const handleDurationChange = useCallback((duration: number) => {
        setMonthlyDuration(duration);
    }, []);

    const handleConflictChange = useCallback((error: string | null) => {
        setConflictError(error);
    }, []);

    const renderBookingInterface = () => {
        if (property.type === 'Chalet' && property.chaletPricing) {
            return <ChaletBooking property={property} setDate={handleDateChange} date={date} bookedDates={bookedDateInfo as any} setBookingType={setChaletBookingType} setDayUseHours={setDayUseHours} onConflictChange={handleConflictChange} />;
        }
        if (property.type === 'Hotel' && property.hotelPricing) {
            return <HotelBooking property={property} setDate={handleDateChange} date={date} bookedDates={bookedDateInfo} setBookingType={setHotelBookingType} setDayUseHours={setDayUseHours} />;
        }

        switch (property.rentalPeriod) {
            case 'Daily':
            case 'Weekly':
                return <DailyWeeklyBooking property={property} setDate={handleDateChange} date={date} bookedDates={flatBookedDates} />;
            case 'Monthly':
                return <MonthlyBooking onDateChange={handleDateChange} onDurationChange={handleDurationChange} onConflictChange={handleConflictChange} bookedDates={bookedDateInfo} />;
            case 'Semi-Annually':
            case 'Yearly':
                return <BulkBooking period={property.rentalPeriod} onDateChange={handleDateChange} bookedDates={bookedDateInfo} />;
            default:
                return <DailyWeeklyBooking property={property} setDate={handleDateChange} date={date} bookedDates={flatBookedDates} />;
        }
    }

    const isReserveDisabled = () => {
        if (isOwner || marginsLoading || conflictError) return true;
        if (!date?.from) return true;
        if ((property.type === 'Chalet' && chaletBookingType === 'Day Use') || (property.type === 'Hotel' && hotelBookingType === 'Day Use')) {
            return dayUseHours <= 0;
        }

        if (property.rentalPeriod === 'Monthly') return monthlyDuration <= 0;

        if (!date.to && property.rentalPeriod !== 'Semi-Annually' && property.rentalPeriod !== 'Yearly' && chaletBookingType !== 'Morning Shift' && chaletBookingType !== 'Night Shift' && hotelBookingType !== 'Overnight' && chaletBookingType !== 'Daily') {
            return true;
        }


        return false;
    }

    const finalPricePerPeriod = property.type === 'Hotel' && property.hotelPricing ? (hotelBookingType ? (property.hotelPricing as any)[hotelBookingType.toLowerCase().replace(' ', '')] : 0) : pricePerPeriod;


    const renderPrice = (value: number) => {
        if (isNaN(value) || value === null) {
            return '--';
        }
        return new Intl.NumberFormat('en-US', { style: 'currency', currency: property.currency, minimumFractionDigits: 0 }).format(value);
    }

    return (
        <>
            <Card className="sticky top-24 shadow-lg">
                <CardHeader>
                    <CardTitle className="flex justify-between items-baseline">
                        <span className="text-2xl font-bold">
                            {renderPrice(finalPricePerPeriod || pricePerPeriod)}
                        </span>
                        <span className="text-sm font-normal text-muted-foreground">
                            {isForRent ? getRentalPeriodLabel() : ''}
                        </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isForRent ? (
                        <div className="grid gap-4">
                            {renderBookingInterface()}

                            {finalPrice > 0 && !isNaN(finalPrice) && !conflictError && (
                                <>
                                    <div className="space-y-2 text-sm pt-4">
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">{renderPrice(finalPricePerPeriod || pricePerPeriod)} x {duration} {getRentalPeriodLabel(true)}</span>
                                            <span>{renderPrice(totalPrice)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">{t('serviceFee')}</span>
                                            {marginsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <span>{renderPrice(serviceFee)}</span>}
                                        </div>
                                    </div>

                                    <div className="flex justify-between font-bold text-lg border-t pt-4">
                                        <span>{t('total')}</span>
                                        {marginsLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <span>{renderPrice(finalPrice)}</span>}
                                    </div>
                                </>
                            )}
                            {conflictError && (
                                <Alert variant="destructive" className="mt-4">
                                    <AlertDescription>{conflictError}</AlertDescription>
                                </Alert>
                            )}
                        </div>
                    ) : (
                        <div className="text-center text-muted-foreground p-4">
                            <p>This property is for sale.</p>
                            <p>Contact the seller to make an offer.</p>
                        </div>
                    )}
                </CardContent>
                <CardFooter>
                    {isForRent ? (
                        <Button className="w-full" size="lg" onClick={handleReserveClick} disabled={isReserveDisabled()}>
                            {marginsLoading ? <Loader2 className="animate-spin" /> : t('reserve')}
                        </Button>
                    ) : (
                        <Button className="w-full" size="lg" onClick={handleContactSeller} disabled={isOwner || isCreatingChat}>
                            {isCreatingChat ? <Loader2 className="animate-spin" /> : <MessageSquare />}
                            {t('contactSeller')}
                        </Button>
                    )}
                </CardFooter>
            </Card>
            {isForRent && date && (
                <BookingForm
                    isOpen={isFormOpen}
                    onOpenChange={setIsFormOpen}
                    property={property}
                    dateRange={{ from: date.from, to: date.to || date.from }}
                    totalPrice={finalPrice}
                    onBookingSuccess={handleBookingSuccess}
                    bookingType={property.type === 'Chalet' ? chaletBookingType : property.type === 'Hotel' ? hotelBookingType : property.rentalPeriod}
                />
            )}
        </>
    );
}
