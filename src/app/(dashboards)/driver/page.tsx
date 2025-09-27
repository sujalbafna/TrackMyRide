
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile } from '@/lib/types';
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
} from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';

export default function DriverDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const userProfileQuery = useMemoFirebase(
    () =>
      user && !isUserLoading
        ? query(collection(firestore, 'users'), where('id', '==', user.uid))
        : null,
    [user, isUserLoading, firestore]
  );
  const { data: userProfileData, isLoading: isProfileLoading } =
    useCollection<UserProfile>(userProfileQuery);
  const userProfile = userProfileData?.[0];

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
  
  const isLoading = isUserLoading || isProfileLoading;
  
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
            title="Driver Dashboard"
            description="Your route and passenger information for today."
          />

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Your Route for Today</CardTitle>
                  <CardDescription>No route assigned</CardDescription>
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
                  <CardTitle>Route Status</CardTitle>
                  <CardDescription>Update your current status.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Button variant="outline">
                    <PlayCircle className="mr-2" /> Start Route
                  </Button>
                  <Button variant="outline">
                    <Milestone className="mr-2" /> In-Transit
                  </Button>
                  <Button variant="outline">Arrived</Button>
                  <Button variant="destructive">Cancel Route</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Passengers</CardTitle>
                  <CardDescription>Total passengers for this trip.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Users className="w-8 h-8 text-primary" />
                    <p className="text-3xl font-bold">0 / 0</p>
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
