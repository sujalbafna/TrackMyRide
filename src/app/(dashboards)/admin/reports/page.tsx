
'use client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Attendance, Booking, Route, UserProfile, WithId } from '@/lib/types';
import { DashboardHeader } from '@/components/dashboard-header';
import { SidebarInset } from '@/components/ui/sidebar';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2 } from 'lucide-react';
import { useMemo, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';


type MergedBooking = WithId<Booking> & { user?: WithId<UserProfile>; route?: WithId<Route> };
type MergedAttendance = WithId<Attendance> & { user?: WithId<UserProfile>; route?: WithId<Route> };

// A simple CSV downloader function
function downloadCSV(data: any[], filename: string) {
    if (data.length === 0) {
        alert("No data to export.");
        return;
    }
    const headers = Object.keys(data[0]);
    const csvRows = [
        headers.join(','),
        ...data.map(row => 
            headers.map(fieldName => 
                JSON.stringify(row[fieldName] ?? '', (key, value) => value ?? '')
            ).join(',')
        )
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
a.setAttribute('download', `${filename}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}


export default function ReportsPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const { data: bookings, isLoading: bookingsLoading } = useCollection<Booking>(
    useMemoFirebase(
      () =>
        firestore && user && !isUserLoading
          ? query(collection(firestore, 'bookings'), orderBy('bookingDate', 'desc'))
          : null,
      [firestore, user, isUserLoading]
    )
  );

  const { data: attendance, isLoading: attendanceLoading } =
    useCollection<Attendance>(
      useMemoFirebase(
        () =>
          firestore && user && !isUserLoading
            ? query(collection(firestore, 'attendance'), orderBy('attendanceDate', 'desc'))
            : null,
        [firestore, user, isUserLoading]
      )
    );
  
  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'users') : null), [firestore, user, isUserLoading])
  );

  const { data: routes, isLoading: routesLoading } = useCollection<Route>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'routes') : null), [firestore, user, isUserLoading])
  );

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/admin');
    }
  }, [isUserLoading, user, router]);


  const mergedBookings = useMemo<MergedBooking[]>(() => {
    if (!bookings || !users || !routes) return [];
    return bookings.map(booking => ({
      ...booking,
      user: users.find(u => u.id === booking.userId),
      route: routes.find(r => r.id === booking.routeId)
    }));
  }, [bookings, users, routes]);

  const mergedAttendance = useMemo<MergedAttendance[]>(() => {
    if (!attendance || !users || !routes) return [];
    return attendance.map(att => ({
        ...att,
        user: users.find(u => u.id === att.userId),
        route: routes.find(r => r.id === att.routeId)
    }));
  }, [attendance, users, routes]);

  const handleExportBookings = () => {
    const dataToExport = mergedBookings.map(b => ({
        booking_id: b.id,
        booking_date: b.bookingDate,
        status: b.status,
        user_id: b.userId,
        user_name: `${b.user?.firstName} ${b.user?.lastName}`,
        user_email: b.user?.email,
        route_name: b.route?.name,
        stop_name: b.boarding_stop.stop_name,
    }));
    downloadCSV(dataToExport, 'bookings_report');
  }

  const handleExportAttendance = () => {
    const dataToExport = mergedAttendance.map(a => ({
        attendance_id: a.id,
        attendance_date: a.attendanceDate,
        status: a.status,
        user_id: a.userId,
        user_name: `${a.user?.firstName} ${a.user?.lastName}`,
        user_email: a.user?.email,
        route_name: a.route?.name,
        marked_by_id: a.markedBy,
        marked_at: a.markedAt.toDate().toISOString(),
    }));
    downloadCSV(dataToExport, 'attendance_report');
  }


  const isLoading = bookingsLoading || attendanceLoading || usersLoading || routesLoading || isUserLoading;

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
        <DashboardHeader
          title="Attendance & Booking Reports"
          description="View daily/monthly records of bookings and attendance."
        />
        <Tabs defaultValue="bookings">
          <TabsList className="mb-4">
            <TabsTrigger value="bookings">Bookings</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
          </TabsList>
          <TabsContent value="bookings">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Bookings Report</CardTitle>
                    <CardDescription>A complete log of all seat reservations.</CardDescription>
                  </div>
                  <Button onClick={handleExportBookings} disabled={mergedBookings.length === 0}>Export CSV</Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Route</TableHead>
                      <TableHead>Stop</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                      {mergedBookings.map(booking => (
                          <TableRow key={booking.id}>
                              <TableCell>{format(parseISO(booking.bookingDate), 'PPP')}</TableCell>
                              <TableCell>{booking.user ? `${booking.user.firstName} ${booking.user.lastName}`: 'Unknown'}</TableCell>
                              <TableCell>{booking.route?.name || 'Unknown'}</TableCell>
                              <TableCell>{booking.boarding_stop.stop_name}</TableCell>
                              <TableCell>
                                  <Badge variant={booking.status === 'Booked' ? 'default' : 'destructive'}>{booking.status}</Badge>
                              </TableCell>
                          </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="attendance">
            <Card>
              <CardHeader>
              <div className="flex justify-between items-center">
                  <div>
                      <CardTitle>Attendance Report</CardTitle>
                      <CardDescription>A log of all student attendance records.</CardDescription>
                  </div>
                  <Button onClick={handleExportAttendance} disabled={mergedAttendance.length === 0}>Export CSV</Button>
                </div>
              </CardHeader>
              <CardContent>
              <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Route</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                      {mergedAttendance.map(att => (
                          <TableRow key={att.id}>
                              <TableCell>{format(parseISO(att.attendanceDate), 'PPP')}</TableCell>
                              <TableCell>{att.user ? `${att.user.firstName} ${att.user.lastName}`: 'Unknown'}</TableCell>
                              <TableCell>{att.route?.name || 'Unknown'}</TableCell>
                              <TableCell>
                                  <Badge variant={att.status === 'Present' ? 'secondary' : 'outline'}>{att.status}</Badge>
                              </TableCell>
                          </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </SidebarInset>
  );
}
