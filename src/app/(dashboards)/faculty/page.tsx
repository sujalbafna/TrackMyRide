
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { UserProfile, Route, Bus, Stop, WithId } from '@/lib/types';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ClipboardCheck, MessageSquare, Loader2, Users, Map as MapIcon } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { MapView } from '@/components/map-view';

export default function FacultyDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(
      useMemoFirebase(() => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null), [user, isUserLoading, firestore])
  );

  const { data: route, isLoading: routeLoading } = useDoc<Route>(
      useMemoFirebase(() => (userProfile?.routeId && firestore ? doc(firestore, 'routes', userProfile.routeId) : null), [userProfile, firestore])
  );
  
  const { data: bus, isLoading: busLoading } = useDoc<WithId<Bus>>(
      useMemoFirebase(() => (userProfile?.busId && firestore ? doc(firestore, 'buses', userProfile.busId) : null), [userProfile, firestore])
  );
  
  const { data: passengers, isLoading: passengersLoading } = useCollection<UserProfile>(
      useMemoFirebase(() => (bus?.id && firestore ? query(collection(firestore, 'users'), where('busId', '==', bus.id)) : null), [bus, firestore])
  );
  
  const { data: routeStops, isLoading: routeStopsLoading } = useCollection<WithId<Stop>>(
    useMemoFirebase(() => (route?.id && firestore ? query(collection(firestore, 'stops'), where('routeId', '==', route.id)) : null), [route, firestore])
  );


  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/faculty');
    }
    if (!isProfileLoading && userProfile && userProfile.userType !== 'faculty') {
        if(userProfile.userType === 'admin') {
            router.push('/admin');
        } else {
            router.push(`/login/${userProfile.userType}`);
        }
    }
  }, [isUserLoading, user, isProfileLoading, userProfile, router]);

  const isLoading = isUserLoading || isProfileLoading || routeLoading || busLoading || passengersLoading || routeStopsLoading;

  if (isLoading || !userProfile || userProfile.userType !== 'faculty') {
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
            description="Manage student attendance and view bus information."
          />

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-6">
             <Card>
              <CardHeader>
                <CardTitle>Assigned Route</CardTitle>
                <CardDescription>Your designated route</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{route?.name || 'Not Assigned'}</p>
              </CardContent>
            </Card>
             <Card>
              <CardHeader>
                <CardTitle>Assigned Bus</CardTitle>
                <CardDescription>Your bus number</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{bus?.busNumber || 'N/A'}</p>
              </CardContent>
            </Card>
             <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Passengers</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{passengers?.length || 0}</div>
                <p className="text-xs text-muted-foreground">on your assigned bus</p>
              </CardContent>
            </Card>
             <Card>
              <CardHeader>
                <CardTitle>Attendance</CardTitle>
                <CardDescription>Mark today's attendance</CardDescription>
              </CardHeader>
               <CardContent>
                  <Link href="/faculty/attendance" passHref>
                    <Button className="w-full">
                        <ClipboardCheck className="mr-2 h-4 w-4" /> Go to Attendance
                    </Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Live Bus Monitoring</CardTitle>
              <CardDescription>
                Real-time location of your assigned bus.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center">
                <MapView stops={routeStops || []} buses={bus || undefined}/>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </SidebarInset>
  );
}
