
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
import { RouteForm, routeSchema, type RouteFormValues } from './route-form';
import { useFirestore } from '@/firebase';
import { collection, writeBatch, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Bus, Route, UserProfile, WithId } from '@/lib/types';
import { useMemo } from 'react';

interface AddRouteDialogProps {
  buses: WithId<Bus>[];
  drivers: WithId<UserProfile>[];
  routes: WithId<Route>[];
  students: WithId<UserProfile>[];
  faculty: WithId<UserProfile>[];
}

export function AddRouteDialog({ buses, drivers, routes, students, faculty }: AddRouteDialogProps) {
  const [open, setOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<RouteFormValues>({
    resolver: zodResolver(routeSchema),
    defaultValues: {
      name: '',
      description: '',
      busId: 'unassigned',
      driverId: 'unassigned',
      stops: [{ name: '', passengers: [] }],
    },
  });

  const onSubmit = async (values: RouteFormValues) => {
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Firestore not available' });
      return;
    }

    try {
      const batch = writeBatch(firestore);
      const routeRef = doc(collection(firestore, 'routes'));
      const busId = values.busId !== 'unassigned' ? values.busId : '';
      const driverId = values.driverId !== 'unassigned' ? values.driverId : '';

      const stopIds: string[] = [];
      const allPassengerIds: string[] = [];

      for (let i = 0; i < values.stops.length; i++) {
        const stopData = values.stops[i];
        if (stopData.name.trim()) {
          const stopRef = doc(collection(firestore, 'stops'));
          batch.set(stopRef, {
            name: stopData.name,
            routeId: routeRef.id,
            stopOrder: i,
            passengers: stopData.passengers || [],
          });
          stopIds.push(stopRef.id);

          if (stopData.passengers) {
            stopData.passengers.forEach(p => {
              allPassengerIds.push(p.passengerId);
              const userRef = doc(firestore, 'users', p.passengerId);
              batch.update(userRef, {
                busId: busId,
                routeId: routeRef.id,
                stopId: stopRef.id,
              });
            });
          }
        }
      }

      const newRoute: Omit<Route, 'id'> = {
        name: values.name,
        description: values.description,
        busId: busId,
        driverId: driverId,
        stopOrder: stopIds,
      };
      batch.set(routeRef, newRoute);

      if (busId) {
        const busRef = doc(firestore, 'buses', busId);
        batch.update(busRef, { routeId: routeRef.id, passengerIds: allPassengerIds });
      }
      if (driverId) {
        const driverRef = doc(firestore, 'users', driverId);
        batch.update(driverRef, { routeId: routeRef.id });
      }

      await batch.commit();

      toast({
        title: 'Route Created',
        description: `Route "${values.name}" has been successfully created.`,
      });
      setOpen(false);
      form.reset();
    } catch (error) {
      console.error('Error creating route:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to create route. Please try again.',
      });
    }
  };
  
  const unassignedBuses = useMemo(() => buses.filter(bus => !routes.some(r => r.busId === bus.id)), [buses, routes]);
  const unassignedDrivers = useMemo(() => drivers.filter(driver => !routes.some(r => r.driverId === driver.id)), [drivers, routes]);
  const allPassengersOnRoute = useMemo(() => {
    const stops = form.watch('stops');
    return stops.flatMap(stop => stop.passengers?.map(p => p.passengerId) || []);
  }, [form.watch('stops')]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add New Route
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a New Route</DialogTitle>
          <DialogDescription>
            Define a new route, add stops, and assign a bus, driver and passengers.
          </DialogDescription>
        </DialogHeader>
        <RouteForm
          form={form}
          onSubmit={onSubmit}
          buses={unassignedBuses}
          drivers={unassignedDrivers}
          students={students}
          faculty={faculty}
          allPassengersOnRoute={allPassengersOnRoute}
          buttonText="Create Route"
        />
      </DialogContent>
    </Dialog>
  );
}
