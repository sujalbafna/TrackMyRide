
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { doc, updateDoc } from 'firebase/firestore';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile, Route } from '@/lib/types';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  PlayCircle,
  PauseCircle,
  CheckCircle,
  XCircle,
  Loader2,
  AlertTriangle,
  Bus,
  RotateCcw,
} from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';


export default function Page() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isUpdating, setIsUpdating] = useState(false);

  // 1. Fetch the driver's profile first.
  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  // 2. Fetch the assigned route, but only if userProfile.routeId exists.
  const routeRef = useMemoFirebase(
    () => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null),
    [userProfile]
  );
  const { data: route, isLoading: routeLoading } = useDoc<Route>(routeRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/driver');
    }
  }, [isUserLoading, user, router]);

  const handleUpdateStatus = async (status: 'In Progress' | 'Completed' | 'Cancelled') => {
    if (!route || !firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Route not found.' });
      return;
    }
    
    setIsUpdating(true);
    try {
      const routeDocRef = doc(firestore, 'routes', route.id);
      await updateDoc(routeDocRef, { status: status });
      
      toast({
        title: 'Status Updated',
        description: `Route has been marked as ${status}.`,
      });
    } catch (error) {
      console.error('Error updating route status:', error);
      toast({ variant: 'destructive', title: 'Update Failed', description: 'Could not update route status.' });
    } finally {
      setIsUpdating(false);
    }
  };
  
  const handleResetStatus = async () => {
    if (!route || !firestore) return;
    setIsUpdating(true);
    try {
      const routeDocRef = doc(firestore, 'routes', route.id);
      await updateDoc(routeDocRef, { status: 'Not Started' });
      toast({ title: 'Status Reset', description: 'Route has been reset to "Not Started".' });
    } catch (error) {
      console.error('Error resetting status:', error);
      toast({ variant: 'destructive', title: 'Update Failed' });
    } finally {
      setIsUpdating(false);
    }
  };

  const isLoading = isUserLoading || isProfileLoading || routeLoading;

  const currentStatus = route?.status || 'Not Started';

  const getStatusBadgeVariant = () => {
      switch(currentStatus) {
          case 'In Progress': return 'default';
          case 'Completed': return 'secondary';
          case 'Cancelled': return 'destructive';
          default: return 'outline';
      }
  }

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <DashboardHeader
            title="Route Status / मार्ग की स्थिति"
            description="Update your route status to keep everyone informed. / सभी को सूचित रखने के लिए अपने मार्ग की स्थिति अपडेट करें।"
          />
          {!route ? (
            <Card className="text-center">
                <CardHeader>
                    <CardTitle className='flex items-center justify-center gap-2'><AlertTriangle className='text-destructive'/>No Route Assigned</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className='text-muted-foreground'>You have not been assigned a route. Please contact an administrator.</p>
                </CardContent>
            </Card>
          ) : (
            <Card>
                <CardHeader>
                    <div className='flex justify-between items-center'>
                        <CardTitle className='flex items-center gap-2'><Bus/>{route.name}</CardTitle>
                        <Badge variant={getStatusBadgeVariant()} className='text-base'>{currentStatus}</Badge>
                    </div>
                    <CardDescription>{route.description || 'No description for this route.'}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className='text-sm text-muted-foreground'>Select an action below to update the status of your route.</p>

                    <div className={cn("grid gap-4", currentStatus === 'Not Started' ? 'grid-cols-2' : 'grid-cols-1')}>
                        {currentStatus === 'Not Started' && (
                            <Button 
                                size="lg" 
                                onClick={() => handleUpdateStatus('In Progress')} 
                                disabled={isUpdating}
                                className="h-20 text-lg"
                            >
                                {isUpdating ? <Loader2 className='animate-spin' /> : <><PlayCircle className='mr-2'/> Start Route</>}
                            </Button>
                        )}

                        {currentStatus === 'In Progress' && (
                            <Button 
                                size="lg"
                                className="bg-green-600 hover:bg-green-700 h-20 text-lg"
                                onClick={() => handleUpdateStatus('Completed')} 
                                disabled={isUpdating}
                            >
                                {isUpdating ? <Loader2 className='animate-spin' /> : <><CheckCircle className='mr-2'/> Mark as Completed</>}
                            </Button>
                        )}
                        
                        {(currentStatus === 'Completed' || currentStatus === 'Cancelled') && (
                            <Button 
                                size="lg"
                                variant="outline"
                                onClick={handleResetStatus}
                                disabled={isUpdating}
                                className="h-20 text-lg"
                            >
                                {isUpdating ? <Loader2 className='animate-spin' /> : <><RotateCcw className='mr-2' /> Reset Status</>}
                            </Button>
                        )}

                        {(currentStatus === 'Not Started' || currentStatus === 'In Progress') && (
                             <Button 
                                size="lg"
                                variant="destructive"
                                onClick={() => handleUpdateStatus('Cancelled')} 
                                disabled={isUpdating}
                                className="h-20 text-lg"
                            >
                                {isUpdating ? <Loader2 className='animate-spin' /> : <><XCircle className='mr-2'/> Cancel Route</>}
                            </Button>
                        )}

                    </div>
                </CardContent>
            </Card>
          )}
        </div>
      </main>
    </SidebarInset>
  );
}
