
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
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { BusForm, busSchema, BusFormValues } from './bus-form';
import { useFirestore } from '@/firebase';
import { doc, setDoc, writeBatch } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Bus, UserProfile, WithId, Route } from '@/lib/types';
import { Pencil } from 'lucide-react';

interface UpdateBusDialogProps {
  bus: WithId<Bus>;
  drivers: UserProfile[];
  students: UserProfile[];
  faculty: UserProfile[];
  routes: WithId<Route>[];
}

export function UpdateBusDialog({ bus, drivers, students, faculty, routes }: UpdateBusDialogProps) {
  const [open, setOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<BusFormValues>({
    resolver: zodResolver(busSchema),
    defaultValues: {
        busNumber: bus.busNumber,
        capacity: bus.capacity,
        driverId: bus.driverId,
        studentIds: bus.passengerIds?.filter(id => students.some(s => s.id === id)) || [],
        facultyIds: bus.passengerIds?.filter(id => faculty.some(f => f.id === id)) || [],
    },
  });

  const onSubmit = async (values: BusFormValues) => {
    if (!firestore) {
        toast({ variant: 'destructive', title: 'Error', description: 'Firestore not available' });
        return;
    }
    
    try {
      const batch = writeBatch(firestore);
      const busDocRef = doc(firestore, 'buses', bus.id);

      const newPassengerIds = [...(values.studentIds || []), ...(values.facultyIds || [])];
      
      const assignedRoute = routes.find(r => r.busId === bus.id);
      const routeId = assignedRoute ? assignedRoute.id : '';

      const dataToUpdate: Partial<Bus> = { 
          busNumber: values.busNumber,
          capacity: values.capacity,
          driverId: values.driverId === 'unassigned' ? '' : values.driverId,
          passengerIds: newPassengerIds,
          routeId: routeId,
      };
      
      batch.set(busDocRef, dataToUpdate, { merge: true });

      const originalPassengers = bus.passengerIds || [];
      
      const passengersToRemove = originalPassengers.filter(id => !newPassengerIds.includes(id));
      const passengersToAdd = newPassengerIds.filter(id => !originalPassengers.includes(id));

      // Remove busId and routeId from passengers who were unassigned
      passengersToRemove.forEach(passengerId => {
        const userRef = doc(firestore, 'users', passengerId);
        batch.update(userRef, { busId: '', routeId: '' });
      });

      // Add busId and routeId to newly assigned passengers
      passengersToAdd.forEach(passengerId => {
        const userRef = doc(firestore, 'users', passengerId);
        batch.update(userRef, { busId: bus.id, routeId: routeId });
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
          <DialogDescription>
            Update the bus information, driver, and passenger assignments.
          </DialogDescription>
        </DialogHeader>
        <BusForm form={form} onSubmit={onSubmit} drivers={drivers} students={students} faculty={faculty} buttonText="Save Changes" />
      </DialogContent>
    </Dialog>
  );
}
