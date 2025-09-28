
'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  query,
  where,
  Timestamp,
  setDoc,
  getCountFromServer,
} from 'firebase/firestore';
import { format, startOfToday, parseISO } from 'date-fns';
import { CalendarIcon, Loader2, XCircle } from 'lucide-react';

import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import {
  Booking,
  Bus,
  Route,
  Stop,
  UserProfile,
  WithId,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { DashboardHeader } from '@/components/dashboard-header';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';


const bookingSchema = z.object({
  bookingDate: z.date({
    required_error: 'A date is required to make a booking.',
  }),
  stopId: z.string().min(1, 'Please select a pickup stop.'),
});

export default function BookingPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [bookedSeats, setBookedSeats] = useState(0);

  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } =
    useDoc<UserProfile>(userProfileRef);

  const today = startOfToday();

  const form = useForm<z.infer<typeof bookingSchema>>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      bookingDate: today,
    },
  });
  
  const selectedDate = form.watch('bookingDate');

  useEffect(() => {
    if (userProfile?.stopId) {
      form.reset({
        bookingDate: today,
        stopId: userProfile.stopId,
      });
    }
  }, [userProfile, form, today]);

  const { data: routes, isLoading: routesLoading } = useCollection<Route>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'routes') : null), [firestore, user, isUserLoading])
  );
  const { data: stops, isLoading: stopsLoading } = useCollection<Stop>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'stops') : null), [firestore, user, isUserLoading])
  );
  const { data: buses, isLoading: busesLoading } = useCollection<Bus>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'buses') : null), [firestore, user, isUserLoading])
  );

  const bookingsQuery = useMemoFirebase(
    () =>
      user && firestore && !isUserLoading
        ? query(collection(firestore, 'bookings'), where('userId', '==', user.uid))
        : null,
    [user, firestore, isUserLoading]
  );

  const { data: bookings, isLoading: bookingsLoading } = useCollection<WithId<Booking>>(bookingsQuery);

  const assignedRoute = routes?.find((r) => r.id === userProfile?.routeId);
  const assignedBus = buses?.find((b) => b.id === userProfile?.busId);
  const routeStops =
    stops?.filter((s) => assignedRoute?.stopOrder?.includes(s.id)) || [];
    
  useEffect(() => {
    const fetchBookedSeats = async () => {
      if (!assignedBus || !selectedDate || !firestore) return;
      
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const bookingsForDateQuery = query(
        collection(firestore, 'bookings'),
        where('busId', '==', assignedBus.id),
        where('bookingDate', '==', dateStr),
        where('status', '==', 'Booked')
      );

      try {
        const snapshot = await getCountFromServer(bookingsForDateQuery);
        setBookedSeats(snapshot.data().count);
      } catch (error) {
        console.error("Error fetching booked seats count:", error);
        // Handle error appropriately, maybe set a state
      }
    };

    fetchBookedSeats();
  }, [selectedDate, assignedBus, firestore]);


  const onSubmit = async (values: z.infer<typeof bookingSchema>) => {
    if (!user || !userProfile || !assignedRoute || !assignedBus || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Booking Failed',
        description: 'Missing required user or route information.',
      });
      return;
    }
    
    if (assignedBus.capacity && bookedSeats >= assignedBus.capacity) {
        toast({
            variant: 'destructive',
            title: 'Bus is Full',
            description: 'There are no available seats for the selected date.',
        });
        return;
    }

    const selectedStop = stops?.find((s) => s.id === values.stopId);
    if (!selectedStop) {
      toast({ variant: 'destructive', title: 'Invalid Stop' });
      return;
    }

    const bookingDateStr = format(values.bookingDate, 'yyyy-MM-dd');

    // Check for existing booking on the same date
    const existingBooking = bookings?.find(
      (b) => b.bookingDate === bookingDateStr && b.status === 'Booked'
    );
    if (existingBooking) {
      toast({
        variant: 'destructive',
        title: 'Booking Exists',
        description: `You already have a booking for ${format(
          values.bookingDate,
          'PPP'
        )}.`,
      });
      return;
    }
    
    try {
      await addDoc(collection(firestore, 'bookings'), {
        userId: user.uid,
        busId: assignedBus.id,
        routeId: assignedRoute.id,
        bookingDate: bookingDateStr,
        status: 'Booked',
        boarding_stop: {
          stop_id: selectedStop.id,
          stop_name: selectedStop.name,
          address: selectedStop.address,
          place_id: selectedStop.placeId,
        },
        createdAt: Timestamp.now(),
      });
      
      setBookedSeats(prev => prev + 1); // Optimistically update the count

      toast({
        title: 'Booking Confirmed!',
        description: `Your seat is booked for ${format(
          values.bookingDate,
          'PPP'
        )}.`,
      });
    } catch (error) {
      console.error('Error creating booking:', error);
      toast({
        variant: 'destructive',
        title: 'Booking Failed',
        description: 'Could not create your booking. Please try again.',
      });
    }
  }

  async function handleCancelBooking(bookingId: string) {
    if (!firestore) return;
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;

    try {
      // Instead of deleting, we update the status to 'Cancelled'
      await setDoc(doc(firestore, 'bookings', bookingId), { status: 'Cancelled' }, { merge: true });
      setBookedSeats(prev => (prev > 0 ? prev - 1 : 0)); // Optimistically update count
      toast({
        title: 'Booking Cancelled',
        description: 'Your booking has been successfully cancelled.',
      });
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast({
        variant: 'destructive',
        title: 'Cancellation Failed',
        description: 'Could not cancel your booking. Please try again.',
      });
    }
  }
  
  const isLoading = isUserLoading || isProfileLoading || routesLoading || stopsLoading || busesLoading || bookingsLoading;
  
  const sortedBookings = bookings?.sort((a,b) => parseISO(b.bookingDate).getTime() - parseISO(a.bookingDate).getTime());
  
  const availableSeats = assignedBus ? assignedBus.capacity - bookedSeats : 0;

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Seat Booking"
            description="Reserve your seat for an upcoming trip."
          />
          <div className="grid gap-8 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>New Booking</CardTitle>
                <CardDescription>
                  Select a date and your pickup stop to book a seat.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center h-40">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : !assignedRoute || !assignedBus ? (
                  <div className="text-center text-muted-foreground p-8">
                    You have not been assigned a bus or route yet. Please contact an administrator.
                  </div>
                ) : (
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <FormField
                        control={form.control}
                        name="bookingDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Booking Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant={'outline'}
                                    className={cn(
                                      'w-[240px] pl-3 text-left font-normal',
                                      !field.value && 'text-muted-foreground'
                                    )}
                                  >
                                    {field.value ? (
                                      format(field.value, 'PPP')
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={field.value}
                                  onSelect={field.onChange}
                                  disabled={(date) => date < today}
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="stopId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pickup Stop</FormLabel>
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select your pickup stop" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {routeStops.map((stop) => (
                                    <SelectItem key={stop.id} value={stop.id}>
                                        {stop.name}
                                    </SelectItem>
                                    ))}
                                </SelectContent>
                              </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Book Seat
                      </Button>
                    </form>
                  </Form>
                )}
              </CardContent>
               {assignedBus && (
                <CardFooter>
                    <div className="text-sm font-medium text-muted-foreground p-2 text-center rounded-md border w-full">
                       Seats Available: <span className='font-bold text-lg text-primary'>{availableSeats < 0 ? 0 : availableSeats}</span> / {assignedBus.capacity}
                    </div>
                </CardFooter>
              )}
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>My Bookings</CardTitle>
                <CardDescription>
                  Your upcoming and recent seat reservations.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {bookingsLoading ? (
                     <div className="flex justify-center items-center h-40">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Stop</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sortedBookings && sortedBookings.length > 0 ? (
                        sortedBookings
                          .map((booking) => (
                          <TableRow key={booking.id}>
                            <TableCell>{format(parseISO(booking.bookingDate), 'PPP')}</TableCell>
                            <TableCell>{booking.boarding_stop.stop_name}</TableCell>
                            <TableCell>
                               <Badge variant={booking.status === 'Booked' ? 'default' : 'destructive'}>{booking.status}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {parseISO(booking.bookingDate) >= today && booking.status === 'Booked' && (
                                <Button variant="ghost" size="icon" onClick={() => handleCancelBooking(booking.id)}>
                                  <XCircle className="h-4 w-4 text-destructive" />
                                  <span className="sr-only">Cancel</span>
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={4}
                            className="h-24 text-center text-muted-foreground"
                          >
                            You have no bookings yet.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </SidebarInset>
  );
}
