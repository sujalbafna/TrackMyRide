
'use client';

import { GoogleMap, useJsApiLoader, MarkerF, DirectionsRenderer } from '@react-google-maps/api';
import { Loader2, Target, Navigation2 } from 'lucide-react';
import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { Stop, WithId, Bus, Route } from '@/lib/types';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { Button } from './ui/button';
import { cn, getRouteColor } from '@/lib/utils';

interface MapViewProps {
  stops?: WithId<Stop>[];
  bus?: WithId<Bus>;
  buses?: WithId<Bus>[]; // Used for fleet view
  routes?: WithId<Route>[]; // Used for fleet view
  userStop?: WithId<Stop>;
  onNavigationUpdate?: (data: { instruction: string; distance: string } | null) => void;
}

const GOOGLE_MAPS_API_KEY = "AIzaSyA_zfRnZdq83nF6g6-LLYR3Uy3AM8wqAZ4";

const containerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '0.5rem',
};

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: false,
  fullscreenControl: false,
  streetViewControl: false,
  styles: [
    {
      featureType: "poi",
      elementType: "labels",
      stylers: [{ visibility: "off" }],
    },
  ],
};

const libraries: ("places")[] = ["places"];

export function MapView({ stops = [], bus: initialBus, buses = [], routes = [], userStop, onNavigationUpdate }: MapViewProps) {
  const firestore = useFirestore();
  const mapRef = useRef<google.maps.Map | null>(null);
  
  const [isFollowMode, setIsFollowMode] = useState(true);
  const [directionsResponses, setDirectionsResponses] = useState<{[key: string]: google.maps.DirectionsResult}>({});

  const busRef = useMemoFirebase(
    () => (initialBus?.id ? doc(firestore, 'buses', initialBus.id) : null),
    [firestore, initialBus?.id]
  );
  const { data: liveBus } = useDoc<Bus>(busRef);
  const currentBus = liveBus || initialBus;

  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries,
  });

  const busPos = useMemo(() => {
    if (currentBus?.currentLatitude && currentBus?.currentLongitude) {
      return { lat: currentBus.currentLatitude, lng: currentBus.currentLongitude };
    }
    return null;
  }, [currentBus?.currentLatitude, currentBus?.currentLongitude]);

  const center = useMemo(() => {
    if (busPos && isFollowMode) return busPos;
    if (userStop?.latitude && userStop?.longitude) {
        return { lat: userStop.latitude, lng: userStop.longitude };
    }
    if (stops.length > 0 && stops[0].latitude && stops[0].longitude) {
        return { lat: stops[0].latitude, lng: stops[0].longitude };
    }
    return { lat: 18.4912, lng: 74.0255 }; 
  }, [busPos, stops, userStop, isFollowMode]);

  /**
   * Calculates the correct display sequence for stop markers.
   * If a route is flipped, the numbers (1, 2, 3...) will be applied to the 
   * reversed list of stops.
   */
  const stopDisplayNumbers = useMemo(() => {
    const numbers: {[stopId: string]: number} = {};
    
    // Group all available stops by their route
    const stopsByRoute: {[routeId: string]: WithId<Stop>[]} = {};
    stops.forEach(s => {
      if (s.routeId) {
        if (!stopsByRoute[s.routeId]) stopsByRoute[s.routeId] = [];
        stopsByRoute[s.routeId].push(s);
      }
    });

    Object.entries(stopsByRoute).forEach(([routeId, routeStops]) => {
      // Sort them by original stopOrder
      const sorted = [...routeStops].sort((a, b) => (a.stopOrder || 0) - (b.stopOrder || 0));
      
      // Find flip state for this route (checking both singleton bus prop and fleet array)
      const routeBus = buses.find(b => b.routeId === routeId) || (currentBus?.routeId === routeId ? currentBus : null);
      const isFlipped = routeBus?.isFlipped || false;

      sorted.forEach((stop, index) => {
        // If flipped, the first physical stop (index 0) becomes the last stop (length - index)
        // If not flipped, it's just index + 1
        numbers[stop.id] = isFlipped ? (sorted.length - index) : (index + 1);
      });
    });

    return numbers;
  }, [stops, buses, currentBus]);

  useEffect(() => {
    if (mapRef.current && busPos && isFollowMode) {
      mapRef.current.panTo(busPos);
    }
  }, [busPos, isFollowMode]);

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  const onUnmount = useCallback(() => {
    mapRef.current = null;
  }, []);

  const onDrag = () => {
    if (isFollowMode) setIsFollowMode(false);
  };

  const handleRecenter = () => {
    if (busPos && mapRef.current) {
      mapRef.current.panTo(busPos);
      mapRef.current.setZoom(16);
      setIsFollowMode(true);
    }
  };

  // Logic to calculate road routes
  useEffect(() => {
    if (!isLoaded || stops.length < 1) {
        setDirectionsResponses({});
        return;
    }

    const directionsService = new google.maps.DirectionsService();

    // Determine if we are tracking one bus or the whole fleet
    const activeBuses = currentBus ? [currentBus] : buses.filter(b => b.status === 'on_trip');
    
    activeBuses.forEach((b) => {
        const routeId = b.routeId;
        if (!routeId) return;

        const routeStops = stops.filter(s => s.routeId === routeId).sort((a,b) => (a.stopOrder || 0) - (b.stopOrder || 0));
        const sortedStops = b.isFlipped ? [...routeStops].reverse() : routeStops;
        const validStops = sortedStops.filter(s => s.latitude && s.longitude);
        if (validStops.length === 0) return;

        const isTripActive = b.status === 'on_trip';
        const currentBusPos = b.currentLatitude && b.currentLongitude ? { lat: b.currentLatitude, lng: b.currentLongitude } : null;
        
        // ORIGIN: Use bus position if trip is active, otherwise first stop
        const origin = (isTripActive && currentBusPos) ? currentBusPos : { lat: validStops[0].latitude!, lng: validStops[0].longitude! };

        const currentStopIndex = b.currentStopId 
          ? sortedStops.findIndex(s => s.id === b.currentStopId)
          : -1;

        const destinationStop = validStops[validStops.length - 1];
        const destination = { lat: destinationStop.latitude!, lng: destinationStop.longitude! };

        // WAYPOINTS: Only include stops that are AFTER the current stop
        const waypoints = sortedStops
          .filter((stop, index) => {
            const isNotStartOrEnd = stop.id !== destinationStop.id;
            const isUpcoming = index > currentStopIndex;
            return isNotStartOrEnd && isUpcoming && stop.latitude && stop.longitude;
          })
          .map(stop => ({
            location: { lat: stop.latitude!, lng: stop.longitude! },
            stopover: true,
          }));

        // If reached the end, skip
        if (currentStopIndex === sortedStops.length - 1 && isTripActive) return;

        directionsService.route(
          {
            origin,
            destination,
            waypoints,
            travelMode: google.maps.TravelMode.DRIVING,
          },
          (result, status) => {
            if (status === google.maps.DirectionsStatus.OK && result) {
              setDirectionsResponses(prev => ({ ...prev, [b.id]: result }));
              
              // Only call navigation update for the primary focused bus
              if (currentBus?.id === b.id && onNavigationUpdate && result.routes[0]?.legs) {
                const activeLeg = result.routes[0].legs[0];
                const firstStep = activeLeg?.steps[0];
                if (firstStep) {
                  const cleanInstruction = firstStep.instructions.replace(/<[^>]*>?/gm, '');
                  onNavigationUpdate({
                    instruction: cleanInstruction,
                    distance: firstStep.distance?.text || '-- km'
                  });
                }
              }
            }
          }
        );
    });
  }, [isLoaded, stops, currentBus, buses, onNavigationUpdate]);

  if (!isLoaded) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted">
        <Loader2 className="h-8 w-8 animate-spin" />
        <p className="ml-2 text-sm">Initializing Maps...</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={15}
        options={mapOptions}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onDragStart={onDrag}
      >
        {Object.entries(directionsResponses).map(([busId, response]) => {
            const targetBus = buses.find(b => b.id === busId) || (currentBus?.id === busId ? currentBus : null);
            const color = targetBus?.routeId ? getRouteColor(targetBus.routeId) : "#3F51B5";
            return (
                <DirectionsRenderer
                    key={busId}
                    directions={response}
                    options={{
                        suppressMarkers: true,
                        polylineOptions: {
                            strokeColor: color,
                            strokeWeight: 6,
                            strokeOpacity: 0.8,
                        },
                    }}
                />
            )
        })}

        {stops.map((stop, index) => {
            if (!stop.latitude || !stop.longitude) return null;
            const isUserStop = userStop?.id === stop.id;
            const isCurrentBusStop = currentBus?.currentStopId === stop.id;
            const routeColor = stop.routeId ? getRouteColor(stop.routeId) : "#3F51B5";
            const displayNumber = stopDisplayNumbers[stop.id] || (index + 1);

            return (
              <MarkerF
                  key={stop.id}
                  position={{ lat: stop.latitude, lng: stop.longitude }}
                  label={{
                      text: displayNumber.toString(),
                      color: "white",
                      fontWeight: "bold",
                      fontSize: "10px"
                  }}
                  icon={{
                      path: google.maps.SymbolPath.CIRCLE,
                      fillColor: isUserStop ? "#FF9800" : isCurrentBusStop ? "#E91E63" : routeColor,
                      fillOpacity: 1,
                      strokeWeight: 2,
                      strokeColor: "white",
                      scale: isUserStop || isCurrentBusStop ? 14 : 10,
                  }}
                  title={stop.name}
              />
            );
        })}

        {/* Render markers for all active buses if in fleet mode, or just the one targeted bus */}
        {(currentBus ? [currentBus] : buses).map(b => {
            if (!b.currentLatitude || !b.currentLongitude) return null;
            const routeColor = b.routeId ? getRouteColor(b.routeId) : "#E91E63";
            return (
                <MarkerF
                    key={b.id}
                    position={{ lat: b.currentLatitude, lng: b.currentLongitude }}
                    title={`Bus: ${b.busNumber}`}
                    zIndex={1000}
                    icon={{
                        url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="${routeColor}" width="48px" height="48px"><circle cx="12" cy="12" r="10" fill="white" stroke="${routeColor}" stroke-width="2"/><path d="M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5s-1.5.67-1.5 1.5zM18 11H6V6h12v5z" transform="scale(0.6) translate(8, 8)"/></svg>`)}`,
                        scaledSize: new window.google.maps.Size(50, 50),
                        anchor: new window.google.maps.Point(25, 25),
                    }}
                />
            );
        })}
      </GoogleMap>

      {busPos && (
        <div className="absolute bottom-6 right-6 flex flex-col gap-2">
          <Button
            size="icon"
            variant="secondary"
            className={cn(
              "rounded-full shadow-2xl border-2 h-12 w-12 transition-all duration-300",
              isFollowMode ? "border-primary bg-primary/10 text-primary scale-110" : "border-border bg-white text-muted-foreground"
            )}
            onClick={handleRecenter}
            title={isFollowMode ? "Tracking Bus" : "Recenter on Bus"}
          >
            {isFollowMode ? <Navigation2 className="h-6 w-6 fill-current" /> : <Target className="h-6 w-6" />}
          </Button>
        </div>
      )}
    </div>
  );
}
