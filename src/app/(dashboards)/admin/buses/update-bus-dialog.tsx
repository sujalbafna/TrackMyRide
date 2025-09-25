'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { BusForm, busSchema } from './bus-form';
import { useFirestore } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Bus, UserProfile } from '@/lib/types';
import { Pencil } from 'lucide-react';

interface UpdateBusDialogProps {
  bus: Bus;
  drivers: UserProfile[];
}

export function UpdateBusDialog({ bus, drivers }: UpdateBusDialogProps) {
  const [open, setOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof busSchema>>({
    resolver: zodResolver(busSchema),
    defaultValues: bus,
  });

  const onSubmit = async (values: z.infer<typeof busSchema>) => {
    try {
      if (!firestore) {
        throw new Error('Firestore not available');
      }
      const busDocRef = doc(firestore, 'buses', bus.id);
      
      const dataToUpdate: Partial<Bus> = { ...values };
      if (values.driverId === 'unassigned') {
        dataToUpdate.driverId = '';
      }

      await setDoc(busDocRef, dataToUpdate, { merge: true });
      toast({
        title: 'Success',
        description: 'Bus has been updated successfully.',
      });
      setOpen(false);
    } catch (error) {
      console.error('Error updating bus:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update bus. Please try again.',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </DropdownMenuItem>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Bus Details</DialogTitle>
        </DialogHeader>
        <BusForm form={form} onSubmit={onSubmit} drivers={drivers} buttonText="Save Changes" />
      </DialogContent>
    </Dialog>
  );
}
