
'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts';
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
};

const CustomLabel = (props: any) => {
  const { x, y, width, value, capacity } = props;
  return (
    <text x={x + width / 2} y={y} dy={-4} fill="hsl(var(--foreground))" fontSize={12} textAnchor="middle">
      {`${value}/${capacity}`}
    </text>
  );
};


export function BusOccupancyChart({ buses, attendance }: BusOccupancyChartProps) {
  const today = format(new Date(), 'yyyy-MM-dd');

  const chartData = useMemo(() => {
    return buses.map(bus => {
      const confirmedRiders = attendance.filter(
        a => a.busId === bus.id && a.attendanceDate === today && a.intention === 'riding'
      ).length;

      return {
        busNumber: bus.busNumber,
        occupancy: confirmedRiders,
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
                <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData} margin={{ top: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="busNumber" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} domain={[0, 'dataMax + 10']} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="occupancy" fill="var(--color-occupancy)" radius={[4, 4, 0, 0]}>
                         <LabelList 
                            dataKey="occupancy"
                            position="top" 
                            content={(props) => {
                                const { x, y, width, value } = props;
                                const dataPoint = chartData.find(d => d.occupancy === value);
                                return <CustomLabel x={x} y={y} width={width} value={value} capacity={dataPoint?.capacity} />
                            }}
                            />
                    </Bar>
                </BarChart>
                </ResponsiveContainer>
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
