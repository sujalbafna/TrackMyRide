
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Bus, UserProfile, WithId, Route } from '@/lib/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Trash2 } from 'lucide-react';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, deleteDoc, writeBatch, collection, query, where } from 'firebase/firestore';
import { UpdateBusDialog } from './update-bus-dialog';
import { useToast } from '@/hooks/use-toast';
import { useMemo } from 'react';

const handleDelete = async (firestore: any, bus: WithId<Bus>, toast: any) => {
  if (window.confirm('Are you sure you want to delete this bus? This will unassign all passengers and cannot be undone.')) {
    try {
      const batch = writeBatch(firestore);

      const busDocRef = doc(firestore, 'buses', bus.id);
      batch.delete(busDocRef);

      // Unassign all passengers from this bus
      if (bus.passengerIds) {
        bus.passengerIds.forEach(passengerId => {
          const userRef = doc(firestore, 'users', passengerId);
          batch.update(userRef, { busId: '', routeId: '' });
        });
      }

      await batch.commit();

      toast({
        title: 'Bus Deleted',
        description: 'The bus has been successfully removed.',
      });
    } catch (error) {
      console.error("Error deleting bus: ", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete bus. Please try again.',
      });
    }
  }
};

export const columns = (drivers: UserProfile[]): ColumnDef<WithId<Bus>>[] => {
  
  const PassengerDataFetcher = ({ row }: { row: any }) => {
    const firestore = useFirestore();
    const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(
        useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore])
    );
    const { data: routes, isLoading: routesLoading } = useCollection<WithId<Route>>(
        useMemoFirebase(() => firestore ? collection(firestore, 'routes') : null, [firestore])
    );

    const { toast } = useToast();
    const bus = row.original;

    const students = useMemo(() => users?.filter(u => u.userType === 'student') || [], [users]);
    const faculty = useMemo(() => users?.filter(u => u.userType === 'faculty') || [], [users]);

    if (usersLoading || routesLoading || !users || !routes) {
        return <div className="h-8 w-8" />;
    }
    
    return (
        <div className="text-right">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <UpdateBusDialog bus={bus} drivers={drivers} students={students} faculty={faculty} routes={routes} />
              <DropdownMenuItem
                onClick={() => handleDelete(firestore, bus, toast)}
                className="text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
    );
  };

  
  return [
  {
    accessorKey: 'busNumber',
    header: 'Bus Number',
  },
  {
    accessorKey: 'capacity',
    header: 'Capacity',
  },
  {
    accessorKey: 'passengerIds',
    header: 'Passengers',
    cell: ({ row }) => {
        const bus = row.original;
        const count = bus.passengerIds?.length || 0;
        return `${count} / ${bus.capacity}`;
    }
  },
  {
    accessorKey: 'driverId',
    header: 'Assigned Driver',
    cell: ({ row }) => {
        const bus = row.original;
        const driver = drivers.find(d => d.id === bus.driverId);
        return driver ? `${driver.firstName} ${driver.lastName}` : 'Unassigned';
    }
  },
  {
    id: 'actions',
    cell: PassengerDataFetcher,
  },
]};
