
'use client';
import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, query, where } from 'firebase/firestore';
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
import { CalendarIcon, Loader2 } from 'lucide-react';
import { useMemo, useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';


type MergedAttendance = WithId<Attendance> & { user?: WithId<UserProfile>; bus?: WithId<Bus> };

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
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [busNameSearch, setBusNameSearch] = useState('');

  const attendanceQuery = useMemoFirebase(() => {
    if (!firestore || !user || isUserLoading) return null;

    if (selectedDate) {
      const dateString = format(selectedDate, 'yyyy-MM-dd');
      return query(
        collection(firestore, 'attendance'),
        where('attendanceDate', '==', dateString)
      );
    }
    
    // Return a query that fetches nothing if no date is selected
    return query(collection(firestore, 'attendance'), where('attendanceDate', '==', ''));

  }, [firestore, user, isUserLoading, selectedDate]);


  const { data: attendance, isLoading: attendanceLoading } = useCollection<Attendance>(attendanceQuery);
  
  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'users') : null), [firestore, user, isUserLoading])
  );

  const { data: buses, isLoading: busesLoading } = useCollection<Bus>(
    useMemoFirebase(() => (firestore && user && !isUserLoading ? collection(firestore, 'buses') : null), [firestore, user, isUserLoading])
  );

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/admin');
    }
  }, [isUserLoading, user, router]);


  const mergedAttendance = useMemo<MergedAttendance[]>(() => {
    if (!attendance || !users || !buses) return [];

    let filteredData = attendance.map(att => ({
        ...att,
        user: users.find(u => u.id === att.userId),
        bus: buses.find(b => b.id === att.busId)
    }));

    if (busNameSearch) {
        filteredData = filteredData.filter(att => 
            att.bus?.busNumber.toLowerCase().includes(busNameSearch.toLowerCase())
        );
    }
    
    return filteredData.sort((a,b) => (a.bus?.busNumber || '').localeCompare(b.bus?.busNumber || ''));

  }, [attendance, users, buses, busNameSearch]);

  const handleExportAttendance = () => {
    const dataToExport = mergedAttendance.map(a => ({
        attendance_id: a.id,
        attendance_date: a.attendanceDate,
        status: a.status,
        bus_number: a.bus?.busNumber,
        user_id: a.userId,
        user_name: `${a.user?.firstName} ${a.user?.lastName}`,
        user_email: a.user?.email,
        marked_by_id: a.markedBy,
        marked_at: a.markedAt.toDate().toISOString(),
    }));
    downloadCSV(dataToExport, 'attendance_report');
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
          title="Attendance Report"
          description="View daily records of attendance. Select a date to begin."
        />
        <Card>
            <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <CardTitle>Attendance Log</CardTitle>
                    <CardDescription>A log of all student attendance records for the selected date.</CardDescription>
                </div>
                <div className='flex gap-2 w-full sm:w-auto'>
                    <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className={cn(
                            "w-full sm:w-[240px] justify-start text-left font-normal",
                            !selectedDate && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={setSelectedDate}
                            initialFocus
                        />
                        </PopoverContent>
                    </Popover>
                    <Button onClick={handleExportAttendance} disabled={!mergedAttendance || mergedAttendance.length === 0}>Export CSV</Button>
                </div>
            </div>
            <div className="mt-4">
                <Input 
                    placeholder="Search by Bus Name..."
                    value={busNameSearch}
                    onChange={(e) => setBusNameSearch(e.target.value)}
                    className="max-w-sm"
                    disabled={!selectedDate}
                />
            </div>
            </CardHeader>
            <CardContent>
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Bus</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Marked At</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
                                <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                            </TableCell>
                        </TableRow>
                    ) : !selectedDate ? (
                         <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                Please select a date to view attendance records.
                            </TableCell>
                        </TableRow>
                    ) : mergedAttendance.length > 0 ? (
                        mergedAttendance.map(att => (
                            <TableRow key={att.id}>
                                <TableCell>{format(parseISO(att.attendanceDate), 'PPP')}</TableCell>
                                <TableCell>{att.bus?.busNumber || 'Unknown Bus'}</TableCell>
                                <TableCell>{att.user ? `${att.user.firstName} ${att.user.lastName}`: 'Unknown User'}</TableCell>
                                <TableCell>
                                    <Badge variant={att.status === 'Present' ? 'secondary' : 'outline'}>{att.status}</Badge>
                                </TableCell>
                                <TableCell>{format(att.markedAt.toDate(), 'p')}</TableCell>
                            </TableRow>
                        ))
                    ) : (
                         <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                No attendance records found for this date.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      </main>
    </SidebarInset>
  );
}
