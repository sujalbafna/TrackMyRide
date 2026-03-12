
'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc, updateDoc } from 'firebase/firestore';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile, Bus, Route, WithId, Stop, Attendance } from '@/lib/types';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  PlayCircle,
  Siren,
  Loader2,
  Bus as BusIcon,
  Map,
  Power,
  PowerOff,
  Users,
  Route as RouteIcon,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import Link from 'next/link';
import { MapView } from '@/components/map-view';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn, getDistance } from '@/lib/utils';
import { format } from 'date-fns';
import { RouteTimeline } from '@/components/route-timeline';

export default function DriverDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const locationWatchId = useRef<number | null>(null);
  const lastUpdatedStopId = useRef<string | null>(null);

  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const routeRef = useMemoFirebase(
    () => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null),
    [userProfile?.routeId, firestore]
  );
  const { data: route, isLoading: routeLoading } = useDoc<WithId<Route>>(routeRef);

  const busRef = useMemoFirebase(
    () => (route?.busId ? doc(firestore, 'buses', route.busId) : null),
    [route?.busId, firestore]
  );
  const { data: bus, isLoading: busLoading } = useDoc<WithId<Bus>>(busRef);

  const { data: routeStops, isLoading: routeStopsLoading } = useCollection<WithId<Stop>>(
    useMemoFirebase(() => (route?.id && firestore ? query(collection(firestore, 'stops'), where('routeId', '==', route.id)) : null), [route?.id, firestore])
  );

  const sortedStops = useMemo(() => {
    if (!routeStops) return [];
    return [...routeStops].sort((a, b) => (a.stopOrder || 0) - (b.stopOrder || 0));
  }, [routeStops]);

  const { data: todaysRiders, isLoading: ridersLoading } = useCollection<Attendance>(
    useMemoFirebase(() => (route?.id && firestore ? query(
        collection(firestore, 'attendance'), 
        where('routeId', '==', route.id),
        where('attendanceDate', '==', todayStr),
        where('intention', '==', 'riding')
    ) : null), [route?.id, firestore, todayStr])
  );

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/driver');
    }
    if (!isProfileLoading && userProfile && userProfile.userType !== 'driver') {
        if(userProfile.userType === 'admin') {
            router.push('/admin');
        } else {
            router.push(`/login/${userProfile.userType}`);
        }
    }
  }, [isUserLoading, user, isProfileLoading, userProfile, router]);
  
  const stopLocationSharing = () => {
    if (locationWatchId.current !== null) {
      navigator.geolocation.clearWatch(locationWatchId.current);
      locationWatchId.current = null;
    }
    if(isSharingLocation) {
      setIsSharingLocation(false);
      toast({ title: "Location sharing stopped. / लोकेशन शेयरिंग बंद हो गई है।" });
    }
  }

  const startLocationSharing = () => {
    if (!navigator.geolocation) {
      toast({ variant: 'destructive', title: "Geolocation not supported", description: "Your browser does not support location sharing. / आपका ब्राउज़र लोकेशन शेयरिंग का समर्थन नहीं करता है।" });
      return;
    }
    if (!bus) {
      toast({ variant: 'destructive', title: "Bus not assigned", description: "Cannot share location without an assigned bus. / सौंपी गई बस के बिना लोकेशन साझा नहीं की जा सकती।" });
      return;
    }

    if (locationWatchId.current !== null) {
      return; // Already watching
    }

    setIsSharingLocation(true);
    toast({ title: "Starting live location... / लाइव लोकेशन शुरू हो रहा है..." });

    locationWatchId.current = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        if (bus && firestore) {
            const busDocRef = doc(firestore, 'buses', bus.id);
            
            // 1. Update basic coordinates
            updateDoc(busDocRef, {
              currentLatitude: latitude,
              currentLongitude: longitude,
            });

            // 2. Automatic Stop Detection Logic
            if (sortedStops.length > 0) {
                let closestStop = null;
                let minDistance = Infinity;

                for (const stop of sortedStops) {
                    if (stop.latitude && stop.longitude) {
                        const dist = getDistance(latitude, longitude, stop.latitude, stop.longitude);
                        if (dist < minDistance) {
                            minDistance = dist;
                            closestStop = stop;
                        }
                    }
                }

                // If within 150 meters of a stop, automatically mark it as "current"
                const PROXIMITY_THRESHOLD = 150; 
                if (closestStop && minDistance < PROXIMITY_THRESHOLD) {
                    if (closestStop.id !== lastUpdatedStopId.current) {
                        updateDoc(busDocRef, { currentStopId: closestStop.id });
                        lastUpdatedStopId.current = closestStop.id;
                        console.log(`Auto-detected stop arrival: ${closestStop.name}`);
                    }
                }
            }
        }
      },
      (error) => {
        let message = "An unknown error occurred. / एक अज्ञात त्रुटि हुई।";
        if(error.code === error.PERMISSION_DENIED) message = "You must enable GPS and grant location permissions to use this feature. / इस सुविधा का उपयोग करने के लिए आपको जीपीएस सक्षम करना होगा और स्थान की अनुमति देनी होगी।";
        if(error.code === error.POSITION_UNAVAILABLE) message = "Location information is unavailable. / स्थान की जानकारी उपलब्ध नहीं है।";
        
        toast({ variant: 'destructive', title: "Could not get location / लोकेशन प्राप्त नहीं हो सकी", description: message, duration: 10000 });
        stopLocationSharing();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };
  
  const handleToggleLocation = () => {
      if (isSharingLocation) {
          stopLocationSharing();
      } else {
          startLocationSharing();
      }
  };

  const handleStartTrip = async () => {
    if (!bus || !firestore || !sortedStops.length) return;
    try {
      const busDocRef = doc(firestore, 'buses', bus.id);
      await updateDoc(busDocRef, {
        status: 'on_trip',
        currentStopId: sortedStops[0].id,
      });
      lastUpdatedStopId.current = sortedStops[0].id;
      startLocationSharing();
      toast({ title: "Trip Started", description: "Your trip has officially begun. Location will update automatically. / आपकी यात्रा आधिकारिक तौर पर शुरू हो गई है। स्थान स्वतः अपडेट हो जाएगा।" });
    } catch (error) {
      console.error(error);
    }
  };

  const handleEndTrip = async () => {
    if (!bus || !firestore) return;
    try {
      const busDocRef = doc(firestore, 'buses', bus.id);
      await updateDoc(busDocRef, {
        status: 'idle',
        currentStopId: '',
      });
      lastUpdatedStopId.current = null;
      stopLocationSharing();
      toast({ title: "Trip Ended", description: "The trip has been marked as completed. / यात्रा समाप्त घोषित कर दी गई है।" });
    } catch (error) {
      console.error(error);
    }
  };

  const handleManualMarkStop = async (stopId: string) => {
    if (!bus || !firestore) return;
    try {
      const busDocRef = doc(firestore, 'buses', bus.id);
      await updateDoc(busDocRef, {
        currentStopId: stopId,
      });
      lastUpdatedStopId.current = stopId;
      toast({ title: "Manual Update", description: "Stop updated manually. / स्टॉप को मैन्युअल रूप से अपडेट किया गया।" });
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    return () => {
      if (locationWatchId.current !== null) {
          navigator.geolocation.clearWatch(locationWatchId.current);
      }
    };
  }, []);

  const isLoading = isUserLoading || isProfileLoading || routeLoading || busLoading || routeStopsLoading || ridersLoading;
  
  if (isLoading || !userProfile || userProfile.userType !== 'driver') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const isTripActive = bus?.status === 'on_trip';

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title={`Welcome, ${userProfile.firstName}`}
            description="Automatic GPS tracking is active. As you drive, the system will update your progress for all passengers."
          />
           <h2 className="text-xl font-semibold mb-2">स्वागत है , {userProfile.firstName}</h2>
          <p className="text-muted-foreground mb-6">स्वचालित जीपीएस ट्रैकिंग सक्रिय है। जैसे-जैसे आप गाड़ी चलाएंगे, सिस्टम सभी यात्रियों के लिए आपकी प्रगति को अपडेट करेगा।</p>


          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6 min-w-0">
              <Card>
                <CardHeader className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'>
                  <div>
                    <CardTitle>Your Route: {route?.name || "Not Assigned"}</CardTitle>
                    <CardDescription>Status: {isTripActive ? 'Auto-tracking active' : 'Waiting to start'}</CardDescription>
                  </div>
                  {route && (
                    <div className="flex gap-2">
                      {!isTripActive ? (
                        <Button onClick={handleStartTrip} size="lg" className="bg-green-600 hover:bg-green-700">
                          <PlayCircle className="mr-2 h-5 w-5" /> Start Trip
                        </Button>
                      ) : (
                        <Button onClick={handleEndTrip} size="lg" variant="destructive">
                          <CheckCircle2 className="mr-2 h-5 w-5" /> End Trip
                        </Button>
                      )}
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center border shadow-inner">
                    <MapView stops={routeStops || []} bus={bus || undefined} />
                  </div>
                </CardContent>
              </Card>

              {isTripActive && (
                <Card className='border-primary/50 shadow-md overflow-hidden'>
                  <CardHeader>
                    <CardTitle className='flex items-center gap-2'>
                      <MapPin className='text-primary'/>
                      Current Journey Progress / यात्रा की प्रगति
                    </CardTitle>
                    <CardDescription>Detection is automatic. Use buttons below only if GPS is inaccurate. / डिटेक्शन स्वचालित है। नीचे दिए गए बटनों का उपयोग केवल तभी करें जब जीपीएस गलत हो।</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                      {sortedStops.map((stop, idx) => {
                        const isReached = bus?.currentStopId === stop.id;
                        return (
                          <Button 
                            key={stop.id} 
                            variant={isReached ? 'default' : 'outline'}
                            className={cn(
                              'justify-start h-auto min-h-[3.5rem] py-2 px-3 w-full overflow-hidden', 
                              isReached && 'ring-2 ring-primary ring-offset-2'
                            )}
                            onClick={() => handleManualMarkStop(stop.id)}
                          >
                            <span className='flex-shrink-0 mr-3 bg-muted-foreground/20 w-6 h-6 flex items-center justify-center rounded-full text-[10px] font-bold'>
                              {idx + 1}
                            </span>
                            <div className='flex flex-col items-start min-w-0 flex-1 overflow-hidden'>
                              <span className='font-bold text-sm truncate w-full text-left'>
                                {stop.name}
                              </span>
                              <span className='text-[10px] opacity-70 truncate w-full text-left'>
                                {isReached ? 'Bus is currently here' : 'Click to mark manually'}
                              </span>
                            </div>
                            {isReached && <CheckCircle2 className='ml-2 flex-shrink-0 w-4 h-4'/>}
                          </Button>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader className="flex flex-row items-center gap-2">
                    <RouteIcon className="text-primary w-5 h-5"/>
                    <CardTitle>Trip Timeline / यात्रा समयरेखा</CardTitle>
                </CardHeader>
                <CardContent>
                    <RouteTimeline stops={routeStops || []} currentStopId={bus?.currentStopId} />
                </CardContent>
              </Card>
            </div>
            
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Assigned Bus / सौंपी गई बस</CardTitle>
                        <CardDescription>Your vehicle for this route. / इस मार्ग के लिए आपका वाहन।</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center gap-4">
                        <BusIcon className="w-8 h-8 text-primary flex-shrink-0" />
                        <div className="min-w-0">
                            <p className='font-bold text-xl truncate'>{bus?.busNumber || 'Not Assigned'}</p>
                            <p className='text-sm text-muted-foreground'>Capacity: {bus?.capacity || 'N/A'}</p>
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Confirmed Passengers</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{todaysRiders?.length || 0}</div>
                    <p className="text-xs text-muted-foreground">passengers riding today</p>
                  </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                      <CardTitle>Live Location / लाइव लोकेशन</CardTitle>
                      <CardDescription>GPS sharing is managed automatically during trips.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      <Button onClick={handleToggleLocation} variant={isSharingLocation ? 'destructive' : 'default'} disabled={!bus}>
                          <div className='flex flex-col'>
                            <span>{isSharingLocation ? 'Stop Sharing' : 'Share Live Location'}</span>
                            <span className='text-sm font-normal'>{isSharingLocation ? 'शेयरिंग बंद करें' : 'लाइव लोकेशन साझा करें'}</span>
                          </div>
                          {isSharingLocation ? <PowerOff className="ml-2" /> : <Power className="ml-2" />}
                      </Button>
                      <Badge variant={isSharingLocation ? 'secondary' : 'outline'} className={cn('justify-center py-1 text-center h-auto leading-tight', isSharingLocation && 'bg-green-100 text-green-800 border-green-200')}>
                          {isSharingLocation ? "Location sharing is active. / लोकेशन शेयरिंग सक्रिय है।" : "Location sharing is inactive. / लोकेशन शेयरिंग निष्क्रिय है।"}
                      </Badge>
                    </CardContent>
                </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Safety / सुरक्षा</CardTitle>
                </CardHeader>
                <CardContent>
                  <Link href="/driver/sos" passHref>
                    <Button variant="destructive" className="w-full">
                      <Siren className="mr-2" /> 
                      <div className='flex flex-col'>
                        <span>Send Emergency Alert</span>
                        <span className='text-sm font-normal'>आपातकालीन चेतावनी भेजें</span>
                      </div>
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </SidebarInset>
  );
}
