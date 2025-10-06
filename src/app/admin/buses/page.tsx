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
import { BusTable } from './bus-table';
import { columns } from './columns';
import { Loader2 } from 'lucide-react';
import { AddBusDialog } from './add-bus-dialog';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { UserProfile, Route, WithId, Bus } from '@/lib/types';

export default function Page() {
  const firestore = useFirestore();
  const router = useRouter();
  const { user, isUserLoading } = useUser();

  const usersQuery = useMemoFirebase(
    () => (firestore && user && !isUserLoading ? collection(firestore, 'users') : null),
    [firestore, user, isUserLoading]
  );
  const { data: users, isLoading: usersLoading } = useCollection<WithId<UserProfile>>(usersQuery);

  const busesRef = useMemoFirebase(
    () => (firestore && user && !isUserLoading ? collection(firestore, 'buses') : null),
    [firestore, user, isUserLoading]
  );
  const { data: buses, isLoading: busesLoading } = useCollection<WithId<Bus>>(busesRef);
  
  const routesRef = useMemoFirebase(
    () => (firestore && user && !isUserLoading ? collection(firestore, 'routes') : null),
    [firestore, user, isUserLoading]
  );
  const { data: routes, isLoading: routesLoading } = useCollection<WithId<Route>>(routesRef);
  
  const drivers = useMemo(() => users?.filter(u => u.userType === 'driver') || [], [users]);
  const students = useMemo(() => users?.filter(u => u.userType === 'student') || [], [users]);
  const faculty = useMemo(() => users?.filter(u => u.userType === 'faculty') || [], [users]);


  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/admin');
    }
  }, [isUserLoading, user, router]);

  const isLoading = busesLoading || usersLoading || routesLoading || isUserLoading;

  if (isLoading || !user) {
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
            title="Bus Management"
            description="Add, edit, remove buses, and assign them to drivers and passengers."
          />
          <div className="flex justify-end mb-4">
            <AddBusDialog drivers={drivers} students={students} faculty={faculty} routes={routes || []} />
          </div>
          {isLoading ? (
            <div className="flex justify-center items-center h-96">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : (
            <BusTable columns={columns(drivers, students, faculty, routes || [])} data={buses || []} />
          )}
        </div>
      </main>
    </SidebarInset>
  );
}
