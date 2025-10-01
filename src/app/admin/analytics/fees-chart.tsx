
'use client';

import { useMemo } from 'react';
import { Pie, PieChart, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartTooltipContent } from '@/components/ui/chart';
import { Fee, WithId } from '@/lib/types';

interface FeesChartProps {
  fees: WithId<Fee>[];
}

const COLORS = {
  paid: 'hsl(var(--chart-2))',
  pending: 'hsl(var(--chart-4))',
  overdue: 'hsl(var(--destructive))',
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
      { name: 'Paid', value: paid, fill: COLORS.paid },
      { name: 'Pending', value: pending, fill: COLORS.pending },
      { name: 'Overdue', value: overdue, fill: COLORS.overdue },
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
            <ResponsiveContainer width="100%" height={300}>
            <PieChart>
                <Tooltip content={<ChartTooltipContent />} />
                <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} label>
                {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
                </Pie>
            </PieChart>
            </ResponsiveContainer>
        ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No fee data available.
            </div>
        )}
      </CardContent>
    </Card>
  );
}

    