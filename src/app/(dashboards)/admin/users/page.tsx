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
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { UserProfile } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function Page() {
  const firestore = useFirestore();
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  const usersRef = useMemoFirebase(
    () => (firestore && user ? collection(firestore, 'users') : null),
    [firestore, user]
  );
  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(usersRef);

  const adminsRef = useMemoFirebase(
    () => (firestore && user ? collection(firestore, 'admin') : null),
    [firestore, user]
  );
  const { data: admins, isLoading: adminsLoading } = useCollection<UserProfile>(adminsRef);


  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [isUserLoading, user, router]);

  const students = useMemo(() => users?.filter(u => u.userType === 'student') || [], [users]);
  const faculty = useMemo(() => users?.filter(u => u.userType === 'faculty') || [], [users]);
  const drivers = useMemo(() => users?.filter(u => u.userType === 'driver') || [], [users]);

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
          <div className="flex items-center justify-between mb-6">
            <DashboardHeader
              title="User Management"
              description="View registered students, faculty, and drivers."
            />
            {/* The "Add User" button has been removed to facilitate self-registration. */}
          </div>
          
          {usersLoading || isUserLoading || adminsLoading ? (
            <div className="flex justify-center items-center h-96">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : (
             <Tabs defaultValue="students">
              <TabsList>
                <TabsTrigger value="students">Students ({students.length})</TabsTrigger>
                <TabsTrigger value="faculty">Faculty ({faculty.length})</TabsTrigger>
                <TabsTrigger value="drivers">Drivers ({drivers.length})</TabsTrigger>
                <TabsTrigger value="admins">Admins ({admins?.length || 0})</TabsTrigger>
              </TabsList>
              <TabsContent value="students">
                <UserTable columns={columns} data={students} emptyMessage="No students have registered yet." />
              </TabsContent>
              <TabsContent value="faculty">
                <UserTable columns={columns} data={faculty} emptyMessage="No faculty members have registered yet." />
              </TabsContent>
              <TabsContent value="drivers">
                <UserTable columns={columns} data={drivers} emptyMessage="No drivers have registered yet." />
              </TabsContent>
              <TabsContent value="admins">
                <UserTable columns={columns} data={admins || []} emptyMessage="No admins found." />
              </TabsContent>
            </Tabs>
          )}
        </div>
      </main>
    </SidebarInset>
  );
}
