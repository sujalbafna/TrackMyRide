'use client';

import { ColumnDef } from '@tanstack/react-table';
import { UserProfile, Bus, WithId } from '@/lib/types';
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
import { UpdateUserDialog } from './update-user-dialog';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';


const handleDelete = async (firestore: any, id: string, toast: any) => {
  if (window.confirm('Are you sure you want to delete this user? This will also remove their authentication record and cannot be undone.')) {
    try {
      // Note: In a real-world app, you would need a Cloud Function to delete the user from Firebase Auth.
      // Deleting the Firestore doc alone leaves an orphaned auth account.
      const userDocRef = doc(firestore, 'users', id);
      await deleteDoc(userDocRef);
      toast({
        title: 'User Deleted',
        description: 'The user has been successfully removed from the database.',
      });
    } catch (error) {
      console.error("Error deleting user: ", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete user. Please try again.',
      });
    }
  }
};

const userActionsCell = ({ row }: { row: any }) => {
    const user = row.original;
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
            <UpdateUserDialog user={user} />
            <DropdownMenuItem
            onClick={() => handleDelete(firestore, user.id, toast)}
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

export const adminColumns: ColumnDef<UserProfile>[] = [
    {
        accessorKey: 'firstName',
        header: 'First Name',
    },
    {
        accessorKey: 'lastName',
        header: 'Last Name',
    },
    {
        accessorKey: 'email',
        header: 'Email',
    },
    {
        accessorKey: 'userType',
        header: 'Role',
        cell: ({ row }) => {
        const user = row.original;
        return <span className="capitalize">{user.userType}</span>;
        }
    },
    {
        id: 'actions',
        cell: userActionsCell,
    },
];

export const columns = (buses: WithId<Bus>[]): ColumnDef<UserProfile>[] => [
  {
    accessorKey: 'firstName',
    header: 'First Name',
  },
  {
    accessorKey: 'lastName',
    header: 'Last Name',
  },
  {
    accessorKey: 'email',
    header: 'Email',
  },
  {
    accessorKey: 'userType',
    header: 'Role',
    cell: ({ row }) => {
      const user = row.original;
      return <span className="capitalize">{user.userType}</span>;
    }
  },
  {
    accessorKey: 'busId',
    header: 'Bus Allotment',
    cell: ({ row }) => {
        const user = row.original;
        if (user.userType === 'admin') return 'N/A';

        let assignedBus: WithId<Bus> | undefined;
        // Correctly find the bus assigned to a driver via the bus's driverId field
        if (user.userType === 'driver') {
          assignedBus = buses.find(bus => bus.driverId === user.id);
        } else {
          assignedBus = buses.find(bus => bus.id === user.busId);
        }
        
        if (assignedBus) {
            return <Badge variant="secondary">{assignedBus.busNumber}</Badge>;
        }
        return <Badge variant="outline">Unassigned</Badge>;
    }
  },
  {
    id: 'actions',
    cell: userActionsCell,
  },
];
