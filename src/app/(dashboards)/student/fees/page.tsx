
'use client';

import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { SidebarInset } from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { Loader2 } from 'lucide-react';
import { Fee, WithId } from '@/lib/types';
import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';


const getStatusVariant = (status: 'pending' | 'paid' | 'overdue'): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (status) {
        case 'paid': return 'secondary';
        case 'overdue': return 'destructive';
        case 'pending':
        default: return 'outline';
    }
}

const isOverdue = (fee: WithId<Fee>) => {
    return fee.status === 'pending' && fee.dueDate.toDate() < new Date();
}

export default function StudentFeePage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const { data: fees, isLoading: feesLoading } = useCollection<WithId<Fee>>(
    useMemoFirebase(() => (
        firestore && user && !isUserLoading ? 
        query(collection(firestore, 'fees'), where('studentId', '==', user.uid), orderBy('createdAt', 'desc')) 
        : null
    ), [firestore, user, isUserLoading])
  );

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/student');
    }
  }, [isUserLoading, user, router]);


  const sortedFees = useMemo(() => {
    if (!fees) return [];
    return fees.map(fee => {
        // Dynamically check for overdue status on the client
        if (isOverdue(fee)) {
            return { ...fee, status: 'overdue' as const };
        }
        return fee;
    }).sort((a, b) => {
        const statusOrder = { 'pending': 1, 'overdue': 2, 'paid': 3 };
        return statusOrder[a.status] - statusOrder[b.status];
    });
  }, [fees]);

  const isLoading = feesLoading || isUserLoading;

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
        <div className="max-w-4xl mx-auto">
            <DashboardHeader
              title="Fees & Payments"
              description="View and pay your outstanding fees."
            />
            
            {isLoading ? (
                 <div className="flex justify-center items-center h-96">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
            ) : sortedFees && sortedFees.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2">
                    {sortedFees.map(fee => (
                        <Card key={fee.id} className={cn(fee.status === 'overdue' && 'border-destructive')}>
                            <CardHeader className='flex-row justify-between items-start'>
                                <div>
                                    <CardTitle>{fee.description}</CardTitle>
                                    <CardDescription>Due by {fee.dueDate ? format(fee.dueDate.toDate(), 'PPP') : 'N/A'}</CardDescription>
                                </div>
                                <Badge variant={getStatusVariant(fee.status)} className="capitalize">{fee.status}</Badge>
                            </CardHeader>
                            <CardContent>
                                <p className="text-4xl font-bold">
                                    {new Intl.NumberFormat('en-IN', {
                                        style: 'currency',
                                        currency: 'INR',
                                    }).format(fee.amount)}
                                </p>
                            </CardContent>
                            {fee.status !== 'paid' && (
                                <CardFooter>
                                    <Button className='w-full' disabled>
                                        Pay Now (Coming Soon)
                                    </Button>
                                </CardFooter>
                            )}
                             {fee.status === 'paid' && fee.paidAt && (
                                <CardFooter className='text-sm text-muted-foreground'>
                                    Paid on {format(fee.paidAt.toDate(), 'PPP')}
                                </CardFooter>
                            )}
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="text-center text-muted-foreground border-2 border-dashed rounded-lg p-16">
                    <h3 className="text-xl font-semibold">No Fees Found</h3>
                    <p>You have no pending or past fees.</p>
                </div>
            )}
        </div>
      </main>
    </SidebarInset>
  );
}
