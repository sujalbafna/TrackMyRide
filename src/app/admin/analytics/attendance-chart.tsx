
'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartTooltipContent } from '@/components/ui/chart';
import { Attendance, WithId } from '@/lib/types';
import { format, subDays, parseISO } from 'date-fns';

interface AttendanceChartProps {
  attendance: WithId<Attendance>[];
}

export function AttendanceChart({ attendance }: AttendanceChartProps) {
  const chartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i)).reverse();
    
    return last7Days.map(date => {
      const dateString = format(date, 'yyyy-MM-dd');
      const presentCount = attendance.filter(
        a => a.attendanceDate === dateString && a.status === 'Present'
      ).length;
      
      const absentCount = attendance.filter(
        a => a.attendanceDate === dateString && a.status === 'Absent'
      ).length;

      return {
        date: format(date, 'MMM d'),
        Present: presentCount,
        Absent: absentCount,
      };
    });
  }, [attendance]);

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Daily Attendance</CardTitle>
        <CardDescription>Attendance for the last 7 days.</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip content={<ChartTooltipContent />} />
            <Bar dataKey="Present" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Absent" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

    