
'use client';

import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { collection, doc, query, setDoc, where, writeBatch, orderBy } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';

import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { Attendance, Bus, Route, Stop, UserProfile, WithId, Notification as NotificationType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { DashboardHeader } from '@/components/dashboard-header';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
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
import { Input } from '@/components/ui/input';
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
import { format, parseISO } from 'date-fns';
import { Progress } from '@/components/ui/progress';

// Schema for the profile update form
const profileUpdateSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phoneNumber: z.string().optional(),
  address: z.string().optional(),
  stopId: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactNumber: z.string().optional(),
});

export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  // Fetch user profile
  const { data: userProfile, isLoading: isProfileLoading } =
    useDoc<UserProfile>(userProfileRef);
    
  // Fetch the user's bus
  const { data: bus, isLoading: busLoading } = useDoc<Bus>(useMemoFirebase(() => (userProfile?.busId ? doc(firestore, 'buses', userProfile.busId) : null), [userProfile]));

  // Fetch the user's route
  const { data: route, isLoading: routeLoading } = useDoc<Route>(useMemoFirebase(() => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null), [userProfile]));


  // Fetch stops for the user's route
  const { data: stops, isLoading: stopsLoading } = useCollection<Stop>(
    useMemoFirebase(
      () =>
        userProfile?.routeId && !isUserLoading
          ? query(
              collection(firestore, 'stops'),
              where('routeId', '==', userProfile.routeId)
            )
          : null,
      [userProfile, firestore, isUserLoading]
    )
  );

  // Fetch user's attendance records
  const { data: attendance, isLoading: attendanceLoading } = useCollection<WithId<Attendance>>(
    useMemoFirebase(() => (user && !isUserLoading ? query(collection(firestore, 'attendance'), where('userId', '==', user.uid), orderBy('attendanceDate', 'desc')) : null), [user, firestore, isUserLoading])
  );
  
  // Fetch user's notifications
  const { data: notifications, isLoading: notificationsLoading } = useCollection<WithId<NotificationType>>(
    useMemoFirebase(() => (user && !isUserLoading ? query(collection(firestore, 'notifications'), where('userId', '==', user.uid), orderBy('sentAt', 'desc')) : null), [user, isUserLoading, firestore])
  );


  const form = useForm<z.infer<typeof profileUpdateSchema>>({
    resolver: zodResolver(profileUpdateSchema),
  });

  // When userProfile data loads, reset the form with the current values
  useEffect(() => {
    if (userProfile) {
      form.reset({
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        phoneNumber: userProfile.phoneNumber || '',
        address: userProfile.address || '',
        stopId: userProfile.stopId || '',
        emergencyContactName: userProfile.emergencyContactName || '',
        emergencyContactNumber: userProfile.emergencyContactNumber || '',
      });
    }
  }, [userProfile, form]);

  async function onSubmit(values: z.infer<typeof profileUpdateSchema>) {
    if (!firestore || !user) return;

    try {
      const batch = writeBatch(firestore);

      // 1. Update private user profile
      const userDocRef = doc(firestore, 'users', user.uid);
      batch.set(userDocRef, values, { merge: true });

      // 2. Update public user profile
      const publicUserDocRef = doc(firestore, 'publicUsers', user.uid);
      batch.set(publicUserDocRef, {
          firstName: values.firstName,
          lastName: values.lastName,
          stopId: values.stopId || '',
      }, { merge: true });

      await batch.commit();

      toast({
        title: 'Profile Updated',
        description: 'Your information has been successfully saved.',
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: 'Could not save your profile. Please try again.',
      });
    }
  }
  
  const isLoading = isUserLoading || isProfileLoading || stopsLoading || attendanceLoading || busLoading || routeLoading || notificationsLoading;

  const attendancePercentage = useMemo(() => {
    if (!attendance || attendance.length === 0) return 0;
    const presentCount = attendance.filter(a => a.status === 'Present').length;
    return Math.round((presentCount / attendance.length) * 100);
  }, [attendance]);


  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <DashboardHeader
          title="Profile & History"
          description="View and edit your profile, and see your booking and attendance history."
        />
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
          </div>
        ) : !userProfile ? (
            <div className="text-center text-muted-foreground py-16">
               Could not load your profile. Please try logging in again.
            </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            <div className='space-y-8'>
                <Card>
                <CardHeader>
                    <CardTitle>Update Profile</CardTitle>
                    <CardDescription>
                    Keep your personal information up to date.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                        <FormField
                            control={form.control}
                            name="firstName"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>First Name</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                            <FormField
                            control={form.control}
                            name="lastName"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Last Name</FormLabel>
                                <FormControl>
                                    <Input {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                            />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                            <FormItem>
                                <FormLabel>Assigned Bus</FormLabel>
                                <Input value={bus?.licensePlate || 'Not Assigned'} disabled />
                            </FormItem>
                            <FormItem>
                                <FormLabel>Assigned Route</FormLabel>
                                <Input value={route?.name || 'Not Assigned'} disabled />
                            </FormItem>
                        </div>

                        <FormField
                        control={form.control}
                        name="phoneNumber"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                                <Input {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <FormField
                        control={form.control}
                        name="address"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Address</FormLabel>
                            <FormControl>
                                <Input {...field} />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                        />
                        <FormField
                        control={form.control}
                        name="stopId"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>My Pickup Stop</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select your pickup stop" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {stops?.map((stop) => (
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
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="emergencyContactName"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Emergency Contact</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Jane Doe" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                            <FormField
                                control={form.control}
                                name="emergencyContactNumber"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Emergency Phone</FormLabel>
                                    <FormControl>
                                        <Input placeholder="(123) 555-0101" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                    </FormItem>
                                )}
                                />
                        </div>
                        <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Save Changes
                        </Button>
                    </form>
                    </Form>
                </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Notifications Inbox</CardTitle>
                        <CardDescription>A history of all messages and alerts.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Message</TableHead>
                                    <TableHead>Type</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {notifications && notifications.length > 0 ? (
                                    notifications.map((n) => (
                                        <TableRow key={n.id}>
                                            <TableCell>{n.sentAt ? format(n.sentAt.toDate(), 'P p') : 'No date'}</TableCell>
                                            <TableCell className="max-w-[200px] truncate">{n.message}</TableCell>
                                            <TableCell>
                                                <Badge variant={n.type === 'emergency' ? 'destructive' : 'secondary'}>{n.type}</Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                                            You have no notifications yet.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className='flex justify-between items-start'>
                        <div>
                            <CardTitle>Attendance History</CardTitle>
                            <CardDescription>Your attendance record for past trips.</CardDescription>
                        </div>
                        <div className="text-right">
                           <p className="text-2xl font-bold">{attendancePercentage}%</p>
                           <p className="text-sm text-muted-foreground">Overall</p>
                        </div>
                    </div>
                     <Progress value={attendancePercentage} className="w-full mt-2" />
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                        </TableHeader>
                        <TableBody>
                        {attendance && attendance.length > 0 ? (
                            attendance.map((record) => (
                            <TableRow key={record.id}>
                                <TableCell>{format(parseISO(record.attendanceDate), 'PPP')}</TableCell>
                                <TableCell>
                                <Badge variant={record.status === 'Present' ? 'secondary' : 'outline'}>{record.status}</Badge>
                                </TableCell>
                            </TableRow>
                            ))
                        ) : (
                            <TableRow>
                            <TableCell
                                colSpan={2}
                                className="h-24 text-center text-muted-foreground"
                            >
                                You have no attendance records yet.
                            </TableCell>
                            </TableRow>
                        )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
          </div>
        )}
      </main>
    </SidebarInset>
  );
}
