
'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-routing-machine/dist/leaflet-routing-machine.css';
import { Skeleton } from '../ui/skeleton';
import { AlertCircle, Car, Clock } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

interface RouteMapProps {
  propertyLocation: { lat: number; lng: number };
}

// Fix for default icon issues with webpack
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const UserIcon = L.divIcon({
  html: `<span class="relative flex h-3 w-3"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span><span class="relative inline-flex rounded-full h-3 w-3 bg-primary"></span></span>`,
  className: 'bg-transparent border-0',
  iconSize: [12, 12],
  iconAnchor: [6, 6]
});


export default function RouteMap({ propertyLocation }: RouteMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const routingControlRef = useRef<any | null>(null);

  const [userLocation, setUserLocation] = useState<L.LatLng | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<{ totalDistance: string, totalTime: string } | null>(null);
  const [routingMachineLoaded, setRoutingMachineLoaded] = useState(false);


  useEffect(() => {
    import('leaflet-routing-machine').then(() => {
      setRoutingMachineLoaded(true);
    });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation(L.latLng(latitude, longitude));
          setLoading(false);
        },
        (err) => {
          setError('Location permission denied. Please enable location services to see the route.');
          setLoading(false);
        }
      );
    } else {
      setError('Geolocation is not supported by your browser.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loading || error || !routingMachineLoaded || !mapContainerRef.current) return;

    if (!mapRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: false
      }).setView([31.9522, 35.2332], 8);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      L.control.zoom({ position: 'bottomright' }).addTo(map);
      mapRef.current = map;
    }

    const map = mapRef.current;

    if (routingControlRef.current) {
      map.removeControl(routingControlRef.current);
      routingControlRef.current = null;
    }

    if (userLocation) {
      const propertyLatLng = L.latLng(propertyLocation.lat, propertyLocation.lng);
      const waypoints = [userLocation, propertyLatLng];

      // @ts-ignore: Leaflet Routing Machine types are incomplete
      routingControlRef.current = L.Routing.control({
        waypoints,
        routeWhileDragging: true,
        show: true,
        createMarker: function (i: number, waypoint: any) {
          const isUser = i === 0;
          return L.marker(waypoint.latLng, {
            icon: isUser ? UserIcon : DefaultIcon,
            draggable: isUser,
          }).bindPopup(isUser ? "Your Location" : "Property Location");
        },
        lineOptions: {
          styles: [{ color: 'hsl(var(--primary))', opacity: 0.8, weight: 6 }],
          extendToWaypoints: false,
          missingRouteTolerance: 10
        } as any,
        itineraryClassName: 'leaflet-routing-container-hide',
      } as any).addTo(map);

      routingControlRef.current.on('routesfound', function (e: any) {
        const routes = e.routes;
        if (routes.length > 0) {
          const routeSummary = routes[0].summary;
          setSummary({
            totalDistance: (routeSummary.totalDistance / 1000).toFixed(1) + ' km',
            totalTime: Math.round(routeSummary.totalTime / 60) + ' min'
          });
          map.fitBounds(L.latLngBounds(waypoints), { padding: [50, 50] });
        }
      });
    }

    return () => {
      // Cleanup happens when component unmounts, not on every re-render
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [loading, error, routingMachineLoaded, userLocation, propertyLocation]);


  if (loading) {
    return <Skeleton className="h-[400px] w-full rounded-lg" />;
  }

  if (error) {
    return (
      <div className="h-[400px] w-full rounded-lg bg-muted flex items-center justify-center text-center p-4">
        <div className="space-y-2">
          <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="text-muted-foreground">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[400px] w-full z-10">
      <div ref={mapContainerRef} className="h-full w-full rounded-lg overflow-hidden shadow-md" />
      {summary && (
        <Card className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] w-auto shadow-lg">
          <CardContent className="p-3 flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Car className="h-5 w-5 text-primary" />
              <span className="font-semibold">{summary.totalDistance}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <span className="font-semibold">{summary.totalTime}</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
