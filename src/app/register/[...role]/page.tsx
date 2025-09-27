
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

const validRoles = ['student', 'faculty', 'driver', 'admin'];

export default function RegisterRedirectPage() {
  const router = useRouter();
  const params = useParams();
  
  const role = Array.isArray(params.role) ? params.role[0] : undefined;

  useEffect(() => {
    if (role && validRoles.includes(role)) {
      router.replace(`/register/${role}`);
    } else {
      router.replace('/login');
    }
  }, [role, router]);

  return null; // Render nothing while redirecting
}
