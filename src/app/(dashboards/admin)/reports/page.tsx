
'use client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection } from 'firebase/firestore';
import { Attendance, Bus, UserProfile, WithId } from '@/lib/types';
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
import { CalendarIcon, Loader2, Search } from 'lucide-react';
import { useMemo, useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';

type MergedAttendance = WithId<Attendance> & { user?: WithId<UserProfile> };

type StudentWithAttendance = WithId<UserProfile> & {
    attendanceRecord?: MergedAttendance;
};

type BusWithDailyReport = WithId<Bus> & {
    students: StudentWithAttendance[];
    presentCount: number;
    totalCount: number;
};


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
  const [busNameSearch, setBusNameSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const { data: attendance, isLoading: attendanceLoading } = useCollection<Attendance>(
      useMemoFirebase(() => (firestore ? collection(firestore, 'attendance') : null), [firestore])
  );
  
  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(
    useMemoFirebase(() => (firestore ? collection(firestore, 'users') : null), [firestore])
  );

  const { data: buses, isLoading: busesLoading } = useCollection<Bus>(
    useMemoFirebase(() => (firestore ? collection(firestore, 'buses') : null), [firestore])
  );

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/admin');
    }
  }, [isUserLoading, user, router]);


  const dailyReportData = useMemo<BusWithDailyReport[]>(() => {
    if (!buses || !users || !attendance || !selectedDate) return [];
    
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const todaysAttendance = attendance.filter(a => a.attendanceDate === dateStr);

    let filteredBuses = buses;
    if (busNameSearch) {
        filteredBuses = buses.filter(b => b.busNumber.toLowerCase().includes(busNameSearch.toLowerCase()));
    }

    return filteredBuses.map(bus => {
        const studentsOnBus = users.filter(u => u.userType === 'student' && u.busId === bus.id);

        let presentCount = 0;
        const studentsWithAttendance: StudentWithAttendance[] = studentsOnBus.map(student => {
            const attendanceRecord = todaysAttendance.find(a => a.userId === student.id);
            if (attendanceRecord?.status === 'Present') {
                presentCount++;
            }
            return {
                ...student,
                attendanceRecord,
            };
        });

        return {
            ...bus,
            students: studentsWithAttendance,
            presentCount,
            totalCount: studentsOnBus.length,
        };
    });

  }, [buses, users, attendance, busNameSearch, selectedDate]);

  const handleExportAttendance = () => {
    if (!selectedDate) {
        alert("Please select a date to export.");
        return;
    }
    const dataToExport = dailyReportData.flatMap(bus => 
        bus.students.map(student => ({
                bus_number: bus.busNumber,
                student_name: `${student.firstName} ${student.lastName}`,
                student_email: student.email,
                attendance_date: format(selectedDate, 'yyyy-MM-dd'),
                status: student.attendanceRecord?.status || 'Absent',
                marked_at: student.attendanceRecord ? format(student.attendanceRecord.markedAt.toDate(), 'p') : 'N/A',
                marked_by_id: student.attendanceRecord?.markedBy || 'N/A',
            }))
    );
    downloadCSV(dataToExport, `daily_attendance_report_${format(selectedDate, 'yyyy-MM-dd')}`);
  }


  const isLoading = attendanceLoading || usersLoading || busesLoading || isUserLoading;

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
          title="Daily Attendance Report"
          description="View attendance records for a specific day, grouped by bus."
        />
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <CardTitle>Attendance Log</CardTitle>
                        <CardDescription>Select a date and search by bus to view daily attendance.</CardDescription>
                    </div>
                     <div className="flex flex-col sm:flex-row gap-2">
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn(
                                "w-[280px] justify-start text-left font-normal",
                                !selectedDate && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={selectedDate}
                                onSelect={setSelectedDate}
                                initialFocus
                            />
                            </PopoverContent>
                        </Popover>
                        <Button onClick={handleExportAttendance} disabled={dailyReportData.length === 0}>Export as CSV</Button>
                    </div>
                </div>
                <div className="mt-4 relative max-w-sm">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder="Search by Bus Number..."
                        value={busNameSearch}
                        onChange={(e) => setBusNameSearch(e.target.value)}
                        className="pl-8"
                    />
                </div>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="h-48 flex items-center justify-center">
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : dailyReportData.length > 0 ? (
                    <Accordion type="multiple" className="w-full">
                        {dailyReportData.map(bus => (
                            <AccordionItem key={bus.id} value={bus.id}>
                                <AccordionTrigger className="hover:bg-muted/50 px-4">
                                    <div className="flex justify-between w-full pr-4">
                                        <h3 className="font-semibold text-lg">{bus.busNumber}</h3>
                                        <Badge variant="secondary">Present: {bus.presentCount} / {bus.totalCount}</Badge>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-2">
                                    {bus.students.length > 0 ? (
                                         <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Student Name</TableHead>
                                                    <TableHead>Roll Number</TableHead>
                                                    <TableHead>Status</TableHead>
                                                    <TableHead>Marked At</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {bus.students.map(student => (
                                                    <TableRow key={student.id}>
                                                        <TableCell>{student.firstName} {student.lastName}</TableCell>
                                                        <TableCell>{student.rollNumber || 'N/A'}</TableCell>
                                                        <TableCell>
                                                            <Badge variant={student.attendanceRecord?.status === 'Present' ? 'secondary' : 'outline'}>
                                                                {student.attendanceRecord?.status || 'Absent'}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            {student.attendanceRecord ? format(student.attendanceRecord.markedAt.toDate(), 'p') : 'N/A'}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    ) : (
                                        <p className="text-center text-muted-foreground p-4">No students assigned to this bus.</p>
                                    )}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <div className="h-48 flex items-center justify-center text-muted-foreground">
                        <p>No attendance records found for the selected date and search criteria.</p>
                    </div>
                )}
            </CardContent>
        </Card>
      </main>
    </SidebarInset>
  );
}
