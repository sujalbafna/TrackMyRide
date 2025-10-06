
'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Attendance, Bus, WithId } from '@/lib/types';
import { format } from 'date-fns';

interface BusOccupancyChartProps {
  buses: WithId<Bus>[];
  attendance: WithId<Attendance>[];
}

const chartConfig = {
    occupancy: {
        label: 'Confirmed Riders',
        color: 'hsl(var(--primary))',
    },
    available: {
        label: 'Available Seats',
        color: 'hsl(var(--muted))',
    }
};

export function BusOccupancyChart({ buses, attendance }: BusOccupancyChartProps) {
  const today = format(new Date(), 'yyyy-MM-dd');

  const chartData = useMemo(() => {
    return buses.map(bus => {
      const confirmedRiders = attendance.filter(
        a => a.busId === bus.id && a.attendanceDate === today && a.intention === 'riding'
      ).length;

      const availableSeats = bus.capacity - confirmedRiders;

      return {
        busNumber: bus.busNumber,
        occupancy: confirmedRiders,
        available: availableSeats > 0 ? availableSeats : 0,
        capacity: bus.capacity,
      };
    }).sort((a,b) => a.busNumber.localeCompare(b.busNumber));
  }, [buses, attendance, today]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Today's Bus Occupancy</CardTitle>
        <CardDescription>Confirmed riders for {format(new Date(), 'PPP')}.</CardDescription>
      </CardHeader>
      <CardContent>
        {chartData.length > 0 ? (
            <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
                <BarChart data={chartData} layout="vertical" stackOffset="expand">
                    <XAxis type="number" hide domain={[0, 1]} />
                    <YAxis
                        type="category"
                        dataKey="busNumber"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={10}
                        width={80}
                    />
                    <ChartTooltip 
                        cursor={false}
                        content={
                            <ChartTooltipContent
                            formatter={(value, name, props) => {
                                if (name === 'occupancy') {
                                    return `${props.payload.occupancy} / ${props.payload.capacity} riders confirmed`;
                                }
                                if (name === 'available') {
                                    return `${props.payload.available} seats available`;
                                }
                                return `${value}`;
                            }}
                            />
                        }
                    />
                    <Bar dataKey="occupancy" stackId="a" fill="var(--color-occupancy)" radius={[4, 0, 0, 4]} />
                    <Bar dataKey="available" stackId="a" fill="var(--color-available)" radius={[0, 4, 4, 0]} />
                </BarChart>
            </ChartContainer>
        ) : (
             <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available for today's bus occupancy.
            </div>
        )}
      </CardContent>
    </Card>
  );
}
