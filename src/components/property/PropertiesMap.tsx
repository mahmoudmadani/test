
'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { Property } from '@/types';
import { Skeleton } from '../ui/skeleton';

// ✅ Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function ClientOnlyMap({ properties }: { properties: Property[] }) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // 🗺️ Initialize the map only once
    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current, {
        center: [31.9522, 35.2332], // Centered on Palestine
        zoom: 8,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(mapRef.current);

      markersLayerRef.current = L.layerGroup().addTo(mapRef.current);
    }
    
    const map = mapRef.current;

    // 🧹 Clear old markers
    markersLayerRef.current!.clearLayers();

    // 📍 Add new markers
    properties.forEach((property) => {
      if (!property.location || !property.location.lat || !property.location.lng) return;
      
      const isForSale = property.for === 'Sale';
      const badgeClass = isForSale ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground';

      const customIcon = L.divIcon({
        html: `
          <div class="relative flex flex-col items-center">
            <div class="flex items-center gap-2 bg-background text-foreground font-bold text-sm px-3 py-1.5 rounded-full shadow-lg border-2 border-background">
              <span class="absolute -left-2 -top-2 text-xs font-semibold ${badgeClass} rounded-full px-2 py-0.5">${property.for}</span>
              <span>${formatPrice(property.price, property.currency)}</span>
            </div>
            <div class="w-2 h-2 -mt-1 bg-background rotate-45 border-r border-b border-border"></div>
          </div>
        `,
        className: 'bg-transparent border-0',
        iconSize: L.point(100, 40),
        iconAnchor: [50, 40],
      });

      const marker = L.marker([property.location.lat, property.location.lng], {
        icon: customIcon,
      }).addTo(markersLayerRef.current!);

      // ✨ New: Navigate on click
      marker.on('click', () => {
        const compositeId = `${property.governorate}_${property.id}`;
        router.push(`/properties/${compositeId}`);
      });
    });

    // 🎯 Adjust view based on properties
    if (properties.length > 0) {
      const validLocations = properties.filter(p => p.location && p.location.lat && p.location.lng);
      if (validLocations.length > 0) {
        const bounds = L.latLngBounds(validLocations.map(p => [p.location.lat, p.location.lng]));
        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
        }
      }
    } else {
      map.setView([31.9522, 35.2332], 8);
    }
    
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [properties, router]);

  const formatPrice = (price: number, currency: string) => {
     if (typeof price !== 'number') return '';
     const formattedPrice = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency,
        notation: 'compact',
        compactDisplay: 'short',
        minimumFractionDigits: 0,
        maximumFractionDigits: 1,
    }).format(price);

    return formattedPrice;
  };

  return <div ref={mapContainerRef} id="map-container" className="h-full w-full rounded-lg z-10" />;
}

// ✅ dynamic import to ensure client-side only execution
const DynamicMap = dynamic(() => Promise.resolve(ClientOnlyMap), {
  ssr: false,
  loading: () => <Skeleton className="w-full h-full rounded-lg" />,
});

function PropertiesMap({ properties }: { properties: Property[] }) {
  return <DynamicMap properties={properties} />;
}

export default React.memo(PropertiesMap);
