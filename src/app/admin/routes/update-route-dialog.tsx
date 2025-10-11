'use client';

import { useState, useMemo } from 'react';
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
import { Pencil } from 'lucide-react';
import { RouteForm, routeSchema, type RouteFormValues } from './route-form';
import { useFirestore } from '@/firebase';
import { collection, writeBatch, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Bus, Route, Stop, UserProfile, WithId } from '@/lib/types';


interface UpdateRouteDialogProps {
  route: WithId<Route>;
  routes: WithId<Route>[];
  stops: WithId<Stop>[];
  buses: WithId<Bus>[];
  drivers: WithId<UserProfile>[];
}

export function UpdateRouteDialog({ route, routes, stops, buses, drivers }: UpdateRouteDialogProps) {
  const [open, setOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<RouteFormValues>({
    resolver: zodResolver(routeSchema),
    defaultValues: {
      name: route.name,
      description: route.description,
      busId: route.busId || 'unassigned',
      driverId: route.driverId || 'unassigned',
      stops: stops.map(s => ({ name: s.name, latitude: s.latitude, longitude: s.longitude })),
    },
  });

  const onSubmit = async (values: RouteFormValues) => {
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Firestore not available' });
      return;
    }

    try {
      const batch = writeBatch(firestore);
      const routeRef = doc(firestore, 'routes', route.id);
      const busId = values.busId !== 'unassigned' ? values.busId : '';
      const driverId = values.driverId !== 'unassigned' ? values.driverId : '';

      // --- Stop Management ---
      const newStopIds: string[] = [];
      const submittedStopNames = new Set(values.stops.map(s => s.name.trim()).filter(Boolean));

      // Delete stops that are no longer in the list
      for (const stop of stops) {
        if (!submittedStopNames.has(stop.name)) {
            batch.delete(doc(firestore, 'stops', stop.id));
        }
      }

      // Add or update stops
      for (let i = 0; i < values.stops.length; i++) {
        const stopData = values.stops[i];
        if (stopData.name.trim()) {
            let stopRef;
            const existingStop = stops.find(s => s.name === stopData.name);
            if (existingStop) {
                stopRef = doc(firestore, 'stops', existingStop.id);
            } else {
                stopRef = doc(collection(firestore, 'stops'));
            }
            batch.set(stopRef, { 
                name: stopData.name, 
                latitude: stopData.latitude,
                longitude: stopData.longitude,
                routeId: route.id, 
                stopOrder: i 
            }, { merge: true });
            newStopIds.push(stopRef.id);
        }
      }

      // --- Update Route, Bus, Driver ---
      batch.update(routeRef, {
        name: values.name,
        description: values.description,
        busId: busId,
        driverId: driverId,
        stopOrder: newStopIds,
      });

      if (busId) {
        const busRef = doc(firestore, 'buses', busId);
        batch.update(busRef, { routeId: route.id });
      }
      if (driverId) {
        const driverRef = doc(firestore, 'users', driverId);
        batch.update(driverRef, { routeId: route.id });
      }
      
      // Handle un-assignments
      if (route.busId && route.busId !== busId) {
        batch.update(doc(firestore, 'buses', route.busId), { routeId: '' });
      }
       if (route.driverId && route.driverId !== driverId) {
        batch.update(doc(firestore, 'users', route.driverId), { routeId: '' });
      }

      await batch.commit();

      toast({
        title: 'Route Updated',
        description: 'The route has been successfully updated.',
      });
      setOpen(false);
    } catch (error) {
      console.error('Error updating route:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update route. Please try again.',
      });
    }
  };
  
  const unassignedBuses = useMemo(() => buses.filter(bus => !routes.some(r => r.busId === bus.id && r.id !== route.id)), [buses, routes, route.id]);
  const unassignedDrivers = useMemo(() => drivers.filter(driver => !routes.some(r => r.driverId === driver.id && r.id !== route.id)), [drivers, routes, route.id]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
            <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Route</DialogTitle>
          <DialogDescription>
            Update the route details, stops, and assignments.
          </DialogDescription>
        </DialogHeader>
        <RouteForm
          form={form}
          onSubmit={onSubmit}
          buses={unassignedBuses}
          drivers={unassignedDrivers}
          buttonText="Save Changes"
        />
      </DialogContent>
    </Dialog>
  );
}
