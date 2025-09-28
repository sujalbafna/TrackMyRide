
'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc } from 'firebase/firestore';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile, Bus, Route, WithId } from '@/lib/types';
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
  Users,
  Siren,
  Loader2,
  Bus as BusIcon,
} from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import Link from 'next/link';

export default function DriverDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const userAvatar = PlaceHolderImages.find(img => img.id === 'user-avatar');

  // 1. Fetch the driver's profile first.
  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  // 2. Fetch the assigned route, but only if userProfile.routeId exists.
  const routeRef = useMemoFirebase(
    () => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null),
    [userProfile]
  );
  const { data: route, isLoading: routeLoading } = useDoc<Route>(routeRef);


  // 3. Fetch the assigned bus, but only if userProfile.busId exists.
  const busRef = useMemoFirebase(
    () => (userProfile?.busId ? doc(firestore, 'buses', userProfile.busId) : null),
    [userProfile]
  );
  const { data: bus, isLoading: busLoading } = useDoc<Bus>(busRef);

  // 4. Fetch passengers, but only if userProfile.busId exists.
  const passengersQuery = useMemoFirebase(
    () =>
      userProfile?.busId
        ? query(
            collection(firestore, 'users'),
            where('busId', '==', userProfile.busId)
          )
        : null,
    [userProfile]
  );
  const { data: passengers, isLoading: passengersLoading } = useCollection<WithId<UserProfile>>(passengersQuery);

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
  
  const isLoading = isUserLoading || isProfileLoading || routeLoading || busLoading || passengersLoading;
  
  if (isUserLoading || isProfileLoading || !userProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  if (userProfile.userType !== 'driver') {
     return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Redirecting...</p>
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const passengersToShow = passengers?.filter(p => p.id !== userProfile.id) || [];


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
                    <p className="text-muted-foreground">Route Map Placeholder</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Passengers on your bus ({passengersToShow.length || 0})</CardTitle>
                  <CardDescription>Students and faculty assigned to this bus route.</CardDescription>
                </CardHeader>
                <CardContent>
                    {passengersToShow && passengersToShow.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {passengersToShow.map(p => (
                                <div key={p.id} className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage src={userAvatar?.imageUrl} alt={p.firstName} data-ai-hint={userAvatar?.imageHint} />
                                        <AvatarFallback>{p.firstName?.[0]}{p.lastName?.[0]}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-medium text-sm">{p.firstName} {p.lastName}</p>
                                        <p className="text-xs text-muted-foreground capitalize">{p.userType}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ): (
                        <div className="text-center text-muted-foreground py-8">
                            {isLoading ? <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto" /> : <p>No passengers assigned yet.</p>}
                        </div>
                    )}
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
                  <CardTitle>Route Status</CardTitle>
                  <CardDescription>Update your current status.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Button variant="outline">
                    <PlayCircle className="mr-2" /> Start Route
                  </Button>
                  <Button variant="destructive">Cancel Route</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Total Passengers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Users className="w-8 h-8 text-primary" />
                    <p className="text-3xl font-bold">{passengersToShow.length || 0}</p>
                  </div>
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
