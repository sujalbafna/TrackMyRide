'use client';

import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, User, UserCog, UserCheck, CircleUserRound } from 'lucide-react';
import { RegisterPageForm } from '../register-form';
import { useEffect } from 'react';

const roleDetails: { [key: string]: { icon: React.ReactNode; } } = {
  admin: { icon: <UserCog className="w-12 h-12" /> },
  student: { icon: <User className="w-12 h-12" /> },
  faculty: { icon: <UserCheck className="w-12 h-12" /> },
  driver: { icon: <CircleUserRound className="w-12 h-12" /> },
};

export default function RegisterPage() {
  const router = useRouter();
  const params = useParams();
  
  const role = Array.isArray(params.role) ? params.role[0] : undefined;

  useEffect(() => {
    // Admins cannot register through the UI. Redirect if someone tries to access /register/admin
    if (role === 'admin') {
      router.push('/login/admin');
    }
  }, [role, router]);

  if (!role || !roleDetails[role] || role === 'admin') {
    return null; // Or a loading/redirecting indicator
  }

  const { icon } = roleDetails[role];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
       <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Bus className="h-6 w-6 text-primary" />
          <span>Track My Ride</span>
        </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
            <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
                {icon}
            </div>
          <CardTitle className="text-2xl capitalize">{`Register as ${role}`}</CardTitle>
          <CardDescription>
            {`Create an account to access the ${role} dashboard.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterPageForm role={role} />
        </CardContent>
      </Card>
    </main>
  );
}
