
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
  getDocs,
} from 'firebase/firestore';
import {
  Attendance,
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
import { useMemo, useEffect, useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { useRouter } from 'next/navigation';

type MergedStudent = WithId<UserProfile> & {
  attendance?: WithId<Attendance>;
};

export default function AttendancePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const todayStr = format(startOfToday(), 'yyyy-MM-dd');
  
  const [markedAttendance, setMarkedAttendance] = useState<{[key: string]: WithId<Attendance>}>({});

  // 1. Get faculty's profile to find their assigned route and bus
  const { data: facultyProfile, isLoading: facultyLoading } = useDoc<UserProfile>(
    useMemoFirebase(() => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null), [user, firestore, isUserLoading])
  );
  const assignedRouteId = facultyProfile?.routeId;
  const assignedBusId = facultyProfile?.busId;
  
  // 2. Get the assigned route details
  const { data: route, isLoading: routeLoading } = useDoc<Route>(
      useMemoFirebase(() => (assignedRouteId ? doc(firestore, 'routes', assignedRouteId) : null), [assignedRouteId, firestore])
  );

  // 3. Get all students assigned to this bus
  const { data: students, isLoading: studentsLoading } = useCollection<UserProfile>(
      useMemoFirebase(() => (
          assignedBusId && firestore ? 
          query(collection(firestore, 'users'), where('busId', '==', assignedBusId), where('userType', '==', 'student')) 
          : null
      ), [assignedBusId, firestore])
  );

  // 4. Fetch today's attendance records for the students on this bus to see who is already marked.
  useEffect(() => {
    if (!firestore || !students || students.length === 0) return;
    
    const studentIds = students.map(s => s.id);
    const q = query(
        collection(firestore, 'attendance'),
        where('routeId', '==', assignedRouteId),
        where('attendanceDate', '==', todayStr),
        where('userId', 'in', studentIds)
    );

    getDocs(q).then(snapshot => {
        const todaysAttendance: {[key: string]: WithId<Attendance>} = {};
        snapshot.forEach(doc => {
            const att = { id: doc.id, ...doc.data() } as WithId<Attendance>;
            todaysAttendance[att.userId] = att;
        });
        setMarkedAttendance(todaysAttendance);
    });
  }, [students, firestore, assignedRouteId, todayStr]);


  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/faculty');
    }
  }, [isUserLoading, user, router]);

  // 6. Merge student data with their attendance record for today
  const mergedStudents = useMemo<MergedStudent[]>(() => {
    if (!students) return [];
    return students.map((student) => ({
      ...student,
      attendance: markedAttendance[student.id],
    }));
  }, [students, markedAttendance]);

  const handleMarkAttendance = async (
    student: MergedStudent,
    isPresent: boolean
  ) => {
    if (!firestore || !user || !facultyProfile || !assignedBusId || !assignedRouteId) return;

    const attendanceRecord: Omit<Attendance, 'id'> = {
      userId: student.id,
      bookingId: `manual-${todayStr}-${student.id}`, // Create a predictable ID
      busId: assignedBusId,
      routeId: assignedRouteId,
      attendanceDate: todayStr,
      status: isPresent ? 'Present' : 'Absent',
      markedBy: user.uid,
      markedAt: Timestamp.now(),
    };

    try {
      const batch = writeBatch(firestore);
      let attendanceDocRef;

      if (student.attendance) {
        // Update existing record
        attendanceDocRef = doc(firestore, 'attendance', student.attendance.id);
        batch.set(attendanceDocRef, attendanceRecord, { merge: true });
      } else {
        // Create new record
        attendanceDocRef = doc(collection(firestore, 'attendance'));
        batch.set(attendanceDocRef, attendanceRecord);
      }
      
      await batch.commit();
      
      // Manually update local state to give instant feedback
      const newAttendanceRecord = { ...attendanceRecord, id: attendanceDocRef.id };
      setMarkedAttendance(prev => ({ ...prev, [student.id]: newAttendanceRecord as WithId<Attendance>}));


      toast({
        title: 'Success',
        description: `Marked ${
          student?.firstName || 'user'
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
            {!assignedRouteId || !assignedBusId ? (
              <div className="text-center text-muted-foreground py-16">
                You have not been assigned a route or bus. Please contact an administrator.
              </div>
            ) : mergedStudents.length === 0 ? (
              <div className="text-center text-muted-foreground py-16">
                No students are assigned to your bus route.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Roll Number</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-center">Present</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mergedStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        {student ? `${student.firstName} ${student.lastName}`: 'Unknown User'}
                      </TableCell>
                      <TableCell>{student?.rollNumber || 'N/A'}</TableCell>
                      <TableCell>{student?.department || 'N/A'}</TableCell>
                      <TableCell className="text-center">
                        <Checkbox
                          checked={student.attendance?.status === 'Present'}
                          onCheckedChange={(checked) =>
                            handleMarkAttendance(student, !!checked)
                          }
                          aria-label={`Mark ${student?.firstName} as present`}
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
