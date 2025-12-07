
'use client';

import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useUser, useFirestore, useDoc } from '@/firebase';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useRef, useMemo } from 'react';
import { cities, propertyCategories, propertyTypes, rentalPeriods, finishingStatuses } from '@/lib/data';
import { addDoc, collection, Timestamp, writeBatch, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { LocateFixed, Loader2, Upload, X, Banknote, Landmark, Wallet } from 'lucide-react';
import Image from 'next/image';
import type { PropertyType, FeaturePricing } from '@/types';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';

const zodPropertyTypes = z.custom<PropertyType>((val) => propertyTypes.includes(val as PropertyType), {
  message: "Invalid property type",
});

const propertySchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters.'),
  description: z.string().min(20, 'Description must be at least 20 characters.'),
  type: zodPropertyTypes,
  for: z.enum(['Sale', 'Rent']),
  rentalPeriod: z.enum(rentalPeriods).optional(),
  price: z.coerce.number().min(0, 'Price must be a positive number.').optional(),
  currency: z.enum(['USD', 'ILS']),
  city: z.string().min(1, 'Please select a city.'),
  area: z.coerce.number().min(1, 'Area must be greater than 0.'),
  bedrooms: z.coerce.number().min(0).optional(),
  bathrooms: z.coerce.number().min(0).optional(),

  lat: z.coerce.number().refine(val => val !== 0, { message: 'Please select a location on the map.' }),
  lng: z.coerce.number().refine(val => val !== 0, { message: 'Please select a location on the map.' }),

  constructionYear: z.coerce.number().optional(),
  finishingStatus: z.enum(finishingStatuses).optional(),
  floorNumber: z.coerce.number().optional(),
  elevator: z.boolean().optional(),
  parkingSpots: z.coerce.number().min(0).optional(),

  chaletDailyPrice: z.coerce.number().optional(),
  chaletDailyDescription: z.string().optional(),
  chaletMorningPrice: z.coerce.number().optional(),
  chaletMorningDescription: z.string().optional(),
  chaletNightPrice: z.coerce.number().optional(),
  chaletNightDescription: z.string().optional(),
  chaletDayUsePrice: z.coerce.number().optional(),
  chaletDayUseDescription: z.string().optional(),

  hotelRegularNightPrice: z.coerce.number().optional(),
  hotelRegularNightDescription: z.string().optional(),
  hotelOvernightPrice: z.coerce.number().optional(),
  hotelOvernightDescription: z.string().optional(),
  hotelDayUsePrice: z.coerce.number().optional(),
  hotelDayUseDescription: z.string().optional(),
  hotelWeeklyPrice: z.coerce.number().optional(),
  hotelMonthlyPrice: z.coerce.number().optional(),

  isFeatured: z.boolean().default(false),
  featureDuration: z.enum(['1', '7', '30']).optional(),
  featurePaymentMethod: z.enum(['PalPay', 'Jawwal Pay', 'Bank Transfer']).optional(),
  featureTransactionCode: z.string().optional(),
})
  .superRefine((data, ctx) => {
    if (data.for === 'Rent' && !['Chalet', 'Hotel'].includes(data.type) && !data.rentalPeriod) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Rental period is required for this rental type.", path: ["rentalPeriod"] });
    }
    if (!['Chalet', 'Hotel'].includes(data.type)) {
      if (data.price === undefined || data.price < 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Price is required for this property type.", path: ["price"] });
      }
    }
    if (data.isFeatured) {
      if (!data.featureDuration) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Please select a duration for the feature.', path: ['featureDuration'] });
      }
      if (!data.featurePaymentMethod) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Please select a payment method.', path: ['featurePaymentMethod'] });
      }
      if (!data.featureTransactionCode || data.featureTransactionCode.trim() === '') {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Please enter the transaction code.', path: ['featureTransactionCode'] });
      }
    }
  });


