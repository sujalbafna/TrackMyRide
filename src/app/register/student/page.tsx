
'use client';

import { RegisterPageForm } from '../register-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, User } from 'lucide-react';

export default function StudentRegisterPage() {

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
       <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Bus className="h-6 w-6 text-primary" />
          <span>Track My Ride</span>
        </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
            <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
                <User className="w-12 h-12" />
            </div>
          <CardTitle className="text-2xl capitalize">Register as Student</CardTitle>
          <CardDescription>
            Create an account to track your bus and book seats.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterPageForm role="student" />
        </CardContent>
      </Card>
    </main>
  );
}
