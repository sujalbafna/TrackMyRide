
'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc, updateDoc } from 'firebase/firestore';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile, Bus, Route, WithId, Stop } from '@/lib/types';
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
} from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import Link from 'next/link';
import { MapView } from '@/components/map-view';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export default function DriverDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const locationWatchId = useRef<number | null>(null);

  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const routeRef = useMemoFirebase(
    () => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null),
    [userProfile, firestore]
  );
  const { data: route, isLoading: routeLoading } = useDoc<Route>(routeRef);

  const busRef = useMemoFirebase(
    () => (userProfile?.busId ? doc(firestore, 'buses', userProfile.busId) : null),
    [userProfile, firestore]
  );
  const { data: bus, isLoading: busLoading } = useDoc<WithId<Bus>>(busRef);

  const { data: routeStops, isLoading: routeStopsLoading } = useCollection<WithId<Stop>>(
    useMemoFirebase(() => (route?.id && firestore ? query(collection(firestore, 'stops'), where('routeId', '==', route.id)) : null), [route, firestore])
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
  
  const startLocationSharing = () => {
    if (!navigator.geolocation) {
      toast({ variant: 'destructive', title: "Geolocation not supported", description: "Your browser does not support location sharing." });
      return;
    }
    if (!bus) {
      toast({ variant: 'destructive', title: "Bus not assigned", description: "Cannot share location without an assigned bus." });
      return;
    }

    if (locationWatchId.current !== null) {
      // Already watching
      return;
    }

    // The browser will show a popup asking for permission here
    locationWatchId.current = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        if (bus && firestore) {
            const busDocRef = doc(firestore, 'buses', bus.id);
            await updateDoc(busDocRef, {
              currentLatitude: latitude,
              currentLongitude: longitude,
            });
        }
        if (!isSharingLocation) {
            setIsSharingLocation(true);
            toast({ title: "Live location is now active!" });
        }
      },
      (error) => {
        let message = "An unknown error occurred.";
        if(error.code === error.PERMISSION_DENIED) message = "You must enable GPS and grant location permissions to use this feature.";
        if(error.code === error.POSITION_UNAVAILABLE) message = "Location information is unavailable.";
        
        toast({ variant: 'destructive', title: "Could not get location", description: message, duration: 10000 });
        
        // Ensure UI resets if sharing was active and then failed (e.g. user revoked permission)
        if (isSharingLocation) {
            stopLocationSharing();
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };
  
  const stopLocationSharing = () => {
    if (locationWatchId.current !== null) {
        navigator.geolocation.clearWatch(locationWatchId.current);
        locationWatchId.current = null;
      }
      if(isSharingLocation) {
        setIsSharingLocation(false);
        toast({ title: "Location sharing stopped." });
      }
  }

  const handleToggleLocation = () => {
      if (isSharingLocation) {
          stopLocationSharing();
      } else {
          startLocationSharing();
      }
  };

  // Cleanup watcher on component unmount
  useEffect(() => {
    return () => {
      stopLocationSharing();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLoading = isUserLoading || isProfileLoading || routeLoading || busLoading || routeStopsLoading;
  
  if (isLoading || !userProfile || userProfile.userType !== 'driver') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title={`Welcome, ${userProfile.firstName}`}
            description="Your route and passenger information for today."
          />

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Your Route for Today: {route?.name || "Not Assigned"}</CardTitle>
                  <CardDescription>{route?.description || "No description provided."}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center">
                    <MapView stops={routeStops || []} buses={[]} />
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Assigned Bus</CardTitle>
                        <CardDescription>Your vehicle for this route.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center gap-4">
                        <BusIcon className="w-8 h-8 text-primary" />
                        <div>
                            <p className='font-bold text-xl'>{bus?.busNumber || "Not Assigned"}</p>
                            <p className='text-sm text-muted-foreground'>Capacity: {bus?.capacity || 'N/A'}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                      <CardTitle>Live Location</CardTitle>
                      <CardDescription>Enable GPS to share your live location.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      <Button onClick={handleToggleLocation} variant={isSharingLocation ? 'destructive' : 'default'} disabled={!bus}>
                          {isSharingLocation ? <PowerOff className="mr-2" /> : <Power className="mr-2" />}
                          {isSharingLocation ? 'Stop Sharing' : 'Share Live Location'}
                      </Button>
                      <Badge variant={isSharingLocation ? 'secondary' : 'outline'} className={cn('justify-center py-1', isSharingLocation && 'bg-green-100 text-green-800 border-green-200')}>
                          {isSharingLocation ? "Location sharing is active." : "Location sharing is inactive."}
                      </Badge>
                    </CardContent>
                </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Route Status</CardTitle>
                  <CardDescription>Update your current status.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Link href="/driver/status" passHref>
                    <Button variant="outline" className='w-full'>
                      <PlayCircle className="mr-2" /> Update Status
                    </Button>
                  </Link>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Safety</CardTitle>
                </CardHeader>
                <CardContent>
                  <Link href="/driver/sos" passHref>
                    <Button variant="destructive" className="w-full">
                      <Siren className="mr-2" /> Send Emergency Alert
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

    