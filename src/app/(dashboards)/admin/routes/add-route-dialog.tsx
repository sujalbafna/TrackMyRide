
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
import { collection, writeBatch, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Bus, Route, UserProfile, WithId } from '@/lib/types';

interface AddRouteDialogProps {
  buses: WithId<Bus>[];
  drivers: WithId<UserProfile>[];
  routes: WithId<Route>[];
}

export function AddRouteDialog({ buses, drivers, routes }: AddRouteDialogProps) {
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
      stops: [{ name: '' }],
    },
  });

  const onSubmit = async (values: RouteFormValues) => {
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Firestore not available' });
      return;
    }

    try {
      const batch = writeBatch(firestore);

      // 1. Create the new route document
      const routeRef = doc(collection(firestore, 'routes'));
      const stopIds: string[] = [];

      // 2. Create new stop documents for this route
      for (let i = 0; i < values.stops.length; i++) {
        const stop = values.stops[i];
        if (stop.name.trim()) {
          const stopRef = doc(collection(firestore, 'stops'));
          batch.set(stopRef, {
            name: stop.name,
            routeId: routeRef.id,
            stopOrder: i,
            // Lat/Lng would be added here if we had map integration
            latitude: 0,
            longitude: 0,
          });
          stopIds.push(stopRef.id);
        }
      }

      // 3. Set the route data with the order of stop IDs
      const newRoute: Omit<Route, 'id'> = {
        name: values.name,
        description: values.description,
        busId: values.busId !== 'unassigned' ? values.busId : '',
        driverId: values.driverId !== 'unassigned' ? values.driverId : '',
        stopOrder: stopIds,
      };
      batch.set(routeRef, newRoute);

      // 4. Update bus with the new routeId
      if (values.busId && values.busId !== 'unassigned') {
        const busRef = doc(firestore, 'buses', values.busId);
        batch.update(busRef, { routeId: routeRef.id });
      }
      
      // 5. Update driver with the new routeId
      if (values.driverId && values.driverId !== 'unassigned') {
        const driverRef = doc(firestore, 'users', values.driverId);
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
  
  const unassignedBuses = buses.filter(bus => !routes.some(r => r.busId === bus.id));
  const unassignedDrivers = drivers.filter(driver => !routes.some(r => r.driverId === driver.id));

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
            Define a new route, add stops, and assign a bus and driver.
          </DialogDescription>
        </DialogHeader>
        <RouteForm
          form={form}
          onSubmit={onSubmit}
          buses={unassignedBuses}
          drivers={unassignedDrivers}
          buttonText="Create Route"
        />
      </DialogContent>
    </Dialog>
  );
}
