
'use client';

import { LoginPageForm } from '../login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, User } from 'lucide-react';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function StudentLoginPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && user) {
      // If user is logged in, redirect them to their dashboard.
      // This assumes a user profile fetch is not needed here, 
      // as the dashboard itself will handle role verification.
      router.push('/student');
    }
  }, [isUserLoading, user, router]);

  if (isUserLoading || user) {
    // Show a loader while checking auth state or redirecting
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
       <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Bus className="h-6 w-6 text-primary" />
          <span>Track My Ride</span>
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

