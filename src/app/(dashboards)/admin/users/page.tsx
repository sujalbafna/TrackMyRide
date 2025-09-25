'use client';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import { SidebarInset } from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { UserTable } from './user-table';
import { columns } from './columns';
import { Loader2 } from 'lucide-react';
import { AddUserDialog } from './add-user-dialog';

export default function Page() {
  const firestore = useFirestore();
  const usersRef = useMemoFirebase(
    () => (firestore ? collection(firestore, 'users') : null),
    [firestore]
  );
  const { data: users, isLoading } = useCollection(usersRef);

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
          {isLoading ? (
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
