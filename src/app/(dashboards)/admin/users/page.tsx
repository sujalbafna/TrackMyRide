'use client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import { SidebarInset } from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { UserTable } from './user-table';
import { columns } from './columns';
import { Loader2 } from 'lucide-react';
import { AddUserDialog } from './add-user-dialog';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function Page() {
  const firestore = useFirestore();
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  const usersRef = useMemoFirebase(
    () => (firestore && user ? collection(firestore, 'users') : null),
    [firestore, user]
  );
  const { data: users, isLoading: usersLoading } = useCollection(usersRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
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
            title="User Management"
            description="Add, update, and remove students, faculty, and drivers."
          />
          <div className="flex justify-end mb-4">
            <AddUserDialog />
          </div>
          {usersLoading || isUserLoading ? (
            <div className="flex justify-center items-center h-96">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : (
            <UserTable columns={columns} data={users || []} />
          )}
        </div>
      </main>
    </SidebarInset>
  );
}
