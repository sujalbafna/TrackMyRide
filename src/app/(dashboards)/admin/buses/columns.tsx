'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Bus, UserProfile } from '@/lib/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Trash2 } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { UpdateBusDialog } from './update-bus-dialog';
import { useToast } from '@/hooks/use-toast';

const handleDelete = async (firestore: any, id: string, toast: any) => {
  if (window.confirm('Are you sure you want to delete this bus? This action cannot be undone.')) {
    try {
      const busDocRef = doc(firestore, 'buses', id);
      await deleteDoc(busDocRef);
      toast({
        title: 'Bus Deleted',
        description: 'The bus has been successfully removed from the database.',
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

export const columns = (drivers: UserProfile[]): ColumnDef<Bus>[] => [
  {
    accessorKey: 'licensePlate',
    header: 'License Plate',
  },
  {
    accessorKey: 'capacity',
    header: 'Capacity',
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
    cell: ({ row }) => {
      const bus = row.original;
      const firestore = useFirestore();
      const { toast } = useToast();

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
              <UpdateBusDialog bus={bus} drivers={drivers} />
              <DropdownMenuItem
                onClick={() => handleDelete(firestore, bus.id, toast)}
                className="text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      );
    },
  },
];
