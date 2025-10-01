
'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Fee, UserProfile, WithId } from '@/lib/types';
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
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

type FeeWithStudent = WithId<Fee> & {
    studentName: string;
    studentEmail: string;
}

const handleDelete = async (firestore: any, id: string, toast: any) => {
  if (window.confirm('Are you sure you want to delete this fee record? This cannot be undone.')) {
    try {
      const feeDocRef = doc(firestore, 'fees', id);
      await deleteDoc(feeDocRef);
      toast({
        title: 'Fee Deleted',
        description: 'The fee record has been successfully removed.',
      });
    } catch (error) {
      console.error("Error deleting fee: ", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete fee record. Please try again.',
      });
    }
  }
};

const getStatusVariant = (status: 'pending' | 'paid' | 'overdue'): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (status) {
        case 'paid': return 'secondary';
        case 'overdue': return 'destructive';
        case 'pending':
        default: return 'outline';
    }
}

export const columns: ColumnDef<FeeWithStudent>[] = [
  {
    accessorKey: 'studentName',
    header: 'Student',
  },
  {
    accessorKey: 'description',
    header: 'Description',
  },
  {
    accessorKey: 'amount',
    header: 'Amount',
    cell: ({ row }) => {
        const amount = parseFloat(row.getValue('amount'))
        const formatted = new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
        }).format(amount);
        return <div className="font-medium">{formatted}</div>
    }
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
        const status = row.getValue('status') as 'pending' | 'paid' | 'overdue';
        return <Badge variant={getStatusVariant(status)} className="capitalize">{status}</Badge>
    }
  },
  {
    accessorKey: 'dueDate',
    header: 'Due Date',
    cell: ({ row }) => {
        const date = row.original.dueDate?.toDate();
        return date ? format(date, 'PPP') : 'N/A';
    }
  },
  {
    accessorKey: 'paidAt',
    header: 'Paid At',
    cell: ({ row }) => {
        const date = row.original.paidAt?.toDate();
        return date ? format(date, 'PPP p') : 'N/A';
    }
  },
  {
    accessorKey: 'transactionId',
    header: 'Transaction ID',
    cell: ({ row }) => {
        const transactionId = row.original.transactionId;
        return transactionId ? <span className='font-mono text-xs'>{transactionId}</span> : 'N/A';
    }
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const fee = row.original;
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
              {/* TODO: Add Edit Functionality */}
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  handleDelete(firestore, fee.id, toast);
                }}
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