export default function NewPropertyPage() {
  const { user, userProfile, loading, profileLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const t = useTranslations('NewProperty');
  const tCities = useTranslations('Cities');
  const tTypes = useTranslations('PropertyTypes');
  const tFinishing = useTranslations('FinishingStatus');
  const tRentalPeriods = useTranslations('RentalPeriods');
  const [mapCenter, setMapCenter] = useState<[number, number] | undefined>(undefined);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pricingRef = useMemo(() => firestore ? doc(firestore, 'settings/featurePricing') : null, [firestore]);
  const { data: featurePricingData, loading: featurePricingLoading } = useDoc(pricingRef);

  const LocationPickerMap = dynamic(() => import('@/components/property/LocationPickerMap'), {
    ssr: false,
    loading: () => <Skeleton className="h-[400px] w-full" />,
  });

  const form = useForm<z.infer<typeof propertySchema>>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      title: '',
      description: '',
      type: 'Apartment',
      for: 'Sale',
      price: 0,
      currency: 'USD',
      city: '',
      area: 0,
      bedrooms: 0,
      bathrooms: 0,
      isFeatured: false,
      lat: 0,
      lng: 0,
      constructionYear: '' as any,
      finishingStatus: undefined,
      floorNumber: '' as any,
      elevator: false,
      parkingSpots: 0,
      chaletDailyPrice: 0,
      chaletDailyDescription: '',
      chaletMorningPrice: 0,
      chaletMorningDescription: 'e.g., from 8 AM to 4 PM',
      chaletNightPrice: 0,
      chaletNightDescription: 'e.g., from 6 PM to 2 AM',
      chaletDayUsePrice: 0,
      chaletDayUseDescription: 'Price per hour, available from 12 PM to 6 PM',
      hotelRegularNightPrice: 0,
      hotelRegularNightDescription: 'Check-in 2 PM, Check-out 12 PM',
      hotelOvernightPrice: 0,
      hotelOvernightDescription: 'Check-in 8 PM, Check-out 10 AM',
      hotelDayUsePrice: 0,
      hotelDayUseDescription: 'Per hour, available from 10 AM to 6 PM',
      hotelWeeklyPrice: 0,
      hotelMonthlyPrice: 0,
      featureTransactionCode: '',
    },
  });

  const listingFor = form.watch('for');
  const selectedType = form.watch('type');
  const isFeatured = form.watch('isFeatured');
  const featureDuration = form.watch('featureDuration');
  const featurePrices = featurePricingData as FeaturePricing | null;

  const calculatedFeaturePrice = useMemo(() => {
    if (!featureDuration || !featurePrices) return 0;
    switch (featureDuration) {
      case '1': return featurePrices.priceFor1Day || 0;
      case '7': return featurePrices.priceFor7Days || 0;
      case '30': return featurePrices.priceFor30Days || 0;
      default: return 0;
    }
  }, [featureDuration, featurePrices]);

  const onLocationSelectRef = useRef(form.setValue);
  onLocationSelectRef.current = form.setValue;

  const handleLocationSelect = (lat: number, lng: number) => {
    onLocationSelectRef.current('lat', lat, { shouldValidate: true });
    onLocationSelectRef.current('lng', lng, { shouldValidate: true });
  };

  const handleGetCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setMapCenter([latitude, longitude]);
          form.setValue('lat', latitude, { shouldValidate: true });
          form.setValue('lng', longitude, { shouldValidate: true });
          toast({
            title: t('locationFound'),
            description: t('locationFoundDesc'),
          });
        },
        (error) => {
          toast({
            variant: "destructive",
            title: t('couldNotGetLocation'),
            description: t('locationPermissionDenied'),
          });
        }
      );
    } else {
      toast({
        variant: "destructive",
        title: t('geolocationNotSupported'),
        description: t('geolocationNotSupportedDesc'),
      });
    }
  };

  const handleCityChange = (cityName: string) => {
    form.setValue('city', cityName);
    const city = cities.find(c => c.name === cityName);
    if (city) {
      setMapCenter([city.lat, city.lng]);
    }
  }

  useEffect(() => {
    if (loading || profileLoading) {
      return;
    }
    if (!user) {
      router.push('/');
      return;
    }
    if (userProfile?.role !== 'seller' && userProfile?.role !== 'admin') {
      toast({
        variant: 'destructive',
        title: t('accessDenied'),
        description: t('mustBeSeller'),
      });
      router.push('/');
    }
  }, [user, userProfile, loading, profileLoading, router, toast]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setImageFiles(prev => [...prev, ...filesArray]);

      const previewsArray = filesArray.map(file => URL.createObjectURL(file));
      setImagePreviews(prev => [...prev, ...previewsArray]);
    }
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => {
      const newPreviews = prev.filter((_, i) => i !== index);
      URL.revokeObjectURL(prev[index]); // Clean up memory
      return newPreviews;
    });
  };

  async function uploadImagesToImgBB(files: File[]): Promise<string[]> {
    const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    if (!apiKey) {
      toast({
        variant: "destructive",
        title: "Could not upload image(s).",
      });
      return [];
    }

    const uploadPromises = files.map(async (file) => {
      const formData = new FormData();
      formData.append('image', file);
      try {
        const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
          method: 'POST',
          body: formData,
        });
        if (!response.ok) {
          throw new Error(`Failed to upload image: ${response.statusText}`);
        }
        const result = await response.json();
        if (result.success) {
          return result.data.url;
        } else {
          throw new Error(`ImgBB error: ${result.error.message}`);
        }
      } catch (error) {
        console.error('Image upload failed:', error);
        return null;
      }
    });

    const urls = (await Promise.all(uploadPromises)).filter((url): url is string => url !== null);
    if (urls.length !== files.length) {
      toast({
        variant: 'destructive',
        title: 'Image Upload Failed',
        description: 'Some images could not be uploaded.',
      });
    }
    return urls;
  }

  async function onSubmit(values: z.infer<typeof propertySchema>) {
    if (!firestore || !user || !userProfile) {
      toast({
        variant: "destructive",
        title: "Submission Error",
        description: "User data is not available. Please try logging in again.",
      });
      return;
    }

    if (imageFiles.length === 0) {
      toast({
        variant: 'destructive',
        title: t('noImagesSelected'),
        description: t('uploadAtLeastOne')
      });
      return;
    }

    const isFormValid = await form.trigger();
    if (!isFormValid) {
      return;
    }

    try {
      const imageUrls = await uploadImagesToImgBB(imageFiles);
      if (imageUrls.length !== imageFiles.length) {
        return; // Stop if image upload failed for some images
      }

      const cityData = cities.find(c => c.name === values.city);
      if (!cityData) {
        toast({ variant: 'destructive', title: t('invalidCity'), description: t('invalidCityDesc') });
        return;
      }

      const batch = writeBatch(firestore);

      const propertiesCollectionRef = collection(firestore, 'properties', cityData.governorate, 'listings');
      const propertyDocRef = doc(propertiesCollectionRef);

      const {
        lat, lng,
        isFeatured, featureDuration, featurePaymentMethod, featureTransactionCode,
        ...propertyData
      } = values;

      const sellerName = `${userProfile.firstName} ${userProfile.lastName}`;
      const sellerAvatar = userProfile.photoURL || user.photoURL || 'https://i.ibb.co/PvtLB8xW/pexels-alex-staudinger-829197-1732414.jpg';

      let newPropertyData: any = {
        ...propertyData,
        location: { lat, lng },
        status: 'pending',
        seller: { uid: user.uid, name: sellerName, avatar: sellerAvatar },
        images: imageUrls,
        isFeatured: false,
        createdAt: Timestamp.now(),
      };

      const chaletKeys = ['chaletDailyPrice', 'chaletDailyDescription', 'chaletMorningPrice', 'chaletMorningDescription', 'chaletNightPrice', 'chaletNightDescription', 'chaletDayUsePrice', 'chaletDayUseDescription'];
      const hotelKeys = ['hotelRegularNightPrice', 'hotelRegularNightDescription', 'hotelOvernightPrice', 'hotelOvernightDescription', 'hotelDayUsePrice', 'hotelDayUseDescription', 'hotelWeeklyPrice', 'hotelMonthlyPrice'];

      if (values.type === 'Chalet') {
        newPropertyData.chaletPricing = {
          daily: values.chaletDailyPrice, dailyDescription: values.chaletDailyDescription,
          morningShift: values.chaletMorningPrice, morningShiftDescription: values.chaletMorningDescription,
          nightShift: values.chaletNightPrice, nightShiftDescription: values.chaletNightDescription,
          dayUse: values.chaletDayUsePrice, dayUseDescription: values.chaletDayUseDescription,
        };
        delete newPropertyData.rentalPeriod;
        delete newPropertyData.price;
        hotelKeys.forEach(key => delete newPropertyData[key]);

      } else if (values.type === 'Hotel') {
        newPropertyData.hotelPricing = {
          regularNight: values.hotelRegularNightPrice, regularNightDescription: values.hotelRegularNightDescription,
          overnight: values.hotelOvernightPrice, overnightDescription: values.hotelOvernightDescription,
          dayUse: values.hotelDayUsePrice, dayUseDescription: values.hotelDayUseDescription,
          weekly: values.hotelWeeklyPrice, monthly: values.hotelMonthlyPrice,
        };
        delete newPropertyData.rentalPeriod;
        delete newPropertyData.price;
        chaletKeys.forEach(key => delete newPropertyData[key]);
      } else {
        if (values.for === 'Sale') delete newPropertyData.rentalPeriod;
        chaletKeys.forEach(key => delete newPropertyData[key]);
        hotelKeys.forEach(key => delete newPropertyData[key]);
      }

      // Clean up any remaining undefined values
      for (const key of Object.keys(newPropertyData)) {
        if (newPropertyData[key] === undefined) {
          delete newPropertyData[key];
        }
      }

      batch.set(propertyDocRef, newPropertyData);

      if (values.isFeatured && values.featureDuration && values.featurePaymentMethod && values.featureTransactionCode) {
        const featureRequestRef = doc(collection(firestore, 'featureRequests'));
        const durationDays = parseInt(values.featureDuration, 10);

        const featurePricing = featurePricingData as FeaturePricing;
        let calculatedPrice = 0;
        if (featurePricing) {
          if (durationDays === 1) calculatedPrice = featurePricing.priceFor1Day;
          else if (durationDays === 7) calculatedPrice = featurePricing.priceFor7Days;
          else if (durationDays === 30) calculatedPrice = featurePricing.priceFor30Days;
        }

        const featureRequestData = {
          propertyId: propertyDocRef.id,
          propertyTitle: values.title,
          governorate: cityData.governorate,
          userId: user.uid,
          durationDays: durationDays,
          calculatedPrice: calculatedPrice,
          currency: values.currency, // Should be USD as per pricing
          paymentMethod: values.featurePaymentMethod,
          transactionCode: values.featureTransactionCode,
          status: 'pending',
          createdAt: Timestamp.now(),
        };
        batch.set(featureRequestRef, featureRequestData);
      }

      await batch.commit();

      toast({
        title: t('propertySubmitted'),
        description: t('propertySubmittedDesc') + (values.isFeatured ? ' Your feature request is also pending.' : ''),
      });
      router.push(`/seller/${user.uid}`);
    } catch (serverError) {
      console.error(serverError);
      const permissionError = new FirestorePermissionError({
        path: `properties/... or featureRequests/...`,
        operation: 'create',
        requestResourceData: "New property and/or feature request data",
      });
      errorEmitter.emit('permission-error', permissionError);
    }
  }

  if (loading || profileLoading) {
    return (
      <div className="container mx-auto py-8 text-center">
        <p>Verifying access...</p>
      </div>
    );
  }

  if (!user || (userProfile?.role !== 'seller' && userProfile?.role !== 'admin')) {
    return null;
  }

  const showBuildingDetails = !['Land', 'Plot', 'Farm'].includes(selectedType);
  const showMultiUnitDetails = ['Building', 'Apartment', 'Office', 'Floor'].includes(selectedType);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="font-headline text-3xl">{t('title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField control={form.control} name="title" render={({ field }) => (<FormItem><FormLabel>{t('propertyTitle')}</FormLabel><FormControl><Input placeholder={t('propertyTitlePlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>)} />
              <FormField control={form.control} name="description" render={({ field }) => (<FormItem><FormLabel>{t('description')}</FormLabel><FormControl><Textarea placeholder={t('descriptionPlaceholder')} rows={6} {...field} /></FormControl><FormMessage /></FormItem>)} />

              <FormItem>
                <FormLabel>{t('propertyImages')}</FormLabel>
                <FormControl>
                  <div className="flex flex-col items-center justify-center w-full">
                    <div className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer bg-muted hover:bg-accent" onClick={() => fileInputRef.current?.click()} >
                      <div className="flex flex-col items-center justify-center pt-5 pb-6"><Upload className="w-8 h-8 mb-4 text-muted-foreground" /><p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">{t('clickToUpload')}</span> {t('dragAndDrop')}</p><p className="text-xs text-muted-foreground">{t('imageFormats')}</p></div>
                    </div>
                    <Input ref={fileInputRef} id="dropzone-file" type="file" className="hidden" multiple onChange={handleImageChange} accept="image/png, image/jpeg, image/gif" />
                  </div>
                </FormControl>
                {imagePreviews.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 mt-4">
                    {imagePreviews.map((preview, index) => (
                      <div key={index} className="relative group aspect-square">
                        <Image src={preview} alt={`Preview ${index + 1}`} fill className="object-cover rounded-md" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                          <Button type="button" variant="destructive" size="icon" onClick={() => removeImage(index)}><X className="h-4 w-4" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <FormMessage />
              </FormItem>

              <div className="grid md:grid-cols-3 gap-8">
                <FormField control={form.control} name="type" render={({ field }) => (<FormItem><FormLabel>{t('propertyType')}</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder={t('selectType')} /></SelectTrigger></FormControl><SelectContent>{Object.entries(propertyCategories).map(([category, types]) => (<SelectGroup key={category}><SelectLabel>{category}</SelectLabel>{types.map(propertyType => <SelectItem key={propertyType} value={propertyType}>{tTypes(propertyType)}</SelectItem>)}</SelectGroup>))}</SelectContent></Select><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="for" render={({ field }) => (<FormItem><FormLabel>{t('listingFor')}</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder={t('saleOrRent')} /></SelectTrigger></FormControl><SelectContent><SelectItem value="Sale">{t('sale')}</SelectItem><SelectItem value="Rent">{t('rent')}</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="city" render={({ field }) => (<FormItem><FormLabel>{t('city')}</FormLabel><Select onValueChange={handleCityChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder={t('selectCity')} /></SelectTrigger></FormControl><SelectContent>{cities.map(city => (<SelectItem key={city.name} value={city.name}>{tCities(city.name)}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)} />
              </div>

              <div className="space-y-4 rounded-lg border p-4">
                <div className="flex justify-between items-center"><FormLabel>{t('priceCurrency')}</FormLabel><FormField control={form.control} name="currency" render={({ field }) => (<FormItem className="w-1/3"><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder={t('currency')} /></SelectTrigger></FormControl><SelectContent><SelectItem value="USD">USD</SelectItem><SelectItem value="ILS">ILS</SelectItem></SelectContent></Select><FormMessage /></FormItem>)} /></div>
                <div className="grid md:grid-cols-1 gap-8"><div className="md:col-span-2">{listingFor === 'Rent' && selectedType === 'Chalet' && (<Card className="bg-muted/50"><CardHeader><CardTitle className="text-lg">{t('chaletPricing')}</CardTitle><FormDescription>{t('chaletPricingDesc')}</FormDescription></CardHeader><CardContent className="space-y-4"><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="chaletDailyPrice" render={({ field }) => (<FormItem><FormLabel>{t('fullDay')}</FormLabel><FormControl><Input type="number" placeholder="500" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="chaletDailyDescription" render={({ field }) => (<FormItem><FormLabel>{t('fullDayDesc')}</FormLabel><FormControl><Input placeholder="e.g., Check-in 2 PM" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="chaletMorningPrice" render={({ field }) => (<FormItem><FormLabel>{t('morningShift')}</FormLabel><FormControl><Input type="number" placeholder="250" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="chaletMorningDescription" render={({ field }) => (<FormItem><FormLabel>{t('morningDesc')}</FormLabel><FormControl><Input placeholder="e.g., 8 AM to 4 PM" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="chaletNightPrice" render={({ field }) => (<FormItem><FormLabel>{t('nightShift')}</FormLabel><FormControl><Input type="number" placeholder="300" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="chaletNightDescription" render={({ field }) => (<FormItem><FormLabel>{t('nightDesc')}</FormLabel><FormControl><Input placeholder="e.g., 6 PM to 2 AM" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="chaletDayUsePrice" render={({ field }) => (<FormItem><FormLabel>{t('dayUse')}</FormLabel><FormControl><Input type="number" placeholder="50" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="chaletDayUseDescription" render={({ field }) => (<FormItem><FormLabel>{t('dayUseDesc')}</FormLabel><FormControl><Input placeholder="e.g., 10 AM to 6 PM" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div></CardContent></Card>)}{listingFor === 'Rent' && selectedType === 'Hotel' && (<Card className="bg-muted/50"><CardHeader><CardTitle className="text-lg">{t('hotelPricing')}</CardTitle><FormDescription>{t('hotelPricingDesc')}</FormDescription></CardHeader><CardContent className="space-y-4"><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="hotelRegularNightPrice" render={({ field }) => (<FormItem><FormLabel>{t('regularNight')}</FormLabel><FormControl><Input type="number" placeholder="100" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="hotelRegularNightDescription" render={({ field }) => (<FormItem><FormLabel>{t('regularNightDesc')}</FormLabel><FormControl><Input placeholder="Check-in 2 PM" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="hotelOvernightPrice" render={({ field }) => (<FormItem><FormLabel>{t('overnight')}</FormLabel><FormControl><Input type="number" placeholder="80" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="hotelOvernightDescription" render={({ field }) => (<FormItem><FormLabel>{t('overnightDesc')}</FormLabel><FormControl><Input placeholder="Check-in 8 PM" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="hotelDayUsePrice" render={({ field }) => (<FormItem><FormLabel>{t('dayUse')}</FormLabel><FormControl><Input type="number" placeholder="20" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="hotelDayUseDescription" render={({ field }) => (<FormItem><FormLabel>{t('dayUseDesc')}</FormLabel><FormControl><Input placeholder="10 AM to 6 PM" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div><FormField control={form.control} name="hotelWeeklyPrice" render={({ field }) => (<FormItem><FormLabel>{t('weeklyRate')}</FormLabel><FormControl><Input type="number" placeholder="600" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="hotelMonthlyPrice" render={({ field }) => (<FormItem><FormLabel>{t('monthlyRate')}</FormLabel><FormControl><Input type="number" placeholder="2000" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></CardContent></Card>)}{listingFor === 'Rent' && !['Chalet', 'Hotel'].includes(selectedType) && (<div className="grid grid-cols-2 gap-4"><FormField control={form.control} name="rentalPeriod" render={({ field }) => (<FormItem><FormLabel>{t('rentalPeriod')}</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder={t('selectRentalPeriod')} /></SelectTrigger></FormControl><SelectContent>{rentalPeriods.map(period => (<SelectItem key={period} value={period}>{tRentalPeriods(period)}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem>)} /><FormField control={form.control} name="price" render={({ field }) => (<FormItem><FormLabel>{t('pricePerPeriod')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div>)}{listingFor === 'Sale' && !['Chalet', 'Hotel'].includes(selectedType) && (<FormField control={form.control} name="price" render={({ field }) => (<FormItem><FormLabel>{t('totalPrice')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />)}</div></div>
              </div>

              <FormField control={form.control} name="area" render={({ field }) => (<FormItem><FormLabel>{t('area')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />

              {showBuildingDetails && (<div className="grid md:grid-cols-2 gap-8"><FormField control={form.control} name="bedrooms" render={({ field }) => (<FormItem><FormLabel>{t('bedrooms')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="bathrooms" render={({ field }) => (<FormItem><FormLabel>{t('bathrooms')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="constructionYear" render={({ field }) => (<FormItem><FormLabel>{t('constructionYear')}</FormLabel><FormControl><Input type="number" placeholder={(new Date().getFullYear()).toString()} {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="finishingStatus" render={({ field }) => (<FormItem><FormLabel>{t('finishingStatus')}</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder={t('selectStatus')} /></SelectTrigger></FormControl><SelectContent>{finishingStatuses.map(status => <SelectItem key={status} value={status}>{tFinishing(status)}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem>)} /><FormField control={form.control} name="parkingSpots" render={({ field }) => (<FormItem><FormLabel>{t('parkingSpots')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /></div>)}
              {showMultiUnitDetails && (<div className="grid md:grid-cols-2 gap-8"><FormField control={form.control} name="floorNumber" render={({ field }) => (<FormItem><FormLabel>{t('floorNumber')}</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} /><FormField control={form.control} name="elevator" render={({ field }) => (<FormItem className="flex flex-row items-center justify-between rounded-lg border p-4"><div className="space-y-0.5"><FormLabel className="text-base">{t('elevatorAvailable')}</FormLabel></div><FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl></FormItem>)} /></div>)}
              <FormField name="lat" render={() => (<FormItem><div className="flex justify-between items-center"><div><FormLabel>{t('propertyLocation')}</FormLabel><FormDescription>{t('locationDescription')}</FormDescription></div><Button type="button" variant="outline" onClick={handleGetCurrentLocation}><LocateFixed className="mr-2 h-4 w-4" /> {t('useCurrentLocation')}</Button></div><FormControl><div className="relative z-10"><LocationPickerMap onLocationSelect={handleLocationSelect} center={mapCenter} /></div></FormControl><div className="p-3 border rounded-lg bg-muted text-muted-foreground text-sm mt-2 flex justify-around"><p><b>{t('latitude')}:</b> {form.watch('lat').toFixed(6)}</p><p><b>{t('longitude')}:</b> {form.watch('lng').toFixed(6)}</p></div><FormMessage /></FormItem>)} />
              <FormField control={form.control} name="lat" render={({ field }) => <Input type="hidden" {...field} />} />
              <FormField control={form.control} name="lng" render={({ field }) => <Input type="hidden" {...field} />} />

              <Separator />

              <FormField
                control={form.control}
                name="isFeatured"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start justify-between rounded-lg border p-4">
                    <div className="space-y-1">
                      <FormLabel className="text-base">{t('featureProperty')}</FormLabel>
                      <FormDescription>
                        {t('featureDescription')}
                      </FormDescription>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )}
              />

              {isFeatured && (
                <Card className="bg-secondary/50">
                  <CardHeader>
                    <CardTitle>{t('featureYourProperty')}</CardTitle>
                    <CardDescription>{t('featureDurationDesc')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="featureDuration"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('featureDuration')}</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger disabled={featurePricingLoading}>
                                <SelectValue placeholder={t('selectDuration')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="1">{t('oneDay')}</SelectItem>
                              <SelectItem value="7">{t('sevenDays')}</SelectItem>
                              <SelectItem value="30">{t('thirtyDays')}</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {featurePricingLoading && <Loader2 className='h-5 w-5 animate-spin' />}
                    {featureDuration && !featurePricingLoading && (
                      <div className="text-2xl font-bold text-center p-4 bg-background rounded-md">
                        Total: ${calculatedFeaturePrice}
                      </div>
                    )}

                    <FormField
                      control={form.control}
                      name="featurePaymentMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('paymentMethod')}</FormLabel>
                          <FormControl>
                            <RadioGroup onValueChange={field.onChange} value={field.value} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <Label htmlFor="palpay-feature" className="flex items-center gap-3 rounded-lg border bg-background p-4 hover:bg-accent has-[[data-state=checked]]:border-primary transition-all"><RadioGroupItem value="PalPay" id="palpay-feature" /><Banknote className="h-6 w-6 text-[#DC186D]" /> {t('methodPalPay')}</Label>
                              <Label htmlFor="jawwalpay-feature" className="flex items-center gap-3 rounded-lg border bg-background p-4 hover:bg-accent has-[[data-state=checked]]:border-primary transition-all"><RadioGroupItem value="Jawwal Pay" id="jawwalpay-feature" /><Wallet className="h-6 w-6 text-[#93d500]" /> {t('methodJawwalPay')}</Label>
                              <Label htmlFor="bank-feature" className="flex items-center gap-3 rounded-lg border bg-background p-4 hover:bg-accent has-[[data-state=checked]]:border-primary transition-all"><RadioGroupItem value="Bank Transfer" id="bank-feature" /><Landmark className="h-6 w-6 text-[#1F50FF]" /> {t('methodBankTransfer')}</Label>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="featureTransactionCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('transactionCode')}</FormLabel>
                          <FormDescription>{t('transactionCodeDesc')}</FormDescription>
                          <FormControl>
                            <Input placeholder={t('transactionCodePlaceholder')} {...field} className="text-center font-mono tracking-widest h-12 text-lg" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              )}


              <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('submitting')}</> : t('submitForReview')}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}


