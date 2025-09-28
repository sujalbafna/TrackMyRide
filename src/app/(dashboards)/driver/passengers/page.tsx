
'use client';

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { collection, query, where, doc } from 'firebase/firestore';
import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { UserProfile, WithId } from '@/lib/types';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, Phone } from 'lucide-react';
import { DashboardHeader } from '@/components/dashboard-header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';


export default function Page() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const userAvatar = PlaceHolderImages.find(img => img.id === 'user-avatar');

  // 1. Fetch the driver's profile first.
  const driverProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: driverProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(driverProfileRef);
  
  // 2. Fetch passengers, but only if driverProfile.busId exists.
  const passengersQuery = useMemoFirebase(
    () =>
      driverProfile?.busId
        ? query(
            collection(firestore, 'users'),
            where('busId', '==', driverProfile.busId)
          )
        : null,
    [driverProfile]
  );
  const { data: passengers, isLoading: passengersLoading } = useCollection<WithId<UserProfile>>(passengersQuery);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/driver');
    }
  }, [isUserLoading, user, router]);
  
  const isLoading = isUserLoading || isProfileLoading || passengersLoading;

  const sortedPassengers = useMemo(() => {
    if (!passengers || !driverProfile) return [];
    // Filter out the driver themselves from the passenger list
    return passengers
        .filter(p => p.id !== driverProfile.id)
        .sort((a, b) => {
            const aName = `${a.firstName} ${a.lastName}`;
            const bName = `${b.firstName} ${b.lastName}`;
            return aName.localeCompare(bName);
        });
  }, [passengers, driverProfile]);
  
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
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Passenger List"
            description="A list of all students and faculty assigned to your bus."
          />
           <Card>
            <CardHeader>
                <CardTitle>Total Passengers: {sortedPassengers?.length || 0}</CardTitle>
                <CardDescription>
                Contact information for all assigned passengers.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : sortedPassengers && sortedPassengers.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Contact</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedPassengers.map(p => (
                                <TableRow key={p.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Avatar>
                                                <AvatarImage src={userAvatar?.imageUrl} alt={p.firstName} data-ai-hint={userAvatar?.imageHint} />
                                                <AvatarFallback>{p.firstName?.[0]}{p.lastName?.[0]}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-medium">{p.firstName} {p.lastName}</p>
                                                <p className="text-sm text-muted-foreground">{p.email}</p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={'outline'} className='capitalize'>{p.userType}</Badge>
                                    </TableCell>
                                    <TableCell>
                                        {p.phoneNumber ? (
                                             <a href={`tel:${p.phoneNumber}`} className="text-sm text-muted-foreground hover:text-primary flex items-center gap-1">
                                                <Phone className='w-3 h-3'/>
                                                {p.phoneNumber}
                                            </a>
                                        ) : (
                                            <span className='text-sm text-muted-foreground'>N/A</span>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ): (
                    <div className="text-center text-muted-foreground py-16">
                        {isProfileLoading ? <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" /> : (driverProfile?.busId ? 'No passengers have been assigned to your bus yet.' : 'You have not been assigned to a bus.')}
                    </div>
                )}
            </CardContent>
            </Card>
        </div>
      </main>
    </SidebarInset>
  );
}
