'use client';

import { useParams, useRouter } from 'next/navigation';
import { LoginPageForm } from '../login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, User, UserCog, UserCheck, CircleUserRound } from 'lucide-react';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';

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

  let role = Array.isArray(params.role) ? params.role[0] : params.role;
  if (!role || !['admin', 'student', 'faculty', 'driver'].includes(role)) {
    role = 'default';
  }
  
  const { icon, dashboard } = roleDetails[role];

  if (isUserLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (user) {
    // Check if the user's profile exists and matches the role
    // This logic is now handled inside LoginPageForm on sign-in
    router.push(dashboard);
    return null;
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
                {icon}
            </div>
          <CardTitle className="text-2xl capitalize">{role} Login</CardTitle>
          <CardDescription>
            Enter your credentials to access the {role} dashboard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginPageForm role={role} dashboardPath={dashboard} />
        </CardContent>
      </Card>
    </main>
  );
}