
'use client';

import { LoginPageForm } from '../login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, User } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserProfile } from '@/lib/types';
import { collection, query, where } from 'firebase/firestore';
import Image from 'next/image';

export default function StudentLoginPage() {
  const router = useRouter();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();
  const [shouldRender, setShouldRender] = useState(false);

  const userProfileQuery = useMemoFirebase(
    () => (user ? query(collection(firestore, 'users'), where('id', '==', user.uid)) : null),
    [user, firestore]
  );
  const { data: userProfileData, isLoading: isProfileLoading } = useCollection<UserProfile>(userProfileQuery);
  const userProfile = userProfileData?.[0];

  useEffect(() => {
    if (isAuthLoading || (user && isProfileLoading)) {
      setShouldRender(false);
      return;
    }

    if (user && userProfile) {
      if (userProfile.userType === 'student') {
        router.push('/student');
      } else {
        // If a non-student is logged in, send them to their own dashboard
        router.push(`/${userProfile.userType}`);
      }
    } else {
      // No user is logged in, render the login page
      setShouldRender(true);
    }
  }, [isAuthLoading, isProfileLoading, user, userProfile, router]);

  if (!shouldRender) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
       <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
        <Image src="/logo.png" alt="Logo" width={32} height={32} />
        <span>MIT Art, Design & Technology</span>
      </Link>
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
            <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
                <User className="w-12 h-12" />
            </div>
          <CardTitle className="text-2xl capitalize">Student Login</CardTitle>
          <CardDescription>
            Enter your credentials to access the student dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginPageForm role="student" dashboardPath="/student" />
        </CardContent>
      </Card>
    </main>
  );
}
