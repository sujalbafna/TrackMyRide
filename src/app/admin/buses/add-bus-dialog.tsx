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
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { BusForm, BusFormValues, busSchema } from './bus-form';
import { useFirestore } from '@/firebase';
import { collection, writeBatch, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { UserProfile, WithId, Route } from '@/lib/types';


interface AddBusDialogProps {
  drivers: UserProfile[];
  students: UserProfile[];
  faculty: UserProfile[];
  routes: WithId<Route>[];
}

export function AddBusDialog({ drivers, students, faculty, routes }: AddBusDialogProps) {
  const [open, setOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<BusFormValues>({
    resolver: zodResolver(busSchema),
    defaultValues: {
      busNumber: '',
      capacity: 40,
      driverId: undefined,
      studentIds: [],
      facultyIds: [],
    },
  });

  const onSubmit = async (values: BusFormValues) => {
    if (!firestore) {
        toast({ variant: 'destructive', title: 'Error', description: 'Firestore not available' });
        return;
    }
    try {
      const batch = writeBatch(firestore);
      
      // Generate a new bus document reference with an ID
      const busRef = doc(collection(firestore, 'buses'));
      
      const passengerIds = [...(values.studentIds || []), ...(values.facultyIds || [])];

      // A new bus won't have a route, so the routeId will be empty.
      // A route can be assigned to this bus later from the Route Management page.
      const routeId = '';
      
      // Set the data for the new bus, including its own ID
      batch.set(busRef, { 
        busNumber: values.busNumber,
        capacity: values.capacity,
        driverId: values.driverId,
        passengerIds: passengerIds,
        id: busRef.id,
        routeId: routeId,
      });

      // Update busId and routeId for each assigned passenger
      passengerIds.forEach(passengerId => {
          const userRef = doc(firestore, 'users', passengerId);
          // Now busRef.id is available and correct
          batch.update(userRef, { busId: busRef.id, routeId: routeId });
      });

      await batch.commit();

      toast({
        title: 'Success',
        description: 'Bus has been added successfully.',
      });
      setOpen(false);
      form.reset();
    } catch (error) {
      console.error('Error adding bus:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to add bus. Please try again.',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Bus
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Bus</DialogTitle>
          <DialogDescription>
            Fill out the form to add a new bus and assign a driver and passengers.
          </DialogDescription>
        </DialogHeader>
        <BusForm form={form} onSubmit={onSubmit} drivers={drivers} students={students} faculty={faculty} buttonText="Add Bus" />
      </DialogContent>
    </Dialog>
  );
}
