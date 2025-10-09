
'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { collection, doc, query, where, limit, orderBy, setDoc, Timestamp } from 'firebase/firestore';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile, Bus, Stop, Route, Notification as NotificationType, WithId, Attendance } from '@/lib/types';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { MapPin, Bus as BusIcon, Siren, Loader2, ClipboardCheck, Bell, Milestone, UserCircle, Phone, Check, X } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { MapView } from '@/components/map-view';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const DailyCheckinCard = () => {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const today = format(new Date(), 'yyyy-MM-dd');
    const [isUpdating, setIsUpdating] = useState(false);

    const {data: userProfile} = useDoc<UserProfile>(useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [user, firestore]));

    const attendanceRef = useMemoFirebase(() => {
        if (!user || !firestore) return null;
        const checkinId = `checkin-${today}-${user.uid}`;
        return doc(firestore, 'attendance', checkinId);
    }, [user, firestore, today]);

    const { data: todaysAttendance, isLoading } = useDoc<Attendance>(attendanceRef);

    const handleSetIntention = async (intention: 'riding' | 'not_riding') => {
        if (!user || !firestore || !userProfile?.busId || !userProfile?.routeId) {
            toast({ variant: 'destructive', title: 'Error', description: 'Cannot update status. You are not assigned to a bus or route.' });
            return;
        }
        setIsUpdating(true);
        try {
            const checkinId = `checkin-${today}-${user.uid}`;
            const attendanceDocRef = doc(firestore, 'attendance', checkinId);

            const attendanceData: Partial<Attendance> = {
                id: checkinId,
                userId: user.uid,
                busId: userProfile.busId,
                routeId: userProfile.routeId,
                attendanceDate: today,
                intention: intention,
                markedAt: Timestamp.now(),
            };
            
            await setDoc(attendanceDocRef, attendanceData, { merge: true });

            toast({ title: 'Status Updated', description: `You have marked that you are ${intention === 'riding' ? 'riding' : 'not riding'} today.` });

        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to update your status.' });
        } finally {
            setIsUpdating(false);
        }
    }
    
    if(isLoading) {
        return (
            <Card>
                <CardHeader><CardTitle>Daily Check-in</CardTitle></CardHeader>
                <CardContent className='flex justify-center items-center h-24'>
                    <Loader2 className='animate-spin'/>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Daily Check-in</CardTitle>
                <CardDescription>Let us know if you're taking the bus today, {format(new Date(), 'PPP')}.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {todaysAttendance?.intention ? (
                    <div className={cn('p-4 rounded-md text-center font-semibold', todaysAttendance.intention === 'riding' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}>
                        {todaysAttendance.intention === 'riding' ? "You are confirmed for today's ride." : "You have opted out of today's ride."}
                    </div>
                ) : null}
                <div className='flex gap-4'>
                    <Button className='w-full' variant='secondary' onClick={() => handleSetIntention('riding')} disabled={isUpdating || todaysAttendance?.intention === 'riding'}>
                        <Check className='mr-2'/> Riding Today
                    </Button>
                     <Button className='w-full' variant='outline' onClick={() => handleSetIntention('not_riding')} disabled={isUpdating || todaysAttendance?.intention === 'not_riding'}>
                        <X className='mr-2'/> Not Riding Today
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};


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
      [userProfile?.busId, firestore]
    )
  );

  const { data: userStop, isLoading: userStopLoading } = useDoc<Stop>(
    useMemoFirebase(
      () => (userProfile?.stopId && firestore ? doc(firestore, 'stops', userProfile.stopId) : null),
      [userProfile?.stopId, firestore]
    )
  );
  
  const { data: route, isLoading: routeLoading } = useDoc<Route>(
    useMemoFirebase(
      () => (userProfile?.routeId && firestore ? doc(firestore, 'routes', userProfile.routeId) : null),
      [userProfile?.routeId, firestore]
    )
  );
  
  const { data: driver, isLoading: driverLoading } = useDoc<UserProfile>(
    useMemoFirebase(
      () => (route?.driverId && firestore ? doc(firestore, 'users', route.driverId) : null),
      [route?.driverId, firestore]
    )
  );
  
  const { data: routeStops, isLoading: routeStopsLoading } = useCollection<Stop>(
    useMemoFirebase(
      () => (route?.id && firestore ? query(collection(firestore, 'stops'), where('routeId', '==', route.id)) : null),
      [route?.id, firestore]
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
                     <MapView stops={routeStops || []} bus={bus || undefined} userStop={userStop || undefined} />
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
              <DailyCheckinCard />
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

    