
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

const validRoles = ['student', 'faculty', 'driver', 'admin'];

export default function RegisterRedirectPage() {
  const router = useRouter();
  const params = useParams();
  
  const role = Array.isArray(params.role) ? params.role[0] : undefined;

  useEffect(() => {
    if (role && validRoles.includes(role)) {
      // The URL is already correct, so we don't need to do anything.
      // This page component will be rendered by Next.js.
      // If we wanted to redirect to a different structure, we would do it here.
      // For example: router.replace(`/auth/register?role=${role}`);
    } else {
      // If the role is invalid or not present, redirect to a default page.
      router.replace('/login');
    }
  }, [role, router]);

  // The actual UI for each role is handled by the specific `/[role]/page.tsx` file.
  // This component can return a loading state or null.
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-12 w-12 animate-spin text-primary" />
    </div>
  );
}
