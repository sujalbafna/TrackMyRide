
'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc } from 'firebase/firestore';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile, Bus, Route } from '@/lib/types';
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
  Milestone,
  Loader2,
  Bus as BusIcon
} from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';

export default function DriverDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

 const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(
      useMemoFirebase(() => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null), [user, isUserLoading, firestore])
  );

  const { data: route, isLoading: routeLoading } = useDoc<Route>(
      useMemoFirebase(() => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null), [userProfile])
  );
  
  const { data: bus, isLoading: busLoading } = useDoc<Bus>(
      useMemoFirebase(() => (userProfile?.busId ? doc(firestore, 'buses', userProfile.busId) : null), [userProfile])
  );
  
  const { data: passengers, isLoading: passengersLoading } = useCollection<UserProfile>(
      useMemoFirebase(() => (bus?.id ? query(collection(firestore, 'users'), where('busId', '==', bus.id)) : null), [bus])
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
  
  const isLoading = isUserLoading || isProfileLoading || routeLoading || busLoading || passengersLoading;
  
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
            <div className="lg:col-span-2">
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
                            <p className='font-bold text-xl'>{bus?.licensePlate || "Not Assigned"}</p>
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
                  <CardTitle>Passengers</CardTitle>
                  <CardDescription>Total passengers on your bus.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Users className="w-8 h-8 text-primary" />
                    <p className="text-3xl font-bold">{passengers?.length || 0}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Safety</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button variant="destructive" className="w-full">
                    <Siren className="mr-2" /> Send Emergency Alert
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </SidebarInset>
  );
}
