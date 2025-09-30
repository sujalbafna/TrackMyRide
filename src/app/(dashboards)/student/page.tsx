
'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { collection, doc, query, where, limit, orderBy } from 'firebase/firestore';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile, Bus, Stop, Route, Notification as NotificationType, WithId } from '@/lib/types';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { MapPin, Bus as BusIcon, Siren, Loader2, ClipboardCheck, Bell, Milestone, UserCircle, Phone } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { MapView } from '@/components/map-view';

export default function StudentDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const { data: bus, isLoading: busLoading } = useDoc<WithId<Bus>>(
    useMemoFirebase(
      () => (userProfile?.busId && firestore ? doc(firestore, 'buses', userProfile.busId) : null),
      [userProfile, firestore]
    )
  );

  const { data: userStop, isLoading: userStopLoading } = useDoc<Stop>(
    useMemoFirebase(
      () => (userProfile?.stopId && firestore ? doc(firestore, 'stops', userProfile.stopId) : null),
      [userProfile, firestore]
    )
  );
  
  const { data: route, isLoading: routeLoading } = useDoc<Route>(
    useMemoFirebase(
      () => (userProfile?.routeId && firestore ? doc(firestore, 'routes', userProfile.routeId) : null),
      [userProfile, firestore]
    )
  );
  
  const { data: driver, isLoading: driverLoading } = useDoc<UserProfile>(
    useMemoFirebase(() => (route?.driverId && firestore ? doc(firestore, 'users', route.driverId) : null), [route, firestore])
  );
  
  const { data: routeStops, isLoading: routeStopsLoading } = useCollection<Stop>(
    useMemoFirebase(
      () => (route?.id && firestore ? query(collection(firestore, 'stops'), where('routeId', '==', route.id)) : null),
      [route, firestore]
    )
  );

  const notificationsQuery = useMemoFirebase(() => (user && !isUserLoading ? query(collection(firestore, 'notifications'), where('userId', '==', user.uid), orderBy('sentAt', 'desc'), limit(5)) : null), [user, isUserLoading, firestore]);

  const { data: notifications, isLoading: notificationsLoading } = useCollection<WithId<NotificationType>>(notificationsQuery);


  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/student');
    }
    if (!isProfileLoading && userProfile && userProfile.userType !== 'student') {
        if(userProfile.userType === 'admin') {
            router.push('/admin');
        } else {
            router.push(`/login/${userProfile.userType}`);
        }
    }
  }, [isUserLoading, user, isProfileLoading, userProfile, router]);
  
  const isLoading = isUserLoading || isProfileLoading || busLoading || userStopLoading || routeLoading || driverLoading || notificationsLoading || routeStopsLoading;
  
  const sortedNotifications = useMemo(() => {
    if (!notifications) return [];
    return [...notifications].sort((a, b) => b.sentAt.toDate() - a.sentAt.toDate());
  }, [notifications]);
  
  if (isLoading || !user || !userProfile || userProfile.userType !== 'student') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const recentAlert = sortedNotifications?.find(n => n.type === 'emergency' || n.type === 'delay_alert');
  const routeStatus = route?.status || 'Not Started';

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title={`Welcome, ${userProfile.firstName}!`}
            description="Here's the latest on your ride."
          />

          {recentAlert && (
            <Alert variant={recentAlert.type === 'emergency' ? 'destructive': 'default'} className='mb-6'>
                <Bell className="h-4 w-4" />
                <AlertTitle className='capitalize'>{recentAlert.type.replace('_', ' ')}</AlertTitle>
                <AlertDescription>{recentAlert.message}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Your Bus Location</CardTitle>
                  <CardDescription>
                    Status: <span className="font-semibold">{routeStatus}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center">
                     <MapView stops={routeStops || []} buses={bus || undefined} userStop={userStop || undefined} />
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Route Information</CardTitle>
                </CardHeader>
                 <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Milestone className="w-6 h-6 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Route Name</p>
                      <p className="text-lg font-bold">{route?.name || 'Not Assigned'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <BusIcon className="w-6 h-6 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Bus Number</p>
                      <p className="text-lg font-bold">{bus?.busNumber || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <UserCircle className="w-6 h-6 text-primary mt-1" />
                    <div>
                      <p className="text-sm text-muted-foreground">Driver</p>
                      <p className="text-lg font-bold">{driver ? `${driver.firstName} ${driver.lastName}` : 'N/A'}</p>
                      {driver?.phoneNumber && (
                        <a href={`tel:${driver.phoneNumber}`} className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1">
                          <Phone className='w-3 h-3'/>
                          {driver.phoneNumber}
                        </a>
                      )}
                    </div>
                  </div>
                   <div className="flex items-center gap-4">
                    <MapPin className="w-6 h-6 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Your Stop</p>
                      <p className="text-lg font-bold">{userStop?.name || 'Not Assigned'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
               <Card>
                <CardHeader>
                  <CardTitle>My Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                    <p><span className='font-semibold'>Department:</span> {userProfile.department || 'N/A'}</p>
                    <p><span className='font-semibold'>Roll Number:</span> {userProfile.rollNumber || 'N/A'}</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </SidebarInset>
  );
}
