
'use client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
  useDoc
} from '@/firebase';
import {
  collection,
  query,
  where,
  Timestamp,
  doc,
  writeBatch,
} from 'firebase/firestore';
import {
  Attendance,
  Booking,
  Route,
  UserProfile,
  WithId,
} from '@/lib/types';
import { startOfToday, format } from 'date-fns';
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
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { DashboardHeader } from '@/components/dashboard-header';
import { SidebarInset } from '@/components/ui/sidebar';
import { useMemo, useEffect } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { useRouter } from 'next/navigation';

type MergedBooking = WithId<Booking> & {
  student?: WithId<UserProfile>;
  attendance?: WithId<Attendance>;
};

export default function AttendancePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const todayStr = format(startOfToday(), 'yyyy-MM-dd');

  // 1. Get faculty's profile to find their assigned route
  const { data: facultyProfile, isLoading: facultyLoading } = useDoc<UserProfile>(
    useMemoFirebase(() => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null), [user, firestore, isUserLoading])
  );
  const assignedRouteId = facultyProfile?.routeId;
  
  // 2. Get the assigned route details
  const { data: route, isLoading: routeLoading } = useDoc<Route>(
      useMemoFirebase(() => (assignedRouteId ? doc(firestore, 'routes', assignedRouteId) : null), [assignedRouteId, firestore])
  );

  // 3. Get all bookings for the assigned route for today with status 'Booked'
  const bookingsQuery = useMemoFirebase(
    () =>
      assignedRouteId && !isUserLoading
        ? query(
            collection(firestore, 'bookings'),
            where('routeId', '==', assignedRouteId),
            where('bookingDate', '==', todayStr),
            where('status', '==', 'Booked')
          )
        : null,
    [assignedRouteId, firestore, todayStr, isUserLoading]
  );
  const { data: bookings, isLoading: bookingsLoading } =
    useCollection<Booking>(bookingsQuery);

  // 4. Get all attendance records for today for this route
  const attendanceQuery = useMemoFirebase(
    () =>
      assignedRouteId && !isUserLoading
        ? query(
            collection(firestore, 'attendance'),
            where('routeId', '==', assignedRouteId),
            where('attendanceDate', '==', todayStr)
          )
        : null,
    [assignedRouteId, firestore, todayStr, isUserLoading]
  );
  const { data: attendance, isLoading: attendanceLoading } =
    useCollection<Attendance>(attendanceQuery);

  // 5. Get profiles for all users who have bookings today
  const userIds = useMemo(
    () => (bookings?.length ? [...new Set(bookings.map((b) => b.userId))] : []),
    [bookings]
  );
  const { data: students, isLoading: studentsLoading } =
    useCollection<UserProfile>(
      useMemoFirebase(
        () =>
          userIds.length > 0 && firestore && !isUserLoading
            ? query(collection(firestore, 'users'), where('id', 'in', userIds))
            : null,
        [userIds, firestore, isUserLoading]
      )
    );
    
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/faculty');
    }
  }, [isUserLoading, user, router]);

  // 6. Merge all data
  const mergedBookings = useMemo<MergedBooking[]>(() => {
    if (!bookings || !students || !attendance) return [];
    return bookings.map((booking) => ({
      ...booking,
      student: students.find((s) => s.id === booking.userId),
      attendance: attendance.find((a) => a.bookingId === booking.id),
    }));
  }, [bookings, students, attendance]);

  const handleMarkAttendance = async (
    booking: MergedBooking,
    isPresent: boolean
  ) => {
    if (!firestore || !user || !facultyProfile) return;

    const attendanceRecord: Omit<Attendance, 'id'> = {
      userId: booking.userId,
      bookingId: booking.id,
      busId: booking.busId,
      routeId: booking.routeId,
      attendanceDate: booking.bookingDate,
      status: isPresent ? 'Present' : 'Absent',
      markedBy: user.uid,
      markedAt: Timestamp.now(),
    };

    try {
      const batch = writeBatch(firestore);
      let attendanceDocRef;

      if (booking.attendance) {
        // Update existing record
        attendanceDocRef = doc(firestore, 'attendance', booking.attendance.id);
        batch.set(attendanceDocRef, attendanceRecord, { merge: true });
      } else {
        // Create new record
        attendanceDocRef = doc(collection(firestore, 'attendance'));
        batch.set(attendanceDocRef, attendanceRecord);
      }
      
      await batch.commit();

      toast({
        title: 'Success',
        description: `Marked ${
          booking.student?.firstName || 'user'
        } as ${isPresent ? 'Present' : 'Absent'}.`,
      });
    } catch (error) {
      console.error('Error marking attendance:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to mark attendance.',
      });
    }
  };

  const isLoading =
    isUserLoading ||
    facultyLoading ||
    routeLoading ||
    bookingsLoading ||
    attendanceLoading ||
    studentsLoading;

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
          title="Bus Attendance Management"
          description={`Mark attendance for ${
            route?.name || 'your route'
          } for ${format(new Date(), 'PPP')}`}
        />
        <Card>
          <CardHeader>
            <CardTitle>Passenger List</CardTitle>
            <CardDescription>
              Mark each student as present. Changes are saved automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!assignedRouteId ? (
              <div className="text-center text-muted-foreground py-16">
                You have not been assigned a route. Please contact an administrator.
              </div>
            ) : mergedBookings.length === 0 ? (
              <div className="text-center text-muted-foreground py-16">
                No students have booked a seat on your route for today.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Roll Number</TableHead>
                    <TableHead>Pickup Stop</TableHead>
                    <TableHead className="text-center">Present</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mergedBookings.map((booking) => (
                    <TableRow key={booking.id}>
                      <TableCell>
                        {booking.student
                          ? `${booking.student.firstName} ${booking.student.lastName}`
                          : 'Unknown User'}
                      </TableCell>
                      <TableCell>{booking.student?.rollNumber || 'N/A'}</TableCell>
                      <TableCell>{booking.boarding_stop.stop_name}</TableCell>
                      <TableCell className="text-center">
                        <Checkbox
                          checked={booking.attendance?.status === 'Present'}
                          onCheckedChange={(checked) =>
                            handleMarkAttendance(booking, !!checked)
                          }
                          aria-label={`Mark ${booking.student?.firstName} as present`}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </SidebarInset>
  );
}
