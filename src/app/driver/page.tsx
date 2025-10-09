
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
} from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import Link from 'next/link';
import { MapView } from '@/components/map-view';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function DriverDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const locationWatchId = useRef<number | null>(null);

  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const routeRef = useMemoFirebase(
    () => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null),
    [userProfile?.routeId, firestore]
  );
  const { data: route, isLoading: routeLoading } = useDoc<Route>(routeRef);

  const busRef = useMemoFirebase(
    () => (userProfile?.busId ? doc(firestore, 'buses', userProfile.busId) : null),
    [userProfile?.busId, firestore]
  );
  const { data: bus, isLoading: busLoading } = useDoc<WithId<Bus>>(busRef);

  const { data: todaysRiders, isLoading: ridersLoading } = useCollection<Attendance>(
    useMemoFirebase(() => (bus?.id && firestore ? query(
        collection(firestore, 'attendance'), 
        where('busId', '==', bus.id),
        where('attendanceDate', '==', todayStr),
        where('intention', '==', 'riding')
    ) : null), [bus?.id, firestore, todayStr])
  );

  const { data: routeStops, isLoading: routeStopsLoading } = useCollection<WithId<Stop>>(
    useMemoFirebase(() => (route?.id && firestore ? query(collection(firestore, 'stops'), where('routeId', '==', route.id)) : null), [route?.id, firestore])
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
            await updateDoc(busDocRef, {
              currentLatitude: latitude,
              currentLongitude: longitude,
            });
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

  // Cleanup watcher on component unmount
  useEffect(() => {
    return () => {
      if (locationWatchId.current !== null) {
          navigator.geolocation.clearWatch(locationWatchId.current);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLoading = isUserLoading || isProfileLoading || routeLoading || busLoading || routeStopsLoading || ridersLoading;
  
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
           <h2 className="text-xl font-semibold mb-2">स्वागत है, ${userProfile.firstName}</h2>
          <p className="text-muted-foreground mb-6">आज के लिए आपके मार्ग और यात्री की जानकारी।</p>


          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Your Route for Today: {route?.name || "Not Assigned"}</CardTitle>
                   <CardDescription>आज का आपका मार्ग: {route?.name || "सौंपा नहीं गया"}</CardDescription>
                  <CardDescription>{route?.description || "No description provided. / कोई विवरण प्रदान नहीं किया गया।"}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center">
                    <MapView stops={routeStops || []} bus={bus || undefined} />
                  </div>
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
                        <BusIcon className="w-8 h-8 text-primary" />
                        <div>
                            <p className='font-bold text-xl'>{bus?.busNumber || 'Not Assigned'}</p>
                            <p className="text-lg font-semibold">{bus?.busNumber ? '' : 'सौंपा नहीं गया'}</p>
                            <p className='text-sm text-muted-foreground'>Capacity: {bus?.capacity || 'N/A'} / क्षमता: {bus?.capacity || 'लागू नहीं'}</p>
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
                      <CardDescription>Enable GPS to share your live location. / अपनी लाइव लोकेशन साझा करने के लिए GPS सक्षम करें।</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      <Button onClick={handleToggleLocation} variant={isSharingLocation ? 'destructive' : 'default'} disabled={!bus}>
                          <div className='flex flex-col'>
                            <span>{isSharingLocation ? 'Stop Sharing' : 'Share Live Location'}</span>
                            <span className='text-sm font-normal'>{isSharingLocation ? 'शेयरिंग बंद करें' : 'लाइव लोकेशन साझा करें'}</span>
                          </div>
                          {isSharingLocation ? <PowerOff className="ml-2" /> : <Power className="ml-2" />}
                      </Button>
                      <Badge variant={isSharingLocation ? 'secondary' : 'outline'} className={cn('justify-center py-1', isSharingLocation && 'bg-green-100 text-green-800 border-green-200')}>
                          {isSharingLocation ? "Location sharing is active. / लोकेशन शेयरिंग सक्रिय है।" : "Location sharing is inactive. / लोकेशन शेयरिंग निष्क्रिय है।"}
                      </Badge>
                    </CardContent>
                </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Route Status / मार्ग की स्थिति</CardTitle>
                  <CardDescription>Update your current status. / अपनी वर्तमान स्थिति अपडेट करें।</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Link href="/driver/status" passHref>
                    <Button variant="outline" className='w-full'>
                      <PlayCircle className="mr-2" /> 
                      <div className='flex flex-col'>
                        <span>Update Status</span>
                        <span className='text-sm font-normal'>स्थिति अपडेट करें</span>
                      </div>
                    </Button>
                  </Link>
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

    

    