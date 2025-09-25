'use client';

import { useParams, useRouter } from 'next/navigation';
import { LoginPageForm } from '../login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, User, UserCog, UserCheck, CircleUserRound } from 'lucide-react';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';

const roleDetails: { [key: string]: { icon: React.ReactNode; dashboard: string } } = {
  admin: { icon: <UserCog className="w-12 h-12" />, dashboard: '/admin' },
  student: { icon: <User className="w-12 h-12" />, dashboard: '/student' },
  faculty: { icon: <UserCheck className="w-12 h-12" />, dashboard: '/faculty' },
  driver: { icon: <CircleUserRound className="w-12 h-12" />, dashboard: '/driver' },
  default: { icon: <Bus className="w-12 h-12" />, dashboard: '/' },
};

export default function LoginPage() {
  const router = useRouter();
  const params = useParams();
  const { user, isUserLoading } = useUser();

  let role = Array.isArray(params.role) ? params.role[0] : 'default';
  if (!role || !['admin', 'student', 'faculty', 'driver'].includes(role)) {
    role = 'default';
  }
  
  const { icon, dashboard } = roleDetails[role];

  useEffect(() => {
    if (!isUserLoading && user) {
        // This is a simplistic redirect. A better implementation would be to
        // check the user's role from their profile and redirect to the correct dashboard.
        router.push(dashboard);
    }
  }, [isUserLoading, user, router, dashboard]);


  if (isUserLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  // If user is loaded and present, the useEffect above will redirect.
  // We can show the login form if there is no user.
  if (!user) {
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
            <CardTitle className="text-2xl capitalize">{role === 'default' ? 'Login' : `${role} Login`}</CardTitle>
            <CardDescription>
              {role === 'default' ? 'Please select a role from the home page.' : `Enter your credentials to access the ${role} dashboard.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {role !== 'default' ? (
                <LoginPageForm role={role} dashboardPath={dashboard} />
            ) : (
                <Link href="/" className='w-full'>
                    <Button className='w-full'>Back to Home</Button>
                </Link>
            )}
          </CardContent>
        </Card>
      </main>
    );
  }

  // This will be shown briefly while redirecting
  return (
    <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
    </div>
    );
}
