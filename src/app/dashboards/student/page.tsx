
'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { collection, doc, query, where, orderBy, limit } from 'firebase/firestore';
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
import { MapPin, Bus as BusIcon, User, Siren, Loader2, Book, ClipboardCheck, Bell, Milestone, UserCircle } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function StudentDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  const { data: bus, isLoading: busLoading } = useDoc<Bus>(
    useMemoFirebase(
      () => (userProfile?.busId ? doc(firestore, 'buses', userProfile.busId) : null),
      [userProfile]
    )
  );

  const { data: stop, isLoading: stopLoading } = useDoc<Stop>(
    useMemoFirebase(
      () => (userProfile?.stopId ? doc(firestore, 'stops', userProfile.stopId) : null),
      [userProfile]
    )
  );
  
  const { data: route, isLoading: routeLoading } = useDoc<Route>(
    useMemoFirebase(
      () => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null),
      [userProfile]
    )
  );
  
  const { data: driver, isLoading: driverLoading } = useDoc<UserProfile>(
      useMemoFirebase(() => (route?.driverId ? doc(firestore, 'users', route.driverId) : null), [route])
  );

  const { data: notifications, isLoading: notificationsLoading } = useCollection<WithId<NotificationType>>(
      useMemoFirebase(() => (user && !isUserLoading ? query(collection(firestore, 'notifications'), where('userId', '==', user.uid), orderBy('sentAt', 'desc'), limit(5)) : null), [user, isUserLoading, firestore])
  );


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
  
  const isLoading = isUserLoading || isProfileLoading || busLoading || stopLoading || routeLoading || driverLoading || notificationsLoading;
  
  if (isLoading || !user || !userProfile || userProfile.userType !== 'student') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const quickLinks = [
      { href: "/student/booking", icon: Book, label: "Bookings"},
      { href: "/student/profile", icon: ClipboardCheck, label: "Attendance"},
      { href: "/student/profile", icon: Bell, label: "Notifications"},
      { href: "/student/sos", icon: Siren, label: "SOS"},
  ];

  const recentAlert = notifications?.find(n => n.type === 'emergency' || n.type === 'delay_alert');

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
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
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
                        <div className="flex items-center gap-4">
                            <UserCircle className="w-6 h-6 text-primary" />
                            <div>
                            <p className="text-sm text-muted-foreground">Driver</p>
                            <p className="text-lg font-bold">{driver ? `${driver.firstName} ${driver.lastName}` : 'N/A'}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <MapPin className="w-6 h-6 text-primary" />
                            <div>
                            <p className="text-sm text-muted-foreground">Your Stop</p>
                            <p className="text-lg font-bold">{stop?.name || 'Not Assigned'}</p>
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
              <Card>
                <CardHeader>
                  <CardTitle>Your Bus Location</CardTitle>
                  <CardDescription>No active trip</CardDescription>
                </Header>
                <CardContent>
                  <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center">
                    <p className="text-muted-foreground">Map Placeholder</p>
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
             <div className='grid grid-cols-2 gap-4'>
                {quickLinks.map(link => (
                    <Link href={link.href} key={link.label}>
                        <Card className='hover:bg-muted transition-colors h-full'>
                            <CardContent className='pt-6 flex flex-col items-center justify-center text-center'>
                                <link.icon className='w-8 h-8 mb-2 text-primary'/>
                                <p className='font-semibold'>{link.label}</p>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>
              
               
            </div>
          </div>
        </div>
      </main>
    </SidebarInset>
  );
}
