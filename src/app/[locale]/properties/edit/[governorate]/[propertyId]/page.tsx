

'use client';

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
import { useUser, useFirestore } from '@/firebase';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, useRef, useCallback } from 'react';
import { cities, propertyCategories, propertyTypes, rentalPeriods, finishingStatuses } from '@/lib/data';
import { doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import { LocateFixed, Loader2, Upload, X, Trash2, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import type { Property, PropertyType } from '@/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { format } from 'date-fns';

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
  images: z.array(z.string()).optional(),
  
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
}).superRefine((data, ctx) => {
    if (data.for === 'Rent' && !['Chalet', 'Hotel'].includes(data.type) && !data.rentalPeriod) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Rental period is required for this rental type.", path: ["rentalPeriod"] });
    }
    if (!['Chalet', 'Hotel'].includes(data.type)) {
       if (data.price === undefined || data.price < 0) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Price is required for this property type.", path: ["price"] });
       }
    }
});


export default function EditPropertyPage() {
  const { user, userProfile, loading, profileLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const params = useParams();
  
  const governorateParam = params.governorate as string;
  const propertyId = params.propertyId as string;
  
  const governorate = decodeURIComponent(governorateParam);

  const { toast } = useToast();
  const [property, setProperty] = useState<Property | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [mapCenter, setMapCenter] = useState<[number, number] | undefined>(undefined);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      images: [],
    },
  });

  const fetchProperty = useCallback(async () => {
    if (!firestore || typeof governorate !== 'string' || typeof propertyId !== 'string') return;
    setPageLoading(true);
    const propRef = doc(firestore, 'properties', governorate, 'listings', propertyId);
    const docSnap = await getDoc(propRef);

    if (docSnap.exists()) {
      const data = docSnap.data() as Property;
      setProperty(data);
      form.reset({
        ...data,
        lat: data.location.lat,
        lng: data.location.lng,
        isFeatured: !!data.isFeatured, // Set initial state for the switch
        chaletDailyPrice: data.chaletPricing?.daily,
        chaletDailyDescription: data.chaletPricing?.dailyDescription,
        chaletMorningPrice: data.chaletPricing?.morningShift,
        chaletMorningDescription: data.chaletPricing?.morningShiftDescription,
        chaletNightPrice: data.chaletPricing?.nightShift,
        chaletNightDescription: data.chaletPricing?.nightShiftDescription,
        chaletDayUsePrice: data.chaletPricing?.dayUse,
        chaletDayUseDescription: data.chaletPricing?.dayUseDescription,
        hotelRegularNightPrice: data.hotelPricing?.regularNight,
        hotelRegularNightDescription: data.hotelPricing?.regularNightDescription,
        hotelOvernightPrice: data.hotelPricing?.overnight,
        hotelOvernightDescription: data.hotelPricing?.overnightDescription,
        hotelDayUsePrice: data.hotelPricing?.dayUse,
        hotelDayUseDescription: data.hotelPricing?.dayUseDescription,
        hotelWeeklyPrice: data.hotelPricing?.weekly,
        hotelMonthlyPrice: data.hotelPricing?.monthly,
      });
      setImagePreviews(data.images || []);
      setMapCenter([data.location.lat, data.location.lng]);
    } else {
      toast({ variant: 'destructive', title: 'Error', description: 'Property not found.' });
      router.push('/');
    }
    setPageLoading(false);
  }, [firestore, governorate, propertyId, form, router, toast]);

  useEffect(() => {
    fetchProperty();
  }, [fetchProperty]);
  
  useEffect(() => {
    if (loading || profileLoading) return;
    if (!user) {
      router.push('/');
      return;
    }
    if (property && user.uid !== property.seller.uid && userProfile?.role !== 'admin') {
      toast({ variant: 'destructive', title: 'Access Denied', description: "You don't have permission to edit this property."});
      router.push('/');
    }
  }, [user, userProfile, property, loading, profileLoading, router, toast]);
  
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
          toast({ title: "Location Found!", description: "Your location has been set." });
        },
        () => toast({ variant: "destructive", title: "Could Not Get Location" })
      );
    }
  };

  const handleCityChange = (cityName: string) => {
    form.setValue('city', cityName);
    const city = cities.find(c => c.name === cityName);
    if (city) {
      setMapCenter([city.lat, city.lng]);
    }
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setImageFiles(prev => [...prev, ...filesArray]);
      const previewsArray = filesArray.map(file => URL.createObjectURL(file));
      setImagePreviews(prev => [...prev, ...previewsArray]);
    }
  };

  const removeImage = (index: number, isExisting: boolean) => {
    if (isExisting) {
        setImagePreviews(prev => prev.filter((_, i) => i !== index));
    } else {
        const fileIndex = index - (imagePreviews.length - imageFiles.length);
        setImageFiles(prev => prev.filter((_, i) => i !== fileIndex));
        setImagePreviews(prev => {
            const newPreviews = prev.filter((_, i) => i !== index);
            URL.revokeObjectURL(prev[index]);
            return newPreviews;
        });
    }
};


  async function uploadImagesToImgBB(files: File[]): Promise<string[]> {
    if (files.length === 0) return [];
    const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
    if (!apiKey) {
      toast({ variant: "destructive", title: "Image upload failed.", description: "API key is not configured." });
      return [];
    }
    const uploadPromises = files.map(file => {
      const formData = new FormData();
      formData.append('image', file);
      return fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, { method: 'POST', body: formData })
        .then(res => res.json())
        .then(result => {
          if (result.success) return result.data.url;
          throw new Error(result.error.message);
        })
        .catch(err => { console.error('Image upload failed:', err); return null; });
    });
    const urls = (await Promise.all(uploadPromises)).filter((url): url is string => url !== null);
    if (urls.length !== files.length) {
      toast({ variant: 'destructive', title: 'Image Upload Failed', description: 'Some images could not be uploaded.' });
    }
    return urls;
  }

  async function onSubmit(values: z.infer<typeof propertySchema>) {
    if (!firestore || !user || !userProfile || !property || typeof governorate !== 'string' || typeof propertyId !== 'string') return;

    try {
      const newImageUrls = await uploadImagesToImgBB(imageFiles);
      const existingImageUrls = imagePreviews.filter(p => !p.startsWith('blob:'));
      const finalImageUrls = [...existingImageUrls, ...newImageUrls];

      const { lat, lng, isFeatured, ...propertyData } = values;
      
      let updateData: any = {
        ...propertyData,
        location: { lat, lng },
        images: finalImageUrls,
        updatedAt: Timestamp.now(),
        status: userProfile.role === 'admin' ? property.status : 'pending',
        isFeatured: property.isFeatured, // Keep original featured status
      };
      
      const chaletKeys = ['chaletDailyPrice', 'chaletDailyDescription', 'chaletMorningPrice', 'chaletMorningDescription', 'chaletNightPrice', 'chaletNightDescription', 'chaletDayUsePrice', 'chaletDayUseDescription'];
      const hotelKeys = ['hotelRegularNightPrice', 'hotelRegularNightDescription', 'hotelOvernightPrice', 'hotelOvernightDescription', 'hotelDayUsePrice', 'hotelDayUseDescription', 'hotelWeeklyPrice', 'hotelMonthlyPrice'];

      if (values.type === 'Chalet') {
          updateData.chaletPricing = {
              daily: values.chaletDailyPrice, dailyDescription: values.chaletDailyDescription,
              morningShift: values.chaletMorningPrice, morningShiftDescription: values.chaletMorningDescription,
              nightShift: values.chaletNightPrice, nightShiftDescription: values.chaletNightDescription,
              dayUse: values.chaletDayUsePrice, dayUseDescription: values.chaletDayUseDescription,
          };
          delete updateData.rentalPeriod;
          delete updateData.price;
          hotelKeys.forEach(key => delete updateData[key]);
      } else if (values.type === 'Hotel') {
          updateData.hotelPricing = {
              regularNight: values.hotelRegularNightPrice, regularNightDescription: values.hotelRegularNightDescription,
              overnight: values.hotelOvernightPrice, overnightDescription: values.hotelOvernightDescription,
              dayUse: values.hotelDayUsePrice, dayUseDescription: values.hotelDayUseDescription,
              weekly: values.hotelWeeklyPrice, monthly: values.hotelMonthlyPrice,
          };
          delete updateData.rentalPeriod;
          delete updateData.price;
          chaletKeys.forEach(key => delete updateData[key]);
      } else {
           if (values.for === 'Sale') delete updateData.rentalPeriod;
           chaletKeys.forEach(key => delete updateData[key]);
           hotelKeys.forEach(key => delete updateData[key]);
      }

      for (const key of Object.keys(updateData)) {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      }

      const propRef = doc(firestore, 'properties', governorate, 'listings', propertyId);
      await updateDoc(propRef, updateData);
      
      toast({ 
        title: 'Property Updated!', 
        description: userProfile.role === 'admin' 
          ? 'The property details have been saved.'
          : 'Your property has been submitted for re-approval.' 
      });
      
      const redirectUrl = userProfile.role === 'admin' ? '/admin' : `/seller/${user.uid}`;
      router.push(redirectUrl);
      router.refresh();

    } catch (serverError) {
      console.error("Error updating property:", serverError);
      
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: "An unexpected error occurred. You may not have permission to perform this action.",
      });

      const permissionError = new FirestorePermissionError({
        path: `properties/${governorate}/listings/${propertyId}`,
        operation: 'update',
        requestResourceData: values,
      });
      errorEmitter.emit('permission-error', permissionError);
    }
  }

  if (pageLoading || !property) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-16 w-1/2 mx-auto mb-8" />
        <Card className="max-w-4xl mx-auto">
          <CardContent className="p-8 space-y-8">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
            <div className="grid grid-cols-3 gap-8">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  const isCurrentlyFeatured = property?.isFeatured && property.featuredUntil && property.featuredUntil.toDate() > new Date();
  const isLockedForEditing = isCurrentlyFeatured && userProfile?.role !== 'admin';
  
  const listingFor = form.watch('for');
  const selectedType = form.watch('type');
  const showBuildingDetails = !['Land', 'Plot', 'Farm'].includes(selectedType);
  const showMultiUnitDetails = ['Building', 'Apartment', 'Office', 'Floor'].includes(selectedType);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="font-headline text-3xl">Edit Property</CardTitle>
        </CardHeader>
        <CardContent>
          {isLockedForEditing && (
              <Alert variant="destructive" className="mb-8">
                <ShieldCheck className="h-4 w-4" />
                <AlertTitle>This Property is Featured</AlertTitle>
                <AlertDescription>
                  This property is currently featured and cannot be edited until the feature period ends on {format(property.featuredUntil!.toDate(), 'PPP')}. For any essential changes, please contact support.
                </AlertDescription>
              </Alert>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <fieldset disabled={isLockedForEditing} className="space-y-8">
                <FormField name="title" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Property Title</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem> )} />
                <FormField name="description" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea rows={6} {...field} /></FormControl><FormMessage /></FormItem> )} />

                <FormItem>
                  <FormLabel>Property Images</FormLabel>
                  <FormControl>
                      <div className="flex flex-col items-center justify-center w-full">
                          <div className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer bg-muted hover:bg-accent" onClick={() => fileInputRef.current?.click()}>
                              <div className="flex flex-col items-center justify-center pt-5 pb-6"><Upload className="w-8 h-8 mb-4 text-muted-foreground" /><p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span> or drag and drop</p><p className="text-xs text-muted-foreground">PNG, JPG, or GIF</p></div>
                          </div>
                          <Input ref={fileInputRef} id="dropzone-file" type="file" className="hidden" multiple onChange={handleImageChange} accept="image/png, image/jpeg, image/gif"/>
                      </div>
                  </FormControl>
                  {imagePreviews.length > 0 && (
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 mt-4">
                          {imagePreviews.map((preview, index) => {
                              const isExisting = !preview.startsWith('blob:');
                              return (
                              <div key={index} className="relative group aspect-square">
                                  <Image src={preview} alt={`Preview ${index + 1}`} fill className="object-cover rounded-md" />
                                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                      <Button type="button" variant="destructive" size="icon" onClick={() => removeImage(index, isExisting)}><Trash2 className="h-4 w-4" /></Button>
                                  </div>
                              </div>
                          )})}
                      </div>
                  )}
                  <FormMessage />
                </FormItem>

                <div className="grid md:grid-cols-3 gap-8">
                  <FormField name="type" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Property Type</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a type" /></SelectTrigger></FormControl><SelectContent>{Object.entries(propertyCategories).map(([category, types]) => (<SelectGroup key={category}><SelectLabel>{category}</SelectLabel>{types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectGroup>))}</SelectContent></Select><FormMessage /></FormItem> )} />
                  <FormField name="for" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Listing For</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Sale or Rent" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Sale">Sale</SelectItem><SelectItem value="Rent">Rent</SelectItem></SelectContent></Select><FormMessage /></FormItem> )} />
                  <FormField name="city" control={form.control} render={({ field }) => ( <FormItem><FormLabel>City</FormLabel><Select onValueChange={handleCityChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a city" /></SelectTrigger></FormControl><SelectContent>{cities.map(city => ( <SelectItem key={city.name} value={city.name}>{city.name}</SelectItem> ))}</SelectContent></Select><FormMessage /></FormItem> )} />
                </div>
                
                <div className="space-y-4 rounded-lg border p-4">
                  <div className="flex justify-between items-center"><FormLabel>Price &amp; Currency</FormLabel><FormField name="currency" control={form.control} render={({ field }) => ( <FormItem className="w-1/3"><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Currency" /></SelectTrigger></FormControl><SelectContent><SelectItem value="USD">USD</SelectItem><SelectItem value="ILS">ILS</SelectItem></SelectContent></Select><FormMessage /></FormItem> )} /></div>
                  <div className="grid md:grid-cols-1 gap-8"><div className="md:col-span-2">{listingFor === 'Rent' && selectedType === 'Chalet' && ( <Card className="bg-muted/50"><CardHeader><CardTitle className="text-lg">Chalet Pricing</CardTitle><FormDescription>Set prices for booking types. Leave 0 if not offered.</FormDescription></CardHeader><CardContent className="space-y-4"><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="chaletDailyPrice" render={({ field }) => ( <FormItem><FormLabel>Full Day</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /><FormField control={form.control} name="chaletDailyDescription" render={({ field }) => ( <FormItem><FormLabel>Full Day Desc.</FormLabel><FormControl><Input {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="chaletMorningPrice" render={({ field }) => ( <FormItem><FormLabel>Morning Shift</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /><FormField control={form.control} name="chaletMorningDescription" render={({ field }) => ( <FormItem><FormLabel>Morning Desc.</FormLabel><FormControl><Input {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="chaletNightPrice" render={({ field }) => ( <FormItem><FormLabel>Night Shift</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /><FormField control={form.control} name="chaletNightDescription" render={({ field }) => ( <FormItem><FormLabel>Night Desc.</FormLabel><FormControl><Input {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="chaletDayUsePrice" render={({ field }) => ( <FormItem><FormLabel>Day Use (per hour)</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /><FormField control={form.control} name="chaletDayUseDescription" render={({ field }) => ( <FormItem><FormLabel>Day Use Desc.</FormLabel><FormControl><Input {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /></div></CardContent></Card> )}{listingFor === 'Rent' && selectedType === 'Hotel' && ( <Card className="bg-muted/50"><CardHeader><CardTitle className="text-lg">Hotel Pricing</CardTitle><FormDescription>Set prices for booking types. Leave 0 if not offered.</FormDescription></CardHeader><CardContent className="space-y-4"><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="hotelRegularNightPrice" render={({ field }) => ( <FormItem><FormLabel>Regular Night</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /><FormField control={form.control} name="hotelRegularNightDescription" render={({ field }) => ( <FormItem><FormLabel>Regular Night Desc.</FormLabel><FormControl><Input {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="hotelOvernightPrice" render={({ field }) => ( <FormItem><FormLabel>Overnight</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /><FormField control={form.control} name="hotelOvernightDescription" render={({ field }) => ( <FormItem><FormLabel>Overnight Desc.</FormLabel><FormControl><Input {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /></div><div className="grid sm:grid-cols-2 gap-4"><FormField control={form.control} name="hotelDayUsePrice" render={({ field }) => ( <FormItem><FormLabel>Day Use (per hour)</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /><FormField control={form.control} name="hotelDayUseDescription" render={({ field }) => ( <FormItem><FormLabel>Day Use Desc.</FormLabel><FormControl><Input {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /></div><FormField control={form.control} name="hotelWeeklyPrice" render={({ field }) => ( <FormItem><FormLabel>Weekly Rate</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /><FormField control={form.control} name="hotelMonthlyPrice" render={({ field }) => ( <FormItem><FormLabel>Monthly Rate</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} /></CardContent></Card> )}{listingFor === 'Rent' && !['Chalet', 'Hotel'].includes(selectedType) && ( <div className="grid grid-cols-2 gap-4"><FormField control={form.control} name="rentalPeriod" render={({ field }) => ( <FormItem><FormLabel>Rental Period</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select a rental period" /></SelectTrigger></FormControl><SelectContent>{rentalPeriods.map(period => (<SelectItem key={period} value={period}>{period}</SelectItem>))}</SelectContent></Select><FormMessage /></FormItem> )}/><FormField control={form.control} name="price" render={({ field }) => ( <FormItem><FormLabel>Price per Period</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )}/></div> )}{listingFor === 'Sale' && !['Chalet', 'Hotel'].includes(selectedType) && ( <FormField control={form.control} name="price" render={({ field }) => ( <FormItem><FormLabel>Total Price</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )}/> )}</div></div>
                </div>
                
                <FormField name="area" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Area (m²)</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} />
                
                {showBuildingDetails && (
                  <div className="grid md:grid-cols-2 gap-8">
                      <FormField name="bedrooms" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Bedrooms</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} />
                      <FormField name="bathrooms" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Bathrooms</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} />
                      <FormField name="constructionYear" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Construction Year</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} />
                      <FormField name="finishingStatus" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Finishing Status</FormLabel><Select onValueChange={field.onChange} value={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger></FormControl><SelectContent>{finishingStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select><FormMessage /></FormItem> )} />
                      <FormField name="parkingSpots" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Parking Spots</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} />
                  </div>
                )}
              
                {showMultiUnitDetails && (
                  <div className="grid md:grid-cols-2 gap-8">
                      <FormField name="floorNumber" control={form.control} render={({ field }) => ( <FormItem><FormLabel>Floor Number</FormLabel><FormControl><Input type="number" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem> )} />
                      <FormField name="elevator" control={form.control} render={({ field }) => ( <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4"><div className="space-y-0.5"><FormLabel className="text-base">Elevator Available?</FormLabel></div><FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl></FormItem> )} />
                  </div>
                )}
                
                <FormItem>
                  <div className="flex justify-between items-center">
                    <div>
                      <FormLabel>Property Location</FormLabel>
                      <FormDescription>Click on the map or use the button to set the exact location.</FormDescription>
                    </div>
                    <Button type="button" variant="outline" onClick={handleGetCurrentLocation}>
                      <LocateFixed className="mr-2 h-4 w-4" /> Use My Current Location
                    </Button>
                  </div>
                  <FormControl>
                    <div className="relative z-10">
                      <LocationPickerMap onLocationSelect={handleLocationSelect} center={mapCenter} />
                    </div>
                  </FormControl>
                  <div className="p-3 border rounded-lg bg-muted text-muted-foreground text-sm mt-2 flex justify-around">
                    <p><b>Latitude:</b> {form.watch('lat').toFixed(6)}</p>
                    <p><b>Longitude:</b> {form.watch('lng').toFixed(6)}</p>
                  </div>
                  <FormMessage>
                    {form.formState.errors.lat?.message || form.formState.errors.lng?.message}
                  </FormMessage>
                </FormItem>
                <FormField name="lat" render={({ field }) => <Input type="hidden" {...field} />} />
                <FormField name="lng" render={({ field }) => <Input type="hidden" {...field} />} />

                <FormField
                  control={form.control}
                  name="isFeatured"
                  render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                              <FormLabel className="text-base">Feature this property?</FormLabel>
                              <FormDescription>
                                {isCurrentlyFeatured ? "This property is currently featured." : "Make your property stand out. Featured properties appear on the homepage."}
                              </FormDescription>
                          </div>
                          <FormControl>
                            <Switch 
                              checked={field.value} 
                              onCheckedChange={field.onChange}
                              disabled={isCurrentlyFeatured} // Disable if already featured
                            />
                          </FormControl>
                      </FormItem>
                  )}
                />
              </fieldset>

              <Button type="submit" size="lg" disabled={form.formState.isSubmitting || isLockedForEditing}>
                {form.formState.isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving Changes...</> : 'Save Changes'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}


    
