'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { format, subYears } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useUser } from '@/firebase';
import type { Property, ChaletRentalType, HotelRentalType, RentalPeriod } from '@/types';
import type { DateRange } from 'react-day-picker';
import { Loader2 } from 'lucide-react';
import { Checkbox } from '../ui/checkbox';
import Link from 'next/link';

// ... imports
import { useTranslations } from 'next-intl';

// Base schema for type inference
const baseBookingFormSchema = z.object({
  fullName: z.string(),
  idNumber: z.string(),
  birthDate: z.string(),
  phone: z.string(),
  guests: z.number(),
  notes: z.string().optional(),
  agreedToTerms: z.boolean(),
});

export type BookingFormValues = z.infer<typeof baseBookingFormSchema>;

interface BookingFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  property: Property;
  dateRange: DateRange;
  totalPrice: number;
  onBookingSuccess: (details: BookingFormValues) => void;
  bookingType?: ChaletRentalType | HotelRentalType | RentalPeriod;
}

export default function BookingForm({
  isOpen,
  onOpenChange,
  property,
  dateRange,
  totalPrice,
  onBookingSuccess,
  bookingType
}: BookingFormProps) {
  const { userProfile } = useUser();
  const t = useTranslations('BookingForm');

  const bookingFormSchema = z.object({
    fullName: z.string().min(3, t('fullNameReq')).refine(name => name.trim().split(/\s+/).length >= 3, {
      message: t('fullNameInvalid'),
    }),
    idNumber: z.string().min(9, t('idReq')).max(9, t('idLength')),
    birthDate: z.string().refine(date => new Date(date) <= subYears(new Date(), 18), {
      message: t('ageError'),
    }),
    phone: z.string().regex(/^(05[69])\d{7}$/, t('phoneInvalid')),
    guests: z.coerce.number().min(1, t('guestsReq')),
    notes: z.string().optional(),
    agreedToTerms: z.boolean().refine(val => val === true, {
      message: t('termsReq'),
    }),
  });

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues: {
      fullName: userProfile ? `${userProfile.firstName} ${userProfile.lastName}` : '',
      idNumber: '',
      birthDate: '',
      phone: '',
      guests: 1,
      notes: '',
      agreedToTerms: false,
    },
  });

  const onSubmit = async (values: BookingFormValues) => {
    onBookingSuccess(values);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md z-[100]">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>
            {t('description')}
          </DialogDescription>
        </DialogHeader>
        <div className="text-sm p-4 bg-secondary rounded-md space-y-2">
          <p><strong>{t('property')}</strong> {property.title}</p>
          <p><strong>{t('dates')}</strong> {dateRange.from && format(dateRange.from, "LLL dd, y")} - {dateRange.to && format(dateRange.to, "LLL dd, y")}</p>
          <p className="font-bold"><strong>{t('totalPrice')}</strong> {new Intl.NumberFormat('en-US', { style: 'currency', currency: property.currency, minimumFractionDigits: 0 }).format(totalPrice)}</p>
        </div>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[60vh] overflow-y-auto">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('fullName')}</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder={t('fullNamePlaceholder')} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="idNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('idNumber')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('idPlaceholder')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="birthDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('birthDate')}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('phone')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('phonePlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="guests"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('guests')}</FormLabel>
                  <FormControl>
                    <Input type="number" min="1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('notes')}</FormLabel>
                  <FormControl>
                    <Textarea placeholder={t('notesPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="agreedToTerms"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      {t('agreeTo')} <Link href="/policies" target="_blank" className="underline hover:text-primary">{t('terms')}</Link>.
                    </FormLabel>
                    <FormMessage />
                  </div>
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4 pr-0">
              <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('submitting')}</> : t('proceedToPayment')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
