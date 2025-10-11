'use client';

import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, query, where, writeBatch, doc } from 'firebase/firestore';
import { SidebarInset } from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { Loader2, Trash2 } from 'lucide-react';
import { Route, Bus, UserProfile, Stop, WithId } from '@/lib/types';
import { AddRouteDialog } from './add-route-dialog';
import { RouteList } from './route-list';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function RouteManagementPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const [selectedRoutes, setSelectedRoutes] = useState<WithId<Route>[]>([]);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const { data: routes, isLoading: routesLoading } = useCollection<WithId<Route>>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'routes') : null), [firestore, user, isUserLoading])
  );
  
  const { data: stops, isLoading: stopsLoading } = useCollection<WithId<Stop>>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'stops') : null), [firestore, user, isUserLoading])
  );
  
  const { data: users, isLoading: usersLoading } = useCollection<WithId<UserProfile>>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'users') : null), [firestore, user, isUserLoading])
  );

  const { data: buses, isLoading: busesLoading } = useCollection<WithId<Bus>>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'buses') : null), [firestore, user, isUserLoading])
  );
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/admin');
    }
  }, [isUserLoading, user, router]);

  const drivers = useMemo(() => users?.filter(u => u.userType === 'driver') || [], [users]);
  const students = useMemo(() => users?.filter(u => u.userType === 'student') || [], [users]);
  const faculty = useMemo(() => users?.filter(u => u.userType === 'faculty') || [], [users]);

  const isLoading = routesLoading || usersLoading || busesLoading || stopsLoading || isUserLoading;

  const handleDeleteSelected = async () => {
    if (!firestore || selectedRoutes.length === 0) return;

    const batch = writeBatch(firestore);

    for (const route of selectedRoutes) {
        // 1. Unassign the bus
        if (route.busId) {
            const busRef = doc(firestore, 'buses', route.busId);
            batch.update(busRef, { routeId: '' });
        }
        // 2. Unassign the driver
        if (route.driverId) {
            const driverRef = doc(firestore, 'users', route.driverId);
            batch.update(driverRef, { routeId: '' });
        }
        // 3. Delete all stops for this route
        const routeStops = stops?.filter(s => s.routeId === route.id) || [];
        for (const stop of routeStops) {
            batch.delete(doc(firestore, 'stops', stop.id));
        }
        // 4. Unassign all users
        const allUsersOnRoute = [...(students || []), ...(faculty || [])].filter(u => u.routeId === route.id);
        for (const user of allUsersOnRoute) {
            batch.update(doc(firestore, 'users', user.id), { busId: '', routeId: '', stopId: '' });
        }
        // 5. Delete the route itself
        batch.delete(doc(firestore, 'routes', route.id));
    }

    try {
        await batch.commit();
        toast({
            title: 'Routes Deleted',
            description: `${selectedRoutes.length} route(s) have been successfully removed.`,
        });
        setSelectedRoutes([]);
    } catch (error) {
        console.error("Error deleting routes:", error);
        toast({
            variant: 'destructive',
            title: "Error",
            description: "Failed to delete selected routes.",
        });
    } finally {
        setIsDeleteDialogOpen(false);
    }
  };


  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarInset>
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete {selectedRoutes.length} route(s) and all associated data, including stops and passenger assignments. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={handleDeleteSelected}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Route Management"
            description="Create, view, and manage bus routes, stops, and assignments."
          />

          <div className="flex justify-end mb-4 gap-2">
            {selectedRoutes.length > 0 && (
                <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete ({selectedRoutes.length})
                </Button>
            )}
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
              students={students || []}
              faculty={faculty || []}
              selectedRoutes={selectedRoutes}
              setSelectedRoutes={setSelectedRoutes}
          />
        </div>
      </main>
    </SidebarInset>
  );
}
