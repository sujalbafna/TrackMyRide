
'use client';

import { LoginPageForm } from '../login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { User, ChevronLeft } from 'lucide-react';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';

export default function StudentLoginPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    if (isUserLoading) {
      setShouldRender(false);
      return;
    }
    // If a user is already logged in, the generic [...role] page will handle redirection.
    // This page should only render if there is no user, allowing them to log in.
    if (!user) {
      setShouldRender(true);
    }
  }, [isUserLoading, user, router]);

  if (!shouldRender) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 relative">
       <div className="absolute inset-0 -z-10">
        <Image
          src="https://plus.unsplash.com/premium_photo-1661962842425-9a9097759880?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHx1bml2ZXJzaXR5JTIwY2FtcHVzJTIwZGFya3xlbnwwfHx8fDE3NTg4NzM1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080"
          alt="University Campus"
          fill
          style={{ objectFit: 'cover' }}
          className="opacity-20"
          data-ai-hint="university campus dark"
        />
        <div className="absolute inset-0 bg-background/60 backdrop-blur-sm"></div>
      </div>
      
       <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
        <Image src="/logo.png" alt="Logo" width={32} height={32} />
        <span>MIT Art, Design & Technology</span>
      </Link>
      
      <Button asChild variant="outline" className="absolute top-8 right-8">
        <Link href="/login">
            <ChevronLeft className="mr-2 h-4 w-4" />
            Back
        </Link>
      </Button>

      <Card className="w-full max-w-sm bg-background/80 backdrop-blur-lg">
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
