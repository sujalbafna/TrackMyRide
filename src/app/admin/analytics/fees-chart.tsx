
'use client';

import { useMemo } from 'react';
import { Pie, PieChart, ResponsiveContainer, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Fee, WithId } from '@/lib/types';

interface FeesChartProps {
  fees: WithId<Fee>[];
}

const chartConfig = {
  paid: { label: 'Paid', color: 'hsl(var(--chart-2))' },
  pending: { label: 'Pending', color: 'hsl(var(--chart-4))' },
  overdue: { label: 'Overdue', color: 'hsl(var(--destructive))' },
};

export function FeesChart({ fees }: FeesChartProps) {
  const chartData = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let overdue = 0;

    fees.forEach(fee => {
      if (fee.status === 'paid') {
        paid++;
      } else if (fee.status === 'pending' && fee.dueDate.toDate() < new Date()) {
        overdue++;
      } else {
        pending++;
      }
    });

    return [
      { name: 'Paid', value: paid, fill: 'var(--color-paid)' },
      { name: 'Pending', value: pending, fill: 'var(--color-pending)' },
      { name: 'Overdue', value: overdue, fill: 'var(--color-overdue)' },
    ].filter(d => d.value > 0);
  }, [fees]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Fee Status Overview</CardTitle>
        <CardDescription>A breakdown of all assigned fees.</CardDescription>
      </CardHeader>
      <CardContent>
        {chartData.length > 0 ? (
          <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent />} />
                <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} label>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        ) : (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            No fee data available.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
