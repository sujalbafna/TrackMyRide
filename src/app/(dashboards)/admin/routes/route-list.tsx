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
import { deleteDoc, doc } from 'firebase/firestore';
import { BusIcon, Trash2, UserCircle } from 'lucide-react';

interface RouteListProps {
  routes: WithId<Route>[];
  stops: WithId<Stop>[];
  buses: WithId<Bus>[];
  drivers: WithId<UserProfile>[];
}

export function RouteList({ routes, stops, buses, drivers }: RouteListProps) {
    const firestore = useFirestore();
    const { toast } = useToast();

    const handleDeleteRoute = async (route: WithId<Route>) => {
        if (!firestore) return;
        if (!window.confirm(`Are you sure you want to delete "${route.name}"? This will delete all associated stops and cannot be undone.`)) {
            return;
        }

        try {
            // In a real app, you'd use a transaction or a batch write here.
            // For simplicity, we'll delete docs one by one.
            
            // Delete all stops associated with this route
            const routeStops = stops.filter(s => s.routeId === route.id);
            for (const stop of routeStops) {
                await deleteDoc(doc(firestore, 'stops', stop.id));
            }
            
            // Delete the route itself
            await deleteDoc(doc(firestore, 'routes', route.id));

            toast({
                title: "Route Deleted",
                description: `"${route.name}" and its stops have been removed.`,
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
                        {assignedBus ? assignedBus.licensePlate : 'No Bus'}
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
                            <li key={stop.id}>{stop.name}</li>
                        ))}
                        </ol>
                    </div>
                    <div>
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
