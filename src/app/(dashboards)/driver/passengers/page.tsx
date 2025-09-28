
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { SidebarInset } from '@/components/ui/sidebar';
import { Loader2 } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';

export default function Page() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/driver');
    }
  }, [isUserLoading, user, router]);
  
  if (isUserLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Passenger List"
            description="A list of all students and faculty assigned to your bus."
          />
           <div className="text-center text-muted-foreground py-16 border-2 border-dashed rounded-lg">
                Passenger list is currently unavailable.
            </div>
        </div>
      </main>
    </SidebarInset>
  );
}
