
'use client';

import { useParams, useRouter } from 'next/navigation';
import { LoginPageForm } from '../login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, User, UserCog, UserCheck, CircleUserRound } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { UserProfile } from '@/lib/types';
import { collection, query, where } from 'firebase/firestore';

const roleDetails: { [key: string]: { icon: React.ReactNode; dashboard: string } } = {
  admin: { icon: <UserCog className="w-12 h-12" />, dashboard: '/admin' },
  student: { icon: <User className="w-12 h-12" />, dashboard: '/student' },
  faculty: { icon: <UserCheck className="w-12 h-12" />, dashboard: '/faculty' },
  driver: { icon: <CircleUserRound className="w-12 h-12" />, dashboard: '/driver' },
};

export default function LoginPage() {
  const router = useRouter();
  const params = useParams();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();
  const [shouldRender, setShouldRender] = useState(false);

  const role = Array.isArray(params.role) ? params.role[0] : undefined;

  const userProfileQuery = useMemoFirebase(
    () => (user ? query(collection(firestore, 'users'), where('id', '==', user.uid)) : null),
    [user, firestore]
  );
  const { data: userProfileData, isLoading: isProfileLoading } = useCollection<UserProfile>(userProfileQuery);
  const userProfile = userProfileData?.[0];

  useEffect(() => {
    if (!role || !roleDetails[role]) {
      router.push('/');
      return;
    }

    if (isAuthLoading || (user && isProfileLoading)) {
      // Still loading auth state or user profile
      setShouldRender(false);
      return;
    }

    if (user && userProfile) {
      // User is logged in and we have their profile.
      // Redirect them to their correct dashboard.
      const userDashboard = roleDetails[userProfile.userType]?.dashboard;
      if (userDashboard) {
        router.push(userDashboard);
      } else {
        // If role is unknown, just show the login form for the current page
        setShouldRender(true);
      }
    } else {
      // No user is logged in, show the login form.
      setShouldRender(true);
    }
  }, [isAuthLoading, isProfileLoading, user, userProfile, role, router]);
  
  if (!shouldRender) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  // This check is needed for type safety and to handle invalid roles client-side
  if (!role || !roleDetails[role]) {
     return (
         <div className="flex min-h-screen items-center justify-center">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
    );
  }

  const { icon, dashboard } = roleDetails[role];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
       <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Bus className="h-6 w-6 text-primary" />
          <span>Track My Ride</span>
        </Link>
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
            <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
                {icon}
            </div>
          <CardTitle className="text-2xl capitalize">{`${role} Login`}</CardTitle>
          <CardDescription>
            {`Enter your credentials to access the ${role} dashboard.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginPageForm role={role} dashboardPath={dashboard} />
        </CardContent>
      </Card>
    </main>
  );
}
