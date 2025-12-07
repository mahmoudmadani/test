
'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { GeoSearchControl, OpenStreetMapProvider } from 'leaflet-geosearch';
import 'leaflet/dist/leaflet.css';
import 'leaflet-geosearch/dist/geosearch.css';

// FIX: Manually set the icon paths for Leaflet to work with Next.js/Webpack
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});


interface LocationPickerMapProps {
  onLocationSelect: (lat: number, lng: number) => void;
  center?: [number, number];
}

export default function LocationPickerMap({ onLocationSelect, center }: LocationPickerMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<L.Marker | null>(null);
  
  const onLocationSelectRef = useRef(onLocationSelect);
  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);


  const placeMarker = (latlng: L.LatLng) => {
    if (markerRef.current) {
      markerRef.current.setLatLng(latlng);
    } else {
      if (mapRef.current) {
        markerRef.current = L.marker(latlng).addTo(mapRef.current);
      }
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = [31.9522, 35.2332];
    const map = L.map(mapContainerRef.current).setView(center || initialCenter, center ? 13 : 8);
    mapRef.current = map;
    
    // Invalidate size on next tick to ensure it renders correctly
    setTimeout(() => {
        map.invalidateSize()
    }, 0);


    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const provider = new OpenStreetMapProvider();

    // @ts-ignore
    const searchControl = new GeoSearchControl({
      provider: provider,
      style: 'bar',
      showMarker: false, 
      showPopup: false,
      autoClose: true,
    });
    
    map.addControl(searchControl);

    const onLocationFound = (e: any) => {
      const latlng = L.latLng(e.location.y, e.location.x);
      placeMarker(latlng);
      onLocationSelectRef.current(e.location.y, e.location.x);
      map.setView(latlng, 15); // Zoom in on the selected location
    };

    const onClick = (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      placeMarker(e.latlng);
      onLocationSelectRef.current(lat, lng);
    };

    map.on('click', onClick);
    map.on('geosearch/showlocation', onLocationFound);
    
    // Set initial marker if center is provided
    if (center && center[0] !== 0 && center[1] !== 0) {
      const initialLatLng = L.latLng(center[0], center[1]);
      placeMarker(initialLatLng);
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); 

  useEffect(() => {
    if (mapRef.current && center && center[0] !== 0 && center[1] !== 0) {
      const newLatLng = L.latLng(center[0], center[1]);
      mapRef.current.setView(newLatLng, 13);
      placeMarker(newLatLng);
      // Invalidate size on next tick to ensure it renders correctly
       setTimeout(() => {
          mapRef.current?.invalidateSize()
       }, 0);
    }
  }, [center]);

  return (
    <div
      ref={mapContainerRef}
      className="h-[400px] w-full rounded-lg overflow-hidden shadow-md relative z-10"
    />
  );
}
