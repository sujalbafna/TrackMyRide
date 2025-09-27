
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
import Link from 'next/link';
import { ClipboardCheck, MessageSquare, Loader2 } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';

export default function FacultyDashboard() {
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

  const isLoading = isUserLoading || isProfileLoading;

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
            title="Faculty Dashboard"
            description="Manage student attendance and view bus information."
          />

          <div className="grid gap-6 md:grid-cols-2 mb-6">
            <Card className="flex flex-col">
              <CardHeader>
                <CardTitle>Attendance</CardTitle>
                <CardDescription>
                  Mark student attendance for today's trip.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow flex items-center justify-center">
                <ClipboardCheck className="w-16 h-16 text-primary/50" />
              </CardContent>
              <CardContent>
                <Link href="/faculty/attendance" passHref>
                  <Button className="w-full">Go to Attendance</Button>
                </Link>
              </CardContent>
            </Card>
            <Card className="flex flex-col">
              <CardHeader>
                <CardTitle>Announcements</CardTitle>
                <CardDescription>
                  Send messages to students on your bus.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-grow flex items-center justify-center">
                <MessageSquare className="w-16 h-16 text-primary/50" />
              </CardContent>
              <CardContent>
                <Link href="/faculty/communication" passHref>
                  <Button className="w-full">Send Announcement</Button>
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
                <p className="text-muted-foreground">Map Placeholder</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </SidebarInset>
  );
}
