
'use client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import {
  collection,
  query,
  where,
  Timestamp,
  addDoc,
  doc,
  setDoc,
} from 'firebase/firestore';
import {
  Attendance,
  Booking,
  Route,
  UserProfile,
  WithId,
} from '@/lib/types';
import { startOfToday, format, parseISO } from 'date-fns';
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
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { DashboardHeader } from '@/components/dashboard-header';
import { SidebarInset } from '@/components/ui/sidebar';
import { useMemo } from 'react';
import { Checkbox } from '@/components/ui/checkbox';

type MergedBooking = WithId<Booking> & {
  student?: WithId<UserProfile>;
  attendance?: WithId<Attendance>;
};

export default function AttendancePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const todayStr = format(startOfToday(), 'yyyy-MM-dd');

  // 1. Get faculty's profile to find their assigned route
  const { data: facultyProfileData, isLoading: facultyLoading } =
    useCollection<UserProfile>(
      useMemoFirebase(
        () =>
          user && !isUserLoading
            ? query(collection(firestore, 'users'), where('id', '==', user.uid))
            : null,
        [user, isUserLoading, firestore]
      )
    );
  const facultyProfile = facultyProfileData?.[0];
  const assignedRouteId = facultyProfile?.routeId;

  // 2. Get the assigned route details
  const { data: routeData, isLoading: routeLoading } = useCollection<Route>(
    useMemoFirebase(
      () =>
        assignedRouteId && !isUserLoading
          ? query(
              collection(firestore, 'routes'),
              where('id', '==', assignedRouteId)
            )
          : null,
      [assignedRouteId, isUserLoading, firestore]
    )
  );
  const assignedRoute = routeData?.[0];

  // 3. Get all bookings for the assigned route for today
  const bookingsQuery = useMemoFirebase(
    () =>
      assignedRouteId && !isUserLoading
        ? query(
            collection(firestore, 'bookings'),
            where('routeId', '==', assignedRouteId),
            where('bookingDate', '==', todayStr)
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
    () => bookings?.map((b) => b.userId) || [],
    [bookings]
  );
  const { data: students, isLoading: studentsLoading } =
    useCollection<UserProfile>(
      useMemoFirebase(
        () =>
          userIds.length > 0 && !isUserLoading
            ? query(collection(firestore, 'users'), where('id', 'in', userIds))
            : null,
        [userIds, firestore, isUserLoading]
      )
    );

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
      if (booking.attendance) {
        // Update existing record
        const attendanceDocRef = doc(
          firestore,
          'attendance',
          booking.attendance.id
        );
        await setDoc(attendanceDocRef, attendanceRecord, { merge: true });
      } else {
        // Create new record
        await addDoc(collection(firestore, 'attendance'), attendanceRecord);
      }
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

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <DashboardHeader
          title="Bus Attendance Management"
          description={`Mark attendance for ${
            assignedRoute?.name || 'your route'
          } for ${format(todayStr, 'PPP')}`}
        />
        <Card>
          <CardHeader>
            <CardTitle>Passenger List</CardTitle>
            <CardDescription>
              Mark each student as present or absent. Changes are saved automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-12 h-12 animate-spin text-primary" />
              </div>
            ) : !assignedRouteId ? (
              <div className="text-center text-muted-foreground py-16">
                You have not been assigned a route. Please contact an administrator.
              </div>
            ) : mergedBookings.length === 0 ? (
              <div className="text-center text-muted-foreground py-16">
                No bookings found for your route today.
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
