
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc, setDoc, Timestamp } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { UserProfile, Route, Bus, Stop, WithId, Attendance } from '@/lib/types';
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
import { ClipboardCheck, MessageSquare, Loader2, Users, Map as MapIcon, Check, X } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { MapView } from '@/components/map-view';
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

export default function FacultyDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(
      useMemoFirebase(() => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null), [user, isUserLoading, firestore])
  );

  const { data: route, isLoading: routeLoading } = useDoc<Route>(
      useMemoFirebase(() => (userProfile?.routeId && firestore ? doc(firestore, 'routes', userProfile.routeId) : null), [userProfile?.routeId, firestore])
  );
  
  const { data: bus, isLoading: busLoading } = useDoc<WithId<Bus>>(
      useMemoFirebase(() => (userProfile?.busId && firestore ? doc(firestore, 'buses', userProfile.busId) : null), [userProfile?.busId, firestore])
  );
  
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

  const isLoading = isUserLoading || isProfileLoading || routeLoading || busLoading || ridersLoading || routeStopsLoading;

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

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-6">
             <Card className='lg:col-span-2'>
              <CardHeader>
                <CardTitle>Live Bus Monitoring</CardTitle>
                <CardDescription>
                  Real-time location of your assigned bus.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center">
                  <MapView stops={routeStops || []} bus={bus || undefined}/>
                </div>
              </CardContent>
            </Card>

             <div className="space-y-6">
                 <DailyCheckinCard />
                 <Card>
                  <CardHeader>
                    <CardTitle>Assigned Route</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">{route?.name || 'Not Assigned'}</p>
                     <p className="text-sm text-muted-foreground">{bus?.busNumber || 'No Bus'}</p>
                  </CardContent>
                </Card>
                 <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Confirmed Passengers</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{todaysRiders?.length || 0}</div>
                    <p className="text-xs text-muted-foreground">riding on your bus today</p>
                  </CardContent>
                </Card>
                 <Card>
                  <CardHeader>
                    <CardTitle>Attendance</CardTitle>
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
          </div>
        </div>
      </main>
    </SidebarInset>
  );
}

    