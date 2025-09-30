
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
import { Loader2, Search } from 'lucide-react';
import { useMemo, useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

type MergedAttendance = WithId<Attendance> & { user?: WithId<UserProfile> };

type StudentWithAttendance = WithId<UserProfile> & {
    attendanceRecords: MergedAttendance[];
    monthlySummary: { [month: string]: { present: number; total: number } };
};

type BusWithStudents = WithId<Bus> & {
    students: StudentWithAttendance[];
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


  const busData = useMemo<BusWithStudents[]>(() => {
    if (!buses || !users || !attendance) return [];

    let filteredBuses = buses;
    if (busNameSearch) {
        filteredBuses = buses.filter(b => b.busNumber.toLowerCase().includes(busNameSearch.toLowerCase()));
    }

    return filteredBuses.map(bus => {
        const studentsOnBus = users.filter(u => u.userType === 'student' && u.busId === bus.id);

        const studentsWithAttendance: StudentWithAttendance[] = studentsOnBus.map(student => {
            const studentAttendance = attendance.filter(a => a.userId === student.id);
            const monthlySummary: { [month: string]: { present: number; total: number } } = {};

            studentAttendance.forEach(att => {
                const month = format(parseISO(att.attendanceDate), 'yyyy-MM');
                if (!monthlySummary[month]) {
                    monthlySummary[month] = { present: 0, total: 0 };
                }
                monthlySummary[month].total++;
                if (att.status === 'Present') {
                    monthlySummary[month].present++;
                }
            });

            return {
                ...student,
                attendanceRecords: studentAttendance.sort((a,b) => parseISO(b.attendanceDate).getTime() - parseISO(a.attendanceDate).getTime()),
                monthlySummary,
            };
        });

        return {
            ...bus,
            students: studentsWithAttendance,
        };
    });

  }, [buses, users, attendance, busNameSearch]);

  const handleExportAttendance = () => {
    const dataToExport = busData.flatMap(bus => 
        bus.students.flatMap(student => 
            student.attendanceRecords.map(a => ({
                bus_number: bus.busNumber,
                student_name: `${student.firstName} ${student.lastName}`,
                student_email: student.email,
                attendance_date: a.attendanceDate,
                status: a.status === 'Present' ? 'P' : 'A',
                marked_at: a.markedAt.toDate().toISOString(),
                marked_by_id: a.markedBy,
            }))
        )
    );
    downloadCSV(dataToExport, 'overall_attendance_report');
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
          title="Overall Attendance Report"
          description="View attendance records grouped by bus and student."
        />
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <CardTitle>Attendance Log</CardTitle>
                        <CardDescription>A log of all student attendance records grouped by bus.</CardDescription>
                    </div>
                    <Button onClick={handleExportAttendance} disabled={busData.length === 0}>Export Report</Button>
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
                ) : busData.length > 0 ? (
                    <Accordion type="multiple" className="w-full">
                        {busData.map(bus => (
                            <AccordionItem key={bus.id} value={bus.id}>
                                <AccordionTrigger className="hover:bg-muted/50 px-4">
                                    <div className="flex justify-between w-full pr-4">
                                        <h3 className="font-semibold text-lg">{bus.busNumber}</h3>
                                        <Badge variant="secondary">{bus.students.length} Students</Badge>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="p-2">
                                    {bus.students.length > 0 ? (
                                        <Accordion type="multiple" className="w-full">
                                            {bus.students.map(student => (
                                                <AccordionItem key={student.id} value={student.id} className="border-b-0">
                                                    <AccordionTrigger className="hover:bg-blue-50/50 px-4 py-2 rounded-md">
                                                         <div className="flex justify-between w-full pr-4 items-center">
                                                            <p>{student.firstName} {student.lastName}</p>
                                                            <div className='flex gap-2 flex-wrap justify-end'>
                                                                {Object.entries(student.monthlySummary).map(([month, summary]) => (
                                                                    <Badge key={month} variant="outline">
                                                                        {format(parseISO(`${month}-01`), 'MMM yyyy')}: {summary.present}/{summary.total}
                                                                    </Badge>
                                                                ))}
                                                            </div>
                                                         </div>
                                                    </AccordionTrigger>
                                                    <AccordionContent className="px-2 pt-2">
                                                        <Table>
                                                            <TableHeader>
                                                                <TableRow>
                                                                    <TableHead>Date</TableHead>
                                                                    <TableHead>Status</TableHead>
                                                                    <TableHead>Marked At</TableHead>
                                                                </TableRow>
                                                            </TableHeader>
                                                            <TableBody>
                                                                {student.attendanceRecords.map(att => (
                                                                    <TableRow key={att.id}>
                                                                        <TableCell>{format(parseISO(att.attendanceDate), 'PPP')}</TableCell>
                                                                        <TableCell><Badge variant={att.status === 'Present' ? 'secondary' : 'outline'}>{att.status}</Badge></TableCell>
                                                                        <TableCell>{format(att.markedAt.toDate(), 'p')}</TableCell>
                                                                    </TableRow>
                                                                ))}
                                                            </TableBody>
                                                        </Table>
                                                    </AccordionContent>
                                                </AccordionItem>
                                            ))}
                                        </Accordion>
                                    ) : (
                                        <p className="text-center text-muted-foreground p-4">No students assigned to this bus.</p>
                                    )}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <div className="h-48 flex items-center justify-center text-muted-foreground">
                        <p>No attendance records found matching your search.</p>
                    </div>
                )}
            </CardContent>
        </Card>
      </main>
    </SidebarInset>
  );
}
