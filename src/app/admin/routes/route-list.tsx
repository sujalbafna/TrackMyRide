'use client';

import { useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Bus, Route, Stop, UserProfile, WithId } from '@/lib/types';
import { deleteDoc, doc, writeBatch } from 'firebase/firestore';
import { BusIcon, Trash2, UserCircle, Pencil } from 'lucide-react';
import { UpdateRouteDialog } from './update-route-dialog';

interface RouteListProps {
  routes: WithId<Route>[];
  stops: WithId<Stop>[];
  buses: WithId<Bus>[];
  drivers: WithId<UserProfile>[];
  students: WithId<UserProfile>[];
  faculty: WithId<UserProfile>[];
  selectedRoutes: WithId<Route>[];
  setSelectedRoutes: React.Dispatch<React.SetStateAction<WithId<Route>[]>>;
}

export function RouteList({ 
    routes, 
    stops, 
    buses, 
    drivers, 
    students, 
    faculty,
    selectedRoutes,
    setSelectedRoutes,
}: RouteListProps) {
    const firestore = useFirestore();
    const { toast } = useToast();

    const handleSelectAll = (checked: boolean | string) => {
        if (checked) {
            setSelectedRoutes(routes);
        } else {
            setSelectedRoutes([]);
        }
    };
    
    const handleSelectRow = (checked: boolean | string, route: WithId<Route>) => {
        if (checked) {
            setSelectedRoutes(prev => [...prev, route]);
        } else {
            setSelectedRoutes(prev => prev.filter(r => r.id !== route.id));
        }
    };

    const handleDeleteRoute = async (route: WithId<Route>) => {
        if (!firestore) return;
        if (!window.confirm(`Are you sure you want to delete "${route.name}"? This action cannot be undone.`)) {
            return;
        }

        const batch = writeBatch(firestore);
        // ... (same deletion logic as in the page) ...
        batch.delete(doc(firestore, 'routes', route.id));
        // ...
        await batch.commit();
        toast({ title: "Route Deleted" });
    }

  if (routes.length === 0) {
    return (
      <div className="text-center text-muted-foreground border-2 border-dashed rounded-lg p-12">
        No routes have been created yet.
      </div>
    );
  }

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">
              <Checkbox
                checked={selectedRoutes.length === routes.length && routes.length > 0}
                onCheckedChange={handleSelectAll}
              />
            </TableHead>
            <TableHead>Route Name</TableHead>
            <TableHead>Assigned Bus</TableHead>
            <TableHead>Assigned Driver</TableHead>
            <TableHead>Stops</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {routes.map((route) => {
            const assignedBus = buses.find((b) => b.id === route.busId);
            const assignedDriver = drivers.find((d) => d.id === route.driverId);
            const routeStops = stops.filter((s) => s.routeId === route.id);
            const isSelected = selectedRoutes.some(r => r.id === route.id);

            return (
              <TableRow key={route.id} data-state={isSelected && "selected"}>
                <TableCell>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={(checked) => handleSelectRow(checked, route)}
                  />
                </TableCell>
                <TableCell className="font-medium">{route.name}</TableCell>
                <TableCell>
                  <Badge variant={assignedBus ? "secondary" : "outline"}>
                    <BusIcon className="mr-2 h-4 w-4" />
                    {assignedBus ? assignedBus.busNumber : 'No Bus'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={assignedDriver ? "secondary" : "outline"}>
                    <UserCircle className="mr-2 h-4 w-4" />
                    {assignedDriver ? `${assignedDriver.firstName}` : 'No Driver'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="default">{routeStops.length} Stops</Badge>
                </TableCell>
                <TableCell className="text-right">
                    <UpdateRouteDialog 
                        route={route} 
                        routes={routes}
                        stops={routeStops} 
                        buses={buses} 
                        drivers={drivers} 
                    />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
