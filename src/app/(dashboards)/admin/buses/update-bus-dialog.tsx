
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
import { doc, setDoc, writeBatch } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Bus, UserProfile, WithId } from '@/lib/types';
import { Pencil } from 'lucide-react';

interface UpdateBusDialogProps {
  bus: WithId<Bus>;
  drivers: UserProfile[];
  passengers: UserProfile[];
}

export function UpdateBusDialog({ bus, drivers, passengers }: UpdateBusDialogProps) {
  const [open, setOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof busSchema>>({
    resolver: zodResolver(busSchema),
    defaultValues: {
        ...bus,
        passengerIds: bus.passengerIds || [],
    },
  });

  const onSubmit = async (values: z.infer<typeof busSchema>) => {
    if (!firestore) {
        toast({ variant: 'destructive', title: 'Error', description: 'Firestore not available' });
        return;
    }
    
    try {
      const batch = writeBatch(firestore);
      const busDocRef = doc(firestore, 'buses', bus.id);

      const dataToUpdate: Partial<Bus> = { ...values };
      if (values.driverId === 'unassigned') {
        dataToUpdate.driverId = '';
      }
      batch.set(busDocRef, dataToUpdate, { merge: true });

      const originalPassengers = bus.passengerIds || [];
      const newPassengers = values.passengerIds || [];
      
      const passengersToRemove = originalPassengers.filter(id => !newPassengers.includes(id));
      const passengersToAdd = newPassengers.filter(id => !originalPassengers.includes(id));

      // Remove busId from passengers who were unassigned
      passengersToRemove.forEach(passengerId => {
        const userRef = doc(firestore, 'users', passengerId);
        batch.update(userRef, { busId: '' });
        const publicUserRef = doc(firestore, 'publicUsers', passengerId);
        batch.update(publicUserRef, { busId: '' });
      });

      // Add busId to newly assigned passengers
      passengersToAdd.forEach(passengerId => {
        const userRef = doc(firestore, 'users', passengerId);
        batch.update(userRef, { busId: bus.id });
        const publicUserRef = doc(firestore, 'publicUsers', passengerId);
        batch.update(publicUserRef, { busId: bus.id });
      });

      await batch.commit();
      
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Bus Details</DialogTitle>
        </DialogHeader>
        <BusForm form={form} onSubmit={onSubmit} drivers={drivers} passengers={passengers} buttonText="Save Changes" />
      </DialogContent>
    </Dialog>
  );
}
