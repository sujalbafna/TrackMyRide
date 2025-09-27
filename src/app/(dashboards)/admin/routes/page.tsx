
'use client';

import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
import { SidebarInset } from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { Loader2 } from 'lucide-react';
import { Route, Bus, UserProfile, Stop, WithId } from '@/lib/types';
import { AddRouteDialog } from './add-route-dialog';
import { RouteList } from './route-list';

export default function RouteManagementPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  const { data: routes, isLoading: routesLoading } = useCollection<WithId<Route>>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'routes') : null), [firestore, user, isUserLoading])
  );
  
  const { data: stops, isLoading: stopsLoading } = useCollection<WithId<Stop>>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'stops') : null), [firestore, user, isUserLoading])
  );

  const { data: drivers, isLoading: driversLoading } = useCollection<WithId<UserProfile>>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? query(collection(firestore, 'users'), where('userType', '==', 'driver')) : null), [firestore, user, isUserLoading])
  );
  
  const { data: buses, isLoading: busesLoading } = useCollection<WithId<Bus>>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'buses') : null), [firestore, user, isUserLoading])
  );

  const isLoading = routesLoading || driversLoading || busesLoading || stopsLoading || isUserLoading;

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Route Management"
            description="Create, view, and manage bus routes, stops, and assignments."
          />

          {isLoading ? (
            <div className="flex justify-center items-center h-96">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : (
            <>
            <div className="flex justify-end mb-4">
              <AddRouteDialog
                buses={buses || []}
                drivers={drivers || []}
                routes={routes || []}
              />
            </div>
            <RouteList 
                routes={routes || []} 
                stops={stops || []} 
                buses={buses || []}
                drivers={drivers || []}
            />
            </>
          )}
        </div>
      </main>
    </SidebarInset>
  );
}
