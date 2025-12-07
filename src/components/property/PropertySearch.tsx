
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Search, MapPin, Building } from 'lucide-react';
import type { City } from '@/types';
import { propertyCategories } from '@/lib/data';
import { useTranslations } from 'next-intl';

interface PropertySearchProps {
  cities: City[];
}

export default function PropertySearch({ cities }: PropertySearchProps) {
  const t = useTranslations('PropertySearch');
  const tCities = useTranslations('Cities');
  const tTypes = useTranslations('PropertyTypes');
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize state from URL params to keep UI in sync
  const [city, setCity] = useState(searchParams.get('city') || 'all');
  const [type, setType] = useState(searchParams.get('type') || 'all');
  const [keyword, setKeyword] = useState(searchParams.get('q') || '');

  // Effect to update state if URL changes (e.g., browser back/forward)
  useEffect(() => {
    setCity(searchParams.get('city') || 'all');
    setType(searchParams.get('type') || 'all');
    setKeyword(searchParams.get('q') || '');
  }, [searchParams]);

  const handleSearch = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (city !== 'all') params.set('city', city); else params.delete('city');
    if (type !== 'all') params.set('type', type); else params.delete('type');
    if (keyword) params.set('q', keyword); else params.delete('q');

    router.push(`/properties?${params.toString()}`, { scroll: false });
  }, [city, type, keyword, router, searchParams]);

  return (
    <div className="flex flex-col md:flex-row items-center gap-2 w-full p-2 rounded-lg bg-background shadow-md border">
      <div className='relative w-full flex-grow'>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder={t('keyword')}
          className="flex-grow bg-transparent border-0 focus-visible:ring-transparent pl-10 h-9"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
      </div>
      <div className="flex w-full md:w-auto gap-2">
        <Select value={city} onValueChange={setCity}>
          <SelectTrigger className="w-full md:w-auto bg-transparent border-0 focus:ring-transparent shadow-none h-9">
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="h-5 w-5 shrink-0" />
              {city === 'all' ? null : <SelectValue />}
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allCities')}</SelectItem>
            {cities.map((c) => (
              <SelectItem key={c.name} value={c.name}>
                {tCities(c.name)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-full md:w-auto bg-transparent border-0 focus:ring-transparent shadow-none h-9">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Building className="h-5 w-5 shrink-0" />
              {type === 'all' ? null : <SelectValue />}
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allTypes')}</SelectItem>
            {Object.entries(propertyCategories).map(([category, types]) => (
              <SelectGroup key={category}>
                <SelectLabel>{tTypes(category)}</SelectLabel>
                {types.map((propertyType) => (
                  <SelectItem key={propertyType} value={propertyType}>{tTypes(propertyType)}</SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button onClick={handleSearch} className="w-full md:w-auto h-9">
        {t('search')}
      </Button>
    </div>
  );
}
