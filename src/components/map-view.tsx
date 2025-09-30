
'use client';

import { GoogleMap, useJsApiLoader, MarkerF, Polyline } from '@react-google-maps/api';
import { Loader2 } from 'lucide-react';
import { useMemo } from 'react';
import { Stop, WithId, Bus } from '@/lib/types';

interface MapViewProps {
  stops: WithId<Stop>[];
  buses?: WithId<Bus> | WithId<Bus>[];
  userStop?: WithId<Stop>;
}

const containerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '0.5rem',
};

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
};

export function MapView({ stops, buses, userStop }: MapViewProps) {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  });

  const center = useMemo(() => {
    if (userStop?.latitude && userStop?.longitude) {
      return { lat: userStop.latitude, lng: userStop.longitude };
    }
    if (stops.length > 0 && stops[0].latitude && stops[0].longitude) {
      const { latitude, longitude } = stops[0];
      return { lat: latitude, lng: longitude };
    }
    return { lat: 28.6139, lng: 77.2090 }; // Default to India Gate, New Delhi
  }, [stops, userStop]);

  const allBuses = useMemo(() => (Array.isArray(buses) ? buses : (buses ? [buses] : [])), [buses]);

  const routePaths = useMemo(() => {
    const paths: { lat: number, lng: number }[][] = [];
    const routeMap: { [routeId: string]: WithId<Stop>[] } = {};

    stops.forEach(stop => {
      if (stop.routeId && stop.latitude && stop.longitude) {
        if (!routeMap[stop.routeId]) {
          routeMap[stop.routeId] = [];
        }
        routeMap[stop.routeId].push(stop);
      }
    });
    
    for (const routeId in routeMap) {
        const sortedStops = routeMap[routeId].sort((a,b) => (a.stopOrder || 0) - (b.stopOrder || 0));
        paths.push(sortedStops.map(s => ({ lat: s.latitude!, lng: s.longitude! })));
    }

    return paths;
  }, [stops]);

  if (!isLoaded) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-2">Loading Map...</p>
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={center}
      zoom={12}
      options={mapOptions}
    >
      {/* Draw route polylines */}
      {routePaths.map((path, index) => (
         <Polyline
            key={index}
            path={path}
            options={{
              strokeColor: '#3F51B5', // Primary color
              strokeOpacity: 0.8,
              strokeWeight: 4,
            }}
        />
      ))}

      {/* Draw stop markers */}
      {stops.map(stop => (
        stop.latitude && stop.longitude && (
          <MarkerF
            key={stop.id}
            position={{ lat: stop.latitude, lng: stop.longitude }}
            title={stop.name}
            icon={{
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 6,
              fillColor: stop.id === userStop?.id ? '#FF9800' : '#FFFFFF', // Accent color for user stop
              fillOpacity: 1,
              strokeColor: '#3F51B5',
              strokeWeight: 2,
            }}
          />
        )
      ))}

      {/* Draw bus marker(s) */}
      {allBuses.map(bus => (
        bus.currentLatitude && bus.currentLongitude && (
            <MarkerF
            key={bus.id}
            position={{ lat: bus.currentLatitude, lng: bus.currentLongitude }}
            title={bus.busNumber}
            icon={{
                url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#3F51B5" width="36px" height="36px"><path d="M0 0h24v24H0z" fill="none"/><path d="M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5s-1.5.67-1.5 1.5zM18 11H6V6h12v5z"/></svg>')}`,
                scaledSize: new window.google.maps.Size(36, 36),
                anchor: new window.google.maps.Point(18, 18),
            }}
            />
        )
      ))}
    </GoogleMap>
  );
}
