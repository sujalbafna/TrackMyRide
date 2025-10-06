
'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Bus, Route, Stop, UserProfile, WithId } from '@/lib/types';
import { deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { BusIcon, Trash2, UserCircle } from 'lucide-react';
import { UpdateRouteDialog } from './update-route-dialog';

interface RouteListProps {
  routes: WithId<Route>[];
  stops: WithId<Stop>[];
  buses: WithId<Bus>[];
  drivers: WithId<UserProfile>[];
  students: WithId<UserProfile>[];
  faculty: WithId<UserProfile>[];
}

export function RouteList({ routes, stops, buses, drivers, students, faculty }: RouteListProps) {
    const firestore = useFirestore();
    const { toast } = useToast();

    const handleDeleteRoute = async (route: WithId<Route>) => {
        if (!firestore) return;
        if (!window.confirm(`Are you sure you want to delete "${route.name}"? This will unassign all passengers and delete all associated stops. This cannot be undone.`)) {
            return;
        }

        try {
            const batch = writeBatch(firestore);
            
            // 1. Unassign the bus that was assigned to this route
            if (route.busId) {
                const busRef = doc(firestore, 'buses', route.busId);
                batch.update(busRef, { routeId: '' });
            }

            // 2. Unassign the driver that was assigned to this route
            if (route.driverId) {
                const driverRef = doc(firestore, 'users', route.driverId);
                batch.update(driverRef, { routeId: '' });
            }
            
            // 3. Find and process all stops for this route
            const routeStops = stops.filter(s => s.routeId === route.id);
            for (const stop of routeStops) {
                // 4. Unassign all passengers from this stop
                if (stop.passengers) {
                    for (const p of stop.passengers) {
                        const userRef = doc(firestore, 'users', p.passengerId);
                        batch.update(userRef, { stopId: '', busId: '', routeId: '' });
                    }
                }
                // 5. Delete the stop
                batch.delete(doc(firestore, 'stops', stop.id));
            }
            
            // 6. Delete the route itself
            batch.delete(doc(firestore, 'routes', route.id));

            await batch.commit();

            toast({
                title: "Route Deleted",
                description: `"${route.name}" and its related assignments have been removed.`,
            });
        } catch (error) {
            console.error("Error deleting route:", error);
            toast({
                variant: 'destructive',
                title: "Error",
                description: "Failed to delete the route.",
            });
        }
    };


  if (routes.length === 0) {
    return (
      <div className="text-center text-muted-foreground border-2 border-dashed rounded-lg p-12">
        No routes have been created yet.
      </div>
    );
  }

  return (
    <Accordion type="single" collapsible className="w-full">
      {routes.map((route) => {
        const assignedBus = buses.find((b) => b.id === route.busId);
        const assignedDriver = drivers.find((d) => d.id === route.driverId);
        const routeStops = stops
          .filter((s) => s.routeId === route.id)
          .sort((a, b) => (a.stopOrder ?? 0) - (b.stopOrder ?? 0));

        return (
          <AccordionItem key={route.id} value={route.id}>
            <AccordionTrigger className="hover:bg-muted/50 px-4 rounded-md">
              <div className="flex justify-between w-full items-center pr-4">
                <span className='font-bold text-lg'>{route.name}</span>
                <div className='flex items-center gap-4'>
                    <Badge variant={assignedBus ? "secondary" : "outline"}>
                        <BusIcon className="mr-2 h-4 w-4"/>
                        {assignedBus ? assignedBus.busNumber : 'No Bus'}
                    </Badge>
                     <Badge variant={assignedDriver ? "secondary" : "outline"}>
                        <UserCircle className="mr-2 h-4 w-4"/>
                        {assignedDriver ? `${assignedDriver.firstName}` : 'No Driver'}
                    </Badge>
                    <Badge variant="default">{routeStops.length} Stops</Badge>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="p-4 bg-muted/20">
                <div className='flex justify-between items-start'>
                    <div>
                        {route.description && <p className="mb-4 text-muted-foreground">{route.description}</p>}
                        <ol className="list-decimal list-inside space-y-2">
                        {routeStops.map((stop) => (
                            <li key={stop.id}>{stop.name} ({stop.passengers?.length || 0} passengers)</li>
                        ))}
                        </ol>
                    </div>
                    <div className='flex gap-2'>
                        <UpdateRouteDialog 
                            route={route} 
                            routes={routes}
                            stops={routeStops} 
                            buses={buses} 
                            drivers={drivers} 
                            students={students} 
                            faculty={faculty} 
                        />
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteRoute(route)}>
                           <Trash2 className="h-4 w-4 text-destructive"/>
                           <span className="sr-only">Delete Route</span>
                        </Button>
                    </div>
                </div>
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
